import { CaptionGroup } from './types';

function formatSrtTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const totalMs = Math.round(safe * 1000);
  const ms = totalMs % 1000;
  const totalSec = Math.floor(totalMs / 1000);
  const s = totalSec % 60;
  const totalMin = Math.floor(totalSec / 60);
  const m = totalMin % 60;
  const h = Math.floor(totalMin / 60);

  return (
    String(h).padStart(2, '0') +
    ':' +
    String(m).padStart(2, '0') +
    ':' +
    String(s).padStart(2, '0') +
    ',' +
    String(ms).padStart(3, '0')
  );
}

/**
 * Generates standard SubRip (.srt) subtitle content from caption groups.
 */
export function generateSrtContent(groups: CaptionGroup[]): string {
  if (!groups || groups.length === 0) return '';

  return groups
    .map((group, idx) => {
      const start = formatSrtTime(group.start);
      const end = formatSrtTime(Math.max(group.start + 0.05, group.end));
      const text = group.words.map((w) => w.word).join(' ').trim();
      return `${idx + 1}\n${start} --> ${end}\n${text}`;
    })
    .join('\n\n')
    .concat('\n');
}
