import { useCallback, useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { api } from '../services/api';
import type { User } from '../Types';

type Notification = { id: string; message: string; time: string; path: string };

const MAX_SHOWN = 8;

/** What needs this person's attention, worked out from the records they can already see. */
async function loadNotifications(user: User): Promise<Notification[]> {
  let items: Notification[];
  if (user.role === 'lab') {
    items = (await api.getLabTests())
      .filter((test) => test.status !== 'completed')
      .map((test) => ({
        id: test.id,
        message: `${test.testType} requested for ${test.patientName}`,
        time: test.requestedAt,
        path: '/laboratories'
      }));
  } else {
    const referrals = await api.getReferrals();
    items = referrals
      // The clinic wants to hear the answer; everyone else needs to give one.
      .filter((referral) => (user.role === 'clinic' ? referral.status !== 'pending' : referral.status === 'pending'))
      .map((referral) => ({
        id: `${referral.id}-${referral.status}`,
        message:
          referral.status === 'pending'
            ? `Referral for ${referral.patientName} is waiting for an answer`
            : `Referral for ${referral.patientName} to ${referral.toOrganization} is ${referral.status}`,
        time: referral.completedAt || referral.reviewedAt || referral.createdAt,
        path: '/referrals'
      }));
  }
  return items.sort((a, b) => (Date.parse(b.time) || 0) - (Date.parse(a.time) || 0)).slice(0, MAX_SHOWN);
}

export default function Notifications() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [items, setItems] = useState<Notification[]>([]);
  const [open, setOpen] = useState(false);
  const [failed, setFailed] = useState(false);
  const seenKey = `sympra_notifications_seen_${user?.id}`;
  const [seen, setSeen] = useState(() => Number(localStorage.getItem(seenKey)) || 0);
  const isNew = (item: Notification) => (Date.parse(item.time) || 0) > seen;
  const unread = items.filter(isNew).length;

  const load = useCallback(() => {
    if (!user) return;
    loadNotifications(user)
      .then((next) => {
        setItems(next);
        setFailed(false);
      })
      .catch((error) => {
        console.error(error);
        setFailed(true);
      });
  }, [user]);

  useEffect(load, [load]);

  const close = () => {
    setOpen(false);
    const now = Date.now();
    localStorage.setItem(seenKey, String(now));
    setSeen(now);
  };

  return (
    <>
      <button
        type="button"
        className="icon-button"
        onClick={() => {
          if (open) return close();
          setOpen(true);
          load();
        }}
        aria-expanded={open}
        aria-label={unread ? `Notifications, ${unread} new` : 'Notifications'}
      >
        <Bell size={18} />
        {unread > 0 && <span>{unread}</span>}
      </button>

      {open && (
        <div className="dropdown-panel notifications-panel">
          <div className="dropdown-header">
            <h3>Notifications</h3>
            <button type="button" onClick={close} aria-label="Close">
              <X size={16} />
            </button>
          </div>
          <div className="dropdown-content">
            {items.length === 0 ? (
              <p className="empty-text">{failed ? 'Could not load notifications.' : 'Nothing needs your attention.'}</p>
            ) : (
              items.map((item) => (
                <button
                  type="button"
                  key={item.id}
                  className={`notification-item ${isNew(item) ? 'unread' : ''}`}
                  onClick={() => {
                    close();
                    navigate(item.path);
                  }}
                >
                  <p>{item.message}</p>
                  <small>{item.time ? new Date(item.time).toLocaleString() : ''}</small>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </>
  );
}
