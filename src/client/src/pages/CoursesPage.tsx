import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { BookIcon, SpinnerIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { getLesson, listCourses } from '../lib/contentClient';
import type { CourseDetail } from '../../../shared/content';

interface LessonPreview {
  titleVi: string;
  objectives: string[];
  vocabulary: Array<{ id: string; simplified: string; pinyin: string; vietnameseMeaning: string }>;
  grammar: Array<{ id: string; title: string }>;
}

export function CoursesPage() {
  const { getToken } = useAuth();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [lesson, setLesson] = useState<LessonPreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const [courses, starter] = await Promise.all([
          listCourses(token),
          getLesson('hsk3-l1-u1-l1', token),
        ]);
        if (active) { setCourse(courses[0] ?? null); setLesson(starter); }
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Không thể tải khoá học.');
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => { active = false; };
  }, [getToken]);

  return (
    <AppShell>
      <header className="mb-6">
        <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>Lộ trình học tập</p>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight sm:text-3xl">
          {course?.titleVi ?? 'Khoá học HSK 3.0'}
        </h1>
        <p className="mt-2 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          {course?.descriptionVi ?? 'Đang tải nội dung khoá học…'}
        </p>
      </header>

      {loading && (
        <div className="card flex items-center justify-center gap-2 p-8 text-sm" style={{ color: 'var(--color-text-muted)' }}>
          <SpinnerIcon /> Đang tải lộ trình…
        </div>
      )}
      {error && <StateNotice tone="error">{error}</StateNotice>}

      {course && (
        <>
          <StateNotice tone="info">
            Từ vựng và ngữ pháp trực tiếp từ <strong>HSK 3.0 考试大纲</strong> chính thức (CLEC,
            2025-11), nghĩa tiếng Việt đối chiếu CVDICT (CC BY-SA 4.0). Bài học/video/đề thi chính
            thức sẽ bổ sung từ tài liệu công bố của chinesetest.cn — không tự soạn nội dung dạy.
          </StateNotice>

          <ol className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {course.levels.map((level) => (
              <li key={level.id} className="card p-4">
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-9 w-9 items-center justify-center rounded-full text-sm font-semibold"
                    style={{ background: 'var(--color-accent-soft)', color: 'var(--color-accent-strong)' }}
                    aria-hidden="true"
                  >
                    {level.levelNumber}
                  </span>
                  <div>
                    <p className="text-sm font-semibold">{level.titleVi}</p>
                    <p className="text-xs" style={{ color: 'var(--color-text-muted)' }}>
                      {level.unitCount} đơn vị · {level.lessonCount} bài học (nháp)
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-xs" style={{ color: 'var(--color-text-muted)' }}>
                  Syllabus: {level.syllabusVersion} · Nội dung đang biên soạn
                </p>
              </li>
            ))}
          </ol>

          {lesson && (
            <section className="card mt-6 p-5 sm:p-6">
              <p className="text-xs font-medium uppercase tracking-wide" style={{ color: 'var(--color-text-muted)' }}>
                {lesson.titleVi} · {lesson.vocabulary.length} từ · {lesson.grammar.length} điểm ngữ pháp
              </p>
              <h2 className="mt-1 text-lg font-semibold">Từ vựng HSK 1 chính thức</h2>
              <ul className="mt-3 list-inside list-disc space-y-1 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                {lesson.objectives.map((o) => <li key={o}>{o}</li>)}
              </ul>
              <div className="mt-4 flex flex-wrap gap-2">
                {lesson.vocabulary.slice(0, 12).map((v) => (
                  <span key={v.id} className="rounded-lg px-2.5 py-1 text-sm" style={{ background: 'var(--color-surface-muted)' }}>
                    <span lang="zh-Hans" className="font-medium">{v.simplified}</span>{' '}
                    <span style={{ color: 'var(--color-text-muted)' }}>{v.pinyin}</span>
                  </span>
                ))}
              </div>
              <div className="mt-5 flex flex-wrap gap-3">
                <Link to="/dictionary" className="btn-secondary">Học từ trong Từ điển</Link>
                <Link to="/grammar" className="btn-secondary">Xem Ngữ pháp</Link>
              </div>
            </section>
          )}

          <div className="card mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <BookIcon size={20} />
              <div>
                <p className="text-sm font-semibold">Bắt đầu với từ vựng mẫu</p>
                <p className="mt-0.5 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Tra cứu Pinyin, nghĩa tiếng Việt và lưu từ yêu thích trong Từ điển.
                </p>
              </div>
            </div>
            <Link to="/dictionary" className="btn-secondary shrink-0 text-center">
              Mở Từ điển
            </Link>
          </div>
        </>
      )}
    </AppShell>
  );
}
