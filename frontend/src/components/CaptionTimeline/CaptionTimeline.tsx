import React from 'react';
import { CaptionGroup } from '../../../../shared/types';

interface CaptionTimelineProps {
  groups: CaptionGroup[];
  duration: number;
  currentTime: number;
  onSeek: (time: number) => void;
}

export const CaptionTimeline: React.FC<CaptionTimelineProps> = ({
  groups,
  duration,
  currentTime,
  onSeek,
}) => {
  const safeDuration = Math.max(0.1, duration);
  const playheadPct = Math.min(100, Math.max(0, (currentTime / safeDuration) * 100));

  return (
    <div className="h-40 bg-[#0D0D10] border-t border-zinc-800/80 flex flex-col shrink-0">
      <div className="px-4 py-1.5 border-b border-zinc-800/60 flex items-center justify-between text-[11px] text-zinc-400">
        <span className="font-medium text-zinc-300">Caption & Word Timestamp Timeline</span>
        <span>{groups.length} caption groups</span>
      </div>

      {/* Horizontal Group Strip */}
      <div className="relative flex-1 overflow-x-auto overflow-y-hidden px-4 py-2 flex items-center gap-2">
        {/* Progress indicator bar */}
        <div className="absolute top-0 left-0 right-0 h-0.5 bg-zinc-800/80 pointer-events-none">
          <div
            className="h-full bg-indigo-500 transition-all duration-75"
            style={{ width: `${playheadPct}%` }}
          />
        </div>

        {groups.length === 0 ? (
          <div className="text-xs text-zinc-500 mx-auto">No caption groups generated yet.</div>
        ) : (
          groups.map((group) => {
            const isActiveGroup = currentTime >= group.start && currentTime <= group.end;
            return (
              <div
                key={group.id}
                onClick={() => onSeek(group.start)}
                className={`shrink-0 rounded-xl border px-3 py-2 cursor-pointer transition-all ${
                  isActiveGroup
                    ? 'bg-indigo-500/15 border-indigo-500 shadow-sm shadow-indigo-500/10'
                    : 'bg-zinc-900/70 border-zinc-800 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-3 text-[10px] font-mono text-zinc-500 mb-1.5">
                  <span>{group.start.toFixed(2)}s</span>
                  <span>{group.end.toFixed(2)}s</span>
                </div>
                <div className="flex items-center gap-1">
                  {group.words.map((w) => {
                    const isActiveWord = currentTime >= w.start && currentTime <= w.end;
                    return (
                      <button
                        key={w.id}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSeek(w.start);
                        }}
                        title={`${w.start.toFixed(2)}s - ${w.end.toFixed(2)}s`}
                        className={`px-1.5 py-0.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                          isActiveWord
                            ? 'bg-indigo-500 text-white'
                            : 'bg-zinc-800/80 text-zinc-300 hover:bg-zinc-700'
                        }`}
                      >
                        {w.word}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
