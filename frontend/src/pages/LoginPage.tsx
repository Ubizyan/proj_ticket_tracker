import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api, ApiError } from '../api';
import { useAuth } from '../AuthContext';
import { StateTrack } from '../components/StateTrack';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [needsVerify, setNeedsVerify] = useState(false);
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setNeedsVerify(false);
    setResent(false);
    setBusy(true);
    try {
      await login(email, password);
      navigate('/board', { replace: true });
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Something went wrong.';
      setError(msg);
      if (/not verified/i.test(msg)) setNeedsVerify(true);
    } finally {
      setBusy(false);
    }
  }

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
      <form className="auth-card" onSubmit={onSubmit}>
        <StateTrack active={2} />
        <h1>Log in</h1>
        <p className="auth-sub">Use your verified account.</p>

        {error && <div className="alert alert-error">{error}</div>}
        {resent && (
          <div className="alert alert-ok">
            A new verification email is on its way. Check your inbox.
          </div>
        )}

        <div className="field">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            className="input"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            required
          />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            className="input"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </div>

        <button className="btn btn-primary" type="submit" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>

        {needsVerify && (
          <div className="center" style={{ marginTop: 16 }}>
            <p className="muted" style={{ fontSize: 14, marginBottom: 8 }}>
              Account not verified?
            </p>
            <button
              type="button"
              className="btn btn-ghost"
              onClick={resend}
              disabled={busy}
            >
              Resend verification email
            </button>
          </div>
        )}

        <p className="auth-foot">
          <Link to="/signup">Create an account →</Link>
        </p>
      </form>
    </div>
  );
}
