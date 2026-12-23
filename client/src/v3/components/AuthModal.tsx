import { X } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { closeAuthModal, setSignedIn } from '../../store/slices/accountSlice';
import { v3Api } from '../api';

export function AuthModal() {
  const dispatch = useAppDispatch();
  const { authModalOpen, authPromptReason } = useAppSelector((s) => s.account);
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!authModalOpen) return null;

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      const res = await v3Api.googleSignIn('deepali.fan@gmail.com', 'Deepali');
      dispatch(setSignedIn({ user: { ...res.user, provider: 'google' }, follows: res.follows }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google Sign-In failed');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res =
        mode === 'register'
          ? await v3Api.register(username, email, password)
          : await v3Api.login(username, password);
      dispatch(setSignedIn({ user: { ...res.user, provider: 'password' }, follows: res.follows }));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fm-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) dispatch(closeAuthModal());
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Sign in to All-Football"
    >
      <div className="fm-modal">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
          <h2 style={{ margin: 0, fontSize: 19, fontWeight: 700 }}>
            {mode === 'login' ? 'Sign in to All-Football' : 'Create your account'}
          </h2>
          <button
            type="button"
            className="fm-circle-btn"
            onClick={() => dispatch(closeAuthModal())}
            aria-label="Close sign in dialog"
          >
            <X size={16} />
          </button>
        </div>

        <p style={{ margin: '0 0 16px', fontSize: 13.5, color: 'var(--fm-text-secondary)' }}>
          {authPromptReason ?? 'Save your followed clubs, MLS & European players, and match preferences.'}
        </p>

        <button
          id="google-signin-btn"
          type="button"
          className="fm-google-btn"
          disabled={busy}
          onClick={() => void handleGoogleSignIn()}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" />
            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
          </svg>
          <span>Continue with Google</span>
        </button>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            margin: '16px 0',
            color: 'var(--fm-text-muted)',
            fontSize: 12,
          }}
        >
          <span style={{ flex: 1, height: 1, background: 'var(--fm-border)' }} />
          <span>or with email</span>
          <span style={{ flex: 1, height: 1, background: 'var(--fm-border)' }} />
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <input
            className="fm-field"
            type="text"
            placeholder={mode === 'login' ? 'Username or email' : 'Username (min 3 chars)'}
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            required
          />
          {mode === 'register' && (
            <input
              className="fm-field"
              type="email"
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          )}
          <input
            className="fm-field"
            type="password"
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />

          {error && (
            <div style={{ fontSize: 12.5, color: 'var(--fm-danger)' }}>{error}</div>
          )}

          <button
            type="submit"
            className="fm-pill primary"
            disabled={busy}
            style={{ height: 42, justifyContent: 'center', borderRadius: 10, marginTop: 4 }}
          >
            {busy ? 'Please wait...' : mode === 'login' ? 'Sign In' : 'Create Account'}
          </button>
        </form>

        <div style={{ marginTop: 14, textAlign: 'center', fontSize: 13, color: 'var(--fm-text-secondary)' }}>
          {mode === 'login' ? (
            <>
              New here?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('register');
                  setError(null);
                }}
                style={{ background: 'none', border: 'none', color: 'var(--fm-live)', fontWeight: 600, cursor: 'pointer' }}
              >
                Create an account
              </button>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <button
                type="button"
                onClick={() => {
                  setMode('login');
                  setError(null);
                }}
                style={{ background: 'none', border: 'none', color: 'var(--fm-live)', fontWeight: 600, cursor: 'pointer' }}
              >
                Sign in
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
