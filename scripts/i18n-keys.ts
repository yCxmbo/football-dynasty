// Every interface string that tr() may be asked to translate, as JSON (for writing and checking translations).
// Run: npx vite-node scripts/i18n-keys.ts > keys.json
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { INSTRUCTION_OPTIONS, PHASES } from '../src/engine/instructions';
import { STYLES } from '../src/engine/style';
import { SCENARIOS } from '../src/engine/scenarios';
import { MUTABLE, STOP_LABELS } from '../src/engine/prefs';
import { ACHIEVEMENTS } from '../src/engine/achievements';
import { BODIES, CORNERS, FREE_KICKS } from '../src/engine/routines';

const keys = new Set<string>();
const add = (v: unknown) => { if (typeof v === 'string' && /[A-Za-z]{2}/.test(v) && v.trim()) keys.add(v.trim()); };
const DISPLAY = new Set(['label', 'title', 'text', 'desc', 'hint', 'sub', 'group']);
function walk(v: unknown, depth = 0) {
  if (depth > 6 || !v) return;
  if (Array.isArray(v)) { v.forEach((x) => walk(x, depth + 1)); return; }
  if (typeof v === 'object') for (const [k, x] of Object.entries(v as Record<string, unknown>)) { if (DISPLAY.has(k)) add(x); walk(x, depth + 1); }
}
for (const v of [INSTRUCTION_OPTIONS, PHASES, STYLES, SCENARIOS, MUTABLE, STOP_LABELS, ACHIEVEMENTS, BODIES, CORNERS, FREE_KICKS]) walk(v);

// literals in screens: tr("..."), tr('...'), and display-like literals in local lists
const dir = 'src/screens';
const files = [...readdirSync(dir).filter((f) => f.endsWith('.tsx') || f.endsWith('.ts')).map((f) => join(dir, f)), 'src/App.tsx', 'src/engine/guide.ts'];
// word functions whose results the screens translate (atmosphere, fans, board confidence, injury risk)
const WORDS: Record<string, RegExp> = { 'src/engine/career.ts': /confidenceWord[^\n]*/, 'src/engine/dynamics.ts': /atmosphereWord[^\n]*/, 'src/engine/fans.ts': /fanWord[^\n]*/, 'src/engine/medical.ts': /riskWord[^\n]*/ };
for (const [f, re] of Object.entries(WORDS)) { const line = readFileSync(f, 'utf8').match(re)?.[0] ?? ''; for (const m of line.matchAll(/'([A-Z][^']*)'/g)) add(m[1]); }
for (const f of files) {
  const s = readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\btr\(("(?:[^"\\]|\\.)*")/g)) add(JSON.parse(m[1]));
  for (const m of s.matchAll(/\btr\('((?:[^'\\]|\\.)*)'/g)) add(m[1].replace(/\\'/g, "'"));
  // local lists of labels: ['id', 'Label', 'Description'] tuples and { id: ..., label: '...' }
  for (const m of s.matchAll(/'([A-Z][a-z][^'\\]*(?:\\.[^'\\]*)*)'/g)) { const v = m[1].replace(/\\'/g, "'"); if (/\s/.test(v) || /^[A-Z][a-z]{2,}(-[a-z]+)*$/.test(v)) add(v); }
}
console.log(JSON.stringify([...keys].sort(), null, 1));
