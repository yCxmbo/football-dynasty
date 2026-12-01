"""Wikipedia articles of the game's named players, in English and the club's language (Portuguese, Spanish, Dutch).
Titles are guessed ("Name (footballer, born YYYY)", "Name (footballer)", "Name" ...) and fetched in bulk through
Special:Export (the search API is rate-limited for scripts); an article counts if it is a footballer's and gives a birth
year matching his age. Each article's prose (with section headings) is cached in .cache/wiki/<lang>.json.gz.
  python3 scripts/contracts/wikipedia.py [--refresh]"""
import gzip, html, json, os, re, sys, time
from common import cache, get, world

LOCAL = {'bra': 'pt', 'por': 'pt', 'arg': 'es', 'mex': 'es', 'esp': 'es', 'sam': 'es', 'bel': 'nl', 'ned': 'nl'}
SUFFIX = {'en': ['(footballer, born {b})', '(footballer)', '(soccer)', '(soccer, born {b})'], 'pt': ['(futebolista)', '(futebolista, nascido em {b})'],
          'es': ['(futbolista)', '(futbolista {b})'], 'nl': ['(voetballer)', '(voetballer, {b})']}
REDIRECT = re.compile(r'\s*#(?:REDIRECT|REDIRECIONAMENTO|REDIRECCIÓN|DOORVERWIJZING)\s*\[\[([^\]|#]+)', re.I)

def load_lang(lang):
    p = cache('wiki', f'{lang}.json.gz')
    return json.load(gzip.open(p, 'rt', encoding='utf8')) if os.path.exists(p) else {}

def save_lang(lang, d):
    os.makedirs(cache('wiki'), exist_ok=True)
    with gzip.open(cache('wiki', f'{lang}.json.gz'), 'wt', encoding='utf8') as f: json.dump(d, f, ensure_ascii=False)

def export(lang, titles):
    """{title: wikitext} for those that exist, 200 titles a request."""
    out = {}
    for i in range(0, len(titles), 200):
        x = get(f'https://{lang}.wikipedia.org/w/index.php?title=Special:Export', {'pages': '\n'.join(titles[i:i + 200]), 'curonly': 1, 'action': 'submit'}, pause=3)
        for page in re.findall(r'<page>.*?</page>', x or '', re.S):
            t = re.search(r'<title>(.*?)</title>', page); txt = re.search(r'<text[^>]*>(.*?)</text>', page, re.S)
            if t and txt: out[html.unescape(t.group(1))] = html.unescape(txt.group(1))
    redir = {t: REDIRECT.match(x).group(1).strip() for t, x in out.items() if REDIRECT.match(x)}
    if redir:
        targets = export(lang, sorted(set(redir.values()) - set(out)))
        for t, to in redir.items(): out[t] = targets.get(to) or out.get(to, '')
    return out

def prose(t):
    """Plain text with == headings == kept: no references, templates, link markup or bold."""
    t = re.sub(r'<ref[^>/]*/>|<ref[^>]*>.*?</ref>|<!--.*?-->', '', t, flags=re.S)
    for _ in range(4): t = re.sub(r'\{\{[^{}]*\}\}', '', t)
    t = re.sub(r'\[\[(?:[^\]|]*\|)?([^\]]*)\]\]', r'\1', t)
    return re.sub(r"'{2,}", '', t)

if __name__ == '__main__':
    refresh = '--refresh' in sys.argv
    W = world()
    for lang in ['en', 'pt', 'es', 'nl']:
        done = {} if refresh else load_lang(lang)
        todo = [p for p in W['players'] if (lang == 'en' or LOCAL.get(p['club'].split('-')[0]) == lang or LOCAL.get((p.get('loanFrom') or '').split('-')[0]) == lang)
                and f'{p["name"]}|{p["nationality"]}' not in done]
        print(lang, len(todo), 'players to fetch', flush=True)
        for i in range(0, len(todo), 40):
            batch = todo[i:i + 40]
            cands = {}
            for p in batch:
                born = [2026 - p['age'], 2025 - p['age']]
                ts = [f'{p["name"]} {s.format(b=b)}' for s in SUFFIX[lang] for b in (born if '{b}' in s else [0])]
                cands[f'{p["name"]}|{p["nationality"]}'] = (born, list(dict.fromkeys(ts)) + [p['name']])
            pages = export(lang, sorted({t for _, ts in cands.values() for t in ts}))
            for k, (born, ts) in cands.items():
                done[k] = None
                for title in ts:
                    t = pages.get(title)
                    if not t or not re.search(r'futebol|fútbol|futbol|voetbal|football|soccer', t[:4000], re.I): continue
                    if not any(str(b) in t[:5000] for b in born): continue
                    done[k] = {'title': title, 'text': prose(t)}
                    break
            save_lang(lang, done)
            print(f'  {lang} {i + len(batch)}/{len(todo)}', flush=True)
            time.sleep(2)
    print('done')
