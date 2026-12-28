# Hunter model

The [turnaround](docs/hunter-profile.webp) and [portrait](docs/hunter-detail.webp) show the playable co-op model rendered in Three.js under studio lights. The hideout and each hunting ground use their own lighting and the game's film pass.

## Garments and motion

The pattern and 12-joint rig live in `docs/hunter-model.js`. The sleeve, trouser, shin, cuff and boot patterns each specify their own tension lines. Each line pairs a roll with a narrower valley. Closed panel seams share shading normals while retaining separate UVs. Vertex colors add local cavity shading and contact beneath the harness, shoulder plates and scarf.

The coat tails use four relative morph targets for alternating strides, trailing motion, turning and kneeling. Each target displaces the outer coat, facing and trim together below the belt and carries its own normal corrections. The rig drives the weights from distance travelled, yaw and the downed state. It doesn't simulate cloth collisions. Other garments follow their respective joints.

Two index ranges share one vertex buffer per batch. The desktop model draws about 339,000 triangles close up and 45,000 at distance. On mobile the respective counts are 173,000 and 34,000. Run `node verify-coop.mjs` to check the model, map bindings, detail levels, fixed waistband and pose transitions.

## Materials

`tools/bake-hunter.py` generates the grain, weave, metal and pore maps for `docs/hunter-surfaces.js`. Run `uv run --with numpy --with pillow tools/bake-hunter.py` from the repository root to regenerate them. Desktop tiles are 1024 square and mobile tiles are 384 square. Packed maps use red for ambient occlusion, green for roughness, blue for metalness and alpha for fine cavity. Skin uses the same approximate wrapped diffuse and transmission lighting as the vampires. The desktop reflection probe is a procedural HDR panorama.

## Face texture

The built-in imagegen tool generated the face using `docs/assets/safehouse.webp` as its identity reference. The WebP textures are `docs/assets/hunter-face.webp` and `docs/assets/mobile/hunter-face.webp`. The projection in `skin()` is fitted to this face's eye line, nose, lips and chin.

### Generation prompt

Reference image is the Last Light hunter in safehouse.webp. Produce a single square face albedo projection for this exact original dark fantasy game character. Extreme close crop, photorealistic frontal studio scan of his uncovered face from the very top of his forehead at top edge to the bottom of his chin just inside bottom edge. One face fills the frame. Both ears near left and right edge. Head held perfectly vertical, centered, no tilt, strict symmetry of perspective. No hood framing or costume in front of face. Neutral seamless dark grey backdrop. Preserve his lean, rugged masculine face, rectangular jaw, pale weathered skin, furrowed dark brows, deep set steel grey eyes looking straight ahead, straight nose, dark 3-day stubble and slight vertical healed cut on cheek, restrained grim expression with lips together. Highly resolved pores, individual stubble, natural fine lines around eyes, small skin tone variations. Soft even cross-polarized diffuse light from all directions, even exposure, neutral white balance. No specular highlights, no hard shadows, no side lighting, no dramatic grading, no beauty smoothing. No lettering, no interface, no watermark.
