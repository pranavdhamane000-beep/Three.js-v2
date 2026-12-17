# Adapt the implementation to the shot

[Workflow](../SKILL.md) · [Technical reading](routes.md) · [Visual checks](quality.md)

## Decide what survives reuse

For each visible system, start with a specific observation from the brief, a supplied reference, or the intended view. Identify the physical or artistic behavior worth keeping, the assumptions that conflict with this scene, the project-side changes needed and the frames that would expose a failure. Use these decisions to write the code. A short internal note per system is enough.

**Example.** In a lock chamber, a vertical wall and moving waterline define the shot. Keep the reflected camera and depth response. Derive the footprint and bed from the chamber, couple the boat to the level curve, restrict foam to disturbed areas and align the wall stain with the previous high water. Inspect before filling, at mid-rise, at equalization and on a backward seek. A moving blue plane intersecting a stationary boat fails even if the reflection is attractive.

Choose the smallest adequate change.

- **Use directly** for compatible deterministic math, file handling, tests, capture and encoding. Preserve units and contracts.
- **Adapt by composition** when project-specific fields, forms, lighting, timing and relationships can be expressed through parameters. Keep a correct algorithm intact. Place creative decisions in the shot's own code.
- **Extend locally** when defaults hard-code a recognizable shape, fixed scale, direction or effect. Work in a project copy with its relative imports. Keep shared sources untouched.
- **Replace** when the underlying representation cannot produce what the camera sees. Preserve applicable features and compare at matching resolution, time and framing. A feature can be omitted when the brief makes it irrelevant, such as ocean breakers in still pool water.

Before accepting reuse, imagine replacing the name of the requested location, season or subject. If everything still fits with only a tint or seed change, identify which distinctive geometry, placement, interactions or motion are missing.

## Module decisions

[Public exports](../assets/kit/index.mjs) · [Option reference](../assets/kit/README.md). Inspect the source of the chosen module first. These are WebGL-oriented implementations. Match the project's renderer family and port shader logic explicitly when necessary.

### Terrain, ground and excavation

- [Terrain](../assets/kit/terrain.mjs) takes a height function and a shade callback that writes the supplied color. Derive elevation, slope breaks, ridges and exposed strata from the landform and camera travel. Put mesh resolution at silhouettes and banks. Use the same elevation function for roots, wheels, rock seating and the water bed. Verify the sampled mesh agrees with the analytic surface where contact is tight.
- [Ground](../assets/kit/ground.mjs) edits one patch with feathered borders. Its default surrounding tiles assume a large, flat baseline. Derive patch extent, resolution, soil transition and tile layout from this site. Drive excavation by absolute time. The single height per XZ cannot represent overhangs, a tunnel or a vertical section. Build the newly exposed cross-section, rim thickness and separate walls where visible.
- [Grass texture](../assets/kit/grass-texture.mjs) supplies soil and turf detail. Calibrate repeat, grain, blade density, color and bump against a known object. Check grazing angles, repetition, cuts and the boundary between flat texture and foreground blades.
- [Meadow soil](../assets/kit/meadow-ground.mjs) and [terrain regions](../assets/kit/terrain-regions.mjs) distinguish a real opening from a surface mask. A path changes coverage and finish. A hole needs a cutout, inside surfaces and a visible edge. Keep cutout polygons disjoint and inside bounds. Use the returned terrain queries to keep props and plants on valid surfaces.

**Reject** floating details, repeating texture diamonds, visible tile seams and paths that ignore the grade.

### Vegetation, grass and wind

- [Vegetation](../assets/kit/vegetation.mjs) includes three broadleaf kinds and one conifer. Its mixed selection uses broadleaf kinds only. Derive the species mix, taper, crown silhouette, branch structure, leaf arrangement and spacing from the setting. For a close plant, extend the archetype with visible junctions and leaf structure. Use the [botanical guide](guides/08-environments/vegetation.md) when the four kinds cannot fit.
- The default near flag uses world Z. For a moving or rotated camera, compute detail from projected coverage along the shot and preserve stable identities. Check clearances along the entire camera path, including bends and crown radius. Use [fields](../assets/kit/fields.mjs) for named, seeded distribution tied to moisture, exposure, disturbance and slope.
- [Meadow assembly](../assets/kit/meadow-environment.mjs) and [curved blades](../assets/kit/anime-meadow-grass.mjs) are ingredients. Shape clumps, blade width, height, boundary breakup and negative space for the shot. Connect wind direction and gust timing to trees, grass and water. Keep roots anchored. Verify moving shadow deformation. Call the meadow updater once if it owns the trees.
- For an exposed ridge, favor sheltered pockets, broken crowns and coherent gusts. For a damp stream bank, follow the drainage field, transition between water and soil, and keep a clear path for action. Use distinct structures and rhythms.

**Reject** a uniform lawn under every biome, replicated silhouettes, swimming roots, popping detail and shadows detached from leaves.

### Sky, light and grade

- [Sky](../assets/kit/sky.mjs) generates a panorama and environment lighting. Choose sun direction from the subject and reveal, then fit its shadow volume to the action. Match horizon hue, cloud cover, glow, fog depth and exposure to the weather. Check shadow reach, reflected light and the sky together. A generated panorama alone does not provide evolving clouds or parallax through a cloud layer.
- [Outdoor lighting](../assets/kit/meadow-environment.mjs) offers sunset and midday starting values. Choose fill and atmosphere from subject contrast and distance. The exported midday name is `addmiddaylight`. Avoid stacking a second sky rig. A studio product may need neither.
- [Landscape lens](../assets/kit/landscape-lens.mjs) computes screen-space blur and grading for perspective cameras. Derive focus distance as the dot product of target minus camera world position with camera forward. Set near and far falloff by story depth. Check silhouette bleed, skin, highlights, foliage and sky both with and without grading. Preserve the intended palette. Resize the target with the drawing buffer. For a physically specified shot use the [optics guide](guides/09-rendering/optics.md).

**Reject** clipped whites, unrelated peach skies, an unmotivated rim on every object and blur concealing unfinished construction.

### Water, reflections and postprocessing

[Water](../assets/kit/water.mjs) builds a horizontal surface with analytic waves, depth-dependent shading, foam, sky and an oblique reflection pass. Supply `bounds`, `bedArea` in [minX, maxX, minZ, maxZ] order and a world-space bed elevation function. Use the light rig's sky, sun direction and sun color. Keep the reflection plane, displaced surface, level uniform and floating contacts in the same coordinate system.

| Situation | Drive the adaptation from | Inspect |
|---|---|---|
| Narrow river | Channel tangent, slope, depth, rock obstacles and downstream flow. Adapt the shader's fixed directional terms for bends. | Wave direction, foam at obstructions, shoreline continuity and reflection edges |
| Sheltered lake | Fetch, breeze, horizon, bottom visibility and a low wave amplitude | Reflection stability, contact at banks and lack of ocean-scale repeating bands |
| Lock or pool | Engineered boundaries, level curve, jets and wetted surfaces | Wall intersection, changing depth, reflected structures and the moving subject |
| Open sea | Visible wave length relative to subject, horizon movement and breaker regions | Scale at wide and low views, crest motion and distant aliasing |

The bed texture is baked at construction. Update or rebuild it if the bed changes. `setLevel(y)` changes the surface plane. The horizontal mirror approximation needs replacement or segmentation for significant drops. With a parented camera, use a world-space camera pose throughout the mirror calculation.

**One final picture.** Both `water.render` and `lens.render` draw the main scene. For combined work, split the reflection update from the main camera draw in a project-local copy of water. Keep the time, aspect, texture matrix, oblique clipping and hidden-water mirror pass. Restore visibility and the previous target and shadow state in a finally block. Render the visible scene once through the lens, with shadows current for that time. Resolve the display transform once and draw intentional overlays last. Verify a moving object's reflection and focus on the same frame. For shutter sampling, update reflected geometry for each sample and accumulate linear values before final grading.

### Timing, rigs and lifecycle

- [Timeline](../assets/kit/timeline.mjs) supports integer frames and beat windows. Its frame helper clamps and truncates. Validate real boundaries before calling it and evaluate fractional shutter times separately. Use the [IK demo](../assets/demo/scene.mjs) for its local anchor and reach logic. Redesign proportions, joint planes, rig, contacts, timing and visible surfaces for the subject. A test fixture is never the finished character.
- [Quality profiles](../assets/kit/quality.mjs) set reflection, shadow and sky budgets independently of delivery dimensions. Estimate visible pixel errors before changing a budget. Keep preview and final motion identical.
- [Lifecycle](../assets/kit/lifecycle.mjs) provides a renderer and traversal cleanup. Keep explicit ownership for shared textures, environment maps, render targets and shader uniforms. Release owners once. Verify resource counts stabilize across repeated builds.
- [Kit tests](../assets/kit/library.test.mjs) and [contact tests](../assets/demo/scene.test.mjs) demonstrate invariants. Write equivalent checks for the changed geometry, timing and interactions. Run [visual acceptance](quality.md) on the new scene.
