"""SalaryLeaks club salary tables: fetch (cached, one page a second), parse, and match to the game's clubs and players.
Writes .cache/salaryleaks.json: game player name -> {wage, end, bonus, verified, club} (euros a week; bonus euros a year).
  python3 scripts/contracts/salaryleaks.py [--refresh]"""
import html, os, re, sys
from collections import Counter, defaultdict
from common import RATES, cache, corrections, get, key, save, to_eur, world, words

LEAGUES = ['english-premier-league', 'la-liga', 'bundesliga', 'italian-serie-a', 'french-ligue-1', 'liga-portugal', 'saudi-pro-league',
           'scottish-premiership-spfl', 'turkish-super-lig', 'dutch-eredivisie', 'english-championship', 'mls', 'la-liga-2', 'serie-b',
           'bundesliga2', 'ligue-2', 'efl-league-one']
BASE = 'https://www.salaryleaks.com/football'
refresh = '--refresh' in sys.argv

def page(path, url):
    if refresh or not os.path.exists(path) or not os.path.getsize(path):
        t = get(url)
        if t is None: return ''
        os.makedirs(os.path.dirname(path), exist_ok=True)
        open(path, 'w', encoding='utf8').write(t)
    return open(path, encoding='utf8').read()

# fetch
teams = set()
for l in LEAGUES:
    teams |= set(re.findall(r'https://www.salaryleaks.com/football/teams/([a-z0-9-]+)', page(cache('salaryleaks', 'leagues', f'{l}.html'), f'{BASE}/{l}')))
print(len(teams), 'club pages')

# parse: the first table on a club page is the current season
clubs = {}
for slug in sorted(teams):
    t = page(cache('salaryleaks', 'teams', f'{slug}.html'), f'{BASE}/teams/{slug}')
    m = re.search(r'<tbody.*?</tbody>', t, re.S)
    rows = []
    for row in re.findall(r'<tr.*?</tr>', m.group(0) if m else '', re.S):
        a = re.search(r'href="https://www.salaryleaks.com/football/([a-z0-9-]+)"[^>]*>\s*(.*?)\s*</a>', row, re.S)
        money = re.findall(r'data-base="([0-9.]+)"\s*data-native-currency="([A-Z]{3})', row)
        if not a or not money or money[0][1] not in RATES: continue
        cells = [re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', ' ', c))).strip() for c in re.findall(r'<td.*?</td>', row, re.S)]
        end = next((int(c) for c in reversed(cells) if re.fullmatch(r'20\d\d', c)), None)
        weekly, cur = float(money[0][0]), money[0][1]
        yearly = float(money[1][0]) if len(money) > 1 else None
        bonus = float(money[2][0]) if len(money) > 2 else 0
        # a weekly figure out of line with the yearly one is a slip (a yearly sum, a digit too many): use yearly / 52
        if weekly and yearly and abs(yearly / weekly - 52) > 13: weekly = yearly / 52
        rows.append({'name': html.unescape(a.group(2)).strip(), 'weekly': to_eur(weekly, cur) if weekly else None,  # 0 is unknown
                     'bonus': to_eur(bonus, cur) if bonus else 0, 'end': end, 'verified': 'fa-circle-check' in row})
    clubs[slug] = rows

# match clubs: the game club whose id looks like the club's name and shares its players (or shares many)
W = world()
fix = corrections()
by_key = defaultdict(list)
for p in W['players']: by_key[key(p['name'])].append(p)
STOP = {'fc', 'cf', 'sc', 'ac', 'as', 'cd', 'sd', 'rc', 'ud', 'afc', 'city', 'united', 'club', 'de', 'al', 'sl', 'fk', 'sk', 'og', 'sco', 'hsc',
        'losc', 'calcio', 'athletic', 'town', 'rovers', 'wanderers', 'county', 'real'}
def looks(slug, gid):
    g = re.sub(r'[^a-z]', '', gid.split('-', 1)[1])
    return any(len(w) >= 4 and (w[:5] in g or g[:5] in w) for w in slug.split('-') if w not in STOP)
club_of, report = {}, []
for slug, rows in clubs.items():
    votes = Counter()
    for r in rows:
        for p in by_key.get(key(r['name']), []): votes[p['club']] += 1; votes[p.get('loanFrom') or p['club']] += 1
    named = [(n, g) for g, n in votes.most_common() if looks(slug, g)]
    if slug in fix['salaryleaksClubs']: club_of[slug] = fix['salaryleaksClubs'][slug]
    elif named: club_of[slug] = named[0][1]
    elif votes and votes.most_common(1)[0][1] >= 10: club_of[slug] = votes.most_common(1)[0][0]; report.append(f'by players only: {slug} -> {club_of[slug]}')
    elif votes: report.append(f'no club: {slug} {votes.most_common(2)}')

# match players within the club (or his parent club); a name met elsewhere is someone else or a disputed move: skip
def same(a, b):
    A, B = words(a), words(b)
    if A == B: return 3
    if A and B and A[-1] == B[-1] and A[0][0] == B[0][0] and len(A[-1]) > 3: return 2  # same surname and initial
    if (len(A) >= 2 and set(A) <= set(B)) or (len(B) >= 2 and set(B) <= set(A)): return 1  # Lee Kang-in / Kang-in Lee
    return 0
names = Counter(p['name'] for p in W['players'])
out = {}
for slug, gid in club_of.items():
    pool = [p for p in W['players'] if p['club'] == gid or p.get('loanFrom') == gid]
    for r in clubs[slug]:
        best = max(pool, key=lambda p: same(p['name'], r['name']), default=None)
        if not best or not same(best['name'], r['name']):
            if len(by_key.get(key(r['name']), [])) == 1: report.append(f'skipped, at another club in the game: {r["name"]} ({slug} / {by_key[key(r["name"])][0]["club"]})')
            continue
        if names[best['name']] > 1: report.append(f'skipped, name shared: {best["name"]}'); continue
        if same(best['name'], r['name']) == 1: report.append(f'loose match: {r["name"]} = {best["name"]}')
        # a loanee listed at his loan club: the end shown there may be the loan's, so take only the money
        end = None if best.get('loanFrom') and best['loanFrom'] != gid else r['end']
        out[best['name']] = {'wage': round(r['weekly'] / 100) * 100 if r['weekly'] else None, 'end': end if end and end >= 2027 else None,
                             'bonus': round(r['bonus'] / 10000) * 10000, 'verified': r['verified'], 'club': slug}
save(cache('salaryleaks.json'), out)
open(cache('salaryleaks_report.txt'), 'w', encoding='utf8').write('\n'.join(report))
print(f'{len(club_of)} clubs matched, {len(out)} players; report in .cache/salaryleaks_report.txt')
