[All guides](../index.md)  /  [Motion, biomechanics and interaction](index.md)

# Bibliography

**Guide 06** · Corrected PDF 50–51 · Original pages 61–62 · [Page map](../coverage.md)

> **Correction check.** The early door listing uses a single torque during replay. The correction evaluates the historical input at every physics tick. The two interfaces differ. The audit also covers locomotion and contact. See [technical audit](audit.md).

---

#### Original Guide Page 61

## 19   Bibliography

Numbers in brackets throughout the text refer to the entries below. All URLs were opened during the writing of this guide; three.js citations point to the versioned r187 source where behaviour, not just intent, is claimed.

\[1\] three.js documentation - AnimationMixer. https://threejs.org/docs/#api/en/animation/AnimationMixer

\[2\] three.js r187 source - src/animation/PropertyBinding.js (morphTargetInfluences ArrayElement/EntireArray binding, parseTrackName grammar). https://github.com/mrdoob/three.js/blob/r187/src/animation/PropertyBinding.js

\[3\] three.js r187 source - src/animation/AnimationMixer.js (setTime zeroes clocks then update; update multiplies by timeScale).

https://github.com/mrdoob/three.js/blob/r187/src/animation/AnimationMixer.js

\[4\] three.js documentation - SkinnedMesh (normalizeSkinWeights, applyBoneTransform, bind, bindMode).

https://threejs.org/docs/#api/en/objects/SkinnedMesh

\[5\] three.js documentation - Mesh.morphTargetInfluences / morphTargetDictionary / updateMorphTargets.

https://threejs.org/docs/#api/en/objects/Mesh.morphTargetInfluences

\[6\] three.js documentation - SkeletonUtils (retarget, retargetClip). https://threejs.org/docs/#examples/jsm/utils/SkeletonUtils

\[7\] three.js r187 addon - CCDIKSolver (examples/jsm/animation/CCDIKSolver.js).

https://github.com/mrdoob/three.js/blob/r187/examples/jsm/animation/CCDIKSolver.js

\[8\] Rapier user guide (JavaScript) - Determinism (takeSnapshot hash stability).

https://rapier.rs/docs/user_guides/javascript/determinism

\[9\] Rapier user guide (JavaScript) - Serialization (world.takeSnapshot/restore as Uint8Array).

https://rapier.rs/docs/user_guides/javascript/serialization

\[10\] Aristidou, A., Lasenby, J. (2011). FABRIK: a fast, iterative solver for the inverse kinematics problem. Graphical Models 73(5), 243-260. Author page: https://andreasaristidou.com/FABRIK.html ; https://www.sciencedirect.com/science/article/abs/pii/S1524070311000178

\[11\] Drillis, R., Contini, R. (1966). Body Segment Parameters (NYU report); survey: Drillis, Contini, Bluestein (1964), Artificial Limbs 8(1), 44-66. https://www.oandplibrary.org/al/1964_01_044.asp (fraction table widely reproduced, e.g. Clinical Kinesiology appendix A)

\[12\] Physiopedia - The Gait Cycle (RLA phases, stance/swing and double-support percentages).

https://www.physio-pedia.com/The_Gait_Cycle

\[13\] Physiopedia - Range of Motion Normative Values. https://www.physio-pedia.com/Range_of_Motion_Normative_Values ; Gill, T. K. et al. (2020), shoulder ROM norms (AAOS), PMC7549223

\[14\] Tudor-Locke, C. et al. (2018). Walking cadence (steps/min) as a practical estimate of intensity in adults.

https://pmc.ncbi.nlm.nih.gov/articles/PMC6029645 ; CADENCE-Adults (2019)

\[15\] Transition from walking to running (preferred transition speed about 2.0 m/s).

https://en.wikipedia.org/wiki/Transition_from_walking_to_running ; Giest, T. N. et al. (2016), PMC4885766

\[16\] Comparison of kinematic and kinetic methods for computing the vertical displacement of the COM during walking (peak-to-peak excursion about 4-5 cm). https://artefacts-discovery.researcher.life/ (open PDF mirror); see also Wurdeman et al. (2017), Scientific Reports

\[17\] Kwon, K. A. et al. (2013). High-speed camera characterization of voluntary eye blinking kinematics.

https://pmc.ncbi.nlm.nih.gov/articles/PMC4043155

\[18\] Saccade kinematics overview (latency about 200 ms, 30-100 ms duration, peak velocity about 600 deg/s).

https://www.sciencedirect.com/topics/psychology/saccade ; Scholarpedia, Human saccadic eye movements. http://www.scholarpedia.org/article/Human_saccadic_eye_movements

\[19\] Freedman, E. G. (2008). Coordination of the Eyes and Head during Visual Orienting. Experimental Brain Research 190(4), 369-387. https://pmc.ncbi.nlm.nih.gov/articles/PMC2605952

\[20\] Facial Action Coding System - action unit list. https://en.wikipedia.org/wiki/Facial_Action_Coding_System ;

https://www.cs.cmu.edu/\~face/facs.htm ; iMotions FACS guide. https://imotions.com/blog/learning/research-fundamentals/fa cial-action-coding-system

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 56 -->

#### Original Guide Page 62

\[21\] Lasseter, J. (1987). Principles of traditional animation applied to 3D computer animation. Computer Graphics 21(4), 35-44.

https://courses.cs.washington.edu/courses/cse458/26au/resources/lasseter.pdf

\[22\] Jakobsen, T. (2001). Advanced Character Physics (GDC 2001).

http://graphics.cs.cmu.edu/nsp/course/15-869/2006/papers/jakobsen.htm

\[23\] Fiedler, G. (2004, updated). Fix Your Timestep! https://gafferongames.com/post/fix_your_timestep

\[24\] GSAP 3 documentation - Timeline totalTime(time, suppressEvents) and seek(time, suppressEvents).

https://gsap.com/docs/v3/GSAP/Timeline/totalTime() ; https://gsap.com/docs/v3/GSAP/Timeline/seek()

\[25\] mediabunny - browser media toolkit (WebCodecs muxing; successor of mp4-muxer/webm-muxer). https://mediabunny.dev ;

https://github.com/Vanilagy/mediabunny

\[26\] Research sources attachment for this volume: 06-motion-and-biomechanics-sources.pdf (40 pages; guides 01/02/03 excerpts and listings; page map on its page 1).

\[27\] Door moment-of-inertia worked example (25 kg, 2.20 m x 0.91 m door, I = (1/3) m w-squared class). Pearson/Knight, Physics for Scientists and Engineers, Ch. 12 solution. https://www.pearson.com/channels/physics ; door weight estimation by density: https://www.sugatsune-intl.com/door-finder

\[28\] three.js release verification: npm three@0.187.0 (latest at writing). https://www.npmjs.com/package/three ; https://threejs.org

\[29\] Blink rate in adults (about 14-17 per minute; duration 0.1-0.4 s). Cleveland Clinic.

https://my.clevelandclinic.org/health/articles/blinking ; Ghosh Hajra, S. et al. (2025), Frontiers in Aging Neuroscience

\[30\] three.js r187 source - src/animation/tracks/QuaternionKeyframeTrack.js (InterpolantFactoryMethodSmooth = undefined; QuaternionLinearInterpolant for linear). https://github.com/mrdoob/three.js/blob/r187/src/animation/tracks/QuaternionKeyfr ameTrack.js

<!-- Complete Guide 06 - Professional Motion Design, Physics, Biomechanics and Character Animation Z.ai Research Guides 57 -->
