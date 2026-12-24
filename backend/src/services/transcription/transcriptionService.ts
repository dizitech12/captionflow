import fs from 'fs';
import path from 'path';
import { spawn } from 'child_process';
import { PYTHON_BIN, TRANSCRIBE_WORKER, BACKEND_DIR } from '../../utils/paths';
import { CaptionGroup, GroupingMode, TranscriptionResult, WordTimestamp } from '../../../../shared/types';
import { formatCaptionGroups } from '../../../../shared/captionFormatter';

export interface TranscribeOptions {
  audioPath: string;
  modelSize?: string;
  language?: string;
  groqApiKey?: string;
  groupingMode: GroupingMode;
  maxWordsPerLine: number;
  onProgress: (progress: number, stage: string) => void;
}

function normalizeWordsViaPython(words: WordTimestamp[]): Promise<WordTimestamp[]> {
  return new Promise((resolve) => {
    const workerDir = path.join(BACKEND_DIR, 'workers');
    const script =
      'import sys, json; sys.path.insert(0, sys.argv[1]); ' +
      'from number_normalizer import normalize_numbers_in_words; ' +
      'data = json.loads(sys.stdin.read()); ' +
      'print(json.dumps(normalize_numbers_in_words(data), ensure_ascii=False))';

    const proc = spawn(PYTHON_BIN, ['-c', script, workerDir], {
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' },
    });

    let out = '';
    proc.stdout.on('data', (c) => (out += c.toString('utf8')));
    proc.on('close', (code) => {
      if (code === 0) {
        try {
          resolve(JSON.parse(out));
          return;
        } catch {
          // fallback below
        }
      }
      resolve(words);
    });
    proc.on('error', () => resolve(words));
    proc.stdin.write(JSON.stringify(words));
    proc.stdin.end();
  });
}

async function runGroqTranscription(opts: TranscribeOptions, apiKey: string): Promise<TranscriptionResult> {
  opts.onProgress(20, 'Transcribing with Groq Whisper Large-v3-Turbo...');

  const audioBuf = fs.readFileSync(opts.audioPath);
  const form = new FormData();
  form.append('file', new Blob([audioBuf], { type: 'audio/wav' }), 'audio.wav');
  form.append('model', 'whisper-large-v3-turbo');
  form.append('response_format', 'verbose_json');
  form.append('timestamp_granularities[]', 'word');
  if (opts.language && opts.language !== 'auto') {
    form.append('language', opts.language);
  }

  const res = await fetch('https://api.groq.com/openai/v1/audio/transcriptions', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Groq API error (${res.status}): ${errText.slice(0, 250)}`);
  }

  const data: any = await res.json();
  opts.onProgress(85, 'Normalizing numbers & formatting captions...');

  const rawWords: WordTimestamp[] = (data.words || [])
    .map((w: any, idx: number) => ({
      id: `w_${idx + 1}`,
      word: String(w.word || '').trim(),
      start: Math.max(0, Number(w.start) || 0),
      end: Math.max((Number(w.start) || 0) + 0.04, Number(w.end) || 0.04),
      confidence: 0.95,
    }))
    .filter((w: WordTimestamp) => w.word.length > 0);

  const normalizedWords = await normalizeWordsViaPython(rawWords);
  const groups = formatCaptionGroups(normalizedWords, opts.groupingMode, opts.maxWordsPerLine);

  return {
    language: data.language || opts.language || 'en',
    languageProbability: 0.99,
    duration: Number(data.duration) || 0,
    words: normalizedWords,
    groups,
  };
}

export function runWhisperTranscription(opts: TranscribeOptions): Promise<TranscriptionResult> {
  const groqKey = opts.groqApiKey?.trim() || process.env.GROQ_API_KEY?.trim();
  if (groqKey) {
    return runGroqTranscription(opts, groqKey);
  }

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
