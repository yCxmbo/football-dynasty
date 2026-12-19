import { expect, it } from 'vitest';
import { recordDevelopmentAppearances } from './playing-time-development';
import { progressCareerAmbition } from './career-ambitions';
import type { GameState, Player, Fixture } from './types';

const DATE = '2026-08-01';
const ctx = { games: 4, form: 0.5, expectedShare: 0.5 };
function sample() {
  const p = { id:'p', clubId:'club', age:25, squad:'First team', ability:120, injuredFor:0,
    contractEnd:2029, hidden:{ambition:15,loyalty:10} } as unknown as Player;
  const s = {year:2026, experimentalIndependentRollover:true, clubs:{club:{league:'l',reputation:65},away:{league:'l',reputation:85}},
    independentDomesticSeasons:{l:{year:2026}}} as unknown as GameState;
  return {s,p};
}

it('chooses age, ability, contract security and ambition-specific goals', () => {
  const {s,p} = sample();
  progressCareerAmbition(s,p,DATE,ctx);
  expect(p.careerAmbition?.kind).toBe('winning-form');
  expect(p.careerAmbition?.status).toBe('on-track');
  const young = sample().p;
  young.age=21;
  progressCareerAmbition(s,young,DATE,ctx);
  expect(young.careerAmbition?.kind).toBe('playing-time');

  const veteran = sample().p;
  veteran.age=30; veteran.contractEnd=2026;
  progressCareerAmbition(s,veteran,DATE,ctx);
  expect(veteran.careerAmbition?.kind).toBe('contract-security');
  expect(veteran.careerAmbition?.target).toBe(2027);

  const ambitious = sample().p;
  ambitious.ability=160; ambitious.hidden.ambition=18;
  progressCareerAmbition(s,ambitious,DATE,ctx);
  expect(ambitious.careerAmbition?.kind).toBe('higher-level');
  expect(ambitious.careerAmbition?.target).toBe(70);
});

it('assesses competitive minutes without friendlies, same-day matches or former-club matches', () => {
  const {s,p} = sample(); p.age=21;
  p.developmentAppearances=[
    {fixtureId:'a',date:'2026-07-21',minutes:90,friendly:false},
    {fixtureId:'b',date:'2026-07-25',minutes:90,friendly:true},
    {fixtureId:'c',date:DATE,minutes:90,friendly:false},
    {fixtureId:'d',date:'2026-07-28',minutes:90,friendly:false},
  ];
  const fixtures = new Set(['a','b','c']);
  progressCareerAmbition(s,p,DATE,{...ctx,competitiveFixtureIds:fixtures});
  expect(p.careerAmbition?.status).toBe('unmet');
  p.developmentAppearances.push({fixtureId:'e',date:'2026-07-30',minutes:90,friendly:false});
  fixtures.add('e');
  expect(progressCareerAmbition(s,p,'2026-08-02',{...ctx,competitiveFixtureIds:fixtures})).toBe(-0.08);
  p.injuredFor=3;
  expect(progressCareerAmbition(s,p,'2026-08-03',ctx)).toBe(0);
  expect(p.careerAmbition?.status).toBe('pending');
});

it('preserves unmet goals past monthly review and gives a grace period', () => {
  const {s,p} = sample(); p.age=21;
  expect(progressCareerAmbition(s,p,DATE,ctx)).toBe(0);
  expect(progressCareerAmbition(s,p,'2026-08-15',ctx)).toBe(0.15);
  expect(progressCareerAmbition(s,p,'2026-08-29',{...ctx,expectedShare:0.7})).toBe(0.15);
  expect(p.careerAmbition?.startedOn).toBe(DATE);
  expect(p.careerAmbition?.target).toBe(0.5);
  expect(p.careerAmbition?.reviewedOn).toBe('2026-08-29');
  const saved = JSON.stringify(p.careerAmbition);
  progressCareerAmbition(s,p,'2026-08-29',{games:0,form:0,expectedShare:0.1});
  expect(JSON.stringify(p.careerAmbition)).toBe(saved);
});

it('uses independent contract years and resets aspirations after a transfer', () => {
  const {s,p} = sample(); p.age=30; p.contractEnd=2027;
  s.independentDomesticSeasons!.l.year=2027;
  progressCareerAmbition(s,p,DATE,ctx);
  expect(p.careerAmbition?.target).toBe(2028);
  p.contractEnd=2029;
  expect(progressCareerAmbition(s,p,'2026-08-02',ctx)).toBe(-0.08);
  p.clubId='away';
  progressCareerAmbition(s,p,'2026-08-03',ctx);
  expect(p.careerAmbition?.clubId).toBe('away');
  expect(p.careerAmbition?.startedOn).toBe('2026-08-03');
  expect(p.careerAmbition?.kind).toBe('winning-form');
  s.experimentalIndependentRollover=false;
  const snapshot=JSON.stringify(p.careerAmbition);
  expect(progressCareerAmbition(s,p,'2026-09-01',ctx)).toBe(0);
  expect(JSON.stringify(p.careerAmbition)).toBe(snapshot);
});

function seasonSample(title=false) {
  const {s,p}=sample();
  p.age=26; p.hidden.ambition=title ? 19 : 17;
  s.clubs.club.reputation=title ? 91 : 78;
  s.world={leagues:[{id:'l',country:'eng',tier:1}],continental:[
    {id:'cl',places:{eng:4}}, {id:'el',places:{eng:2}},
  ]} as unknown as GameState['world'];
  return {s,p};
}

it('holds a title goal through monthly reviews and uses the archived champion, not table position', () => {
  const {s,p}=seasonSample(true);
  expect(progressCareerAmbition(s,p,DATE,ctx)).toBe(0);
  expect(p.careerAmbition?.kind).toBe('league-title');
  expect(progressCareerAmbition(s,p,'2026-09-15',{...ctx,form:-1})).toBe(0);
  expect(p.careerAmbition?.startedOn).toBe(DATE);
  s.domesticCompetitionArchive={eng:{2026:{year:2026,champions:{l:'club'},standings:{l:[{clubId:'away',pos:1},{clubId:'club',pos:2}]}}}} as unknown as GameState['domesticCompetitionArchive'];
  s.independentDomesticSeasons!.l.year=2027;
  expect(progressCareerAmbition(s,p,'2027-06-01',ctx)).toBe(-0.08);
  expect(p.careerAmbition?.seasonGoal?.settledOn).toBe('2027-06-01');
  expect(p.careerAmbition?.status).toBe('on-track');
  expect(progressCareerAmbition(s,p,'2027-06-29',ctx)).toBe(0);
  expect(p.careerAmbition?.target).toBe(2027);
});

it('does not fail a qualification ambition before all relevant qualification records exist', () => {
  const {s,p}=seasonSample();
  progressCareerAmbition(s,p,DATE,ctx);
  expect(p.careerAmbition?.kind).toBe('continental-qualification');
  s.independentContinentalSeasons={cl:{year:2027,qualification:{sourceYears:{eng:2026},entrants:['away']}},
    el:{year:2027,qualification:{sourceYears:{eng:2025},entrants:['club']}}};
  expect(progressCareerAmbition(s,p,'2027-06-01',ctx)).toBe(0);
  expect(p.careerAmbition?.status).toBe('pending');
  s.independentContinentalSeasons.el.qualification={sourceYears:{eng:2026},entrants:['away']};
  expect(progressCareerAmbition(s,p,'2027-06-02',ctx)).toBe(0.15);
  expect(p.careerAmbition?.status).toBe('unmet');
  expect(p.careerAmbition?.seasonGoal?.settledOn).toBe('2027-06-02');
});

it('recognizes qualification from an archive with the matching domestic source year', () => {
  const {s,p}=seasonSample();
  progressCareerAmbition(s,p,DATE,ctx);
  const restored=JSON.parse(JSON.stringify(p)) as Player;
  s.continentalCompetitionArchive={el:{2028:{qualification:{sourceYears:{eng:2026},entrants:['club']}}}} as unknown as GameState['continentalCompetitionArchive'];
  expect(progressCareerAmbition(s,restored,'2027-08-01',ctx)).toBe(-0.08);
  expect(restored.careerAmbition?.status).toBe('on-track');
});

it('does not penalize skipped qualification source years and resets on a transfer', () => {
  const {s,p}=seasonSample();
  progressCareerAmbition(s,p,DATE,ctx);
  s.independentContinentalSeasons={cl:{year:2028,qualification:{sourceYears:{eng:2027},entrants:['away']}},
    el:{year:2028,qualification:{sourceYears:{eng:2027},entrants:['away']}}};
  expect(progressCareerAmbition(s,p,'2028-01-01',ctx)).toBe(0);
  expect(p.careerAmbition?.status).toBe('pending');
  expect(p.careerAmbition?.seasonGoal?.settledOn).toBe('2028-01-01');
  p.clubId='away';
  progressCareerAmbition(s,p,'2028-01-02',ctx);
  expect(p.careerAmbition?.clubId).toBe('away');
  expect(p.careerAmbition?.startedOn).toBe('2028-01-02');
});

function record(s: GameState,p: Player,id:string,date:string,opts: {goals?:number;assists?:number;rating?:number;conceded?:number;minutes?:number;comp?:string;club?:string}={}) {
  s.players={p};
  const fixture={id,date,comp:opts.comp ?? 'league',homeId:'opponent',awayId:opts.club ?? p.clubId,result:{
    score:[opts.conceded ?? 0,2],ratings:{home:[],away:[{playerId:p.id,minutes:opts.minutes ?? 90,goals:opts.goals ?? 0,assists:opts.assists ?? 0,rating:opts.rating ?? 7}]}
  }} as unknown as Fixture;
  recordDevelopmentAppearances(s,fixture);
  return fixture;
}
it('tracks competitive scoring and assists per 90, ignoring duplicate, friendly, same-day and former-club appearances', () => {
  const {s,p}=sample(); p.pos='ST';
  const first=record(s,p,'a','2026-07-20',{goals:1});
  recordDevelopmentAppearances(s,first);
  record(s,p,'b','2026-07-22',{assists:1});
  record(s,p,'c','2026-07-25');
  record(s,p,'d','2026-07-26',{goals:9,comp:'friendly'});
  record(s,p,'e','2026-07-27',{goals:9,club:'away'});
  record(s,p,'f',DATE,{goals:9});
  expect(progressCareerAmbition(s,p,DATE,ctx)).toBe(-0.08);
  expect(p.careerAmbition?.kind).toBe('goal-contributions');
  expect(p.careerAmbition?.progress).toBe(2/3);
  expect(p.developmentAppearances?.length).toBe(6);
  p.injuredFor=2;
  expect(progressCareerAmbition(s,p,'2026-08-02',ctx)).toBe(0);
  expect(p.careerAmbition?.progress).toBeUndefined();
});
it('uses recorded minutes and ratings to assess defenders, but old saves with no metrics stay pending', () => {
  const {s,p}=sample(); p.pos='CB';
  for (let i=0;i<3;i++) record(s,p,String(i),'2026-07-23',{rating:6});
  expect(progressCareerAmbition(s,p,DATE,ctx)).toBe(0);
  expect(p.careerAmbition?.kind).toBe('match-ratings');
  expect(p.careerAmbition?.progress).toBe(6);
  expect(p.careerAmbition?.status).toBe('unmet');
  p.developmentAppearances=p.developmentAppearances?.map(a=>({fixtureId:a.fixtureId,date:a.date,minutes:a.minutes,friendly:a.friendly}));
  expect(progressCareerAmbition(s,p,'2026-08-02',ctx)).toBe(0);
  expect(p.careerAmbition?.status).toBe('pending');
});
it('credits goalkeepers only for eligible clean sheets and sufficient minutes', () => {
  const {s,p}=sample(); p.pos='GK';
  record(s,p,'a','2026-07-20',{conceded:0});
  record(s,p,'b','2026-07-21',{conceded:3});
  record(s,p,'c','2026-07-22',{conceded:2});
  record(s,p,'d','2026-07-23',{conceded:0,minutes:20});
  expect(progressCareerAmbition(s,p,DATE,ctx)).toBe(-0.08);
  expect(p.careerAmbition?.kind).toBe('clean-sheets');
  expect(p.careerAmbition?.progress).toBe(1/3);
});
it('holds a domestic cup goal until the correct archived final is available', () => {
  const {s,p}=seasonSample(); p.hidden.loyalty=15;
  s.world.cups=[{id:'cup',name:'Main cup',country:'eng',tiers:[1],main:true}];
  expect(progressCareerAmbition(s,p,DATE,ctx)).toBe(0);
  expect(p.careerAmbition?.kind).toBe('domestic-cup');
  s.cups={cup:{round:4,alive:['away'],winner:'away',exits:{club:'Semi-final'}}};
  expect(progressCareerAmbition(s,p,'2027-05-01',ctx)).toBe(0);
  s.domesticCupArchive={cup:{2026:{year:2026,competitionId:'cup',country:'eng',state:{winner:'away'},matches:[{homeId:'club',awayId:'away'}]}}} as unknown as GameState['domesticCupArchive'];
  expect(progressCareerAmbition(s,p,'2027-05-02',ctx)).toBe(0.15);
  expect(p.careerAmbition?.status).toBe('unmet');
  const fresh=seasonSample(); fresh.p.hidden.loyalty=15; fresh.s.world.cups=s.world.cups; fresh.s.cups=s.cups;
  progressCareerAmbition(fresh.s,fresh.p,DATE,ctx);
  expect(fresh.p.careerAmbition?.kind).toBe('continental-qualification');
});
