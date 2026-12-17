[All guides](../index.md)  /  [Object construction and geometry](index.md)

# Silhouette, screen error, wall thickness, asymmetry and dents

**Guide 04** · Corrected PDF 29–33 · Original pages 34–38 · [Page map](../coverage.md)

> **Correction check.** The original frame transport, knot vector, Surface Nets, displacement and segment-count examples have corrections. The audit also covers lamp profiles and mesh finalization. See [technical audit](audit.md) and [issue details](issues.md).

**Corresponding Appendix C studies**  
[Texel density, screen error and lamp profiles](study-density.md)

**Related topics**  
[04 · validation](validation.md) · [07 · framing](../07-cinematography/framing.md) · [07 · preview](../07-cinematography/preview.md)

---

## 9  From Brief to Object: Specification and Design Doctrine

This chapter is the modeling brain: how a verbal brief becomes a dimensioned, buildable specification; the professional order of shape construction; the screen-space mathematics that sets segment counts and LOD; the manufactured details (edge radii, wall thickness, threads, fasteners, clearances) with robust dependency-free constructions; organic construction from landmarks; and the decision of which imperfections deserve geometry, displacement or shading.

### 9.1 Deriving an object specification from a verbal brief

Turn the brief into seven explicit fields before any geometry exists. (1) Dimensions: every number the brief states, in metres, with a name; missing dimensions become explicit assumptions with cited or reasoned defaults ('assume M6 bolts - the most common desk-lamp pivot size'). (2) Landmarks: named points that other features attach to (shoulder pivot, elbow, shade neck). (3) Symmetry: mirror planes and revolve axes; symmetric parts get a mirror kernel (Section 7.6), revolved parts get profiles. (4) Cross-section plan: which sections change along which spine. (5) Nested parts and attachment: the part tree with each child's local frame origin and axis (Chapter 10.3). (6) Clearances: the gaps that make the object read as manufactured (Section 9.4). (7) Permitted motion: which joints articulate, their limits, and which geometry must therefore support posing (Section 9.5).

Resolving underdetermined dimensions: prefer, in order - a number stated in the brief; a measurement cited from a reference (real lamp standards for the worked example); an explicit assumption recorded in the params file. Revising proportions without breaking adjoining parts: make every derived quantity a function of the named parameters (arm length changes propagate to elbow position, neck position, cable control points and the tip-over check - Chapter 10.6 walks the full chain); never hardcode a coordinate that another part depends on.

#### Original Guide Page 35

> **VERIFIED CORRECTION — PAGES 35–36 (§9.3) &amp; PAGE 47 (§11.1) — CORRECTED SAGITTA SEGMENT COUNTS**

> Perspective sagitta tolerance is e_px = f_px \* r \* (1 - cos(pi/N)) / d . With distance d  properly included: Lamp shade ( d = 0.4 m ) requires N &gt;= 32  ( 64  at 60°  grazing), and Pear ( d = 0.15 m, r = 0.055 m ) requires N &gt;= 52  (not 33 ).

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 31 -->

### 9.2 Professional shape construction: silhouette first

Work from silhouette to primary volume to secondary forms to fine details, and judge each stage against the shot's camera, not against the mesh editor. The silhouette is the object's edge-on outline: choose it first because it survives every lighting. Primary volumes are the 3-5 masses that read at medium distance (base, two arms, shade for the lamp of Chapter 10) - pick their constructor per Section 5.1. Secondary forms are transitions and junctions: fillets, flares, the shade's rolled rim - these carry most of the realism and are where continuity choices matter. Fine details are fasteners, seams, cable, panel gaps - geometry when the camera comes close (Section 9.3), displacement or shading otherwise.

Continuity and patch transitions: positional continuity (G0) means surfaces meet; tangent continuity (G1) means reflections do not kink across the seam; curvature continuity (G2) means reflection lines flow smoothly - the standard a highlight-hung close-up needs on hero surfaces. Detect defects with reflection lines: stripe the object with a test pattern (an environment with vertical bars) and read the stripes - a cut is G0, a kink is G1, a wobble is a curvature break. Choose constructions accordingly: a lathe with a matched profile gives G1/G2 for free along the revolve direction; a loft between unlike sections needs explicit correspondence (Section 5.4) to stay G1; an implicit blend (Section 5.8) buys G2-looking transitions at the price of resolution. Revolved profile vs swept section vs boundary patch vs implicit blend vs cut, decided by curvature structure (revolve for one-axis curvature, patches for two independent axes, blends for three-axis smoothing), topology (cuts impose topology; blends remove it) and downstream use (deforming parts need loops, not blends).

### 9.3 Screen-space tolerance: from projected size to segment counts (A-F)

A - When. Every radialSegments / grid resolution decision; every LOD threshold. B - Inputs. Feature radius r (m), camera distance d (m), vertical fov, viewport height in pixels, and an allowable chord error in pixels. C - Derivation. The focal length in pixels is f = (H/2) / tan(fov/2); for fov 40 degrees and H = 1080, f = 1483.6 px. A world-space deviation e perpendicular to the view projects to e x f / d pixels (worst case, at silhouettes). A polygonal approximation of a circle of radius r with N radial segments has chord error (sagitta) e = r (1 - cos(pi/N)); solving e &lt;= e_max gives N &gt;= pi / acos(1 - e_max/r). Worked example (the lamp shade rim, r = 0.055 m, at a 0.4 m close-up, 1 px budget): e_max = 1/1483.6 = 6.7e-4 m, so N &gt;= pi / acos(1 - 0.01225) = 20.05 -&gt; 21 segments; a 2 px budget needs 15; choosing 32 gives e = 0.26 mm = 0.98 px - the hero number. At a 3 m whole-lamp shot the same rim is 27 px wide and N = 16 renders a 0.5 px error: the far LOD needs roughly half the segments of the close-up.

| N | Chord error (mm) | px at 0.4 m | px at 3.0 m |
| --- | --- | --- | --- |
| 12 | 1.86 | 6.9 | 0.92 |
| 16 | 1.06 | 3.9 | 0.52 |
| 24 | 0.47 | 1.75 | 0.23 |
| 32 | 0.26 | 0.98 | 0.13 |
| 48 | 0.12 | 0.44 | 0.06 |

Table 9-1. Rim r = 0.055 m: chosen N versus error in px at 0.4 m and 3.0 m (fov 40, 1080 px)

#### Original Guide Page 36

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 32 -->

Grazing views: a silhouette curve viewed at angle theta from its tangent plane projects as an ellipse whose curvature at the minor-axis end grows by 1/cos^2(theta), so edge-on passes amplify faceting: for silhouette-dominated grazing shots require e &lt;= e_max x cos^2(theta). The rim at 60 degrees then needs N &gt;= 41 (choose 48); the shade's rim roll, r = 3 mm, needs only N &gt;= 10 at 60 degrees and 19 at 75 - note the roll is a 180-degree arc, so it uses half the full-circle count. Stable detail during a moving shot: segment counts are per-geometry constants; a shot that transitions close-up to wide must either switch LOD at a cut (frame-exact, preferred) or use THREE.LOD with distance thresholds computed from the table - a smooth dolly across an un-switched threshold pops visibly. E - Errors: faceting visible only in dolly moves = threshold crossed mid-move; silhouette shimmer = N too low for a grazing pass; moire on specular rims = chord error under 0.5 px is wasted resolution, spend the budget on the roll and joints instead. F - Skill rule: budget for the closest camera distance that sees the feature, and add one quality tier when the shot list contains grazing passes.

### 9.4 Manufactured details: radii, walls, threads, fasteners, clearances (A-F)

A - What reads as manufactured: rounded edges (bevel/roll on every outer edge the camera sees), wall thickness at openings, parting seams, inset panels, fasteners at joints, gaskets where two materials meet, and clearances at every moving interface. B - The numbers (prop-scale starting points, tuned per shot): edge radius 0.5-2 mm on consumer-object edges; wall thickness 1-2 mm for plastic shells; sheet-metal roll radius 2-4 mm (the lamp rim uses 3 mm); M6 pivot bolts (6 mm shank) with a 6.4 mm drilled hole - a 0.4 mm diametral clearance; joint gap 0.2-0.5 mm visible as a shadow line; arm-to-shade clearance 1 mm. C - Why profiles beat booleans for all of these: a wall with thickness and a rolled rim is one lathe profile; a bolt hole is a profile hole; a gasket is a shallow torus. Each stays watertight by construction, needs no library, and survives every operator. D - The dependency-free constructions:

1. Wall thickness: in the profile, not as a shell modifier: outer contour down, 180-degree roll at the rim, inner contour up (Chapter 10.4 does exactly this with formulas). For extrusions, model the section as a Shape with holes instead of hollowing after the fact.

2. Rolled rim: replace the flat end edge with a semicircular arc of radius R_roll centered on the rim line; the inner wall departs at 2 x R_roll from the outer wall - thickness at the rim is 2 R_roll, which is exactly why rolled rims look robust.

3. Inset panels: shallow extrusion of a smaller Shape onto a face (depth 0.5-1 mm) merged as a separate region, or a shader-level inset via geometry-position-driven masks when the camera is far.

4. Seams and parting lines: a 0.2 mm groove as a profile interruption on revolved parts; on planar faces, a thin dark box merged into the mesh - cheap geometry that reads at any distance.

5. Fasteners: cylinder shank + 6-segment cylinder head (hex) + thin washer disc, grouped as one pivot assembly and instanced at joints (Chapter 10.5). Bolt threads are visible only in macro shots - if needed, a shallow helical ridge swept on the shank (one pitch, 6 segments) reads perfectly at 0.2 m and costs nothing.

6. Gaskets: a torus or extruded rubber-profile ring, slightly proud (0.3 mm) of the mating face, rougher material region.

#### Original Guide Page 37

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 33 -->

7. Clearances: keep joints from touching: bolt hole radius = bolt radius + 0.2 mm, arm end caps 0.4 mm from the mating arm face; the gap casts its own shadow and sells the assembly.

E - Robustness notes: short edges (shorter than the bevel width) are the classic bevel failure - shorten the bevel or re-profile; concave corners need radius half the convex one or they self-intersect; nearly coplanar surfaces z-fight - separate by at least 0.2 mm (the cap inset in Chapter 10.4 exists precisely for this) or delete one face. F - Skill rule: every gap you add must be constant under articulation - implement clearances in the joint frames, not in world coordinates.

### 9.5 Organic construction: landmarks, asymmetry and pose-ready topology (A-F)

A - When. Fruit, creature bodies, gnarled stems, driftwood - anything whose silhouette is statistical, not mechanical. B - Landmark-driven profiles: name the anatomical or botanical landmarks first (for a pear: crown shoulder, waist dip, base flare; for a creature: shoulder, ribcage, hip) and place them as profile control points with radii; interpolate smoothly between them - a Catmull-Rom through the landmark radii gives smoothly varying cross-sections with no manual token-tuning. C - Controlled asymmetry: real organics deviate a few percent, coherently. The recipe that works: (1) build the symmetric body by lathe or loft; (2) apply one low-frequency global deformation - a bend or a per-vertex radius modulation d(phi, y) = 1 + a x sin(phi + phi0) x w(y) with amplitude a = 0.03-0.08 and a smoothly varying window w(y) peaked at the part's character region; (3) small triplanar noise displacement (Listing 7-2) for skin; (4) one or two Taubin passes. One asymmetry decision per part - two competing deformations read as error, not character.

Topology around deforming joints: geometry that will articulate needs edge loops perpendicular to the bend axis concentrated at the joint (5-7 loops within one radius of the pivot), quads where possible, and no triangles spanning the crease - Loop subdivision and skinning both degrade on sliver triangles. A straight cylinder arm with 6 length segments bends into a hinge artifact; the same arm with 16 segments and loops at the elbow bends cleanly. Supporting later pose changes: keep the rest pose T-neutral (arms at zero angle), put joints at exact local origins (the pivot assembly of Chapter 10.5), and record per-part range limits in the params file so the motion volume can clamp without re-deriving. E - Errors: pinched elbows = segment count too low at the joint; tearing at seams after displacement = displacement not position-pure (Listing 7-2's triplanar sampling fixes it); lumpy asymmetry = two overlapping modulation patterns. F - Skill rule: asymmetry is authored in one deformation pass, never hand-moved vertex by vertex.

#### Original Guide Page 38

<!-- Guide 04 - Advanced Procedural Object Construction and Geometric Realism 34 -->

### 9.6 Dents, warp and manufacturing variation: geometry vs displacement vs shading

Allocate every imperfection to the cheapest channel that survives the closest camera. Geometry (real vertices) for anything that changes the silhouette or catches a shadow line: the dent on a hero prop's face in a close-up, the warped panel that must occlude. Displacement (position-pure, Listing 7-2) for surface bumps that must parallax correctly under motion but not change silhouette much: skin, knurling, minor dents in medium shots. Shading (normal maps from the same fields, roughness variation) for texture-scale wear: scratches, dust, fingerprints, edge grime. Decision rule with numbers: at the closest distance d, a feature of size h projects h x f / d pixels; if that exceeds about 4 px it needs geometry (a 25 mm dent at 0.4 m is 93 px); 1-4 px is displacement territory; under 1 px is shading. Locate variations in object space (sample fields at local position, seed per part), so variation stays attached through articulation - world-space sampling makes a dented arm swim when the elbow bends. Keep material chemistry (what rusted, what polished) in Guide 05 and which frames the wear appears in Guide 06; this volume stops at the allocation rule.

A final placement note that comes straight from the sources' evidence: vary with intent, not uniformly - the curvature-weighted random selector (Table 6-1) concentrates dents on edges and corners, where real handling damages objects; and 2-3 seeded variants of a repeating surface beat one high-detail stamp repeated (Guide 03's texture-decision table, retained here for geometry use).
