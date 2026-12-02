/* A first visit (no saved careers): the new-game screen on its own, without the rest of the game. While you choose
   a club the game loads in the background; starting (or importing a save) hands over to it. */
import { lazy, Suspense, useEffect, useState } from 'react';
import LoadingScreen from './LoadingScreen';
import type { FirstAction } from './App';
import { getLang, LangContext, loadLang, setLang, type Lang } from './i18n';

const NewGame = lazy(() => import('./screens/NewGame'));
const App = lazy(() => import('./App'));


export default function FirstRun() {
  const [lang, setL] = useState<Lang>(getLang());
  const change = (l: Lang) => { void loadLang(l).then(() => { setLang(l); setL(l); }); };
  const [first, setFirst] = useState<FirstAction | null>(null);
  // the rest of the game, fetched once the screen is up (so starting is instant)
  useEffect(() => {
    const warm = () => { void import('./App').catch(() => undefined); };
    const w = window as unknown as { requestIdleCallback?: (f: () => void) => void };
    if (w.requestIdleCallback) w.requestIdleCallback(warm); else setTimeout(warm, 1500);
  }, []);
  if (first) return <Suspense fallback={<LoadingScreen />}><App first={first} /></Suspense>;
  return (
    <LangContext.Provider value={{ lang, change }}>
      <Suspense fallback={<LoadingScreen />}>
        <NewGame careers={[]} onStart={(o) => setFirst({ start: o })} onImport={async (text) => { setFirst({ importText: text }); return null; }} />
      </Suspense>
    </LangContext.Provider>
  );
}
