import path from 'path';
import fs from 'fs';

export const ROOT_DIR = path.resolve(__dirname, '..', '..', '..');
export const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
export const STORAGE_DIR = path.join(ROOT_DIR, 'storage');
export const UPLOADS_DIR = path.join(STORAGE_DIR, 'uploads');
export const AUDIO_DIR = path.join(STORAGE_DIR, 'audio');
export const EXPORTS_DIR = path.join(STORAGE_DIR, 'exports');
export const TEMP_DIR = path.join(STORAGE_DIR, 'temporary');
export const FONTS_DIR = path.join(ROOT_DIR, 'assets', 'fonts');

export const PYTHON_BIN =
  process.platform === 'win32'
    ? path.join(BACKEND_DIR, '.venv', 'Scripts', 'python.exe')
    : path.join(BACKEND_DIR, '.venv', 'bin', 'python');
export const TRANSCRIBE_WORKER = path.join(BACKEND_DIR, 'workers', 'transcribe_worker.py');

export function ensureStorageDirs(): void {
  for (const dir of [UPLOADS_DIR, AUDIO_DIR, EXPORTS_DIR, TEMP_DIR, FONTS_DIR]) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

export function safeUnlink(filePath: string | undefined): void {
  if (!filePath) return;
  try {
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  } catch {
    // Best-effort cleanup
  }
}
