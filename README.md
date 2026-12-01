# Football Dynasty

A browser soccer management game: run a club season after season, develop youth players, and build a dynasty. The look and the rating rules come from the **Football Dynasty design system** (published as a Design System artifact); this repo uses its components directly.

## Play online

**https://ycxmbo.github.io/football-dynasty/**

**Install it as an app:** in Settings, use Install (or your browser's "Install app" / "Add to Home Screen"). It opens full screen, and once loaded it plays offline; saves stay in your browser either way.

**Language:** English, Spanish, Portuguese (Brazilian usage), French or German, chosen in Settings or at the top of the new-game screen. The choice is kept in this browser for every career, and the first visit follows the browser's language. Screens, menus, buttons, tables, tips and dates are translated. Generated text is translated as well: inbox messages, senders and dates, press questions and answers, player talks, deadline-day news and live match commentary. These are still stored in English (so old saves read fine in any language) and translated when shown: every message template in the engine is a dictionary entry with numbered blanks (`Bid for {0}: {1}M`), a message is matched against them, and blanks that are themselves known text (an injury, a round, "(4–5 on penalties)") are translated too, as are positions (3rd becomes 3.º, 3º, 3e or 3.) and lists ("A and B"); anything unknown stays in English. Player, club and competition names stay as they are. The design system's own labels (the training week grid, attributes, table headings including the one-letter P/W/D/L and form letters, contract terms) are translated too, through one hook in its element factory. `node scripts/i18n-leftovers.cjs` flags interface text in screens that isn't wrapped in `tr()`, including text that starts a line inside JSX. Each language's dictionary is a separate download (about 70 KB gzipped), fetched only when chosen.

**Updates:** a new version downloads in the background and waits. When it's ready, a notice offers to reload; Reload saves your career first, then switches over (`src/update.ts`, `public/sw.js`). The notice stays hidden during a live match or a sim, and Later hides it until the next update. Until you reload, the open game keeps running the version it started with.

**Loading:** a first visit (no saved careers) gets the new-game screen on its own: about 165 KB of script gzipped, with React and the design system in their own long-cached files, the new-game screen and the real-world database. The rest of the game downloads in the background while you choose a club. A returning player's page fetches the game and its shared files straight away. Which one applies is decided by a small inline script in the page before anything else loads (`src/main.tsx`, `src/FirstRun.tsx` and `preloadStart` in `vite.config.ts`). Every other screen is fetched the first time you open it. On a throttled 4G phone profile (4 Mbit/s, 150 ms latency, CPU at quarter speed), the first visit's script fell from 781 KB to 467 KB uncompressed, and its first screen from 1.38 s to 1.05 s; a returning player's first screen is unchanged (about 2.2 s). If a screen can't be fetched (offline before it was cached, or an old copy after an update), you get a Reload button rather than a blank page.

Every push to `main` runs the tests, builds the game and redeploys it with GitHub Actions (`.github/workflows/deploy.yml`). Saves live in your browser, so each browser or device has its own career.

**Two managers, one save:** in Settings, add a second manager at another club to share a career on one device (hot-seat). Each day both of you take a turn: one presses End turn, a hand-over screen asks to pass the device, and the day moves on once both have played it. Everything personal (inbox, tactics, staff, finances ledger, board and career) is kept separately for each manager and swapped in on their turn (`src/engine/humans.ts`); the world is shared. The computer leaves both clubs alone: no computer bids or signings from them, no computer line-ups, no sacking. A match watched live is held until the other manager has played their turn, then the day is played for real. In a head-to-head, the side of the manager who isn't watching is played by the engine with their own tactics. A long sim stops for either manager's messages, by each one's own stop settings, and hands over to the manager it stopped for. Rumours, summer tournament news (each about their own players) and cup money in a head-to-head reach both. The two can deal with each other: on one of the other manager's players, make an offer (a fee, optionally plus one of your players, or a loan with a loan fee). It arrives in their inbox for their turn: accept, reject or ask for 25% more, which comes back to you to pay or walk away. An agreed deal goes through at once if your window is still open and you can afford it; both clubs' money, books and squads update, and the player accepts his usual wage. Deals between you are listed under Transfer news (`src/engine/managerdeals.ts`). Each manager can also run a national team: the two can't hold the same nation, each one's squad and formation are used at summer tournaments, and each gets their own verdict and record. If both have a team at the same tournament, only the manager whose turn it is can play theirs live; the other's is simmed with their picks. Removing the second manager in Settings hands their club back to the computer.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine tests (Vitest)
npm run build      # type-check + production build into dist/
npm run e2e        # browser checks of the built game (Playwright), at desktop and phone widths
```

The browser checks (`e2e/`) play the game in Chromium against `vite preview`:
- starting a career and coming back to it;
- a four-week sim;
- a whole live match with the keyboard alone (and one on a phone);
- rotation advice applied with the keyboard;
- picking a captain and vice-captains;
- two managers passing the device and doing a deal;
- Spanish messages;
- a new version arriving (two builds: the notice, then Reload switching over);
- a quick match played to the end, leaving the career untouched;
- navigation: the Back link, search, and marking the inbox read;
- a sync folder: the career written there, deleted here, and opened from it again;
- an axe accessibility check of the main screens.

Each fails on a page error or horizontal overflow. They run on every push before the deploy; a failure keeps screenshots and a trace as a build artifact.

**Sync folder** (Settings, under your careers, and on the new-game screen; Chrome, Edge and other Chromium browsers on a computer): choose a folder that Dropbox, Google Drive, OneDrive or iCloud Drive syncs, and every career is also written there as a save file while you play (about every 30 seconds, and when the page is hidden). On another computer, choose the same synced folder: its careers are listed, marked when they're newer than that device's copy, and open with one click (a career keeps its id, so it keeps one file in the folder). The game sends nothing anywhere itself; the cloud drive's app does the syncing. Browsers ask again for access to the folder on a later visit (*Carry on syncing*). Elsewhere, *Export save file* and *Import a save file* do the same by hand (`src/sync.ts`).

The game saves automatically in the browser (IndexedDB), and you can keep several careers: Settings → *Start a new career* keeps the current one, and *Your careers* loads or deletes them. *Export save file* downloads a compact backup (`.fdsave`, about 2–3 MB) that *Import a save file* opens on any device (older `.fdsave` files and plain JSON still import). Saves are packed before they are stored: attributes and career lines become arrays and the whole thing is gzip-compressed, so a real-world career five seasons in takes about 2 MB in the browser instead of about 25 MB, and opens in well under a second. Saves stored by older versions still load (`src/savecodec.ts`). Saves from the older single-slot version are moved over automatically. Saves are written a moment after you stop clicking and whenever the tab is hidden. Saves from before the multi-country worlds can't be converted; the game says so.

## What's playable (v0.1)

The sidebar is grouped into sections: Team (squad, tactics, training, academy, staff), Matches (fixtures, calendar, competitions, international, stats), Club (transfers, scouting, finances, facilities, history, records) and You (career, settings). A Back link appears when you've gone into something from a screen (a player, a club, a match), named after where it returns to (*Back to Squad*); screens opened from the menu don't show one. **Search** (the button in the top bar, Ctrl+K or ⌘K, or /) finds screens, your players and any player in the world, clubs and competitions, plus a few actions (continue, sim to your next match, mark all as read, quick match), with the arrow keys and Enter. The sidebar shows how many first-teamers are injured (Medical) and how many bids for your players are waiting (Transfers), and the inbox can mark everything, or one category, as read. Keyboard shortcuts: Space to continue (or play today's match), S to sim to your next match, Ctrl+K or / to search, Esc to go back, G then a letter to change screen (H home, I inbox, S squad, T tactics, F fixtures, C calendar, L competitions, R transfers, M medical, N finances), and ? for the list. On phones the sidebar becomes a bottom tab bar (Home, Inbox, Squad, Tactics, More), with every other screen in the More sheet (four to a row, with search at the top); tab rows inside screens become one line you swipe, keeping the chosen tab in view.

- **New career:** pick a manager name, a currency (€ / $ / £) and a world, then a country, league and club.
  - **Real world (default):** 2026/27 in 15 countries: England (Premier League, Championship, League One), Spain (LaLiga, LaLiga Hypermotion), Italy (Serie A, Serie B), Germany (Bundesliga, 2. Bundesliga), France (Ligue 1, Ligue 2), Portugal (+ Liga Portugal 2), the Netherlands (+ Eerste Divisie), Belgium (+ Challenger Pro League), Turkey (+ TFF 1. Lig), Scotland (+ Championship), Brazil (+ Série B), Argentina (+ Primera Nacional), the USA, Saudi Arabia (+ First Division) and Mexico. 553 league clubs, about 2,160 real players with estimated ratings, and generated players to complete each squad.
    - **Squads as of the close of the summer 2026 windows.** The country files hold a 2025/26 snapshot; `src/data/real/season2026.ts` moves it on: 2025/26 promotion and relegation in every division (clubs that dropped out of the game's divisions leave and the clubs that came up from below join, with made-up names like the others), about 375 permanent moves, about 100 loans for 2026/27 and about 300 notable signings new to the database, and ages a year on. Compiled from Wikipedia's transfer lists for summer 2025, winter 2025–26 and summer 2026 (which cite club announcements and outlets such as BBC Sport) and its 2026–27 league pages, then checked against other sources: players' own Wikipedia pages (current club and loans; Brazil, Portugal, Saudi Arabia, Argentina and Spain first), and, beyond Wikipedia, club-by-club web searches of club statements and outlets (Sky Sports, ESPN, Reuters, BBC Sport, beIN Sports, Record, A Bola, O Jogo, Lance!, Band, Olé, ClaroSports, Fanatik, Football Italia, Arab News and others) for the big clubs of Brazil, Argentina, Portugal, Saudi Arabia, Turkey, Mexico and the MLS, for retirements (Milner, Oscar, Busquets, Alba) and free agents, for loan terms and for spot-checks of surprising moves (checked November 2026). Finally every club's squad was compared with its first-team roster on ESPN (November 2026); each of the 64 differences was looked up, and the 30 confirmed by a club statement or outlet were applied (Vlahović to Beşiktaş, Vardy to Burnley, Bissouma to Ajax, Durán on loan at Benfica…). It may contain mistakes.
    - **Real prospects at every club.** About 520 real under-21 players from the clubs' ESPN rosters (`src/data/real/prospects2026.ts`): Max Dowman at Arsenal, Marc Bernal at Barcelona, Nico O'Reilly at Manchester City, the young players at Inter Miami and River Plate… Each top-flight club gets up to six, chosen by this season's appearances. ESPN gives only a broad position, so where a player's Wikipedia page names an exact one in the same part of the pitch (right-back, winger, defensive midfielder…) that is used (about 140 of them); the rest are listed as GK, CB, CM or ST. Their ratings are estimates from the club's level, their age and their share of the games. Where a club has fewer than three under-21s, generated youngsters make up the number.
    - **2026/27 ratings.** About 500 named players' ratings were revised from their games so far this season (ESPN, November 2026): regulars and young regulars up a little, players barely used down (not those yet to play, who may be injured, nor reserve keepers), forwards and midfielders with many goals and assists up more, at most four points either way. Other ratings, and new signings', are estimates from club and fee.
    - **Real loans.** A loanee plays for the club he is on loan at, shows as *Loan · ARS* in the squad table and "On loan from …" on his profile, with any clause ("Obligation to buy after 25 apps", "Option to buy for 20M"), and goes back to his parent club in the summer. A loan with an obligation to buy becomes a permanent move, always or once its target is met (appearances, a share of the games, the club staying up): Kean (Como) and Lenglet (Benfica) always; Danso if Sunderland stay up; Ugochukwu after 25 appearances; Sarr, Garnacho, Balerdi and Santiago Giménez if they play half the games (their published targets have no figure, so that is assumed). An option to buy (Vicario 8M, Badiashile 27M, Frattesi 10M, Gudmundsson 12M, Dovbyk 18M, Ricci 22M, Šutalo 7.5M, Nkunku 28M, Araújo 55M, Amoura 20M, Hutchinson 40M, Jonathan David 25M) is taken up by an AI club after a good season at a fair price; if the borrower is you, the choice comes to your inbox and stays open until the summer window shuts. A player on loan at a club the game doesn't have is left out for the season.
    - **Players who share a name** are both in the game (Luis Suárez of Colombia at Sporting and of Uruguay at Inter Miami; Nico González of Spain and of Argentina). Screens that list players show the nationality after such a name, "Luis Suárez (URU)", or nationality and birth year if that is the same too (`src/engine/namesakes.ts`); the season file names one as "Nico González (ESP)".
    - **Real head coaches.** About 525 AI clubs start with their real 2026/27 head coach (José Mourinho at Real Madrid, Vincent Kompany at Bayern, Simone Inzaghi at Al-Hilal…), from the personnel tables of each league's 2026–27 Wikipedia page as of November 2026; their ratings come from the club's standing, as for generated coaches, and they are sacked, hired and retire like any other. Divisions whose page has no such table (Liga Portugal 2, Eerste Divisie, Belgium, TFF 1. Lig, Primera Nacional, MLS, Saudi First Division), and the few clubs a table missed, take the head coach from the club's own Wikipedia page, with the nationality from Wikidata (or else the club's country). Clubs with a caretaker or no coach at the time keep a generated one.
    - **Real continental entrants.** The first season's Champions League, Europa League, Libertadores, CONCACAF Champions Cup and AFC Champions League Elite start with the clubs really in them (2026–27 in Europe and Asia, 2026 in the Americas), up to the game's places per country (England has four Champions League places and two in the Europa League, so the fifth English Champions League entrant, Manchester United, and the third Europa League one, Sunderland, sit this season out); clubs from countries without leagues here are the real ones too where the game has them. From the second season the game's own results decide.
    - **League sizes and formats as in real life.** Belgium's top flight has 18 clubs and its second tier 15; Argentina's top flight has 30 clubs in two zones of 15 (the real 2026 zones) and plays the real Torneo Apertura and Torneo Clausura: in each, the clubs play their zone once plus two interzonal rounds: one that pairs the rivals (Boca–River, Independiente–Racing, San Lorenzo–Huracán, Newell's–Central…) and one drawn afresh each season, against another club from the other zone; then the top eight of each zone play a knockout (round of 16, quarter-finals, semi-finals, final; first of one zone against eighth of the other). The Clausura winner is champion and the Apertura winner lifts its own trophy; the annual table decides relegation (bottom two) and continental places. The Competitions screen shows each zone's table per tournament and the annual table. Argentina's second division holds 20 of the real Primera Nacional's 36 clubs. Odd-sized leagues give a club a bye each round.
    - **Gaps.** Moves only within Brazil, Argentina, Portugal or Saudi Arabia that neither a player's Wikipedia page nor a search turned up may still be missing; for the other leagues every named player's Wikipedia page was compared with his club in the game (November 2026), and the 25 moves ESPN's player search confirmed were applied (Tavernier to Maccabi Tel Aviv, Rafa Silva back to Benfica, Hwang In-beom to Porto, Bennacer to Al-Gharafa…); about a dozen more that only one source showed were left out.
  - **Fictional world:** invented clubs and players in five countries.
  - **Load a world file:** your own leagues, clubs and players. See [WORLD_FILES.md](WORLD_FILES.md).
  - **Women's game:** the fictional world's clubs as women's sides (*Ashford United Women*), with women's leagues, cups and super cups and the Women's Champions League. Every generated person is a woman: players, youth intakes, staff, coaches and referees get women's first names for their nationality, and surnames take their feminine form where the language has one (Polish *-ska*, Czech *-ová*, Russian *-ova*, Greek *-ou*). Everything shown says she and her (a daughter, a younger sister), in all five languages: pronouns and the main nouns change (*la jugadora*, *a capitã*, *die Spielerin*, *la joueuse*), though not every adjective's ending. The summer tournaments are the women's ones (FIFA Women's World Cup, UEFA Women's Euro, Copa América Femenina…). The engine, the ratings and the money are the same as in the other worlds (`womensWorld` in `src/engine/builtin.ts`, `gendered` in `src/i18n/index.ts`). A real-world women's database isn't included.
- **Real competition names:** leagues, cups, super cups and continental competitions use their real names (Premier League, LaLiga, FA Cup, Copa del Rey, UEFA Champions League, Copa Libertadores…).
- **Club names and badges:** clubs have names close to the real ones (for example *Merseyside Reds*, *Madrid Merengues*), and badges generated from each club's colours. Real club crests are protected designs, so the game doesn't copy them.
- **Leagues:** every league is a double round robin. Thirteen countries have promotion and relegation: England (three divisions), Spain, Italy, Germany, France, the Netherlands, Turkey and Saudi Arabia (two up, places 3–6 play off for a third, three down), Portugal (two up and down), Brazil (four up and down), and Scotland, Belgium and Argentina (one up, a play-off among 2nd–5th for another, two down; Argentina's Primera Nacional is one 20-club league). Second-tier clubs also enter their country's main cup. Reserve sides such as Jong Ajax, Benfica B or Club NXT play in the second divisions but can't be promoted. The USA and Mexico have one league each, as in reality.
- **League formats:** most leagues are a double round robin. MLS and Liga MX decide their champions in title play-offs among the top eight (MLS Cup, with the Supporters' Shield for the table winner; the Liguilla). The Scottish Premiership splits after 33 rounds into top and bottom six for five more rounds.
- **Competitions:**

  | Competition | Format |
  | --- | --- |
  | Domestic cups (FA Cup, Copa del Rey, Coppa Italia, DFB-Pokal, Coupe de France…) | Knockout. With an awkward number of clubs, the lowest-ranked play a first round and the rest get byes. Neutral semi-finals (main cups) and final. |
  | EFL Cup and Scottish League Cup | Knockout, neutral final. |
  | Super cups (Community Shield, Supercopa de España, Supercoppa Italiana, DFL-Supercup, Trophée des Champions…) | League champions against the main cup winners (Mexico: against the runners-up), before the season. Only countries that really have one. |
  | UEFA Champions League | 36 clubs in a league phase, as since 2024/25: eight matches each against eight different opponents in one table. The top eight go to the round of 16, 9th–24th play a knockout play-off (9th v 24th …), the bottom twelve are out. Then quarter-finals, semi-finals and a neutral final. |
  | UEFA Europa League | The same format with the next places in each league plus cup winners. |
  | Copa Libertadores | 16 clubs from Brazil, Argentina and the rest of South America. |
  | CONCACAF Champions Cup | 16 clubs from Mexico and the USA. |
  | AFC Champions League Elite | 16 clubs from Saudi Arabia and the rest of Asia. |

- **Country rankings:** clubs earn their country points in continental competitions (2 a win, 1 a draw, 1 for each knockout round reached, 4 more for the trophy), averaged over the clubs it entered. The last five seasons make the country's coefficient, shown on Competitions → *Country rankings* with this season's points so far. At the end of each season, places in a top continental competition follow the ranking: the best-ranked country with fewer places than its rank deserves swaps with the lowest-ranked country it has overtaken on the next level up (3 places for 4, say), so the set of places stays the same and at most one moves a season. A new world starts with four seasons of history in line with today's places. The news reports every change, and the board tells you when it's your country. Regions with only two countries on equal places (Libertadores, Champions Cup) never change.
- **International football:** every player has a nationality, and generated players mostly come from their club's country, with names that fit it.
  - In the summer between seasons the game plays the **FIFA World Cup** (2026, 2030, …: 48 teams, 12 groups, round of 32), the **UEFA Euro** (2028, 2032, …: 24 teams), the **Copa América** (16 teams, with six CONCACAF guests), and the **Africa Cup of Nations** and **AFC Asian Cup** (2027, 2031, …: 24 teams each). Real hosts where known (USA/Mexico/Canada 2026, Kenya/Uganda/Tanzania and Saudi Arabia 2027, UK and Ireland 2028, Spain/Portugal/Morocco 2030).
  - National teams pick the best 26 of their nationality anywhere in the world, so your players get called up. Nations with few players in the world get depth players at their usual level. Qualifying follows confederation places, with some luck.
  - Players win caps, goals and titles (shown on their profile); winners come back with high morale. Your inbox reports who went and how far they got.
  - The **International** screen has the world ranking, your internationals, every tournament's groups and knockout rounds, and a roll of honour.
  - **National team job:** manage a nation alongside your club. Federations hire on your reputation (club reputation plus trophies): the top five nations want 88, the top twelve 78, the top 25 66. Pick your 26 and a formation on International → National team; the tournament uses them. Your record, results and trophies count toward your career, and a top-16 nation that fails to qualify or goes out in the group stage dismisses you. Each new season your inbox lists the nations that would appoint you.
  - **Live tournaments:** when the season ends and your nation has a tournament, *Go to the World Cup* (or Euro, Copa América…) opens it. Your matches are played live with team talks and substitutions (*Play match*), or *Sim my matches*; every other game is simulated around them. Your results are saved as you go, so a reload carries on where you left off. Start the new season once your nation is out or the final is played.
- **Set-piece routines** (Tactics, under set pieces):
  - **Corners:**
    - mixed;
    - near post, which rewards Heading;
    - far post, which rewards Jumping Reach and Strength;
    - short, which is safer but scores less;
    - a cut-back to the edge of the box, which rewards Long Shots.
  - **Free kicks:** mixed, always shoot, or always cross for a header.
  - **Players forward:** fewer (safer), normal, or more (more goals, but a failed set piece can leave you caught on the break).
  - **Estimate:** each corner routine shows the expected goals from ten corners with your current eleven.
  - **Defaults:** they keep the old behaviour, and computer sides are unaffected.
- **Weather and pitch:**
  - **Forecast:** every match has weather (clear, cloudy, rain, heavy rain, snow, heat, wind) from the home country's climate for that month, and a pitch whose quality depends on the home club's facilities. It is fixed per fixture, so the opposition report's forecast is what you get.
  - **Effects, all small:**
    - rain and snow make short passing harder, and heavy rain and snow bring fewer goals;
    - heat tires players faster;
    - wind spoils set pieces and long balls;
    - a poor pitch hurts possession football.
  - **Where it shows:** the kick-off line and the pitch view (rain, snow and heat change how it looks). Overall goal rates are unchanged.
- **Touchline** during your live matches:
  - **Shouts**, one every ten minutes, each lasting ten:
    - Demand more: works when behind or level; irritates a side cruising two goals up.
    - Encourage: a safe lift.
    - Fire up: a real lift, with more fouls and cards.
    - Calm down: protects a late lead; flat when chasing.
    - Focus: best in the closing stages.
  - **Opposition instructions** on up to two of their players:
    - tight-mark: far fewer chances for him, at a small cost to your side;
    - close down: fewer chances for him, more fouls from you;
    - show onto his weaker foot: a smaller cut, at no cost.
- **Pitch view** for live matches: a top-down pitch above the commentary.
  - Both teams' shapes come from their formations (and their shape without the ball), and slide up and down with possession; the ball moves between players.
  - Goals, chances, saves, cards, substitutions and injuries get a short moment of their own, and a ticker shows the latest event.
  - It follows the match speed and pauses with it, keeps still if your system asks for reduced motion, and can be hidden (the choice is remembered).
  - It is a picture of the match the engine plays minute by minute, so it never changes the result.
- **First-season guide** (new careers, on Home): a checklist that ticks itself off as you go: get to know the squad, set your tactic, read the opposition report, plan training, scout, sign or borrow a player, and talk to your players. Each step links to the screen it needs; hide it any time.
- **Challenges** (optional, when starting a career), each graded A to E when decided, shown on the Career screen:
  - **Club in crisis:** deep in debt, no transfer money, wages over budget; stay up and clear the debt within two seasons.
  - **Great escape:** a 15-point deduction; survive the season.
  - **Underdog:** win the league within three seasons.
  - **Youth project:** you may not sign or borrow anyone over 21; finish in the top half within two seasons.

  The career carries on as normal afterwards.
- **Home dashboard:** your form, league position against the target, the dressing-room mood and how many decisions are waiting, then the next match with the opposition report, what's coming up (your next fixtures and the transfer-window dates), the last result, the table, cups, the board, unread mail, squad alerts and finances.
- **Club owners** (Career, in the club vision; every club page): each club has owners of one of six kinds: its members (modest budgets, no money put in, a patient board), a local owner, a benefactor (money put in every season, bigger budgets, higher targets, less patience), an investment fund (tight wages, half of player sales back to spend), state-backed owners (huge budgets, the sack comes quickly) or a trading club (a small budget, but most of what you sell players for is yours to spend). Real clubs with well-known models have theirs (members at Real Madrid, Barcelona, Athletic and Bayern, state money at Manchester City, Newcastle, PSG and the big Saudi clubs, trading at Brighton, Brentford and Atalanta…); elsewhere it follows the country (most German, Brazilian, Argentine and Portuguese clubs are members' clubs). The owners set every club's budgets at the end of the season, raise or lower the board's sack line, and make the vision more or less ambitious. Takeovers of your club bring a new kind of owner, and now and then a computer-run club changes hands too (in the news for your country). Once per owner the board can look for a minority investor (not at members' or state-owned clubs): money now, mostly for transfers, and higher targets from then on (`src/engine/ownership.ts`).
- **Legacy** (You section, and linked from Career): one running dynasty score for your whole career, across every club, with a rank from Newcomer to Legend of the game. Points come from seasons in charge (10 each), league finishes (more the higher the division), trophies (by kind and division, up to half again with a small club), promotions (+40) and relegations (−30), being sacked (−15), young players given regular games, loyalty (from a fifth season at one club), manager awards, players who retire a legend under you and achievements. The screen shows where the points came from, a chart of points by season (with a table view) and a timeline of your career. It is worked out from what a save already keeps, so careers from before it existed have their score at once (`src/engine/legacy.ts`).
- **You as a manager** (Career screen): six attributes from 1 to 20, which start from your coaching style and grow with experience:
  - Tactical knowledge: the squad learns your shapes faster.
  - Motivating: team talks land better.
  - Working with youngsters: players aged 21 and under develop faster.
  - Discipline: warnings and demands are taken better.
  - Man management: one-to-ones and team meetings go better.
  - Negotiating: lower asking prices and wage demands, up to 6%.

  You start with a National B licence and can study for the Continental A licence and then the Pro licence, paid from your own career earnings and run over months of the season; passing raises every attribute. Clubs expect a licence by size (B for mid-sized clubs, A for big ones, Pro for the biggest), and each level short of that costs you at interview.
- **Transfer deals:** the terms of an offer count after the deal. Fees can be paid in instalments, in both directions. Add-ons are lump sums paid to the selling club once the player reaches 25 games or 15 goals for you. A sell-on clause pays its holder a share of the player's next sale, between any clubs; you get an inbox message when one pays you. Computer clubs' bids for your players sometimes pay part now and the rest over a year, include a sell-on share for you, or (for players aged 22 or under) a buy-back clause: re-sign him for a set fee within two seasons, from his profile. Every agent asks a fee (some are hard bargainers); paying it gets the player to accept up to 10% less in wages. You can include one of your players in an offer as part of the fee (a swap), valued by how well he'd fit the other club. Finances lists what you still owe, what's still to come in, and the clauses running.
- **Medical centre** (Team section): who is injured, with what (from a knock to a torn knee ligament, by how long he's out) and when he should be back; **rush back** halves the lay-off once, but he has about a one-in-five chance in each of his first two games back of breaking down again, for longer. Every first-teamer has an injury risk (how injury-prone he is, tiredness, age, natural fitness, your fitness coach and training facilities) with the physio's advice, and the season's injuries are logged.
- **Sponsors and the bank** (Finances):
  - **Sponsorship offers:** shirt sponsor, kit supplier and stadium naming rights, from made-up brands. Each offer has a yearly fee, a length of one to four seasons, and a bonus if you meet the board's target. New offers come when a deal is about to end. Naming rights rename your ground, and kinds you haven't signed keep paying the standard rate's share.
  - **Bank loans:** borrow up to a limit set by your club's size, over one to five seasons, at interest. Loans are repaid weekly, 80% of the money goes into your transfer budget, and you can repay early. Heavy debt costs some of the board's trust at season end.
- **Supporters** (Finances screen, and a tile on Home): their mood (0–100) moves after every competitive match with the result against the pundits' expectations (derbies count double, thrashings either way count extra), when you sign or sell one of your best five players, and with ticket prices (cheap: fuller ground, happier fans, less per ticket; expensive: the reverse). Moods drift back towards normal and reset halfway each summer. Happy fans (75+) fill more seats and give a small lift at home; the board's trust drifts with the stands. Below 30 the supporters' trust writes to the club; below 15 they protest and the board's confidence drops.
- **Matchday:** a card on Home sets the ticket price for your next home game: Cheap, Normal, Expensive, or Premium for big games. Premium is half as much again per ticket, but it only sells out when demand is far above capacity, and the fans grumble a little.
  - Demand comes from the club's size and league position, the fans' mood, the opponent (bigger clubs draw more), derbies and semi-finals or finals.
  - The crowd, the seats and the gate are kept on each home game: shown on Fixtures, and listed under *Home crowds* on Finances with the season's average.
  - A full, happy ground lifts the side a little (between −0.5% and +1%), in place of the old flat bonus for happy fans.
- **A new ground** (Facilities): choose 40,000–90,000 seats and a name.
  - The board has to trust you (55 or more), and a third of the cost must be in the bank (a loan can help).
  - Another third is paid in each of the next two summers, and the club moves in at the start of the third season after. The fans love it.
  - You can't extend the old ground while building the new one.
- **Affiliate clubs** (Club section):
  - **Feeder clubs**, up to two:
    - smaller clubs, at home or abroad, offered as a spread of sizes;
    - they always take your players on loan, and players there develop 25% faster;
    - you get first call on their young players: 20% off the asking price;
    - you pay a yearly fee (about 0.2–0.5M);
    - each one abroad adds a little to your club's reputation.
  - **A parent club**, one at most: a bigger club that lends you its prospects (23 and under) and pays you a yearly fee.
- **Contract talks** with your players:
  - **Terms beyond wage and length:**
    - the squad role you promise, from star player to fringe player;
    - yearly wage rises;
    - wage cuts if relegated and rises if promoted;
    - a release clause at 1.5 or 2.5 times his value;
    - promises: the captaincy, or a quality signing this window.
  - **Wage:** his asking wage updates as you change the package. A bigger role, rises and a release clause make him cheaper now; a relegation cut costs you.
  - **The terms play out:**
    - rises and clauses apply each summer;
    - the role sets how many games he expects (a star who doesn't play is unhappy);
    - a promised signing is judged when the window closes;
    - a broken promise makes him unhappy and costs you at the next negotiation.
- **Scouting network** (Scouting screen): send scouts on assignments for 4, 8 or 12 weeks: a country, a league, or a brief (position, maximum age, maximum asking price). You can run two to four at once, depending on your chief scout. Each reports weekly with the players who stood out, graded against your squad at their position (A: would walk into the team or a real prospect; B: would compete or one for the future; C: depth) and partly scouted. A better chief scout judges more accurately. Shortlist, scout fully or dismiss each one.
- **Press conferences** (the press room, linked from the inbox and Home): the day before each competitive match and straight after it, up to three questions picked for the moment: the opponent (favourites or underdogs), a derby, a bad run, a player in form, an injury, a transfer rumour about one of your players, the result, the referee after a red card or penalty, or a teenager's debut. Each answer moves the squad's or a player's morale, the supporters' mood or the board's trust, often trading one against another. You can send your assistant instead.
- **Player agents:** every player is represented by one of 28 fictional agencies, fixed for the game, each with a style: greedy, loyal to his clients' clubs, likes a big move, or reasonable. Your relationship with each starts at 50.
  - It moves with signings (+6, +3 more if you pay the fee he asks, −5 if you pay under half), contract renewals, sales (a mover likes them, a loyal agent doesn't) and promises kept or broken (−8).
  - Style and relationship shift wage demands, agent fees and asking prices, by about ±10% at the extremes.
  - A mover's unhappy client asks to leave sooner.
  - Agents you get on with (60+) offer you clients during a window, and the calls on deadline day come from named agencies.
  - The player profile shows his agent; *Transfer news* lists the agencies you deal with most.
- **Rival managers** (Career): up to three, picked each season and after a change of job. Your derby rivals' managers come first, then those of the clubs closest to you in the league (closest in size before a ball is kicked).
  - Each has a grudge from 0 to 100 (respect, needle, bad blood, feud) and a head-to-head record.
  - Before you meet one, the press ask about him. Praise cools things, and his players have less to prove (−0.5%). A jibe pleases the fans and fires up your squad, but his side gets up to +1% on the day.
  - Results move the grudge, heavy ones and derbies most. He has his say in the news afterwards, and when it's bitter the match report ends with a touchline moment.
  - Fixtures against his side are tagged.
- **Legends:**
  - **Farewells:** your players who retire after 100+ games for you, or with an individual award, get a farewell and become club legends.
  - **Back as staff:** from the following summer, legends appear first in the staff market as a coach, scout, youth coach or assistant. The role is judged from how they played (leadership and determination for a coach, vision for a scout), and the rating from their experience. Hiring one lifts the supporters' mood.
  - **Into management:** elsewhere, respected veterans (Leadership 15+, 250+ games) may move into management, and appointment news mentions the club where they made their name.
  - **Former players everywhere:** notable players who retire anywhere (250+ games, a high rating, an award or 20 caps) are remembered with the club where they made their name. From the next summer up to three of them join your staff market each year, tagged *Former player · club*; their role and rating come from how they played, as for legends. One who made his name at your derby rival is tagged *Ex-rival*, and hiring him upsets the fans. Two to ten years after retiring, a former pro with a head for it may move into management at a computer-run club (`src/engine/lineage.ts`).
  - **Football families:** now and then a youngster in an academy intake (yours or any club's in your country) is family: the son of a former pro of the same nationality (retired six years or more; he takes his father's surname, often his position, and some of his talent; a Brazilian or Portuguese mononym's son is a *Júnior*), or the younger brother of an established player. The head of youth says so, the intake message names them, and the player page shows *Son of…* or *Younger brother of…* with a link to a brother still playing.
- **Youth recruitment** (Academy): about six weeks before the season ends, your head of youth presents twelve candidates for next season's intake, with comments (a golden generation? one to watch?) and a verdict on each, without numbers. Pick up to eight to sign; if you don't, the best four join when the season turns. Choose up to two youth scouting nations for a yearly fee: more of your candidates come from there, with better prospects.
- **Data hub** (Matches section): your season in numbers from your own matches: finishing and goalkeeping against xG, shots, possession and pass accuracy, xG for and against match by match (hover for the opponent and score, click to open the match), chances and goals by source for and against, and every player's minutes, average rating, goals and assists. Each chart has a table view.
- **Season review** (Matches section, and on Home when the season ends): the final position, points, record and goals, the board's and supporters' verdicts, a week-by-week chart of your league position (with a table view), your top scorers, best performers, signings and young players, cup runs and awards. Each season's review is kept, so you can look back over your career (the last ten).
  - **Season card:** a 1080×1350 image to save or share: your club's badge, where you finished, points, record and goals, trophies won, the top scorer and best performer, and (for the current season) a table excerpt around you and the results that mattered (finals, the biggest win, a derby). It's drawn in the game's current colours. *Download* saves a PNG; *Share* appears where the browser can share files (most phones). The season-end message from the board links to it.
- **Sim stops and inbox** (Settings): choose what stops a sim of a week or more (by default a bid, a question waiting for an answer, or an injury; also press conferences, window news, youth news or scouting reports). The sim stops at the end of that day and opens the message. You can also mute whole kinds of message (media, match reports, scouting, training, finance, youth, medical); the board, bids and anything you need to act on always come through.
- **Editor** (Settings, Open the editor): change any player (name, age, position, every attribute, potential, wage, contract, club; ability and value are worked out again), any club (name, short name, stadium, reputation, balance, transfer and wage budgets) or your own career (name, licence, attributes, board confidence). An edited career says so in Settings and in your list of careers.
- **Saves and backups** (Settings): besides the constant autosave, each career keeps a backup of each of the last two in-game days and of the start of the season, plus up to five saves of your own, named. Restore any of them (it replaces where you are), export it as a file, or delete it.
- **Compare players** (Stats, or Compare on any player's page): up to three players side by side: club, position, age, nation, best role, value, wage, contract, this season's numbers and every attribute (as a range until a player is fully scouted), with the best value in each row marked.
- **Player search** (Transfers): every first-teamer in the world, filtered by position, age range, asking price, ability (as far as your scouts know, so hidden ability never shows), league, nationality, contract ending, free agents and fully scouted players, and sorted by value, known ability, price, age, contract or name. Name and save up to eight searches; the last search stays when you come back from a player.
- **Quick match** (on the new-game screen, and in Settings): any two clubs of the real or fictional world, from any country, one match, nothing saved. Choose which side you manage, and whether it's a knockout (penalties if level) or on neutral ground; then it's a normal live match (tactics, shouts, substitutions, team talks, the pitch view and the analysis). Afterwards, play it again or change the teams. Your career is left exactly as it was, and its keyboard shortcuts are off meanwhile (`src/engine/exhibition.ts`, `src/screens/QuickMatch.tsx`).
- **Pre-season friendlies and tours:** before the first game, arrange up to three from the offers on Home: home friendlies against lower-league clubs (gate money) or a summer tour against a big foreign club (a big fee and a little reputation). One tour a summer, to one region: the USA, the Middle East and Asia, South America, Africa (long-haul) or Europe (short-haul, a smaller fee). Each tour wins fans there (more for a bigger club); fans abroad add to merchandise sales (all regions together: +1% per 4 fans) and fade by 5 each season, and Finances shows them by region. Long-haul tours cost the touring players fitness and a little sharpness for the first two league games. They're played on the weekends before the season, don't count for stats, records or the board, and each one sharpens your team for the first five league weeks.
- **In-house games:** once a week (not on or the day before a match day), play your first eleven against the next best players in the squad from the Training screen. Nothing counts for stats or records; the starters are half a percent sharper for the next match within the week, reserves who rate 7.2 or more are lifted, everyone who plays is a little more tired, and there's a small risk of knocks (`src/engine/inhouse.ts`).
- **Spending rules:** every league caps squad cost: a year's wages plus a third of the season's net transfer spend, against a year's expected income. The limit is 90% (a league can set its own `costLimit` in a world file); most clubs run at 55–80%. It's judged at the end of each season. Each season over the limit moves a club up a ladder (a warning, a fine of 5% of a year's income, a ban on buying and borrowing for the coming summer window, then six points off), and a season within it steps back down. The board warns you halfway through a season if you're over. Computer clubs are judged too, but after a fine they cut their wage budget and start again. The Finances screen shows the ratio against the limit (`src/engine/rules.ts`).
- **Storylines:** about three a season, one at a time, each running for a few weeks as questions in your inbox: senior players forming a clique, a star going public about his role, a consortium trying to buy the club, a youngster turning heads in training. Each answer has consequences (morale, the board's trust, the supporters, a player's value or future) and decides the next step. A question left for ten days takes the middle answer. The one running now is on Home; finished ones are on Career (`src/engine/stories.ts`). Their randomness comes from the seed and the date, so match results don't depend on them.
- **Players' goals:** each season up to six of your key players set themselves a goal that fits them, counted in all competitions:
  - goals for strikers and wingers;
  - assists for creative midfielders;
  - clean sheets for the goalkeeper;
  - an average rating for defenders and holding players;
  - appearances for your best youngster.

  You hear when a goal is met early, and about anyone far behind with a quarter of the season left. At the season's end a goal met means high morale, 8% on his value and a 5% smaller wage demand at his next renewal; a goal missed hurts morale. Shown on Squad and the player's profile, judged against how far the season has gone (`src/engine/goals.ts`).
- **Bidding wars:** bid for a sought-after player (worth 5M or more) and other clubs may join in. A computer club that can afford him and is big enough to tempt him matches your bid. You have three days to improve your offer, and each improvement can draw one raise from each rival (up to 15%, if they can afford it). Then the player chooses between the offers his club accepts, weighing:
  - wages against his demand;
  - the role he'd have;
  - the club's size;
  - continental football;
  - his agent (one who likes a big move favours bigger clubs).

  You're told who won and why. The offer screen shows the competing clubs. The other way round, a club bidding for one of your players is now and then joined by a second; accepting one turns down the other (`src/engine/contests.ts`).
- **Captaincy group:** on Squad → Dynamics, pick a captain and up to two vice-captains:
  - each strong leader (Leadership 14+) in the group takes a quarter off how freely unrest spreads, down to 40%;
  - in a run of three league games without a win, strong leaders can rally players who are down;
  - when the captain isn't playing, the first vice-captain on the pitch wears the armband;
  - naming a weak, very young or unhappy vice-captain can upset a senior player who expected the role.
- **Rotation advice:** before each match, Home (when there's something to suggest) and Tactics list who to rest and why:
  - a starter worn out (under 72% fit);
  - a bigger match (a derby, a strong opponent, a continental night or a late cup round) within three days;
  - a third game in eight days.

  Each suggestion names the best fresh player for the slot, no more than about 12% weaker there. Swap one or make them all; "Keep him" keeps a player in for this match. Nothing changes until you apply it. In a test season it had something to suggest before about a third of matches (`src/engine/rotation.ts`).
- **Injury time:** at 90 minutes, 2 to 7 minutes are added from the second half's stoppages (goals, substitutions, cards, injuries). They're played, and shown as 90+N in the commentary, scoreboard, text view and xG chart. Chances are spread over a typical 94-minute match, so goal rates don't change. A goal from the 88th minute that wins it or saves it is called out as late drama, in the commentary and the match report. Three comebacks in a season from behind at 75 minutes give the squad a "never give up" spirit: a little more threat (2%) in the last quarter of an hour when behind, for the rest of the season, shown on Squad → Dynamics. First-half added time isn't modelled.
- **Assistant in the dugout:** during a live match your assistant suggests one change at a time, looked at again every five minutes. Take it with one tap or the A key, or dismiss it with D. The suggestions:
  - substitute a tired player (the best fresh player for the position);
  - take off a booked defender facing their best attacker late on;
  - go more attacking when chasing late, or drop deeper to protect a narrow lead;
  - man-mark their best player.

  A better assistant (staff rating) spots things sooner and picks the right substitute; a poor one is slower and sometimes picks the second best. Suggestions can be switched off on the match screen. Simmed matches never ask him, so results don't change (`src/engine/assistant.ts`).
- **Calendar:** dated slots for the whole season (league weekends, cup and continental midweeks, play-offs, finals). Shorter leagues are spread over the same season. Every match in the world is played, not just your league.
  - *Play match* plays your next game.
  - *Continue* skips days when you don't play.
  - *Sim* plays ahead without watching: this match, four weeks, or the rest of the season (about 8 seconds for a whole season in the real world). Simulation runs in a background worker, so the page stays responsive; your matches use your current tactics, and a Stop button halts it.
- **Prize money** for every competition, gate receipts for cup ties (split at neutral venues) and Continental Cup TV money.
- Computer-run clubs spend surplus money on better players and sell their stars abroad when deep in debt.
- **Simulation speed:** matches between computer-run clubs in other countries' leagues and cups, and in your own country's other divisions, use a quick model.
  - The model takes the same elevens (ability, fit for their positions, fitness, the manager), home edge and weather as the engine.
  - From them it produces goals, scorers and assists, cards, injuries, substitutions, fatigue and ratings in one go.
  - Its numbers are fitted to the full engine's: goals, home wins, draws, cards, shots, injuries and top-scorer totals all within about a point.
  - Your matches, your league, your country's cups and continental football are still played minute by minute (with two managers, both managers' leagues). The rest of the computer-only games step three minutes at a time.
  - A season takes about 4.5 seconds in the browser on a desktop (about 7 before the quick model took over your country's other divisions, and squad lookups were kept from day to day).
  - *Settings → Match detail → Every league in full* plays everything minute by minute.
  - The same seed always plays out the same way (there's a test for it).
- **Match day:** your match is simulated minute by minute as you watch (pause, 1×, 2×, 4×, sim to end), with commentary, stats, live ratings and each player's condition.
- **TV picks:** about twelve days before each weekend league round, the broadcaster picks its most attractive games (big clubs, derbies, clubs close together near the top): up to four a round in a top division, one in the divisions below. Picked games move from Saturday 15:00 to Sunday 16:30, Saturday 17:30, Monday 20:00 or Sunday 14:00, shown on fixture cards. Both clubs earn a TV fee (a quarter of the league's weekly TV money). A Sunday or Monday game means a day or two less rest before the next match (rotation advice counts it), and a Monday crowd is a little smaller. You hear when your game is picked (`src/engine/tv.ts`).
- **Penalty shootouts:** a knockout tie you are watching that ends level goes to a shootout you manage. Before the first kick you set your order (each taker shows his chance to score); then you take your kicks one at a time, choosing to place it or power it, and press for the other side's. Their keeper's habit is shown: one who dives early is beaten more often by placement, one who waits and reads the kick by power. Five kicks each, then sudden death, each kick announced to screen readers. A kick goes in about three times in four, more for good takers with Penalties and Composure and less against a good keeper. Ties between computer-run clubs are still settled at once, and a shootout you leave unfinished is played out when you continue.
  - **Make substitution** pauses the match and lets you swap any player on the pitch for one on the bench (5 subs).
  - Substitutions change the rest of the match. Injured players are replaced automatically, and computer-run sides make their own changes.
  - Nothing is saved until full time. You can leave to check tactics and come back with *Back to match*.
- **Fitness and rotation:**
  - Every player has a condition score. It drops during matches (stamina decides how fast) and recovers each day (natural fitness, age and training intensity decide how fast).
  - Tired players play worse and get injured more, so congested weeks with league, cup and Continental games force you to rotate.
  - *Rotate tired players*, on by default, rests starters under 70% condition for that match only, if a fresh player can cover the position. Your chosen XI is kept.
  - Computer-run clubs rotate too.
  - The Tactics screen shows everyone's condition and days until fully fit.
- **Squad:** first team, U21 and U18, with depth at every position (how many, how good the best is, a warning where it's thin) and who is unavailable, tired, unhappy or out of contract. The table has four views (overview with stars, fitness, morale, rating and value; the season's numbers; contracts; attribute averages, key attributes and each player's best role), sorts by any column, and filters by position, availability or name. It remembers the view when you come Back from a player. Full player profiles show attributes, positions, scout report and career.
- **Tactics:** 4-3-3, 4-4-2, 4-2-3-1 or 3-5-2; click two players to swap; out-of-position players perform worse.
- **Academy:** youth players have silver stars; promoting one to the first team gives a professional contract and gold stars.
- **Youth and reserve leagues:** an U21 League and an U18 League among the clubs in your league, a single round robin each, with one round after each league weekend. Results are drawn quickly from each side's best eleven (no live match), with scorers weighted by position and finishing.
  - The tables, your recent results and your youngsters' games and goals are in the Academy; Competitions has both tables under your country.
  - Playing time helps a youngster develop (up to a fifth faster), and one with no games by mid-season develops a little more slowly. Over three seasons, youth ability across a league moves by less than two points on average.
  - Hat-tricks and final positions come to your inbox. The leagues are rebuilt each season, and when you change league.
- **Day by day:** the game moves on a day at a time. Continue advances one day (a day with fixtures plays them; on your match day it's Play match), and the Sim menu goes to your next match day, through a week or four weeks, or to the end of the season. A Calendar screen shows each month with your fixtures and results.
- **Season end:** player development (young players grow toward potential, veterans decline), retirements, a youth intake, the board's review, and club history (trophy cabinet, season-by-season record, records, hall of fame, your manager career).
- **Coaching style:** pick one when you start (changeable once a season on the Career screen): *Attacking* (more chances, a little more conceded), *Defensive* (the reverse), *Youth developer* (players 21 and under develop 15% faster, better intakes), *Motivator* (team talks count 50% more, unhappy players recover sooner) or *Balanced*. It applies to your national team too.
- **Manager career:**
  - The board's confidence carries over between seasons. Miss your target badly (or get relegated) and you're sacked at season end; a collapse mid-season can cost you the job before then.
  - Out of work, you choose your next club from offers (smaller clubs, any country) or apply for vacancies: clubs without a manager. Your chance depends on your reputation against the club's and the best rival candidate's (shown with each vacancy), and clubs fill their jobs within a few weeks.
  - **AI managers:** every other club has a named manager with a rating (a small edge in matches), a reputation (1–100), a record and trophies. Clubs far below target sack theirs, from a third of the way into the season and again in the summer; they appoint the best manager out of work, or poach one doing well at a clearly smaller club, which opens that job in turn. Old managers retire and new ones come through. The Career screen ranks the world's top managers with you among them, and the inbox reports sackings and appointments in your league and at the biggest clubs.
  - A good season brings offers from bigger clubs. You can also resign.
  - **Club vision:** the board sets a long-term league objective by the club's size and division (win the league, a top-four finish, the top half, promotion, within two or three seasons) and two style objectives (attacking football, young players getting games, the wage bill within budget). Each is judged at the end of the season, moving the board's trust; a settled league objective brings a new, tougher one. Once a season you can ask the board for more transfer funds, a bigger wage budget or investment in the academy; it weighs its trust in you and the finances. Now and then the club is taken over: ambitious owners bring money and higher targets, cost-cutters the opposite.
  - **Contract and interviews:** you're paid a weekly wage that rises steeply with the club's size (and a little with your reputation), on a three-season contract (two after an interview). An expiring contract is renewed with a raise if the board still trusts you; otherwise you leave in the summer. With high confidence and two seasons or fewer left you can ask for a new deal (once a season). Sacked, you get half the wages still owed; resigning gets nothing. Career earnings are on the Career screen. Applying for a vacancy means an interview: three questions on your ambitions, style of play and transfer plans, where what the board wants to hear depends on the club's size. Promise a higher finish than they expect and it becomes your target for that first season.
  - Moving abroad works too: the new club gets an academy, and your career record lists every club with its seasons, results and trophies (Career screen).
- **Training and development:** an individual focus can be an attribute or a role (working on that role's key attributes); any player can learn a new position, improving week by week from awkward up to accomplished (faster when young or with good Decisions and Anticipation); and your players' profiles chart their Technical (Goalkeeping for keepers), Mental and Physical averages season by season.
- **Player talks:** from a player's profile, talk to him one to one: praise or criticise his form, warn him about his discipline, reassure him, promise him more football, or ask how he is. Each player can be spoken to once every two weeks. How he takes it depends on whether it's fair (his average rating), his character (Determination, professionalism, Aggression) and his mood; it lifts or drops his morale. A promise lifts him now, but he expects three games in the next six weeks, and a broken one makes him go public.
- **Team meetings** (Squad screen, Dynamics tab), once every two weeks: praise the squad, demand more, take the pressure off, or talk about the season's targets. The squad's response depends on recent results, how strong your leaders are and whether the message fits (praise after a bad run sounds hollow; demands after a good run grate).
- **Squad dynamics** (Squad screen, Dynamics tab): a dressing-room hierarchy (team leaders, highly influential, influential) from Leadership, age, years at the club, quality and the armband; every player's mood with the reasons (playing time against his standing, morale, contract, transfer list, captaincy, results, mentoring); the overall atmosphere, which nudges performances (+1% when excellent, −2% when toxic); groups by nationality and age, where an unsettled group or an unhappy team leader spreads the mood; and up to three mentoring pairs, where a youngster develops faster and picks up his mentor's professionalism, determination and leadership.
- **Team talks, press and morale:**
  - Before kickoff and at half-time the match waits for your team talk: encourage, demand more, keep calm, or say nothing. What works depends on the moment (calm when on top, demands when behind, encouragement when even); the players' reaction appears in the commentary and nudges their performance a few percent.
  - After heavy wins and defeats (and some other games) the press want a word: answer in the inbox. Taking responsibility pleases the board; blaming the players hurts morale; praising a player lifts him.
  - Regulars who are unhappy and not playing ask to leave: promise more games (then keep it: three games in six weeks, or he goes public and onto the transfer list), transfer-list him, or tell him to fight for his place.
- **Stadium and facilities:** expand the stadium (2,500 to 10,000 seats at a time; the new stands open next season), and upgrade the training ground (faster development) and youth academy (better intakes) through five levels. Crowds are limited by the fan base, which grows with reputation, so seats only pay when the demand is there. Building work is paid from the balance and the transfer budget; facilities cost upkeep each week.
- **Squad registration (real rules):** each league and continental competition can have registration rules, and the real-world database uses the real ones as best known around 2025 (they may since have changed; they are data on each league, so a world file can change them):
  - **Premier League:** 25 players aged 21 or over, at most 17 of them not homegrown (8 places kept for players trained for 3 seasons in England or Wales between 15 and 21). Under-21s are free.
  - **EFL:** 25 players aged 21 or over.
  - **LaLiga:** a 25-man squad, at most 3 non-EU players.
  - **Serie A:** 25 players aged 22 or over, with 8 places for locally trained players, at least 4 of them club-trained.
  - **Bundesliga:** at least 8 locally trained players, 4 of them club-trained.
  - **Ligue 1:** at most 4 non-EU players.
  - **Süper Lig:** at most 14 foreign players.
  - **Saudi Pro League:** at most 10 foreign players, 8 on the pitch.
  - **Brasileirão:** at most 9 foreign players in a matchday squad.
  - **Liga Profesional:** at most 6 foreign players, 5 on the pitch.
  - **MLS:** a 30-man roster, 8 international slots, at most 3 designated players.
  - **Work permits (England):** a player from outside the UK and Ireland signing for an English club needs a Governing Body Endorsement, won on points (a simplified version of the real table): international (his share of his country's games, more for a stronger nation; a regular for a top-20 nation passes automatically), club minutes (his share of his club's games this season or last, weighted by his league), the league he's leaving (10 points for the big five down to 2) and continental football this season. 15 points pass. Below that, a club can use one of its ESC places a season (four in the Premier League, two in the EFL). The player page and the offer screen show his points and whether he'd need an ESC place; an offer or loan that can't get a permit is refused, and computer-run English clubs keep to the same rules (`src/engine/workpermit.ts`).
  - **UEFA club competitions:** List A of 25 with 8 locally trained places (4 club-trained), and a free List B for under-21s with two seasons at the club.
  - Your lists are on Squad → Registration. They can be changed while your window is open and are frozen when it closes (completed or trimmed automatically if a rule is broken). A week before the close you get a reminder. A player not registered can't play in that competition until the next window, and the offer screen warns when a signing would break a limit. Computer-run clubs always register their best valid list and keep to on-pitch limits. Training seasons are counted for players aged 15 to 21; for the starting database they are estimated from nationality and age (`src/engine/registration.ts`).
- **Referees:** every competitive match has a referee: from the competition's country for leagues and cups, and from a third country for continental ties. The real-world database lists about 170 well-known top-flight referees from 14 countries (as of about 2025, so some may since have retired; a world file's `referees` list can replace them); other countries get generated names. Each has a strictness, a mild made-up game value (0.88–1.12, average 1) that is not a judgement of the real referee: a strict one books more players and gives a few more penalties, and punishes hard tackling and pressing a little more again. Season card and goal rates are unchanged. The referee is named in the kick-off commentary, on the match screen and in the match report, and the opposition report shows him and how strict he is (`src/engine/referees.ts`, `src/data/real/referees.ts`).
- **Derbies:** 62 real rivalries, from El Clásico, the Old Firm and the Superclásico to the Black Country derby and El Tráfico. Derbies are labelled on fixtures, sell out, are more heated (more fouls and cards), and matter more: a win lifts the squad and the board's trust, a defeat costs some. Every derby's head-to-head record is on the Records screen.
- **Achievements:** 24 milestones in four groups (results, trophies, club, career): from your first win to the treble, a World Cup with a national team, a dynasty of five titles, or managing in three countries. Each unlocks once with its season, arrives in the inbox, and shows on the Career screen.
- **Transfer windows on real dates** by country (approximately 2025/26): e.g. England 16 June to 1 September and 1 January to 2 February, Portugal's summer window to 22 September, the MLS primary (31 January to 23 April) and secondary (24 July to 21 August) windows, Mexico's winter window from mid-December. Your window follows your club's country, with news on opening, deadline day and closing, and dates on the calendar; each country's clubs do their winter business when their own window shuts.
- **Deadline day, live:** on the last day of your window, Continue (or a sim, which stops for it unless you turn that off in Settings) opens the Deadline day screen. A clock runs from 09:00 to midnight at the speed you choose:
  - **Around the league:** clubs in your country do their business, each in its own hour, and every deal appears in the ticker with its fee. In winter this is your country's January business, done during the day instead of after it. In summer it's a wave of late deals (typically 4–10), plus deals from countries whose window is still open, marked *Abroad*.
  - **Late bids** for your players come in more often as midnight nears. They stop the clock, and each has two hours for an answer before it's withdrawn.
  - **Agents call** with players at clubs who would sell, at a fee you could manage. *Make an offer* goes to the normal offer screen.
  - **Controls:** pause, next hour, or *Skip to the close*, which still stops for a new bid.
  - **Midnight:** the window shuts, open bids lapse, and a summary goes to your inbox: the day's deals, the biggest ones, and your own business. Moving on from the day finishes it automatically. The day is seeded, so a reload replays it the same way.
- **Transfer market and rumours:** computer-run clubs trade real players with each other. In the summer the biggest clubs go first and sign players who'd improve them from clearly smaller clubs (fees from market value, contract length and any release clause), and a smaller market runs at the end of the January window. A few weeks before each window the rumour mill links about a dozen players with big clubs (early interest, talks under way, close to a deal); many come true, and a rumour about one of your players turns into a bid once the window opens. The Transfers screen's Transfer news view lists the rumours and every deal from 1M (biggest first, or only your league), and the inbox sums up each window.
- **Pundits:** before each season every league gets a predicted table (from each club's best eleven and its manager). Your inbox gets a preview of your league: title favourites, a dark horse, who's tipped to go down, your predicted finish and players to watch. The Competitions screen shows the prediction next to the current table (who's beating it), Home gives win/draw/loss odds for your next match, and your season review says where the pundits had you.
- **Tactics:** three saved tactics (switch between them before or during a match), each with:
  - **A formation** from twenty: 4-3-3, 4-3-3 with a holding midfielder, 4-2-3-1, 4-4-2, 4-4-1-1, 4-1-4-1, the 4-4-2 diamond, 4-3-2-1, 4-2-2-2, 4-2-4, 4-5-1, 3-5-2, 3-4-3, 3-4-2-1, 3-4-1-2, 3-5-1-1, 5-3-2, 5-4-1, 5-2-3 and 5-2-1-2.
  - **A role and duty for every player:** 47 roles such as sweeper keeper, libero, stopper and cover defender, ball-playing defender, inverted full-back, deep-lying playmaker, box-to-box midfielder, segundo volante, roaming playmaker, mezzala, enganche, trequartista, inside forward, wide target forward, target forward, channel forward, false nine and pressing forward, each with defend, support or attack duties. A role decides how much the player adds to the defence, midfield and attack, how often he gets into scoring positions and which attributes matter; his suitability (stars, from those attributes) is a small factor on his performance. **Pick best roles** gives every player the role he suits best. Some roles do more: a sweeper keeper covers a high line, a pressing forward unsettles their midfield, a target forward feeds on wide play and wins corner headers.
  - **A shape without the ball** (optional), e.g. attack in 4-2-3-1 and defend in 4-4-1-1: each player drops to the nearest position in the defensive shape (shown on the board's Out of possession view, with how well he fits there). A deeper defensive shape is more solid but threatens less on the break, and players who don't suit their defensive positions weaken it. The squad has to learn both shapes.
  - **Player instructions** on top of a role: shoot more or less, dribble more or less, safer or riskier passing, hold position or get forward, press more or less, tackle harder. Whether they help depends on his attributes (Long Shots and Finishing for shooting, Dribbling and Flair, Vision and Passing, Tackling and Aggression): the role panel says whether an instruction suits him. Pressing more tires him faster; tackling harder means more fouls.
  - **Instructions in three phases:** mentality (seven steps, from very defensive to very attacking); in possession (passing, tempo, width, where to attack, final third); in transition (counter-press or regroup when the ball is lost, counter or hold shape when it's won); out of possession (line of engagement, defensive line, pressing, tackling, offside trap). Each trades something and many react to the opponent: counters punish a high line, direct balls beat a high press, patient build-up struggles against a low block, flanks beat a narrow defence.
  - **A tactic overview:** how the work splits between defence, midfield and attack, the average role fit, and the assistant's notes on what stands out (no playmaker, nobody screening the defence, too many attack duties, a target man with short passing, players in the wrong role).
  - **Styles to start from:** high press, possession, counter-attack, wing play, direct, low block and balanced.
  - **Familiarity:** a shape the squad doesn't know, or several instructions changed at once, costs up to 2.5% until it's been played a few times; unused shapes fade slowly, and a new club starts from scratch.
  - Computer-run managers each have a favourite formation, pick roles that suit their players, set up by how they compare and react to the score (chasing the game from the hour and going all out late, shutting up shop when ahead late). During a match you can switch tactic (the players on the pitch move into the new shape) or change any instruction.
- **Captain and set pieces:** on the Tactics screen you choose the captain and your penalty, free-kick and corner takers. A captain with high Leadership lifts the side a little, and more when it's behind after half-time; giving the armband to a weak or very young leader upsets senior players, and stripping a respected one hurts him. Set pieces are played out in matches: penalties are awarded more to sides on top, and whether they, direct free kicks and corner headers go in depends on the taker's Penalties and Composure, Free Kicks or Corners (and the header's Heading). If a taker isn't playing, the best available steps up.
- **Match analysis:** under every match you play (live, and afterwards from Fixtures): an xG timeline for both sides with goals marked (hover for the score and xG at any minute), shots by source (open play, counter-attacks, penalties, free kicks, corners), and the assistant's notes on what decided it: wasteful or clinical finishing, counters exposing a high line, set pieces, a change after half-time, who controlled it. The xG is also available as a table. **Pitch maps** under it: *Territory* (a heatmap of where the ball was, by thirds and flanks), *Shot map* (each shot's spot, sized by its chance, goals filled) and *Pass map* (each player's average position and the combinations used most, for either side), all drawn with you attacking left to right, each with a one-line summary and a table view. The match engine works in events rather than coordinates, so these are worked out each minute from the share of the ball, the chances, the formation and roles on the pitch and the players' passing; like the xG timeline they never change a result (`src/engine/flow.ts`).
- **Opposition report:** before each match (on Home, and in full on Tactics) your assistant reports on the opponent: form, the pundits' odds, where you have the edge unit by unit (your attack against their defence, midfield against midfield, your defence against their attack), danger men, absentees, their likely eleven and this season's meetings, with a suggested formation. Lining up in it gives a small edge on the day (+1.5%). **Match prep** (Tactics screen): pick a focus (attack their defence, win the midfield, shut out their attack): one where you have a real edge is worth +1.2%, one where they're stronger costs 0.5%. You can also man-mark one of their players, who then gets about half as many chances, at a 0.5% cost to your side. Their likely eleven is drawn on a pitch, with danger men marked. The prep applies to that match only.
- **Club pages:** click any club (league tables, cup ties, fixtures, records, the Career screen, or "View club" on a player) to see its manager, this season's results and position, first team (stars as far as your scouts know them), honours, recent seasons, money and rivals with head-to-head records.
- **Stats:** a Stats screen with this season's leaders in any league or all of them (goals, assists, goals and assists, average rating, clean sheets, player of the match awards) and a side-by-side comparison of any two players: season numbers and attributes, exact for your players and scouted ones, otherwise your scouts' range.
- **World records:** the Records screen keeps all-time records across the world since your career began: most top-flight and continental titles, all-time top scorers (retired players keep their place), most goals in a season, most points by a champion, and record transfers.
- **Season awards:** at the end of every season each top flight names its Player of the Season, Young Player of the Season (21 and under), top scorer and a Team of the Season (4-3-3), a Manager of the Season (the club that most beat its expected finish, with credit for titles and cups: you can win it), and the world names the Golden Ball (top three) and the Golden Boy. Winners carry their awards on their profiles, start the new season in high spirits and are worth more for it (up to a quarter more for the Golden Ball); the Golden Ball also lifts his club's reputation. Winning Manager of the Season raises the board's trust and your reputation. Your inbox highlights your own winners, and the Records screen shows the latest season and every past Golden Ball and Golden Boy.
- **Tips for new players:** the first time you open each main screen, a short tip explains what it's for and what to try. Dismiss each with *Got it*, or *Hide all tips*; Settings → *Show tips again* brings them back. Remembered per browser.
- **Inbox:** board, media, medical, youth, league and transfer messages; bids can be accepted or rejected from the inbox.
- **Transfers:**
  - Two windows: pre-season through league week 4, and three weeks in mid-season.
  - Search other clubs' players and free agents by position, age, asking price and name.
  - The selling club accepts, counters or rejects your fee. They value money paid now above instalments and add-ons, and end talks after four poor offers.
  - The player then decides on your contract: wage, length, squad role and contract type.
  - The board blocks deals over the transfer or wage budget. Fees paid in instalments come out of your balance each matchday.
- **Loans:** while a window is open, send young or fringe players to a club where they'd start in their position (the profile lists who would take them; the borrowing club pays the wages, and the games help them develop), recall them, or ask to borrow other clubs' fringe players who would play for you. Loans end in the summer.
  - **Loan reports:** on the first of each month in season, the loans manager reports on everyone you have out: how many of the loan club's games he has played, goals, assists, average rating, whether his ability has moved since he left, and a verdict (first choice, in and out, barely playing). After two months with under 30% of the games, the report suggests a recall.
  - **Squad → Loans** shows the same figures, with a Recall button that works while a window is open. The report's *See loans* link opens it.
- **Staff:** an assistant manager, first-team coach, fitness coach, physio, chief scout and youth coach, each rated 1–20 (10 is average). Better staff speed up development, recovery and scouting, shorten injuries, improve the youth intake and lift low morale; the Staff screen shows what each one does now. Hire from a pool of candidates that refreshes each summer (the best won't join small clubs; the outgoing holder is paid eight weeks' wages). Staff belong to the club: change clubs and you inherit theirs.
- **Contracts with teeth:** every player at a Spanish club has a release clause (3–6 times his value), and some good young players elsewhere do too. Offer the clause in full, all up front, and his club can't refuse; but bigger clubs can trigger the clauses in your players' contracts too. Players in their final year who are unhappy, or far too good for your club, won't renew, and from the mid-season window other clubs can sign your expiring players on pre-contracts: they leave on a free in the summer. Profiles show clauses and pre-contracts.
- **Personalities:** players carry tags from their hidden character, shown on their profile once scouted: *Leader* (lifts the side when he plays), *Big-game player* / *Nervous* (better or worse in knockouts, finals and derbies), *Hothead* (more cards), *Model professional* / *Needs pushing* (development), *Injury-prone* / *Iron man*, and *Consistent* / *Inconsistent* (how much his form swings from match to match). All of them act in the match engine.
- **Scouting:** other clubs' players are 25% known at first, so their attributes show as ranges and their stars as estimates. Scout up to 5 players at a time (+25% knowledge per matchday). At 100% you get a full report.
- **Selling:** transfer-list players to attract bids, and other clubs sometimes bid for unlisted players too. Accepting a bid sends 60% of the fee to your transfer budget.
- **Contracts:** contracts run out at season end. Renew players from their profile (they ask for a raise, and players over 32 sign for 2 years at most). Players who aren't renewed leave as free agents, whom any club can sign without a fee. You get a reminder about expiring contracts when the January window opens.

- **Training:**
  - Pick a weekly plan (Balanced, Development, Match focus, Light week) or click sessions to change them, and set the intensity.
  - Harder, technical-heavy weeks develop players faster; the high-intensity Development plan runs at about 135% of normal.
  - The workload decides the injury risk in matches and in training.
  - Match prep, tactics and set-piece sessions add a little match sharpness.
  - A week without days off hurts morale.
  - Give young players an individual focus to steer their growth into one attribute. Every club's players develop about five times a season, with a smaller step in the summer.
- **Finances:**
  - Each matchday brings gate receipts (home games), TV money, sponsorship and merchandise. It costs wages and staff for that share of the year.
  - Prize money depends on your final position.
  - At season end the board sets new transfer and wage budgets from your balance and income. Reputation rises or falls with results against expectations.
  - Clubs roughly break even, so finishing well and selling players decide whether you can spend. In debt, the transfer budget is cut.

## Accessibility

- **Checks:** every screen in the sidebar, plus the player page, offers, contracts, the editor, dialogs and a live match, passes an automated WCAG 2.1 AA check (axe-core) in both the night and day themes.
- **Keyboard:**
  - a "Skip to content" link comes first;
  - focus moves to each page's heading after navigation;
  - the phone More sheet keeps focus inside until closed;
  - every action has a keyboard path, with shortcuts listed under ?.
- **Live matches:**
  - a text-first view (Settings, or the toggle on the match screen) shows a large score, the minute and the latest key event instead of the pitch, with a summary on demand;
  - screen readers hear only key events (goals, cards, substitutions, injuries, half time and full time), not every pass and shot;
  - keys during a match: P to pause or play, 1, 2 or 4 for the speed, U for substitutions, K for a summary, A or D to take or dismiss the assistant's suggestion;
  - team talks and substitutions take focus when they open (Escape closes substitutions), and focus returns to the match afterwards. A whole match can be played with the keyboard alone.
- **Colour:** good and bad news never rely on colour alone (a marker or word goes with it), and text keeps at least 4.5:1 contrast.
- **Motion:** if your system asks for reduced motion, the pitch view and tactics board stop animating.
- **Charts:** every chart with points to read (the xG timeline, the pitch maps, development, the season's course, the data hub, the supporters' trend and the legacy chart) is one stop in the tab order that reads out its summary; the arrow keys then step through its points one by one (Shift for ten at a time, Home and End, Escape to stop), each read aloud and shown with the chart's crosshair or highlight, and Enter opens a match from the data hub. The table views stay as well (`src/screens/ChartNav.tsx`).
- **Known gaps:** the design system's own components were audited, not redesigned.

## Rating system

As in the design system's brand book:
- Visible attributes run from 1 to 20 (Technical, Mental, Physical, Goalkeeping).
- Hidden **Current Ability** and **Potential Ability** run from 1 to 200. Current Ability is the position-weighted average of the attributes: a position's 6 key attributes count ×3, the next 6 ×2, and the rest ×1.
- Stars show ability and potential from 0.5 to 5, compared with the league's first-team players. Youth players are compared with youth level.
- Stars are **gold** for senior players and **silver** for youth players (U18 or U21 squad, or a youth contract).
- Hidden traits (consistency, big matches, injury proneness, professionalism) only appear as words in scout reports.

## Code map

```
src/
  engine/          pure TypeScript, no React — testable on its own
    rng.ts         seeded random numbers (saves and tests are reproducible)
    ratings.ts     attributes, position weights, ability formula
    world.ts       clubs, squads, youth, wages and values
    fixtures.ts    double round-robin schedule
    match.ts       formations, positional fit, condition-aware lineup picking
    live.ts        minute-by-minute match engine: goals, cards, injuries, fatigue, substitutions, ratings
    worlddef.ts    world file format: types, validation, building clubs and squads from a world
    builtin.ts     the fictional world and the template world file
    nations.ts     national teams: confederations, strength, colours, nationalities for generated players
    namepools.ts   invented names that fit each nationality
    facilities.ts  stadium expansion, training ground and academy levels
    media.ts       press conferences, transfer requests, promises
    staff.ts       backroom staff, their effects, hiring
    traits.ts      personality tags and what they do
    contracts.ts   release clauses, refusals to renew, pre-contracts
    loans.ts       loans out and in, recalls, returns at season end
    friendlies.ts  pre-season friendlies and tours
    inhouse.ts     in-house games: first team v reserves
    rules.ts       spending rules: squad cost against income, the breach ladder
    stories.ts     storylines: multi-week inbox events with consequences
    managerdeals.ts  deals between the two managers of a hot-seat save
    goals.ts       players' personal season goals
    contests.ts    bidding wars: rival bids for your targets, and the player's choice
    assistant.ts   the assistant's suggestions during a live match
    rotation.ts    who to rest before the next match, and why
    rivalries.ts   named derbies, their effects and head-to-head records
    referees.ts    match referees and their strictness
    registration.ts  squad registration rules (real leagues and UEFA), lists and eligibility
    tv.ts          TV picks, kick-off moves and TV fees
    style.ts       coaching styles and their effects
    records.ts     all-time world records
    awards.ts      end-of-season awards
    achievements.ts career milestones and when they unlock
    career.ts      board confidence, the sack, offers, vacancies, moving clubs
    managers.ts    AI managers: hiring, sacking, poaching, retirement
    market.ts      transfers between AI clubs, rumours
    preview.ts     predicted tables, season previews, match odds
    opposition.ts  the assistant's opposition report and plan
    leadership.ts  captain and set-piece takers
    analysis.ts    post-match analysis and notes
    dynamics.ts    hierarchy, moods, atmosphere, groups, mentoring
    stats.ts       league leaders and season numbers
    vision.ts      club vision, board requests, takeovers
    instructions.ts team instructions in three phases and their effects
    roles.ts       player roles, duties and suitability
    tactics.ts     saved tactics, style presets, familiarity
    summer.ts      the live tournament summer: pausing at your matches, resuming after a reload
    nationaljob.ts managing a national team: reputation, offers, squad selection
    international.ts national squads, World Cup / Euro / Copa América: qualification, draw, groups, knockouts
    coefficients.ts country rankings from continental results; continental places that move with them
    competitions.ts data-driven calendar, leagues, cups, continental groups, knockouts, play-offs, promotion/relegation, qualification
    game.ts        game state: playing calendar slots, season end, development, youth, promotion
    matchday.ts    ticket prices per home game, demand, crowds and the atmosphere lift
    agents.ts      agencies, their styles and your relationships; effects on wages, fees and prices
    quickmatch.ts  the quick model for matches abroad between computer-run clubs
    rivals.ts      rival managers: picks, grudges, press questions, their side's motivation, reactions
    seasoncard.ts  what goes on a shareable season card (screens/shareCard.ts draws it on a canvas)
    youthleague.ts U21 and U18 leagues among your league's clubs: fixtures, quick results, tables, development from games
    deadline.ts    deadline day, hour by hour: the league's deals, late bids, agents' calls, the close
    transfers.ts   windows, scouting, asking prices, offers, bids, contracts, free agents
    training.ts    weekly plans, workload, injury risk, in-season development, focus
    finance.ts     weekly income and costs, prize money, budgets, reputation
    *.test.ts      engine tests
  ds/              the design system (bundle.js, bundle.css, tokens) + a typed wrapper
  data/real/       the real-world database, one file per country (compact format, see types.ts); a separate download
  screens/         one file per screen, built from design-system components; badge.ts draws club badges
  i18n/            tr(): English text is the key; es.ts and pt.ts translate it (missing keys fall back to English)
  App.tsx          navigation and game flow; screens are lazy-loaded (React.lazy), with a fallback if one fails
  sim/             simulation jobs, run in a Web Worker (main-thread fallback)
  store.ts         careers and autosave (IndexedDB via idb.ts), save export/import, theme, currency conversion
  savecodec.ts     packing saves: compact player data, gzip, save files
vite.config.ts     build: vendor and ds chunks, preload hints for the start screen, the offline file list
public/            sw.js (offline cache, one file at a time, ignoring Vary; updates wait for the page to ask), the game crest at several sizes and the title-screen background
```

### Translations

Wrap interface text in `tr('English text')`, with `{0}`-style placeholders for values: `tr('Week {0}', { 0: n })`. Then:

- `node scripts/i18n-leftovers.cjs` lists JSX text that isn't wrapped yet;
- `npx vite-node scripts/i18n-keys.ts` prints every key, including labels from engine lists rendered through `tr()`;
- `src/engine/hotseat.test.ts` checks that swapping managers round-trips the state exactly, that each gets their own match reports, that the computer never runs either club, and that a whole season and its turn play out with two managers.
- `src/i18n/messages.test.ts` plays a few weeks and a handful of live matches and fails if more than 2% of the inbox and commentary lines come out untranslated.
- `src/i18n/i18n.test.ts` fails if a literal `tr()` key in the screens, or a label in the design-system bundle, has no Spanish or Portuguese version, or if a translation uses a placeholder the English doesn't have.

### Updating the design system

Local patches to `src/ds/bundle.js` to re-apply after an update: its element factory (`var h = …`) passes string children and the `title`, `aria-label`, `placeholder` and `alt` props through `window.__fdLabel` (set to `trMsg` in `src/ds/setup.ts`), so the design system's own labels are translated, and the commentary's goal label goes through it too; the form badges in the fixture card and the league table carry `role: 'group'`, the red and yellow card icons carry `role: 'img'` (so their `aria-label` is allowed), and say "No games yet" when empty.

`src/ds/bundle.js`, `bundle.css` and `tokens.json` are copied from the published design system. Replace them with newer versions, then regenerate `tokens.css` from `tokens.json`. Don't edit them by hand here: change the design system and copy them again.

## Naming

The real world uses real player names with estimated ratings, real competition names, and club names that are close to, but not the same as, the real ones. Badges are generated from club colours rather than copied. Using real player names in a commercial game generally needs a licence from the players' representatives (in many countries through their players' union); check before any commercial release. The same goes for competition names, which are trademarks of their organisers. The fictional world has no real names at all.
