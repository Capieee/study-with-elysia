import type {
  CourseDetail,
  Paginated,
  VocabularyEntry,
} from '../../../shared/content';
import { apiRequest } from './apiClient';

export interface DictionaryParams {
  q?: string;
  page?: number;
  limit?: number;
  hskLevel?: number;
  source?: 'self_authored' | 'cvdict_starter';
}

export function queryString(params: DictionaryParams): string {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  if (params.limit && params.limit !== 20) sp.set('limit', String(params.limit));
  if (params.hskLevel) sp.set('hskLevel', String(params.hskLevel));
  if (params.source) sp.set('source', params.source);
  const s = sp.toString();
  return s ? `?${s}` : '';
}

export async function searchDictionary(
  params: DictionaryParams,
  token: string,
): Promise<Paginated<VocabularyEntry>> {
  return apiRequest<Paginated<VocabularyEntry>>(`/dictionary${queryString(params)}`, { token });
}

export async function listCourses(token: string): Promise<CourseDetail[]> {
  return apiRequest<CourseDetail[]>('/courses', { token });
}

export async function setFavorite(entryId: string, favorited: boolean, token: string): Promise<void> {
  await apiRequest(`/favorites/${encodeURIComponent(entryId)}`, {
    method: favorited ? 'POST' : 'DELETE',
    token,
  });
}

export async function getSearchHistory(
  token: string,
): Promise<{ items: Array<{ id: string; kind: string; query: string; createdAt: string }> }> {
  return apiRequest('/search-history', { token });
}

export async function listFavorites(
  page: number,
  token: string,
): Promise<Paginated<VocabularyEntry>> {
  return apiRequest<Paginated<VocabularyEntry>>(`/favorites${page > 1 ? `?page=${page}` : ''}`, { token });
}
