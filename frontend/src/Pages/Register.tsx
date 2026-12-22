import { Activity, ArrowLeft, Eye, EyeOff, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import AuthLink from '../components/AuthLink';
import { clearSubmit, markSubmit } from '../components/AuthEntrance';
import { track } from '../services/analytics';

export default function Register() {
  const { signup } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [role, setRole] = useState('clinic');
  const [organization, setOrganization] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    markSubmit(e.currentTarget, 'signup');
    track('register_submit');
    setError('');
    setLoading(true);
    try {
      await signup(name, email, password, role, organization);
    } catch (err) {
      clearSubmit();
      setError(err instanceof Error ? err.message : 'Registration failed');
      setLoading(false);
    }
  };

  return (
    <div className="login-page" data-auth-page="/register">
      <div className="login-illustration-panel" aria-hidden="true" />

      <div className="login-form-panel">
        <div className="login-card">
          <AuthLink to="/login" className="back-link">
            <ArrowLeft size={16} /> Sign in instead
          </AuthLink>

          <div className="login-brand">
            <span className="brand-mark">
              <Activity size={22} />
            </span>
            <div>
              <h1>Join Sympra</h1>
              <p>Create an account for your organization</p>
            </div>
          </div>

          <p className="form-hint register-note">
            An administrator approves each account before it can open patient records.
          </p>

          <form onSubmit={handleSubmit} className="login-form">
            <label>
              Full Name
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="Dr. John Doe"
              />
            </label>
            <label>
              Email
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="doctor@clinic.com"
              />
            </label>
            <label>
              Password
              <div className="password-input-wrap">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                  placeholder="••••••••"
                  minLength={6}
                />
                <button
                  type="button"
                  className="password-toggle"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>
            <label>
              Role
              <select value={role} onChange={(e) => setRole(e.target.value)} required>
                <option value="clinic">Clinic Doctor</option>
                <option value="hospital">Hospital</option>
                <option value="lab">Laboratory</option>
              </select>
            </label>
            <label>
              Organization
              <input
                type="text"
                value={organization}
                onChange={(e) => setOrganization(e.target.value)}
                required
                placeholder="City Clinic"
              />
            </label>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className={`btn-primary login-submit ${loading ? 'is-busy' : ''}`} disabled={loading}>
              {loading ? <Loader2 className="spin" size={18} aria-label="Creating account" /> : 'Create Account'}
            </button>
          </form>

          <label className="mode-toggle login-toggle">
            <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            <input type="checkbox" checked={theme === 'dark'} onChange={toggleTheme} />
          </label>
        </div>
      </div>
    </div>
  );
}

