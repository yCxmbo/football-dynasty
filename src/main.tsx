import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './ds';
import './app.css';
import App from './App';
import './install';
import { langReady } from './i18n';

// a saved Spanish or Portuguese choice loads its dictionary first (English starts at once)
void langReady.then(() => createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>));

// offline play once loaded (production builds only)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => { navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined); });
}
