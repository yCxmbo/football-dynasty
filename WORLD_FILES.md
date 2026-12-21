# World files

A world file is a JSON file that describes everything a career is played in: countries, leagues, cups, continental competitions, clubs and players. The game ships with two worlds (real and fictional). You can play your own from the start screen: **Load a world file**.

The start screen has two downloads to begin from:

- **Download template:** a small, complete world with two countries, three leagues, cups and a continental competition.
- **Download real world to edit:** the built-in real world as a file, ready to change. Use it to rename clubs, move players or update ratings.

Only import names and data you have the right to use.

## Shape

```json
{
  "format": "football-dynasty-world",
  "version": 1,
  "name": "My world",
  "startYear": 2026,
  "countries": [ { "id": "eng", "name": "England", "superCup": "Community Shield" } ],
  "leagues": [ … ],
  "cups": [ … ],
  "continental": [ … ],
  "clubs": [ … ],
  "players": [ … ]
}
```

A country's optional `superCup` names its season opener: the league champions against the main cup winners (or the runners-up if the country has no main cup). Without a name, countries with a main cup get a "Super Cup"; `false` means none.

Ids are short strings you choose. They must be unique and are how everything refers to everything else.

### Leagues

| Field | Meaning |
| --- | --- |
| `id`, `name`, `short` | `short` is the tab label (optional). |
| `country` | A country id. |
| `tier` | 1 for the top league, 2 for the one below, and so on. One league per tier. |
| `promote` | Automatic promotion places (0 for a top league). |
| `playoff` | Four places just below promotion that play off for one more place, e.g. `[3, 6]`. Optional. |
| `relegate` | Relegation places (0 for the bottom league). Must equal the promotion places of the league below (+1 if it has play-offs). |
| `tv` | League TV money per matchday, in euros. |
| `titlePlayoff` | Optional `{ "name": "MLS Cup Playoffs", "trophy": "MLS Cup", "shield": "Supporters' Shield" }`: the top eight play off for the title (1 v 8, 4 v 5, 2 v 7, 3 v 6, at the better seed's ground). The winner is champion and gets `trophy`; `shield`, if set, goes to the club top of the table. Needs at least 8 clubs. |
| `split` | Optional `true`: Scottish-style split. Everyone plays everyone three times, then the top and bottom halves play each other once more, and clubs stay in their half of the table. |
| `single` | Optional `true`: everyone plays everyone once (one round robin), for very big leagues. A league with an odd number of clubs gives one club a bye each round. |
| `zones` | Optional: Argentina's format. `true` (zones drawn by reputation) or the first season's two zones as lists of club ids, in the order that pairs the interzonal rivals. Two tournaments (Torneo Apertura, Torneo Clausura), each a zone round robin plus one interzonal round, then a knockout of each zone's top eight; the Clausura winner is champion, the annual table decides relegation and continental places. Zones carry over; promoted clubs take the places of the relegated. |

A league needs at least 4 clubs. An odd number works (one club has a bye each round), except in a split league, which needs an even number.

### Cups

`{ "id", "name", "country", "tiers": [1, 2], "main": true }`. `tiers` lists which leagues' clubs enter. The `main` cup's winner plays in the Super Cup and, if the continental competition takes `cupWinners`, qualifies for it. Any number of entrants works: the lowest-ranked clubs play a first round and the rest get byes. A cup needs at least 4 clubs.

### Continental competitions

| Field | Meaning |
| --- | --- |
| `rank` | 1 for the top competition, 2 for the next. Rank 2 takes the league places after rank 1's. |
| `size` | 16 or 32: groups of four, then knockouts. 36 with `"format": "league"`: a league phase where each club plays eight different opponents in one table; the top eight reach the round of 16 and 9th–24th play a knockout play-off. With too few clubs it falls back to 32, then 16; below 16 it doesn't run that season. |
| `format` | `"groups"` (default) or `"league"` (needs size 36). |
| `places` | Places per country from its top league, e.g. `{ "eng": 4, "esp": 4 }`. |
| `cupWinners` | Main cup winners qualify too, if not already in a higher competition. |
| `fillers` | Club ids, usually clubs without a league, that fill empty places, best first. |

### Clubs

`{ "id", "name", "short", "country", "league", "reputation", "stadium", "capacity", "colours" }`

- `reputation` is 1–100. It sets the squad strength of generated players, the budget and the board's expectations.
- Leave out `league` for a club that only plays continental football (a filler).
- `"reserve": true` marks a reserve side (Jong Ajax, Benfica B): it plays in its league but can't be promoted; the next club takes the place.
- `workingLanguage` (optional): simulated club communication language (`en`, `es`, `pt`, `fr`, `de`, `it`, `nl`, `tr`, `ar`). The independent calendar uses a default for supported countries; unknown or multilingual systems can specify this explicitly.
- `colours` is two hex colours, e.g. `["#c8102e", "#ffffff"]`, used for the generated badge.

### Rivalries (optional)

`"rivalries": [{ "a": "arsenal", "b": "tottenham", "name": "North London derby" }]` names derbies between two clubs. Derbies sell out (as far as the fan base allows), are more heated (more fouls and cards), matter more to your board and squad, and keep head-to-head records.

### Players (optional)

`{ "name", "club", "pos", "age", "nationality", "overall", "potential", "number", "wage", "contractEnd" }`

- `pos`: GK, CB, LB, RB, DM, CM, AM, LW, RW or ST (common aliases such as CDM, CAM, LM, CF are accepted).
- Give one of `overall` (1–100), `ability` (the game's hidden 1–200 scale) or `attributes` (1–20 per attribute; missing ones are generated).
- `languageScores` (optional): simulated working-language proficiency from 0 to 100, e.g. `{ "en": 80, "es": 45 }`. Scores persist across transfers in independent careers; unspecified real-player language knowledge is not inferred from nationality.
- `potential` uses the same scale as the rating you gave. If left out, the game estimates it from age.
- `loanFrom` (optional): the id of the club that owns a player who is on loan at `club` for the first season. He plays for `club`, shows as on loan, and goes back in the summer. Add `"loanObligation": true` if the loan includes an obligation to buy: the move then becomes permanent at the season's end. An unknown `loanFrom` is ignored.
- `loanObligation` can also be a target instead of `true`: `{ "apps": 25 }` (appearances on loan), `{ "share": 0.5 }` (half the loan club's games) or `{ "staysUp": true }` (the loan club isn't relegated). The move becomes permanent only if the target is met.
- `loanOption` (optional): an option to buy at the loan's end, fee in euros. An AI club takes it up after a good season at a fair price; if the borrower is you, you get the choice in your inbox, open until the summer window shuts.

Clubs with fewer than 22 first-team players get generated players to fill their squads. The clubs in the country you choose to play in also get U21 and U18 squads.

## Checking a file

When you load a file, the start screen lists problems that stop it loading (for example promotion and relegation that don't balance) and notes on what will be filled in. Fix the file and load it again.
- `manager` (optional): the club's head coach, `{ "name": "José Mourinho", "nationality": "POR", "age": 63 }`. Clubs without one get a generated coach.

## First season's continental entrants

`firstQualified` (optional) maps a continental competition's id to club ids, e.g. `{ "ucl": ["fra-psg", "esp-realmadrid", …] }`. In the first season these clubs take their country's places first (in the order given); any place left is filled by reputation, as without it.
