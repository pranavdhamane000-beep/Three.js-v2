# Effects and simulation

See the [source index](architecture-and-validation.md#source-index) for A, B, and C. Page numbers refer to physical PDF pages.

| Effect | Implementation choice | Validate |
|---|---|---|
| Sparks, dust, smoke | Seeded births, analytic age and movement, pooled points or instanced quads | Same counts on seek, clipping, overdraw, depth and blending |
| Trails | Sample fixed trajectory history into a reused strip buffer | Stable twist and width, no stale or detached tail |
| Water | Sum analytic waves and derive normals from the same field; use a separate shore mask | Silhouette, seams, and detail at distance |
| Wind | Blend a low-frequency field with per-instance phase; pin roots and deform shadows consistently | Stable bases, coherent motion, suitable bounds |
| Scatter | Seeded Poisson-disk or grid jitter; instance shared geometry and materials | Minimum separation, repeatability, bounds |
| Cable or mild cloth | Fixed-tick Verlet or position constraints with pins | Backwards replay, pin stability, strain, penetration |

Use stateless analytic effects when particles have no persistent interaction. For collision or emitter-state coupling, use ordered fixed ticks, an initial state or verified snapshots, and deterministic event order. Evaluate animated pins and forces at every tick. Give authored and simulated channels explicit ownership. Reuse buffers, update only the changed range, and set bounds for displaced instances. Measure CPU, GPU, upload and capture separately for performance-sensitive work.

B describes optional external libraries for broader simulation. In the Three.js-only path, keep custom dynamics limited to the forces and constraints the shot needs. Record unimplemented collision and self-collision where relevant.

Sources: A pp. 58–63; B pp. 39–52; C pp. 10, 24–26.

## Emitter, trail and generation details

- Give each emitter a seed, transform, rate or burst schedule, lifetime distribution, spawn shape and capacity. Derive each birth from index/session-independent inputs. Hide inactive entries and recycle slots. For long-lived simulations, save fixed-tick snapshots only with a complete immutable generation and control state.
- Use preallocated buffers for positions, colors, size and particle instance matrices. For ribbons, sample a deterministic sequence of positions, define how the cross-section faces the camera, guard zero-length spans, and maintain a bounded draw range. For curl-noise trails evaluate a field from a finite-difference curl or a verified analytic derivative and select integration policy based on whether position feeds back.
- Drive variations from stable named PRNG streams or coordinate hashing. For Bridson Poisson disk use a grid with cell size `minDistance / sqrt(dimensions)` and reject neighbors within the radius. Bound candidate attempts and validate the final samples. For L-systems cap iterations and symbols, validate stack operations, and define turtle axes and turning units. For tile constraint systems, define adjacency, deterministic observation/tie-breaking and bounded backtracking or restart. Report unsatisfiable tile sets explicitly.
- Use instanced prototypes and level-of-detail generation for repeated forms. Define seeds, terrain clearance, biome/placement rules and distance budgets in authored data. Test an identical repeat and a changed seed. Use `addMeadowEnvironment()` for seeded grass placement, `terrainRocks()` for rocks, and `woodland()` for trees. These helpers are described in the [kit guide](../assets/kit/README.md). Reserve manual placement for hero props and landmarks.

Sources: [A pp. 26–29, 57–63](sources/framework.pdf#page=57); [B pp. 39–43, 48–52](sources/supplement.pdf#page=39).

## Simulated constraints and procedural surfaces

For a single cable or flag, store current/previous positions for Verlet, integrate each fixed tick, pin kinematic vertices, and run a fixed order and count of distance projections. Include gravity, stiffness/damping and collision proxies only as needed. Validate pins, stretch, blocked collisions and repeatable state after seeking. The supplement's external physics examples show a larger world/kinematic-body interface; keep it as source context unless the user explicitly changes the Three.js-only scope.

For waves, keep phase, position and derivatives in one domain. Estimate slope and curvature at the intended sample resolution. Use the gradient for normal generation and choose a signed water-side shoreline mask before layering foam. For wind, anchor roots through per-vertex weights, bend with a seeded field and reuse displacement in visible, normal, depth, and distance/shadow passes. Use conservative bounds covering animated extremes and invalidate bounds when the motion envelope changes.

Sources: [A pp. 58–61](sources/framework.pdf#page=58); [B pp. 44–47](sources/supplement.pdf#page=44); [C pp. 24–26, 30–31](sources/visual-gpu.pdf#page=24). The [visual recipes attachment](sources/embedded/visual-gpu/visual-recipes.mjs.txt) includes original water and wind reference code.
