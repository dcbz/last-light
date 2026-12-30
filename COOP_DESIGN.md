# Co-op in Last Light

The session lives in `docs/coop.js` with a headless harness in `verify-coop.mjs`.
GitHub Pages serves the game. The host browser runs the simulation.

## Session model

- Online rooms use a versioned PeerJS ID with a random 40-bit invitation code.
  PeerJS Cloud handles signalling. The browsers use Google and Cloudflare STUN for ICE discovery.
  After a reliable WebRTC data channel opens, both clients disconnect from signalling
  and the code expires. No TURN relay is configured. Only share codes with trusted
  partners. A peer can learn your network address and the host controls the outcome.
- Same-device play explicitly opens a BroadcastChannel and elects the host.
  Solo games stay off both transports.
- The host selects the ground, entry, traps and orders. Each hunter owns their kit.
  The guest acknowledges each new deployment after loading.
- Heartbeats run every 250 ms. The local timeout is 2.5 seconds and the online
  timeout is 12 seconds. During shader uploads the timeout extends to 90 seconds. Losing the host ends the guest hunt. A closed data
  channel requires a fresh room.

## Host authority

`docs/coop-hideout.js` attaches the selected transport, tracks presence, displays
the partner in the hideout and locks guest deployment. `docs/rtc.js` checks
incoming messages against the sender's role and the expected packet format.

In the hideout each player sends their walk position and viewing angles as
they move (up to 20 Hz). An idle refresh covers late arrivals. The remote
model interpolates the walk camera, including during conversations, and is
hidden on overlap or when the player leaves the room. Hideout poses never
set hunt positions. Each hunter still interacts with their own keepers.

`docs/coop-hunt.js` runs the second hunter on the host, using the game's
collision, gunfire, shove and revive logic. The guest predicts movement locally and sends input
at 30 Hz, with immediate updates for movement changes and actions. The host
acknowledges the input it consumed. The guest keeps subsequent local movement
and gradually corrects small differences against the level colliders.

The guest sends equipped item IDs and bounded combat bonuses with the loading
acknowledgement. The host applies them once per deployment, calculates damage,
healing and shield absorption, and sends HP and shield together. The guest
manages its own ammunition and consumables. Both clients animate flying
flasks, but the host resolves impacts, pools and kill credit and confirms the
splash location over the reliable channel.

The host targets 20 world updates per second. Both clients retain action
events across packets and animate the partner's weapon, aim, hands and stance
on each render frame. The host tests guest shot directions against the world,
owns trap placement and detonation, and tracks each hunter's kills. The guest
interpolates horde movement and guard poses from the host's samples.

`verify-coop.mjs` covers admission, authority, packet validation, movement
correction, queued actions, timeouts and seat loss. `verify.mjs` runs two game
instances through the online packet decoder to test combat and equipment.
For a browser smoke test join by code, deploy together, move apart and have
each hunter fire, throw holy water and deploy a trap in sight of the other.

## Inventory persistence

Online guests use their own primary profile.
Same-device BroadcastChannel peers share browser storage. The host uses `lastLightHunter1`
and `lastLightKit`. The guest switches to `lastLightHunter1:guest` and
`lastLightKit:guest` after admission. The guest slot starts with a copy of
the current hunter and keeps its own progress across later sessions.
The roster publishes readiness for the Choir without sharing inventory.

Each tab uses the contract seed and its seat at launch to roll rewards locally.
The random sequence starts at `seed × 1000 + seat`. A partner disconnecting
during the hunt leaves the surviving hunter's roll unchanged.

## Bandwidth

The 64-thrall example in `verify-coop.mjs` is about 3 KB, or 477 kbit/s at
20 Hz. Actual traffic varies with crowd size and activity. When the WebRTC
send buffer exceeds 8 KiB the host skips intermediate world updates and
sends pending actions separately. Final results and retreat notifications
always go through.
