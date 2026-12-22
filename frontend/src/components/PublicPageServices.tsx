import { useEffect, useLayoutEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getConsent, lockAnalytics, PUBLIC_PATHS, saveConsent, startAnalytics, track, type Consent } from '../services/analytics';

// Dispatched by "Cookie settings" in the landing footer.
const OPEN_CONSENT_EVENT = 'sympra:open-consent';

const TITLES: Record<string, string> = {
  '/': 'Dashboard | Sympra',
  '/login': 'Sign in | Sympra',
  '/register': 'Create an account | Sympra',
  '/patients': 'Patients | Sympra',
  '/appointments': 'Appointments | Sympra',
  '/referrals': 'Referrals | Sympra',
  '/doctors': 'Doctors | Sympra',
  '/hospitals': 'Hospitals | Sympra',
  '/laboratories': 'Laboratories | Sympra',
  '/accounts': 'Accounts | Sympra',
  '/audit-logs': 'Audit log | Sympra',
  '/reports': 'Reports | Sympra',
  '/settings': 'Settings | Sympra'
};
const LANDING_TITLE = 'Sympra | Patient referral software for clinics and hospitals';

/** Page titles, analytics lifecycle and the consent banner. */
export default function PublicPageServices() {
  const { user, loading } = useAuth();
  const { pathname } = useLocation();
  const [consent, setConsent] = useState<Consent>(getConsent);
  const [reopened, setReopened] = useState(false);
  const isPublic = !loading && !user && PUBLIC_PATHS.includes(pathname);

  // Layout effect: lock before anything else can react to the signed-in page.
  useLayoutEffect(() => {
    if (user) lockAnalytics();
  }, [user]);

  useEffect(() => {
    document.title = pathname === '/' && !user ? LANDING_TITLE : TITLES[pathname] || 'Patient record | Sympra';
  }, [pathname, user]);

  useEffect(() => {
    if (!isPublic) return;
    startAnalytics();
    track('page_view', { page_location: window.location.href, page_title: document.title });
  }, [isPublic, consent, pathname]);

  useEffect(() => {
    const open = () => setReopened(true);
    window.addEventListener(OPEN_CONSENT_EVENT, open);
    return () => window.removeEventListener(OPEN_CONSENT_EVENT, open);
  }, []);

  if (!isPublic || (consent && !reopened)) return null;

  const choose = (value: Exclude<Consent, null>) => {
    saveConsent(value);
    setConsent(value);
    setReopened(false);
  };

  return (
    <section className="consent" aria-label="Analytics cookies">
      <p>
        Can we use Google Analytics cookies to see how people find and use our public pages? Patient records and
        signed-in pages are never tracked.
      </p>
      <div>
        <button type="button" className="btn-secondary" onClick={() => choose('denied')}>
          Decline
        </button>
        <button type="button" className="btn-secondary" onClick={() => choose('granted')}>
          Accept
        </button>
      </div>
    </section>
  );
}
