"""Writes src/data/real/contracts2026.ts from the matched sources, keeping everything above the CONTRACTS list as it is.
Wage and bonus: SalaryLeaks, else Capology tables you supplied (capology.py). Contract end: SalaryLeaks, else Capology,
else Wikipedia. Release clause: Wikipedia. Players whose name another player shares are left out.
  python3 scripts/contracts/generate.py"""
from collections import Counter, defaultdict
from common import OUT_TS, cache, load, world

W = world()
sl = load(cache('salaryleaks.json'), {})
cap = load(cache('capology.json'), {})
wk = load(cache('wikipedia.json'), {'contracts': {}, 'clauses': {}})
names = Counter(p['name'] for p in W['players'])
q = lambda s: "'" + s.replace('\\', '\\\\').replace("'", "\\'") + "'"
n = lambda v: 'null' if v is None else str(int(v))

rows, count = defaultdict(list), Counter()
for p in W['players']:
    if names[p['name']] > 1: continue
    k = f'{p["name"]}|{p["nationality"]}'
    a, b = sl.get(p['name'], {}), cap.get(p['name'], {})
    wage = a.get('wage') or b.get('wage')
    bonus = a.get('bonus') or b.get('bonus') or None
    end = a.get('end') or b.get('end') or (wk['contracts'].get(k) or [None])[0]
    clause = (wk['clauses'].get(k) or [None])[0]
    if wage is None and end is None and clause is None: continue
    for what, v, src in [('wage', wage, 'salaryleaks' if a.get('wage') else 'capology'), ('end', end, 'salaryleaks' if a.get('end') else 'capology' if b.get('end') else 'wikipedia'),
                         ('bonus', bonus, ''), ('clause', clause, '')]:
        if v: count[what] += 1; count[f'{what} from {src}'] += 1 if src else 0
    cells = [n(wage), n(end), n(bonus), n(clause)]
    while cells and cells[-1] == 'null' and len(cells) > 2: cells.pop()
    rows[p['club']].append(f'[{q(p["name"])}, {", ".join(cells)}]')

lines = []
for club in sorted(rows):
    lines.append(f'  // {club}')
    line = ''
    for r in rows[club]:
        if line and len(line) + len(r) > 150: lines.append('  ' + line.rstrip()); line = ''
        line += r + ', '
    if line: lines.append('  ' + line.rstrip())
head = open(OUT_TS, encoding='utf8').read().split('export const CONTRACTS')[0]
open(OUT_TS, 'w', encoding='utf8').write(head + 'export const CONTRACTS: Contract[] = [\n' + '\n'.join(lines) + '\n];\n')
print(', '.join(f'{k}: {v}' for k, v in sorted(count.items()) if v), f'(of {len(W["players"])} named players)')
