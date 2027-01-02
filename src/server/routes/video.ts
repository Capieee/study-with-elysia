import type { Hono } from 'hono';
import { objectSchema, optionalString, requiredString } from '../../shared/schemas';
import { AppError, success } from '../lib/errors';
import { parseSubtitles } from '../lib/subtitles';
import type { AppEnv } from '../types';

const youtubeIdSchema = /^[A-Za-z0-9_-]{11}$/;
const createVideoSchema = objectSchema({
  youtubeId: requiredString(11, 11),
  title: optionalString(true, 0, 120),
});
const subtitleSchema = objectSchema({ content: requiredString(1, 200_000) });
const noteSchema = objectSchema({
  startSec: (value, path, issues) => {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
      issues.push({ path, message: 'Expected a non-negative start time.' });
      return 0;
    }
    return value;
  },
  sentence: requiredString(1, 500),
  note: requiredString(1, 1000),
});

async function ownedVideo(d1: D1Database, id: string, userId: string): Promise<{ id: string; youtube_id: string; title: string } | null> {
  return d1.prepare('SELECT id, youtube_id, title FROM video_resources WHERE id = ? AND user_id = ? LIMIT 1')
    .bind(id, userId).first<{ id: string; youtube_id: string; title: string }>();
}

export function registerVideoRoutes(app: Hono<AppEnv>): void {
  app.get('/api/video', async (c) => {
    const rows = await c.env.DB.prepare(
      `SELECT vr.id, vr.youtube_id, vr.title, vr.created_at,
         (SELECT COUNT(*) FROM video_notes n WHERE n.video_id = vr.id) AS note_count,
         (SELECT provenance FROM subtitle_tracks st WHERE st.video_id = vr.id ORDER BY st.created_at DESC LIMIT 1) AS provenance,
         (SELECT cue_count FROM subtitle_tracks st WHERE st.video_id = vr.id ORDER BY st.created_at DESC LIMIT 1) AS cue_count
       FROM video_resources vr WHERE vr.user_id = ? ORDER BY vr.created_at DESC`,
    ).bind(c.get('session').user.id).all();
    return c.json(success({ items: rows.results ?? [] }));
  });

  app.post('/api/video', async (c) => {
    const input = createVideoSchema.parse(await c.req.json());
    if (!youtubeIdSchema.test(input.youtubeId)) {
      throw new AppError(400, 'VALIDATION_ERROR', 'YouTube video ID không hợp lệ.');
    }
    const userId = c.get('session').user.id;
    const existing = await c.env.DB.prepare(
      'SELECT id, youtube_id, title FROM video_resources WHERE user_id = ? AND youtube_id = ? LIMIT 1',
    ).bind(userId, input.youtubeId).first<{ id: string; youtube_id: string; title: string }>();
    if (existing) return c.json(success({ ...existing, created: false }));

    const id = crypto.randomUUID();
    await c.env.DB.prepare(
      'INSERT INTO video_resources (id, user_id, youtube_id, title, created_at) VALUES (?, ?, ?, ?, ?)',
    ).bind(id, userId, input.youtubeId, input.title ?? '', new Date().toISOString()).run();
    return c.json(success({ id, youtube_id: input.youtubeId, title: input.title ?? '', created: true }), 201);
  });

  app.get('/api/video/:id', async (c) => {
    const userId = c.get('session').user.id;
    const video = await ownedVideo(c.env.DB, c.req.param('id'), userId);
    if (!video) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy video.');
    const track = await c.env.DB.prepare(
      'SELECT provenance, format, cues_json, cue_count FROM subtitle_tracks WHERE video_id = ? ORDER BY created_at DESC LIMIT 1',
    ).bind(video.id).first<{ provenance: string; format: string; cues_json: string; cue_count: number }>();
    const notes = await c.env.DB.prepare(
      'SELECT id, start_sec, sentence, note, created_at FROM video_notes WHERE video_id = ? AND user_id = ? ORDER BY start_sec',
    ).bind(video.id, userId).all<{ id: string; start_sec: number; sentence: string; note: string; created_at: string }>();
    return c.json(success({
      id: video.id,
      youtubeId: video.youtube_id,
      title: video.title,
      subtitle: track ? {
        provenance: track.provenance,
        format: track.format,
        cueCount: track.cue_count,
        cues: JSON.parse(track.cues_json) as unknown,
      } : null,
      notes: (notes.results ?? []).map((n) => ({
        id: n.id, startSec: n.start_sec, sentence: n.sentence, note: n.note, createdAt: n.created_at,
      })),
    }));
  });

  app.post('/api/video/:id/subtitles', async (c) => {
    const userId = c.get('session').user.id;
    const video = await ownedVideo(c.env.DB, c.req.param('id'), userId);
    if (!video) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy video.');
    const { content } = subtitleSchema.parse(await c.req.json());
    let parsed: ReturnType<typeof parseSubtitles>;
    try {
      parsed = parseSubtitles(content);
    } catch (err) {
      const code = err instanceof Error ? err.message : 'INVALID_SUBTITLES';
      throw new AppError(400, code, 'Tệp phụ đề không hợp lệ (cần định dạng VTT/SRT có mốc thời gian).');
    }
    await c.env.DB.prepare(
      'INSERT INTO subtitle_tracks (id, video_id, provenance, format, cues_json, cue_count, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).bind(crypto.randomUUID(), video.id, 'user_provided', parsed.format,
      JSON.stringify(parsed.cues), parsed.cues.length, new Date().toISOString()).run();
    return c.json(success({ provenance: 'user_provided', format: parsed.format, cueCount: parsed.cues.length, cues: parsed.cues }), 201);
  });

  app.post('/api/video/:id/notes', async (c) => {
    const userId = c.get('session').user.id;
    const video = await ownedVideo(c.env.DB, c.req.param('id'), userId);
    if (!video) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy video.');
    const input = noteSchema.parse(await c.req.json());
    const id = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    await c.env.DB.prepare(
      'INSERT INTO video_notes (id, user_id, video_id, start_sec, sentence, note, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)',
    ).bind(id, userId, video.id, input.startSec, input.sentence, input.note, createdAt).run();
    return c.json(success({ id, startSec: input.startSec, sentence: input.sentence, note: input.note, createdAt }), 201);
  });

  app.delete('/api/video/notes/:noteId', async (c) => {
    await c.env.DB.prepare('DELETE FROM video_notes WHERE id = ? AND user_id = ?')
      .bind(c.req.param('noteId'), c.get('session').user.id).run();
    return c.json(success({ deleted: true }));
  });
}
