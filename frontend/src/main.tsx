import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/hanken-grotesk';
import './style.css';
import './landing.css';

// The prerendered landing page is already playing its entrance. Continue from there instead of restarting it.
const intro = document.querySelector('[data-prerendered] h1')?.getAnimations?.()[0];
if (intro) document.documentElement.style.setProperty('--intro-offset', `-${Math.round(Number(intro.currentTime) || 0)}ms`);

createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((error) => {
      console.error('Service worker registration failed:', error);
    });
  });
}
