import { Outlet, useLocation } from 'react-router-dom';
import { useLayoutEffect, useRef, useState } from 'react';
import Sidebar from '../components/Sidebar';
import Topbar from '../components/Topbar';
import OfflineBanner from '../components/OfflineBanner';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const page = useRef<HTMLElement>(null);
  const { pathname } = useLocation();

  useLayoutEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    page.current?.animate([{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], {
      duration: 280,
      easing: 'cubic-bezier(0.22, 1, 0.36, 1)'
    });
  }, [pathname]);

  return (
    <div className="app-shell">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="main-area">
        <Topbar onMenuToggle={() => setSidebarOpen(true)} />
        <OfflineBanner />
        <main className="page-content" ref={page}>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
