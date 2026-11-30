/* Storylines on Home (the one running now) and Career (those finished). */
import { FD } from '../ds';
import { STORY_TITLE } from '../engine/stories';
import { seasonLabel } from '../engine/types';
import type { GameState } from '../engine/types';
import { tr, trMsg } from '../i18n';
import type { Screen } from './shared';

/** Home: the storyline running now, and whether it's waiting for you. */
export function StoryCard({ g, go }: { g: GameState; go: (s: Screen, id?: string) => void }) {
  const st = g.stories?.active;
  if (!st) return null;
  const m = st.messageId ? g.inbox.find((x) => x.id === st.messageId) : undefined;
  const waiting = !!m && m.choice?.answered === undefined;
  return (
    <section className="pg-card st-card" aria-labelledby="story-h">
      <span className="fd-label">{tr('Ongoing')}</span>
      <h2 className="pg-h" id="story-h">{tr(STORY_TITLE[st.id])}</h2>
      <p className="hm-note" style={{ margin: '4px 0 12px' }}>{waiting ? trMsg(m!.subject) : tr('The next development is a few days away.')}</p>
      {waiting ? <FD.Button size="sm" onClick={() => go('inbox', m!.id)}>{tr('Answer')}</FD.Button> : null}
    </section>
  );
}

/** Career: storylines so far, newest first. */
export function StoryHistory({ g }: { g: GameState }) {
  const done = g.stories?.done ?? [];
  if (!done.length) return null;
  return (
    <section className="pg-card" aria-labelledby="stories-h">
      <h2 className="pg-h" id="stories-h">{tr('Storylines')}</h2>
      <ul className="st-list">
        {done.slice(0, 12).map((d, i) => (
          <li key={i}><strong>{tr(STORY_TITLE[d.id])}</strong> <span className="fd-muted">· {seasonLabel(d.year)}{d.players.length ? ` · ${d.players.map((id) => g.players[id]?.name).filter(Boolean).join(', ')}` : ''}</span><br />{trMsg(d.outcome)}</li>
        ))}
      </ul>
    </section>
  );
}
