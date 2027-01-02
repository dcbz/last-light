# Last Light

**[Play Last Light on GitHub Pages](https://dcbz.github.io/last-light/)**

Hunt vampire lords solo or with a second hunter in WebGL 2. St. Vesper Cathedral, Abbessberg Vault and Blackthorn Cemetery each draw three objectives for solo hunts and four for a pair. On Nightmare you must also eliminate all seven guards.

[Read the long-term game plan](GAME_PLAN.md) for the co-op hideout, new coven missions, equipment progression, talent trees and endgame boss hunt.

## The Descent

Choose **The Descent** on the main menu or in a paired co-op lobby. Select a difficulty and choose **Begin descent** for a randomized 16-room hunt. The north-up map fills in as either hunter explores. Hold **Tab** or tap the map to expand it. Your arrow is red, your partner is blue, and question marks hide unexplored rooms. Chevrons point downhill. Follow the stairwells and branch off for the three seals. The crown appears when you find the boss gate and turns gold when it opens. A cracked violet rune hides an extra room.

Stairs lead between chambers. On entering a challenge room, the grates drop and the map shows locked passages in red. Complete the room’s rite and defeat the remaining enemies to reopen the exits. A partner can still enter from outside. Either hunter can advance the shared objective. Cleared rooms stay open for backtracking.

In the Archive and Veil of Bells, climb either end of the raised gallery for a firing line over the parapet. The lower lane gives you cover from the other side. Follow the bells or plates up the stairs when they light up. In Salt Sepulchre, carry the casket between the two burial terraces through the covered walk or around its columns. Watch the high ground in Thornwood Pines for riflemen.

Each floor deals twelve different rites. Walk beside the mourner through the pines, hold the graveyard circle, keep thralls off the rescue plates, or race between brass drains before time runs out. Stay by each pump to turn it, then shoot the blue sluice wheel to bless the flood. Shoot the glowing bell in sequence. In the chapel, stand on each violet rune to expose the witchlight. Follow the waypoint as each stage changes.

Approach each of the four plinths at an altar to compare effects. The green crossed blades always offer a cane sword relic. Press **E** or tap **Take** to commit to one for the team. Relics stack for this run. Try Rain of Salt with Frost Rosary, or save three vampire coins for the exchange. Recharging supply cases inside challenge rooms restore ammunition and gear. Shoot the exterior sun grilles to burn undead crossing the beam.

Clear all three keeper rooms to open the crown gate, defeat the lord through three phases and leave through the dawn arch.

## Hunter’s hideout

![Inside the St. Vesper chapter house](hideout.webp)

Choose **Enter hideout** to walk around the chapter house. Approach a station and face it, then press **E** (Stake / interact), click, or tap the prompt. On a phone, drag on the left to move and on the right to look.

- At the **table**, choose the grounds and difficulty under **Hunt**. Set your entry and trap sites under **Route**. Check drop odds and choose a bounty under **Rewards**.
- At the **armory**, drag to turn any of the five weapons. Preview either modification, select **View in loadout** and press **Equip primary** to carry it into the hunt. Choosing your current secondary swaps the two weapons.
- Use the **supply counter** to buy gear and the **talents** altar to spend points.
- Choose **St. Vesper Cathedral**, **Abbessberg Vault** or **Blackthorn Cemetery** at the plan table. Each has its own rites, escapes and records. Clear Nightmare on all three grounds to unlock **The Ninth Choir**. Both hunters need those clears in co-op. Defeat the Den Mother and extract through the narthex doors for a guaranteed Red bounty in your selected slot.
- In the den, shoot the three reliquaries from close range. After the first damage window, lure her strikes into the gold circles and dodge when the red mark locks. In the final phase, face her and time two pushes to reflect her gaze. Fire into her glowing heart whenever her ward breaks.
- Walk around the table to the **gate** to review your orders and deploy. You can also start at the table or use **Plan assault** directly from the title screen.

![Close-up of the Den Mother in the light of the rose window](docs/den-mother.webp)

### Two-player co-op

[View the hunter from three angles](docs/hunter-profile.webp) · [Inspect the face and armor](docs/hunter-detail.webp) · [Model and texture notes](HUNTER_ART.md)

Choose **Co-op → Host online** and share the one-use room code privately. The other hunter opens **Co-op**, enters the code and selects **Join**. Each device uses its own hunter. Once both hunters are ready, the host chooses **Plan assault** or **The Descent** and deploys. The host waits for both games to load.

Online play uses PeerJS Cloud for introductions and Google and Cloudflare STUN for direct WebRTC connections. Some networks block direct connections. There is no dedicated TURN relay. Create a fresh room if either hunter disconnects.

To play in two windows on one device, choose **Co-op → Play on one device → Open second window**. Keep both windows visible in the same browser profile. Keyboard and mouse input follows window focus. This mode gives the guest a separate saved copy of the hunter.

![Rifle on the armory bench with the suppressor option and ammunition details](armory.webp)

[Inspect the revolver’s rear cylinder, blued barrel and curved grip](revolver.webp) or [watch all five weapon models turn under studio lights](https://dcbz.github.io/last-light/arsenal.mp4).

The shotgun throws its hull when the pump comes back. The revolver holds spent brass until you swing out the cylinder to reload. A suppressor vents gas sideways. Sustained fire heats the air above the barrel when motion effects are on.

[Watch the hunter reload the rifle, revolver and shotgun](https://dcbz.github.io/last-light/gloves.mp4) in a six-second studio preview. The gloves use fine-grained black leather with raised seams, and the heavier coat sleeves have stitched cuffs and brass buckles.

## Between hunts

![Hunter’s base with a sample loadout and a stash of graded equipment](base.webp)

Open **Loadout** from the main menu, hideout menu or assault plan. Hover over an item to see its stats. Click or tap it for actions. Drag a weapon onto either weapon slot, or drop armor, a gadget or a trap into its matching slot. Drag an equipped upgrade back to an empty cell to use standard issue again.

Each piece has a permanent roll within its grade. Two blue rifles can play differently. Blood draw restores health on headshots, while Consecrated rewards soaking targets with holy water. Purple and Red pieces carry two traits. You can sell spares, temper each piece once to try for a higher base roll, or drag an item over a page arrow to move it between shelves.

You start with $300 and free issue gear. The **Shop** offers four White or Green pieces and restocks after a hunt. A $200 supply case can roll up to Blue. Extract for the rarest grades and hunt-exclusive traits. Select a drop on the results screen to inspect or equip that exact piece. Death risks each deployed upgrade separately. Spares stay safe. The [campaign plan](GAME_PLAN.md) lists stat ranges, traits, cash payouts and loss rates. Progress saves in this browser on this device.

**Gold seals** drop when you kill a guard on the three campaign grounds. The Ninth Choir has no guards. Target a weapon bounty there to earn Last Word on a Red weapon. Walk over a seal to collect it. The field map shows uncollected seals as gold rings. Either hunter can collect for the team. Escape to earn $20 per seal. Three or more also award one extra weapon with a signature power, in addition to normal drops and any bounty. Each hunter rolls their own weapon and traits. The ground determines the power.

| Ground | Weapon | Power |
| --- | --- | --- |
| St. Vesper | First Light | The first shot from a full magazine deals 35% more damage. |
| Abbessberg | Undertow | A headshot soaks the target for three seconds. |
| Blackthorn | Nightfall | Downing a vampire restores 12 HP. |
| The Ninth Choir | Last Word | A hand stake refills the held weapon from reserve. |

**Talents** survive death. Each escape pays 1–3 points depending on difficulty. Train each path to rank 3 at the altar or in **Stash & shop → Talents**. Then choose one permanent specialization per path and train it up to three more times.

| Path | Base effect per rank | First specialization | Second specialization |
| --- | --- | --- | --- |
| Quick hands | Reload 8% faster | Steady hands speeds up aimed reloads | Swift swaps shortens weapon changes |
| Fortitude | Heal 5 more HP on a hand stake | Vital strike adds healing and a shield | Bulwark reduces incoming damage |
| Iron will | Break holds 12% faster | Breakaway stuns a freed attacker longer | Second wind restores health after a hold |
| Deadeye | Deal 5% more headshot damage | Sharpshooter tightens aimed shots | Point blank increases damage within five metres |
| Scavenger | Carry 10% more reserve ammo | Field dressing heals on seal collection | Safeguard starts the hunt with a shield |

Consecutive escapes add a 10% cash bonus per prior escape, up to 40%. Death resets the chain.

**Marks of the long hunt** cost one point per rank. Nightmare escapes at St. Vesper, Abbessberg and Blackthorn unlock Salt routes, Warded steps and Powder discipline. Escapes from the Ninth Choir on any difficulty unlock Requiem drills, Loose grip and Last breath. Each button shows how many more clears the next rank needs.

## Choose a hunt

| Hunt | Lord’s chamber | Escape | Guaranteed haul | Optional bounty |
| --- | --- | --- | --- | --- |
| Vespers · Standard | Upper crypt | South doors | 2 Green or better | 3 hand stakes |
| Iron Choir · Veteran | Bell foundry | Bell tower | 3 Blue or better | 1 sunlight kill |
| Last Mass · Nightmare | Nave | Lower crypt | 4 Purple or better | 5 hand stakes |

Pick a loadout item under **Optional bounty**. Meet the condition and escape for an extra copy with a guaranteed hunt trait. Try armor for Last rites, which saves you from a fatal blow once per hunt. Veteran draws a pack at every rite. Extract on Veteran to unlock Nightmare, where the lord calls reinforcements at each phase change. Each ground unlocks on its own record — a Nightmare cleared under the cathedral is still sealed under the vault.

## Blackthorn Cemetery

| Lychgate | Yew walk |
| --- | --- |
| ![Moonlit path to the two mausoleums](docs/blackthorn-gate.webp) | ![Twisted yews above the western graves](docs/blackthorn-west.webp) |

Choose **Plan assault → Blackthorn Cemetery → Lychgate** for a view of both mausoleums. Blackthorn is open from the start. Pick up the blue lantern in the west graves to restore health and supplies. Shoot the marked seal in the east graves or the underground ossuary. A pair of hunters must break both seals.

Take the central stairs down to the crypt and hold the blue circle for five seconds. Follow the red light through the eastern arches to awaken **The Widow**. After the fight, use the stairs in the nest for a short route back to the surface.

| The crypt | The vampire nest |
| --- | --- |
| ![The blue vigil circle between candlelit tombs](docs/blackthorn-crypt.webp) | ![The beating heart above the coffins and hanging cocoons](docs/blackthorn-nest.webp) |

| Hunt | Escape | Optional bounty |
| --- | --- | --- |
| Night watch · Standard | Lychgate | 3 hand stakes |
| Blood moon · Veteran | East gate | 4 hand stakes |
| Last vigil · Nightmare | Yew walk | 5 hand stakes |

## Inside Abbessberg Vault

![The raised aisle leading to the altar beneath the rose window](docs/abbessberg-great.webp)

The **Abbessberg Vault** is a flooded abbey beneath St. Vesper. Start in the Great aisle for a clear view of the altar and rose window. The east arch near the altar leads straight to the salt cellar. Take the longer route through the burial gallery for cover. The tide hall connects to the cistern, so you can reach the bell without crossing the cellar.

Turn the sluice wheel to stun the packs, return the canoness to the cross by the south grate, or shoot both red sigils under the bell to open the light shaft. When **the Abbess** starts a flood, step outside the turquoise ring before it erupts. The three Vault hunts — Compline, Salt Matins and Drowned Prime — pay the same as their cathedral counterparts and keep their own fastest-escape records.

| The cistern | The Abbess’s flood |
| --- | --- |
| ![Two red sigils hang under the cistern bell](docs/abbessberg-cistern.webp) | ![A turquoise wave converges on the summoning circle in the cellar](docs/abbessberg-flood.webp) |

## Inside St. Vesper

![The foundry seal beneath a bronze bell between two burning kilns](docs/foundry.webp)

| The bell tower | The lower crypt |
| --- | --- |
| ![Three seals suspended around a bronze bell above the cloister](docs/tower.webp) | ![A ward surrounds the sarcophagus in the lower crypt](docs/lower-crypt.webp) |

[Walk from the cloister into the torchlit ossuary and back](https://dcbz.github.io/last-light/torchlight.mp4). This silent ten-second capture uses a scripted camera in the game. The courtyard stays bright through the doorway, while the pillars break up the firelight on the stone floor. Only sunlight through a breach burns vampires.

[Watch the storm roll in](https://dcbz.github.io/last-light/storm.mp4). This 10-second in-engine montage contains lightning flashes. It uses staged encounters, slowed attacks and the game's rain and thunder with the HUD hidden.

Rain falls through the broken roof and into the cloister. When lightning strikes, look for a moving shadow across the stone before the thunder reaches you. Lightning reveals vampires without burning them. **Settings → Lightning flashes** turns off the flashes while keeping rain and thunder. Flashes default to off when your device requests reduced motion.

[Watch the cathedral at dusk](https://dcbz.github.io/last-light/dusk.mp4). This 15-second tour uses scripted in-game camera moves, the original score and an empty map with the HUD hidden.

Start in the **Cloister** and look up past the yew for the moon. Walk around the font and face south to see the sun break through the clouds. Inside, mist settles between the pews and the rose window casts a pattern on the stone. The high window beams are decorative. Shoot the marked boards or cracked masonry to expose vampires to lethal sunlight.

## Faces of the coven

![Four close-ups of the coven showing amber, orange, blue and red irises and curved fangs](vampires.webp)

Watch the eyes as a vampire turns to search for you. The pupils shift with its glance, the lids narrow when it flinches, and the irises brighten as it strikes. These portraits use the game models with staged lighting and camera angles.

[Watch a vampire pause, look around and resume the chase](https://dcbz.github.io/last-light/stalking.mp4?v=2651ae8a4a11). This silent clip uses the in-game animation with a staged route, camera and lighting.

When two vampires give chase, the second can cut across your path. Watch the flanks as you strafe. Breaking sight behind a pillar stops them from predicting your next turn.

[Watch both claw attacks, a ceiling dive, the Cantor’s curse and a close-range stake](https://dcbz.github.io/last-light/finisher.mp4) in this 12-second in-engine preview. Enemy placements and aim are scripted. The preview has no HUD or audio.

## Sound

[Listen to Totentanz](https://dcbz.github.io/last-light/totentanz.mp3), the original 144 BPM score for St. Vesper. Pipe organ, choral synths and bells ride over a distorted bass line. The industrial drums build as enemies close in.

[Hear a vampire whisper from cover](https://dcbz.github.io/last-light/whisper-preview.mp3). In this ten-second stereo capture from the iPhone simulator, the voice comes from the right side of the nave. Listen for the bats after it moves.

[Hear a 22-second in-game encounter](https://dcbz.github.io/last-light/encounter.mp3) recorded in the iPhone simulator. Listen for the first dive from the right and a second attacker on the left.

Audio starts after your first tap or click. Use **Settings → Music volume** to change the score independently of weapons and voices. Headphones help you locate a vampire by its breathing. A short snarl warns of a claw strike, while a longer shriek gives you time to sidestep a dive. The score dips briefly during these warnings.

## The mission

Each deployment draws three of eleven rites and one of five lords. At least one rite takes you to the tower, lower crypt, labyrinth or foundry. Consecutive deployments change both your trio and your lord. Complete the gold diamonds in any order. Pause and open **Field map** to check the list.

The building’s landmarks stay in place. A new layout connects them for each hunt by sealing some arches and opening others. Read the amber partitions on the map. The labyrinth east of the ossuary has sixteen chambers with changing routes, loops and dead ends. The waypoint guides you through open passages. Check the path back before you commit to a dead end.

![A relic on its stand beyond the labyrinth arches](docs/labyrinth.webp)

<details>
<summary>Objective guide · contains spoilers</summary>

- **Lost relic** — Take the golden cross from the labyrinth lectern, escape the hunting pack and bring the cross back to the nave altar.
- **Marked guard** — Look for a floating red and gold crown above one patrol. Follow the moving marker and finish that vampire.
- **Sun sigils** — Shoot the two gold markings on the west shutters. Each opens a real beam you can use on the coven.
- **Blood chalice** — Approach the chalice in the north cloister. Kill six thralls after the offering starts. Move away if you need room to fight.
- **Nave bell** — Shoot the bronze bell above the shrine or pull its rope with the stake control. Ring it every ten seconds to stagger the nave guards.
- **Altar heart** — Destroy the ruby suspended over the altar. Watch the flanking doors for thralls.
- **Cloister font** — Stay beside the dead tree for three seconds or throw holy water at its roots. The font restores health, water and ammunition.
- **Ossuary cache** — Recover the blue vials on the central tomb. The bell, cache and font still work as optional aids on other assignments.
- **Bell foundry** — Reach the foundry through the ossuary or labyrinth and shoot the red seal below the largest bell. Save a trap for the trip back.
- **Bell tower** — Take the south cloister passage, turn east and climb the stairs. Shoot the three hanging seals while fighting off a pack.
- **Lower crypt** — Enter the dark tunnel at the north end of the ossuary, turn west and descend. Defend the blue circle for five seconds. Progress drains if you leave.

</details>

### Fighting the coven leader

<details>
<summary>Boss guide · contains spoilers</summary>

| The Leech | The Headsman |
| --- | --- |
| ![The Leech casting a green siphon](docs/leech.webp) | ![The Headsman sweeping the foundry with blades](docs/headsman.webp) |


[Watch the three original spell attacks](https://dcbz.github.io/last-light/coven.mp4) in a nine-second in-engine preview with staged cameras and the game’s score. The clip contains bright flashes.

Enter the marked chamber after the third rite. On Nightmare, follow the marker to any surviving guards first. When spectral wings open and the health bar turns gold, save your ammunition. Listen for the falling chime and watch the bar turn red. Land a fresh holy water splash before the thin casting bar fills to interrupt the spell. A pool left on the floor won’t do it.

- **The Cantor** calls up blood thorns under your feet. Sprint out of the glowing cracks. In the last phase he can mark three positions in succession.
- **The Widow** surrounds herself with a violet vortex. Stay more than three metres away and save a mine for the four, six or eight thralls she calls in.
- **The Warden** splits the floor with lightning. Sidestep the blue fault, then watch for the next strike running across your path.

- **The Leech** drains health to repair its current phase. Break the green tether by getting behind solid cover or more than thirteen metres away.
- **The Headsman** sweeps blades across the chamber. Crouch or slide before impact, or leave the sweep. Its reach increases from 5.6 to 7.2 metres over the fight.

</details>

At each break in the health bar, the boss sheds pins and holy water and tries to fly to a new flank. A spell already on the ground can still erupt. UV mines can wound the boss in the first two phases. In the final phase they can knock the boss down and a stake trap can finish the fight. You can also drive the boss into sunlight or stake it by hand.

When the boss falls, follow the escape marker. Run through the south doors on Standard or reach the golden seal on the designated landing on Veteran and Nightmare. The game records your fastest escape for each hunt on each ground, on this device; the results screen and the hunter’s base show the record for both grounds side by side.

## The thrall horde

[Watch and hear 60 thralls charge](https://dcbz.github.io/last-light/black-mass.mp4) in a staged encounter. The new masks have glowing eyes, metal trim and textured cloth. The amber shove breaks the front rank, followed by a blue holy water seal and a violet UV ward.

A bell and a rising orchestral chord warn you 2.6 seconds before a major wave. Listen for the answering cry even with Music volume set to zero. The running gets louder as more thralls close in, with individual steps panned toward nearby attackers. The drums ease off when you break up the pack.

[Watch an earlier version of the five thrall designs move and strike](https://dcbz.github.io/last-light/thrall-show.mp4) in a staged, six-second preview. Look for the linen mask, red hood, iron cage, plague beak and antlers. Each runner has its own stride, arm swing, bursts of speed, turns and swipe timing.

**Two body hits or one headshot** kill a thrall. A limb hit counts as a body hit. The first wound interrupts a swipe. A pellet counts as a hit, so two pellets from one shell can kill. Fanged vampires can recover from gunfire, so keep a stake ready.

**Between rites**, up to two extra vampires can track you through St. Vesper, Abbessberg and Blackthorn. These scouts don't carry gold seals. Only the seven original guards count toward the Nightmare ward. The vampire counter shows how many are alive.

**When you hear the horde warning**, find a clear firing lane. Small packs arrive every few seconds when the halls are quiet. About every half minute, groups pour in from hidden entrances until there are around 60 active thralls on desktop or 56 on mobile. A second hunter raises the target by 25%. Loud shots and moving into new areas can bring the next wave forward. Low health slows the attacks, and finishing a rite gives you a breather from roaming packs. The lord's own summons take over when the boss awakens. The Ninth Choir uses its own encounter from the start.

**Turquoise cartridges** mark stocked supply cases in the world and on the field map. Walk up when either reserve is at 75% or less, you have two or fewer flasks, your gadget is empty, or a trap has gone off. A case gives each weapon up to 65% of its base reserve, two holy water flasks, a gadget charge and a replacement for one spent trap. Each hunter gets a separate 28-second cooldown per case.

A thrall’s stride and the hit location affect how it falls. The newest 24 settled bodies stay on desktop and 12 on mobile. Older bodies leave the scene along with their collision shapes. You can move and shoot through a pile. [Watch an earlier combat demo](https://dcbz.github.io/last-light/horde.mp4) with scripted shots and the original thrall models.

The bell and font each wake two waves. Whichever you trigger first wakes four thralls followed by three more. The other wakes seven followed by four. Local gunfire shortens the gap. Between alarms, pairs drift through the wings. Unnoticed drifters fade into the dark. Before the final escape, break sight and move quietly to shake a pack. A stake jab can sweep up to three in front of you. A shove from melee range flattens one on its back until it hauls itself up about a second later; the third shove of the same runner folds it for good. Ring the bell again to stun the nave, or lead the pack into sunlight, a UV mine or the pool left by a flask of holy water.

When the boss dies, up to 33 more thralls rush in from the main halls. Reinforcements keep coming, up to 80 active thralls on desktop or 56 on handheld devices. The HUD switches to the live thrall count during extraction. A crowd in your path slows you down, so open a gap and sprint through. You can escape with enemies still alive.

## The ossuary

[Watch the nine-second in-game preview](https://dcbz.github.io/last-light/ossuary.mp4). It uses a scripted camera, the game’s score and three views of the new wing with the HUD hidden.

Choose **Ossuary** in the assault plan or take the east passage near the south end of the cloister. The three vaulted halls add 528 square metres. Follow the orange torch marks on the map to the northwest passage into the crypt. Two guards patrol opposite ends of the wing. Three more patrol the nave, one guards the cloister and one watches the crypt while the boss sleeps.

- Walk up to the blue vials on the central tomb for 45 health, a holy water refill, one gadget charge and extra ammunition once per run.
- Unalerted guards lose sight of a quiet player in the dark beyond 5.5 metres. Stepping into torchlight exposes you. Sprinting and gunshots still carry in the dark.
- Torch flames flicker and throw sparks. Only sunlight from a breach burns vampires.

## Routes and sunlight

[Watch a charge, an early shot and a timed breach](https://dcbz.github.io/last-light/daylight.mp4) in a silent in-game recording with scripted aim and starting positions.

Vampires shield their eyes and retreat from a nearby beam. They can run around its end, climb, or land in shade. Open a shutter early to steer them toward a trap. To burn one, shoot the panel as it runs past. You can cross sunlight safely.

| The cloister | The crypt | Burial niches |
| --- | --- | --- |
| ![The yew and stone arcades in the rain](docs/cloister.webp) | ![A vampire behind a tomb in the crypt](docs/crypt.webp) | ![A close view of skulls on the candlelit shelves](docs/charnel.webp) |

- Use the round nave columns for cover. Their bases are wider than their shafts, so you can fire past the edge of a plinth at shoulder height.
- Pass through an open blue-lit east door to reach the roofless cloister. Use its central stone font and arcades for cover.
- Go behind the altar through the amber-lit passages, or come in through the north end of the cloister to flank the crypt.
- In the west aisle, shoot the wooden shutters or glowing cracks. Sunlight reaches at most 6.83 metres and stops at masonry, tombs and other solid cover. The crypt and cloister stay dark even if you open all 63 panels.
- Pause and choose **Field map** to see your position, remaining vampires by area, armed traps and open beams. The planning screen has 30 trap sites.

![A Ravager winding up for a claw strike in the nave](docs/ambush.webp)

## Hunting the vampires

[See the new walk, faces and blood effects](https://dcbz.github.io/last-light/blood-hunt.mp4). This silent seven-second clip uses a staged camera, a live character rig and a slowed rifle hit with the HUD hidden.

Look for a heel strike and a push off the toes as a guard walks past. A bullet hit throws a short spray from a vampire or thrall. Wounds follow the vampire as it moves, and droplets leave marks on stone. New marks replace the oldest ones during a long fight.

Listen before you give chase. A guard may slip behind a screen or tomb, whisper from cover and circle around the last place it saw you. You can move quietly during that pause or set a trap on the way out. In an open aisle, watch for a sideways approach. Reloading in sight of a hunter can provoke a taunt and an immediate rush.

Voices track the vampire’s head as you turn. Footsteps come from the foot that touched the ground, and wingbeats follow the flock as it crosses the room. Walls muffle these sounds. A vampire above you can call down from the rafters. Only one vampire speaks at a time, and attack warnings interrupt dialogue. Toggle **Whisper subtitles** in Settings.

Watch the shoulders. A raised claw signals a downward rake. If the vampire dips one shoulder and draws its other hand back low, expect a rising hook. Back out of reach during the wind-up. The crowned Cantor lifts both arms when he calls down a curse.

[Watch an earlier version of the guards on patrol](https://dcbz.github.io/last-light/patrol.mp4). This ten-second preview uses the game’s patrols with a staged camera and the HUD hidden.

Seven guards walk separate routes through the nave, cloister, crypt and ossuary. They pause to pray, listen, examine their claws or scent the air. Listen for their footsteps behind cover and watch which way their heads turn. You can slip past a guard facing away, but within 2.65 metres it can spot you from any direction if it has a clear line of sight.

[Watch the rifle, shotgun and crossbow shoves](https://dcbz.github.io/last-light/shove.mp4). This silent eight-second clip uses staged encounters and slows each impact to one-third speed. The player braces the weapon across the vampire’s chest, with the support hand on the left and the stock on the right.

[Watch an earlier shove and an uphill slide](https://dcbz.github.io/last-light/stagger.mp4). This seven-second in-engine preview shows a staged encounter in first person, a half-speed side view of both enemies catching their balance, then a sprint from crouch into a slide up the tower steps.

Crouching lowers your view behind tombs. Press Sprint or push the stick fully forward to stand up and run. Enemies can hear a crouched footstep within 1.2 metres, a walking step within 3.5 metres and a sprint within 8 metres. Sliding makes a loud scrape. A slide carries you in your starting direction while you turn, aim or fire. Climbing steps drains slide speed. Sliding diagonally across the steps carries you farther than heading straight up. On a downhill staircase you keep sliding to the bottom. You stand automatically, then sprint if you keep moving or coast to a stop if you let go.

A lone shot usually draws one investigator. Keep firing and more guards join the hunt. Sprinting carries less far than a gunshot. Pulling the bell rope stuns the nave without giving away your position.

Vampires and thralls can chase you up and down both stairways. The bends break sight, but pursuers can still round the corner to check your last known position. You can shove an attacker back down the steps or stake a fallen vampire on the stairs.

After a swipe or missed dive, watch for a vampire pulling back into cover. Use that window to reload, set a trap or break sight. Walk away from the spot where you were last seen. Guards check that spot, sweep the area and return to patrol. The boss and the extraction horde keep pursuing you.

A hunter can sidestep your aim while its partner closes in. Keep track of any that scatter into bats. The flock evades gunfire until it reforms on the masonry or rafters. You can shoot a vampire while it crawls upside down or leaps between surfaces.

Flaring eyes, a shriek and an orange direction marker warn of a dive. The attacker commits to your position at the start of the warning. Sidestep, fire during the descent or stand by an armed UV trap and let it land there.

## Loadout and finishers

Use **Loadout** to pick a preset or change the primary weapon mod. Ambush, Ghost, Bulwark and Breakout set both weapons, the primary mod, gadget and trap type. **Route** has matching presets for the entry and trap sites. You can change either independently. Both are saved on this device.

The compact HUD shows your objective, health, ammunition and supplies. Pause and choose **Field map** for the full list of rites. Turn on **Settings → Detailed HUD and tips** to see the compass, enemy count, opening orders and extra guidance.

Press **Q** or tap the gadget beside **Water**. Choose one before deploying.

| Gadget | Charges | Use |
| --- | --- | --- |
| Blood lure | 2 | Draw nearby guards and thralls toward a trap for eight seconds. Shooting a guard breaks the distraction. |
| Echo lens | 3 | Track vampires within 18 metres through walls for ten seconds. |
| UV lantern | 1 | Protect a 3.5-metre circle for seven seconds. Stun guards, scatter bats and kill thralls. The boss resists. |
| Adrenaline | 2 | Recover 35 health and move 25% faster through crowds for five seconds. |

Choose two different weapons. Fit one mod to your primary at the armory or in the assault plan. The secondary keeps its standard configuration.

| Weapon | First mod | Second mod |
| --- | --- | --- |
| Rifle | Suppressor cuts hearing range to 7 m and damage by 20% | Drum holds 60 rounds with more recoil and a longer reload |
| Crossbow | Repeater fires three lighter bolts per load and loses its pin | Steel limbs hit 32% harder and reload more slowly |
| Shotgun | Silver slug replaces ten pellets with one precise shot | Choke tightens the pattern and limits capacity to four |
| Revolver | Magnum adds 20% damage at a slower pace | Fanning doubles fire rate with wider spread and 20% less damage |
| SMG | Silencer cuts hearing range to 6 m and damage by 15% | Brace improves accuracy and recoil at a slower rate of fire |

- The six-shot revolver rewards headshots. The SMG fires rapidly and loses damage beyond eight metres.
- The shotgun fires ten pellets and loses power beyond five metres. Silver bolts wound and briefly stagger vampires in the open. Line up a wall or ceiling within one metre behind the hit to pin a vampire for 3.6 seconds. Shooting up at a hanging vampire can pin it to its support. Breaking a panel releases a vampire pinned to it. Your selections are saved on this device.
- A **Shadow** dissolves into a black smoke trail and curves behind you. Listen for two sharp hisses and sidestep as the rasp rises. Its heavy claw strike locks direction at the first hiss. A bell or holy water can interrupt it.
- Shooting downs a vampire for eight seconds. Approach, face it and stake it to recover up to 15 health. Survivors rise with over half their health. Elders take more punishment and Ravagers strike harder. Wounded vampires look for cover, and pack members may rush you during a reload or finisher.
- Place three UV mines to knock down groups for five seconds, or take three stake traps to finish individual vampires at half health or less. You can carry any traps you leave off the map.
- Four flasks of holy water can interrupt bat flight. The splash hurts vampires and leaves a seven-second pool. Soaked guards move slowly, cannot turn into bats and take 60% more weapon damage. An unwarded boss takes 25% more weapon damage for 1.3 seconds after a splash and resists another splash for 3.25 seconds.
- When a vampire gets hold of you, tap or hold **Space** (your Shove binding) or the **Struggle** button. Each bite heals the attacker. A successful escape staggers it and briefly prevents another grab.
- Watch the vampire’s hands. One claw drawn back signals a wide amber sweep. Get behind the attacker or beyond four metres. Both hands overhead signal a blood quake that hits in every direction within 3.4 metres.
- Some guards channel a blood siphon between their palms. Sidestep the red lane, take cover, or interrupt with a headshot. Three pulses each target 7% of current health before modifiers, rounded up. Only health lost feeds the vampire. A ward can absorb the drain.
- Press **Space** or tap **Push** to shove enemies within 2.35 metres in every direction. The shove interrupts swipes and stops at solid cover. Enemies reel, backstep and brace before attacking again. Thralls stumble farther than vampires, and a full follow-through from melee range turns a stumble into a fall on their back. Three shoves of the same thrall kill it. The boss resists most of the push. Push again after 0.75 seconds to catch nearby thralls before their 0.86-second stagger ends.
- A stake jab can push back a standing attacker. Sunlight can kill a vampire even at full health.

## Cane sword

Both hunters carry a cane sword alongside their two firearms in campaign hunts and The Descent. Press **3** or cycle to it with **Swap**. Tap Fire for a quick thrust at the nearest enemy in reach. Hold for 0.32 seconds to commit to one heavy sweep across the enemies in front of you. Release and press again for another swing.

A thrust deals 60 base damage and a sweep deals 82 per target. Either kills a normal thrall in one hit. Nightmare thralls take two hits unless you have the matching damage relic. Aim at a nearby crystal, bell or sun grille to strike it with the blade.

In The Descent, each altar offers four choices. The green crossed blades mark the melee relic. Try Skewer to jab through a second enemy, pair Baptism with Frost rosary for extra damage against soaked guards, or take Silver guard to gain a ward when you block. Both hunters share the relics. Healing and wards earned with the blade go to the hunter who performed the action.

Hold **right mouse** to block attacks from the front. On touch, tap **Block**. Press Fire while guarding to shove in all directions. Move and press **Space** (or tap the **Dodge** button while moving) to dash about 2.3 metres. Walls stop a dodge. Standing still keeps the normal shove, and Space still breaks a grab.

## Shooting

The hit marker pulses on each shot that deals damage. White indicates a body or limb hit, gold a headshot, and red a vampire knockdown or thrall kill. A knockdown still needs a finisher.

Hip fire works best up close. The rifle climbs and pulls sideways as you hold the trigger. Watch the crosshair widen as you move or keep firing. Pause between bursts to let it settle. Aim down sights to steady the rifle or shotgun and tighten your grouping at range. The crossbow stays quiet, with a single silver bolt per reload. Each shot flashes with a fresh powder pattern: a white-hot core, gas jets from the crown and drifting sparks, with the shotgun throwing a wider fireball. Check your accuracy and headshots in the debrief.

In **Settings → Graphics quality**, choose **Balanced** or **High** for bloom around bright sources and volumetric light around lamps. Supported desktops also get HDR lighting and screen-space contact shadows. **Performance** skips those passes. It keeps the shafts of moonlight, stained glass projections and the roughness maps that control reflections on stone, metal and wet earth.

In Abbessberg, the floodwater reflects the vault, stained glass and moving figures on desktops with HDR render targets. All six rooms share a mirrored camera. **Balanced** limits the reflection to 576 pixels on its long side and reuses recent views between frames. **High** raises the limit to 960 pixels and refreshes more often. Phones, VR, **Performance** and desktops without floating-point render targets use rippling lamp reflections.

The vampire skin shader approximates subsurface scattering with softer light at the boundary of shadows and warm transmission through thin areas. Each face has separate masks for skin thickness, eye-socket occlusion and the wet highlight on the cornea.

Phones use lower-resolution textures and cache the building’s sunlight shadows. On phones and desktops, nearby torches cast moving shadows from the vampire’s animated joints. Each foot has its own contact shadow on the stairs. Both shadows disappear when the vampire turns into bats.

## Customize controls

Open **Controls** on the title or pause screen. Select an action, then press a key or mouse button. On a phone you can also choose the binding from a list. An occupied binding swaps the two actions. Escape cancels capture and remains available to pause. Changes take effect immediately and are saved in this browser. **Restore defaults** resets bindings, aim mode and sprint mode.

Under **Aim down sights**, choose **Hold** to aim until you release the control or **Toggle** to stay aimed until the next press. Desktop defaults to Hold and touch defaults to Toggle.

Under **Sprint**, **Hold** is the default. Choose **Toggle** to press Sprint once to run and again to walk. On touch, push the stick fully forward, ease back, then push fully forward again to switch off. Aiming temporarily slows you down. A slide keeps your sprint setting, including any change you make mid-slide. Pausing clears the active sprint.

## Play on a phone

Open the game link in a WebGL 2 browser. Portrait and landscape both work. Turn sideways for a wider view.

- Drag on the left to move. Push the stick farther forward to sprint.
- Tap **Crouch** below Push to move quietly. During a sprint, the button changes to **Slide**. Keep the stick forward to resume sprinting automatically. Tap **Rise** to end a slide early or **Stand** to leave a normal crouch.
- Drag on the right to look. Hold and drag **Fire** to steer while shooting.
- Tap **Aim** to toggle the sights by default, **Swap** to change weapons and **Reload** to reload.
- Tap blue circles on the map to pre-place traps. Use **Trap** in combat to deploy one on clear ground.
- Tap **Push** to make room for a reload or force enemies into a trap.
- Tap **Water** to throw a flask or **Stake** to finish a downed enemy. The Stake button lights up in reach.
- Tap **Ⅱ** to pause and change sensitivity, sound or graphics quality.

## Play locally

From this directory, run `python3 -m http.server 8031 --directory docs --bind 127.0.0.1` and open http://127.0.0.1:8031/ in a WebGL 2 browser. All assets are bundled. Default desktop controls are listed below.

- WASD to move and Shift to sprint
- C to toggle crouch, or C while sprinting to slide
- Mouse to look, left click to fire, right click to aim
- 1 and 2 for firearms, 3 for the cane sword, X or the mouse wheel to switch, R to reload
- E to stake or jab, G to throw holy water, F to deploy a trap, Q to use your gadget
- M to toggle fullscreen, P or Escape to pause
- Arrow keys to look, Space to shove

## WebXR assaults

Use **Settings → WebXR** to check availability. In a supported headset browser, select **Begin in VR** on the assault plan or at the hideout gate. The normal **Begin assault** button always launches flat play. Plan and equip on the browser screen before entering VR. The headset mode requires two tracked controllers and uses a right-handed layout.

[See the belt and reload positions](docs/vr-belt.webp) in a simulated headset view. Look down to find the labelled holsters. In **Settings → WebXR · VR controls**, choose smooth turning at 90°, 130° or 180° per second, or 30° snap turns. Your choice saves in this browser. If tracking is interrupted, center the stick before turning again. The first tracked pose sets your height. Crouch and lean physically.

| Control | Action |
| --- | --- |
| Left stick / click | Move / sprint |
| Right stick | Turn smoothly by default. Adjust stick tilt for finer turns, or select 30° snap turning. |
| Right trigger | Fire where the gun points. Rest your free left hand on the weapon and squeeze its grip to steady your aim with both hands; the barrel follows the line of your arms. Release to free the hand. |
| Right grip at right hip | Exchange the active and holstered weapons |
| Left grip at ammo pouch | Carry a magazine, bolt or shell to the loading ring. Repeat for each shotgun shell. |
| Left grip at belt, then left trigger | Draw and use holy water, a stake or the selected gadget. Release grip to stow. |
| Left hand thrust with the stake drawn | Pull your hand back and stab a fallen vampire. The left trigger still works. Turn **Motion stake thrust** off in Settings if you prefer buttons only. |
| A / X / B | Shove or struggle / place a trap / exit VR to the flat pause screen |

Losing controller tracking suspends combat. VR renders directly in stereo and leaves out the flat screen’s bloom pass and lightning flashes. Controller positions, comfort and performance still need a physical headset playtest.

## GitHub Pages

GitHub Pages serves the `docs/` directory on `main`. After changing JavaScript or CSS, run `node versions.mjs` to refresh the cache keys in `docs/index.html`. Commit that file with the changes and push to update the game. All game paths are relative to the project URL.

## Verification

Run `node verify-routes.mjs` to check the real navigation grid and geometry across 1,024 seeded layouts. Run `node verify-xr.mjs` to test simulated tracking, weapon handling, manual reloads, item use, smooth and snap turning, motion stake thrusts, two-handed weapon grips and session recovery.

Run `node verify-progression.mjs` for save migration, per-ground wins and the Nightmare gate (profile v5 folds legacy wins into St. Vesper), item rolls, bounty targeting, shop limits, tempering, death losses, inventory transfers, talent branches and specializations, and the consecutive-escape chain payout. The gameplay simulations cover all fifteen hunt and lord pairings, the foundry seal, extraction paths and equipment traits.

Run `node verify.mjs` and `node verify.mjs --phone` with a recent Node.js version. The harness uses the Three.js scene and gameplay simulation with a stub renderer. It checks that twenty grounds switches leave exactly one live input set and one animation loop, keeps at most one live WebGL context across 20 ground swaps (iOS caps contexts per page and errors instead of evicting), and runs a full Abbessberg hunt (wheel, canoness, sigils, shaft and the Abbess). It checks lightning timing, stereo weather samples, vampire shadow layers, world depth and weapon separation on both camera types, recoil at three frame rates, red-dot alignment, stereo audio envelopes, numeric Web Audio timing for all cues, interrupted audio and WebGL recovery, geometry, weapon switching, firing, reloading, both breach types, light avoidance, detours, timed breaches, light damage, trap placement, stalking, compatibility with cached swarm calls, interrupted pounces, four face variants, jaw motion, foot contact, stride timing and claw reach at 30, 60 and 120 Hz, landing poses, hit reactions, collapse, standing height, shoulder position, knee bend, wall and ceiling movement, airborne shots, dodging, intercepted dives, pursuit from each starting position, all 63 breaches at once, connected routes and trap sites, knockdowns, revival, stake finishers, loadout slots, shotgun spread, holy water, defeat and physical stake contact and camera framing, the ossuary’s alternate passages, shadow detection, one-use resupply, seven complete patrol circuits, idle gestures, directional detection, noise investigation, pursuit and disengagement, melee shoves, hit markers, staggered waves, randomized assignments, the two stairways, tomb defence, tower seals, weapon modifications, gadgets, five boss powers and a crossbow and stake escape. Both runs check one-hit thrall kills, directional impacts and falls at 30, 60 and 120 Hz, cover, crowd pressure, melee thrall topples with recovery and the three-shove finish, roaming drifters between alarms, area damage, the reinforcement limit, extraction and restart. The phone run also simulates multi-touch events, rotation, 20 control layouts and wall geometry restoration. Neither run exercises GPU rendering or physical touch hardware.



Both harnesses gate on `node versions.mjs --check`, which regenerates nothing and refuses a page carrying unresolved conflict markers, a second `main.js` module tag or a second importmap — the shipped page has to be one page, which no other check can see.
The Blackthorn tests walk both stairways, aim at the sloping floor, complete the rites and check all three escapes. The geometry checks cover column footprints, shots past the shafts, clearance through the vaults and stairs, solid burial niches and textured skulls. The pursuit tests require enemies to land a hit after taking each stairway in both directions. They also check crowded landings, shoves and stake finishers on slopes.

[Compare the Ravager’s original stance on the left with the current one on the right.](docs/posture.webp) Both models were rendered at the same distance from the in-game camera.

Run `node verify-coop.mjs` for the two-seat hunt: the shared hideout boundary (a joined table shows the roster and a second hero, a guest tab cannot deploy, silence clears the seat), host authority with inputs-only guests, per-seat loot rolls and credit assignment, dual-activator rites answering either seat, and the worded seat-loss and expulsion.

Run `node verify-endgame.mjs` for The Ninth Choir: the hall passes the same ground and connectivity gates as every building, its piers fall into the live collider list and bury what stood under them, the three wards require shots, baited strikes and timed reflections, extraction opens only at the narthex doors, and the whole hunt is driven frame by frame through the shipped game module, solo and with a second seat on the wire.

Run `node talent-sim.mjs` to play the campaign economically against the real progression functions — every hunt, both grounds, scripted death and escape mixes with chain streaks — and check nine balance claims about point income, specialization coverage and effective multipliers per build archetype. Exit code is the number of failed claims; `--json` dumps the tables.
Run `node verify-audio.mjs` to check loop synchronization, mix transitions, stereo calls, playback limits and missing-file fallback with a simulated Web Audio context.

## Art and software

The books, carved memorials, limestone, metal fittings and wax use original materials generated by [tools/bake-props.py](tools/bake-props.py). These include sRGB base color, tangent-space normals from height fields and linear packed maps with ambient occlusion in red, roughness in green and metalness in blue. The mobile sets use half the resolution on each axis. The game loads the baked WebP files directly.

To regenerate the sets, run `python3 tools/bake-props.py` from the repository root with NumPy and Pillow installed. The lettering uses Georgia on macOS. Set `PROP_SERIF` to a local TrueType serif font path to use another font.

The horde warning, war cry and running effects were generated for Last Light with Sound. The game mixes them with the score and positional footsteps in Web Audio.

The whispered dialogue uses 14 original lines in two synthetic voices, rendered offline with Kokoro 82M through kokoro-onnx. The sound design layers breath noise shaped by the speech, a lower double and short cathedral reflections. The game plays the finished audio locally.

The vampire growls combine pitch-shifted, layered recordings from [16 Monster Growls](https://opengameart.org/content/16-monster-growls) by [StarNinjas](https://opengameart.org/users/starninjas) and [Monster Sound Effects Pack](https://opengameart.org/content/monster-sound-effects-pack) by [Ogrebane](https://opengameart.org/users/ogrebane). Both packs are [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

The cover, dusk sky, stained-glass window, face and costume textures, thrall shrouds and tapestry were generated for Last Light. The architecture, cloister yew, weapons and animated enemies are constructed in code.

The yew uses the colour and normal maps from Poly Haven’s [Bark Willow](https://polyhaven.com/a/bark_willow). The crypt and ossuary use [Human Skull by Grab3D](https://grab3d.com/models/anatomy/human-skull/), simplified to 2,699 triangles up close and 469 at a distance, with surface detail baked into textures. Both sources are [CC0](https://creativecommons.org/publicdomain/zero/1.0/).

Run `uv run --with numpy --with pillow tools/bake-arsenal.py` to rebuild the weapon textures in `docs/assets/arm-*`. The baker projects a dense relief mesh onto each material tile, then outputs colour, tangent-space normals and packed occlusion, roughness and metalness. It also builds the flash atlas, smoke density and impact masks.

Bundled texture sets from Poly Haven are medieval_blocks_03, rough_block_wall, castle_wall_slates, wood_table_001, monastery_stone_floor, metal_plate_02, fabric_leather_02, quatrefoil_jacquard_fabric and belfast_sunset_puresky (CC0). Three.js and its geometry utilities use the MIT license. Anton and Barlow Condensed use the SIL Open Font License. License texts are in docs/assets.
