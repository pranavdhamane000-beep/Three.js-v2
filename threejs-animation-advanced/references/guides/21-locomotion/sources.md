[Package index](../index-human-19-21.md) · [Guide 21: Locomotion](index.md)

# Guide 21 — Sources and provenance

**Guide 21 · File `sources.md`**

Bracketed author IDs refer to readings below. [Sn.k] is a [local example label](../coverage-human-19-21.md). Unless an item explicitly identifies the measured cohort, task and source location, treat its specific numbers as model inputs. These references support methods, not a claim that the exact controller gains, stylized curves or example bodies were measured. The bibliography has not been independently checked against every original publication.

Three.js r187 implementation references for [Quaternion](https://github.com/mrdoob/three.js/blob/r187/src/math/Quaternion.js), [Vector3](https://github.com/mrdoob/three.js/blob/r187/src/math/Vector3.js), [Object3D](https://github.com/mrdoob/three.js/blob/r187/src/core/Object3D.js) and the [CCD add-on](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/animation/CCDIKSolver.js). Vector rotation is Vector3.applyQuaternion. The educational solvers are custom.

### [Kajita2003]
Kajita, S., Kanehiro, F., Kaneko, K., Fujiwara, K., Harada, K., Yokoi, K., Hirukawa, H. (2003). [Biped walking pattern generation by using preview control of zero-moment point](https://doi.org/10.1109/ROBOT.2003.1241826). IEEE ICRA.
Supports: preview control of ZMP as the analytical upgrade of LIPM footfall placement in [21.7](control-methods.md).

### [Pratt2006]
Pratt, J., Carff, J., Drakunov, S., Goswami, A. (2006). *Capture Point: A Step toward Humanoid Push Recovery.* IEEE-RAS Humanoids 2006, pp. 200-207. http://www.ambarish.com/paper/Pratt_Goswami_Humanoids2006.pdf
Supports: capture-step stepping policy and push recovery in [21.6](transitions.md) and [21.7](control-methods.md).

### [Hof2005]
Hof, A.L., Gazendam, M.G.J., Sinke, W.E. (2005). *The condition for dynamic stability.* Journal of Biomechanics 38(1):1-8. https://pubmed.ncbi.nlm.nih.gov/15519333
Supports: the XCoM = x + ẋ/ω₀ stability condition used in [21.6](transitions.md), [21.7](control-methods.md) and the [S3]/[S13] rows.

### [Vukobratovic2004]
Vukobratovic, M., Borovac, B. (2004). *Zero-Moment Point - Thirty Five Years of Its Life.* International Journal of Humanoid Robotics 1(1):157-173. DOI 10.1142/S0219843604000083
Supports: the ZMP concept and its scope, distinguished from XCoM/DCM in [21.7](control-methods.md).

### [Englsberger2015]
Englsberger, J., Ott, C., Albu-Schaffer, A. (2015). *Three-Dimensional Bipedal Walking Control Based on Divergent Component of Motion.* IEEE Transactions on Robotics. https://elib.dlr.de/87255/
Supports: the divergent-component (DCM) formulation referenced by the reference route in [21.7](control-methods.md).

### [McGeer1990]
McGeer, T. (1990). *Passive Dynamic Walking.* International Journal of Robotics Research 9(2):62-82.
Supports: the minimal-control limit of walking mechanics quoted in the LIPM profile, [21.7](control-methods.md).

### [Geyer2006]
Geyer, H., Seyfarth, A., Blickhan, R. (2006). *Compliant leg behaviour explains basic dynamics of walking and running.* Proceedings of the Royal Society B 273(1603):2861-2867. https://pmc.ncbi.nlm.nih.gov/articles/PMC1664632
Supports: SLIP as the compliant-leg model behind running stance dynamics, [21.7](control-methods.md).

### [Blickhan1989]
Blickhan, R. (1989). *The spring-mass model for running and hopping.* Journal of Biomechanics 22(11-12):1217-1227.
Supports: the spring-mass model itself in the SLIP profile, [21.7](control-methods.md).

### [Taga1991]
Taga, G., Yamaguchi, Y., Shimizu, H. (1991). *Self-organized control of bipedal locomotion by neural oscillators in unpredictable environment.* Biological Cybernetics 65:147-159. DOI 10.1007/BF00198086
Supports: the neural-oscillator CPG profile, [21.7](control-methods.md).

### [Ijspeert2008]
Ijspeert, A.J. (2008). *Central pattern generators for locomotion control in animals and robots: a review.* Neural Networks 21(4):642-653. DOI 10.1016/j.neunet.2008.03.014
Supports: the CPG review context (parameter needs and coupling structure), [21.7](control-methods.md).

### [Yin2007]
Yin, K., Loken, K., van de Panne, M. (2007). *SIMBICON: Simple Biped Locomotion Control.* ACM Transactions on Graphics (SIGGRAPH 2007). DOI 10.1145/1276377.1276509
Supports: the hand-tuned finite-state controller profile, [21.7](control-methods.md).

### [Kovar2002]
Kovar, L., Gleicher, M., Pighin, F. (2002). *Motion Graphs.* ACM Transactions on Graphics 21(3):473-482 (SIGGRAPH 2002). DOI 10.1145/566570.566605
Supports: pose-search/graph origins of motion matching, [21.7](control-methods.md).

### [Grochow2004]
Grochow, K., Martin, S.L., Hertzmann, A., Popovic, Z. (2004). *Style-based Inverse Kinematics.* ACM Transactions on Graphics (SIGGRAPH 2004).
Supports: style-from-data pose priors listed among capabilities that need motion data, [21.7](control-methods.md).

### [Mordatch2012]
Mordatch, I., Todorov, E., Popovic, Z. (2012). *Discovery of Complex Behaviors through Contact-Invariant Optimization.* ACM Transactions on Graphics 31(4) (SIGGRAPH 2012). DOI 10.1145/2185520.2185539
Supports: the trajectory-optimization profile (offline behavior discovery), [21.7](control-methods.md).

### [Holden2017]
Holden, D., Komura, T., Saito, J. (2017). *Phase-Functioned Neural Networks for Character Control.* ACM Transactions on Graphics 36(4):1-13. DOI 10.1145/3072959.3073663
Supports: PFNN inputs/data/runtime profile and its phase conditioning, [21.7](control-methods.md).

### [Holden2020]
Holden, D., Komura, T. (2020). *Learned Motion Matching.* ACM Transactions on Graphics (SIGGRAPH 2020). https://theorangeduck.com/media/uploads/other_stuff/Learned_Motion_Matching.pdf
Supports: learned motion matching profile (database compression, runtime), [21.7](control-methods.md).

### [Peng2018]
Peng, X.B., Abbeel, P., Levine, S., van de Panne, M. (2018). *DeepMimic: Example-Guided Deep Reinforcement Learning of Physics-Based Character Skills.* ACM Transactions on Graphics 37(4).
Supports: RL-based control requiring reference clips and a physics engine, [21.7](control-methods.md).

### [Clavet2016]
Clavet, S. (2016). *Motion Matching and The Road to Next-Gen Animation.* GDC 2016 talk, Ubisoft Montreal. https://www.gdcvault.com/free/gdc-16
Supports: motion matching pipeline and footfall-annotation requirements, [21.7](control-methods.md).

### [ButtnerClavet2015]
Buttner, M., Clavet, S. (2015). *Motion Matching (for Kingdom Come: Deliverance).* GDC Europe 2015 talk; summary at https://www.gameanim.com/2016/09/04/motion-matching-explainedish
Supports: production motion-matching practice (database needs, seam behavior), [21.7](control-methods.md).

### [Zadziuk2016]
Zadziuk, K. (2016). *Motion Matching, The Future of Games Animation Today.* GDC 2016 Animation Bootcamp, Ubisoft.
Supports: motion matching feature/evaluation framing, [21.7](control-methods.md).

### [Tolani2000]
Tolani, D., Goswami, A., Badler, N.I. (2000). *Real-Time Inverse Kinematics Techniques for Anthropomorphic Limbs.* Graphical Models 62(5):353-388. DOI 10.1006/gmod.2000.0528
Supports: analytic limb-IK theory behind the Guide 19 constraint stage referenced in [21.7](control-methods.md) and [21.3](foot-roll-and-lock.md).

### [Buss2004]
Buss, S.R. (2004). *Introduction to Inverse Kinematics with Jacobian Transpose, Pseudoinverse and Damped Least Squares Methods.* Unpublished survey, UC San Diego. https://www.math.ucsd.edu/~sbuss/ResearchWeb/ikmethods/index.html
Supports: damped-least-squares chain solving referenced from [21.7](control-methods.md) into [../19-full-body-ik/jacobian-solvers.md](../19-full-body-ik/jacobian-solvers.md).

### [Aristidou2011]
Aristidou, A., Lasenby, J. (2011). *FABRIK: A fast, iterative solver for the Inverse Kinematics problem.* Graphical Models 73(5):243-260. DOI 10.1016/j.gmod.2011.05.003
Supports: FABRIK as the alternative long-chain solver named in [21.7](control-methods.md).

### [McFadyenWinter1988]
McFadyen, B.J., Winter, D.A. (1988). *An integrated biomechanical analysis of normal stair ascent and descent.* Journal of Biomechanics. https://pubmed.ncbi.nlm.nih.gov/3182877
Supports: the stair ascent/descent biomechanics context behind the [S11] ranges in [21.4](terrain-and-stairs.md) and [21.9](locomotion-study.md).

### [Orendurff2008]
Orendurff, M.S., et al. (2008). *How humans walk: bout duration, steps per bout, and rest duration.* Gait & Posture. https://pubmed.ncbi.nlm.nih.gov/19165696
Supports: bout-and-rest gait rhythm used for idle/settle windows in [21.1](gait-and-phase.md) and [21.9](locomotion-study.md).

### [Pozzo1990]
Pozzo, T., Berthoz, A., Lefort, L. (1990). *Head stabilization during various locomotor tasks in humans.* Experimental Brain Research. DOI 10.1007/BF00230842
Supports: head/gaze stabilization rationale in [21.5](whole-body-gait.md).

### [Weyand2000]
Weyand, P.G., et al. (2000). *Faster top running speeds are achieved with greater ground forces not more rapid leg movements.* Journal of Applied Physiology 89(5):1991-1999. https://pubmed.ncbi.nlm.nih.gov/11053354
Supports: running speed via ground force rather than swing frequency, [21.1](gait-and-phase.md) and [21.7](control-methods.md).

### [PerryBurnfield2010]
Perry, J., Burnfield, J.M. (2010). *Gait Analysis: Normal and Pathological Function, 2nd ed.* Slack Incorporated.
Supports: the phase names and typical percent windows in [21.1](gait-and-phase.md), the pinned-marker phase mapping in [21.3](foot-roll-and-lock.md), loading-response knee behavior and determinants context in [21.5](whole-body-gait.md).

### [Whittle2007]
Whittle, M.W. (2007). *Gait Analysis: An Introduction, 4th ed.* Butterworth-Heinemann.
Supports: the cycle/event partition (initial contact, toe-off terminology) in [21.1](gait-and-phase.md).

### [Winter2009]
Winter, D. A. (2009). [Biomechanics and Motor Control of Human Movement](https://doi.org/10.1002/9780470549148), fourth edition, Wiley. Consult the anthropometry and kinetics discussions for parameter definitions.
Use for background. The chosen COM excursions, force peaks and arm angles are illustrative controls, not extracted cohort statistics.

### [FlashHogan1985]
Flash, T., Hogan, N. (1985). [The coordination of arm movements](https://doi.org/10.1523/JNEUROSCI.05-07-01688.1985). Journal of Neuroscience 5(7), 1688–1703.
Supports: the minimum-jerk law behind the [S12] peaks used in [21.6](transitions.md) and [21.8](deterministic-evaluation.md).

### [ThreejsDocs]
Three.js documentation (Quaternion, Vector3, Object3D.matrixWorld, Raycaster, Clock), https://threejs.org/docs/ — target version three@0.187.0.
Supports: `Raycaster` terrain probes in [21.4](terrain-and-stairs.md), quaternion interpolation in [21.8](deterministic-evaluation.md), vector math in [21.2](trajectory-and-footsteps.md), [21.3](foot-roll-and-lock.md), [21.9](locomotion-study.md); marks the core-vs-custom boundary (no locomotion feature is engine-native).
