# Endgame capstone — graduated increment 1 (branch `endgame`, NOT merged)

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
