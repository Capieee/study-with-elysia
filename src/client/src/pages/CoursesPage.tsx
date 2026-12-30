import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AppShell } from '../components/AppShell';
import { StateNotice } from '../components/StateNotice';
import { BookIcon, SpinnerIcon } from '../components/Icons';
import { useAuth } from '../context/AuthContext';
import { listCourses } from '../lib/contentClient';
import type { CourseDetail } from '../../../shared/content';

export function CoursesPage() {
  const { getToken } = useAuth();
  const [course, setCourse] = useState<CourseDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const token = await getToken();
        const courses = await listCourses(token);
        if (active) setCourse(courses[0] ?? null);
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
            Lộ trình tự biên theo cấu trúc HSK 3.0 (2025), chưa phải danh sách từ/đề thi chính thức
            đã xác minh. Bài kiểm tra xếp lớp sẽ mở khi đủ nội dung; hiện bạn có thể tra cứu 65 từ
            tự biên và 1.500 mục từ điển mẫu.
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

          <div className="card mt-6 flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <BookIcon size={20} />
              <div>
                <p className="text-sm font-semibold">Bắt đầu với từ vựng mẫu</p>
                <p className="mt-0.5 text-sm" style={{ color: 'var(--color-text-muted)' }}>
                  Tra cứu, nghe cách viết Pinyin và lưu từ yêu thích trong Từ điển.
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
