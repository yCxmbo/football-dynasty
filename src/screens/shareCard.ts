/* Draws a season card (1080×1350, the portrait size most apps share well) in the current theme's colours, and
   saves or shares it. */
import type { SeasonCard } from '../engine/seasoncard';
import { badgeUrl } from './badge';

export const CARD_W = 1080, CARD_H = 1350;

const token = (name: string, fallback: string) => (typeof document !== 'undefined' && getComputedStyle(document.documentElement).getPropertyValue(name).trim()) || fallback;
const ordinal = (n: number) => { const x = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (x[(v - 20) % 10] || x[v] || x[0]); };

function loadImage(src: string) {
  return new Promise<HTMLImageElement | undefined>((resolve) => { const i = new Image(); i.onload = () => resolve(i); i.onerror = () => resolve(undefined); i.src = src; });
}
/** Shrinks text until it fits the width. */
function fit(ctx: CanvasRenderingContext2D, text: string, max: number, weight: string, size: number, family: string) {
  let s = size;
  do { ctx.font = `${weight} ${s}px ${family}`; s -= 2; } while (ctx.measureText(text).width > max && s > 12);
}

export async function drawSeasonCard(card: SeasonCard): Promise<HTMLCanvasElement> {
  const c = document.createElement('canvas');
  c.width = CARD_W; c.height = CARD_H;
  const ctx = c.getContext('2d')!;
  const col = {
    bg: token('--surface', '#0b1c31'), raised: token('--surface-raised', '#122d45'), line: token('--line', '#23405c'),
    ink: token('--ink', '#eef1ea'), muted: token('--ink-muted', '#9fb0c0'), gold: token('--gold', '#d6b25e'), goldInk: token('--gold-ink', '#e2c27a'), teal: token('--teal', '#3cc2b0'),
  };
  const display = '"Barlow Condensed", "Arial Narrow", sans-serif', body = 'Barlow, Arial, sans-serif';
  try { await Promise.all([document.fonts.load(`700 64px ${display}`), document.fonts.load(`600 32px ${body}`), document.fonts.load(`400 28px ${body}`)]); } catch { /* fall back to system fonts */ }
  const M = 72;
  // background and a gold band
  ctx.fillStyle = col.bg; ctx.fillRect(0, 0, CARD_W, CARD_H);
  ctx.fillStyle = col.gold; ctx.fillRect(0, 0, CARD_W, 14);
  // badge and club
  const badge = card.club.id || card.club.short ? await loadImage(badgeUrl(card.club as Parameters<typeof badgeUrl>[0])!) : undefined;
  if (badge) ctx.drawImage(badge, M, 74, 150, 150);
  const tx = badge ? M + 180 : M;
  ctx.fillStyle = col.muted; ctx.font = `600 30px ${body}`; ctx.textBaseline = 'alphabetic';
  ctx.fillText(`${card.season.toUpperCase()} · ${card.league.toUpperCase()}`, tx, 112);
  ctx.fillStyle = col.ink; fit(ctx, card.club.name.toUpperCase(), CARD_W - tx - M, '700', 76, display);
  ctx.fillText(card.club.name.toUpperCase(), tx, 186);
  ctx.fillStyle = col.muted; ctx.font = `400 28px ${body}`;
  ctx.fillText(`Manager: ${card.manager}`, tx, 226);

  // the headline: position and points
  let y = 300;
  ctx.fillStyle = col.raised; roundRect(ctx, M, y, CARD_W - 2 * M, 220, 20); ctx.fill();
  ctx.fillStyle = col.goldInk; ctx.font = `700 150px ${display}`;
  ctx.fillText(ordinal(card.pos), M + 36, y + 170);
  const pw = ctx.measureText(ordinal(card.pos)).width;
  ctx.fillStyle = col.ink; ctx.font = `600 34px ${body}`;
  ctx.fillText(`out of ${card.of} clubs${card.finished ? '' : ', so far'}`, M + 60 + pw, y + 92);
  ctx.fillStyle = col.muted; ctx.font = `400 30px ${body}`;
  ctx.fillText(`${card.pts} points · ${card.record}`, M + 60 + pw, y + 140);
  ctx.fillText(`Goals ${card.goals}`, M + 60 + pw, y + 182);
  y += 260;

  // trophies
  if (card.trophies.length) {
    ctx.fillStyle = col.gold; ctx.font = `700 44px ${display}`;
    for (const t of card.trophies.slice(0, 3)) { fit(ctx, `★ ${t.toUpperCase()}`, CARD_W - 2 * M, '700', 44, display); ctx.fillText(`★ ${t.toUpperCase()}`, M, y + 10); y += 58; }
    y += 14;
  }

  // two columns: the table excerpt, and players and results
  const colW = (CARD_W - 2 * M - 40) / 2;
  const top = y;
  if (card.table?.length) {
    label(ctx, 'LEAGUE TABLE', M, y, col.muted, body); y += 24;
    for (const r of card.table) {
      if (r.us) { ctx.fillStyle = col.raised; roundRect(ctx, M - 12, y, colW + 24, 50, 10); ctx.fill(); }
      ctx.fillStyle = r.us ? col.goldInk : col.muted; ctx.font = `600 28px ${body}`;
      ctx.fillText(String(r.pos), M, y + 35);
      ctx.fillStyle = r.us ? col.goldInk : col.ink; fit(ctx, r.name, colW - 130, r.us ? '700' : '400', 28, body);
      ctx.fillText(r.name, M + 52, y + 35);
      ctx.font = `700 28px ${body}`; ctx.textAlign = 'right'; ctx.fillText(String(r.pts), M + colW, y + 35); ctx.textAlign = 'left';
      y += 54;
    }
  }
  let y2 = top;
  const x2 = card.table?.length ? M + colW + 40 : M, w2 = card.table?.length ? colW : CARD_W - 2 * M;
  const stat = (title: string, main: string, sub: string) => {
    label(ctx, title, x2, y2, col.muted, body); y2 += 24;
    ctx.fillStyle = col.ink; fit(ctx, main, w2, '700', 40, display); ctx.fillText(main, x2, y2 + 40);
    ctx.fillStyle = col.muted; ctx.font = `400 26px ${body}`; ctx.fillText(sub, x2, y2 + 76);
    y2 += 110;
  };
  if (card.scorer) stat('TOP SCORER', card.scorer.name.toUpperCase(), `${card.scorer.goals} ${card.scorer.goals === 1 ? 'goal' : 'goals'}`);
  if (card.best) stat('BEST PERFORMER', card.best.name.toUpperCase(), `${card.best.rating.toFixed(2)} average rating`);
  y = Math.max(y, y2) + 44;

  if (card.results.length && y < CARD_H - 260) {
    label(ctx, 'RESULTS THAT MATTERED', M, y, col.muted, body); y += 24;
    for (const r of card.results) {
      const res = r[0], rest = r.slice(2);
      ctx.fillStyle = res === 'W' ? col.teal : res === 'L' ? col.line : col.raised; roundRect(ctx, M, y + 6, 44, 44, 8); ctx.fill();
      ctx.fillStyle = res === 'W' ? col.bg : col.ink; ctx.font = `700 26px ${body}`; ctx.textAlign = 'center'; ctx.fillText(res, M + 22, y + 38); ctx.textAlign = 'left';
      ctx.fillStyle = col.ink; fit(ctx, rest, CARD_W - 2 * M - 64, '400', 28, body); ctx.fillText(rest, M + 64, y + 38);
      y += 60;
    }
  }

  // footer
  ctx.fillStyle = col.line; ctx.fillRect(M, CARD_H - 110, CARD_W - 2 * M, 2);
  const crest = await loadImage(`${import.meta.env.BASE_URL}crest-128.png`);
  if (crest) ctx.drawImage(crest, M, CARD_H - 92, 64, 64);
  ctx.fillStyle = col.goldInk; ctx.font = `700 40px ${display}`; ctx.fillText('FOOTBALL DYNASTY', M + (crest ? 84 : 0), CARD_H - 46);
  return c;
}

function label(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, color: string, family: string) {
  ctx.fillStyle = color; ctx.font = `700 22px ${family}`; ctx.fillText(text, x, y + 8);
}
function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

const toBlob = (c: HTMLCanvasElement) => new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('No image'))), 'image/png'));
export const cardFileName = (card: SeasonCard) => `${card.club.name.replace(/[^\w]+/g, '-').toLowerCase()}-${card.season.replace('/', '-')}.png`;

/** Saves the card as a PNG. */
export async function downloadCard(card: SeasonCard) {
  const blob = await toBlob(await drawSeasonCard(card));
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement('a'), { href: url, download: cardFileName(card) });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

/** Whether the browser can share an image file (phones, mostly). */
export function canShareFiles() {
  try { return typeof navigator !== 'undefined' && !!navigator.canShare && navigator.canShare({ files: [new File([new Blob()], 'x.png', { type: 'image/png' })] }); } catch { return false; }
}
export async function shareCard(card: SeasonCard) {
  const blob = await toBlob(await drawSeasonCard(card));
  const file = new File([blob], cardFileName(card), { type: 'image/png' });
  await navigator.share({ files: [file], title: `${card.club.name} ${card.season}` });
}
