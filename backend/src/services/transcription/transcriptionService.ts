import { spawn } from 'child_process';
import { PYTHON_BIN, TRANSCRIBE_WORKER } from '../../utils/paths';
import { CaptionGroup, TranscriptionResult, WordTimestamp } from '../../../../shared/types';
import { formatCaptionGroups } from '../../../../shared/captionFormatter';
import { GroupingMode } from '../../../../shared/types';

export interface TranscribeOptions {
  audioPath: string;
  modelSize?: string;
  language?: string;
  groupingMode: GroupingMode;
  maxWordsPerLine: number;
  onProgress: (progress: number, stage: string) => void;
}

export function runWhisperTranscription(opts: TranscribeOptions): Promise<TranscriptionResult> {
  return new Promise((resolve, reject) => {
    const modelSize = opts.modelSize || process.env.WHISPER_MODEL || 'small';
    const lang = opts.language || 'auto';

    const proc = spawn(PYTHON_BIN, [TRANSCRIBE_WORKER, opts.audioPath, modelSize, lang], {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    });

    let buffer = '';
    let stderr = '';
    let finalResult: any = null;

    proc.stdout.on('data', (chunk) => {
      buffer += chunk.toString('utf8');
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed) continue;
        try {
          const msg = JSON.parse(trimmed);
          if (msg.type === 'progress') {
            opts.onProgress(msg.progress, msg.stage);
          } else if (msg.type === 'result') {
            finalResult = msg;
          } else if (msg.type === 'error') {
            reject(new Error(msg.error || 'Transcription worker error'));
          }
        } catch {
          // Ignore non-JSON log lines
        }
      }
    });

    proc.stderr.on('data', (chunk) => {
      stderr += chunk.toString('utf8');
    });

    proc.on('error', (err) => {
      reject(new Error(`Failed to start Python transcription worker: ${err.message}`));
    });

    proc.on('close', (code) => {
      if (finalResult) {
        const words: WordTimestamp[] = finalResult.words || [];
        const groups: CaptionGroup[] = formatCaptionGroups(
          words,
          opts.groupingMode,
          opts.maxWordsPerLine
        );
        resolve({
          language: finalResult.language || 'en',
          languageProbability: finalResult.languageProbability || 0,
          duration: finalResult.duration || 0,
          words,
          groups,
        });
      } else if (code !== 0) {
        reject(
          new Error(
            `Transcription failed (exit ${code}): ${stderr.slice(-500) || 'Unknown error'}`
          )
        );
      } else {
        reject(new Error('Transcription worker exited without returning results.'));
      }
    });
  });
}
