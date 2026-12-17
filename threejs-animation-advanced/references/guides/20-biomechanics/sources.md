[Package index](../index-human-19-21.md) · [Guide 20: Biomechanics](index.md)

# Guide 20 — Sources and provenance

**Guide 20 · File `sources.md`**

Bracketed author IDs refer to readings below. [Sn.k] is a [local example label](../coverage-human-19-21.md). Unless an item explicitly identifies the measured cohort, task and source location, treat its specific numbers as model inputs. These references support methods, not a claim that the exact controller gains, stylized curves or example bodies were measured. The bibliography has not been independently checked against every original publication.

Three.js r187 implementation references for [Quaternion](https://github.com/mrdoob/three.js/blob/r187/src/math/Quaternion.js), [Vector3](https://github.com/mrdoob/three.js/blob/r187/src/math/Vector3.js), [Object3D](https://github.com/mrdoob/three.js/blob/r187/src/core/Object3D.js) and the [CCD add-on](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/animation/CCDIKSolver.js). Vector rotation is Vector3.applyQuaternion. The educational solvers are custom.

### [Dempster1955]
Dempster, W.T. (1955). *Space Requirements of the Seated Operator.* WADC TR 55-159.
Supports: the raw cadaver-derived segment mass fractions and landmark conventions underlying the package's mass table ([S2.1]/[S2.2]; used in [segment-mechanics.md](segment-mechanics.md)).

### [Winter2009]
Winter, D. A. (2009). [Biomechanics and Motor Control of Human Movement](https://doi.org/10.1002/9780470549148), fourth edition, Wiley. Consult the anthropometry and kinetics discussions for parameter definitions.
Background for segment modelling and force profiles. The working fractions are listed explicitly in §20.1. The example amplitudes in §20.7 are illustrative.

### [DeLeva1996]
de Leva, P. (1996). [Adjustments to Zatsiorsky–Seluyanov’s segment inertia parameters](https://doi.org/10.1016/0021-9290(95)00178-6). Journal of Biomechanics 29(9), 1223–1230.
Supports alternative segment definitions. The 35 mm shift in §20.1 is a hypothetical sensitivity calculation, not a published group result.

### [Zatsiorsky2002]
Zatsiorsky, V.M. (2002). *Kinetics of Human Motion.* Human Kinetics.
Supports: background for the Zatsiorsky-Seluyanov data that [DeLeva1996] adjusts; cited only for that provenance chain in [segment-mechanics.md](segment-mechanics.md).

### [FlashHogan1985]
Flash, T., Hogan, N. (1985). *The coordination of arm movements: an experimentally confirmed mathematical model.* Journal of Neuroscience 5(7):1688-1703. https://www.jneurosci.org/content/5/7/1688
Supports: the minimum-jerk model and the quintic reach profile of [trajectory-design.md](trajectory-design.md) ([S12.1] peak formulas).

### [HorakNashner1986]
Horak, F.B., Nashner, L.M. (1986). *Central programming of postural movements.* Journal of Neurophysiology. https://pubmed.ncbi.nlm.nih.gov/3734861
Background on postural strategies. The numerical reaction bands in §20.6 are authored controls.

### [Pozzo1990]
Pozzo, T., Berthoz, A., Lefort, L. (1990). *Head stabilization during various locomotor tasks in humans.* Experimental Brain Research. DOI 10.1007/BF00230842
Supports the concept of head stabilization. A controller gain of 0.8 is a design example, not a measured coefficient.

### [Collins2009]
Collins, S.H., Adamczyk, P.G., Kuo, A.D. (2009). *Dynamic arm swinging in human walking.* Proceedings of the Royal Society B 276(1673):3679-3688. https://royalsocietypublishing.org/rspb/article/276/1673/3679/72867/Dynamic-arm-swinging-in-human-walking
Supports: arm–leg antiphase, passive arm-swing mechanics, and the arm/trunk rotation trade-off quoted in [kinetic-chains.md](kinetic-chains.md) and [biomechanics-study.md](biomechanics-study.md).

### [Bohannon2011]
Bohannon, R.W., Williams Andrews, A. (2011). *Normal walking speed: a descriptive meta-analysis.* Physiotherapy. https://pubmed.ncbi.nlm.nih.gov/21820535
Supports: the ~1.2–1.4 m/s band of comfortable walking speed that brackets the [S16] study pair ([movement-quality.md](movement-quality.md), [biomechanics-study.md](biomechanics-study.md)).

### [Whittle2007]
Whittle, M.W. (2007). *Gait Analysis: An Introduction,* 4th ed.
Supports: standard gait-cycle event names and phases used by the event tables ([S9.2], [S16]; [kinetic-chains.md](kinetic-chains.md), [biomechanics-study.md](biomechanics-study.md)).

### [PerryBurnfield2010]
Perry, J., Burnfield, J.M. (2010). *Gait Analysis: Normal and Pathological Function,* 2nd ed.
Supports: the loading-response description (~15° stance-knee flexion window) in [kinetic-chains.md](kinetic-chains.md) ([S20.2]).

### [Inman1981]
Inman, V.T., Ralston, H.J., Todd, F. (1981). *Human Walking.*
Supports: the order-of-magnitude pelvic rotation/list amplitudes that the package turns into artistic defaults in [kinetic-chains.md](kinetic-chains.md).

### [McFadyenWinter1988]
McFadyen, B.J., Winter, D.A. (1988). *An integrated biomechanical analysis of normal stair ascent and descent.* Journal of Biomechanics. https://pubmed.ncbi.nlm.nih.gov/3182877
Supports: stair-specific stance and joint-moment scales referenced when stumble recovery is discussed on stairs ([dynamic-recovery.md](dynamic-recovery.md), [S11.1] context).

### [Weyand2000]
Weyand, P.G., Sternlight, D.B., Bellizzi, M.J., Wright, S. (2000). *Faster top running speeds are achieved with greater ground forces not more rapid leg movements.* Journal of Applied Physiology 89(5):1991-1999. https://pubmed.ncbi.nlm.nih.gov/11053354
Supports: treating GRF peaks as the primary speed/force cue ([S16] "typ." rows; [forces-and-weight.md](forces-and-weight.md), [biomechanics-study.md](biomechanics-study.md)).

### [CavanaghLafortune1980]
Cavanagh, P.R., Lafortune, M.A. (1980). *Ground reaction forces in distance running.* Journal of Biomechanics 13(5):397-406. DOI 10.1016/0021-9290(80)90033-0
Supports: individual ground-contact variability behind the "typical" GRF band ([forces-and-weight.md](forces-and-weight.md)).

### [Blickhan1989]
Blickhan, R. (1989). *The spring-mass model for running and hopping.* Journal of Biomechanics 22(11-12):1217-1227.
Supports: the spring-mass model and its limitations as stated in [dynamic-recovery.md](dynamic-recovery.md).

### [Geyer2006]
Geyer, H., Seyfarth, A., Blickhan, R. (2006). *Compliant leg behaviour explains basic dynamics of walking and running.* Proceedings of the Royal Society B 273(1603):2861-2867. https://pmc.ncbi.nlm.nih.gov/articles/PMC1664632
Supports: compliant-leg dynamics covering walking and running; stance/contact timing comparisons in [dynamic-recovery.md](dynamic-recovery.md) ([S9.1]/[S9.3]).

### [Hof2005]
Hof, A.L., Gazendam, M.G.J., Sinke, W.E. (2005). *The condition for dynamic stability.* Journal of Biomechanics 38(1):1-8. https://pubmed.ncbi.nlm.nih.gov/15519333
Supports: the XCoM = COM + v/ω₀ condition behind every threshold in [dynamic-recovery.md](dynamic-recovery.md) ([S3], [S13], [S14]) and the baseline audit of [biomechanics-study.md](biomechanics-study.md).

### [Pratt2006]
Pratt, J., Carff, J., Drakunov, S., Goswami, A. (2006). *Capture Point: A Step toward Humanoid Push Recovery.* IEEE-RAS Humanoids 2006, pp. 200-207. http://www.ambarish.com/paper/Pratt_Goswami_Humanoids2006.pdf
Supports: the capture-step placement rule (`XCoM + margin`, [S14.2]) and the mid-walk slack test of [dynamic-recovery.md](dynamic-recovery.md) and [biomechanics-study.md](biomechanics-study.md).

### [Parent2012]
Parent, R. (2012). *Computer Animation: Algorithms and Techniques,* 3rd ed. Morgan Kaufmann.
Supports: the anticipation/action/follow-through vocabulary mapped to package parameters in [movement-quality.md](movement-quality.md).

### [ThreejsDocs]
Three.js documentation (Quaternion, Vector3, Object3D, Clock), https://threejs.org/docs/ — target three@0.187.0.
Supports: the `CatmullRomCurve3` world-space curve object distinction in [trajectory-design.md](trajectory-design.md); Guide 20's listings are otherwise dependency-free JavaScript, and no research method in this guide is assumed to be a native Three.js feature.
