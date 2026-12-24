import { execFile, spawn } from 'child_process';
import { promisify } from 'util';
import { VideoMetadata } from '../../../../shared/types';

const execFileAsync = promisify(execFile);

function parseFps(rateStr: string | undefined): number {
  if (!rateStr) return 30;
  const parts = rateStr.split('/');
  if (parts.length === 2) {
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (den > 0 && Number.isFinite(num / den)) {
      return Math.round((num / den) * 100) / 100;
    }
  }
  const val = Number(rateStr);
  return Number.isFinite(val) && val > 0 ? val : 30;
}

export async function probeVideo(videoPath: string): Promise<VideoMetadata> {
  const { stdout } = await execFileAsync('ffprobe', [
    '-v', 'quiet',
    '-print_format', 'json',
    '-show_format',
    '-show_streams',
    videoPath,
  ]);

  const data = JSON.parse(stdout);
  const streams: any[] = data.streams || [];
  const videoStream = streams.find((s) => s.codec_type === 'video');
  const audioStream = streams.find((s) => s.codec_type === 'audio');

  if (!videoStream) {
    throw new Error('No video stream found in uploaded file.');
  }

  let width = Number(videoStream.width) || 1920;
  let height = Number(videoStream.height) || 1080;

  const sideData = Array.isArray(videoStream.side_data_list) ? videoStream.side_data_list : [];
  const rotSide = sideData.find((d: any) => typeof d.rotation === 'number');
  const rawRot = Number(rotSide?.rotation ?? videoStream.tags?.rotate ?? 0);
  const absRot = Math.abs(rawRot) % 360;
  if (absRot === 90 || absRot === 270) {
    [width, height] = [height, width];
  }
  const duration =
    Number(data.format?.duration) ||
    Number(videoStream.duration) ||
    0;
  const fps = parseFps(videoStream.r_frame_rate || videoStream.avg_frame_rate);

  return {
    width,
    height,
    duration,
    fps: Math.max(1, Math.min(60, fps)),
    hasAudio: Boolean(audioStream),
    codec: videoStream.codec_name || 'unknown',
  };
}

export function extractAudio(videoPath: string, audioOutPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const proc = spawn('ffmpeg', [
      '-y',
      '-i', videoPath,
      '-vn',
      '-af', 'highpass=f=80,dynaudnorm=f=150:g=15',
      '-acodec', 'pcm_s16le',
      '-ar', '16000',
      '-ac', '1',
      audioOutPath,
    ]);

    let stderr = '';
    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to start FFmpeg: ${err.message}`));
    });

    proc.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`Audio extraction failed (code ${code}): ${stderr.slice(-400)}`));
      }
    });
  });
}
