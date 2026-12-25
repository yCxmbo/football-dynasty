import type { Position } from './ratings';
import type { Formation } from './match';
import type { ContinentalDef, CountryDef, CupDef, LeagueDef } from './worlddef';

export interface WorldMeta { name: string; source: 'builtin' | 'real' | 'import'; userCountry: string; countries: CountryDef[]; leagues: LeagueDef[]; cups: CupDef[]; continental: ContinentalDef[]; /** Named derbies. */ rivalries?: import('./rivalries').Rivalry[]; /** Referees by country (see referees.ts). */ referees?: import('./worlddef').RefereeDef[] }

export type Currency = 'EUR' | 'USD' | 'GBP';
export type Squad = 'First team' | 'U21' | 'U18';
export type ContractType = 'full-time' | 'youth';
export type Morale = 'high' | 'ok' | 'low';
export type Familiarity = 'natural' | 'accomplished' | 'competent' | 'unconvincing' | 'awkward';

export interface Player {
  id: string;
  clubId: string;
  name: string;
  /** Shown after the name when another player has the same one (see namesakes.ts). */
  tag?: string;
  nationality: string;
  pos: Position;
  positions: Record<string, Familiarity>;
  age: number;
  attributes: Record<string, number>;
  /** Hidden Current Ability 1–200, derived from attributes. */
  ability: number;
  /** Hidden Potential Ability 1–200. */
  potential: number;
  /** Hidden attributes 1–20 (never shown as numbers). */
  hidden: { ambition?: number; loyalty?: number; professionalism: number; injuryProneness: number; consistency: number; bigMatches: number };
  squad: Squad;
  contractType: ContractType;
  number: number;
  wage: number; // weekly, base currency (EUR)
  value: number; // base currency
  contractEnd: number; // season year the contract ends
  morale: Morale;
  dailyMorale?: { observed: Morale; credit: number };
  /** Persistent daily dissatisfaction pressure (0–100). */
  dailyDissatisfaction?: { score: number; date: string };
  /** Current long-term ambition, reviewed on the independent career calendar. */
  careerAmbition?: import('./career-ambitions').CareerAmbition;
  contractRequest?: import('./contract-requests').ContractRequest;
  transferInterest?: import('./transfer-interest').TransferInterest;
  teammateBonds?: { clubId: string; date: string; scores: Record<string, number> };
  dailyLeaveRequest?: { clubId: string; date: string };
  injuredFor: number; // legacy matchdays; approximate remaining severity in independent careers
  injuryReturnOn?: string; // calendar-based rehabilitation deadline
  /** Fitness 0–100: drops in matches, recovers between them. */
  condition?: number;
  /** Accumulated training fatigue, separate from match condition (0–100). */
  trainingFatigue?: number;
  /** Temporary settling-in period following a cross-country club move. */
  adaptation?: import('./player-adaptation').PlayerAdaptation;
  communication?: import('./player-communication').PlayerCommunication;
  dailyDevelopmentCredit?: number;
  developmentAppearances?: import('./playing-time-development').DevelopmentAppearance[];
  dailyDevelopmentOn?: string;
  /** Personal tactical knowledge at the last club trained with. */
  /** Club-specific role and duty knowledge, independent of attribute suitability. */
  /** Shared match experience with teammates at the current club. */
  partnerships?: { clubId: string; minutes: Record<string, number> };
  roleKnowledge?: { clubId: string; roles: Record<string, number>; duties: Record<string, number> };
  transitionKnowledge?: { clubId: string; counter: number; recovery: number; press: number };
  tacticalKnowledge?: { clubId: string; formations: Record<string, number> };
  /** Separate rehearsal knowledge for each phase; does not carry to a new club. */
  phaseKnowledge?: {clubId:string;attack:Record<string,number>;defence:Record<string,number>};
  suspendedFor: number; // matchdays
  yellowCards: number;
  captain?: boolean;
  career: SeasonLine[];
  /** Experimental country/year/club statistics, separate from legacy totals. */
  independentStats?: Record<string, IndependentPlayerSeasonStats>;
  independentCareer?: IndependentPlayerSeasonStats[];
  /** Recorded competitive career achievements, independent of club changes. */
  careerMilestones?: import('./career-milestones').CareerMilestone[];
  /** Last absolute calendar year of experimental annual development. */
  independentDevelopmentYear?: number;
  /** Announced final domestic campaign, scoped to the player's club. */
  retirementPlan?: import('./retirement-plans').RetirementPlan;
  /** Seasons trained aged 15–21, by club id and by country ('@' + id), for the registration rules (estimated until counted). */
  trained?: Record<string, number>;
  current: { apps: number; goals: number; assists: number; ratingSum: number; /** Goalkeepers playing an hour or more without conceding. */ cleanSheets?: number; /** Player of the match awards. */ potm?: number };
  releaseClause?: number;
  /** Attribute changes this season (shown on development cards). */
  progress?: Record<string, number>;
  /** Current Ability at the start of the season. */
  caStart?: number;
  /** Season the player joined the current club. */
  joined?: number;
  /** Generated at the start to complete a squad of named players: never above his nation's usual level for international selection. */
  filler?: boolean;
  /** Season awards won, newest first, e.g. "Golden Ball 2025/26". */
  awards?: string[];
  /** Visible attribute averages at the start of each season at your club (oldest first). */
  history?: Array<{ season: string; t: number; m: number; p: number }>;
  /** Agreed to join this club on a free when his contract ends. */
  preContract?: string;
  /** On loan: the owning club, the season it ends, and the squad he returns to. */
  loan?: import('./loans').Loan;
  /** Last AI early recall, preventing a new loan in the same registration window. */
  aiLoanRecalledOn?: string;
  /** Your players: contract terms beyond wage and length, open promises, and promises you broke. */
  terms?: import('./negotiation').ContractTerms;
  promises?: import('./negotiation').ContractPromise[];
  brokenPromises?: number;
  /** Your players only: what the current injury is, and whether he was rushed back. */
  injury?: import('./medical').Injury;
  /** International career: caps, goals and tournaments won. */
  intl?: { caps: number; goals: number; titles: string[] };
}

export type SessionType = 'fitness' | 'technical' | 'tactical' | 'setpieces' | 'matchprep' | 'recovery' | 'rest' | 'match';
export type Day = 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat' | 'Sun';
export type Intensity = 'low' | 'normal' | 'high';
export interface Training { setPieceFocus?: 'balanced'|'attack'|'defence'; individualLoad?: Record<string, 'light' | 'normal' | 'heavy'>; movementFocus?: 'balanced' | 'attack' | 'defence'; week: Record<Day, SessionType[]>; intensity: Intensity; /** Per player: an attribute, or 'role:<id>' to work on a role's key attributes. */ focus: Record<string, string>; /** Per player: a position he is learning, and his progress towards the next level. */ learn?: Record<string, { pos: string; progress: number }> }

export interface IndependentFinancialArchive {
  year: number;
  country: string;
  clubId: string;
  balance: number;
  transferBudget: number;
  wageBudget: number;
  outstandingInstallments: number;
  /** Detailed books are available for human-managed clubs only. */
  ledger?: Ledger;
}

export interface Ledger {
  income: { gate: number; tv: number; sponsorship: number; merchandise: number; prize: number; sales: number; ownerRescue?: number; ownerInvestment?: number };
  expenses: { wages: number; staff: number; transfers: number; facilities?: number; debtPrincipal?: number; debtInterest?: number; /** Spending-rule fines (rules.ts). */ fines?: number };
  /** Owner distributions are financing outflows, not operating expenses. */
  ownerDividends?: number;
  balanceHistory: number[];
}

/** clubId for players without a club. */
export const FREE_AGENT = 'free';

export interface RetiredPlayerArchive {
  playerId: string;
  name: string;
  nationality: string;
  position: Position;
  age: number;
  clubId: string;
  retiredOn: string;
  retirementPlan?: import('./retirement-plans').RetirementPlan;
  career: SeasonLine[];
  independentCareer: IndependentPlayerSeasonStats[];
  careerMilestones?: import('./career-milestones').CareerMilestone[];
  tributeClubIds?: string[];
  testimonial?: import('./testimonials').TestimonialRecord;
  postCareer?: import('./retirement-pathways').PostCareerPath;
  /** Legacy aggregate at retirement; not added to independent totals. */
  current: Player['current'];
  awards?: string[];
  international?: Player['intl'];
}

export interface IndependentPlayerSeasonStats {
  country: string;
  year: number;
  clubId: string;
  club: string;
  apps: number;
  goals: number;
  assists: number;
  ratingSum: number;
  cleanSheets: number;
  potm: number;
}

export interface SeasonLine { season: string; club: string; apps: number; goals: number; rating?: number; honour?: string }

export interface Club {
  id: string;
  name: string;
  /** A real head coach from the world file, used once when AI managers are first appointed. */
  coach?: { name: string; nationality: string; age?: number };
  short: string;
  reputation: number; // 1–100
  stadium: string;
  capacity: number;
  /** A reserve side: can't be promoted. */
  reserve?: boolean;
  /** Training ground and academy levels, and building work (your club; others use defaults). */
  facilities?: import('./facilities').Facilities;
  nickname: string;
  founded: number;
  balance: number;
  /** Simulated inherited financing, separate from cash and new bank loans. */
  inheritedDebt?: import('./inherited-debt').InheritedDebt;
  financialDistress?: import('./distress').FinancialDistress;
  ownership?: import('./ownership').Ownership;
  valuationHistory?: import('./valuation').ValuationSnapshot[];
  transferBudget: number;
  wageBudget: number; // weekly
  /** Tier of the club's league (1 = top), 0 for clubs that only play continental football. */
  division: number;
  /** League id from the world definition, if the club plays in a league. */
  league?: string;
  country: string;
  /** Optional custom-world working language for club communication. */
  workingLanguage?: import('./player-communication').WorkingLanguage;
  /** Badge colours [primary, secondary] (hex). */
  colours?: [string, string];
}

export type CompId = string;
export interface CompInfo {
  id: string; name: string; short: string; kind: 'league' | 'cup' | 'continental' | 'super' | 'playoff' | 'title' | 'friendly';
  country?: string; tier?: number; rounds?: string[]; leagueId?: string; rank?: number; size?: number; main?: boolean;
}

/** One dated slot in the season calendar; each "Continue" plays one slot. */
export interface Slot { index: number; date: string; week: number; day: 'Sat' | 'Sun' | 'Tue' | 'Wed' | 'Thu'; entries: Array<{ comp: CompId; round: string }> }

export interface CupState { round: number; alive: string[]; winner?: string; runnerUp?: string; exits: Record<string, string>; /** League phase: the top eight, who wait for the play-off winners. */ seeds?: string[] }

export interface Fixture {
  id: string;
  /** Calendar slot (1-based). */
  matchday: number;
  date: string;
  homeId: string;
  awayId: string;
  comp: CompId;
  round: string;
  /** Guest of honour for an independent-career testimonial friendly. */
  testimonialFor?: string;
  /** Knockout: a draw goes to penalties. */
  ko?: boolean;
  neutral?: boolean;
  group?: number;
  result?: MatchResult;
  /** Your home games: the crowd, the seats and the gate. */
  gate?: { crowd: number; capacity: number; income: number };
  /** Picked for TV: the new kick-off, and how many days after the Saturday it is played (see tv.ts). */
  tv?: { day: 'Sat' | 'Sun' | 'Mon'; time: string; shift: number };
}

export type EventType = 'goal' | 'penalty' | 'owngoal' | 'yellow' | 'red' | 'sub' | 'injury' | 'chance' | 'save' | 'whistle';
export interface MatchEvent { minute: number; order: number; type: EventType; side?: 'home' | 'away'; playerId?: string; player?: string; score?: [number, number]; text: string }
export interface PlayerRating { playerId: string; rating: number; goals: number; assists: number; card?: 'yellow' | 'red'; subbedOff?: number; subbedOn?: number; injured?: boolean; minutes: number }
export interface MatchStats { possession: [number, number]; shots: [number, number]; onTarget: [number, number]; xg: [number, number]; corners: [number, number]; fouls: [number, number]; yellow: [number, number]; red: [number, number]; passAcc: [number, number] }
export type ChanceSource = 'open' | 'counter' | 'penalty' | 'free kick' | 'corner' | 'throw-in';
/** Kept for your matches: cumulative xG at each minute and every shot with where it came from. */
export interface SetPieceOutcome { restartSide?: import('./routines').CornerSide; side: 0|1; minute: number; kind: 'penalty'|'corner'|'free kick'|'throw-in'; attackKey: string; defenceKey: string; xg: number; goal: boolean; takerId?: string; receiverId?: string; }
export interface MatchAnalysis { tacticalPeriods?: [import('./tactical-performance').TacticalPeriod[],import('./tactical-performance').TacticalPeriod[]]; automationPeriods?: [import('./tactical-automation').AutomationPeriod[],import('./tactical-automation').AutomationPeriod[]]; setPieceOutcomes?: SetPieceOutcome[]; routineUsage?: [Record<string,number>,Record<string,number>]; xg: Array<[number, number]>; chances: Array<{ m: number; side: 0 | 1; src: ChanceSource; goal: boolean; player?: string }> }
export interface TacticalSnapshot { model: 'live'|'quick'; sides: [{formation:string;passing?:string;press?:string;mentality?:string},{formation:string;passing?:string;press?:string;mentality?:string}] }
export interface MatchResult { scoreStates?: import('./opposition-score-state').MatchScoreStates; tacticalSnapshot?: TacticalSnapshot; score: [number, number]; pens?: [number, number]; winnerId?: string; events: MatchEvent[]; stats: MatchStats; ratings: { home: PlayerRating[]; away: PlayerRating[] }; analysis?: MatchAnalysis }

export interface InboxMessage { id: string; category: 'board' | 'transfers' | 'scouting' | 'medical' | 'media' | 'training' | 'youth' | 'match' | 'finance'; from: string; role?: string; date: string; subject: string; body: string[]; unread: boolean; bidId?: string; playerId?: string; /** A question to answer (press conference, player request). */ choice?: import('./media').Choice; /** A screen to open from the message (and what to show there). */ link?: { screen: string; label: string; id?: string } }

/** An AI club's bid for one of the user's players. */
export interface Bid { id: string; playerId: string; fromClubId: string; fee: number; status: 'open' | 'accepted' | 'rejected' | 'expired'; /** % paid now (the rest over a year). */ upfront?: number; /** % of his next sale, for you. */ sellOn?: number; /** Fee to buy him back within two seasons. */ buyBack?: number }
export interface Installment { clubId: string; perMatchday: number; remaining: number; nextDueOn?: string; /** Recipient; absent on legacy purchases already credited to the seller. */ toClubId?: string; /** Share of received cash added to the seller's transfer budget. */ budgetShare?: number }
export interface Negotiation { attempts: number; bestFeeRatio?: number; lastResponse?: OfferResponse; blockedUntilWindow?: boolean }
export interface OfferResponse { status: 'accepted' | 'rejected' | 'counter'; message: string; counter?: number; counterTerms?: Pick<import('./transfers').OfferTerms, 'fee' | 'upfront' | 'months' | 'appearanceFee' | 'goalBonus' | 'sellOn' | 'swapPlayerId'> }

export interface SeasonRecord { season: string; division: string; pos: number; pts: number; champion: string; topScorer?: { name: string; goals: number }; manager: string; isYou: boolean; movement?: 'promoted' | 'relegated'; cup?: string; leagueCup?: string; europe?: string }
export interface Trophy { name: string; tier: 'league' | 'cup' | 'continental' | 'super'; seasons: string[] }

/** Compact historical sporting snapshot, independent of current club membership. */
export interface DomesticCompetitionArchive {
  year: number;
  standings: Record<string, Array<{ clubId: string; pos: number; p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number }>>;
  champions: Record<string, string>;
  moves: Record<string, { to: string; dir: 'promoted' | 'relegated' }>;
  matches: Array<{ id: string; comp: string; round: string; date: string; homeId: string; awayId: string; score: MatchResult['score']; pens?: MatchResult['pens']; winnerId?: string }>;
  playoffs: Record<string, CupState>;
}

export interface DomesticCupArchive {
  year: number;
  competitionId: string;
  country: string;
  state: CupState;
  matches: DomesticCompetitionArchive['matches'];
}

export interface ContinentalCompetitionArchive {
  year: number;
  competitionId: string;
  qualification?: ContinentalSeasonRecord['qualification'];
  entrants: string[];
  state: CupState;
  groups: string[][];
  standings: Array<DomesticCompetitionArchive['standings'][string]>;
  matches: DomesticCompetitionArchive['matches'];
}

export interface ContinentalSeasonRecord {
  year: number;
  finalizedYear?: number;
  qualification?: { sourceYears: Record<string, number>; entrants: string[] };
}

export interface DomesticSeasonRecord {
  year: number;
  finalizedYear?: number;
}

export interface GameState {
  /** Internal opt-in for rolling calendars; not exposed in career creation yet. */
  experimentalIndependentRollover?: boolean;
  /** Optional shared AI backroom staff market; no human manager context. */
  aiStaffMarket?: import('./ai-staff-market').AIStaffMarket;
  /** Last date whose daily events were processed in an experimental career. */
  independentDailyProcessedOn?: string;
  independentTrainingDates?: Record<string, string>;
  independentTrainingSessions?: Record<string, import('./session-development').DailySessionRecord>;
  independentDevelopmentDate?: string;
  independentMoraleDate?: string;
  playerTrust?: Record<string, import('./player-trust').PlayerTrust>;
  playerTrustDate?: string;
  /** Dated manager-specific dressing-room unrest tracking. */
  managerUnrest?: import('./manager-support').ManagerUnrestState;
  lastComplaintResponse?: import('./collective-complaints').ComplaintRecord;
  /** Last elapsed day credited with physical condition recovery. */
  independentRecoveryDate?: string;
  /** Calendar receipt for recurring operating income and expenses. */
  independentOperatingFinanceDate?: string;
  independentDebtFinanceDate?: string;
  /** Calendar receipt for administration and recovery assessment. */
  independentDistressDate?: string;
  /** In-progress day and number of successfully completed processing phases. */
  independentDailyProgress?: { date: string; nextPhase: number; winterDeals?: Array<[string, string[]]> };
  /** Last completed intraday checkpoint in the rolling world. */
  independentIntradayClock?: { date: string; minute: number };
  /** Scheduled world events, retained across save/reload until acknowledged. */
  independentDailyQueue?: import('./daily-event-queue').ScheduledDailyEvent[];
  /** Last shared season/week in which global weekly work ran. */
  weeklySimulation?: { year: number; week: number };
  /** Optional lifecycle metadata; legacy saves initialize lazily. */
  domesticSeasons?: Record<string, DomesticSeasonRecord>;
  /** Experimental independent opening-year ledger; absent in normal careers. */
  independentDomesticSeasons?: Record<string, DomesticSeasonRecord>;
  /** Experimental continental lifecycle records, keyed by competition. */
  independentContinentalSeasons?: Record<string, ContinentalSeasonRecord>;
  /** Completed continental competitions, keyed by competition and season year. */
  continentalCompetitionArchive?: Record<string, Record<string, ContinentalCompetitionArchive>>;
  /** Continental progression prize payments, keyed by competition and season. */
  continentalPrizeSettlements?: Record<string, Record<string, Record<string, number>>>;
  /** Financial closing snapshots keyed by club and domestic season year. */
  independentFinancialArchive?: Record<string, Record<string, IndependentFinancialArchive>>;
  /** Historical profiles of players removed by independent retirement. */
  retiredPlayerArchive?: Record<string, RetiredPlayerArchive>;
  /** Last absolute year of independent free-agent pool maintenance. */
  independentFreeAgentYear?: number;
  /** Completed experimental domestic seasons, keyed by country and opening year. */
  domesticCompetitionArchive?: Record<string, Record<string, DomesticCompetitionArchive>>;
  /** Completed domestic cups and super cups, keyed by competition and opening year. */
  domesticCupArchive?: Record<string, Record<string, DomesticCupArchive>>;
  /** Latest experimental sporting outcome snapshot per country. */
  countrySportingOutcomes?: Record<string, { year: number; champions: Record<string, string>; moves: Record<string, { to: string; dir: 'promoted' | 'relegated' }> }>;
  version: 3;
  seed: number;
  rngState: number;
  year: number; // season starts in this year
  matchday: number; // next matchday to play (1-based)
  /** The current date (ISO); days pass one at a time, and a day with fixtures plays them. Unset: the next fixture date. */
  today?: string;
  userClubId: string;
  managerName: string;
  currency: Currency;
  clubs: Record<string, Club>;
  players: Record<string, Player>;
  fixtures: Fixture[];
  calendar: Slot[];
  /** League weeks this season (rounds of the longest league). */
  leagueWeeks: number;
  /** The world: countries, leagues, cups and continental competitions (clubs live in `clubs`). */
  world: WorldMeta;
  /** This season's competitions, including play-offs and super cups. */
  comps: Record<string, CompInfo>;
  cups: Record<string, CupState>;
  /** Continental group draws (club ids) per competition. */
  groups: Record<string, string[][]>;
  /** Each zones league's two zones (kept from season to season; see competitions.ts). */
  zones?: Record<string, [string[], string[]]>;
  /** Qualified clubs per competition for the coming season (continental, super cups). */
  qualified: Record<string, string[]>;
  /** Summer tournaments played so far (World Cup, Euro, Copa América). */
  internationals?: import('./international').Tournament[];
  /** The national team you manage alongside your club, if any. */
  nationalJob?: import('./nationaljob').NationalJob;
  /** Your coaching style, and the season you last changed it. */
  managerStyle?: import('./style').ManagerStyle;
  styleChanged?: number;
  /** Pre-season: friendly offers, friendlies played this summer, and what each arranged one pays. */
  friendlyOffers?: import('./friendlies').FriendlyOffer[];
  preseason?: number;
  friendlyFees?: Record<string, number>;
  /** Head-to-head records of every derby, and derbies you have won. */
  derbies?: Record<string, import('./rivalries').DerbyRecord>;
  derbyWins?: number;
  /** End-of-season awards: the latest season in full, and every Golden Ball and Golden Boy. */
  awards?: import('./awards').Awards;
  /** AI managers: every other club's, and those out of work. */
  managers?: import('./managers').ManagersState;
  /** Options to buy players you had on loan, open until the summer window shuts. */
  loanOptions?: Array<{ playerId: string; fromId: string; fee: number; year: number; deadline?: string; borrowerId?: string }>;
  /** Window events already handled this season (opening news, AI winter business per country...). */
  windowLog?: Record<string, boolean>;
  /** Your clubs' frozen registration lists, by "competition:club" (computer-run clubs use their best valid list). */
  registration?: Record<string, string[]>;
  /** League rounds whose TV picks have been made ("year:league:slot"). */
  tvRounds?: Record<string, boolean>;
  /** Transfer rumours before the next window. */
  rumours?: import('./market').Rumour[];
  /** The pundits' predicted tables for this season. */
  predictions?: import('./preview').Predictions;
  /** Your saved tactic and custom-formation library, with the active index. */
  tactics?: import('./tactics').TacticsState;
  /** How well your squad knows each formation, 0–100. */
  familiarity?: Record<string, number>;
  /** The board's vision for your club, and your requests to it. */
  vision?: import('./vision').ClubVision;
  /** Mentoring pairs at your club (experienced player and youngster). */
  mentoring?: import('./dynamics').Mentoring[];
  /** Last manager-led teammate mediation; optional for old saves. */
  lastMediation?: import('./teammate-mediation').MediationRecord;
  /** Your last one-to-one with each player, and the last team meeting. */
  talks?: Record<string, import('./talks').TalkRecord>;
  /** Preparation for your next match: a focus and a player to man-mark. */
  /** Explicitly recalled opponent plans, kept separate for each managed club. */
  oppositionPlans?:Record<string,Record<string,import('./opposition-plan').SavedOppositionPlan>>;
  matchPrep?: { oppositionInstructions?:import('./opposition-plan').OppositionInstructions; pressingPlan?: import('./pressing-traps').PressingPlan; rehearsed?: { focus: import('./opposition').Focus; formation: Formation; opponentFormation: Formation; managerKey: string; points: number }; fixtureId: string; focus?: import('./opposition').Focus; mark?: string };
  /** Your supporters' mood and ticket prices. */
  fans?: import('./fans').Fans;
  /** League points taken off clubs this season (a scenario's). */
  deductions?: Record<string, number>;
  /** Country coefficients: points per season from continental results, the last five seasons (oldest first). */
  coefficients?: Record<string, number[]>;
  /** Your relationship with each players' agency (agency id → 0–100; 50 when missing). */
  agents?: Record<string, number>;
  /** Your rival managers this season. */
  rivals?: import('./rivals').RivalsState;
  /** Ticket prices set for particular home games (fixture id → price). */
  matchPricing?: Record<string, import('./matchday').MatchPrice>;
  /** Youth and reserve leagues among your league's clubs, this season. */
  youthLeagues?: import('./youthleague').YouthState;
  /** Deadline day, live (the last day of your transfer window). */
  deadline?: import('./deadline').DeadlineState;
  /** Continental places that moved at the last season's turn. */
  coefMoves?: import('./coefficients').CoefMove[];
  /** The challenge scenario you're playing, if any. */
  scenario?: import('./scenarios').ScenarioState;
  /** Set once anything has been changed in the editor. */
  edited?: boolean;
  /** Your sponsorship deals and bank loans. */
  sponsors?: import('./sponsors').SponsorDeal[];
  loans?: import('./sponsors').Loan[];
  /** The first-season checklist (new careers only). */
  guide?: import('./guide').GuideState;
  /** What stops a long sim, and which kinds of message are muted. */
  prefs?: import('./prefs').Prefs;
  /** Set when a sim stopped early: why, and the message that stopped it. */
  simStop?: { reason: string; messageId: string };
  /** Your club's legends: long-serving or decorated players who retired here. */
  legends?: import('./legends').Legend[];
  /** Next season's youth candidates (once presented) and your youth scouting regions (nation codes). */
  youth?: import('./youth').YouthIntake;
  youthRegions?: string[];
  /** Your set-piece routines. */
  routines?: import('./routines').Routines;
  /** Named set-piece snapshots, isolated by club. */
  setPieceLibrary?: Record<string,import('./set-piece-library').SetPiecePlan[]>;
  /** Your feeder clubs and parent club. */
  affiliates?: import('./affiliates').Affiliate[];
  /** Optional club-scoped scouting coverage, seasonal commitments and geographic familiarity. */
  scoutingCoverage?: Record<string,import('./scouting-coverage').ScoutingCoverage>;
  /** Scouting assignments and the players they recommended. */
  network?: { assignments: import('./network').Assignment[]; recs: import('./network').Recommendation[]; seq: number };
  /** The press conference waiting for you (before or after your match), if any. */
  press?: import('./press').PressConference;
  /** Your league position after each league week this season, and past seasons' reviews (newest first). */
  course?: number[];
  reviews?: import('./seasonreview').SeasonReview[];
  /** Your saved player searches. */
  savedSearches?: Array<{ name: string; filters: import('./search').SearchFilters }>;
  /** You as a manager: attributes and coaching badges. */
  managerProfile?: import('./manager').ManagerProfile;
  /** Sell-on, buy-back and add-on clauses still running. */
  clauses?: import('./deals').Clause[];
  /** Your club's injuries this season, newest first. */
  injuryLog?: import('./medical').InjuryLogLine[];
  /** Optional club-managed physical recovery and return-to-training workload plans. */
  medicalPlans?: import('./medical-plans').MedicalPlanDesk;
  meeting?: { date: string; topic: import('./talks').MeetingTopic; reaction: import('./talks').Reaction };
  /** Your shape without the ball, if different. */
  defFormation?: import('./match').Formation;
  attFormation?: import('./match').Formation;
  /** Your roles and duties, one per slot of your formation. */
  roles?: import('./roles').SlotRole[];
  /** Your team instructions. */
  instructions?: import('./instructions').Instructions;
  /** Your chosen set-piece takers. */
  setPieces?: import('./live').SetPieceTakers;
  /** All-time records across the world. */
  records?: import('./records').Records;
  /** Achievements unlocked, with the season. */
  achievements?: Record<string, string>;
  /** The summer tournament you're managing live, if any (your results so far). */
  summer?: import('./summer').SummerState;
  /** Promises of more games made to unhappy players. */
  promises?: import('./media').PlayerPromise[];
  /** Your backroom staff by role, and candidates on the market. */
  staff?: Partial<Record<import('./staff').StaffRole, import('./staff').StaffMember>>;
  /** Optional club-scoped manual coaching responsibilities. */
  coachingPlan?: import('./coaching-plan').CoachingPlan;
  /** Club-funded staff courses and qualification history. */
  staffDevelopment?: import('./staff-development').StaffDevelopment;
  /** Advisory monthly staff review snapshots for the current club. */
  staffReviews?: import('./staff-reviews').StaffReviews;
  staffPool?: import('./staff').StaffMember[];
  /** Additional scouts employed by the current manager's club. */
  recruitmentScouts?: import('./staff').StaffMember[];
  /** Club and market year for optional specialist staff candidates. */
  specialistMarket?: string;
  /** Manager's director of football mandate and single approval-ready draft. */
  directorRecruitment?: import('./director-recruitment').DirectorRecruitment;
  /** Saved recruitment meeting schedule, records and manager position priorities. */
  recruitmentMeetingPlan?: import('./recruitment-meetings').RecruitmentMeetingPlan;
  /** Club-scoped staff job advertisements and technical director recommendations. */
  staffOffice?: import('./staff-office').StaffOffice;
  staffTalks?: import('./staff-negotiations').StaffTalkDesk;
  /** Your career across clubs: board trust, offers, vacancies, past clubs. */
  career?: import('./career').CareerState;
  inbox: InboxMessage[];
  history: Record<string, SeasonRecord[]>; // by club id
  trophies: Record<string, Trophy[]>; // by club id
  lineup: string[]; // user XI in slot order of `formation`
  /** Swap starters under 70% condition for fresh players before each match. */
  autoRotate?: boolean;
  formation: Formation;
  manager: { since: number; w: number; d: number; l: number; trophies: string[]; /** Manager of the Season awards. */ awards?: string[] };
  /** Timestamped report confidence; undated knowledge remains compatible with older saves. */
  scoutingIntel?: Record<string,import('./scouting-intel').ScoutingIntel>;
  /** Scouting knowledge 0–100 per player at other clubs (own players are always 100). */
  knowledge: Record<string, number>;
  scouting: string[]; // players being scouted (max 5)
  /** Individual competitive-match observation queue and bounded report archive. */
  playerObservations?: import('./player-observations').ObservationDesk;
  shortlist: string[];
  transferListed: string[]; // user's players offered for sale
  bids: Bid[];
  negotiations: Record<string, Negotiation>;
  installments: Installment[];
  training: Training;
  ledger: Ledger;
  lastLedger?: Ledger;
  /** AI clubs' players available for less (unused for now; reserved). */
  transferListedAI?: string[];
  lastUserFixtureId?: string;
  nextId: number;
  /** Two managers on one save (hot-seat): see humans.ts. The other manager's personal fields live there. */
  hotSeat?: import('./humans').HotSeat;
  /** Spending rules: each club's rung on the ladder, and transfer bans (rules.ts). */
  rules?: import('./rules').RulesState;
  /** Storylines: the one running now and those finished (stories.ts). */
  stories?: import('./stories').StoriesState;
  /** Deals offered between the two managers of a hot-seat save (managerdeals.ts). */
  managerOffers?: import('./managerdeals').ManagerOffer[];
  /** Your players' personal goals, this season and the last two (goals.ts). */
  playerGoals?: import('./goals').PlayerGoal[];
  /** Bidding wars for players you've bid for (contests.ts). */
  contests?: Record<string, import('./contests').Contest>;
  /** Late comebacks this season (dynamics: "never give up"). */
  lateShows?: { year: number; n: number };
  /** Players you chose to keep in for the next match, whatever the rotation advice (rotation.ts). */
  rotationKeep?: { fixtureId: string; ids: string[] };
  /** Your vice-captains (the captain carries the armband flag; leadership.ts). */
  leaders?: { vices: string[] };
  /** Fans won abroad on summer tours, by region (0–100), and the season a long-haul tour was made (friendlies.ts). */
  fansAbroad?: Record<string, number>;
  tourLag?: number;
  /** Your last in-house game (first team v reserves). */
  inHouse?: import('./inhouse').InHouseGame;
  /** Matches already watched live today by a manager whose turn has ended (played for real when the day moves on). */
  pendingLive?: Record<string, import('./live').LiveMatch>;
}

export function seasonLabel(year: number) { return `${year}/${String((year + 1) % 100).padStart(2, '0')}`; }
