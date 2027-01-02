export interface SubtitleCue {
  start: number;
  end: number;
  text: string;
}

const TIME_PATTERN = /(\d{1,2}):(\d{2}):(\d{2})[.,](\d{1,3})|(\d{2}):(\d{2})[.,](\d{1,3})/;

function parseTimestamp(raw: string): number {
  const m = TIME_PATTERN.exec(raw);
  if (!m) return NaN;
  if (m[1]) return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) + Number(m[4].padEnd(3, '0')) / 1000;
  return Number(m[5]) * 60 + Number(m[6]) + Number(m[7].padEnd(3, '0')) / 1000;
}

/** Parses user-supplied SRT/VTT text into verified timestamp cues; never fabricates content. */
export function parseSubtitles(raw: string): { format: 'vtt' | 'srt'; cues: SubtitleCue[] } {
  if (raw.length > 200_000) throw new Error('SUBTITLE_TOO_LARGE');
  const format = /^WEBVTT/i.test(raw.trimStart()) ? 'vtt' : 'srt';
  const normalized = raw.replace(/\r\n/g, '\n').replace(/^WEBVTT[^\n]*\n/i, '');
  const blocks = normalized.split(/\n\s*\n/);
  const cues: SubtitleCue[] = [];

  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const timeLineIndex = lines.findIndex((l) => l.includes('-->'));
    if (timeLineIndex < 0) continue;
    const [startRaw, endRaw] = lines[timeLineIndex].split('-->').map((s) => s.trim());
    const start = parseTimestamp(startRaw);
    const end = parseTimestamp(endRaw);
    const text = lines.slice(timeLineIndex + 1).join(' ').trim();
    if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start || !text) continue;
    cues.push({ start, end, text: text.slice(0, 500) });
  }
  if (cues.length === 0) throw new Error('NO_VALID_CUES');
  return { format, cues };
}

export function activeCueIndex(cues: SubtitleCue[], currentSec: number): number {
  return cues.findIndex((c) => currentSec >= c.start && currentSec <= c.end);
}
