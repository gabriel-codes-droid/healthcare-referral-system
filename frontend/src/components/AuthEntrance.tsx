import { useEffect, useState, type CSSProperties } from 'react';
import type { User } from '../Types';

type Origin = { x: number; y: number; kind: 'signin' | 'signup' };

const COVER_MS = 1700;
const LIFT_MS = 650;
let origin: Origin | null = null;

/** Remembers which button was pressed, so the welcome can grow out of it. */
export function markSubmit(form: HTMLFormElement, kind: Origin['kind']) {
  const box = form.querySelector('.login-submit')?.getBoundingClientRect();
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  origin = box && !still ? { x: box.left + box.width / 2, y: box.top + box.height / 2, kind } : null;
}

export function clearSubmit() {
  origin = null;
}

/**
 * Plays when someone signs in or signs up with the form. `holding` is true while the welcome is
 * still covering the screen: keep the form underneath until then, so nothing flashes.
 */
export function useAuthEntrance(user: User | null) {
  const [seen, setSeen] = useState(user);
  const [run, setRun] = useState<(Origin & { lifting: boolean }) | null>(null);

  if (user !== seen) {
    setSeen(user);
    if (user && !seen && origin) setRun({ ...origin, lifting: false });
    if (!user) setRun(null);
  }

  const playing = Boolean(run);
  useEffect(() => {
    if (!playing) return;
    clearSubmit();
    const lift = setTimeout(() => setRun((current) => current && { ...current, lifting: true }), COVER_MS);
    const end = setTimeout(() => setRun(null), COVER_MS + LIFT_MS);
    return () => {
      clearTimeout(lift);
      clearTimeout(end);
    };
  }, [playing]);

  const joined = run?.kind === 'signup';
  const waiting = user?.status !== 'approved';
  const entrance = run && user && (
    <div
      className={`auth-entrance ${run.lifting ? 'is-lifting' : ''}`}
      style={{ '--from-x': `${run.x}px`, '--from-y': `${run.y}px` } as CSSProperties}
      role="status"
    >
      <svg viewBox="0 0 320 90" aria-hidden="true">
        <path pathLength={1} d="M4 48H88l12-26 20 54 16-44 8 16h48l26 26 50-62" />
      </svg>
      <strong>{joined ? 'Account created' : `Welcome back, ${user.name}`}</strong>
      <span>{waiting ? 'An administrator will review your account' : 'Opening your dashboard'}</span>
    </div>
  );

  return { holding: Boolean(run && !run.lifting), entrance };
}
