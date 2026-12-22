import { useId } from 'react';

/** Shows where the button leads: a moon in light mode, a sun in dark mode. CSS morphs one into the other. */
export default function ThemeIcon() {
  const mask = useId();
  return (
    <svg className="theme-icon" width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <mask id={mask}>
        <rect width="24" height="24" fill="white" />
        <circle className="theme-icon-bite" cx="17" cy="7" r="7.5" fill="black" />
      </mask>
      <circle className="theme-icon-body" cx="12" cy="12" r="9" fill="currentColor" mask={`url(#${mask})`} />
      <path
        className="theme-icon-rays"
        d="M12 1.5v2.5M12 20v2.5M1.5 12H4M20 12h2.5M4.6 4.6l1.8 1.8M17.6 17.6l1.8 1.8M4.6 19.4l1.8-1.8M17.6 6.4l1.8-1.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
