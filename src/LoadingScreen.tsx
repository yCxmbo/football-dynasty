import { tr } from './i18n';

/** Indeterminate feedback: no invented percentages or minimum display time. */
export function LoadingIndicator() {
  return <span className="fd-loading-track" aria-hidden="true"><span /></span>;
}

export default function LoadingScreen({ compact = false, career = false }: { compact?: boolean; career?: boolean }) {
  const message = career ? tr("Loading your career…") : tr("Loading…");
  if (compact) return <div className="pg-card fd-loading-panel" role="status"><LoadingIndicator /><span>{message}</span></div>;
  return (
    <main className="ng ng--loading fd-loading-screen">
      <img className="ng__crest" src={`${import.meta.env.BASE_URL}crest-512.png`} alt={tr("Football Dynasty")} />
      <div className="fd-loading-panel" role="status"><LoadingIndicator /><span>{message}</span></div>
    </main>
  );
}
