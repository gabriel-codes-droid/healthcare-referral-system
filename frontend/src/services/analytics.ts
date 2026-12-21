import type { Analytics } from 'firebase/analytics';
import firebaseConfig, { app } from '../firebase/config';

/**
 * Google Analytics for the public pages only.
 *
 * - Nothing is loaded from Google until the visitor accepts analytics.
 * - Signed-in pages are never measured: their URLs and titles can relate to
 *   patients. Once someone signs in, measurement stays off until a full reload.
 */
export const PUBLIC_PATHS = ['/', '/login', '/register'];

const CONSENT_KEY = 'sympra_analytics_consent';
const DISABLE_FLAG = `ga-disable-${firebaseConfig.measurementId}`;

export type Consent = 'granted' | 'denied' | null;

let analytics: Promise<Analytics | null> | null = null;
let locked = false;

function setDisabled(disabled: boolean) {
  (window as unknown as Record<string, boolean>)[DISABLE_FLAG] = disabled;
}

export function getConsent(): Consent {
  const value = localStorage.getItem(CONSENT_KEY);
  return value === 'granted' || value === 'denied' ? value : null;
}

export function saveConsent(value: Exclude<Consent, null>) {
  localStorage.setItem(CONSENT_KEY, value);
  if (value === 'denied') setDisabled(true);
}

export function lockAnalytics() {
  locked = true;
  setDisabled(true);
}

export function startAnalytics() {
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (locked || local || !firebaseConfig.measurementId || getConsent() !== 'granted') return;
  setDisabled(false);
  analytics ??= import('firebase/analytics')
    .then(async ({ initializeAnalytics, isSupported, setConsent }) => {
      if (locked || !(await isSupported())) return null;
      setConsent({
        analytics_storage: 'granted',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
      return initializeAnalytics(app, {
        config: { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false }
      });
    })
    .catch(() => null);
}

/** Never pass names, emails, organizations or anything typed into a form. */
export function track(event: string, params: Record<string, string> = {}) {
  if (locked || !analytics || getConsent() !== 'granted') return;
  void analytics.then(async (instance) => {
    if (!instance || locked) return;
    const { logEvent } = await import('firebase/analytics');
    logEvent(instance, event, params);
  });
}
