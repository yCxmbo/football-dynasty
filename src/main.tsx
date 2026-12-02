import { StrictMode, lazy, Suspense } from 'react';
const UiKit = lazy(() => import('./UiKit'));
import { createRoot } from 'react-dom/client';
import './ds';
import './app.css';
import './visual-refresh.css';
import './install';
import LoadingScreen from './LoadingScreen';
import { langReady, tr } from './i18n';
import { registerWorker } from './update';

/** A returning player (a saved career, or the old single save) goes straight to the game; a first visit gets the
    new-game screen alone, and the rest of the game loads while they choose (see FirstRun.tsx). */
function returning() {
  try { return JSON.parse(localStorage.getItem('football-dynasty:careers') ?? '[]').length > 0 || !!localStorage.getItem('football-dynasty:save:v1'); } catch { return true; }
}
const root = createRoot(document.getElementById('root')!);
if (new URLSearchParams(window.location.search).get('ui-kit') === '1') {
  root.render(<StrictMode><Suspense fallback={<div role="status">Loading UI kit…</div>}><UiKit /></Suspense></StrictMode>);
} else {
const isReturning = returning();
root.render(<StrictMode><LoadingScreen career={isReturning} /></StrictMode>);
const shell = isReturning ? import('./App') : import('./FirstRun');

// a saved Spanish or Portuguese choice loads its dictionary first (English starts at once)
void Promise.all([langReady, shell]).then(([, m]) => { const Root = m.default as () => JSX.Element; root.render(<StrictMode><Root /></StrictMode>); }).catch(() => {
  root.render(<main className="ng ng--loading"><section className="pg-card fd-loading-panel" role="alert"><h1 className="pg-h">{tr("This screen didn’t load")}</h1><button type="button" className="fd-btn" onClick={() => window.location.reload()}>{tr("Reload")}</button></section></main>);
});

// offline play once loaded (production builds only)
}

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => registerWorker(`${import.meta.env.BASE_URL}sw.js`));
}
