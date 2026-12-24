import React, { useRef, useState } from 'react';
import { Upload, Film, Sparkles, Languages, Cpu, AlertCircle, CheckCircle2 } from 'lucide-react';

interface VideoUploaderProps {
  onGenerate: (file: File, language: string, modelSize: string, groqApiKey?: string) => Promise<void>;
  isProcessing: boolean;
  progress: number;
  stage: string;
  error: string | null;
}

export const VideoUploader: React.FC<VideoUploaderProps> = ({
  onGenerate,
  isProcessing,
  progress,
  stage,
  error,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [dragActive, setDragActive] = useState(false);
  const [language, setLanguage] = useState('auto');
  const [modelSize, setModelSize] = useState('small');
  const [groqApiKey, setGroqApiKey] = useState(() => localStorage.getItem('groq_api_key') || '');

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const file = files[0];
    setSelectedFile(file);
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
        <div className="w-full max-w-2xl space-y-8">
          <div className="text-center space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-300 text-xs font-medium">
              <Sparkles className="w-3.5 h-3.5" />
              AI-Powered Animated Video Captions
            </div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Turn speech into studio-grade animated captions
            </h1>
            <p className="text-sm sm:text-base text-zinc-400 max-w-xl mx-auto">
              Upload your video, get accurate word-level timestamps in English, Hindi, or Hinglish, customize animated styles in real time, and export in full quality.
            </p>
          </div>

          {/* Dropzone Card */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={() => setDragActive(false)}
            onDrop={handleDrop}
            onClick={() => !isProcessing && inputRef.current?.click()}
            className={`relative rounded-2xl border-2 border-dashed transition-all p-10 text-center cursor-pointer ${
              dragActive
                ? 'border-indigo-500 bg-indigo-500/10'
                : selectedFile
                ? 'border-emerald-500/50 bg-zinc-900/70'
                : 'border-zinc-800 bg-zinc-900/40 hover:border-zinc-700 hover:bg-zinc-900/70'
            } ${isProcessing ? 'pointer-events-none opacity-80' : ''}`}
          >
            <input
              ref={inputRef}
              type="file"
              accept=".mp4,.mov,.webm,video/mp4,video/quicktime,video/webm"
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
                    {formatSize(selectedFile.size)} • Click to replace video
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
                    Drag & drop your video here, or <span className="text-indigo-400">browse</span>
                  </p>
                  <p className="text-xs text-zinc-500 mt-1.5 flex items-center justify-center gap-1.5">
                    <Film className="w-3.5 h-3.5" />
                    Supports MP4, MOV, and WebM up to 500 MB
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
                disabled={isProcessing}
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
                disabled={isProcessing}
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
                Fast & Ultra-Accurate Cloud Engine (Optional Groq API Key — Whisper Large-v3-Turbo)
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
              disabled={isProcessing}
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
          {error && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-sm">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Processing Progress */}
          {isProcessing && (
            <div className="bg-zinc-900/80 border border-zinc-800 rounded-xl p-4 space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-200 font-medium">{stage}</span>
                <span className="text-indigo-400 font-mono">{progress}%</span>
              </div>
              <div className="h-2 bg-zinc-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-indigo-500 transition-all duration-300 rounded-full"
                  style={{ width: `${Math.max(4, progress)}%` }}
                />
              </div>
            </div>
          )}

          {/* Generate CTA */}
          <button
            type="button"
            disabled={!selectedFile || isProcessing}
            onClick={() => selectedFile && onGenerate(selectedFile, language, modelSize, groqApiKey)}
            className="w-full py-3.5 px-6 rounded-xl font-semibold text-sm text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-lg shadow-indigo-600/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            {isProcessing ? 'Generating Captions...' : 'Generate Captions'}
          </button>
        </div>
      </main>
    </div>
  );
};
