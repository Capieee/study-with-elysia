import type { ReactNode } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { Brand } from './components/Brand';
import { StateNotice } from './components/StateNotice';
import { UI_MESSAGES, useAuth } from './context/AuthContext';
import { AccountPage } from './pages/AccountPage';
import { CoursesPage } from './pages/CoursesPage';
import { DashboardPage } from './pages/DashboardPage';
import { DictionaryPage } from './pages/DictionaryPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { PracticePage } from './pages/PracticePage';
import { VideoPage } from './pages/VideoPage';
import { GrammarPage } from './pages/GrammarPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { RegisterPage } from './pages/RegisterPage';

function LoadingScreen() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 px-4">
      <Brand />
      <p className="text-sm" style={{ color: 'var(--color-text-muted)' }}>
        Đang xác minh phiên đăng nhập…
      </p>
    </main>
  );
}

function RequireAuth({ children }: { children: ReactNode }) {
  const { status, errorMessage } = useAuth();
  if (status === 'loading') return <LoadingScreen />;
  if (status === 'unauthenticated') return <Navigate to="/login" replace />;
  if (status !== 'authenticated') {
    return (
      <main className="mx-auto flex min-h-screen max-w-xl flex-col justify-center gap-4 px-4">
        <Brand />
        <StateNotice tone={errorMessage ? 'error' : 'info'}>
          {errorMessage ?? UI_MESSAGES.firebaseUnconfigured}
        </StateNotice>
        {errorMessage && (
          <button type="button" className="btn-secondary w-auto" onClick={() => window.location.reload()}>
            Thử lại
          </button>
        )}
      </main>
    );
  }
  return <>{children}</>;
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/" element={<RequireAuth><DashboardPage /></RequireAuth>} />
      <Route path="/courses" element={<RequireAuth><CoursesPage /></RequireAuth>} />
      <Route path="/dictionary" element={<RequireAuth><DictionaryPage /></RequireAuth>} />
      <Route path="/grammar" element={<RequireAuth><GrammarPage /></RequireAuth>} />
      <Route path="/flashcards" element={<RequireAuth><FlashcardsPage /></RequireAuth>} />
      <Route path="/practice" element={<RequireAuth><PracticePage /></RequireAuth>} />
      <Route path="/video" element={<RequireAuth><VideoPage /></RequireAuth>} />
      <Route path="/account" element={<RequireAuth><AccountPage /></RequireAuth>} />
      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
