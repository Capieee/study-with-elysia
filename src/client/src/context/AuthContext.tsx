import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  getAuth,
  onAuthStateChanged,
  reauthenticateWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updatePassword as firebaseUpdatePassword,
  updateProfile as firebaseUpdateProfile,
  type Auth,
  type User as FirebaseUser,
} from 'firebase/auth';
import type { ProfilePatch, PublicConfig, SessionPayload } from '../../../shared/contracts';
import { apiRequest } from '../lib/apiClient';

export type AuthStatus =
  | 'loading'
  | 'unconfigured'
  | 'unauthenticated'
  | 'authenticated'
  | 'error';

interface AuthContextValue {
  status: AuthStatus;
  session: SessionPayload | null;
  config: PublicConfig | null;
  errorMessage: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, displayName?: string) => Promise<void>;
  logout: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateProfileInfo: (patch: ProfilePatch) => Promise<void>;
  getToken: () => Promise<string>;
  dismissError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export const UI_MESSAGES = {
  emailResetUnavailable:
    'Gửi email đặt lại mật khẩu chưa khả dụng vì dự án chưa có domain gửi email được xác thực. Khi đã đăng nhập, bạn có thể đổi mật khẩu trong mục Tài khoản.',
  firebaseUnconfigured:
    'Chưa cấu hình Firebase Authentication. Hãy tạo dự án Firebase (gói Spark miễn phí), bật đăng nhập Email/Password và khai báo các biến FIREBASE_* trong .dev.vars / Wrangler vars.',
};

function friendlyAuthError(err: unknown): string {
  const code = typeof err === 'object' && err !== null && 'code' in err
    ? String((err as { code: unknown }).code)
    : '';
  const messages: Record<string, string> = {
    'auth/invalid-email': 'Địa chỉ email không hợp lệ.',
    'auth/invalid-credential': 'Email hoặc mật khẩu không chính xác.',
    'auth/wrong-password': 'Mật khẩu không chính xác.',
    'auth/user-not-found': 'Không tìm thấy tài khoản với email này.',
    'auth/email-already-in-use': 'Email này đã được đăng ký.',
    'auth/weak-password': 'Mật khẩu quá yếu (tối thiểu 6 ký tự).',
    'auth/too-many-requests': 'Quá nhiều lần thử. Vui lòng đợi rồi thử lại.',
    'auth/requires-recent-login': 'Vui lòng đăng nhập lại trước khi đổi mật khẩu.',
    'auth/network-request-failed': 'Lỗi kết nối. Vui lòng kiểm tra mạng và thử lại.',
  };
  return messages[code] ?? 'Đã xảy ra lỗi. Vui lòng thử lại sau.';
}

function initFirebase(config: PublicConfig): { app: FirebaseApp; auth: Auth } | null {
  if (!config.firebase) return null;
  const firebaseConfig = {
    apiKey: config.firebase.apiKey,
    authDomain: config.firebase.authDomain,
    projectId: config.firebase.projectId,
    appId: config.firebase.appId,
  };
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return { app, auth: getAuth(app) };
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading');
  const [session, setSession] = useState<SessionPayload | null>(null);
  const [config, setConfig] = useState<PublicConfig | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const authRef = useRef<Auth | null>(null);
  const handledUidRef = useRef<string | null>(null);
  const pendingRegisterRef = useRef(false);
  const mountedRef = useRef(true);

  const confirmSession = useCallback(async (
    user: FirebaseUser,
    displayName?: string,
  ): Promise<SessionPayload> => {
    const token = await user.getIdToken();
    const result = await apiRequest<SessionPayload>('/auth/session', {
      method: 'POST',
      token,
      body: displayName ? { displayName } : {},
    });
    if (mountedRef.current) {
      handledUidRef.current = user.uid;
      setSession(result);
      setStatus('authenticated');
      setErrorMessage(null);
    }
    return result;
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    let unsubscribe: (() => void) | null = null;

    (async () => {
      try {
        const publicConfig = await apiRequest<PublicConfig>('/config');
        if (!mountedRef.current) return;
        setConfig(publicConfig);

        const firebase = initFirebase(publicConfig);
        if (!firebase) {
          setStatus('unconfigured');
          return;
        }
        authRef.current = firebase.auth;

        unsubscribe = onAuthStateChanged(firebase.auth, async (user) => {
          if (!mountedRef.current) return;
          if (!user) {
            handledUidRef.current = null;
            setSession(null);
            setStatus('unauthenticated');
            return;
          }
          if (handledUidRef.current === user.uid || pendingRegisterRef.current) return;
          try {
            await confirmSession(user);
          } catch (err) {
            if (!mountedRef.current) return;
            setSession(null);
            setErrorMessage(err instanceof Error ? err.message : friendlyAuthError(err));
            setStatus('error');
          }
        });
      } catch (err) {
        if (!mountedRef.current) return;
        setErrorMessage(err instanceof Error ? err.message : 'Không thể tải cấu hình ứng dụng.');
        setStatus('error');
      }
    })();

    return () => {
      mountedRef.current = false;
      unsubscribe?.();
    };
  }, [confirmSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    const auth = authRef.current;
    if (!auth) throw new Error(UI_MESSAGES.firebaseUnconfigured);
    setErrorMessage(null);
    try {
      const credential = await signInWithEmailAndPassword(auth, email.trim(), password);
      await confirmSession(credential.user);
    } catch (err) {
      setErrorMessage(friendlyAuthError(err));
      throw err;
    }
  }, [confirmSession]);

  const register = useCallback(async (
    email: string,
    password: string,
    displayName?: string,
  ) => {
    const auth = authRef.current;
    if (!auth) throw new Error(UI_MESSAGES.firebaseUnconfigured);
    setErrorMessage(null);
    pendingRegisterRef.current = true;
    try {
      const credential = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName?.trim()) {
        try {
          await firebaseUpdateProfile(credential.user, { displayName: displayName.trim() });
        } catch {
          // Profile display name in Firebase is optional; D1 still receives it.
        }
      }
      await confirmSession(credential.user, displayName?.trim());
    } catch (err) {
      setErrorMessage(friendlyAuthError(err));
      throw err;
    } finally {
      pendingRegisterRef.current = false;
    }
  }, [confirmSession]);

  const logout = useCallback(async () => {
    const auth = authRef.current;
    if (auth) await firebaseSignOut(auth);
    handledUidRef.current = null;
    setSession(null);
    setStatus('unauthenticated');
  }, []);

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!config?.emailResetEnabled) {
      throw new Error(UI_MESSAGES.emailResetUnavailable);
    }
    const auth = authRef.current;
    if (!auth) throw new Error(UI_MESSAGES.firebaseUnconfigured);
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(friendlyAuthError(err), { cause: err });
    }
  }, [config]);

  const changePassword = useCallback(async (currentPassword: string, newPassword: string) => {
    const auth = authRef.current;
    const user = auth?.currentUser;
    if (!auth || !user || !user.email) {
      throw new Error('Bạn cần đăng nhập để đổi mật khẩu.');
    }
    try {
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);
      await firebaseUpdatePassword(user, newPassword);
      const token = await user.getIdToken();
      await apiRequest('/me/password-change', { method: 'POST', token, body: {} });
    } catch (err) {
      throw new Error(friendlyAuthError(err), { cause: err });
    }
  }, []);

  const updateProfileInfo = useCallback(async (patch: ProfilePatch) => {
    const user = authRef.current?.currentUser;
    if (!user) throw new Error('Phiên đăng nhập không còn hiệu lực.');
    const token = await user.getIdToken();
    const updated = await apiRequest<SessionPayload>('/me/profile', {
      method: 'PATCH',
      token,
      body: patch,
    });
    setSession(updated);
  }, []);

  const getToken = useCallback(async (): Promise<string> => {
    const user = authRef.current?.currentUser;
    if (!user) throw new Error('Phiên đăng nhập không còn hiệu lực.');
    return user.getIdToken();
  }, []);

  const dismissError = useCallback(() => setErrorMessage(null), []);

  return (
    <AuthContext.Provider
      value={{
        status,
        session,
        config,
        errorMessage,
        signIn,
        register,
        logout,
        sendPasswordReset,
        changePassword,
        updateProfileInfo,
        getToken,
        dismissError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside AuthProvider');
  return context;
}
