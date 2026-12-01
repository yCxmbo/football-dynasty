"""From the cached Wikipedia prose, each player's current contract end and release clause.
A sentence counts only where it belongs to his current club (or, on loan, the club that owns him): the deepest section
heading that names a club must be that club's; under generic headings only (years, seasons, "Club career") the sentence
itself must name it or say "with the club". Contract: the furthest end year from 2027 among those sentences, written
as the June it ends (a deal to December 2028 counts through June 2029). Clause: the latest euro amount stated.
Corrections in corrections.json are applied last. Writes .cache/wikipedia.json and .cache/wikipedia_report.txt.
  python3 scripts/contracts/wiki_extract.py"""
import re
from common import cache, corrections, flat, save, world
from wikipedia import load_lang

FIX = corrections()
W = world()
LATE = r'december|dezembro|diciembre|fim|final|end|einde|eind|november'
CONTRACT_WORD = {'en': r'contract|deal|extension|renew\w*', 'pt': r'contrato|renov\w*|vínculo', 'es': r'contrato|renov\w*|vínculo', 'nl': r'contract|verleng\w*'}
CLAUSE_WORD = r'release clause|buy-?out clause|rescission clause|termination clause|multa rescis[óo]ria|cl[áa]usula de rescis[ãa]o|cl[áa]usula de rescisi[óo]n|cl[áa]usula de salida|afkoopsom|vertrekclausule|transferclausule|ontsnappingsclausule'
END = re.compile(r'\b(?:until|till|through|to|expir\w*(?:\s+in)?|running\s+(?:until|to)|até|ate|hasta|tot)\b\s+'
                 r'(?:(?:o|el|la|de|the|of|van|em|en|a|del|do)\s+)*'
                 r'(?:(\w+)\s+(?:(?:of|de|do|del|van|da)\s+)*)?(?:\d{1,2}\s+(?:de\s+)?(\w+)\s+(?:de\s+)?)?'
                 r'(?:(?:the|o|a|la|el)\s+)?(20[2-3]\d)(?:\s*[–/-]\s*(\d{2,4}))?', re.I)
# euro amounts: €100 million, €1 billion, 100 milhões de euros, 80 millones de euros, € 50 miljoen, €60m
EURO = re.compile(r'(?:€|EUR|euros?\s)\s?(\d+(?:[.,]\d+)?)\s*(million|billion|bn|m\b|mil\s?milh\w+|milh\w+|mill\w+|miljoen|miljard)'
                  r'|(\d+(?:[.,]\d+)?)\s*(million|billion|mil\s?milh\w+|milh\w+|mill\w+|miljoen|miljard)\s+(?:de\s+)?(?:euros?|€)', re.I)
GENERIC = re.compile(r'^\W*(?:\d{4}\W*(?:\d{2,4})?\W*(?:season|temporada|seizoen)?|(?:early |youth |senior |club |professional )?career|club|clubcarrière|carreira|carrera|trayectoria|início|inicio|inicios.*|formación.*|categorias de base|jeugd.*|early life.*|.*(?:season|temporada|seizoen)s?|.*\bκαι\b.*)\W*$', re.I)
TRIGGERED = re.compile(r'trigger|activat|exercis|paid|paying|surpass|pagar|pagaram|pagaron|pagó|activó|ejecut|accionad|gentlem|offer|oferta|proposta|bod\b|betaald', re.I)
def RECENT(s):
    years = [int(y) for y in re.findall(r'\b(20[2-3]\d)\b', s)]
    return any(y >= 2023 for y in years) and (end_of(s) or 9999) >= 2027
WITH_CLUB = re.compile(r'\b(?:the club|his link|o clube|do clube|el club|la institución|de club|bij de club)\b', re.I)

def sentences(text, word):
    """[(sentence, the two deepest headings above it)] for sentences matching word."""
    heads = [(m.start(), m.group(1).strip()) for m in re.finditer(r'^=+\s*(.*?)\s*=+\s*$', text, re.M)]
    for m in re.finditer(rf'[^.\n]*\b(?:{word})\b[^.\n]*\.?', text, re.I):
        yield m.group(0).strip(), [h for at, h in heads if at < m.start()][-2:]

def at_club(s, heads, tokens):
    named = [h for h in heads if not GENERIC.search(h)]
    where = flat(named[-1]) if named else flat(s)
    return any(t and t in where for t in tokens) or (not named and bool(WITH_CLUB.search(s)))

def end_of(s):
    best = None
    for m in END.finditer(s):
        y = int(m.group(3))
        if m.group(4): y = int(m.group(4)) if len(m.group(4)) == 4 else 2000 + int(m.group(4))  # until the 2027–28 season
        elif re.search(LATE, ' '.join(w for w in (m.group(1), m.group(2)) if w), re.I): y += 1  # December: through that season
        best = max(best or 0, y)
    return best

def euros(s):
    out = []
    for m in EURO.finditer(s):
        n, unit = (m.group(1), m.group(2)) if m.group(1) else (m.group(3), m.group(4))
        v = float(n.replace(',', '.')) if n.count(',') == 1 and len(n.split(',')[1]) != 3 else float(n.replace(',', ''))
        u = unit.lower()
        v *= 1e9 if u in ('billion', 'bn', 'miljard') or u.startswith('mil milh') or u.startswith('milmilh') else 1e6
        out.append(v)
    return out

langs = {l: load_lang(l) for l in ['en', 'pt', 'es', 'nl']}
contracts, clauses, report = {}, {}, []
for p in W['players']:
    k = f'{p["name"]}|{p["nationality"]}'
    clubs = [p['club']] + ([p['loanFrom']] if p.get('loanFrom') else [])
    tokens = [flat(c.split('-', 1)[1])[:6] for c in clubs] + [flat(a) for c in clubs for a in FIX['clubAliases'].get(c, [])]
    ends, cls = [], []
    for lang, d in langs.items():
        a = d.get(k)
        if not a: continue
        for s, heads in sentences(a['text'], CONTRACT_WORD[lang]):
            e = end_of(s)
            if e and 2027 <= e <= 2032 and at_club(s, heads, tokens): ends.append((e, s, lang))
        for i, (s, heads) in enumerate(sentences(a['text'], CLAUSE_WORD)):
            v = [x for x in euros(s) if 1e6 <= x <= 2e9]
            # a clause someone paid is history, not his current contract; and the contract must be recent
            if TRIGGERED.search(s) or not RECENT(s): continue
            if v and at_club(s, heads, tokens): cls.append((i, max(v), s, lang))
    if ends:
        e, s, lang = max(ends)
        contracts[k] = [e, s, lang]
    if cls:
        _, v, s, lang = max(cls)  # the last one stated in the article
        clauses[k] = [round(v / 1e5) * 1e5, s, lang]
for k in FIX['wikipediaDrop']: contracts.pop(k, None)
for k, v in FIX['wikipediaSet'].items(): contracts[k] = v
for k in FIX['clauseDrop']: clauses.pop(k, None)
for k, v in FIX['clauseSet'].items(): clauses[k] = v
save(cache('wikipedia.json'), {'contracts': contracts, 'clauses': clauses})
open(cache('wikipedia_report.txt'), 'w', encoding='utf8').write(
    'CONTRACTS\n' + '\n'.join(f'{k} -> {v[0]} ({v[2]}): {v[1][:220]}' for k, v in sorted(contracts.items())) +
    '\n\nCLAUSES\n' + '\n'.join(f'{k} -> {v[0] / 1e6:g}M ({v[2]}): {v[1][:220]}' for k, v in sorted(clauses.items())))
print(f'{len(contracts)} contract ends, {len(clauses)} release clauses; report in .cache/wikipedia_report.txt')
