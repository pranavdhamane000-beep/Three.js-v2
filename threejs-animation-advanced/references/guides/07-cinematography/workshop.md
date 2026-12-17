[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Workshop blocking, lens calculations, reveal and color script

**Guide 07** · Corrected PDF 30–33 · Original pages 35–41 · [Page map](../coverage.md)

> **Correction check.** Check sensor fit and shake decay against the audit. The workshop review identifies discrepancies between the shot sheets and the example scene. See [technical audit](audit.md).

**Corresponding Appendix C studies**  
[Workshop sequence and numerical checks](study-workshop.md)

**Original diagrams**  
[Figure 8.1 on p. 38](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=38) · [Figure 8.2 on p. 40](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=40) · [Figure 8.3 on p. 41](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=41)

**Related topics**  
[07 · workshop listing](workshop-listing.md) · [07 · continuity](continuity.md) · [07 · cuts](cuts.md)

---

## Chapter 8 Worked Example: The Workshop Sequence

This chapter directs an original 12-second, 30 fps sequence from a one-line brief through every stage of the volume: derivation (8.1), procedural set and actors (8.2), overhead plan and coordinates (8.3), five shot sheets with lens mathematics and motivated cuts (8.4), two compared reveal compositions (8.5), adaptation from 16:9 to 9:16 (8.6), the complete reference implementation (8.8), the color script (8.7), and a compact second example - a wordless product reveal (8.9). Every number shown was computed with the scripts summarized here; the listings are author-written for this volume, unexecuted, and labeled as such.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 33 -->

#### Original Guide Page 36

### 8.1 The brief and its derivation

Brief: "An adult enters a dim workshop, notices a desk lamp, and turns it on. About 12 seconds, 16:9, 30 fps. The mood should turn from cold and shut-in to warm and personal." Derivation, following Section 2.1: the audience question is "what changes when the light comes on?" - the sequence must end with the room perceptibly different, which motivates the bookend wide (S5). The subject of each beat: (1) the room and her arrival - one wide; (2) the noticing - a medium close-up whose whole content is a glance; (3) the decision made physical - a hand and a switch, the insert; (4) the consequence - the reveal shot where warm light claims the frame; (5) the changed world - the returning wide. POV policy: objective with one over-the-shoulder-flavored MCU; no POV inserts, keeping the observational archetype. Revealing actions: the glance (not a musical cue) carries "notices"; the click carries "decides"; her posture in the warm pool of light carries "this is hers now". Duration math: 360 frames total, distributed 84 / 108 / 72 / 48 / 48 across the five shots (2.80 / 3.60 / 2.40 / 1.60 / 1.60 s) - long-short-short pattern with the peak hold on the noticing beat, per the rhythm guidance of Section 7.2.

| Shot | Frames (half-open) | Length | Size / lens (FF-equiv) | Beat content |
| --- | --- | --- | --- | --- |
| S1 | \[0, 84) | 2.80 s | Wide, fovY 50 (25.7 mm) | Door opens; she crosses to the desk; settles; glance begins at f78-84 |
| S2 | \[84, 192) | 3.60 s | MCU, fovY 27.7 (48.7 mm) | The glance to the lamp (screen-right); decision registers |
| S3 | \[192, 264) | 2.40 s | Insert CU, fovY 15.8 (86.5 mm) | Hand enters; fingers find the switch; click at f216; light ramps 214-222 |
| S4 | \[264, 312) | 1.60 s | MS, fovY 39.7 (33.2 mm) | Reveal: warm key claims her face and the desk; cool edges remain |
| S5 | \[312, 360) | 1.60 s | Wide (same pose as S1) | Bookend: the same wide, now warm; she stays in the pool of light |

Table 8.1 - Sequence outline and shot lengths (computed: 84+108+72+48+48 = 360 frames = 12.00 s)

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 34 -->

#### Original Guide Page 37

### 8.2 Procedural set and actors

The set is a single room built from primitives, sized in metres with no imported assets: floor 8 x 6 m (x from -4 to 4, z from -3 to 3), walls 3 m high, a door opening on the west wall (x = -4, z from -0.55 to 0.55), a work desk against the east wall (top at y = 0.78, occupying x 2.8-3.6, z -1.2 to 1.2), a shelf on the north wall, clutter as a handful of boxes with varied roughness - enough geometry to catch light and produce silhouettes, not enough to fake detail. The desk lamp is the scene's protagonist prop: base at (3.0, 0.78, -0.55), arm to a shade at y ≈ 1.2, shade an open cone with an emissive inner material and a SpotLight parented inside it (the practical - the visible source and the light are the same object), aimed down-toward the desk chair region. The actor is a simple proxy - capsule body 1.75 m tall, eye line at 1.62 m, a head sphere and an arm chain crude enough to be honest about being a blocking stand-in, animated by lane keys only: walk from the door (-3.6, 0, 0) starting frame 6, arriving at (1.9, 0, -0.35) at frame 78 with a power2.inOut settle, head-turn keys 78-92 (the glance), right-arm reach 196-216, click at 216 (a 4-frame position pulse on the hand anchor). Body mechanics are deliberately minimal - Guide 06 owns realistic locomotion; blocking only needs readable position and gaze (Section 1.1).

BLOCKING ANIMATION MINIMUM A blocking actor needs exactly three authored behaviors: a path (position keys with easing), a gaze (head aim keys), and interaction poses (reach, click). Anything more is Guide 06 territory; anything less cannot carry the beats. The evaluator treats all three as lane channels with declared ownership (Section 1.5).

### 8.3 Overhead plan, coordinates and screen direction

The plan (Figure 8.1) is the single source of truth for space. Coordinates are world metres; the actor path runs door (-3.6, 0) to stop (1.9, -0.35) reaching (2.55, -0.5) at the click; the axis of action runs actor (1.9, -0.35) to lamp (3.0, -0.55). The five cameras are C1 (0.50, 1.65, 2.35) aiming (1.70, 1.15, 0.10) for S1/S5, C2 (0.60, 1.55, 0.75) aiming (2.30, 1.50, -0.45) for S2, C3 (2.30, 1.05, 0.30) aiming the switch (3.00, 0.85, -0.55) for S3, and C4 (0.60, 1.30, 1.60) aiming (2.45, 1.20, -0.45) for S4. Screen-direction verification (computed with the right-vector test of Section 3.1): the lamp projects screen-right in S1 (s = +0.841), S2 (+0.322) and S4 (+0.341); the actor's head sits screen-left in S2 (s = -0.149) and screen-left in S4 (s = -0.341) with the lamp right - preserving the geography every cut. Axis-side cross products for C1..C5 are +2.690, +0.950, +0.795, +1.885, +2.690 - all positive, all cameras on one side; no crossing occurs, and the only orientation reset is the weak-geography insert S3.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 35 -->

#### Original Guide Page 38

Figure 8.1 - Overhead blocking plan: room 8 x 6 m, door west, desk and lamp east, actor path door-to-desk, five camera setups with

approximate FOV wedges, and the actor-lamp axis. All cameras on the + side of the axis (computed).

### 8.4 Shot sheets: lens mathematics, focus, lighting, cuts

Each sheet states the full numeric contract of one shot. Lens derivations use fill = h / (2·D·tan(fovY/2)) (Section 3.1) and f = 12/tan(fovY/2) for the full-frame vertical equivalent (Section 3.2). Focus distances are camera-to-anchor distances; the renderer implements focus per Guide 09 (rack-focus uniforms), so this volume states intent and distance only. Lighting states reference the rig of Section 8.8.

| Field | Value |
| --- | --- |
| Camera | C1 = (0.50, 1.65, 2.35), aim (1.70, 1.15, 0.10), up (0,1,0), roll 0 |
| Lens | fovY 50° -&gt; tanY 0.4663, f(eq) 25.7 mm; near 0.1, far 50 |
| Fill check | D(door) 4.73 m -&gt; fill 0.397 (full body on entry); D(stop) 3.04 m -&gt; fill 0.617 (medium-full at settle) |
| Focus | Fixed at 3.6 m (mid-path); deep scene, no rack |
| Motion | Locked. The actor moves; the camera does not (observational default) |
| Lighting | Cool dim base: hemisphere 0.35, window streak DirectionalLight 0.8 from north-west; lamp off; fog 18-64 m color 0x2a3140 |
| Frames / beats | \[0, 84): door opens f6; walk 6-78 (power2.inOut keys); settle 78-84; glance begins f78 (head-turn lane 78-92) |
| Cut out | CUT at 84 on the onset of the glance (cut on action/glance, Section 7.2) |

Table 8.2 - Shot sheet S1 (establishing wide, static camera)

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 36 -->

#### Original Guide Page 39

| Field | Value |
| --- | --- |
| Camera | C2 = (0.60, 1.55, 0.75), aim (2.30, 1.50, -0.45), roll 0 |
| Lens | fovY 27.7° -&gt; tanY 0.2463, f(eq) 48.7 mm (computed for 0.52 m head+chest at fill 0.62, D 1.70 m) |
| Fill check | D(head) 1.70 m; head anchor NDC y within ±0.62 asserted per frame |
| Focus | Fixed 1.70 m on the eyes; background (lamp, wall) soft by depth |
| Motion | Locked; head-turn lane 84-92 completes the glance; micro breath (body bob amplitude 0.01 m) |
| Composition | Eyes on upper third; look room RIGHT toward lamp (head s = -0.149, lamp s = +0.322) |
| Lighting | As S1; at f140 a faint warm rim pre-empts the lamp (emissive 0 -&gt; 0.35 over 12 f) so the cut to S3 is not a light jump |
| Frames / beats | \[84, 192): glance completes 92; decision hold 92-170; hand begins to rise 170-192 |
| Cut out | CUT at 192 as the hand rises (match on action into S3) |

Table 8.3 - Shot sheet S2 (MCU, the noticing)

| Field | Value |
| --- | --- |
| Camera | C3 = (2.30, 1.05, 0.30), aim (3.00, 0.85, -0.55), roll 0 |
| Lens | fovY 15.8° -&gt; tanY 0.1387, f(eq) 86.5 mm (telephoto insert; 0.22 m subject region at fill 0.72, D 1.10 m) |
| Fill check | Switch region NDC asserted; near 0.1 fits D 1.10 m |
| Focus | Fixed 1.10 m; hand arrives into focus (no rack needed at this depth) |
| Motion | Locked. Hand enters screen-left (s = -0.72) at f196; click at f216 (4-frame pulse); retract 220-240 |
| Lighting | Cool base; lamp practical ramps 0 -&gt; 2.5 over f214-222 (9-frame ramp per Section 5.7); shade emissive 0 -&gt; 1.0; warm bounce rig armed (not yet visible) |
| Frames / beats | \[192, 264): reach 196-216; click 216; first warm spill reads from 218 |
| Cut out | CUT at 264 on the retract completion - geography reset (weak insert), Section 7.1 |

Table 8.4 - Shot sheet S3 (insert CU, the switch)

| Field | Value |
| --- | --- |
| Camera | C4 = (0.60, 1.30, 1.60), aim (2.45, 1.20, -0.45), roll 0; slightly below eye level |
| Lens | fovY 39.7° -&gt; tanY 0.3613, f(eq) 33.2 mm (waist-up 1.05 m subject at fill 0.62, D 2.34 m) |
| Fill check | Actor NDC x -0.34 (screen-left), lamp +0.34 (screen-right): layered profile with lamp foreground edge |
| Focus | Rack 2.6 -&gt; 2.34 m over f264-276 (lamp flare softens as face sharpens) |
| Motion | Very slow push-in 2.34 -&gt; 2.10 m over the shot (48 f), ease sine.inOut - the only camera move in the sequence |
| Lighting | Warm key = lamp practical at 2.5; cool window fill held at 0.8 (contrast preserved); bounce 0.5; fog warmed locally near desk |
| Frames / beats | \[264, 312): face turns into the light 264-274; hold; she leans in 300-312 |
| Cut out | CUT at 312 on the lean - back to the wide for the bookend |

Table 8.5 - Shot sheet S4 (the reveal, composition A)

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 37 -->

#### Original Guide Page 40

| Field | Value |
| --- | --- |
| Camera | C5 = C1 pose exactly (0.50, 1.65, 2.35), aim (1.70, 1.15, 0.10) - same lens fovY 50 |
| Fill check | Identical geometry contract as S1 (fill 0.617 at stop) |
| Focus | Fixed 3.6 m as S1 |
| Motion | Locked; hold to the end (no exit move - the changed state is the subject) |
| Lighting | Full warm state: lamp 2.5, warm bounce 0.5, cool fill retained at 0.8; fog unchanged - only the lamp and bounce differ from S1 |
| Frames / beats | \[312, 360): she settles into the light; head turns 2 deg toward the room (336-350); hold last 10 frames |
| End | frameCount 360; no transition after S5 |

Table 8.6 - Shot sheet S5 (bookend wide)

### 8.5 Two compositions for the reveal, compared

The reveal beat admits two defensible compositions, both fully specified; comparing them shows how composition encodes emotion (Figure 8.2). Composition A (chosen) - the layered medium shot from C4: actor profile screen-left, lamp shade flaring into the frame edge screen-right, cool window fill keeping the room visible behind her. Its effects: depth (three layers: flare, actor, room), context (the room stays in the story), and a warmth that spreads into the space rather than stopping at her skin - the beat "the room becomes hers" is staged by the light claiming real estate in frame. The cost: her expression is smaller; micro-emotion is partially delegated to posture. Composition B (rejected) - the frontal close-up from C4b (2.90, 1.50, 0.55), fovY 22.9°, f(eq) 59.2 mm, face filling the frame lit warmly with the lamp unseen. Its effects: maximum emotional legibility (every facial signal is on screen), intimacy, and a cleaner "she feels warm" beat; the cost: the room disappears from the story, the lamp is felt but not seen (its motivating presence is lost), and the jump from S3's telephoto insert (86.5 mm) to B's 59.2 mm is a smaller lens change - flatter contrast in shot grammar. For the observational archetype and the stated brief ("mood turns warm"), A wins: the sequence's question is about the room. B is the right answer for a character-first brief (a reaction or an ad about comfort) - the choice is the archetype's, made explicit (Section 2.4).

Figure 8.2 - Reveal comparison, schematic frames. A layers flare &gt; actor &gt; cool room (context wins); B isolates the face (emotion wins).

The chosen composition encodes the brief: the room changes, not just the person.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 38 -->

#### Original Guide Page 41

### 8.6 Adapting the sequence from 16:9 to 9:16

Vertical reframing is re-derivation, not cropping after the fact - aspect enters the fill equations through tanX = aspect·tanY (Section 3.4), so every horizontal contract changes. For S1: at fovY 50° the 16:9 frame is 79.3° wide (5.04 m of visible width at the stop distance 3.04 m); at aspect 9:16 the same fovY yields fovX 29.4° and only 1.59 m of visible width - the actor alone nearly fills it and the door-to-desk geography cannot fit. The vertical version pulls the camera back to 5.72 m (3.0 m of width) where the actor fills 0.328 - a full-to-long shot; the room reads taller and the path is preserved, at the cost of the medium intimacy at settle. Alternative strategy for S1: re-stage the blocking toward the camera (walk diagonally in depth) so width needs drop - vertical favors toward-camera motion over lateral motion. S4 in 9:16 keeps fovY 39.7° and shifts the aim so the lamp stays in the right edge (visible width at the actor is 0.95 m; the frame is dominated by her, with the flare cropped to a hint) - plus the platform overlay margins: keep text and critical action out of roughly the top 14% and bottom 35% of a 9:16 frame (Meta's Reels guidance \[47\]; treat as approximate convention, and verify the target platform's current spec). S2/S3 need almost no change (their subjects are vertical and centered by thirds), which is the general rule: vertical adaptation is free for tight shots, expensive for wides.

VERTICAL DECISION RULE For each shot compute w = 2·D·(9/16)·tan(fovY/2). If the blocking fits inside w with its look room, keep the pose; otherwise, in order: pull back D (loses fill), rotate blocking toward camera (keeps fill), or re-author the shot (last resort). Never solve vertical by stretching fovY alone - it changes the lens character of every shot.

### 8.7 Color script

The color script (Figure 8.3) compresses the sequence's emotional arc into five swatches: cool slate dim (S1), cooler with the first warm rim hint (S2), near-dark with a warm spark at the click (S3), amber-dominant with cool edges (S4), warm settle bookend (S5). The transitions are motivated twice over - physically by the practical and bounce lights, and narratively by the beats - which is what makes the arc legible rather than decorative (Pixar-in-a-Box uses exactly this exercise for reading palette against story \[43\]).

Figure 8.3 - Color script of the five shots (schematic swatches): the arc runs cool and closed to warm and held, with the turn physically

motivated at f216.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 39 -->
