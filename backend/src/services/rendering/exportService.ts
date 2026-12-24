import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { CaptionGroup, CaptionStyle, VideoMetadata } from '../../../../shared/types';
import { findActiveGroup, renderCaptionFrame } from '../../../../shared/captionRenderer';
import { FONTS_DIR } from '../../utils/paths';

let fontsRegistered = false;

export function registerBundledFonts(): void {
  if (fontsRegistered) return;
  fontsRegistered = true;
  if (!fs.existsSync(FONTS_DIR)) return;

  const files = fs.readdirSync(FONTS_DIR);
  for (const file of files) {
    if (/\.(ttf|otf|woff2?)$/i.test(file)) {
      const fullPath = path.join(FONTS_DIR, file);
      const familyGuess = file.replace(/[-_](Regular|Bold|ExtraBold|SemiBold|Medium|Black)?\.(ttf|otf|woff2?)$/i, '');
      try {
        GlobalFonts.registerFromPath(fullPath, familyGuess);
      } catch {
        // Ignore font registration errors for individual files
      }
    }
  }
}

export interface ExportOptions {
  videoPath: string;
  outputPath: string;
  metadata: VideoMetadata;
  groups: CaptionGroup[];
  style: CaptionStyle;
  onProgress: (progress: number, stage: string) => void;
}

export async function renderCaptionedVideo(opts: ExportOptions): Promise<void> {
  registerBundledFonts();

  const { videoPath, outputPath, metadata, groups, style, onProgress } = opts;
  const width = metadata.width;
  const height = metadata.height;
  const fps = Math.max(1, Math.min(60, metadata.fps || 30));
  const duration = Math.max(0.1, metadata.duration);
  const totalFrames = Math.ceil(duration * fps);

  onProgress(5, 'Initializing frame-based caption renderer...');

  const canvas = createCanvas(width, height);
  const ctx = canvas.getContext('2d');
  const emptyFrame = Buffer.alloc(width * height * 4);

  const ffmpegArgs = [
    '-y',
    '-i', videoPath,
    '-f', 'rawvideo',
    '-pixel_format', 'rgba',
    '-video_size', `${width}x${height}`,
    '-framerate', String(fps),
    '-i', 'pipe:0',
    '-filter_complex', '[0:v][1:v]overlay=0:0:shortest=1[outv]',
    '-map', '[outv]',
    '-map', '0:a?',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '18',
    '-pix_fmt', 'yuv420p',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-movflags', '+faststart',
    outputPath,
  ];

  const ffmpeg = spawn('ffmpeg', ffmpegArgs);

  let stderr = '';
  let pipeBroken = false;

  ffmpeg.stderr.on('data', (chunk) => {
    stderr += chunk.toString();
  });

  ffmpeg.stdin.on('error', () => {
    pipeBroken = true;
  });

  const closePromise = new Promise<void>((resolve, reject) => {
    ffmpeg.on('error', (err) => reject(new Error(`FFmpeg error: ${err.message}`)));
    ffmpeg.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Video export failed (code ${code}): ${stderr.slice(-500)}`));
    });
  });

  try {
    for (let frameIdx = 0; frameIdx < totalFrames; frameIdx++) {
      if (pipeBroken) break;
      const currentTime = frameIdx / fps;
      const activeGroup = findActiveGroup(groups, currentTime);

      let frameBuf: Buffer;
      if (!activeGroup) {
        frameBuf = emptyFrame;
      } else {
        renderCaptionFrame(ctx as any, width, height, currentTime, groups, style, true);
        const imgData = ctx.getImageData(0, 0, width, height);
        frameBuf = Buffer.from(imgData.data.buffer, imgData.data.byteOffset, imgData.data.byteLength);
      }

      const canContinue = ffmpeg.stdin.write(frameBuf);
      if (!canContinue && !pipeBroken) {
        await new Promise<void>((resolve) => {
          ffmpeg.stdin.once('drain', resolve);
        });
      }

      if (frameIdx % Math.max(1, Math.floor(fps / 2)) === 0 || frameIdx === totalFrames - 1) {
        const pct = 8 + Math.round(((frameIdx + 1) / totalFrames) * 88);
        onProgress(Math.min(96, pct), `Rendering captions (${frameIdx + 1}/${totalFrames} frames)...`);
      }
    }

    if (!pipeBroken) {
      ffmpeg.stdin.end();
    }

    onProgress(97, 'Finalizing MP4 container...');
    await closePromise;
    onProgress(100, 'Export complete!');
  } catch (err) {
    try {
      ffmpeg.kill('SIGKILL');
    } catch {
      // ignore
    }
    throw err;
  }
}
