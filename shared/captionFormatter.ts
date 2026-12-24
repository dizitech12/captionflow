import { CaptionGroup, GroupingMode, WordTimestamp } from './types';

const SENTENCE_END_RE = /[.!?।]+$/;
const CLAUSE_PAUSE_RE = /[,;:—–]+$/;

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'been',
  'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'and', 'or', 'but',
  'ka', 'ki', 'ke', 'ko', 'se', 'me', 'mein', 'hai', 'hain', 'tha', 'the',
  'aur', 'ya', 'par', 'pe', 'ne', 'kya', 'ye', 'yeh', 'wo', 'woh', 'to', 'bhi',
]);

function markEmphasisWords(words: WordTimestamp[]): WordTimestamp[] {
  return words.map((w, idx) => {
    const clean = w.word.replace(/[^\p{L}\p{N}]/gu, '').toLowerCase();
    const duration = Math.max(0.01, w.end - w.start);
    const hasExclaim = /[!?]$/.test(w.word);
    const isLongNonStop = clean.length >= 5 && !STOP_WORDS.has(clean);
    const isSlowEmphasized = duration >= 0.48 && !STOP_WORDS.has(clean);
    const isEmphasis =
      hasExclaim ||
      isSlowEmphasized ||
      (isLongNonStop && idx % 3 === 0);

    return {
      ...w,
      isEmphasis,
    };
  });
}

function finalizeGroup(words: WordTimestamp[], index: number): CaptionGroup {
  const groupId = `grp_${index + 1}`;
  const taggedWords = words.map((w) => ({ ...w, groupId }));
  return {
    id: groupId,
    words: taggedWords,
    start: taggedWords[0].start,
    end: taggedWords[taggedWords.length - 1].end,
    text: taggedWords.map((w) => w.word).join(' '),
  };
}

/**
 * Automatically divides word-level timestamps into readable, well-timed
 * caption groups based on the chosen grouping mode, speaking speed,
 * natural pauses, and punctuation boundaries.
 */
export function formatCaptionGroups(
  rawWords: WordTimestamp[],
  mode: GroupingMode,
  maxWordsPerLine = 4
): CaptionGroup[] {
  if (!rawWords || rawWords.length === 0) return [];

  const words = markEmphasisWords(rawWords);
  const groups: CaptionGroup[] = [];

  if (mode === 'one_word') {
    return words.map((w, i) => finalizeGroup([w], i));
  }

  let current: WordTimestamp[] = [];

  for (let i = 0; i < words.length; i++) {
    const word = words[i];
    const prev = current.length > 0 ? current[current.length - 1] : null;
    const gapFromPrev = prev ? word.start - prev.end : 0;

    if (prev) {
      const prevEndsSentence = SENTENCE_END_RE.test(prev.word);
      const prevEndsClause = CLAUSE_PAUSE_RE.test(prev.word);

      if (mode === 'two_three_words') {
        const limit = prevEndsClause || gapFromPrev > 0.28 ? 2 : 3;
        if (prevEndsSentence || gapFromPrev > 0.4 || current.length >= limit) {
          groups.push(finalizeGroup(current, groups.length));
          current = [];
        }
      } else if (mode === 'full_sentence') {
        const maxSentenceWords = Math.max(8, maxWordsPerLine * 3);
        if (prevEndsSentence || gapFromPrev > 0.85 || current.length >= maxSentenceWords) {
          groups.push(finalizeGroup(current, groups.length));
          current = [];
        }
      } else {
        // 'auto': Adapt group size (2-5 words) to speech speed, pauses, and punctuation
        const groupDuration = prev.end - current[0].start;
        const wordsPerSec = groupDuration > 0.1 ? current.length / groupDuration : 3;

        // Faster speech can comfortably hold 4-5 words; slower speech prefers 2-3 words
        let targetMax = wordsPerSec >= 3.6 ? 5 : wordsPerSec >= 2.4 ? 4 : 3;
        targetMax = Math.max(2, Math.min(5, Math.min(targetMax, Math.max(2, maxWordsPerLine))));

        const charCount = current.reduce((acc, w) => acc + w.word.length + 1, 0);
        const shouldBreakForPause = gapFromPrev > 0.35 && current.length >= 1;
        const shouldBreakForClause = prevEndsClause && current.length >= 2;
        const shouldBreakForLength = current.length >= targetMax || charCount + word.word.length > 34;

        if (prevEndsSentence || shouldBreakForPause || shouldBreakForClause || shouldBreakForLength) {
          groups.push(finalizeGroup(current, groups.length));
          current = [];
        }
      }
    }

    current.push(word);
  }

  if (current.length > 0) {
    groups.push(finalizeGroup(current, groups.length));
  }

  return groups;
}
