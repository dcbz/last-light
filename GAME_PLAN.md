# Last Light — Long-term game plan

The goal is a campaign of planned vampire hunts, playable solo or in co-op. St. Vesper Cathedral is the model for one mission. Each new level takes the hunters into a different building occupied by its own vampire coven.

## The mission loop

1. **Meet at the hideout.** Players start in a shared space where they can gather, choose the next mission and plan the assault together. The pre-mission gathering and planning in *Phasmophobia* is the reference for how this should feel.
2. **Plan and equip.** Study the building, difficulty, reward and escape route. Keep the objectives sealed until entry. Agree on an entry route and decide who brings which weapons, armor and tools.
3. **Assault the lair.** Hunt down every vampire in the coven and clear the mission’s objectives. Random objectives should give the team reasons to change its plan when revisiting a building.
4. **Score the mission.** The mission score determines the cash payout. Successful missions also award talent points.
5. **Prepare for the next level.** Return to the hideout, spend the earnings, develop each hunter’s talents and plan the next assault.

## Persistent progression

- **Equipment** — Hunters buy basic supplies and earn rare equipment through successful assaults. Individual traits let them build around the way they fight.
- **Talents** — Each player has a talent tree. Players spend points earned from successful missions to develop their hunter over time. Maxing a talent line at rank 3 unlocks a choice of two permanent specializations, each trainable to rank 3 of its own.

### Playable solo campaign

The chapter house is the home base. Inspect and equip weapons, visit the supply counter and talent altar, then choose a contract at the table. The gate shows your entry, equipment, target and escape route. All three hunts share St. Vesper’s grounds. The Iron Choir route leads into a bell foundry east of the ossuary.

| Hunt | Conditions and escape | Cash | Talent points | Drops and odds per piece |
| --- | --- | ---: | ---: | --- |
| Vespers · Standard | Hunt the lord in the upper crypt. Leave through the south doors. | 1× | 1 | 2 · Green 54%, Blue 34%, Purple 10%, Red 2% |
| Iron Choir · Veteran | Rites draw packs. Defeat the lord in the bell foundry and climb the tower. | 1.5× | 2 | 3 · Blue 65%, Purple 29%, Red 6% |
| Last Mass · Nightmare | Clear all seven guards. Survive reinforcements at each phase change in the nave and escape into the lower crypt. | 2× | 3 | 4 · Purple 80%, Red 20% |

Survive Veteran to unlock Nightmare. The table shows a generated route, the extraction point and your chosen bounty. Deploy to reveal the three rites. The lord is revealed at the summoning. The higher difficulties also increase enemy health, damage and boss casting speed.

A hunt scores 100 per vampire, 5 per thrall, 10 per headshot, 150 per rite, 400 for killing the lord and 500 for extracting. Escape pays a quarter of the score in dollars times the contract multiplier, plus a chain bonus that grows 10% per hunt escaped in a row, up to +40%; dying resets the chain. Death pays a twelfth of the score, with no multiplier, chain, talent points or drops. Round payouts down. Quick Hands, Fortitude and Iron Will each have three ranks for faster reloads, more healing from hand stakes and quicker escapes from bites. Training a line to rank 3 forces a permanent specialization choice: Steady hands or Swift swaps, Vital strike or Bulwark, Breakaway or Second wind. Specialization ranks cost one point each, up to three.

### Replayable hunts and VR

Each hunt reshuffles doorways between the original wings and carves routes through a sixteen-chamber labyrinth. Landmarks, stairs and trap sites remain fixed. The physical table, field map, enemies, collision, light and bullets use the same wall layout. Changing loadout or difficulty keeps the plan stable.

Eleven objectives include a moving guard, a relic to carry back, two sunlight breaches and a blood offering. Each trio includes a trip to the tower, lower crypt, foundry or labyrinth. Five lords can appear on any difficulty. The 130 valid trios give 650 possible trio and boss pairings. The next deployment excludes the last trio and the last lord.

WebXR assaults now support two tracked controllers with right-handed aiming, a belt of weapons and supplies, manual reloads, tool use, physical stake thrusts and two-handed weapon grips. Turning streams the right stick smoothly by default, with a snap option and speed steps in **Settings → WebXR · VR controls**. Planning stays on the browser screen. Physical headset testing, adjustable holster placement and left-handed controls are future work.

### Gear rolls and bounties

Every piece keeps its own roll, traits and stash location in this browser. Existing saves keep their cash, ranks, equipment and original bonuses. Identical spares become individual items. A hunter starts with $300 and free issue gear. Only the deployed primary, secondary, armor, gadget and trap risk loss. Each lost piece reverts to free issue.

| Grade | Weapon damage | Damage blocked | Gadget duration or UV knockdown | Stake trap kill threshold | Traits | Loss on death |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| White | +3–7% | 4–8% | +0.7–1.4 s | 52–54% HP | 0 | 15% |
| Green | +8–13% | 9–13% | +1.5–2.4 s | 55–57% HP | 1 | 20% |
| Blue | +14–20% | 14–19% | +2.5–3.6 s | 58–61% HP | 1 | 25% |
| Purple | +21–28% | 20–25% | +3.7–4.9 s | 62–65% HP | 2 | 30% |
| Red | +29–38% | 26–33% | +5.0–6.8 s | 66–70% HP | 2 | 35% |

The quartermaster offers four individual White ($100) or Green ($250) pieces per hunt. A $200 supply case yields White (52%), Green (38%) or Blue (10%). Purple and Red gear only come from successful hunts. Inspect a piece to compare it with your equipped roll. Sell a spare or pay to temper the base stat once, keeping the higher value and all traits.

The optional bounty adds one extra drop of the selected loadout model. Extract after three hand stakes on Standard, one sunlight kill on Veteran or five hand stakes on Nightmare. Each reward in a haul is a different model. Bounties guarantee the matching hunt trait, which can also roll on ordinary extraction drops.

| Target | Guaranteed bounty trait | Other possible traits |
| --- | --- | --- |
| Weapon | Requiem loads rounds from reserve when you down a vampire | Blood draw heals on headshots. Consecrated rewards soaking enemies first. |
| Armor | Last rites saves you from one fatal hit per hunt | Iron collar reduces bite damage. Reprisal grants a shield after staking. |
| Gadget | Reliquary replenishes charges through hand stakes | Field medic heals on activation. Overdrive speeds up reloads during use. |
| Trap | Holy spring restores spent holy water on activation | Tithe heals you. Vigil grants a shield. |

### Next campaign milestones

1. ~~Add a standalone level beyond St. Vesper with a distinct coven, objectives and extraction route. Let hunters choose the building at the hideout table.~~ Done: the Abbessberg Vault — a drowned nunnery's salt cellar in six rooms with its own sluice-wheel, canoness and bell-cote shaft rites, a new lord (the Abbess), three named hunts with their own arenas and escapes, a grounds selector at the plan table, per-ground record keys and a full per-instance teardown when the world is rebuilt. Remaining: a bespoke look for her duel arena dressing, and record/leaderboard surfacing per ground in the results list.
2. ~~Expand the three talent lines into branching specializations. Tune rewards and risk across consecutive levels.~~ Done: each line branches at rank 3 into two permanent specializations with their own three ranks, and consecutive escapes pay a growing chain bonus. Remaining: revisit the branch values after more playtesting, and consider a fourth talent line if point income outgrows the current three.
3. Add co-op planning and shared hunts with persistent player inventories and individual reward rolls.

## Endgame boss hunt

Dedicate one map to an exceptionally large and difficult boss fight. The encounter should be an epic payoff for the campaign. Balance it around hunters who have advanced deep into their talent trees and invested in expensive, high-tier gear. The team’s preparation at the hideout should matter as much here as it does on a regular coven hunt.

## Decisions still open

- How many players can join a co-op hunt?
- How should the solo payouts and case drops work for a co-op team?
- Which specializations should unlock after the initial three ranks? Answered for now: two branches per existing line, chosen at rank 3 and trainable to rank 3. Extra lines or deeper tiers are still open.
- What makes the endgame boss fight distinct, and how should its difficulty scale for solo hunters and teams?
