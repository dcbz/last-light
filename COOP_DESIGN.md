# Co-op design spike — Last Light

Branch-only notes for milestone 3. Nothing here is merged; the protocol proof lives in
`docs/coop.js` with a headless harness in `verify-coop.mjs`.

## Constraints that shape the model

- The game ships as a static GitHub Pages bundle. There is no server in the loop today
  and no signalling endpoint; every module runs in the browser.
- The world is already deterministic per contract seed: routes.js, the director packs
  and the rite draws all derive from `{seed,level}`. Two machines given the same seed
  build the same cathedral — this is the asset co-op is built on.
- The simulation is one authoritative tick loop with no per-entity ownership; retrofitting
  a split-authority model would touch every AI module. Single-writer host authority keeps
  all of that untouched.

## Session model

- One **host** per hunt: whoever presses Deploy. The room id is the contract seed.
- **Guests** join from the hideout itself: a second tab of the same origin elects into
  seat two automatically (`docs/coop-hideout.js`, increment 2). The owner ruled
  `BroadcastChannel` same-device as the v1 final transport; WAN signalling is an open
  platform decision, not a scheduled task, and the session layer keeps every transport
  behind the injected channel wrapper so a relay could drop in later.
- Up to **2 hunters** (owner ruling): horde capacity, rite packs and the roster scale to two
  seats. Cover geometry and the vault rooms stay readable; payouts stay per-player.
- Presence: 400 ms heartbeat; a peer missing 2 s of heartbeats is marked down and its
  input stream is ignored. Host exit ends the hunt for everyone — no silent host
  migration in v1; the results screen shows partial credit.

## Host authority

- The host runs the entire simulation: AI, horde director, ballistics, rites, damage.
- Guests send **inputs only** (move vector, aim yaw/pitch, action edges, gear use, with a
  monotonically increasing seq). The host applies them inside its own tick — guests
  never mutate world state.
- The host broadcasts **snapshots** at 15 Hz (hero, other hunters, thrall and actor
  summaries, mission flags, event stream for sounds/hits/spawns). Guests render with a
  100 ms interpolation buffer; the local hero uses prediction with snapshot reconcile.
- The proof of concept exercises exactly this: two contexts, one authority, guest input
  only honoured after it passes through the host, and the guest converges to the host's
  world after divergence. See verify-coop.mjs: authority, snapshot lag compensation and
  dead-peer input rejection all assert green headlessly.

## Inventory persistence

- Each human keeps their **own profile in their own localStorage** (the existing
  `lastLightHunter1` schema). Nothing about gear or cash ever crosses the wire; peers
  exchange only the small public facts: display name, seat, chosen kit (item ids and
  grades), bonuses summary, and readiness.
- Loot: the host rolls the reward table once per hunt with `seed × 1000 + seat`, and each
  player's drops apply to that player's own profile on their own machine, keyed by the
  existing item-code format. Individual reward rolls are thus independent but
  reproducible for the post-hunt screen; no shared stash in v1 (open question: trading).
- Profile sync conflicts are impossible by construction: one writer per localStorage.

## Hideout planning sync

Increment 1 (this branch): the roster is live in `docs/coop.js` — seats publish kit and
readiness, deploy is host-only and refused unless both seats are present and ready, a
third tab is turned away, and loot for seat s rolls from `seed × 1000 + s`. The two-tab
hunt prototype is `docs/coop-poc.html`; `verify-coop.mjs` asserts all of it headlessly.

- The hideout is a roster document, not a shared 3D space in v1: each client's
  chapter-house UI mirrors into `roster[seat]` (kit, entry, difficulty, ground, traps
  placed) and the table shows everyone's choices live. Deploy is host-only and carries
  the whole roster in the start message.
- Sealed orders draw at deployment on the host and ship inside the start message, so
  the planning → gate → in-world arrow chain needs no changes beyond taking hero and
  hunter positions from the input layer.
- The field map, gate briefing and results screens read mission state that guests
  already receive inside snapshots.

## Payout balance (answers the open question)

- Cash and PT stay per-player and unchanged from solo — co-op is a social choice, not a
  farm multiplier. Hostile pressure scales instead: horde cap +25% and rite pack sizes
  +1 per extra hunter; boss tempo untouched. Fastest-escape records are logged per
  ground and per seat count so solo times stay comparable to themselves.

## Increment 2 (hideout integration, this branch)

Every screen effect of a second hunter lives in `docs/coop-hideout.js`; shipped files
hold four call sites: `hideout.js` attaches the scene/hud and starts the presence loop,
`main.js` asks `coop.lockedOut()` before deploying, `index.html`/`style.css` carry the
hidden panel. Solo play is byte-identical: with no peer the module opens a channel,
hears nothing, hides the panel, adds no figure, and the deploy guard sees false on its
first line. verify-coop proves solo inertness, election, the joined table (panel plus
a static second hero by the plan table), the guest deploy lock, and a silent seat
clearing all of it.

## Increment 3a (this branch): the shared hunt

`docs/coop-hunt.js` (a `huntDriver()` factory plus the page singleton) owns
every hunt-screen effect of the second hunter; `docs/game.js` grew one
guarded option (`hunt:hunt.hook()` — undefined solo, so the solo frame is
byte-identical) plus one `if(hunt)hunt.pump(dt)` line and a seam object
(`world`) that reads/writes the live state. The host alone steps the world
and broadcasts 15 Hz snapshots — hero, seat-two hunter, quantized thrall
rows, mission stats. The guest never simulates authority: it enters through
`onStart` with the host's contract *and* orders, applies snapshots after
its own horde tick (so the authority wins the frame), sends only inputs
(move, aim, fire edge), and revives anything it locally dropped that the
host still holds. Seat two is simulated host-side only: kinematics against
the live collider boxes and aimed shots that drop thralls. `boot()` rebuilds
a stale solo game when co-op is live (`hunt.attached()`).

Known gaps, deliberately open for 3b: the horde ignores seat two (nobody
attacks the guest hero — it needs thralls.js targeting, the biggest untouch
left); rite/horde two-head scaling (spawn budgets, dual activators) is not
implemented yet; a guest that loses the table freezes on the last snapshot
rather than exiting cleanly; the guest HUD shows its own hp and the host's
kill count.

## Remaining spike questions before gameplay code

1. Snapshot codec (measured in increment 1): the JSON envelope for two hunters, a lord,
   64 thralls, 16 actors and an event stream is ~3.0 KB → ~360 kbit/s at 15 Hz, asserted
   inside a 4 KB frame budget by verify-coop.mjs. Fine for BroadcastChannel; WebRTC v2
   would want typed-array packing mainly to cut GC churn, not bytes.
2. Guest movement authority: full prediction/reconciliation for three heroes is the
   largest engineering unknown; the fallback (host-side movement with 100 ms latency
   compensation) is proven to converge in the PoC and feels correct at LAN timings.
3. Signalling and rendezvous for WAN — ruled an open platform decision, not a task:
   BroadcastChannel is the v1 transport; if the owner ever revisits, static hosting
   cannot be trusted with player state, so any relay must stay ephemeral.
