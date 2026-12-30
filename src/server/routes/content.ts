import type { Hono } from 'hono';
import {
  createVocabularySchema,
  dictionaryQuerySchema,
  type Paginated,
  type VocabularyEntry,
} from '../../shared/content';
import {
  addFavorite,
  getCourseDetail,
  getVocabularyById,
  insertVocabulary,
  listFavorites,
  listSearchHistory,
  recordSearchHistory,
  removeFavorite,
  searchVocabulary,
} from '../db/contentRepository';
import { AppError, success } from '../lib/errors';
import type { Schema } from '../../shared/schemas';
import { requireRole } from '../middleware/auth';
import type { AppEnv } from '../types';

function parseQuery<T>(raw: Record<string, string | undefined>, schema: Schema<T>): T {
  return schema.parse(raw);
}

export function registerContentRoutes(app: Hono<AppEnv>): void {
  app.get('/api/dictionary', async (c) => {
    const query = parseQuery(c.req.query(), dictionaryQuerySchema);
    const result = await searchVocabulary(c.env.DB, query, c.get('session').user.id);
    if (query.q) {
      await recordSearchHistory(c.env.DB, c.get('session').user.id, 'dictionary', query.q);
    }
    return c.json(success(result));
  });

  app.get('/api/vocabulary', async (c) => {
    const query = parseQuery(c.req.query(), dictionaryQuerySchema);
    const result = await searchVocabulary(c.env.DB, query, c.get('session').user.id);
    if (query.q) {
      await recordSearchHistory(c.env.DB, c.get('session').user.id, 'vocabulary', query.q);
    }
    return c.json(success(result));
  });

  app.get('/api/vocabulary/:id', async (c) => {
    const entry = await getVocabularyById(
      c.env.DB,
      c.req.param('id'),
      c.get('session').user.id,
    );
    if (!entry) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy từ vựng.');
    return c.json(success(entry));
  });

  app.post('/api/vocabulary', requireRole('admin'), async (c) => {
    let raw: unknown;
    try {
      raw = await c.req.json();
    } catch {
      throw new AppError(400, 'VALIDATION_ERROR', 'Nội dung yêu cầu không phải JSON hợp lệ.');
    }
    const input = createVocabularySchema.parse(raw);
    const id = await insertVocabulary(c.env.DB, input);
    const entry = await getVocabularyById(c.env.DB, id, c.get('session').user.id);
    return c.json(success(entry), 201);
  });

  app.get('/api/courses', async (c) => {
    const course = await getCourseDetail(c.env.DB, 'hsk-3-0');
    return c.json(success(course ? [course] : []));
  });

  app.get('/api/courses/:slug', async (c) => {
    const course = await getCourseDetail(c.env.DB, c.req.param('slug'));
    if (!course) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy khoá học.');
    return c.json(success(course));
  });

  app.get('/api/favorites', async (c) => {
    const query = parseQuery(c.req.query(), dictionaryQuerySchema);
    const result: Paginated<VocabularyEntry> = await listFavorites(
      c.env.DB,
      c.get('session').user.id,
      query.page,
      Math.min(query.limit, 50),
    );
    return c.json(success(result));
  });

  app.post('/api/favorites/:entryId', async (c) => {
    const entry = await getVocabularyById(
      c.env.DB,
      c.req.param('entryId'),
      c.get('session').user.id,
    );
    if (!entry) throw new AppError(404, 'NOT_FOUND', 'Không tìm thấy từ vựng.');
    await addFavorite(c.env.DB, c.get('session').user.id, entry.id);
    return c.json(success({ favorited: true }));
  });

  app.delete('/api/favorites/:entryId', async (c) => {
    await removeFavorite(c.env.DB, c.get('session').user.id, c.req.param('entryId'));
    return c.json(success({ favorited: false }));
  });

  app.get('/api/search-history', async (c) => {
    const items = await listSearchHistory(c.env.DB, c.get('session').user.id);
    return c.json(success({ items }));
  });
}
