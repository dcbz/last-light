# Last Light

**[Play Last Light on GitHub Pages](https://dcbz.github.io/last-light/)**

A single-player WebGL 2 cathedral assault. Plan your entry, position up to three UV traps and clear eight vampires. The west wall has 45 breakable shutter panels and 18 sections of cracked stone. Each breach creates a persistent band of lethal sunlight.

## Play on a phone

Open the game link in a WebGL 2 browser. Portrait and landscape both work. Turn sideways for a wider view.

- Drag on the left to move. Push the stick farther forward to sprint.
- Drag on the right to look. Hold and drag **Fire** to steer while shooting.
- Tap **Aim** to toggle the sights, **Swap** to change weapons and **Reload** to reload.
- Tap blue circles on the map to pre-place traps. Use **Trap** in combat to deploy one on clear ground.
- Tap **Ⅱ** to pause and change sensitivity, sound or graphics quality.

## Play locally

From this directory, run `python3 -m http.server 8031 --directory docs --bind 127.0.0.1` and open http://127.0.0.1:8031/ in a WebGL 2 browser. All assets are bundled. Desktop controls are listed below.

- WASD to move and Shift to sprint
- Mouse to look, left click to fire, right click to aim
- 1 for the rifle, 2 for the crossbow, R to reload
- F to deploy a UV trap, P or Escape to pause
- Arrow keys and Space also support looking and firing

## GitHub Pages

GitHub Pages serves the `docs/` directory on `main`. Push changes there to update the game. All game paths are relative to the project URL.

## Verification

Run `node verify.mjs` and `node verify.mjs --phone` with a recent Node.js version. The harness uses the Three.js scene and gameplay simulation with a stub renderer. It checks geometry, weapon switching, firing, reloading, both breach types, light damage, trap placement, pursuit from each starting position, defeat and a complete crossbow-only run. The phone run also simulates multi-touch events, rotation, 20 control layouts and wall geometry restoration. Neither run exercises GPU rendering or physical touch hardware.

## Art and software

The cover and stained-glass art were generated for Last Light. The 3D environment, weapons and animated enemies are constructed in code. Bundled texture sets from Poly Haven are medieval_blocks_03, rough_block_wall, castle_wall_slates and wood_table_001 (CC0). Three.js and its geometry utilities use the MIT license. Anton and Barlow Condensed use the SIL Open Font License. License texts are in docs/assets.
