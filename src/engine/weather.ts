/* Matchday weather and the pitch. Each fixture's conditions are fixed by the fixture and its date (so a forecast
   never changes), drawn from the home country's climate for that month. The effects are small: rain and snow
   make neat passing harder and slow the game, heat tires players, wind spoils set pieces and long balls, and a
   poor pitch hurts possession football. */
import type { Instructions } from './instructions';

export type Weather = 'clear' | 'cloudy' | 'rain' | 'heavy rain' | 'snow' | 'heat' | 'wind';
export interface Conditions { weather: Weather; temp: number; pitch: 'excellent' | 'good' | 'heavy' | 'poor' }
export interface WeatherEffect { xg: number; fatigue: number; fouls: number; setPiece: number; short: number; direct: number }

function hash(t: string) { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

type Climate = 'north' | 'temperate' | 'warm' | 'hot' | 'south' | 'tropical';
const CLIMATE: Record<string, Climate> = { eng: 'temperate', sco: 'north', ned: 'temperate', bel: 'temperate', ger: 'north', fra: 'temperate', esp: 'warm', ita: 'warm', por: 'warm', tur: 'warm', ksa: 'hot', bra: 'tropical', arg: 'south', usa: 'temperate', mex: 'hot' };

/** Chances of each weather (0–1) by climate and month (1–12). */
function odds(cl: Climate, month: number): Array<[Weather, number]> {
  const winter = cl === 'south' ? [6, 7, 8].includes(month) : [12, 1, 2].includes(month);
  const summer = cl === 'south' ? [12, 1, 2].includes(month) : [6, 7, 8].includes(month);
  if (cl === 'hot') return [['heat', summer ? 0.6 : 0.25], ['wind', 0.08], ['clear', 1]];
  if (cl === 'tropical') return [['heavy rain', 0.1], ['rain', 0.15], ['heat', summer ? 0.3 : 0.15], ['clear', 1]];
  if (cl === 'warm') return [['heat', summer ? 0.35 : 0.04], ['rain', winter ? 0.2 : 0.08], ['heavy rain', winter ? 0.05 : 0.01], ['wind', 0.06], ['clear', 1]];
  const snow = winter ? (cl === 'north' ? 0.08 : 0.03) : 0;
  return [['snow', snow], ['heavy rain', winter ? 0.08 : 0.04], ['rain', winter ? 0.25 : 0.18], ['wind', winter ? 0.1 : 0.06], ['heat', summer ? 0.08 : 0], ['cloudy', 0.3], ['clear', 1]];
}

/** The conditions for a match: from the home club's country, the date, and the home ground's quality (0–5). */
export function conditionsFor(country: string, date: string, fixtureId: string, groundLevel: number): Conditions {
  const month = Number(date.slice(5, 7)) || 1;
  const cl = CLIMATE[country] ?? 'temperate';
  const r = (hash(fixtureId + date) % 10_000) / 10_000;
  let acc = 0, weather: Weather = 'clear';
  for (const [w, p] of odds(cl, month)) { acc += p; if (r < acc) { weather = w; break; } }
  const base = cl === 'hot' ? 30 : cl === 'tropical' ? 27 : cl === 'warm' ? 19 : cl === 'south' ? 16 : 12;
  const seasonal = (cl === 'south' || cl === 'tropical' ? -1 : 1) * Math.cos(((month - 7) / 6) * Math.PI) * (cl === 'hot' || cl === 'tropical' ? 5 : 9);
  const temp = Math.round(base + seasonal + (weather === 'heat' ? 8 : weather === 'snow' ? -6 : 0) + ((hash(fixtureId) % 7) - 3));
  const wet = weather === 'heavy rain' || weather === 'snow';
  const pitch = groundLevel <= 1 ? (wet ? 'poor' : 'heavy') : wet ? 'heavy' : groundLevel >= 4 ? 'excellent' : 'good';
  return { weather, temp, pitch };
}

export function effectOf(c: Conditions | undefined): WeatherEffect {
  const e: WeatherEffect = { xg: 1, fatigue: 1, fouls: 1, setPiece: 1, short: 1, direct: 1 };
  if (!c) return e;
  if (c.weather === 'rain') { e.fouls = 1.08; e.short = 0.985; }
  if (c.weather === 'heavy rain') { e.xg = 0.95; e.fouls = 1.12; e.short = 0.97; }
  if (c.weather === 'snow') { e.xg = 0.94; e.fatigue = 1.1; e.short = 0.975; }
  if (c.weather === 'heat') e.fatigue = c.temp >= 32 ? 1.3 : 1.18;
  if (c.weather === 'wind') { e.setPiece = 0.85; e.direct = 0.975; }
  if (c.pitch === 'poor') e.short *= 0.98;
  else if (c.pitch === 'heavy') e.short *= 0.99;
  return e;
}
/** A side's attack in these conditions, given how it plays. */
export const styleFactor = (e: WeatherEffect, i?: Partial<Instructions>) => (i?.passing === 'short' ? e.short : i?.passing === 'direct' ? e.direct : (e.short + e.direct) / 2);

export const WEATHER_WORD: Record<Weather, string> = { clear: 'Clear', cloudy: 'Cloudy', rain: 'Rain', 'heavy rain': 'Heavy rain', snow: 'Snow', heat: 'Hot', wind: 'Windy' };
export function describe(c: Conditions) {
  const tip = c.weather === 'heat' ? 'players will tire faster: consider fresh legs' : c.weather === 'heavy rain' || c.weather === 'snow' ? 'short passing will struggle, and goals will be harder to come by' : c.weather === 'rain' ? 'a slick surface: neat passing a little harder, more fouls' : c.weather === 'wind' ? 'set pieces and long balls will be harder to judge' : c.pitch === 'poor' ? 'a bumpy pitch spoils passing football' : '';
  return `${WEATHER_WORD[c.weather]}, ${c.temp}°C · ${c.pitch} pitch${tip ? ` · ${tip}` : ''}`; // translated as a template (see i18n)
}
