# Endgame capstone — shipped to main at the coordinator's ruling

Merged as 127ea51 after clean-clone verification; item 12 below is worked on
main directly. The `endgame` branch is spent and points at the merge point.

Increment 2 closed the four gaps the ruling named, on top of increment 1 (kept
below for the graduation record):

* **Real geometry.** game.js gained one world-build hook, `reshape(test,added)`.
  A fallen pier leaves `colliders` and `groundCover`, its shared `routeBox`
  (solids.js) is emptied so bolt backing, flask sweeps and the hunters' sight
  boxes clear with it, `hunters.rebuild()` refreshes hunt.js's and ambush.js's
  filtered views, and the nav grid re-floods on the revision bump. Rubble takes
  its place at shoulder height: bodies stop, sight lines pass. A re-deploy puts
  every pier back (asserted).
* **The screen drop is a seal.** Phase III drops four colliders (`seals` in
  endgame-arena.js) into the chancel doors and both aisle mouths, and reveals
  the meshes the hall renders folded away. The aisles are closed to the swarm
  and to the hunters, not merely described in a notice.
* **Duo proven through the game modules.** verify-endgame runs two huntDriver
  games on the registered choir ground: one hp stream on the wire (the
  snapshot carries the lord's hp/maxHp), so both halls rewrite themselves in
  phase, the scaled lord (x1.55) dies to the host's stake, and extraction opens
  for both seats.
* **Seat two is hunted.** `thralls` now keeps a second distance field rooted at
  the ally, because the hero's own field forbids walking uphill away from him;
  `allyCell` is a probe the harnesses read (solo: never flooded). The choir's
  grave rooms and patrol routes span both halves, and the machine's summons
  ring every hunter standing in the hall.
* **Prep gate reads the shipped save.** `prepFrom` maps the profile through
  progression's `slots`/`worn` (points trained, armor and primary at Blue,
  backup at Green, the stake trap equipped, $250 contingency); the old 'stakes
  x of 3' line was a misread — that stat is a kill threshold, not a count — and
  the tier words now come from the armory's own grade table. `refuse(profile,
  load)` owns the banner sentence so main.js is five lines.
* **The partner clock** rides the co-op seam in words (`huntlink.partner()`,
  counting the wait to reach them and the 1.2 s of hands on the stake) and one
  guarded line in game.js's frame, off the lord panel — so it reads anywhere in
  the hall and never forks the HUD the polish worker owns.

Nine harnesses green on desktop and `--phone`, including `talent-sim.mjs`
(7/7) now that the branch carries it; `verify.mjs`'s swap rotation still lands
on the choir every third cycle with the light field and lamp asserts.

## The reordered half of item 12: before, not just after (92b0b8f)

The coordinator's order described the standing-before/down-after pattern; the
before-half had been implied rather than run. verify-endgame now ticks the hall
for four seconds at three percent above the phase II line — lord fighting,
pinned each tick as the fight loop pins it — and asserts the phase still reads I
and that the thrall and elder parked under the pier are unharmed, before the
line crosses and the same spot turns fatal.

The chase left a better fact than the assertion: a surviving elder walks to the
narthex after the lord falls and takes a hold at the exit, and the held frame
parks at the struggle branch before the simulation advances at all. That is
correct shipped behaviour (a player mashes free), but it means a machine-driven
door walk must empty the roster first, the way the stake path does. The
shipping-path block now clears the remaining roster with sunlight before the
extraction assertions, and the file is stable across five back-to-back runs —
the earlier one-in-a-hall drift was that, not a shipping defect; a candidate
kill-releases-grip fix was written, reverse-checked, and reverted once the
struggle branch turned out to cover dead holders on its own.
## Item 12 (on main): collapses kill, and the screen blinds

* **A falling pier buries what stood under it.** Every pier the hall takes down is
  followed by `crush(c)`: anything inside the shaft's footprint plus a metre of
  spray dies outright if it is the swarm (`horde.drop(e,'crush')`) and takes a
  120-point wound if it is the roster — enough to floor an elder, and the lord
  would drop into its downed state the same way, though the dais keeps it clear of
  the ring in play. Asserted standing-before/down-after: a thrall parked on a
  middle-row pier is gone and credited once the phase II threshold crosses, and
  the elder beside it is on the floor at one hit point.
* **The choir screen seals sight as well as path.** That came from reshape's
  `hunters.rebuild()` rather than from anything new: the hunters' sight boxes are
  built once from the collider list, so a slab dropped into that list blinds the
  aisle it shuts. Asserted with a thrall waiting in the west aisle and a hunter in
  the transept across the open mouth — it hunts through the gap, loses the sight
  line when the screen falls, and once the memory of the last sighting goes cold
  it never reaches the hunter again.
* **Two geometry lies surfaced on the way.** The aisle confessionals were 2.2 by
  5.2 metres and swallowed the grave fields beside them, and the dais was a full
  collider, so the two chancel graves sat inside the lord's own platform: a thrall
  birthed in furniture never gets out of it. The confessionals are booth-sized
  now, the dais is a floor (`floorY` lifts .85 across the dais rectangle and the
  cover entry carries `floor:true`, so it enters no collider list), and
  verify-endgame audits every grave, spawn point and entry against the solids of
  its own hall.

A cousin of the same class turned up outside the capstone: docs/index.html has
carried unresolved conflict markers since 4cd1787, which left a second
`<script type=module src=main.js?v=...>` tag in the page. Two module instances of
the front end against one canvas, and the markers themselves rendering as text
at the bottom of the body. No harness reads that file, so nine green suites and
three clean-clone verifications missed it. versions.mjs now refuses to run on a
page with markers, a second module tag or a second importmap, and every harness
already runs `versions.mjs --check`, so it cannot come back unnoticed.
Both fixes were reversed to prove the assertions bite: without `crush` a thrall
walks away from a falling pillar, and without `hunters.rebuild()` the screen seals
the path while the aisle goes on watching the transept.
## The field-semantics audit (increment 2, close-out)

The stake misread was not alone. Every stat the capstone path reads was
re-checked for the unit it is used in, and three more siblings surfaced:

* **`atExit` was a flag, not a door.** ritual.js's rule is
  `state.escape && flat(hero,gate) < (level?1.9:2.45)`; the capstone copied the
  shape and dropped the distance, so game.js's frame ended the hunt wherever the
  hunter stood the instant the lord fell. Fixed, and asserted both ways: mid-hall
  the hunt keeps running, at the narthex it closes.
* **The settlement read the wrong row's bounty.** `settle()` took `hunts[level]`
  raw, so a capstone escape at Nightmare demanded five hand stakes for its bonus
  drop — rite work the hall does not contain. `settle` now takes
  `huntStage(stats.building,level)`; payouts are untouched (the overrides carry
  only geometry and the bonus rule), and the choir's bounty is
  `bossSlain × 1`, labelled honestly by `bountyText`.
* **The HUD borrowed Vesper's rooms.** Two advisories keyed off sector and
  `stats.holes` told a choir hunter to cleanse a font that is not there and to
  shoot a west wall that cannot break in a sunless hall. Both are now guarded by
  the rite pack actually existing, and the harness samples `#tip` through a whole
  fight and fails if either line appears.
* **The brief and the plan markers lied about geometry.** `hunts[]` had no
  `choir` override, so `huntStage('choir',n)` fell through to Vesper's arena,
  exit and boss coordinates — the aerial plan drew the exit at [9.2,-32],
  hundreds of metres outside the hall. `choirStage` now carries the hall's own
  `boss`/`exit`/`exitName`/`arena`/`rule`, and every level row is audited: the
  coordinates must be inside the hall and the payout fields must equal the
  row's, so the capstone cannot invent its own economy.

Fields left alone on purpose: `ms.count` (0 rites, truthful), `guards`, `bell`,
`hold`, which the choir has no use for and no read reaches once `required` is
empty.

## Graduation record (increment 1, 8e36e7b)

Per the coordinator's rulings: the capstone sits BESIDE the hunt list as a
fourth table entry gated on a level 3 clear on every ground; gear loss uses
the normal rates behind the prep gate; phase III's screen drop is the duo
revive set piece. Increment 1 registered the building (layout catalog + the
`choir` branch in scene.js's dispatch, split into a data-only module and a
renderer so layout never drags the scene chain into harness stubs), drew
the capstone contract (no rites, lord 6, coven's elder mask extended), and
put the prep gate at the brief screen naming every shortfall (progression
`slots`/`worn` read through `stash.profile()`). `docs/endgame-mission.js`
is the boss glue, shaped exactly like ritual/vault-rites to game.js, whose
shipped diff is now four guarded lines (ternary, seats arg, replica damage
guard, and a test-only `invulnerable` setter the shipped code never
touches). verify-endgame drives a FULL fight through the real game module —
ward blocks straight wounds, grieve windows let stakes and volleys land,
phases walk I-II-III, extraction opens on the kill — and verify.mjs's
twenty-switch rotation lands on the sixth ground every third cycle with its
light field and lamp budget asserted. Main untouched; the merge awaits the
ruling on the finished fight. Prototype-era wording below kept for the
mechanics tables; §6's sketch is now the shipped shape.

## 1. What makes it distinct

The lords of the campaign are hunters you out-manoeuvre. The capstone is a
**place you out-manoeuvre**: the boss is the hall's choreographer, and the
arena rewrites itself around the fight. Three things separate it from every
existing hunt:

1. **A single dedicated map, built as one volume.** The Ninth Choir is one
   colossal hall — nave, chancel with a raised dais, arcades into two side
   aisles, a south transept — 60×46 m of readable space with a pier ring for
   line-of-sight and three doors for kiting. No rite objectives, no
   extraction puzzle: the fight *is* the objective, and the escape gate
   opens only when the machine dies.
2. **A phase machine instead of lord AI.** The bosses today share one enemy
   state machine (`rush/stalk/swarm`). The capstone runs a seeded,
   deterministic phase machine (`docs/endgame-boss.js`) whose events —
   `telegraph, lunge, summon, collapse, grieve, screen` — drive both the
   boss and the room: piers fall at phase checkpoints, the choir screen
   drops, and the dais's ward only drops when it grieves.
3. **Preparation is checked at the gate.** `prepCheck()` refuses the
   contract below a talent/gear/consumables bar and *names every
   shortfall* — the hideout loop matters here visibly, which is what the
   GAME_PLAN asked for. On a regular hunt prep is implied; here the table
   tells you why it turned you away.

The damage model makes the payoff loop honest: the ward soaks bullets, so
 DPS rides on grieve windows and stakes — and grade traits (Vital strike,
 headshot odds) are exactly what multiplies those windows.

## 2. The phases

| Phase | HP band | Behaviour | Room change |
| --- | --- | --- | --- |
| I Processional | 100–70% | stalk/lunge every ~6.4 s, 1.1 s telegraph, 3-thrall waves every 24 s | none — learn the floor |
| II Collapse | 70–35% | lunges ~5.2 s, 4-thrall waves every 18 s, wall-crawl repositions | two nave piers fall (cover shrinks), chancel doors stay open |
| III Ascension | 35–0% | lunges 4.0 s, 5-thrall waves every 14 s, ceiling dives | choir screen drops: the only exits are the arcade gates; grieve windows are the whole fight |

Telegraph times and the grieve cadence (every 20 s, 4.5 s long) are **identical
at every seat count** — fairness does not scale. What scales is health and
wave size.

## 3. Solo vs two hunters (the plan's open question, answered)

`scaling(seats)`: hp ×1.55 for two (not ×2 — a second rifle adds roughly
×1.85 aimed DPS, so 1.55 keeps time-to-kill shorter but far from doubled);
summon counts ×1.5; every timer untouched. The harness runs the fight out
under one scripted doctrine and reports **622 s solo vs 523 s duo** — the
0.84 ratio is the design intent: a team feels powerful, not eased, and the
pressure scaling from co-op (horde cap, pack sizes) carries over.

Two heads also matter mechanically: phase III dives telegraph at *both*
hunters' positions, and a downed partner can still be revived mid-fight
(the co-op down/revive rule) — on a solo run the dives target the one
hunter and a second stake window must be earned back after any mistake.

## 4. Arena and gates

The arena module mirrors the abbessberg building shape (walls/cover/floors/
portals/sconces + `inside`/`sector`) and its renderer uses the same lighting
pipeline the item-7 gate demands. `verify-endgame.mjs` proves it with the
shipped gates: **auditGround** finds 11 registered atlas files and zero
unbound/placeholder slots, **the baked light field is present**, the ten-lamp
budget holds, and a 1-m flood fill reaches every entry, the pier ring and
the chancel from the nave (2304 cells).

## 5. Prep gate

`prepCheck` bars: 12 talent points spent, Blessed armor, Blessed primary,
Warded secondary, 6 stakes, 2 flasks, 120 rounds. A green kit is refused
with seven named shortfalls; a deep kit passes. Payouts follow the co-op
ruling: cash and PT per player, no farm multiplier; the capstone's own
drop is one guaranteed Red-roll relic per seat.

## 6. Graduation plan (needs a ruling; sized small on purpose)

1. Register `choir` in layout.js the way abbessberg is registered (entries,
 sectors, sconces) + a `contracts.js` capstone contract unlocked at
 `level>=3 && escapedCount>=5`.
2. game.js: ~15 guarded lines mapping the boss machine's events onto the
 existing enemy (dais boss = monsters[7] with `ward/grieve` fields), plus
 the prep gate call in main.js's brief screen when building==='choir'.
3. collapse/screen events reuse the shutter and rubble systems; nothing new
 in thralls.js (waves route through the existing horde spawn sites).
4. The BFS connectivity gate, auditGround and light-field asserts already
 pass on the prototype and become the shipped ground's suite entries.

Open questions for the ruling: whether the capstone replaces the level-3
hunt list or sits beside it; whether death on the capstone costs gear at
the normal rate (proposal: yes — the prep gate already protects the
unwilling); and whether phase III's screen-drop should be the co-op
revive-pressure moment (proposal: yes, it makes two heads read differently).
