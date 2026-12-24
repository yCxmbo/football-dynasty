import {describe,it,expect} from 'vitest';
import {newGame,migrate} from './game';
import {addAssignment,endAssignment,scoutingNetworkDay} from './network';
import {configureCoverage,coverageOf,coveredCountries,countryFamiliarity,quoteCoverage} from './scouting-coverage';
import {dateOf} from './windows';

const game=()=>newGame({seed:47,userClubId:'ash',managerName:'T',currency:'EUR'});
describe('scouting coverage',()=>{
  it('retains unrestricted legacy assignments and charges a configured assignment once',()=>{
    const s=game();s.clubs.ash.balance=1e8;
    const home=s.clubs.ash.country,balance=s.clubs.ash.balance,staff=s.ledger.expenses.staff;
    expect(coverageOf(s)).toBeUndefined();expect(addAssignment(s,{kind:'brief'},4)).toBeNull();expect(s.clubs.ash.balance).toBe(balance);
    endAssignment(s,s.network!.assignments[0].id);
    expect(configureCoverage(s,'domestic',10000)).toBeNull();
    expect(coveredCountries(s,'domestic')).toEqual([home]);
    const quote=quoteCoverage(s,{kind:'country',target:home},4);
    expect(quote).toMatchObject({cost:6000,countries:[home]});
    expect(addAssignment(s,{kind:'country',target:home},4)).toBeNull();
    expect(s.clubs.ash.balance).toBe(balance-6000);expect(s.ledger.expenses.staff).toBe(staff+6000);
    expect(coverageOf(s)?.spent).toBe(6000);
    expect(addAssignment(s,{kind:'country',target:home},4)).not.toBeNull();
    expect(s.clubs.ash.balance).toBe(balance-6000);
    expect(configureCoverage(s,'worldwide',5000)).not.toBeNull();
    endAssignment(s,s.network!.assignments[0].id);expect(coverageOf(s)?.spent).toBe(6000);
    expect(configureCoverage(s,'worldwide',20000)).toBeNull();expect(coverageOf(s)?.spent).toBe(6000);
    migrate(s);expect(coverageOf(s)?.spent).toBe(6000);
  });
  it('validates geography, restricts a broad brief to its original coverage and learns once per report',()=>{
    const s=game(),home=s.clubs.ash.country;
    if(!s.world.countries.some(c=>c.id!==home))s.world.countries.push({id:'BRA',name:'Brazil'});
    const other=s.world.countries.find(c=>c.id!==home)!.id;
    s.clubs.ash.balance=1e8;configureCoverage(s,'domestic',1000000);
    expect(addAssignment(s,{kind:'country',target:other},4)).toMatch(/outside/);
    expect(addAssignment(s,{kind:'brief'},4)).toBeNull();
    expect(s.network!.assignments[0].coverage?.countries).toEqual([home]);
    configureCoverage(s,'worldwide',1000000);
    expect(s.network!.assignments[0].coverage?.countries).toEqual([home]);
    expect(addAssignment(s,{kind:'country',target:home},4)).toBeNull();
    const start=Date.parse(dateOf(s));s.today=new Date(start+7*86400000).toISOString().slice(0,10);
    const initial=countryFamiliarity(s,home);scoutingNetworkDay(s);
    expect(countryFamiliarity(s,home)).toBeGreaterThan(initial);
    const learned=countryFamiliarity(s,home);scoutingNetworkDay(s);expect(countryFamiliarity(s,home)).toBe(learned);
    expect(s.network!.recs.every(r=>s.clubs[s.players[r.playerId].clubId]?.country===home||!s.clubs[s.players[r.playerId].clubId])).toBe(true);
    expect(countryFamiliarity(s,other)).toBe(0);
  });
  it('does not commit fees on insufficient cash and resets the seasonal budget without losing familiarity',()=>{
    const s=game(),home=s.clubs.ash.country;configureCoverage(s,'domestic',100000);
    s.clubs.ash.balance=0;expect(addAssignment(s,{kind:'country',target:home},4)).toMatch(/cannot afford/);
    expect(coverageOf(s)?.spent).toBe(0);s.clubs.ash.balance=1e8;
    expect(addAssignment(s,{kind:'country',target:home},4)).toBeNull();
    const start=Date.parse(dateOf(s));s.today=new Date(start+7*86400000).toISOString().slice(0,10);scoutingNetworkDay(s);
    const familiarity=countryFamiliarity(s,home);s.year++;
    expect(coverageOf(s)?.spent).toBe(0);expect(countryFamiliarity(s,home)).toBe(familiarity);
    expect(s.scoutingCoverage?.ash.spent).toBe(6000); // viewing a new budget does not mutate the save
  });
});
