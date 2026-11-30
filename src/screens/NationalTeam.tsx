import { pName } from '../engine/namesakes';
import { useMemo } from 'react';
import { FD } from '../ds';
import { FORMATIONS, type Formation } from '../engine/match';
import { nextTournaments, summerTournaments, takesPart, tournamentName } from '../engine/international';
import { MAX_SQUAD, autoPick, candidates, jobOffers, managerReputation, reputationNeeded, resignJob, setNationalFormation, takeJob, toggleSelection } from '../engine/nationaljob';
import { NATION, nationName } from '../engine/nations';
import type { GameState, Player } from '../engine/types';
import { badgeUrl } from './badge';
import type { Screen } from './shared';
import { tr } from '../i18n';

const flag = (code: string) => badgeUrl({ id: `nation-${code}`, short: code, colours: NATION[code]?.colours });
/** The next tournament this nation can play in, e.g. "FIFA World Cup 2030". */
function nextFor(code: string, seasonStartYear: number) {
  for (let y = seasonStartYear; y < seasonStartYear + 8; y++) {
    const ids = summerTournaments(y).filter((id) => takesPart(id, code));
    if (ids.length) return `${tournamentName(ids[0])} ${y + 1}`;
  }
  return '—';
}
const stars = (ability: number) => Math.max(0.5, Math.min(5, Math.round(ability / 20) / 2));

function PlayerRows({ g, list, picked, onToggle, go, full }: { g: GameState; list: Player[]; picked: Set<string>; onToggle: (id: string) => void; go: (s: Screen, id?: string) => void; full: boolean }) {
  return (
    <table className="fd-mini nt-table"><tbody>
      {list.map((p) => {
        const on = picked.has(p.id);
        return (
          <tr key={p.id}>
            <td className="fd-muted" style={{ width: 36 }}>{p.pos}</td>
            <td><button className="pg-link" style={{ textDecoration: 'none' }} onClick={() => go('player', p.id)}>{pName(p)}</button>{p.injuredFor > 0 ? <span className="fd-warn">{tr(" · injured")}</span> : null}</td>
            <td className="fd-muted nt-club">{g.clubs[p.clubId]?.name ?? tr("Free agent")}</td>
            <td className="fd-num fd-muted">{p.age}</td>
            <td><FD.StarRating value={stars(p.ability)} size={12} /></td>
            <td style={{ textAlign: 'right' }}>
              <FD.Button variant={on ? 'secondary' : 'ghost'} onClick={() => onToggle(p.id)} disabled={!on && full}>{on ? tr("Drop") : tr("Pick")}</FD.Button>
            </td>
          </tr>
        );
      })}
    </tbody></table>
  );
}

export default function NationalTeam({ g, go, update, ranking }: { g: GameState; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void; ranking: string[] }) {
  const job = g.nationalJob;
  const rep = managerReputation(g);
  const offers = useMemo(() => jobOffers(g, ranking), [g, ranking]);
  const pool = useMemo(() => (job ? candidates(g, job.code).slice(0, 70) : []), [g, job]);
  const next = nextTournaments(g.year);

  if (!job) {
    const rank = (code: string) => ranking.indexOf(code) + 1;
    return (
      <div className="pg-stack" style={{ gap: 16 }}>
        <section className="pg-card">
          <h2 className="pg-h">{tr("Manage a national team")}</h2>
          <p className="hm-note" style={{ marginTop: 0 }}>
            {tr('You can lead a nation at the {0} alongside your club job: you pick the 26 and the formation, and the team plays the summer tournaments.', { 0: next.names.length ? next.names.map((x) => tr(x)).join(` ${tr('and')} `) : tr('next tournament') })}{' '}
            {tr('Federations hire on reputation. Yours is {0}; the top five nations ask for {1}, the top twelve {2}, the top 25 {3}.', { 0: rep, 1: reputationNeeded(1), 2: reputationNeeded(6), 3: reputationNeeded(13) })}{' '}
            {tr('Win trophies to raise it. A top nation that goes out in the group stage, or fails to qualify, will dismiss you.')}
          </p>
          {offers.length ? (
            <table className="fd-mini"><tbody>
              {offers.map((o) => (
                <tr key={o.code}>
                  <td><span className="club-cell"><img className="club-badge" src={flag(o.code)} alt="" />{nationName(o.code)}</span></td>
                  <td className="fd-muted">{NATION[o.code].confed}</td>
                  <td className="fd-muted fd-num">{tr("World #")}{rank(o.code)}</td>
                  <td style={{ textAlign: 'right' }}><FD.Button onClick={() => update((d) => takeJob(d, o.code))}>{tr("Take the job")}</FD.Button></td>
                </tr>
              ))}
            </tbody></table>
          ) : <p className="hm-note">{tr("No national team would appoint you yet.")}</p>}
        </section>
      </div>
    );
  }

  const picked = new Set(job.squad);
  const sel = job.squad.map((id) => g.players[id]).filter(Boolean).sort((a, b) => ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'].indexOf(a.pos) - ['GK', 'CB', 'LB', 'RB', 'DM', 'CM', 'AM', 'LW', 'RW', 'ST'].indexOf(b.pos) || b.ability - a.ability);
  const gks = sel.filter((p) => p.pos === 'GK').length;
  const full = job.squad.length >= MAX_SQUAD;
  const others = pool.filter((p) => !picked.has(p.id));
  return (
    <div className="pg-stack" style={{ gap: 16 }}>
      <section className="pg-card intl-hero">
        <img className="club-badge club-badge--lg" src={flag(job.code)} alt="" />
        <div style={{ flex: 1 }}>
          <p className="pg-h" style={{ margin: 0 }}>{tr("National team · since ")}{job.since + 1}</p>
          <h2 className="pg-title" style={{ margin: '2px 0' }}>{nationName(job.code)}</h2>
          <p className="hm-note" style={{ margin: 0 }}>
            World #{ranking.indexOf(job.code) + 1}{tr(" · Record ")}{job.w}–{job.d}–{job.l}
            {job.tournaments.length ? ` · ${job.tournaments.map((t) => `${t.name}: ${t.reached}`).join(' · ')}` : ''}
            {` · Next: ${nextFor(job.code, g.year)}`}
          </p>
        </div>
        <FD.Button variant="ghost" onClick={() => { if (confirm(tr("Resign as {0} manager?", { 0: nationName(job.code) }))) update((d) => resignJob(d)); }}>{tr("Resign")}</FD.Button>
      </section>

      <div className="pg-row" style={{ flexWrap: 'wrap', gap: 'var(--space-4)', alignItems: 'flex-end' }}>
        <FD.Field label={tr("Formation")}>
          <FD.Select value={job.formation} label={tr("Formation")} options={(Object.keys(FORMATIONS) as Formation[]).map((f) => ({ value: f, label: f }))} onChange={(v: string) => update((d) => setNationalFormation(d, v as Formation))} />
        </FD.Field>
        <FD.Button variant="secondary" onClick={() => update((d) => { if (d.nationalJob) d.nationalJob.squad = autoPick(d, d.nationalJob.code); })}>{tr("Pick the best 26")}</FD.Button>
        <span className="hm-note">{job.squad.length}/{MAX_SQUAD}{tr(" picked · ")}{gks} goalkeeper{gks === 1 ? '' : 's'}{gks < 3 ? tr(" (take three)") : ''}{tr(". Injured or retired picks are replaced at the tournament by the best available.")}</span>
      </div>

      <div className="pg-grid2 nt-grid">
        <section className="pg-card">
          <h2 className="pg-h">{tr("Your squad")}</h2>
          {sel.length ? <PlayerRows g={g} list={sel} picked={picked} onToggle={(id) => update((d) => toggleSelection(d, id))} go={go} full={full} />
            : <p className="hm-note">{tr("Nobody picked yet.")}</p>}
        </section>
        <section className="pg-card">
          <h2 className="pg-h">{tr("Eligible players")}</h2>
          <PlayerRows g={g} list={others} picked={picked} onToggle={(id) => update((d) => toggleSelection(d, id))} go={go} full={full} />
        </section>
      </div>
    </div>
  );
}
