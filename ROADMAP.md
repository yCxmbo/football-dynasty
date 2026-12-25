# Football Dynasty development roadmap

This is a living roadmap. Merged foundations are not equivalent to public feature availability. Each implementation should have focused regression tests, CI validation, save compatibility review and performance checks where relevant.

## 1. Independent competition seasons (in progress)

- [x] Country-specific calendar foundations and independent domestic/continental lifecycle.
- [x] Sporting outcomes, fixture replacement, historical competition archives and qualification.
- [x] Independent transfer windows, AI market, contracts and loans.
- [x] Player statistics, finances, aging, squad renewal, retirement and free-agent lifecycle.
- [x] Experimental live rollover, career initialization and deferred rollover retries.
- [x] Strict three-season built-in world regression (PR #212; 234 matchday advances, all seven domestic leagues and two continental competitions reached 2029).
- [x] Initial mixed Brazilian/European calendar diagnostic (PR #213: 89 matchdays, both seasons advanced, no deferred candidates).
- [ ] Strict multi-season mixed-calendar validation including split seasons, cups and continental qualification.
- [ ] Fix deferred qualification, calendar overlap and remaining shared-year dependencies identified by tests.
- [ ] Daily progression validation and 5–10 season stability regression.
- [ ] Player-facing experimental opt-in after validation; standard career remains default.

## 2. Daily world simulation

Build on existing advanceDay/newDay rather than replacing them blindly.

- [ ] Absolute-date event scheduler with deterministic ordering, exactly-once processing and save/reload safety.
  - [x] Daily checkpoint and intervening-day progression (PR #214; three-season and mixed-calendar regressions passed).
  - [x] Fixed-order daily manager, broadcast, market and notification phases (PR #215; CI passed).
  - [x] Persistent dated event queue with minute-level ordering and acknowledgement (PR #216; CI passed).
  - [x] First live event consumer: scheduled scouting reports and bounded due-event execution (PR #217; CI passed).
  - [x] Persisted intraday checkpoints at 08:00, 12:00, 18:00 and 23:59 (PR #218; CI passed).
  - [x] Exact-minute event processing and arbitrary intraday targets (PR #219; CI passed).
  - [x] Scoped scouting event rollback (PR #220; CI passed).
  - [x] Resumable daily phase cursor and persisted market notification context (PR #221; CI passed).
  - [ ] Additional live event consumers, transactional recovery for all phases and player-facing time controls.
- [ ] Daily training, recovery, injury rehabilitation, morale and player relationships.
  - [x] Scheduled daily training workload for human clubs, actual fixture/rest-day adjustments and duplicate weekly fatigue prevention (PR #222; CI passed).
  - [x] Daily match-condition recovery for all clubs, including TV-shift adjustments (PR #223; CI passed).
  - [x] Calendar injury deadlines and daily rehabilitation (PR #224; CI passed).
  - [x] Calendar-aware medical centre, squad badges and injury notifications (PR #225; CI passed).
  - [x] Deterministic injury-type duration ranges (PR #226; CI passed); long-term incidence and balance validation pending.
  - [x] Fixture-aware daily AI club training workload (PR #227; CI passed).
  - [x] Fractional daily player development with persisted credit (PR #228; CI passed).
  - [x] Fatigue-aware AI selection and congestion weighting (PR #229; CI passed).
  - [x] Session-specific development and persisted daily training records (PR #230; CI passed).
  - [x] Recent playing-time development weighting (PR #231; CI passed).
  - [x] Readiness-aware AI substitute benches with positional coverage (PR #232; CI passed).
  - [x] Physio and training-facility rehabilitation modifiers for new injuries (PR #233; CI passed).
  - [x] Gradual daily morale pressure and recovery for human and AI squads (PR #234; CI passed).
  - [x] Calendar-based playing-time promises and agent relationship consequences (PR #235; CI passed).
  - [ ] Individual manager trust and conversation consequences (submitted in this update).
  - [ ] Long-term development and rotation calibration.
- [ ] Daily transfer negotiations, AI recruitment, scouting and reports.
  - [x] Dynamic AI recruitment strategy and seller-side squad protection (PR #268; CI passed).
  - [x] Strategic retention of essential players and prospects before expiry (PR #269; CI passed; calibration pending).
  - [x] AI development loans for natural-position starters within the same domestic calendar (PR #270; CI passed; calibration pending).
  - [x] Match-by-match AI loan monitoring and safe early recalls (PR #271; CI passed; calibration pending).
  - [x] Performance-based domestic loan extensions and permanent purchases (PR #272; CI passed; calibration pending).
  - [x] International AI recruitment footprint, projected registration eligibility and destination season-year safeguards (PR #273; CI passed; calibration pending).
  - [x] International AI development loans with borrower-year expiry and parent-contract safeguards (PR #274; CI passed; calibration pending).
  - [x] International player settling-in periods with prior domestic experience, temporary development and match coordination effects (PR #275; CI passed; calibration pending).
  - [x] Daily teammate support and translated player-profile adaptation progress (PR #276; CI passed; calibration pending).
  - [x] Persistent simulated club working-language skills, daily learning, mentorship and bounded match communication effects (PR #277; CI passed; calibration pending).
  - [x] Manager-directed integration mentor selection and capacity-limited 30-day language courses (PR #278; CI passed; calibration pending).
  - [x] Settling-in meetings, assistant-manager support advice and completion inbox notices (PR #279; CI passed; calibration pending).
- [ ] Daily financial obligations, sponsorship, wages and installments; prevent duplicate weekly charges.
  - [x] Calendar-based recurring payroll, commercial income, staff/facilities/stadium costs separated from matchday receipts (PR #280; CI passed; calibration pending).
  - [x] Persisted calendar-based weekly installment, bank repayment and inherited debt schedules (PR #281; CI passed; calibration pending).
  - [x] Negotiable borrower wage contributions and complementary parent-club payroll (PR #282; CI passed; calibration pending).
  - [x] Daily calendar distress and recovery reviews with administration notices and conservative four-week cash-flow projections (PR #283; CI passed; calibration pending).
  - [x] Dated four-week cash-flow forecast with scheduled incoming and outgoing transfers, bank/inherited debt, known fixture revenue net of event costs and lowest-cash warnings (PR #284; CI passed; calibration pending).
  - [x] Proactive AI liquidity recovery during independent transfer windows, protected squad sales and temporary discretionary recruitment restrictions (PR #285; CI passed; calibration pending).
- [ ] Kickoff times, international breaks and call-ups, deadline-day events.
- [ ] Morning/afternoon/evening event phases and actionable inbox.
- [ ] Calendar, weekly training planner, Continue to next event, holiday mode and simulation interruption settings.
- [ ] Daily multi-season regression and performance benchmarks.

## 3. Tactical workspace and customization (in progress)

### 3.1. Tactics UI and formation tools — high priority

- [x] Pitch-first tactics workspace, searchable formation/role/style pickers, 28 built-in formations, twelve saved tactics with create/rename/duplicate/delete actions, and validated custom shape designer with save/live-match support (PR #286 merged; visual calibration ongoing).
- [x] Drag-and-drop formation editor with optional 5% grid snapping, arrow-key/slider alternatives, bounded undo/redo for layout and position changes, and engine-validated overlap rejection (PR #287 merged; physical touch-device verification pending).
- [ ] Edit, duplicate, rename and organize custom formations; support reusable asymmetric shapes and consistent phase transitions.
- [x] Independent starting XI, ordered preferred substitute bench and positional assignments per saved tactic, with safe squad repair, shape remapping, save migration and matchday eligibility fallback (PR #289 merged).
- [x] Independent in-possession and out-of-possession roles, duties and individual instructions, including phase previews, saved tactic/live switching support and opt-in phase-weighted match strength (PR #288 merged; long-term balance calibration pending).
- [ ] Responsive tactical board, player inspection, quick swaps and mobile controls; visual and accessibility regression coverage.
- [ ] Audit game-wide generic dropdowns and replace appropriate ones with consistent, searchable, keyboard-accessible selectors; avoid replacing simple native controls unnecessarily.

### 3.2. Tactical depth and match management — high priority

- [x] Six expanded role profiles, individual mentality, marking and receiving preferences, role-compatible instructions, conflicting-instruction feedback, per-phase editing and match-engine contribution effects.
- [ ] Expand position-specific duty variants and opponent/player-specific marking assignments; calibrate role and instruction interactions and model spatial behavior in Match Engine 2.0.
- [x] Optional saved positional movement planner: same-flank overlaps/underlaps, inverted support, dropping forwards and runners, partnership familiarity, rest-defence coverage and bounded live strength effects.
- [ ] Add multi-player positional rotations, third-man combinations, coordinated attacking overloads, and continuous movement implementation in match engine 2.0.
- [ ] Advanced pressing triggers, pressing traps, marking schemes, defensive block height/width, lines of engagement and counter-pressing.
  - [x] Reusable tactic pressing policy, opponent-side traps, proxy triggers for weak control/short buildup/fatigue, commitment trade-offs, fixture and live overrides (PR #290 merged; calibration pending).
  - [ ] Spatial event-driven triggers, marking schemes, block width and engagement refinements, plus long-term tactical balance testing.
- [x] Advanced statistical build-up routes, goalkeeper distribution targets, counterattack routes and defensive block structure with occupied phase slots, player attributes, fatigue, opponent pressure and bounded match effects.
- [ ] Spatial ball progression and actual zone-specific passing/transition sequences, including pressure-aware passing lanes and continuous defensive block movement.
- [x] Fixture-specific individual opposition instructions: two targets, tight marking, targeted pressure, technical-security proxy, and weak-defender targeting; club-scoped reusable opponent plans with explicit recall (CI validation pending).
- [ ] Model preferred and weaker foot, spatial marking/duels, and track opposition instruction outcomes in match analysis; calibrate targeted pressure and defensive exposure.
- [x] Custom set-piece pitch layouts for six attacking/defending restart types: drag and keyboard positioning, saved player assignments, geometry-based familiarity, bounded recipient/coverage/counter-risk effects and safe inactive-player fallback.
- [x] Club-specific named set-piece plan library: snapshot all restart settings, layouts, specialists and ranked takers; load, duplicate, rename, replace and delete without resetting learned familiarity.
- [x] Left/right attacking and defensive corner variants with mirrored editing, distinct delivery/marking/receivers/layouts, match-side selection, outcomes and training familiarity.
- [x] Left/right attacking and defensive free-kick and throw-in variants: default fallback, mirrored layouts, delivery and defensive modes, receiver/taker preferences, training and flank analytics.
- [x] Versioned set-piece plan import/export via JSON files and copyable codes; portable layouts and assignments mapped from formation slots, additive import and validation.
- [ ] Per-restart preset libraries, actual run paths, ball trajectories and spatial marking assignments in the detailed match engine.
- [x] Live tactical changes and substitutions; per-tactic conditional match plans with up to three ordered score/time/context rules, opt-in, live status and manual override (CI pending).
- [x] Custom instruction bundles using the full team instruction catalogue; preserve unspecified baseline settings, portable validated responses and match-analysis history of active rules with observed goals/xG (CI pending).
- [x] Conditional in-possession and out-of-possession formations with optional slot-specific role/duty overrides, current XI unchanged; baseline restoration and portable custom formation references (CI pending).
- [x] Conditional base formation and slot-role remapping anchored to the baseline shape; retain current players and vacancies, restore positions, support custom shape import and match history (CI pending).
- [x] Multi-match tactical performance comparisons: actual base/phase usage, goals and xG per 90, response groups, sample coverage and competitive match windows (CI pending).
- [ ] Long-term calibration of automated decisions, score-state/opposition-adjusted comparisons and multi-season tactical archives.
- [x] Phase-specific player formation rehearsal, assigned attack/defence role and duty training, bounded phase performance effects, fatigue-adjusted gains and actual daily tactical sessions in independent careers (CI pending).
- [ ] Daily set-piece and transition rehearsals, dedicated session allocation and squad-level familiarity calibration.

### 3.3. Tactical analysis and coaching — high/medium priority

- [x] Phase-aware pre-match shape analysis: projected forward passing routes, advanced lane occupancy, defensive cover, role suitability and contextual coaching suggestions.
- [x] Opposition matchup board: mirrored likely XI against our phase shapes, projected lane overloads, nearest defensive matchups, scouting-confidence-gated attribute estimates and optional instruction adjustments.
- [x] Recorded opponent score-state performance for detailed simulations: elapsed minutes, goals/xG per 90, formation usage and instructed high press/high line/counter tendencies; sample-gated preparation advice (CI pending).
- [ ] Add pressure-aware opponent matchup estimates using spatial pressing and transition events; calibrate historical tactical recommendations and profile storage.
- [x] Planned movement combinations and forward passing-route diagrams, clearly distinguished from observed match data.
- [ ] Visual shape transitions and pressing zones; continuous movement visualization requires spatial match events.
- [ ] Post-match heatmaps, pass networks, shot maps, territory, pressing effectiveness and rest-defence/transition analysis using actual recorded events.
- [ ] Assistant-manager suggestions for roles, lineup, formation, instructions and opponent-specific adjustments, with explanations and trade-offs.
- [ ] Tactical familiarity and training feedback by phase and role; compare plans and historical results without implying unsupported causation.
- [x] Import/export/share tactics using versioned, validated JSON files and copyable codes; include custom shapes, roles, instructions, movement and pressing policies, without career-specific player IDs or familiarity.

### 3.4. Integration and acceptance criteria

- [ ] Preserve older careers, club/manager contexts and saved live matches; test custom formations and all tactic changes through save/reload, career progression and AI matches.
- [ ] Calibrate instruction and role interactions against large seeded match samples; avoid dominant tactics and ensure distinct viable playing styles.
- [ ] Connect spatial pressing, heatmaps, off-ball movement and real-time tactical decisions to match engine 2.0 (section 4), not cosmetic-only approximations.
- [ ] Verify desktop/mobile, keyboard navigation, localization in all supported languages, accessibility, performance and game-wide UI consistency before public release.

## 4. Advanced match engine 2.0

- [ ] Renderer-independent deterministic spatial match state and replay/event timeline.
- [ ] Continuous player movement, acceleration, orientation, collision avoidance and fatigue.
- [ ] Attribute-based decisions, anticipation, positioning, off-ball runs and goalkeeper AI.
- [ ] Ball velocity, trajectories, aerial passes, first touch, spin, deflections and rebounds.
- [ ] Passing, shooting, tackling, interception and save mechanics.
- [ ] In/out-of-possession shapes, roles/duties, pressing, counter-pressing, transitions and overlaps.
- [ ] Set pieces, tactical substitutions and opposition adjustments.
- [ ] xG/xA, heatmaps, pass networks, progressive actions and territorial analysis.
- [ ] Statistical calibration across large seeded match samples; fast engine calibrated against detailed engine.

## 5. Browser-native 3D match presentation

Football Manager-inspired presentation, using original or appropriately licensed assets. Evaluate Three.js/WebGL or equivalent before selecting the implementation.

- [ ] Lazy-loaded renderer consuming the same match state as 2D.
- [ ] Pitch, goals, ball, 22 players, officials, kits and shirt numbers.
- [ ] Interpolated movement, animation state machines and locomotion.
- [ ] Passing, shooting, dribbling, tackles, headers, goalkeeper saves and celebrations.
- [ ] Stadiums, crowds, benches, advertising, weather, day/night lighting and shadows.
- [ ] Broadcast, sideline, behind-goal and tactical cameras.
- [ ] Replays, key/extended/comprehensive highlights, full match and speed controls.
- [ ] 2D and instant modes retained; changing detailed viewing mode cannot change the simulation result.
- [ ] Graphics presets, instancing, LOD, mobile fallback and browser/GPU benchmarks.

## 6. Long-term engine optimization

- [ ] Worker-based simulation and responsive UI; deterministic RNG and resumable saves.
- [ ] Database indexing, bounded caches, historical archive compression and save migration.
- [ ] Fast AI match processing, memory profiling and cross-browser/mobile benchmarks.
- [ ] 10, 25, 50 and 100-season regression milestones.

## 7. Recruitment and staff development

- [x] Recruitment department with additional paid scouts, role-based recruitment skills, individual assignment capacity, geographic and player-profile recruitment briefs (PR #309 merged; CI passed).
- [x] Dated staff contracts with one-to-three-year wage offers, renewal, 90-day expiry notifications, vacancies, scout assignment recall and capped termination payments; migrate existing staff without rerolling (PR #310 merged; CI passed).
- [x] Optional attacking, defensive and goalkeeper coaches, performance analyst and sports scientist with stable skill pairs, annual market, paid contracts, vacancy/dismissal and bounded position-specific development, opposition rehearsal and training injury effects (PR #311 merged; CI passed).
- [x] Job advertisements with paid posting, seven-day applicant arrival, cooldown, technical director recruitment quality and manager-approved hiring/renewal recommendations with wage limits (PR #313 merged; CI passed).
- [x] Manual multi-round staff hiring, additional-scout and renewal talks with personality-dependent terms, concessions, three-round patience, dated expiry, cooldown, explicit validated signing and club-scoped history (PR #325 merged; CI passed).
- [x] Medical workload plans: seven-day preventive rest and staged seven-day return-to-training after clearance, workload/development/training-injury effects, dated history, risk assessment refinements, sports scientist visibility and actual AI physio quality for new injuries (CI pending).
- [ ] Expanded medical and recruitment roles, detailed rehabilitation session allocation, medical delegation, richer contractual clauses and delegated multi-round negotiations.
- [x] Optional domestic/continental/worldwide network coverage, season-scoped budget commitments and prepaid assignments, geographic familiarity from funded weekly reports and familiarity-adjusted initial player knowledge (PR #316 merged; CI passed).
- [x] Individual scout assignments with one/three/five competitive appearances, actual fixture rating/minutes/goals/assists samples, idempotent reports, discovery knowledge gain, scout availability and bounded archive (PR #317 merged; CI passed).
- [x] Timestamped network/direct/observation intelligence, conservative knowledge decay with legacy compatibility, confidence and report age, positional strength/weakness estimates and formation-based player suitability (PR #318 merged; CI passed).
- [ ] Direct player-scouting travel budgets, configurable queue priorities, historical scout evaluations and deeper personality assessments; scouting-package and confidence calibration.
- [x] Optional director of football with negotiation/planning skills, manual or weekly approval-ready offers from known shortlist and scout recommendations, bounded cash/wage mandates, stale/eligibility validation and existing transfer negotiation integration (PR #312 merged; CI passed).
- [x] Formation-aware primary-position squad coverage, loan/contract/retirement exposure, optional recruitment analyst, confidence-bounded known-target comparisons with sample-gated ratings, price/wage estimates and director weekly ranking integration (PR #314 merged; CI passed).
- [x] On-demand recruitment meeting, unique-player starter-first allocation including natural/accomplished secondary positions, current/next/two-season succession projections, departure reasons and position-specific advisory targets (PR #315 merged; CI passed).
- [x] Optional weekly/30-day recruitment meetings, manual dated snapshots, persisted horizon and primary-position priorities, club-scoped history and inbox notifications; saved priorities order or exclude automatic director proposals without restricting explicit offers (PR #324 merged; CI passed).
- [ ] Academy promotions and growth projections, loan-return scenarios, richer multi-match comparison reports and multi-round delegated negotiations, contract renewals and final signing authority.
- [x] Optional coaching responsibility plan across attack/defence/midfield/goalkeeping/fitness/opposition preparation, role suitability, workload efficiency, automatic suggestions and direct development/injury/rehearsal effects (PR #319 merged; CI passed).
- [x] Staff qualification tiers, role-specific funded courses, dated progression and +1 rating completion, contract/cash checks, coaching-study efficiency, course history and inbox notifications (PR #320 merged; CI passed).
- [x] Monthly staff review snapshots with real retained scouting evidence, workload, qualifications, rating trends and contract warnings; manager approval, bounded history and hot-seat isolation (PR #321 merged; CI passed).
- [x] Stable staff personalities, qualification/ability reputation indicator, optional dated qualification/security/pay commitments, daily outcomes, trust and bounded renewal premiums; career history and inbox feedback (PR #322 merged; CI passed).
- [x] Explicit technical director authority for weekly automatic renewals and/or essential vacancy appointments, rolling wage-increase ceiling, payroll cash reserve, manager-approval fallback, director-specific revocation and action history (PR #323 merged; CI passed).
- [ ] Additional delegation for medical, youth, scouting assignments, recruitment scouts, optional specialists and multi-round player negotiations; more staff career ambitions and a shared human/AI external staff market.
- [x] Opt-in independent-calendar AI coaching/medical/scouting staff rosters, shared released-candidate pool, weekly vacancy recruitment and renewals, age/retirement and bounded professional development, actual wages within the existing staff allowance, and visible career movements (PR #326 merged; CI passed; multi-season balance calibration required).
- [ ] Integrate human staff vacancies with the shared market, staff poaching/compensation, expanded AI roles and AI medical/scouting performance effects.

## 8. Remaining gameplay roadmap

Continue the original feature program: transfer negotiations and agents, player personalities/ambitions, dynamic development and youth academy, advanced tactics and roles, dressing room, manager contracts/job market, scouting uncertainty, AI squad-building, reputation, stadium/facility upgrades, media/press, analytics, international management, historical records/Hall of Fame, Create a Club and custom database editor. Audit existing implementations before declaring any feature complete.

Release gate: tested daily and mixed-calendar progression, stable saves, calibrated match outcomes, accessible and performant 2D/3D presentation, and no regression in standard careers.
