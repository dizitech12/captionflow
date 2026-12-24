import React from 'react';
import { Sparkles, Layers } from 'lucide-react';
import { ANIMATION_PRESETS, DESIGN_THEME_PRESETS } from '../../../../shared/presets';
import { CaptionStyle, GroupingMode } from '../../../../shared/types';

interface CaptionPresetsProps {
  style: CaptionStyle;
  onChangeStyle: (patch: Partial<CaptionStyle>) => void;
}

const GROUPING_OPTIONS: { id: GroupingMode; label: string; desc: string }[] = [
  { id: 'auto', label: 'Automatic', desc: '2–5 words adapted to speech speed' },
  { id: 'one_word', label: 'One Word', desc: 'Single word punchy captions' },
  { id: 'two_three_words', label: '2–3 Words', desc: 'Tight rhythmic phrases' },
  { id: 'full_sentence', label: 'Full Sentence', desc: 'Complete sentence blocks' },
];

export const CaptionPresets: React.FC<CaptionPresetsProps> = ({ style, onChangeStyle }) => {
  return (
    <div className="space-y-6">
      {/* Quick Design Themes */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
          Design Themes
        </div>
        <div className="grid grid-cols-2 gap-2">
          {DESIGN_THEME_PRESETS.map((theme) => (
            <button
              key={theme.id}
              type="button"
              onClick={() => onChangeStyle(theme.style)}
              className="text-left p-2.5 rounded-xl border border-zinc-800 bg-zinc-900/60 hover:border-indigo-500/60 hover:bg-zinc-900 transition-all cursor-pointer"
            >
              <div className="text-xs font-semibold text-zinc-100">{theme.name}</div>
              <div className="text-[11px] text-zinc-500 mt-0.5 line-clamp-2">{theme.description}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Grouping Mode */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Layers className="w-3.5 h-3.5 text-indigo-400" />
          Caption Grouping
        </div>
        <div className="grid grid-cols-2 gap-2">
          {GROUPING_OPTIONS.map((opt) => {
            const active = style.groupingMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeStyle({ groupingMode: opt.id })}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/15'
                    : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                }`}
              >
                <div className="text-xs font-semibold text-zinc-100">{opt.label}</div>
                <div className="text-[11px] text-zinc-400 mt-0.5">{opt.desc}</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* 10 Animated Presets */}
      <div className="space-y-2.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Animation Presets (10)
        </div>
        <div className="grid grid-cols-2 gap-2">
          {ANIMATION_PRESETS.map((preset) => {
            const active = style.preset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChangeStyle({ preset: preset.id })}
                className={`text-left p-2.5 rounded-xl border transition-all cursor-pointer ${
                  active
                    ? 'border-indigo-500 bg-indigo-500/15 shadow-sm shadow-indigo-500/10'
                    : 'border-zinc-800 bg-zinc-900/50 hover:border-zinc-700'
                }`}
              >
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-semibold text-zinc-100 truncate">{preset.name}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-md font-medium ${
                      active ? 'bg-indigo-500 text-white' : 'bg-zinc-800 text-zinc-400'
                    }`}
                  >
                    {preset.badge}
                  </span>
                </div>
                <p className="text-[11px] text-zinc-400 mt-1 line-clamp-2">{preset.description}</p>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
