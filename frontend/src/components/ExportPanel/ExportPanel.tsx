import React from 'react';
import { Download, X, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { JobState } from '../../../../shared/types';
import { apiUrl } from '../../services/api';

interface ExportPanelProps {
  isOpen: boolean;
  job: JobState | null;
  error: string | null;
  onClose: () => void;
}

export const ExportPanel: React.FC<ExportPanelProps> = ({ isOpen, job, error, onClose }) => {
  if (!isOpen) return null;

  const isDone = job?.status === 'completed' && Boolean(job.resultUrl);
  const isFailed = job?.status === 'failed' || Boolean(error);

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-[#111114] border border-zinc-800 rounded-2xl p-6 shadow-2xl space-y-5">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-semibold text-white">Export Captioned Video</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {isFailed ? (
          <div className="p-4 rounded-xl bg-red-500/10 border border-red-500/30 flex items-start gap-3 text-sm text-red-300">
            <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
            <div>
              <p className="font-medium">Export Failed</p>
              <p className="text-xs text-red-300/80 mt-1">{error || job?.error || 'An error occurred during rendering.'}</p>
            </div>
          </div>
        ) : isDone ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center gap-3 text-emerald-300">
              <CheckCircle2 className="w-5 h-5 shrink-0" />
              <div>
                <p className="text-sm font-medium">Your video is ready!</p>
                <p className="text-xs text-emerald-300/80 mt-0.5">
                  H.264 MP4 rendered with synchronized animated captions.
                </p>
              </div>
            </div>
            <a
              href={apiUrl(job!.resultUrl!)}
              download
              className="w-full py-3 px-4 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              Download Captioned MP4
            </a>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2.5 text-sm text-zinc-200">
              <Loader2 className="w-4 h-4 text-indigo-400 animate-spin" />
              <span>{job?.stage || 'Preparing FFmpeg render...'}</span>
            </div>
            <div className="h-2.5 bg-zinc-800 rounded-full overflow-hidden">
              <div
                className="h-full bg-indigo-500 transition-all duration-300 rounded-full"
                style={{ width: `${Math.max(4, job?.progress || 0)}%` }}
              />
            </div>
            <div className="flex justify-between text-xs text-zinc-500">
              <span>Rendering frame-accurate caption overlay</span>
              <span className="font-mono text-indigo-400">{job?.progress || 0}%</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
