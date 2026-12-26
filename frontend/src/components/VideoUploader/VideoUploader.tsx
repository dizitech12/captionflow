import React, { useRef, useState } from 'react';
import {
  Upload,
  Film,
  Sparkles,
  Languages,
  Cpu,
  AlertCircle,
  CheckCircle2,
  Music,
  FileText,
  Download,
  Copy,
  Check,
} from 'lucide-react';
import { convertAudioToSrt, pollJob } from '../../services/api';
import { generateSrtContent } from '../../../../shared/srtExport';

interface VideoUploaderProps {
  onGenerate: (file: File, language: string, modelSize: string, groqApiKey?: string) => Promise<void>;
  isProcessing: boolean;
  progress: number;
  stage: string;
  error: string | null;
}

type UploadMode = 'video' | 'audio_srt';

export const VideoUploader: React.FC<VideoUploaderProps> = ({
  onGenerate,
  isProcessing,
  progress,
  stage,
  error,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [mode, setMode] = useState<UploadMode>('video');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [language, setLanguage] = useState('auto');
  const [modelSize, setModelSize] = useState('small');
  const [groqApiKey, setGroqApiKey] = useState(() => localStorage.getItem('groq_api_key') || '');

  // Audio-to-SRT local state
  const [srtProcessing, setSrtProcessing] = useState(false);
  const [srtProgress, setSrtProgress] = useState(0);
  const [srtStage, setSrtStage] = useState('');
  const [srtError, setSrtError] = useState<string | null>(null);
  const [srtText, setSrtText] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const busy = isProcessing || srtProcessing;
  const activeProgress = mode === 'video' ? progress : srtProgress;
  const activeStage = mode === 'video' ? stage : srtStage;
  const activeError = mode === 'video' ? error : srtError;

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setSelectedFile(files[0]);
    setSrtText(null);
    setSrtError(null);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragActive(false);
    handleFiles(e.dataTransfer.files);
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  const handleAudioToSrt = async () => {
    if (!selectedFile) return;
    setSrtError(null);
    setSrtText(null);
    setSrtProcessing(true);
    setSrtProgress(10);
    setSrtStage('Uploading audio...');

    try {
      const job = await convertAudioToSrt(selectedFile, language, modelSize, groqApiKey);
      const finalJob = await pollJob(job.id, (j) => {
        setSrtProgress(Math.max(15, j.progress));
        setSrtStage(j.stage);
      });

      if (finalJob.status === 'failed') {
        throw new Error(finalJob.error || 'Audio-to-SRT conversion failed');
      }

      const groups = finalJob.transcription?.groups || [];
      const srt = generateSrtContent(groups);
      setSrtText(srt || '');
    } catch (err: any) {
      setSrtError(err?.message || 'Failed to convert audio to SRT.');
    } finally {
      setSrtProcessing(false);
    }
  };

  const downloadSrtFile = () => {
    if (!srtText) return;
    const baseName = selectedFile
      ? selectedFile.name.replace(/\.[^.]+$/, '')
      : 'audio_transcript';
    const blob = new Blob([srtText], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${baseName}.srt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const copySrtText = async () => {
    if (!srtText) return;
    await navigator.clipboard.writeText(srtText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const switchMode = (nextMode: UploadMode) => {
    if (busy || nextMode === mode) return;
    setMode(nextMode);
    setSelectedFile(null);
    setSrtText(null);
    setSrtError(null);
  };

  return (
    <div className="min-h-screen bg-[#09090B] flex flex-col">
      {/* Top Header */}
      <header className="border-b border-zinc-800/80 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Sparkles className="w-4 h-4 text-white" />
          </div>
          <span className="font-semibold text-base tracking-tight text-white">
            CaptionFlow <span className="text-indigo-400">AI</span>
          </span>
        </div>
        <div className="text-xs text-zinc-400 hidden sm:flex items-center gap-4">
          <span>English • Hindi • Hinglish</span>
          <span className="h-3 w-px bg-zinc-800" />
          <span>Word-Level Whisper Alignment</span>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-2xl space-y-6">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Animated Video Captions & Audio to SRT
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              {mode === 'video'
                ? 'Turn speech into studio-grade animated captions'
                : 'Convert any audio file into accurate SRT subtitles'}
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto">
              {mode === 'video'
                ? 'Upload your video, get accurate word-level timestamps in English, Hindi, or Hinglish, customize animated styles in real time, and export in full quality.'
                : 'Upload an MP3, WAV, M4A, AAC, OGG, or FLAC audio file and convert it to a timestamped .SRT subtitle file in seconds.'}
            </p>
          </div>

          {/* Mode Toggle */}
          <div className="flex justify-center">
            <div className="inline-flex p-1 rounded-xl bg-zinc-900 border border-zinc-800">
              <button
                type="button"
                disabled={busy}
                onClick={() => switchMode('video')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                  mode === 'video'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Film className="w-4 h-4" />
                Video Captions
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => switchMode('audio_srt')}
                className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                  mode === 'audio_srt'
                    ? 'bg-indigo-600 text-white shadow-sm'
                    : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                <Music className="w-4 h-4" />
                Audio to SRT
              </button>
            </div>
          </div>

          {/* Dropzone Card */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => !busy && inputRef.current?.click()}
            className={`relative rounded-2xl border-2 border-dashed transition-all p-10 text-center cursor-pointer ${
              dragActive
                ? 'border-indigo-500 bg-indigo-500/10'
                : selectedFile
                ? 'border-emerald-500/50 bg-zinc-900/70'
                : 'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/70'
            } ${busy ? 'pointer-events-none opacity-80' : ''}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept={
                mode === 'video'
                  ? '.mp4,.mov,.webm,video/mp4,video/quicktime,video/webm'
                  : '.mp3,.wav,.m4a,.aac,.ogg,.flac,.opus,.webm,.mp4,audio/*'
              }
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />

            {selectedFile ? (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white truncate max-w-md mx-auto">
                    {selectedFile.name}
                  </p>
                  <p className="text-xs text-zinc-400 mt-1">
                    {formatSize(selectedFile.size)} • Click to replace {mode === 'video' ? 'video' : 'audio'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <div className="w-12 h-12 rounded-xl bg-zinc-800 text-zinc-300 flex items-center justify-center mx-auto">
                  <Upload className="w-6 h-6" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">
                    Drag & drop your {mode === 'video' ? 'video' : 'audio'} here, or{' '}
                    <span className="text-indigo-400">browse</span>
                  </p>
                  <p className="text-xs text-zinc-500 mt-1.5 flex items-center justify-center gap-1.5">
                    {mode === 'video' ? (
                      <>
                        <Film className="w-3.5 h-3.5" />
                        Supports MP4, MOV, and WebM up to 500 MB
                      </>
                    ) : (
                      <>
                        <Music className="w-3.5 h-3.5" />
                        Supports MP3, WAV, M4A, AAC, OGG, FLAC, and OPUS
                      </>
                    )}
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* Options Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3.5">
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-400 mb-2">
                <Languages className="w-3.5 h-3.5 text-indigo-400" />
                Spoken Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                disabled={busy}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="auto">Auto-Detect (English / Hindi / Hinglish)</option>
                <option value="en">English</option>
                <option value="hi">Hindi / Hinglish</option>
              </select>
            </div>

            <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3.5">
              <label className="flex items-center gap-2 text-xs font-medium text-zinc-400 mb-2">
                <Cpu className="w-3.5 h-3.5 text-indigo-400" />
                AI Transcription Model
              </label>
              <select
                value={modelSize}
                onChange={(e) => setModelSize(e.target.value)}
                disabled={busy}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-sm text-zinc-100 focus:outline-none focus:border-indigo-500"
              >
                <option value="base">Fast (Whisper Base)</option>
                <option value="small">Balanced (Whisper Small — Recommended)</option>
                <option value="medium">High Accuracy (Whisper Medium)</option>
              </select>
            </div>
          </div>

          {/* Optional Turbo Cloud Key (Groq Large-v3) */}
          <div className="bg-zinc-900/60 border border-zinc-800 rounded-xl p-3.5">
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-medium text-zinc-400">
                Fast & Ultra-Accurate Cloud Engine (Optional Groq API Key — Whisper Large-v3)
              </label>
              <a
                href="https://console.groq.com/keys"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] text-indigo-400 hover:underline"
              >
                Get free key
              </a>
            </div>
            <input
              type="password"
              value={groqApiKey}
              disabled={busy}
              onChange={(e) => {
                const v = e.target.value;
                setGroqApiKey(v);
                localStorage.setItem('groq_api_key', v);
              }}
              placeholder="gsk_... (leave empty to use local CPU Whisper)"
              className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-3 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Error Banner */}
          {activeError && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{activeError}</span>
            </div>
          )}

          {/* Processing Progress */}
          {busy && (
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-200 font-medium">{activeStage}</span>
                <span className="text-indigo-400 font-mono">{activeProgress}%</span>
              </div>
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all duration-300 rounded-full"
                  style={{ width: `${Math.max(4, activeProgress)}%` }}
                />
              </div>
            </div>
          )}

          {/* Audio-to-SRT Result Box */}
          {mode === 'audio_srt' && srtText !== null && (
            <div className="bg-zinc-900/80 border border-emerald-500/30 rounded-2xl p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-emerald-300">
                  <FileText className="w-4 h-4" />
                  SRT Subtitles Ready
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={copySrtText}
                    className="px-3 py-1.5 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-xs font-medium text-zinc-200 flex items-center gap-1.5 cursor-pointer"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    onClick={downloadSrtFile}
                    className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .SRT
                  </button>
                </div>
              </div>
              <textarea
                readOnly
                value={srtText || 'No speech detected in audio.'}
                rows={7}
                className="w-full bg-zinc-950 border border-zinc-800 rounded-xl p-3 text-xs font-mono text-zinc-200 focus:outline-none resize-y"
              />
            </div>
          )}

          {/* Primary CTA */}
          {mode === 'video' ? (
            <button
              type="button"
              disabled={!selectedFile || busy}
              onClick={() => selectedFile && onGenerate(selectedFile, language, modelSize, groqApiKey)}
              className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" />
              {busy ? 'Generating Captions...' : 'Generate Captions'}
            </button>
          ) : (
            <button
              type="button"
              disabled={!selectedFile || busy}
              onClick={handleAudioToSrt}
              className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer"
            >
              <FileText className="w-4 h-4" />
              {busy ? 'Converting Audio to SRT...' : 'Convert to SRT'}
            </button>
          )}
        </div>
      </main>
    </div>
  );
};
