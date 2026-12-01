# Real contracts pipeline

Builds `src/data/real/contracts2026.ts`: real wages, contract ends, yearly bonuses and release clauses for the built-in
world's named players. Run it after the squads change (a new transfer window) to refresh the data.

```bash
npx vite-node scripts/contracts/dump_world.ts      # the game's clubs and named players -> .cache/world.json
python3 scripts/contracts/salaryleaks.py           # SalaryLeaks club tables: fetch (cached), parse, match
python3 scripts/contracts/wikipedia.py             # Wikipedia articles, English + the club's language (cached)
python3 scripts/contracts/wiki_extract.py          # contract ends and release clauses from the articles
python3 scripts/contracts/capology.py              # optional: Capology tables you saved (see below)
python3 scripts/contracts/generate.py              # writes contracts2026.ts
```

Downloads are cached in `scripts/contracts/.cache` (not committed); `--refresh` on `salaryleaks.py` or `wikipedia.py`
fetches again. Both fetch slowly on purpose (a page a second; Wikipedia in batches of 200 titles through
`Special:Export`, since its search API is rate-limited for scripts). Each step writes a report next to its output
(`.cache/*_report.txt`); read them before committing.

## Sources and rules

- **SalaryLeaks** (salaryleaks.com/football, robots.txt allows crawling): club salary tables compiled from published
  reports. Weekly base wage, yearly bonus and contract end; pounds and dollars converted at SalaryLeaks' own rates
  (`RATES` in `common.py`). A weekly figure that disagrees with the yearly one by more than a quarter is read as
  yearly / 52; a wage of 0 means unknown. A club is matched to the game club whose id looks like its name, or that
  shares at least five of its players. A player is matched within his club (or the club that owns him, if on loan);
  one SalaryLeaks lists at another club than the game, or by a name two players share, is left out. A loanee listed
  at his loan club gets that money but no end year (the end shown may be the loan's).
- **Wikipedia**: titles are guessed (`Name (footballer, born YYYY)`, `Name (footballer)`, `Name`, and the
  Portuguese, Spanish and Dutch forms); an article counts if it is a footballer's with a birth year matching his
  age. A sentence counts only where the deepest section heading naming a club is his current club's (or, on loan,
  his owner's); under generic headings ("Club career", seasons) it must name the club or say "with the club".
  Contract end: the furthest end year from 2027 among those sentences, as the June it ends (a deal to December 2028
  counts through June 2029). Release clause: the last euro amount stated with a contract from 2023 that runs to
  2027 or later, not a clause someone paid.
- **Capology** blocks scripts, so `capology.py` reads tables you copy from capology.com in your own browser.
- **Corrections** (`corrections.json`): club mappings, club aliases, and contracts or clauses the rules got wrong,
  each with the reason. Add to it rather than editing the generated list.

Precedence in `generate.py`: wage and bonus from SalaryLeaks, else Capology; end from SalaryLeaks, else Capology,
else Wikipedia; clause from Wikipedia. Everything above the `CONTRACTS` list in `contracts2026.ts` (the header and
the Saudi owners' funding) is kept as written.
