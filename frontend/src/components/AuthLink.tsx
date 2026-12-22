import type { MouseEvent } from 'react';
import { Link, useNavigate, type LinkProps } from 'react-router-dom';

const root = () => document.documentElement;

/** Resolves once the sign-in or sign-up page is on screen, or after a second whatever happens. */
function pageShown(path: string): Promise<void> {
  return new Promise((resolve) => {
    const started = performance.now();
    const check = () => {
      if (document.querySelector(`[data-auth-page="${path}"]`) || performance.now() - started > 1000) resolve();
      else setTimeout(check, 10);
    };
    check();
  });
}

/** A link to the sign-in or sign-up page. The pressed button grows into the form's card. */
export default function AuthLink({ to, onClick, ...rest }: LinkProps & { to: '/login' | '/register' }) {
  const navigate = useNavigate();

  const handleClick = (event: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    const newTab = event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (event.defaultPrevented || newTab || !document.startViewTransition) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    event.preventDefault();
    if (root().hasAttribute('data-auth-transition')) return;
    // Between the two forms the card itself changes shape, so only a button on another page is a source.
    const source = document.querySelector('.login-card') ? null : event.currentTarget;
    source?.style.setProperty('view-transition-name', 'auth-card');
    root().setAttribute('data-auth-transition', source ? 'open' : 'swap');
    root().setAttribute('data-auth-entered', '');
    const transition = document.startViewTransition(async () => {
      navigate(to);
      await pageShown(to);
      source?.style.removeProperty('view-transition-name');
      window.scrollTo(0, 0);
    });
    void transition.finished.catch(() => {}).finally(() => root().removeAttribute('data-auth-transition'));
  };

  return <Link to={to} onClick={handleClick} {...rest} />;
}
