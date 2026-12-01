"""Shared paths and helpers for the contracts pipeline (see README.md)."""
import json, os, re, time, unicodedata, urllib.error, urllib.parse, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(os.path.dirname(HERE))
CACHE = os.environ.get('CONTRACTS_CACHE', os.path.join(HERE, '.cache'))
OUT_TS = os.path.join(ROOT, 'src', 'data', 'real', 'contracts2026.ts')
UA = 'football-dynasty-data/1.0 (game database research; low rate)'
# SalaryLeaks' own rates (per pound) on most of its pages in November 2026; one set for every club, so figures are consistent
RATES = {'GBP': 1.0, 'EUR': 1.1975, 'USD': 1.3122}

os.makedirs(CACHE, exist_ok=True)

def cache(*parts): return os.path.join(CACHE, *parts)

def load(path, default=None):
    return json.load(open(path, encoding='utf8')) if os.path.exists(path) else default

def save(path, data):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    json.dump(data, open(path, 'w', encoding='utf8'), ensure_ascii=False, indent=0)

def corrections():
    c = load(os.path.join(HERE, 'corrections.json'))
    return {k: {kk: vv for kk, vv in v.items() if not kk.startswith('_')} if isinstance(v, dict) else v for k, v in c.items() if not k.startswith('_')}

def get(url, data=None, tries=5, pause=1.0):
    """GET (or POST form data) with a polite pause, backing off on errors. None on 404 or after all tries."""
    body = urllib.parse.urlencode(data).encode() if data else None
    for i in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, data=body, headers={'User-Agent': UA}), timeout=120) as r:
                out = r.read().decode('utf8')
            time.sleep(pause)
            return out
        except urllib.error.HTTPError as e:
            if e.code == 404: return None
            print('  retry', url[:80], e.code, flush=True)
        except Exception as e:
            print('  retry', url[:80], e, flush=True)
        time.sleep(20 * (i + 1))
    return None

def to_eur(amount, currency): return amount / RATES[currency] * RATES['EUR']

def words(name):
    """A name's words, lower case, without accents or punctuation."""
    n = name.replace('ø', 'o').replace('Ø', 'O').replace('ß', 'ss').replace('ı', 'i').replace('ł', 'l').replace('đ', 'd').replace('Đ', 'D')
    n = ''.join(ch for ch in unicodedata.normalize('NFKD', n) if not unicodedata.combining(ch)).lower()
    return re.sub(r'[^a-z ]', '', n.replace('-', ' ')).split()

def key(name): return ' '.join(words(name))

def same(a, b):
    """How surely two names are one player: 3 the same, 2 same surname and initial, 1 one name's words within the other's, 0 not."""
    A, B = words(a), words(b)
    if A == B: return 3
    if A and B and A[-1] == B[-1] and A[0][0] == B[0][0] and len(A[-1]) > 3: return 2
    if (len(A) >= 2 and set(A) <= set(B)) or (len(B) >= 2 and set(B) <= set(A)): return 1  # Lee Kang-in / Kang-in Lee
    return 0

def flat(s): return ''.join(words(s))

def world():
    """The game's real world as dumped by dump_world.ts."""
    w = load(cache('world.json'))
    if not w: raise SystemExit('Run first: npx vite-node scripts/contracts/dump_world.ts')
    return w
