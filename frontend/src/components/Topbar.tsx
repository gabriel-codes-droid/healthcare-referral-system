import { CalendarDays, LogOut, Menu } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import Avatar from './Avatar';
import Notifications from './Notifications';
import PatientSearch from './PatientSearch';
import ThemeIcon from './ThemeIcon';

type Props = {
  onMenuToggle?: () => void;
};

export default function Topbar({ onMenuToggle }: Props) {
  const { user, logout } = useAuth();
  const { toggleTheme } = useTheme();

  const today = new Date().toLocaleDateString('en-US', {
    month: 'long',
    day: 'numeric',
    year: 'numeric'
  });

  return (
    <header className="topbar">
      <button
        type="button"
        className="mobile-menu-btn"
        onClick={onMenuToggle}
        aria-label="Toggle menu"
      >
        <Menu size={20} />
      </button>
      <PatientSearch />

      <div className="topbar-actions">
        <div className="date-button">
          <CalendarDays size={17} />
          {today}
        </div>
        <button
          type="button"
          className="icon-button"
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          <ThemeIcon />
        </button>
        <Notifications />
        <div className="profile">
          <Avatar name={user?.name || 'Guest User'} src={user?.avatar} />
          <div>
            <strong>{user?.name || 'Guest User'}</strong>
            <p>{user?.role === 'admin' ? 'Super Admin' : (user?.organization || 'General')}</p>
          </div>
          <button type="button" className="logout-btn" onClick={logout} aria-label="Logout">
            <LogOut size={16} />
          </button>
        </div>
      </div>

    </header>
  );
}
