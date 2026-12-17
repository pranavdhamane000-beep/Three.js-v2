[All guides](../index.md)  /  [Cinematography and direction](index.md)

# Intent, blocking, shot size, headroom and framing choices

**Guide 07** · Corrected PDF 7–10 · Original pages 8–12 · [Page map](../coverage.md)

> Original examples may contain superseded steps. See [technical audit](audit.md).

**Original diagrams**  
[Figure 2.1 on p. 9](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=9) · [Figure 2.2 on p. 10](../../corrected-research-guides/.working/07-cinematography-and-direction-complete.pdf#page=10)

**Related topics**  
[06 · face](../06-motion/face.md) · [06 · interpolation](../06-motion/interpolation.md) · [07 · continuity](continuity.md)

---

## Chapter 2 From Brief to Shot List

Direction begins before any camera exists. The brief - one paragraph of natural language - contains more than enough to over-build a scene and not enough to guarantee the audience sees anything in particular. This chapter is the discipline that stands between the two: extract intent, choose staging, and emit a shot list whose every entry a camera evaluator can reproduce. The output of this chapter is the input to Chapters 3 through 5, which give each entry its numbers.

### 2.1 Parsing the brief: the four questions

Every brief is translated into four written questions before any shot is designed. Whose story is this - what does the audience wonder? A sequence holds attention only while a question is open; the director stages, frames and cuts to open it, tension it, and answer it. What is the subject of each beat? A beat is the smallest unit of dramatic meaning ("the workshop is dark and cluttered", "she notices the lamp", "light changes how she feels about the room"); each beat will own exactly one shot or one deliberate group of shots. From whose point of view? Objective, over-the-shoulder, POV and reaction framing change what the audience knows versus what it merely watches. What action reveals the truth? Film shows rather than tells: the beat "she decides to stay" is stronger as her hand turning the lamp off again than as any facial expression. These four answers - audience question, beat list, POV policy, revealing action - are the contract the rest of the pipeline implements; Section 8.1 shows the full derivation for the workshop brief.

Handle an underspecified brief by deciding and recording, not by asking. When the brief says only "show the workshop scene", choose the missing variables with defaults an expert would accept and mark them as choices: subject (the person and the lamp), audience question ("will she find the light?"), tone (observational, warm ending), aspect 16:9 at 30 fps, 12 seconds. Every default lands in the shot descriptor of Section 2.5 where the user can veto it; nothing waits on a question nobody can answer.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 6 -->

#### Original Guide Page 9

### 2.2 Staging and blocking: arranging meaning in space

Staging is where things and people are; blocking is how they move through the shot - theatre terms that film inherited and 3D scene graphs literalize. Blocking is authored before lenses: an actor who walks from door to desk across a static wide shot tells the audience "this room is her world now" without a single cut. The blocking plan is a top-view diagram with coordinates, an actor path, and timing marks (Figure 8.1 shows the workshop plan): positions in metres, directions as compass-like screen-left/right, and the frames at which motion starts and settles. In a scene graph the blocking lives as authored keyframes or lane keys on the actor root - never as physics results the evaluator cannot replay (Section 1.5).

Visual hierarchy decides what the eye lands on first, second, third. The classical controls, in rough order of strength, are: contrast (the brightest, sharpest or most saturated element wins), motion (the moving element wins over still ones), silhouette (a readable outline survives even in near-darkness - which is why the workshop key light rims her shoulder line), and leading lines - edges that point at the subject, like the workbench edge converging on the lamp. Negative space is the deliberate emptiness around a subject: crowded frames read as busy, generous emptiness reads as isolation or calm. Layering places foreground, midground and background elements at different depths so the frame has dimension; a foreground object (the lamp shade flaring into lens) adds depth and intimacy at once \[44\]. These are conventions that steer attention, not laws: Section 2.4 gives the cases where breaking each one is the better choice.

### 2.3 Shot sizes, headroom and framing conventions

Shot size is the standard grammar for "how much of the world is in frame". The taxonomy below follows the body-landmark definitions of the standard references \[30\]: extreme long shot (environment dominates), long/full shot (subject fully visible), medium (waist up), medium close-up (chest up), close-up (face), extreme close-up (detail - eyes only). Two quantitative handles make the grammar numeric and testable. Subject fill: the fraction of frame height the subject occupies, computed exactly in Section 3.1 (fill = h / (2·D·tan(fovY/2))). Eyes line: in people framing, the eyes sit about one third of the way down from the top of frame \[31\]; headroom is the space above the head (tight in close-ups, may crop in extreme close-ups) and look room (lead room) is the space in front of a gaze or movement direction, placed by putting the subject on the opposite third \[31\]. The 2014 empirical study cited by the rule-of-thirds literature found the rule plays only a minor role in image quality \[32\] - treat thirds as a strong default, not a score.

Figure 2.1 - The shot-size strip with schematic subject fills. The fills are starting points, expressed in the fill metric of Section 3.1, so a

"medium shot" can be specified as fill 0.45-0.55 for a 1.75 m subject.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 7 -->

#### Original Guide Page 10

Figure 2.2 - Framing conventions made geometric: eyes near the upper-third line, look room in the gaze direction, subject off center.

Frame B shows the static alternative and why it usually loses.

### 2.4 When to stay, cut, reframe or leave frame

The directorial unit is not the shot but the beat; camera decisions follow from beat changes. Stay in the shot while the beat is unbroken and something in frame still changes - a reveal completing, an approach finishing, a reaction registering. Cutting early wastes the read the audience was promised. Cut when the beat changes, when a new piece of information has its own geometry (the switch, her face), or when a shot has held long enough that it reads as neglect; the perceptual basis is the Kuleshov effect - meaning arises between shots, not within one \[34\] - and Walter Murch's priority order for cuts: emotion 51%, story 23%, rhythm 10%, eye-trace 7%, the two-dimensional plane of screen 5%, the three-dimensional space of action 4% \[35\]. Reframe inside the shot (pan, dolly, rack focus) when the new information is spatially connected to the current frame and the move itself carries meaning (Chapter 4.1); a move takes frames - budget 24-48 for a readable reframe at 30 fps. Let the subject leave frame when the story moves elsewhere or when exit and absence are the point; a subject leaving with the camera holding is one of the cheapest "time passing" devices. Rhythm conventions give starting durations: sequence ASL (average shot length) studies of narrative film range roughly 3-7 s, with action material cutting roughly twice as fast as dialogue \[36\]; the workshop sequence of Chapter 8 deliberately uses 1.6-3.6 s shots.

Three archetypes show how the same rules produce different shot lists. Product visualization (Section 8.9): the subject is an object; beats are shape, material, use; the camera moves are slow arcs and push-ins with shallow depth of field; screen direction barely matters but silhouette and specular placement dominate. Observational filmmaking (the workshop sequence): locked or slightly moving cameras, cuts on glances and actions, screen direction and eyeline continuity carrying the geography (Chapter 7); the audience infers emotion from behavior. Narrative action: shorter shots, entering and exiting mid-motion, handheld or fast dolly for urgency, crossing the axis deliberately only to disorient (Section 7.1). The archetype sets the default camera energy; the beat list overrides it scene by scene.

### 2.5 The shot descriptor

The shot list is data, not prose - the format below is the volume's canonical interface between direction (this chapter) and evaluation (Chapters 3-4). Every field carries its unit or convention; the evaluator of Section 8.8 consumes this structure directly.

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 8 -->

#### Original Guide Page 11

shot-descriptor (schema; author-written)

````js
// One entry per shot. Frame ranges are half-open: the shot owns [start, end).
const shot = {
  id: 'S2',                     // stable identifier, used in logs and sheets
  start: 84, end: 192,          // integer frames, global timeline
  width: 1920, height: 1080,    // output pixels; aspect = width / height
  fps: 30, seed: 7,             // time = frame / fps; streams keyed by shot id
  camera: {                     // pose OR track; never both unresolved
    pose:  { pos: [0.60, 1.55, 0.75], aim: [2.30, 1.50, -0.45],
             up: [0, 1, 0], rollDeg: 0 },       // metres, degrees, Y-up
    track: null,                // optional { path, targetPath, easing, rollCurve }
    fovYDeg: 27.7,              // vertical fov, degrees (three.js convention)
    near: 0.1, far: 50 },       // metres; must contain subject and backdrop
  subject: { anchor: 'actor.head', anchorPoint: [1.9, 1.55, -0.35],
             fillTarget: 0.62,   // fraction of frame height, Section 3.1
             framePolicy: 'keep' },  // keep | letLeave | reframe
  focus: { mode: 'fixed', distM: 1.70 },        // fixed | rack {fromM,toM,frames}
  motion: { kind: 'static' },   // static | dolly | arc | handheld | follow
  light: { intent: 'cool ambient; lamp rim enters at f140',
           events: [ { frame: 140, ramp: 12, channel: 'lampEmissive', to: 0.35 } ] },
  transitionOut: { kind: 'cut', at: 192 },      // cut | dissolve {frames} | move
  note: 'MCU; head screen-left with look room right; eyeline to lamp screen-right.',
};
````

Field notes: fillTarget and fovYDeg are related by the Section 3.1 equation - author one and compute the other, never guess both independently. framePolicy declares what happens when the subject would leave frame: "keep" re-aims or dollies, "letLeave" holds the camera (a deliberate device), "reframe" cuts to a new size. Light events use frame predicates, not callbacks, so seeking works (G02 B.7 | att. p.16).

### 2.6 Decision rules from problem to change

Agents need conditional rules that connect an observed framing or narrative problem to a concrete change. The table is the seed of that skill; Section 9.1 extends it from symptoms to fixes. Each rule is written as condition, action, and the reason it works.

| Condition (observed or intended) | Action | Why it works |
| --- | --- | --- |
| Audience must learn the space | Open with wide/establishing shot, hold &gt;= 2 s before first cut | A mental map forms before details matter; cuts before 2 s starve the map (Section 7.2) |
| Beat changes to a new subject | Cut; new shot sizes per Table 2 grammar | Kuleshov: meaning across shots; Murch: story before rhythm |
| Subject discovered (not known) | Reveal with reframe inside one shot, not a cut | The move is the discovery; a cut would skip the tension the beat needs |
| New info is spatially separate | Cut on action or glance | Motion bridges the geography gap; cutting on stillness reads as jump |
| Subject too small / too tight | Recompute fill with Section 3.1; move camera, then fov | Fill is controlled by distance first; fov re-scales the world |
| Two subjects, geography confusing | Keep both on fixed screen sides; never cross axis without Section 7.1 repair | Screen positions anchor the mental map |
| Emotion must be read | Close the shot size (MCU/CU) and slow the cut rhythm | Face fill gives the micro-signals; longer holds let them register |
| Energy must rise | Shorten shots, add camera motion toward subject, tighten headroom | All three raise cutting rate and visual pressure together |

<!-- Guide 07 - Cinematography, Film Direction, Composition and Visual Storytelling Z.ai 9 -->

#### Original Guide Page 12

| Condition (observed or intended) | Action | Why it works |
| --- | --- | --- |
| Time must pass | Hold frame after exit, or dissolve 12-24 f | Absence and blend both signal ellipsis without words |
| Composition feels static | Add leading line, foreground layer, or look room | Gives the eye a path and the frame a third dimension |

Table 2.1 - Decision rules: narrative goal or framing problem to camera/staging change

RULE OF THUMB - 2.6 Decide with the beat, execute with the numbers: every rule above resolves to changing exactly one shot-descriptor field (camera.pose, fovYDeg, motion, transitionOut, light.events). If a "fix" requires three simultaneous changes, the beat analysis is wrong - go back to Section 2.1.
