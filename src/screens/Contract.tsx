import { currentContractRequest, declineContractRequest } from '../engine/contract-requests';
import { pName } from '../engine/namesakes';
import { useState } from 'react';
import { FD } from '../ds';
import { askingWage, blocked, negotiate, ROLE_SHARE, type ContractTerms, type PromiseKind } from '../engine/negotiation';
import { expectedRole, SQUAD_ROLES, wageBill, type SquadRole } from '../engine/transfers';
import type { GameState } from '../engine/types';
import { fromCur, toCur } from '../store';
import type { Screen } from './shared';
import { tr } from '../i18n';

const REQUEST_STATUS = { fulfilled:'Request fulfilled', declined:'Request declined', expired:'Request expired', withdrawn:'Request withdrawn' };
const PCT = (n: number) => (n ? `${n}%` : tr("None"));

/** Contract talks with one of your players: wage and length, plus the role, wage clauses, a release clause and
    promises. His asking wage updates as you change the package. */
export default function Contract({ g, id, go, update }: { g: GameState; id?: string; go: (s: Screen, id?: string) => void; update: (fn: (d: GameState) => void) => void }) {
  const p = id ? g.players[id] : undefined;
  const cur = g.currency;
  const [role, setRole] = useState<SquadRole | ''>('');
  const [rise, setRise] = useState(0);
  const [relCut, setRelCut] = useState(0);
  const [proRise, setProRise] = useState(0);
  const [minFee, setMinFee] = useState<'none' | 'low' | 'high'>(p?.releaseClause ? 'high' : 'none');
  const [promises, setPromises] = useState<PromiseKind[]>([]);
  const [years, setYears] = useState(p && p.age >= 32 ? 1 : 3);
  const [wage, setWage] = useState<number | null>(null);
  const [result, setResult] = useState<string | null | undefined>(undefined);
  if (!p || p.clubId !== g.userClubId) return <div className="pg-empty">{tr("Not your player. ")}<button className="pg-link" onClick={() => go('squad')}>{tr("Squad")}</button></div>;
  const request = currentContractRequest(g,p);
  const club = g.clubs[g.userClubId];
  const exp = expectedRole(g, p);
  const terms: ContractTerms = { ...(role ? { role } : {}), rise, relegationCut: relCut, promotionRise: proRise, minFee: minFee === 'none' ? 0 : Math.round((p.value * (minFee === 'low' ? 1.5 : 2.5)) / 100_000) * 100_000 };
  const pkg = { years, terms, promises };
  const ask = askingWage(g, p, pkg);
  const shown = wage ?? toCur(ask, cur);
  const why = blocked(g, p, pkg);
  const room = toCur(club.wageBudget - wageBill(g), cur);
  const toggle = (k: PromiseKind) => setPromises((l) => (l.includes(k) ? l.filter((x) => x !== k) : [...l, k]));
  const offer = () => {
    const o = { wage: fromCur(shown, cur), ...pkg };
    const msg = negotiate(structuredClone(g), p.id, o); // dry run so the answer is known now
    if (msg === null) update((d) => { negotiate(d, p.id, o); });
    setResult(msg);
  };
  const seg = <T extends string | number>(label: string, value: T, opts: Array<[T, string]>, set: (v: T) => void) => (
    <div className="fd-field">
      <span className="fd-field__label">{tr(label)}</span>
      <div className="fd-seg" role="radiogroup" aria-label={tr(label)}>
        {opts.map(([v, l]) => <button key={String(v)} type="button" role="radio" aria-checked={value === v} className={'fd-seg__opt' + (value === v ? ' is-on' : '')} onClick={() => { set(v); setWage(null); }}>{tr(l)}</button>)}
      </div>
    </div>
  );
  return (
    <div className="pg-stack" style={{ maxWidth: 760 }}>
      <div><h1 className="pg-title">{tr("New contract: ")}{pName(p)}</h1>
        <p className="pg-sub">{tr("Current deal: ")}<FD.Money amount={toCur(p.wage, cur)} currency={cur} perWeek />{tr(" until June ")}{p.contractEnd + 1}{tr(". Wage budget room: ")}<FD.Money amount={room} currency={cur} perWeek />.{p.brokenPromises ? tr(" He remembers {0} broken {1}: he'll want more.", { 0: p.brokenPromises, 1: p.brokenPromises === 1 ? 'promise' : 'promises' }) : ''}</p></div>
      {request?.status === 'pending' ? <section className="pg-card">
        <h2 className="pg-h">{tr("Pending contract request")}</h2>
        <p>{request.kind === 'security' ? tr("Requested contract through the {0} season.", {0:request.target}) :
          <>{tr("Requested weekly wage")}: <FD.Money amount={toCur(request.target,cur)} currency={cur} perWeek /></>}</p>
        <p className="hm-note">{tr("Respond by {0}. An accepted offer must meet the requested target to resolve it.", {0:request.dueOn})}</p>
        <FD.Button size="sm" variant="secondary" onClick={() => update(d => { declineContractRequest(d,p.id,request.askedOn); })}>{tr("Decline contract request")}</FD.Button>
      </section> : null}
      {request && request.status !== 'pending' ? <p className="hm-note" role="status">{tr("Contract request status")}: {tr(REQUEST_STATUS[request.status])}</p> : null}
      <div className="pg-card pg-stack" style={{ gap: 16 }}>
        <div className="fd-grid2">
          <FD.Field label={tr("Squad role")} hint={tr("He sees himself as a {0} (about {1}% of games). A bigger role means a lower wage, and he'll expect the games.", { 0: exp.toLowerCase(), 1: Math.round(ROLE_SHARE[exp] * 100) })}>
            <select className="fd-input" value={role} aria-label={tr("Squad role")} onChange={(e) => { setRole(e.target.value as SquadRole | ''); setWage(null); }}>
              <option value="">{exp} (what he expects)</option>
              {SQUAD_ROLES.filter((r) => r !== exp).map((r) => <option key={r} value={r}>{r}{tr(" · about ")}{Math.round(ROLE_SHARE[r] * 100)}{tr("% of games")}</option>)}
            </select>
          </FD.Field>
          <FD.Field label={tr("Length")} hint={p.age >= 32 ? tr("Players over 32 sign for 2 years at most") : undefined}><FD.NumberInput value={years} min={1} max={5} suffix={years === 1 ? 'year' : 'years'} onChange={setYears} label={tr("Contract length")} /></FD.Field>
        </div>
        <div className="fd-grid2">
          {seg('Yearly wage rise', rise, [[0, 'None'], [5, '5%'], [10, '10%']], setRise)}
          {seg('Release clause', minFee, [['none', 'None'], ['high', `${FD.formatMoney(toCur(p.value * 2.5, cur), cur)}`], ['low', `${FD.formatMoney(toCur(p.value * 1.5, cur), cur)}`]], setMinFee)}
          {seg('Wage cut if relegated', relCut, [[0, 'None'], [25, '25%'], [50, '50%']], setRelCut)}
          {seg('Wage rise if promoted', proRise, [[0, 'None'], [25, '25%'], [50, '50%']], setProRise)}
        </div>
        <div className="fd-field" role="group" aria-label={tr("Promises")}>
          <span className="fd-field__label">{tr("Promises")}</span>
          <div className="pg-row" style={{ gap: 18 }}>
            <label className="tr-check"><input type="checkbox" checked={promises.includes('captain')} onChange={() => { toggle('captain'); setWage(null); }} />{tr(" Make him captain")}</label>
            <label className="tr-check"><input type="checkbox" checked={promises.includes('signing')} onChange={() => { toggle('signing'); setWage(null); }} />{tr(" Sign a quality player this window")}</label>
          </div>
        </div>
        <p className="hm-note" style={{ margin: 0 }}>Rises, promotion rises and a release clause he can use make him cheaper now; a relegation cut costs you. A promised signing is judged when the window closes: break it and he won't forget. Terms: rise {PCT(rise)}{tr(" · relegation cut ")}{PCT(relCut)}{tr(" · promotion rise ")}{PCT(proRise)}.</p>
        <FD.Field label={tr("Wage")} hint={tr("For this package his agent wants about {0}", { 0: FD.formatMoney(toCur(ask, cur), cur, { perWeek: true }) })} tone={fromCur(shown, cur) >= ask * 0.97 ? 'ok' : 'warn'}>
          <FD.MoneyInput value={shown} onChange={(v: number) => setWage(v)} currency={cur} perWeek label={tr("Weekly wage")} />
        </FD.Field>
        {why ? <p className="fd-warn" role="status">{why}</p> : null}
        {result === null && <p className="fd-ok" role="status">{pName(p)}{tr(" has signed until June ")}{g.players[p.id].contractEnd + 1}.</p>}
        {typeof result === 'string' && <p className="fd-money--neg" role="alert">{result}</p>}
        <div className="pg-row" style={{ justifyContent: 'flex-end' }}>
          <FD.Button variant="ghost" onClick={() => go('player', p.id)}>{tr("Back")}</FD.Button>
          <FD.Button icon="contract" onClick={offer} disabled={result === null || !!why}>{tr("Offer contract")}</FD.Button>
        </div>
      </div>
    </div>
  );
}
