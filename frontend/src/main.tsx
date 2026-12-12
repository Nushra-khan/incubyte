import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
// Fonts are served from this site, so no visitor data goes to a font provider.
import '@fontsource-variable/martian-mono/wdth.css';
import '@fontsource/hanken-grotesk/400.css';
import '@fontsource/hanken-grotesk/600.css';
import './styles/index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// Fade out the loading splash from index.html once the app is on screen. The first visit in a
// session lets the board finish settling on DEPARTURES; later reloads hide it straight away.
const splash = document.getElementById('splash');
if (splash) {
  const SEEN = 'splash-seen';
  const firstVisit = !sessionStorage.getItem(SEEN);
  sessionStorage.setItem(SEEN, '1');
  const started = (window as Window & { __splashStart?: number }).__splashStart ?? Date.now();
  const wait = firstVisit ? Math.max(0, 1400 - (Date.now() - started)) : 0;
  setTimeout(() => {
    splash.classList.add('splash-out');
    setTimeout(() => splash.remove(), 500);
  }, wait);
}
