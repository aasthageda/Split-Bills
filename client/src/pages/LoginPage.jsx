import { useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Alert } from '../components/UI';

const DEMO_ACCOUNTS = [
  { label: 'Astha', email: 'astha@demo.local' },
  { label: 'Utkarsh', email: 'uttu@demo.local' },
  { label: 'Ayushi', email: 'ayu@demo.local' },
];

export default function LoginPage() {
  const { login, isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (isAuthenticated) {
    return <Navigate to="/groups" replace />;
  }

  function fillDemoAccount(demoEmail) {
    setEmail(demoEmail);
    setPassword('password123');
    setError('');
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');

    if (!email.trim() || !password) {
      setError('Please enter both email and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/groups', { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-layout">
      <div className="card auth-card">
        <div className="auth-header">
          <div className="auth-logo-wrap">
            <img src="/favicon.svg" width={54} height={54} alt="" className="app-logo-svg" />
          </div>
          <h1>Split Bills</h1>
          <p className="muted">Sign in with a seeded account to manage trip expenses.</p>
        </div>

        <Alert type="error" message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} className="form" noValidate>
          <div className="field">
            <label htmlFor="email">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder="astha@demo.local"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <div className="field">
            <label htmlFor="password">Password</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="Enter password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              disabled={submitting}
              required
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Signing in...' : 'Log in'}
          </button>
        </form>

        <div className="demo-box">
          <p className="demo-title">Seeded demo accounts (password: <code>password123</code>)</p>
          <div className="demo-buttons">
            {DEMO_ACCOUNTS.map((account) => (
              <button
                key={account.email}
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => fillDemoAccount(account.email)}
                disabled={submitting}
              >
                Use {account.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
