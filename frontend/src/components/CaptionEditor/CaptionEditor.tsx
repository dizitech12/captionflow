import React, { useState } from 'react';
import { Type, Palette, MoveVertical, Sliders, FileText } from 'lucide-react';
import { CaptionGroup, CaptionPosition, CaptionStyle, TextTransform, WordTimestamp } from '../../../../shared/types';
import { FONT_OPTIONS } from '../../../../shared/presets';
import { CaptionPresets } from '../CaptionPresets/CaptionPresets';

interface CaptionEditorProps {
  style: CaptionStyle;
  groups: CaptionGroup[];
  words: WordTimestamp[];
  currentTime: number;
  onChangeStyle: (patch: Partial<CaptionStyle>) => void;
  onEditWord: (wordId: string, newText: string) => void;
  onSeek: (time: number) => void;
}

type EditorTab = 'presets' | 'style' | 'transcript';

function toHexColor(color: string, fallback = '#000000'): string {
  if (/^#[0-9a-fA-F]{6}$/.test(color)) return color;
  return fallback;
}

export const CaptionEditor: React.FC<CaptionEditorProps> = ({
  style,
  groups,
  words,
  currentTime,
  onChangeStyle,
  onEditWord,
  onSeek,
}) => {
  const [tab, setTab] = useState<EditorTab>('presets');

  return (
    <div className="flex flex-col h-full bg-[#111114] border-r border-zinc-800/80">
      {/* Tab Bar */}
      <div className="grid grid-cols-3 border-b border-zinc-800/80 p-1.5 gap-1 bg-zinc-950/60">
        {(
          [
            { id: 'presets', label: 'Presets' },
            { id: 'style', label: 'Customize' },
            { id: 'transcript', label: 'Transcript' },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
              tab === t.id
                ? 'bg-zinc-800 text-white shadow-sm'
                : 'text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Panel Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {tab === 'presets' && (
          <CaptionPresets style={style} onChangeStyle={onChangeStyle} />
        )}

        {tab === 'style' && (
          <div className="space-y-6">
            {/* Typography */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Type className="w-3.5 h-3.5 text-indigo-400" />
                Typography
              </div>

              <div className="space-y-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3">
                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Font Family</label>
                  <select
                    value={style.fontFamily}
                    onChange={(e) => onChangeStyle({ fontFamily: e.target.value })}
                    className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 text-xs text-zinc-100"
                  >
                    {FONT_OPTIONS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Size</span>
                      <span className="font-mono text-zinc-300">{style.fontSize}px</span>
                    </div>
                    <input
                      type="range"
                      min={28}
                      max={96}
                      value={style.fontSize}
                      onChange={(e) => onChangeStyle({ fontSize: Number(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-zinc-400 block mb-1">Weight</label>
                    <select
                      value={style.fontWeight}
                      onChange={(e) => onChangeStyle({ fontWeight: Number(e.target.value) })}
                      className="w-full bg-zinc-950 border border-zinc-800 rounded-lg px-2 py-1.5 text-xs text-zinc-100"
                    >
                      <option value={500}>Medium (500)</option>
                      <option value={600}>SemiBold (600)</option>
                      <option value={700}>Bold (700)</option>
                      <option value={800}>ExtraBold (800)</option>
                      <option value={900}>Black (900)</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-xs text-zinc-400 block mb-1">Case</label>
                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'none', label: 'Original' },
                        { id: 'uppercase', label: 'UPPER' },
                        { id: 'lowercase', label: 'lower' },
                      ] as { id: TextTransform; label: string }[]
                    ).map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => onChangeStyle({ textTransform: c.id })}
                        className={`py-1.5 rounded-lg text-xs border transition-colors cursor-pointer ${
                          style.textTransform === c.id
                            ? 'bg-indigo-500/20 border-indigo-500 text-indigo-200'
                            : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                        }`}
                      >
                        {c.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Letter Spacing</span>
                      <span className="font-mono text-zinc-300">{style.letterSpacing}px</span>
                    </div>
                    <input
                      type="range"
                      min={-1}
                      max={8}
                      step={0.5}
                      value={style.letterSpacing}
                      onChange={(e) => onChangeStyle({ letterSpacing: Number(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Line Height</span>
                      <span className="font-mono text-zinc-300">{style.lineSpacing.toFixed(2)}</span>
                    </div>
                    <input
                      type="range"
                      min={1.0}
                      max={1.7}
                      step={0.05}
                      value={style.lineSpacing}
                      onChange={(e) => onChangeStyle({ lineSpacing: Number(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </section>

            {/* Colors */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Palette className="w-3.5 h-3.5 text-indigo-400" />
                Colors
              </div>

              <div className="grid grid-cols-2 gap-2 bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3">
                {[
                  { label: 'Main Text', key: 'textColor' as const },
                  { label: 'Highlight Word', key: 'highlightColor' as const },
                  { label: 'Highlight Box', key: 'highlightBgColor' as const },
                  { label: 'Outline', key: 'outlineColor' as const },
                  { label: 'Shadow', key: 'shadowColor' as const },
                  { label: 'Backdrop Box', key: 'boxBgColor' as const },
                ].map((item) => (
                  <label
                    key={item.key}
                    className="flex items-center justify-between gap-2 bg-zinc-950 border border-zinc-800 rounded-lg px-2.5 py-1.5 cursor-pointer"
                  >
                    <span className="text-[11px] text-zinc-300">{item.label}</span>
                    <input
                      type="color"
                      value={toHexColor(style[item.key], '#09090B')}
                      onChange={(e) => onChangeStyle({ [item.key]: e.target.value })}
                      className="w-5 h-5 rounded bg-transparent border-0 cursor-pointer"
                    />
                  </label>
                ))}
              </div>
            </section>

            {/* Position */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <MoveVertical className="w-3.5 h-3.5 text-indigo-400" />
                Position
              </div>

              <div className="space-y-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3">
                <div className="grid grid-cols-4 gap-1.5">
                  {(['top', 'center', 'bottom', 'custom'] as CaptionPosition[]).map((pos) => (
                    <button
                      key={pos}
                      type="button"
                      onClick={() => onChangeStyle({ position: pos })}
                      className={`py-1.5 rounded-lg text-xs capitalize border transition-colors cursor-pointer ${
                        style.position === pos
                          ? 'bg-indigo-500/20 border-indigo-500 text-indigo-200'
                          : 'bg-zinc-950 border-zinc-800 text-zinc-400 hover:text-zinc-200'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
                {style.position === 'custom' && (
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Vertical Position</span>
                      <span className="font-mono text-zinc-300">{style.customY}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={90}
                      value={style.customY}
                      onChange={(e) => onChangeStyle({ customY: Number(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg"
                    />
                  </div>
                )}
              </div>
            </section>

            {/* Appearance */}
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <Sliders className="w-3.5 h-3.5 text-indigo-400" />
                Appearance & Layout
              </div>

              <div className="space-y-3 bg-zinc-900/50 border border-zinc-800/80 rounded-xl p-3">
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { label: 'Text Outline', key: 'outlineEnabled' as const },
                    { label: 'Drop Shadow', key: 'shadowEnabled' as const },
                    { label: 'Background Box', key: 'backgroundBoxEnabled' as const },
                    { label: 'Rounded Pill', key: 'highlightBoxRounded' as const },
                  ].map((toggle) => (
                    <label
                      key={toggle.key}
                      className="flex items-center justify-between px-2.5 py-2 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-300 cursor-pointer"
                    >
                      <span>{toggle.label}</span>
                      <input
                        type="checkbox"
                        checked={style[toggle.key]}
                        onChange={(e) => onChangeStyle({ [toggle.key]: e.target.checked })}
                        className="accent-indigo-500 rounded"
                      />
                    </label>
                  ))}
                </div>

                {style.outlineEnabled && (
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Outline Thickness</span>
                      <span className="font-mono text-zinc-300">{style.outlineWidth}px</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={12}
                      value={style.outlineWidth}
                      onChange={(e) => onChangeStyle({ outlineWidth: Number(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg"
                    />
                  </div>
                )}

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Caption Width</span>
                      <span className="font-mono text-zinc-300">{style.captionWidth}%</span>
                    </div>
                    <input
                      type="range"
                      min={45}
                      max={95}
                      value={style.captionWidth}
                      onChange={(e) => onChangeStyle({ captionWidth: Number(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg"
                    />
                  </div>
                  <div>
                    <div className="flex justify-between text-xs text-zinc-400 mb-1">
                      <span>Words / Line</span>
                      <span className="font-mono text-zinc-300">{style.maxWordsPerLine}</span>
                    </div>
                    <input
                      type="range"
                      min={1}
                      max={8}
                      value={style.maxWordsPerLine}
                      onChange={(e) => onChangeStyle({ maxWordsPerLine: Number(e.target.value) })}
                      className="w-full h-1.5 bg-zinc-800 rounded-lg"
                    />
                  </div>
                </div>
              </div>
            </section>
          </div>
        )}

        {tab === 'transcript' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-400">
                <FileText className="w-3.5 h-3.5 text-indigo-400" />
                Editable Transcript ({words.length} words)
              </div>
            </div>
            {groups.length === 0 ? (
              <p className="text-xs text-zinc-500">No captions detected in this video.</p>
            ) : (
              <div className="space-y-2.5">
                {groups.map((grp) => (
                  <div
                    key={grp.id}
                    className="p-2.5 rounded-xl bg-zinc-900/60 border border-zinc-800/90 space-y-2"
                  >
                    <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
                      <button
                        type="button"
                        onClick={() => onSeek(grp.start)}
                        className="hover:text-indigo-400 transition-colors cursor-pointer"
                      >
                        {grp.start.toFixed(2)}s → {grp.end.toFixed(2)}s
                      </button>
                      <span>{grp.words.length} words</span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {grp.words.map((w) => {
                        const isActive = currentTime >= w.start && currentTime <= w.end;
                        return (
                          <input
                            key={w.id}
                            type="text"
                            value={w.word}
                            onClick={() => onSeek(w.start)}
                            onChange={(e) => onEditWord(w.id, e.target.value)}
                            style={{ width: `${Math.max(3, w.word.length + 1.5)}ch` }}
                            className={`px-1.5 py-0.5 rounded text-xs border focus:outline-none transition-colors ${
                              isActive
                                ? 'bg-indigo-500/25 border-indigo-500 text-white'
                                : 'bg-zinc-950 border-zinc-800 text-zinc-200 focus:border-indigo-500'
                            }`}
                          />
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
