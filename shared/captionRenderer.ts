import { CaptionGroup, CaptionStyle, WordTimestamp } from './types';

export interface CanvasLikeContext {
  save(): void;
  restore(): void;
  translate(x: number, y: number): void;
  scale(x: number, y: number): void;
  beginPath(): void;
  closePath(): void;
  moveTo(x: number, y: number): void;
  lineTo(x: number, y: number): void;
  quadraticCurveTo(cpx: number, cpy: number, x: number, y: number): void;
  fill(): void;
  stroke(): void;
  fillText(text: string, x: number, y: number): void;
  strokeText(text: string, x: number, y: number): void;
  measureText(text: string): { width: number };
  clearRect(x: number, y: number, w: number, h: number): void;
  font: string;
  fillStyle: string;
  strokeStyle: string;
  lineWidth: number;
  lineJoin: string;
  textAlign: string;
  textBaseline: string;
  globalAlpha: number;
  shadowColor: string;
  shadowBlur: number;
  shadowOffsetX: number;
  shadowOffsetY: number;
}

interface PositionedWord {
  word: WordTimestamp;
  displayText: string;
  width: number;
  x: number;
  y: number;
  indexInGroup: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function applyTextTransform(text: string, transform: CaptionStyle['textTransform']): string {
  if (transform === 'uppercase') return text.toUpperCase();
  if (transform === 'lowercase') return text.toLowerCase();
  return text;
}

function drawRoundedRect(
  ctx: CanvasLikeContext,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

const COMPLEX_SCRIPT_RE = /[\u0900-\u097F\u0980-\u0D7F\u0600-\u06FF\p{M}]/u;

function shouldDrawWholeWord(text: string, letterSpacingPx: number): boolean {
  return letterSpacingPx === 0 || text.length <= 1 || COMPLEX_SCRIPT_RE.test(text);
}

function measureWordWidth(
  ctx: CanvasLikeContext,
  text: string,
  letterSpacingPx: number
): number {
  if (shouldDrawWholeWord(text, letterSpacingPx)) {
    return ctx.measureText(text).width;
  }
  let total = 0;
  for (let i = 0; i < text.length; i++) {
    total += ctx.measureText(text[i]).width;
    if (i < text.length - 1) total += letterSpacingPx;
  }
  return total;
}

function drawWordText(
  ctx: CanvasLikeContext,
  text: string,
  centerX: number,
  centerY: number,
  wordWidth: number,
  letterSpacingPx: number,
  stroke: boolean
): void {
  if (shouldDrawWholeWord(text, letterSpacingPx)) {
    if (stroke) ctx.strokeText(text, centerX, centerY);
    ctx.fillText(text, centerX, centerY);
    return;
  }

  let cursorX = centerX - wordWidth / 2;
  const prevAlign = ctx.textAlign;
  ctx.textAlign = 'left';
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (stroke) ctx.strokeText(ch, cursorX, centerY);
    ctx.fillText(ch, cursorX, centerY);
    cursorX += ctx.measureText(ch).width + letterSpacingPx;
  }
  ctx.textAlign = prevAlign;
}

export function findActiveGroup(
  groups: CaptionGroup[],
  currentTime: number
): CaptionGroup | null {
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    if (currentTime >= g.start && currentTime <= g.end) {
      return g;
    }
  }
  return null;
}

/**
 * Deterministic Canvas 2D caption renderer shared between the browser preview
 * and the backend FFmpeg frame-rendering pipeline.
 */
export function renderCaptionFrame(
  ctx: CanvasLikeContext,
  width: number,
  height: number,
  currentTime: number,
  groups: CaptionGroup[],
  style: CaptionStyle,
  clearCanvas = true
): boolean {
  if (clearCanvas) {
    ctx.clearRect(0, 0, width, height);
  }

  const group = findActiveGroup(groups, currentTime);
  if (!group || group.words.length === 0) {
    return false;
  }

  const scale = Math.max(0.45, Math.min(width, height) / 1080);
  const fontSize = Math.round(style.fontSize * scale);
  const letterSpacingPx = style.letterSpacing * scale;
  const lineHeight = fontSize * style.lineSpacing;
  const spaceWidth = style.preset === 'highlight_box' ? fontSize * 0.42 : fontSize * 0.32;
  const maxLineWidth = (clamp(style.captionWidth, 35, 95) / 100) * width;
  const maxWordsPerLine = Math.max(1, style.maxWordsPerLine);

  ctx.save();
  ctx.font = `${style.fontWeight} ${fontSize}px "${style.fontFamily}", "Noto Sans Devanagari", "Nirmala UI", sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineJoin = 'round';

  // Lay out words into lines
  const lines: { words: { word: WordTimestamp; text: string; width: number; idx: number }[]; totalWidth: number }[] = [];
  let currentLine: { word: WordTimestamp; text: string; width: number; idx: number }[] = [];
  let currentLineWidth = 0;

  for (let i = 0; i < group.words.length; i++) {
    const w = group.words[i];
    const displayText = applyTextTransform(w.word, style.textTransform);
    const wWidth = measureWordWidth(ctx, displayText, letterSpacingPx);
    const addedWidth = currentLine.length === 0 ? wWidth : spaceWidth + wWidth;

    if (
      currentLine.length > 0 &&
      (currentLineWidth + addedWidth > maxLineWidth || currentLine.length >= maxWordsPerLine)
    ) {
      lines.push({ words: currentLine, totalWidth: currentLineWidth });
      currentLine = [{ word: w, text: displayText, width: wWidth, idx: i }];
      currentLineWidth = wWidth;
    } else {
      currentLine.push({ word: w, text: displayText, width: wWidth, idx: i });
      currentLineWidth += addedWidth;
    }
  }
  if (currentLine.length > 0) {
    lines.push({ words: currentLine, totalWidth: currentLineWidth });
  }

  const totalBlockHeight = lines.length * lineHeight;
  let anchorPercent = 82;
  if (style.position === 'top') anchorPercent = 14;
  else if (style.position === 'center') anchorPercent = 50;
  else if (style.position === 'custom') anchorPercent = clamp(style.customY, 5, 95);

  let centerBlockY = (anchorPercent / 100) * height;
  const minCenterY = totalBlockHeight / 2 + 24 * scale;
  const maxCenterY = height - totalBlockHeight / 2 - 24 * scale;
  centerBlockY = clamp(centerBlockY, minCenterY, Math.max(minCenterY, maxCenterY));

  const startY = centerBlockY - totalBlockHeight / 2 + lineHeight / 2;

  const positionedWords: PositionedWord[] = [];
  let maxRenderedLineWidth = 0;

  for (let l = 0; l < lines.length; l++) {
    const line = lines[l];
    maxRenderedLineWidth = Math.max(maxRenderedLineWidth, line.totalWidth);
    let cursorX = width / 2 - line.totalWidth / 2;
    const lineY = startY + l * lineHeight;

    for (let j = 0; j < line.words.length; j++) {
      const item = line.words[j];
      const wordCenterX = cursorX + item.width / 2;
      positionedWords.push({
        word: item.word,
        displayText: item.text,
        width: item.width,
        x: wordCenterX,
        y: lineY,
        indexInGroup: item.idx,
      });
      cursorX += item.width + spaceWidth;
    }
  }

  // Optional outer background box behind the whole caption block
  if (style.backgroundBoxEnabled) {
    const padX = 24 * scale;
    const padY = 14 * scale;
    const boxW = maxRenderedLineWidth + padX * 2;
    const boxH = totalBlockHeight + padY * 2 - (lineHeight - fontSize) * 0.35;
    const boxX = width / 2 - boxW / 2;
    const boxY = centerBlockY - boxH / 2;
    ctx.save();
    ctx.fillStyle = style.boxBgColor;
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, style.highlightBoxRounded ? 14 * scale : 4 * scale);
    ctx.fill();
    ctx.restore();
  }

  // Determine active word index
  let activeIdx = -1;
  for (let i = 0; i < group.words.length; i++) {
    const w = group.words[i];
    if (currentTime >= w.start && currentTime <= w.end) {
      activeIdx = i;
      break;
    }
    if (currentTime >= w.start) {
      activeIdx = i;
    }
  }

  // Draw each word with preset-specific synchronized animation
  for (const pw of positionedWords) {
    const w = pw.word;
    const elapsed = currentTime - w.start;
    const wordDur = Math.max(0.06, w.end - w.start);
    const enterDur = Math.min(0.18, wordDur * 0.7);
    const enterT = clamp(elapsed / enterDur, 0, 1);
    const isActive = pw.indexInGroup === activeIdx;
    const isSpoken = currentTime >= w.start;

    let visible = true;
    let alpha = 1;
    let wordScale = 1;
    let offsetY = 0;
    let textColor = style.textColor;
    let drawHighlightPill = false;
    let displayText = pw.displayText;
    let extraGlow = false;

    switch (style.preset) {
      case 'pop_words': {
        if (!isSpoken) {
          visible = false;
        } else {
          wordScale = 0.65 + 0.35 * easeOutBack(enterT);
          alpha = clamp(enterT * 2.8, 0, 1);
          if (isActive) textColor = style.highlightColor;
        }
        break;
      }

      case 'karaoke': {
        if (isActive) {
          textColor = style.highlightColor;
          wordScale = 1.0 + 0.06 * Math.sin(clamp(elapsed / wordDur, 0, 1) * Math.PI);
        } else if (isSpoken) {
          textColor = style.highlightColor;
          alpha = 0.92;
        } else {
          textColor = style.textColor;
          alpha = 0.72;
        }
        break;
      }

      case 'word_reveal': {
        if (!isSpoken) {
          visible = false;
        } else {
          const t = easeOutCubic(enterT);
          alpha = t;
          offsetY = (1 - t) * 12 * scale;
          if (isActive) textColor = style.highlightColor;
        }
        break;
      }

      case 'bounce': {
        if (!isSpoken) {
          visible = false;
        } else {
          const bounceT = clamp(elapsed / Math.min(0.24, wordDur * 0.85), 0, 1);
          offsetY = -Math.abs(Math.sin(bounceT * Math.PI)) * 16 * scale * (1 - bounceT * 0.45);
          wordScale = 0.84 + 0.16 * easeOutBack(bounceT);
          alpha = clamp(bounceT * 3, 0, 1);
          if (isActive) textColor = style.highlightColor;
        }
        break;
      }

      case 'scale_pop': {
        if (isActive) {
          const popT = clamp(elapsed / Math.min(0.2, wordDur), 0, 1);
          wordScale = 0.82 + 0.3 * easeOutBack(popT);
          textColor = style.highlightColor;
        } else if (!isSpoken) {
          alpha = 0.82;
        }
        break;
      }

      case 'highlight_box': {
        if (isActive) {
          drawHighlightPill = true;
          textColor = style.highlightColor;
          wordScale = 1.0 + 0.04 * easeOutCubic(enterT);
        }
        break;
      }

      case 'typewriter': {
        if (!isSpoken) {
          visible = false;
        } else if (isActive) {
          const typeProgress = clamp(elapsed / (wordDur * 0.85), 0, 1);
          const graphemes =
            typeof Intl !== 'undefined' && (Intl as any).Segmenter
              ? Array.from(
                  new (Intl as any).Segmenter(undefined, { granularity: 'grapheme' }).segment(
                    pw.displayText
                  ),
                  (s: any) => s.segment
                )
              : Array.from(pw.displayText);
          const chars = Math.max(1, Math.ceil(graphemes.length * typeProgress));
          displayText = graphemes.slice(0, chars).join('');
          textColor = style.highlightColor;
        }
        break;
      }

      case 'minimal_subtitle': {
        // Static clean subtitle
        textColor = style.textColor;
        break;
      }

      case 'flash_emphasis': {
        if (isActive && w.isEmphasis) {
          const pulse = Math.sin(clamp(elapsed / wordDur, 0, 1) * Math.PI);
          wordScale = 1.0 + 0.18 * pulse;
          textColor = style.highlightColor;
          extraGlow = true;
        } else if (isActive) {
          textColor = style.highlightColor;
          wordScale = 1.05;
        } else if (!isSpoken) {
          alpha = 0.82;
        }
        break;
      }

      case 'smooth_fade': {
        const fadeDur = Math.min(0.28, wordDur);
        const fadeT = easeOutCubic(clamp(elapsed / fadeDur, 0, 1));
        if (!isSpoken) {
          visible = false;
        } else {
          alpha = fadeT;
          offsetY = (1 - fadeT) * 7 * scale;
          if (isActive) textColor = style.highlightColor;
        }
        break;
      }
    }

    if (!visible || alpha <= 0.01) continue;

    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pw.x, pw.y + offsetY);
    ctx.scale(wordScale, wordScale);

    if (drawHighlightPill) {
      const pillPadX = 14 * scale;
      const pillPadY = 8 * scale;
      const pillW = pw.width + pillPadX * 2;
      const pillH = fontSize + pillPadY * 2;
      ctx.save();
      ctx.fillStyle = style.highlightBgColor;
      drawRoundedRect(
        ctx,
        -pillW / 2,
        -pillH / 2,
        pillW,
        pillH,
        style.highlightBoxRounded ? 12 * scale : 3 * scale
      );
      ctx.fill();
      ctx.restore();
    }

    if (extraGlow) {
      ctx.shadowColor = style.highlightColor;
      ctx.shadowBlur = 22 * scale;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
    } else if (style.shadowEnabled && !drawHighlightPill) {
      ctx.shadowColor = style.shadowColor;
      ctx.shadowBlur = style.shadowBlur * scale;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = style.shadowOffsetY * scale;
    } else {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
    }

    const shouldStroke = style.outlineEnabled && style.outlineWidth > 0 && !drawHighlightPill;
    if (shouldStroke) {
      ctx.strokeStyle = style.outlineColor;
      ctx.lineWidth = style.outlineWidth * 2 * scale;
    }

    ctx.fillStyle = textColor;
    drawWordText(ctx, displayText, 0, 0, pw.width, letterSpacingPx, shouldStroke);

    ctx.restore();
  }

  ctx.restore();
  return true;
}
