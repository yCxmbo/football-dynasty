import { validFinanceDate, weeklyDue } from './calendar-obligations';
import { applyDailyOperatingFinance, type OperatingRates } from './daily-operating-finance';
import { applyAIOwnerBudget } from './owner-policy';
import { annualOwnerInvestment, annualOwnerDividend } from './ownership';
import { reviewFinancialDistress, inAdministration, acceptOwnerRescue, sanctionAdministration } from './distress';
import { inheritedDebtWeekly, serviceInheritedDebt, manageAIInheritedDebt } from './inherited-debt';
import { tvFee } from './tv';
/* Club finances: weekly income and costs for every club; budgets and prize money at season end. */
import { clamp } from './ratings';
import { clubsInLeague, compInfo, cupResult, fixturesOf, leagueDef, roundsOf, type TableRow } from './competitions';
import type { Club, Fixture, GameState, Ledger } from './types';

export function emptyLedger(): Ledger {
  return { income: { gate: 0, tv: 0, sponsorship: 0, merchandise: 0, prize: 0, sales: 0 }, expenses: { wages: 0, staff: 0, transfers: 0 }, balanceHistory: [] };
}

/** A 22-matchday season covers a whole year of wages and contracts: each matchday carries 52/22 weeks. */
export const WEEKS_PER_MATCHDAY = 52 / 22;
export const TV_PER_MATCHDAY = 1_000_000;
/** League TV money per matchday by division. */
export const TV_BY_DIVISION: Record<number, number> = { 1: 1_000_000, 2: 450_000, 3: 220_000 };
/** Protect smaller clubs while moderating commercial income for stronger brands.
 * No reduction at reputation 35 or below; up to 20% at reputation 95.
 * Fan demand, not stadium capacity, drives merchandise sales.
 */
export function commercialCalibration(reputation: number) {
  return 1 - 0.2 * clamp((reputation - 35) / 60, 0, 1);
}
export const sponsorshipPerWeek = (c: Club) => {
  const rep = clamp(c.reputation, 15, 95);
  return Math.round(rep * 5000 * (0.5 + 0.5 * rep / 60) * commercialCalibration(rep));
};
export const merchandisePerWeek = (c: Club) => {
  const rep = clamp(c.reputation, 15, 95);
  const demand = fanBase({ ...c, reputation: rep });
  return Math.round(rep * 2000 * (0.65 + 0.35 * demand / 34900) * commercialCalibration(rep));
};
export const staffPerWeek = (c: Club) => Math.round(c.reputation * c.reputation * 55);
/** Operating cost calibration: fixed weekly maintenance per seat and variable event costs.
 * The initial three-season benchmark showed excessive cash accumulation; these
 * provisional rates increase the cost of running grounds without cutting small-club revenue.
 */
export const stadiumUpkeepPerWeek = (c: Club) => Math.round(Math.max(0, c.capacity) * 1.25);
export const matchdayOperatingCost = (crowd: number) => Math.round(Math.max(0, crowd) * 7);
export const ticketPrice = (c: Club) => Math.round(20 + c.reputation * 0.5);

/** Fill rate from reputation and league position (1 = top). */
export function attendance(c: Club, leaguePos: number, clubs: number) {
  const fill = clamp(0.55 + c.reputation / 250 + (clubs - leaguePos) / clubs / 8, 0.45, 1);
  return Math.round(Math.min(c.capacity, fanBase(c)) * fill);
}

export { wageBillOf } from './index';
import { wageBillOf } from './index';
import { staffWageBill } from './staff';
import { fanBase, upkeepPerWeek } from './facilities';
import { gateFactors } from './fans';
import { repayLoans, sponsorshipWeek } from './sponsors';
import { expectedGate } from './matchday';
import { asClub, isHuman } from './humans';
import { abroadFactor } from './friendlies';

/** Operating flows follow calendar dates in a rolling career, including
 * breaks between domestic seasons. Gate/TV and debt still use their existing paths. */
export function dailyOperatingFinance(s: GameState, date: string): boolean {
  return applyDailyOperatingFinance(s,date,operatingRates);
}

/** Same rates used by both actual daily posting and the finance projection. */
function operatingRates(state: GameState, c: Club): OperatingRates {
  const mine = c.id === state.userClubId;
  return {
    wages: wageBillOf(state,c.id),
    staff: (mine ? staffPerWeek(c) * 0.5 + staffWageBill(state) : staffPerWeek(c)) + upkeepPerWeek(state,c.id),
    stadium: stadiumUpkeepPerWeek(c),
    sponsorship: mine ? sponsorshipWeek(state,sponsorshipPerWeek(c)) : sponsorshipPerWeek(c),
    merchandise: merchandisePerWeek(c) * (mine ? abroadFactor(state) : 1),
  };
}

function weeklyOperatingCosts(r: OperatingRates) {
  return r.wages + r.staff + r.stadium;
}

/** A conservative four-week operating projection, not a fixture revenue forecast.
 * Current rates are held constant, and scheduled outgoing payments are capped
 * by remaining principal. No speculative revenue or borrowing is assumed. */
export function cashFlowProjection(s: GameState, clubId: string) {
  const c = s.clubs[clubId];
  return asClub(s,clubId,() => {
    const r = operatingRates(s,c);
    const weeklyNet = Math.round(r.sponsorship + r.merchandise - weeklyOperatingCosts(r));
    const installments = s.installments.filter(i => i.clubId === clubId)
      .reduce((sum,i) => sum + Math.min(i.remaining, 4*i.perMatchday),0);
    const bank = s.userClubId === clubId ? (s.loans ?? []).reduce((sum,l) => sum + Math.min(l.left,4*l.perWeek),0) : 0;
    // Reuse the actual debt service formula without mutating the club.
    const debt = c.inheritedDebt ? { ...c, inheritedDebt: { ...c.inheritedDebt } } : undefined;
    let inherited = 0;
    if (debt) for (let week = 0; week < 4; week++) inherited += serviceInheritedDebt(debt,1);
    const obligations = Math.round(installments + bank + inherited);
    return { weeklyNet, obligations, projectedBalance: c.balance + 4*weeklyNet - obligations };
  });
}

/** Review each rolling-calendar club once per elapsed day, even without fixtures.
 * Existing week counters persist in saved careers; matchday reviews are disabled
 * for rolling careers so time is not counted twice. */
export function dailyFinancialDistress(s: GameState, date: string, onTransition?: (clubId: string, entered: boolean) => void): boolean {
  if (!s.experimentalIndependentRollover || !s.independentDomesticSeasons || !validFinanceDate(date) ||
      (s.independentDistressDate ?? '') >= date) return false;
  const installments = new Map<string,number>();
  for (const i of s.installments) installments.set(i.clubId,(installments.get(i.clubId) ?? 0) + Math.min(i.remaining,i.perMatchday));
  for (const c of Object.values(s.clubs)) {
    if (!c.league || !s.independentDomesticSeasons[c.league]) continue;
    if (!c.financialDistress && c.balance >= -1_000_000) continue;
    asClub(s,c.id,() => {
      const bank = c.id === s.userClubId ? (s.loans ?? []).reduce((sum,l) => sum + Math.min(l.left,l.perWeek),0) : 0;
      const costs = weeklyOperatingCosts(operatingRates(s,c)) + inheritedDebtWeekly(c) + bank + (installments.get(c.id) ?? 0);
      const was = inAdministration(c);
      reviewFinancialDistress(c,1/7,costs);
      sanctionAdministration(s,c,was);
      if (!isHuman(s,c.id)) acceptOwnerRescue(c);
      const now = inAdministration(c);
      if (was !== now) onTransition?.(c.id,now);
    });
  }
  s.independentDistressDate = date;
  return true;
}

/** Debt service follows persisted weekly due dates independent of fixtures.
 * Distress is reviewed separately after the day's payments. */
export function dailyDebtFinance(s: GameState, date: string): boolean {
  if (!s.experimentalIndependentRollover || !s.independentDomesticSeasons || !validFinanceDate(date) ||
      (s.independentDebtFinanceDate ?? '') >= date) return false;
  for (const c of Object.values(s.clubs)) {
    if (!c.league || !s.independentDomesticSeasons[c.league]) continue;
    asClub(s,c.id,() => {
      const mine = c.id === s.userClubId;
      if (mine && s.loans?.length) repayLoans(s,1,date);
      const d = c.inheritedDebt;
      if (!d || d.remaining <= 0) return;
      const schedule = weeklyDue(d.nextDueOn,date);
      if (!schedule) return;
      d.nextDueOn = schedule.nextDueOn;
      if (!schedule.due) return;
      const before = d.remaining, payment = serviceInheritedDebt(c,1);
      if (mine && s.ledger && payment) {
        const principal = before - d.remaining;
        s.ledger.expenses.debtPrincipal = (s.ledger.expenses.debtPrincipal ?? 0) + principal;
        s.ledger.expenses.debtInterest = (s.ledger.expenses.debtInterest ?? 0) + payment - principal;
        s.ledger.balanceHistory.push(c.balance);
      }
    });
  }
  s.independentDebtFinanceDate = date;
  return true;
}

/** Legacy rounds include recurring costs; rolling careers book those daily. */
export function financeWeek(s: GameState, leagueIds: Set<string>, homeIds: Set<string>, positions: Record<string, number>, derbyHomes: Set<string> = new Set(), dailyOperating = false) {
  // this round's TV picks: a fee to both clubs, and a Monday crowd is a little smaller
  const tv: Record<string, Fixture> = {};
  for (const l of leagueIds) for (const f of fixturesOf(s, l)) if (f.matchday === s.matchday && f.tv) { tv[f.homeId] = f; tv[f.awayId] = f; }
  for (const c of Object.values(s.clubs)) {
    if (!c.league || !leagueIds.has(c.league)) continue;
    asClub(s, c.id, () => clubWeek(s, c, homeIds, positions, derbyHomes, leagueIds, tv[c.id], dailyOperating));
  }
}
function clubWeek(s: GameState, c: Club, homeIds: Set<string>, positions: Record<string, number>, derbyHomes: Set<string>, leagueIds: Set<string>, tvGame?: Fixture, dailyOperating = false) {
  {
    const l = leagueDef(s, c.league)!;
    const n = clubsInLeague(s, l.id).length;
    const w = 52 / roundsOf(s, l.id);
    // a derby sells out (as far as the fan base allows)
    const gf = c.id === s.userClubId ? gateFactors(s) : { price: 1, fill: 0 };
    const crowd = derbyHomes.has(c.id) ? Math.min(c.capacity, Math.round(fanBase(c) * 1.25)) : Math.min(c.capacity, Math.round(attendance(c, positions[c.id] ?? n, n) * (1 + gf.fill)));
    const monday = tvGame?.tv?.day === 'Mon' && tvGame.homeId === c.id ? 0.95 : 1;
    let paidCrowd = homeIds.has(c.id) ? Math.round(crowd * monday) : 0;
    let gate = homeIds.has(c.id) ? Math.round(crowd * monday * ticketPrice(c) * gf.price) : 0;
    const mine = c.id === s.userClubId;
    // your home game: the matchday model (its price, demand and crowd), kept on the fixture
    const fx = mine && homeIds.has(c.id) ? s.fixtures.find((f) => f.matchday === s.matchday && f.homeId === c.id && leagueIds.has(f.comp)) : undefined;
    if (fx) { const g = expectedGate(s, fx); gate = Math.round(g.income * monday); paidCrowd = Math.round(g.crowd * monday); fx.gate = { crowd: Math.round(g.crowd * monday), capacity: g.capacity, income: gate }; if (s.matchPricing) delete s.matchPricing[fx.id]; }
    const income = { gate, tv: l.tv + (tvGame ? tvFee(s, tvGame) : 0), sponsorship: Math.round((mine ? sponsorshipWeek(s, sponsorshipPerWeek(c)) : sponsorshipPerWeek(c)) * w), merchandise: Math.round(merchandisePerWeek(c) * w * (mine ? abroadFactor(s) : 1)) };
    if (!dailyOperating && mine && s.loans?.length) repayLoans(s, w);
    // your own backroom staff are on the books by name; other clubs' staff are a cost by reputation
    const wages = Math.round(wageBillOf(s, c.id) * w), staff = Math.round((c.id === s.userClubId ? staffPerWeek(c) * 0.5 + staffWageBill(s) : staffPerWeek(c)) * w + upkeepPerWeek(s, c.id) * w);
    const stadium = Math.round(stadiumUpkeepPerWeek(c) * w) + matchdayOperatingCost(paidCrowd);
    const eventCost = matchdayOperatingCost(paidCrowd);
    c.balance += income.gate + income.tv - eventCost;
    if (!dailyOperating) c.balance += income.sponsorship + income.merchandise - wages - staff - (stadium - eventCost);
    const debtBefore = c.inheritedDebt?.remaining ?? 0;
    const debtPayment = dailyOperating ? 0 : serviceInheritedDebt(c, w);
    const principalPaid = debtBefore - (c.inheritedDebt?.remaining ?? 0);
    if (!dailyOperating) {
      const wasInAdministration = inAdministration(c);
      reviewFinancialDistress(c, w, (wages + staff + stadium + debtPayment) / w);
      sanctionAdministration(s, c, wasInAdministration);
      if (!isHuman(s, c.id)) acceptOwnerRescue(c);
    }
    if (c.id === s.userClubId) {
      const L = s.ledger;
      L.income.gate += income.gate; L.income.tv += income.tv;
      if (!dailyOperating) {
        L.income.sponsorship += income.sponsorship; L.income.merchandise += income.merchandise;
        L.expenses.wages += wages; L.expenses.staff += staff;
      }
      if (debtPayment) {
        L.expenses.debtPrincipal = (L.expenses.debtPrincipal ?? 0) + principalPaid;
        L.expenses.debtInterest = (L.expenses.debtInterest ?? 0) + debtPayment - principalPaid;
      }
      L.expenses.facilities = (L.expenses.facilities ?? 0) + (dailyOperating ? eventCost : stadium);
      L.balanceHistory.push(c.balance);
    }
  }
}

/** Merit pool: 25% of the league's regular broadcast distribution, allocated by rank.
 * Equal broadcast payments are already booked during the season. The merit pool
 * scales with scheduled rounds, not quadratically with the number of clubs.
 * Default rounds correspond to a double round robin for standalone callers.
 */
export function prizeMoney(pos: number, clubs: number, tv = 1_200_000, rounds = 2 * (clubs - 1)) {
  if (clubs < 1 || pos < 1 || pos > clubs) return 0;
  const pool = Math.max(0, tv * rounds * clubs * 0.25);
  const weight = clubs + 1 - pos;
  const totalWeight = clubs * (clubs + 1) / 2;
  // 20% of the merit pool is shared equally; 80% rewards league position.
  return Math.round(pool * (0.2 / clubs + 0.8 * weight / totalWeight));
}

/** Domestic cup awards reflect the host association's top-flight broadcast market.
 * A €1m per-round league retains the original payout; the floor protects small markets.
 */
export function domesticCupMarket(s: GameState, country?: string) {
  const top = s.world.leagues.find(l => l.country === country && l.tier === 1);
  return top ? clamp(Math.sqrt(Math.max(0, top.tv) / 1_000_000), 0.25, 1.5) : 1;
}

/** Prize money by stage reached, for a main cup; second cups pay half, continental competitions by rank. */
const STAGE_PRIZE: Record<string, number> = { Winners: 4_000_000, Final: 2_000_000, 'Semi-final': 1_000_000, 'Quarter-final': 500_000, 'Round of 16': 250_000, 'Round of 32': 120_000, 'Round of 64': 60_000, 'First round': 40_000 };
const CONT_PRIZE: Record<string, number> = { Winners: 15_000_000, Final: 11_000_000, 'Semi-final': 8_000_000, 'Quarter-final': 6_000_000, 'Round of 16': 5_000_000, 'Knockout play-off': 4_500_000, 'Group stage': 4_000_000, 'League phase': 4_000_000 };
export function cupPrize(s: GameState, comp: string, stage: string) {
  const c = compInfo(s, comp);
  if (c.kind === 'continental') return Math.round((CONT_PRIZE[stage] ?? 0) / (c.rank ?? 1));
  const market = domesticCupMarket(s, c.country);
  if (c.kind === 'super') return Math.round((stage === 'Winners' ? 1_000_000 : stage === 'Final' ? 500_000 : 0) * market);
  if (c.kind === 'cup') return Math.round((STAGE_PRIZE[stage] ?? 0) * (c.main ? 1 : 0.5) * market);
  return 0;
}

/** Group/league-phase results earn a modest bonus, separate from end-of-season progression awards.
 * Knockout results do not earn this bonus, avoiding duplicate progression incentives.
 */
export function continentalPerformanceBonus(f: Fixture, rank: number): [number, number] {
  if (!f.result || !/^(Group matchday|League phase) \d+$/.test(f.round)) return [0, 0];
  const divisor = Math.max(1, rank);
  const win = Math.round(500_000 / divisor), draw = Math.round(150_000 / divisor);
  const [h, a] = f.result.score;
  return h > a ? [win, 0] : h < a ? [0, win] : [draw, draw];
}

/** Gate receipts for a cup tie (neutral venues split a 60,000 crowd) and Continental TV money. */
export function cupGate(s: GameState, f: Fixture) {
  const H = s.clubs[f.homeId], A = s.clubs[f.awayId];
  const book = (c: Club, amount: number, kind: 'gate' | 'tv' | 'prize') => {
    c.balance += amount;
    // either manager's club (in a head-to-head the other one is swapped in to book it)
    if (isHuman(s, c.id)) asClub(s, c.id, () => { s.ledger.income[kind] += amount; });
  };
  const eventCost = (c: Club, crowd: number) => {
    const cost = matchdayOperatingCost(crowd);
    c.balance -= cost;
    if (isHuman(s, c.id)) asClub(s, c.id, () => { s.ledger.expenses.facilities = (s.ledger.expenses.facilities ?? 0) + cost; });
  };
  if (f.neutral) {
    const half = Math.round((60000 * 45) / 2);
    book(H, half, 'gate'); book(A, half, 'gate');
    eventCost(H, 30000); eventCost(A, 30000);
  } else if (isHuman(s, H.id)) {
    asClub(s, H.id, () => {
      const g = expectedGate(s, f);
      book(H, g.income, 'gate'); eventCost(H, g.crowd);
      f.gate = { crowd: g.crowd, capacity: g.capacity, income: g.income };
      if (s.matchPricing) delete s.matchPricing[f.id];
    });
  } else {
    const crowd = Math.round(Math.min(H.capacity, fanBase(H)) * 0.85);
    book(H, crowd * ticketPrice(H), 'gate'); eventCost(H, crowd);
  }
  const comp = compInfo(s, f.comp);
  if (comp.kind === 'continental') {
    const tv = Math.round(1_000_000 / Math.max(1, comp.rank ?? 1));
    book(H, tv, 'tv'); book(A, tv, 'tv');
    const [home, away] = continentalPerformanceBonus(f, comp.rank ?? 1);
    book(H, home, 'prize'); book(A, away, 'prize');
  }
}

/** One-off transition grant: 10% of the positive annual broadcast uplift.
 * It is paid on promotion only, before the board sets budgets.
 */
export function promotionGrant(previousAnnualTv: number, nextAnnualTv: number) {
  return Math.round(Math.max(0, nextAnnualTv - previousAnnualTv) * 0.1);
}

/** One-off relegation support: 25% of the lost annual broadcast income.
 * Settled once at season end, without recurring payment obligations.
 */
export function relegationParachute(previousAnnualTv: number, nextAnnualTv: number) {
  return Math.round(Math.max(0, previousAnnualTv - nextAnnualTv) * 0.25);
}

/** Moderate the discretionary transfer allowance when the broadcast market changes. */
export function divisionBudgetFactor(previousAnnualTv: number, nextAnnualTv: number) {
  if (previousAnnualTv <= 0) return 1;
  return clamp(Math.sqrt(Math.max(0, nextAnnualTv) / previousAnnualTv), 0.5, 1.5);
}

/** Preserve eight weeks of operating costs and scheduled near-term loan repayments.
 * Never allocate a new discretionary transfer budget against negative cash.
 */
export function sustainableTransferBudget(proposed: number, balance: number, weeklyCosts: number, repayments = 0) {
  const available = Math.max(0, balance - 8 * Math.max(0, weeklyCosts) - Math.max(0, repayments));
  return Math.floor(Math.max(0, Math.min(proposed, available)) / 50_000) * 50_000;
}

/**
 * Season end: league and cup prize money, reputation change, and the board's new budgets.
 * Returns a summary for each manager's club (by club id).
 */
export function seasonFinances(s: GameState, tables: Record<string, TableRow[]>, moves: Record<string, { to: string; dir: 'promoted' | 'relegated' }> = {}, options: { year?: number; cupIds?: ReadonlySet<string> } = {}) {
  const summary: Record<string, { prize: number; transferBudget: number; wageBudget: number; reputation: number; repChange: number; balance: number }> = {};
  for (const [leagueId, table] of Object.entries(tables)) {
    const l = leagueDef(s, leagueId)!;
    const n = table.length;
    const byRep = table.map((r) => s.clubs[r.clubId]).sort((a, b) => b.reputation - a.reputation);
    table.forEach((row, i) => {
      const c = s.clubs[row.clubId];
      const pos = i + 1;
      let prize = prizeMoney(pos, n, l.tv, roundsOf(s, leagueId));
      for (const comp of Object.keys(s.cups)) { if (options.cupIds && !options.cupIds.has(comp)) continue; const r = cupResult(s, comp, c.id); if (r) prize += cupPrize(s, comp, r); }
      const move = moves[c.id];
      if (move) {
        const destination = leagueDef(s, move.to);
        if (destination) {
          const previousTv = l.tv * roundsOf(s, leagueId);
          const nextTv = destination.tv * roundsOf(s, destination.id);
          prize += move.dir === 'promoted' ? promotionGrant(previousTv, nextTv) : relegationParachute(previousTv, nextTv);
        }
      }
      c.balance += prize;
      const expected = byRep.findIndex((x) => x.id === c.id) + 1;
      const repChange = clamp(Math.round((expected - pos) / 3) + (pos === 1 ? 2 : 0), -3, 4);
      c.reputation = clamp(c.reputation + repChange, 15, 95);
      // Project recurring income in the destination league, not the completed season.
      const budgetLeague = (move && leagueDef(s, move.to)) || l;
      const rounds = roundsOf(s, budgetLeague.id);
      const budgetClubs = Math.max(1, clubsInLeague(s, budgetLeague.id).length);
      const budgetPos = budgetLeague.id === l.id ? pos : Math.ceil(budgetClubs / 2);
      const crowd = attendance(c, budgetPos, budgetClubs);
      const weeklyIncome = (rounds * budgetLeague.tv + (rounds / 2) * crowd * ticketPrice(c)) / 52 + sponsorshipPerWeek(c) + merchandisePerWeek(c);
      const bill = wageBillOf(s, c.id);
      const operatingCosts = bill + staffPerWeek(c) + upkeepPerWeek(s, c.id) + stadiumUpkeepPerWeek(c) + (rounds / 2) * matchdayOperatingCost(crowd) / 52;
      const investment = annualOwnerInvestment(c, options.year ?? s.year, operatingCosts + inheritedDebtWeekly(c));
      if (investment && isHuman(s,c.id)) asClub(s,c.id, () => {
        s.ledger.income.ownerInvestment = (s.ledger.income.ownerInvestment ?? 0) + investment;
        s.ledger.balanceHistory.push(c.balance);
      });
      manageAIInheritedDebt(s, c, operatingCosts);
      const commitments = (s.installments ?? []).filter(i=>i.clubId===c.id).reduce((sum,i)=>sum+Math.max(0,i.remaining),0);
      const project = c.facilities?.project;
      const bankDebt = isHuman(s,c.id) ? asClub(s,c.id,()=> (s.loans ?? []).reduce((sum,l)=>sum+Math.max(0,l.left),0)) : 0;
      const dividend = annualOwnerDividend(c,options.year ?? s.year,weeklyIncome,operatingCosts+inheritedDebtWeekly(c),commitments+Math.max(0,(project?.cost ?? 0)-(project?.paid ?? 0)),bankDebt);
      if (dividend && isHuman(s,c.id)) asClub(s,c.id,()=> {
        s.ledger.ownerDividends = (s.ledger.ownerDividends ?? 0) + dividend;
        s.ledger.balanceHistory.push(c.balance);
      });
      const affordable = (weeklyIncome - inheritedDebtWeekly(c) - staffPerWeek(c) - upkeepPerWeek(s, c.id) - stadiumUpkeepPerWeek(c) - (rounds / 2) * matchdayOperatingCost(crowd) / 52) * 0.85 + Math.max(0, c.balance) / 520;
      c.wageBudget = Math.round(Math.max(bill * (c.balance > 0 ? 1.02 : 0.95), affordable) / 1000) * 1000;
      const market = budgetLeague.id === l.id ? 1 : divisionBudgetFactor(l.tv * roundsOf(s, leagueId), budgetLeague.tv * rounds);
      const base = c.reputation * c.reputation * 2500 * (c.balance > 0 ? 1 : 0.3) * market;
      const proposed = Math.round(clamp(Math.max(0, c.balance) * 0.35 + base, 250_000, 250_000_000) / 50_000) * 50_000;
      const repayments = isHuman(s, c.id) ? asClub(s, c.id, () => (s.loans ?? []).reduce((sum, loan) => sum + Math.min(loan.left, loan.perWeek * 8), 0)) : 0;
      const weeklyCosts = operatingCosts + inheritedDebtWeekly(c);
      c.transferBudget = inAdministration(c) ? 0 : sustainableTransferBudget(proposed, c.balance, weeklyCosts, repayments);
      if (!isHuman(s,c.id)) {
        const committed = (s.installments ?? []).filter(i=>i.clubId===c.id).reduce((sum,i)=>sum+Math.max(0,i.remaining),0);
        applyAIOwnerBudget(c, weeklyIncome, Math.max(0,weeklyCosts-bill), weeklyCosts, committed, budgetLeague.costLimit ?? 0.9);
      }
      if (isHuman(s, c.id)) {
        asClub(s, c.id, () => { s.ledger.income.prize += prize; });
        summary[c.id] = { prize, transferBudget: c.transferBudget, wageBudget: c.wageBudget, reputation: c.reputation, repChange, balance: c.balance };
      }
    });
  }
  return summary;
}
