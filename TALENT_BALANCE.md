# Talent balance — milestone 2 revisit (item 9)

Run `node talent-sim.mjs` (add `--json` for machine-readable tables; exit
code = number of failed balance checks). Seeded, deterministic; tune
constants at the top of the file, never the assertions, to test a theory.

## What the simulator measures

* **Branch value** — every specialization at rank 3 + spec 3, converted to
  one common frame per line: line 0 as uptime seconds returned per cleared
  hunt (aimed reload share × 1.06–2.25 s reloads; swap at 0.36 s × swaps),
  line 1 as percent of incoming damage neutralised, line 2 as hp saved
  through the code's own bite cadence (a grab bites every 0.68 s).
* **Archetype composites** — all eight branch combinations, marginal over
  the shared base ranks.
* **Campaign** — 48 hunts, both grounds alternating, the v5 per-ground
  gates deciding levels, planned wipes on runs 6/13/27/41 and a 1-in-7
  grind death otherwise; points spent line-first, gear replaced and
  tempered by the rules the live `settle/buy/temper` code enforces.

Action-count assumptions: reloads 14–55, swaps 3–25, stakes 3–8, grapples
1–4, incoming 150–230 per cleared hunt across four named scenarios
(`patience`, `stealth`, `footwork`, `fence`); best scenario wins, which is
generous to every branch.

## Baseline tables (before the commit-two tuning, main at 7ed9c62)

| line | branch A | branch B | verdict |
|---|---|---|---|
| 0 Quick hands | Steady hands 8.57 s/hunt | Swift swaps 3.24 s/hunt | **dead branch: Swift swaps** (0.38×) |
| 1 Fortitude | Vital strike 31.8 % inbound | Bulwark 6.0 % inbound | **dead branch: Bulwark** (0.19×) |
| 2 Iron will | Breakaway 26.5 hp/hunt | Second wind 50.0 hp/hunt | healthy (0.53×) |

Campaign: 18-point full build completes by hunt 11 of 48; **point income
102 PT vs demand 18**; **84 PT banked** with 30 hunts since the last useful
purchase. Chain bonus averages 16.3 % (cap 40 %), well inside budget. Cash
ends at ~$15.7k with no remaining sink once tempering saturates — the case
at $200 and 52/38/10 White–Green–Blue odds never competes with resale, so
endgame cash drowns.

## Findings

1. **Swift swaps is a dead branch.** Realistic swap counts (3–25/hunt)
   never approach the crossbow build's 55-reload line, so 12 %/rank buys
   ≤ 3.2 s/hunt. Fix in commit two: steady 7 %→5 % per rank (the aimed
   share already doubles its worth) and swift 12 %→15 % per rank.
2. **Bulwark is a dead branch.** 2 %/rank mitigates 6 % while Vital
   strike neutralises up to ~32 % of a hunt's inbound. Fix in commit two:
   2 %→6 % per rank (18 % total, still under Vital's best case, and it
   stacks multiplicatively with vest stats the same way).
3. **Point income outgrows three lines** — 5.7× demand over one campaign,
   zero sinks after hunt ~11. Per the brief this is a recommendation, not
   a change: **add a fourth talent line** (a mastery tier beyond spec
   rank 3, or a utility line buying cosmetic/kit slots) so late grinds
   keep a progression purchase. Needs owner go-ahead before implementing.
4. No runaway. The two fixes keep every archetype inside the sim's 2×
   band; the chain stays at 16 % average and cash never starves. The
   prediction is checked against the measured composites below.

## Post-tuning tables (commit two, rebased onto main 43f3450)

Constants changed in `docs/progression.js` (`talents` text and
`bonuses()`): Steady hands 7 %→5 %/rank, Swift swaps 12 %→15 %/rank,
Bulwark 2 %→6 %/rank. `verify-progression.mjs` branch assertions synced
(steady 15, swap 45, armor 18). Sim output after the tuning:

| line | branch A | branch B | verdict |
|---|---|---|---|
| 0 Quick hands | Steady hands 6.12 s/hunt | Swift swaps 4.05 s/hunt | healthy (0.66×), was **red 0.38×** |
| 1 Fortitude | Vital strike 31.8 % inbound | Bulwark 18.0 % inbound | healthy (0.57×), was **red 0.19×** |
| 2 Iron will | Breakaway 26.5 hp/hunt | Second wind 50.0 hp/hunt | healthy (0.53×), untouched |

6/6 tuning-relevant assertions pass (`node talent-sim.mjs`, exit 0);
nothing that was green went red. A seventh check now tracks the co-op
merge (below). Campaign unchanged by the tuning: income 102 PT vs
demand 18, build complete by hunt 11, chain average 16.3 %, end cash
~$15.8 k.

Composites across the eight archetypes: uptime spread 34 % (steady
builds still return more seconds than swift in the best reload scenario,
inside the 2× gate but the line-0 tilt to steady is the residual to watch
if item 9 is revisited); survival spread 21 % (67.9–86.0 hp/hunt). No
runaway: no archetype pair separates on both axes at once.

## Co-op two-head scaling (main 43f3450), folded into the model

Main merged the co-op milestone: payouts stay per-player and each
tab settles its own profile on escape. The sim now probes this per
level instead of assuming it away (check seven: *two-heads scales
cash, never PT*):

* **PT per hunter is head-invariant.** The grant is the fixed
  `hunt.points` on the escaped flag; the rite-pack (+1) and horde-cap
  (+25 %) scaling never enters point income. The 102 PT vs 18 PT demand
  overflow in finding 3 is therefore *not* a co-op artifact — a fourth
  line stays the right answer and co-op pace (two players clearing in
  parallel) only makes wall-clock saturation faster.
* **Cash per hunter moves by at most +7.3 %** at full attribution
  (both seats credited with 15 thralls and 4 rites): $565→$606,
  $847→$909, $1130→$1212 across the three levels. No assertion lives on
  cash magnitude except the starvation floor, which co-op only relaxes.
  The endgame cash drown (finding 3's corollary) is marginally worse in
  a two-seat session, not better.
* **Ceiling caveat:** the guest tab replicates only the host's kill
  count; local rite/boss counters on a thin guest can bank *less* than
  the numbers above, never more. If that asymmetry matters to co-op
  economy it is an owner call on the co-op side — out of scope here.

## Fourth talent line — recommendation only, not implemented

Finding 3 stands after the tuning: point income (102 PT) is 5.7× the
three-line demand (18 PT) over a 48-hunt campaign, and 84 PT bank with 30
hunts since the last useful purchase. Recommended shape: a mastery tier
beyond spec rank 3, or a utility line buying cosmetic/kit slots, so late
grinds keep a progression sink. **Needs owner go-ahead before any code.**
