import { describe, expect, it } from 'vitest';
import { activeCueIndex, parseSubtitles } from '../../src/server/lib/subtitles';

describe('user-provided subtitle parser', () => {
  it('parses SRT cues with comma milliseconds', () => {
    const { format, cues } = parseSubtitles(
      '1\n00:00:01,500 --> 00:00:03,000\n你好\n\n2\n00:00:04,000 --> 00:00:05,200\n谢谢',
    );
    expect(format).toBe('srt');
    expect(cues).toEqual([
      { start: 1.5, end: 3, text: '你好' },
      { start: 4, end: 5.2, text: '谢谢' },
    ]);
  });

  it('parses WEBVTT cues with mm:ss timestamps', () => {
    const { format, cues } = parseSubtitles('WEBVTT\n\n00:01.000 --> 00:02.500\nNǐ hǎo');
    expect(format).toBe('vtt');
    expect(cues[0]).toEqual({ start: 1, end: 2.5, text: 'Nǐ hǎo' });
  });

  it('finds active cue by timestamp', () => {
    const { cues } = parseSubtitles('WEBVTT\n\n00:00.000 --> 00:01.000\n一\n\n00:01.500 --> 00:03.000\n二');
    expect(activeCueIndex(cues, 0.5)).toBe(0);
    expect(activeCueIndex(cues, 1.2)).toBe(-1);
    expect(activeCueIndex(cues, 2)).toBe(1);
  });

  it('rejects content without valid timestamped cues', () => {
    expect(() => parseSubtitles('just plain text')).toThrow('NO_VALID_CUES');
  });
});
