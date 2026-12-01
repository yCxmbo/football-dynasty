"""Capology salary tables you saved yourself (Capology blocks scripts). For each club, open its salaries page on
capology.com in your browser with the currency set to euros, pounds or dollars, select the table, copy it and save
it as scripts/contracts/capology/<game club id>.txt (e.g. bra-flamengo.txt; the ids are in .cache/world.json).
A CSV export works too (.csv). Each line is read as: the player's name, then money amounts (the first is the weekly
gross wage, the second the yearly one) and the contract's expiry year. A line whose weekly and yearly figures
disagree, or with money in another currency, is skipped and reported. Writes .cache/capology.json.
  python3 scripts/contracts/capology.py"""
import csv, glob, io, os, re
from collections import Counter
from common import HERE, cache, same, save, to_eur, world

SYMBOL = {'€': 'EUR', '£': 'GBP', '$': 'USD', 'EUR': 'EUR', 'GBP': 'GBP', 'USD': 'USD'}
MONEY = re.compile(r'(R\$|US\$|€|£|\$|EUR|GBP|USD)\s?(\d{1,3}(?:[,.\s]\d{3})+|\d+(?:\.\d+)?)\s*([kKmM])?')

def rows_of(path):
    """Cells of each row: CSV, tab-separated, or (a pasted table) runs of two or more spaces."""
    text = open(path, encoding='utf-8-sig').read()
    if path.endswith('.csv'): return [r for r in csv.reader(io.StringIO(text)) if r]
    return [re.split(r'\t|\s{2,}', l.strip()) for l in text.splitlines() if l.strip()]

def amount(m):
    n = float(re.sub(r'[,.\s]', '', m.group(2)) if re.search(r'[,.\s]\d{3}$', m.group(2)) else m.group(2))
    return n * {'k': 1e3, 'm': 1e6}.get((m.group(3) or '').lower(), 1)

def parse(path):
    out, problems = [], []
    for cells in rows_of(path):
        name = next((c.strip() for c in cells if re.search(r'[A-Za-zÀ-ÿ]{2}', c) and not MONEY.search(c)), None)
        line = ' | '.join(cells)
        money = [m for c in cells for m in MONEY.finditer(c)]
        if not name or not money: continue
        if any(m.group(1) not in SYMBOL for m in money): problems.append(f'other currency: {line}'); continue
        cur = SYMBOL[money[0].group(1)]
        weekly = amount(money[0]); yearly = amount(money[1]) if len(money) > 1 else None
        if yearly and abs(yearly / max(weekly, 1) - 52) > 3: problems.append(f'weekly and yearly disagree: {line}'); continue
        rest = ' '.join(MONEY.sub(' ', c) for c in cells)
        years = [int(y) for y in re.findall(r'\b(20[2-4]\d)\b', rest)]
        out.append({'name': name, 'wage': round(to_eur(weekly, cur) / 100) * 100 if weekly else None, 'end': max(years) if years else None})
    return out, problems

if __name__ == '__main__':
    W = world()
    clubs = {c['id'] for c in W['clubs']}
    names = Counter(p['name'] for p in W['players'])
    result, report = {}, []
    for path in sorted(glob.glob(os.path.join(HERE, 'capology', '*.txt')) + glob.glob(os.path.join(HERE, 'capology', '*.csv'))):
        gid = os.path.splitext(os.path.basename(path))[0]
        if gid not in clubs: report.append(f'{path}: no game club "{gid}"'); continue
        rows, problems = parse(path)
        report += [f'{gid}: {p}' for p in problems]
        pool = [p for p in W['players'] if p['club'] == gid or p.get('loanFrom') == gid]
        n = 0
        for r in rows:
            best = max(pool, key=lambda p: same(p['name'], r['name']), default=None)
            if not best or not same(best['name'], r['name']) or names[best['name']] > 1: continue
            if same(best['name'], r['name']) == 1: report.append(f'{gid}: loose match {r["name"]} = {best["name"]}')
            loanee_at_loan_club = best.get('loanFrom') and best['loanFrom'] != gid
            result[best['name']] = {'wage': r['wage'], 'end': None if loanee_at_loan_club or not r['end'] or r['end'] < 2027 else r['end'], 'bonus': 0}
            n += 1
        report.append(f'{gid}: {len(rows)} rows read, {n} named players matched')
    save(cache('capology.json'), result)
    open(cache('capology_report.txt'), 'w', encoding='utf8').write('\n'.join(report))
    print(f'{len(result)} players from Capology tables; report in .cache/capology_report.txt')
