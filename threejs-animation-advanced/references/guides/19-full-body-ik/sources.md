[Package index](../index-human-19-21.md) · [Guide 19: Full-body IK and balance](index.md)

# Guide 19 — Sources and provenance

**Guide 19 · File `sources.md`**

Bracketed author IDs refer to readings below. [Sn.k] is a [local example label](../coverage-human-19-21.md). Unless an item explicitly identifies the measured cohort, task and source location, treat its specific numbers as model inputs. These references support methods, not a claim that the exact controller gains, stylized curves or example bodies were measured. The bibliography has not been independently checked against every original publication.

Three.js r187 implementation references for [Quaternion](https://github.com/mrdoob/three.js/blob/r187/src/math/Quaternion.js), [Vector3](https://github.com/mrdoob/three.js/blob/r187/src/math/Vector3.js), [Object3D](https://github.com/mrdoob/three.js/blob/r187/src/core/Object3D.js) and the [CCD add-on](https://github.com/mrdoob/three.js/blob/r187/examples/jsm/animation/CCDIKSolver.js). Vector rotation is Vector3.applyQuaternion. The educational solvers are custom.

## Bibliography

### [Tolani2000]
Tolani, D., Goswami, A., Badler, N.I. (2000). [Real-Time Inverse Kinematics Techniques for Anthropomorphic Limbs](https://pubmed.ncbi.nlm.nih.gov/12143897). Graphical Models 62(5):353-388. DOI 10.1006/gmod.2000.0528.
Supports: analytic two-bone IK for anthropomorphic arms/legs, joint-limit handling, the reach-cone idea. Used in [limb-solvers.md](limb-solvers.md).

### [Buss2004]
Buss, S.R. (2004). [Introduction to Inverse Kinematics with Jacobian Transpose, Pseudoinverse and Damped Least Squares Methods](https://www.math.ucsd.edu/~sbuss/ResearchWeb/ikmethods/index.html). Unpublished survey, UC San Diego.
Supports: Jacobian transpose / pseudoinverse / DLS derivations, singular-value analysis, damping discussion, step-limit practice. Used in [jacobian-solvers.md](jacobian-solvers.md).

### [BussKim2005]
Buss, S.R., Kim, J.-S. (2005). [Selectively Damped Least Squares for Inverse Kinematics](https://www.math.ucsd.edu/~sbuss/ResearchWeb/ikmethods/index.html). Journal of Graphics Tools 10(3):37-49.
Supports: per-singular-value damping; why fixed damping is a compromise. Used in [jacobian-solvers.md](jacobian-solvers.md).

### [Aristidou2011]
Aristidou, A., Lasenby, J. (2011). [FABRIK: A fast, iterative solver for the Inverse Kinematics problem](https://dl.acm.org/doi/10.1016/j.gmod.2011.05.003). Graphical Models 73(5):243-260. DOI 10.1016/j.gmod.2011.05.003.
Supports: FABRIK forward/backward iteration, comparison against CCD/Jacobian methods, behaviour under joint limits. Used in [limb-solvers.md](limb-solvers.md).

### [Hof2005]
Hof, A.L., Gazendam, M.G.J., Sinke, W.E. (2005). [The condition for dynamic stability](https://pubmed.ncbi.nlm.nih.gov/15519333). Journal of Biomechanics 38(1):1-8.
Supports: XCoM (extrapolated centre of mass) `= COM + v/ω₀`, the stability margin against the base of support. Used in [balance-control.md](balance-control.md).

### [Pratt2006]
Pratt, J., Carff, J., Drakunov, S., Goswami, A. (2006). [Capture Point: A Step toward Humanoid Push Recovery](http://www.ambarish.com/paper/Pratt_Goswami_Humanoids2006.pdf). IEEE-RAS Humanoids 2006, pp. 200-207.
Supports: capture point/capture region, stepping to recover from pushes, angular-momentum (hip) strategy. Used in [balance-control.md](balance-control.md), [solver-study.md](solver-study.md).

### [Kajita2003]
Kajita, S., Kanehiro, F., Kaneko, K., Fujiwara, K., Harada, K., Yokoi, K., Hirukawa, H. (2003). [Biped walking pattern generation by using preview control of zero-moment point](https://doi.org/10.1109/ROBOT.2003.1241826). IEEE ICRA.
Supports: LIPM-based ZMP tracking, preview control idea (cited as the origin of the CoP-tracking model Guide 21 plans against). Used in [balance-control.md](balance-control.md).

### [Vukobratovic2004]
Vukobratović, M., Borovac, B. (2004). [Zero-Moment Point — Thirty Five Years of Its Life](https://www.worldscientific.com/doi/10.1142/S0219843604000083). International Journal of Humanoid Robotics 1(1):157-173. DOI 10.1142/S0219843604000083.
Supports: ZMP definition and its relationship to the centre of pressure and support polygon. Used in [balance-control.md](balance-control.md).

### [HorakNashner1986]
Horak, F.B., Nashner, L.M. (1986). [Central programming of postural movements: adaptation to altered support-surface configurations](https://pubmed.ncbi.nlm.nih.gov/3734861). Journal of Neurophysiology 55(6).
Supports: ankle strategy vs hip strategy organization and the observation that strategy choice depends on support-surface configuration. Used in [balance-control.md](balance-control.md).

### [Winter2009]
Winter, D. A. (2009). [Biomechanics and Motor Control of Human Movement](https://doi.org/10.1002/9780470549148), fourth edition, Wiley. Consult the anthropometry and kinetics discussions for parameter definitions.
Supports: whole-body COM estimation from segment masses (Chapter 3 tables, Dempster-based), ground reaction force patterns, ankle-moment limits. Used in [balance-control.md](balance-control.md), [solver-study.md](solver-study.md).

### [Grochow2004]
Grochow, K., Martin, S.L., Hertzmann, A., Popović, Z. (2004). Style-based Inverse Kinematics. ACM Transactions on Graphics 23(3) (SIGGRAPH 2004).
Supports: the contrast between hand-built constraints and data-driven IK priors (mentioned only to mark what is out of scope for the procedural route). Used in [multi-effector-ik.md](multi-effector-ik.md).

### [Englsberger2015]
Englsberger, J., Ott, C., Albu-Schäffer, A. (2015). [Three-Dimensional Bipedal Walking Control Based on Divergent Component of Motion](https://elib.dlr.de/87255/). IEEE Transactions on Robotics 31(2).
Supports: divergent-component-of-motion control as the modern form of capture-point stepping (interface to Guide 21's step planner). Used in [balance-control.md](balance-control.md).

### [McGeer1990]
McGeer, T. (1990). Passive Dynamic Walking. International Journal of Robotics Research 9(2):62-82.
Supports: the observation that walking dynamics are naturally stable in a narrow band — the reason Guide 20/21 treat LIPM as a planner model, not a simulator. Used in [balance-control.md](balance-control.md).

### [ThreejsDocs]
Three.js documentation (target `three@0.187.0`): [Quaternion](https://threejs.org/docs/#api/en/math/Quaternion), [Vector3](https://threejs.org/docs/#api/en/math/Vector3), [Object3D](https://threejs.org/docs/#api/en/core/Object3D) (matrixWorld, updateMatrixWorld), [Raycaster](https://threejs.org/docs/#api/en/core/Raycaster), [Clock](https://threejs.org/docs/#api/en/core/Clock). Versioned source: https://github.com/mrdoob/three.js (tag `r187`).
Supports: all API-dependent steps. The `CCDIKSolver` add-on (`examples/jsm/animation/CCDIKSolver.js`) is an official example-module chain solver; its single-chain, fixed-joint design is documented in the topic files where it is judged sufficient or insufficient.

## Worked calculations

[See the topic ledger](../coverage-human-19-21.md) for [S1] through [S20].

## Explicit non-claims

- No claim here is a biomechanical simulation of muscle forces; Guide 19 produces kinematics
  with balance-shaped constraints ([../20-biomechanics/forces-and-weight.md](../20-biomechanics/forces-and-weight.md) explains the boundary).
- Joint-limit tables are animation-grade defaults from the interface file, not clinical range-of-motion data.
- The CCD/FABRIK comparisons summarize algorithmic behaviour described in [Aristidou2011] and [Buss2004]; no benchmark timings of our own were run.
