import { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api, ApiError } from '../api';
import { StateTrack } from '../components/StateTrack';

type Status = 'checking' | 'ok' | 'error';

export function VerifyPage() {
  const [params] = useSearchParams();
  const token = params.get('token') ?? '';
  const [status, setStatus] = useState<Status>('checking');
  const [message, setMessage] = useState('');
  const [email, setEmail] = useState('');
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);
  const ran = useRef(false);

  useEffect(() => {
    // Guard against React 18 StrictMode double-invoke consuming the token twice.
    if (ran.current) return;
    ran.current = true;

    if (!token) {
      setStatus('error');
      setMessage('This verification link is missing its token.');
      return;
    }
    api
      .verify(token)
      .then(() => setStatus('ok'))
      .catch((err) => {
        setStatus('error');
        setMessage(
          err instanceof ApiError
            ? err.message
            : 'This verification link is invalid.',
        );
      });
  }, [token]);

  async function resend() {
    setBusy(true);
    try {
      await api.resendVerification(email);
      setResent(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <div className="auth-card center">
        <StateTrack active={status === 'ok' ? 5 : 1} />
        <h1>Email verification</h1>

        {status === 'checking' && (
          <p className="auth-sub">Verifying your link…</p>
        )}

        {status === 'ok' && (
          <>
            <div className="verify-badge" data-ok="true">
              ✓
            </div>
            <h2 style={{ marginBottom: 6 }}>Email verified</h2>
            <p className="auth-sub">Your account is ready to use.</p>
            <Link
              to="/login"
              className="btn btn-primary"
              style={{ textDecoration: 'none' }}
            >
              Continue to login
            </Link>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="verify-badge" data-ok="false">
              !
            </div>
            <h2 style={{ marginBottom: 6 }}>Expired or invalid link</h2>
            <p className="auth-sub">{message}</p>

            {resent ? (
              <div className="alert alert-ok">
                A new verification email has been sent.
              </div>
            ) : (
              <>
                <div className="field" style={{ textAlign: 'left' }}>
                  <label htmlFor="resend-email">Resend to</label>
                  <input
                    id="resend-email"
                    className="input"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                  />
                </div>
                <button
                  className="btn btn-ghost"
                  onClick={resend}
                  disabled={busy || !email}
                >
                  {busy ? 'Sending…' : 'Send a new link'}
                </button>
              </>
            )}
            <p className="auth-foot">
              <Link to="/login">Back to login</Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
