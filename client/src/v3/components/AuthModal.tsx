import { ExternalLink, X } from 'lucide-react';
import { useState } from 'react';
import { useAppDispatch, useAppSelector } from '../../store/hooks';
import { closeAuthModal, setSignedIn } from '../../store/slices/accountSlice';
import { signInWithGooglePopup } from '../firebase';

export function AuthModal() {
  const dispatch = useAppDispatch();
  const open = useAppSelector((s) => s.account.authModalOpen);
  const reason = useAppSelector((s) => s.account.authPromptReason);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showBrowserLink, setShowBrowserLink] = useState(
    () => typeof window !== 'undefined' && window.self !== window.top,
  );

  if (!open) return null;

  const standaloneUrl =
    typeof window !== 'undefined' ? window.location.href : 'https://goalmate.cloud.run';

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError(null);
    try {
      const fbUser = await signInWithGooglePopup();
      dispatch(
        setSignedIn({
          user: {
            id: fbUser.uid,
            username: fbUser.displayName || fbUser.email?.split('@')[0] || 'GoalMate Fan',
            email: fbUser.email || '',
            provider: 'google',
          },
          follows: { teams: [], players: [] },
        }),
      );
    } catch (err) {
      const code = (err as { code?: string })?.code ?? '';
      if (
        code === 'auth/popup-blocked' ||
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request' ||
        code === 'auth/unauthorized-domain'
      ) {
        setShowBrowserLink(true);
      }
      setError(
        err instanceof Error
          ? err.message
          : 'Google sign-in could not complete in this window.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fm-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      onClick={() => dispatch(closeAuthModal())}
    >
      <div className="fm-modal" onClick={(e) => e.stopPropagation()}>
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          }}
        >
          <h2 id="auth-modal-title" style={{ margin: 0, fontSize: 19, fontWeight: 800 }}>
            Sign in to GoalMate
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

        <p style={{ margin: '0 0 18px', fontSize: 13.5, color: 'var(--fm-text-secondary)', lineHeight: 1.45 }}>
          {reason ??
            'Sign in with your Google Account to follow MLS, Premier League, and European clubs and sync your favorites across devices.'}
        </p>

        <button
          type="button"
          className="fm-google-btn"
          onClick={handleGoogleSignIn}
          disabled={busy}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
            />
          </svg>
          <span>{busy ? 'Signing in...' : 'Continue with Google'}</span>
        </button>

        {showBrowserLink && (
          <div style={{ marginTop: 14, textAlign: 'center' }}>
            <a
              href={standaloneUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fm-pill"
              style={{
                display: 'inline-flex',
                textDecoration: 'none',
                color: 'var(--fm-live)',
                borderColor: 'var(--fm-live)',
              }}
            >
              <ExternalLink size={13} />
              <span>Open in Browser to Sign In</span>
            </a>
          </div>
        )}

        {error && (
          <div role="alert" style={{ marginTop: 12, fontSize: 12.5, color: 'var(--fm-danger)' }}>
            {error}
          </div>
        )}
      </div>
    </div>
  );
}
