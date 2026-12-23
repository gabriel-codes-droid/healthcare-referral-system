import { useState } from 'react';
import { Activity, Clock, Loader2, ShieldX } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

/** Shown instead of the app until an administrator approves the account. The database refuses access too. */
export default function PendingApproval() {
  const { user, refreshUser, logout } = useAuth();
  const [checking, setChecking] = useState(false);
  const [message, setMessage] = useState('');
  const declined = user?.status === 'rejected';

  const check = async () => {
    setChecking(true);
    setMessage('');
    try {
      await refreshUser();
      setMessage('No change yet.');
    } catch {
      setMessage('Could not check. Look at your connection and try again.');
    } finally {
      setChecking(false);
    }
  };

  return (
    <main className="approval-page">
      <section className="login-card approval-card">
        <div className="login-brand">
          <span className="brand-mark">
            <Activity size={22} />
          </span>
          <strong>Sympra</strong>
        </div>
        {declined ? <ShieldX size={32} aria-hidden="true" /> : <Clock size={32} aria-hidden="true" />}
        <h1>{declined ? 'This account does not have access' : 'Your account is waiting for approval'}</h1>
        <p>
          {declined
            ? 'This account was declined or suspended. If you think this is a mistake, contact the person who manages Sympra at your organization.'
            : 'The person who manages Sympra at your organization checks every new account before it can open patient records. You can close this page and sign in again later.'}
        </p>
        <dl>
          <div>
            <dt>Signed in as</dt>
            <dd>{user?.email}</dd>
          </div>
          <div>
            <dt>Organization</dt>
            <dd>{user?.organization}</dd>
          </div>
        </dl>
        <button type="button" className="btn-primary" onClick={check} disabled={checking}>
          {checking ? <Loader2 className="spin" size={18} aria-label="Checking" /> : 'Check again'}
        </button>
        <button type="button" className="btn-secondary" onClick={logout}>
          Sign out
        </button>
        <p className="form-hint" role="status">
          {message}
        </p>
      </section>
    </main>
  );
}
