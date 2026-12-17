# Level 5 acceptance and repair

[Workflow](../SKILL.md) · [Module adaptation](adaptation.md) · [Review and export](delivery.md)

Level 5 is the finish target for the requested style and shot. It is a judgment based on visible evidence. No automated score certifies it. Preserve user intent over decorative complexity.

| Stage | Visible result | Decision |
|---|---|---|
| 1 · Blockout | Volumes, rough scale, symbolic limbs or proxy props | Establish camera and timing. Replace visible proxies. |
| 2 · Structure | Recognizable assembly, hierarchy and pivots | Exercise the full motion and resolve proportion errors. |
| 3 · Construction | Designed silhouette, real depth, coherent joins, edge treatment and deformation | Inspect from the closest view under neutral light. |
| 4 · Integration | Distinct surfaces, plausible contact, shadows, reflections and coherent environment | Check direction, focus and the intended material response in context. |
| 5 · Finished motion | Defining construction and behavior survive close-ups, movement, cuts and capture. The audience can read the action. | Accept only after checking representative final images, transitions and the requested deliverable. |

A stylized design can be deliberately sparse. Preserve the style through proportion, controlled contours, negative space, expressive poses and light grouping. Judge background objects by their projections and effect on the shot. A hidden screw needs no geometry. A visible turning axle needs a believable attachment.

## Find failures before the expensive render

**Structure.** Inspect a plain material view with shadows and a second angle that exposes depth. Test the closest expected view at delivery scale. Check for disconnected limbs, intersecting panels, razor-thin edges, polygonal highlights, zero-thickness glass, pinching and floating details. Repair the profile, pivot or topology responsible. The [geometry checks](guides/04-geometry/validation.md) cover invalid buffers and mesh integrity.

**Materials and setting.** Evaluate the hero in neutral and final light. Watch a grazing highlight travel across its surfaces. Check map scale using a known dimension. Inspect contact shadows, texture repetition and seams. Compare a full frame and a detail crop. Verify the horizon, sky, shadows, reflective surfaces and weather imply one world. A color grade that hides missing surface response needs a material repair. Use [diagnosis](guides/05-materials/diagnosis.md) and [environment checks](guides/08-environments/diagnosis.md).

**Function and contact.** Observe the full motion at speed and step through acquisition, loaded contact and release. For each active interval, transform the effector into the support's frame and compare it with its stored anchor. Record maximum position and orientation error and its frame. Check bone lengths, joint limits, reach, pole stability and the clearance of the entire object. For rolling, compare signed surface travel to radius times angle over the same interval. Distinguish intended slip and soft deformation. Choose tolerances from object scale and how far the error projects in the closest shot. See [motion diagnostics](motion.md).

**Timeline.** Scan the full integer range for gaps, overlaps and out-of-bounds samples. Compare chronological, direct, shuffled and backward requests at the same frame. Check transforms, contact IDs, material uniforms, vegetation identities and phase, followed by visible pixels. Simulation needs seeded state and exact input history. TAA, trails and temporal effects need reset or deterministic warm-up at discontinuities. An intentionally history-dependent preview needs a separately verified export path. A pixel mismatch is a reason to investigate. Identify renderer noise separately from state drift.

**Edit and final image.** Inspect first, middle and last frames of each shot plus frames immediately around cuts, fast overlaps, contact changes, light changes and reveals. Play the full sequence or a representative moving preview at intended speed. Closely examine motion blur, focus breathing, flicker, ghost trails, edge crawl, abrupt changes of detail and unexpected dead time. Check the actual encoded file when video is requested. Use [camera diagnostics](guides/07-cinematography/diagnosis.md) and [temporal diagnostics](guides/09-rendering/diagnosis.md).

## Repair by cause

| Observation | Investigate and change | Evidence to repeat |
|---|---|---|
| Car reads as stacked boxes | Shape the body sections, wheel openings, glazing depth, fitted panels and working steering around a common wheelbase | Three-quarter clay view, side silhouette and closest turn |
| Person reads as beads on rods | Establish rib cage, pelvis and limb sections, connected contours, deliberate face and hands, deformation and support | Neutral pose, deepest bend, loaded foot and release |
| Trees look cloned | Change branch hierarchy and silhouette, use fields for cohorts and vary age, spacing and wind identity | Moving foreground pass and distant skyline |
| Water reads as a blue sheet | Match bed, waterline, reflection camera, flow, depth and contact disturbance to terrain | Low grazing angle, shore detail and a moving reflection |
| Shot resembles the stock example | Revisit the location, scale, spatial arrangement, motion and material response chosen for this brief | Same camera before and after, with grade disabled |
| Scene looks rich but action is unclear | Simplify competing detail, adjust value separation, staging, timing and sight lines | Silent playback and a reduced-size view |
| Performance collapses | Measure draw calls and target sizes. Reduce invisible work, share geometry, batch instances and bound capture queues | Same delivery frame, contact sample and motion segment after optimization |

## Decide whether to deliver

Track an observed defect, its frame or interval, the change made and the result of rendering the same view again. Recheck adjacent shots after changes to shared systems. Continue while a visible defect can be corrected in scope. When a real limitation remains, describe it precisely and keep the outcome marked partial or unverified. Never substitute camera distance, darkness, shallow focus or a skipped shot for missing hero construction. A user-requested preview can be delivered at its requested stage.
