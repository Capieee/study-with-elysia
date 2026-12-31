import type {
  CourseDetail,
  Paginated,
  VocabularyEntry,
} from '../../../shared/content';
import type { PlacementQuestion, PlacementScore } from '../../../shared/placement';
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

export interface GrammarEntry {
  id: string;
  title: string;
  pinyin: string | null;
  structure: string;
  usageVi: string;
  hskLevel: number | null;
  category: string | null;
  commonMistakesVi: string | null;
  comparisonVi: string | null;
  isBookmarked?: boolean;
  examples?: Array<{ chinese: string; pinyin: string; vietnamese: string }>;
}

export async function searchGrammar(
  params: { q?: string; hskLevel?: number; page?: number },
  token: string,
): Promise<Paginated<GrammarEntry>> {
  const sp = new URLSearchParams();
  if (params.q) sp.set('q', params.q);
  if (params.hskLevel) sp.set('hskLevel', String(params.hskLevel));
  if (params.page && params.page > 1) sp.set('page', String(params.page));
  return apiRequest<Paginated<GrammarEntry>>(`/grammar${sp.toString() ? `?${sp}` : ''}`, { token });
}

export async function getGrammar(id: string, token: string): Promise<GrammarEntry> {
  return apiRequest<GrammarEntry>(`/grammar/${encodeURIComponent(id)}`, { token });
}

export async function setGrammarBookmark(id: string, bookmarked: boolean, token: string): Promise<void> {
  await apiRequest(`/grammar/${encodeURIComponent(id)}/bookmark`, {
    method: bookmarked ? 'POST' : 'DELETE',
    token,
  });
}

export async function getLesson(id: string, token: string): Promise<{
  id: string; titleVi: string; objectives: string[]; status: string;
  unitTitle: string; levelTitle: string;
  vocabulary: Array<{ id: string; simplified: string; pinyin: string; vietnameseMeaning: string }>;
  grammar: Array<{ id: string; title: string; pinyin: string | null; structure: string }>;
}> {
  return apiRequest(`/lessons/${encodeURIComponent(id)}`, { token });
}

export async function getPlacementQuestions(token: string): Promise<PlacementQuestion[]> {
  const data = await apiRequest<{ items: PlacementQuestion[] }>('/placement/questions', { token });
  return data.items;
}

export async function submitPlacement(answers: number[], token: string): Promise<PlacementScore> {
  return apiRequest<PlacementScore>('/placement/submit', { method: 'POST', token, body: { answers } });
}

export async function getLatestPlacement(token: string): Promise<PlacementScore | null> {
  return apiRequest<PlacementScore | null>('/placement/latest', { token });
}
