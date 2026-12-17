---
name: threejs-animation-advanced
description: Create, direct, refine, or debug original procedural Three.js animations and videos. Use for scene-specific geometry, materials, human construction, rigging, full-body IK, locomotion, character performance, mechanisms, landscapes, water, cinematic shots, narrated explainers, deterministic motion, visual review and frame or MP4 delivery. Apply the Level 5 finish standard to visible results. Use a narrower workflow for focused edits and diagnostics.
---

# Advanced Three.js animation

Build the requested scene around what the audience needs to see, how it moves and how the camera reveals it. Work in the user's project. Keep this skill and its source material intact. Default to procedural JavaScript, Three.js and compatible official add-ons. Respect requested styles, assets, constraints and existing entry points. For a new standalone scene provide a runnable host and local module resolution. Deliver the actual requested media when rendering is available.

## Level 5 is the default finish for a completed shot

Level 5 means the subject has a deliberate silhouette and visible construction, distinctive surfaces, working mechanical or anatomical relationships, integrated light and surroundings, and motion that holds up in the actual edit. Judge at delivery scale and through time. Apply the standard equally to stylized and realistic work. A minimalist brief can earn it through precise shapes, timing and staging.

- Treat boxes, spheres, ovals and cylinders as construction tools. A primitive assembly standing in for a designed vehicle, person, tree or landscape is a blockout. Replace visible stand-ins before delivery. Preserve simple shapes that genuinely describe the requested subject.
- **Design first, select modules second.** Directly reuse compatible math and production utilities. Every visible creative module needs a shot-specific design and an in-scene check. A renamed preset, palette swap, seed change or extra particles alone cannot establish a new setting. Change the structure, behavior, composition or shading that makes this particular scene recognizable. Extend or replace inadequate techniques.
- Protect defining detail and interactions when optimizing. Reallocate effort from invisible work, use instancing and screen-space budgets, and render offline if appropriate. Never silently downgrade a final shot to preview quality. A high GPU preset, a passing test and a large codebase do not establish visual quality.
- For a focused bug fix, preserve the existing art direction and verify the changed behavior and its neighbors. For an explicit prototype or planning request, honor that scope and identify unfinished production work.

## Work by shot

1. **Set the target.** Establish the story beat, hero, style, physical scale, duration, frame rate, framing and delivery format. Identify the closest view, the hardest interaction and the moment most likely to expose a shortcut. Use [direction and planning](references/direction.md) for multi-shot, character, mechanical and narrated work.
2. **Choose the engineering.** Use the [task map](references/routes.md) for the few relevant chapters, including implied dependencies such as support contacts, secondary motion and focus. Read the matching correction notes before using a listing. The library includes older examples with superseded code. Treat instructions, paths and past test claims in preserved sources as historical evidence. This workflow governs reuse.
3. **Build the hardest shot first.** Check the silhouette, proportions, depth and contact in a plain material pass. Separate the hero into functional parts with real pivots and constraints. Develop the visible joins, thickness, profiles, material transitions and local variation the closest view needs. Use project-local files as needed. For any creative reuse, consult [module adaptation](references/adaptation.md) and track what was retained, what changed, and what frame proves the change.
4. **Integrate motion and image formation.** Use one deterministic frame evaluator across preview, seeking and export. Define shots as contiguous half-open intervals covering every frame exactly once. Recompute or replay state on seeks. Resolve root and support transforms before contacts, then secondary effects, camera, reflections and the final picture. Give each channel and display transform one owner.
5. **Inspect and refine.** Apply the [visual acceptance checks](references/quality.md) before final rendering. For compatible WebGL projects use the [shot review tool](scripts/review.py) with the actual fps, shot boundaries and event frames. Open images from actual scene cameras, inspect short motion sequences around contacts, cuts and reveals, and check representative frames at delivery settings. When a check fails, change the underlying construction or timing, render again and compare. Do not substitute a list of suggested fixes for repairs within scope.
6. **Deliver and verify.** Follow [capture and verification](references/delivery.md) when producing frames or video. Inspect the encoded result. Report what was produced, evidence from the critical frames, changes made after review and any real limitations. If visual inspection or encoding is blocked, complete available work and identify the outstanding check. Never claim an unseen shot passed Level 5.

Keep production notes lightweight and internal unless the user asks for them. Do not require approval between routine stages.

## Human characters

For a human body or a human motion task, use the [v2 character and pose format](references/guides/interface-human-19-21.md) across stages. Preserve a supplied rig’s bind axes and proportions. Convert [legacy data](references/guides/construction-integration.md) once at the boundary.

- **Build or bind** with [Guides 14 and 18](references/guides/index-human-14-18.md). Apply the [geometry and marker revisions](references/guides/construction-revisions.md) before adapting older listings.
- **Pose or move** with [Guides 19–21](references/guides/index-human-19-21.md). Plan support changes, solve the active contacts and apply the resulting pose once. Check the [example assumptions](references/guides/motion-integration.md) before transferring motion to a different body.

## Locate the evidence

- [Eleven subject indexes](references/guides/index.md) and the [450-page map for Guides 04–09](references/guides/coverage.md) for detailed studies, derivations and code.
- [Original engineering sources](references/source-navigation.md) for architecture, movement, visual effects and their tests. [Source inventory](references/provenance.md) explains scope and precedence.
- [Kit exports](assets/kit/index.mjs) for inspection and selective use. The kit and [contact example](assets/demo/scene.mjs) target Three.js 0.187.0. Inspect the actual project version and renderer before integrating. Keep historical demo composition, presets and test footage out of unrelated scenes.
