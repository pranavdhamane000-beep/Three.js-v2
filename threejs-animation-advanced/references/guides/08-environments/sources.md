[All guides](../index.md)  /  [Environments and natural phenomena](index.md)

# Bibliography

**Guide 08** · Corrected PDF 51–52 · Original pages 61–62 · [Page map](../coverage.md)

> **Correction check.** The corrected forest example still leaves frames 330 and 660 outside its half-open camera intervals. Detail selection can depend on the first frame requested. Wind phases also need checking after regrouping. See the workspace review for the evidence and limits. [Review and test conditions](../../corrected-guides-review.md). See [technical audit](audit.md).

---

## 14  Bibliography

Primary sources, versioned artifacts and the source attachment, with the links used for verification during writing. Citations in the body point here.

Musgrave F. K., Kolb C. E., Mace R. S. (1989). The Synthesis and Rendering of Eroded Fractal Terrains. Computer Graphics (SIGGRAPH ’89) 23(3), 41-50. https://citeseerx.ist.psu.edu/viewdoc/download?doi=10.1.1.27.8939&amp;rep;=rep1&amp;type;=pdf

Mei X., Decaudin P., Hu B.-G. (2007). Fast Hydraulic Erosion Simulation and Visualization on GPU. Pacific Graphics 2007, 47-56. https://citeseerx.ist.psu.edu/document?repid=rep1&amp;type;=pdf&amp;doi;=bc6f14db6ab58ccd076b23b6970a818a1d8dacf1

Beyer H. T. (2015). Implementation of a method for Hydraulic Erosion. Master’s thesis, TU Darmstadt (supervised in Tobias Francke’s group). https://ardordeosis.github.io/implementation-of-a-method-for-hydraulic-erosion/thesis-beyer.pdf

lisyarus (blog). Simulating water over terrain - virtual pipes with exact update equations and CFL note (accessed for verification). https://lisyarus.github.io/blog/posts/simulating-water-over-terrain.html

O’Callaghan J. F., Mark D. M. (1984). The extraction of drainage networks from digital elevation data (D8) - cited via the WhiteboxTools documentation of FlowAccumulationD8. https://jblindsay.github.io/ghrg/Whitebox/Help/FlowAccumD8.html

Bridson R. (2007). Fast Poisson Disk Sampling in Arbitrary Dimensions. SIGGRAPH 2007 Sketches.

https://www.cs.ubc.ca/\~rbridson/docs/bridson-siggraph07-poissondisk.pdf

Bridson R., Hourihan J., Nordenstam M. (2007). Curl-Noise for Procedural Fluid Flow. ACM Transactions on Graphics 26(3), Article 46. https://www.cs.ubc.ca/\~rbridson/docs/bridson-siggraph2007-curlnoise.pdf

#### Original Guide Page 62

<!-- GUIDE 08 / PROCEDURAL ENVIRONMENTS, ECOSYSTEMS AND NATURAL PHENOMENA 61 -->

Prusinkiewicz P., Lindenmayer A. (1990). The Algorithmic Beauty of Plants. Springer. Free electronic edition, algorithmicbotany.org (turtle grammar and L-system formalism). https://algorithmicbotany.org/papers/abop/abop.pdf

Runions A., Lane B., Prusinkiewicz P. (2007). Modeling Trees with a Space Colonization Algorithm. NPH’07.

https://algorithmicbotany.org/papers/colonization.egwnp2007.html

Finch M. (2004). Effective Water Simulation from Physical Models. GPU Gems 1, ch. 1 (Gerstner position eq. 9; binormal/tangent/normal eqs. 10-12; steepness Qᵢ = Q/(wᵢ Aᵢ numWaves)). https://developer.nvidia.com/gpugems/gpuge ms/part-i-natural-effects/chapter-1-effective-water-simulation-physical-models

Zioma R. (2007). GPU-Generated Procedural Wind Animations for Trees. GPU Gems 3, ch. 6 (Electronic Arts/DICE).

https://developer.nvidia.com/gpugems/gpugems3/part-i-geometry/chapter-6-gpu-generated-procedural-wind-animations-trees

Lehnebach R., et al. (2018). The pipe model theory half a century on: a review. New Phytologist (Shinozaki et al. 1964 pipe model). https://pmc.ncbi.nlm.nih.gov/articles/PMC5906905/

Minamino R., Tateno T. (2014). Tree Branching: Leonardo da Vinci’s Rule versus Biomechanical Models. PLOS ONE 9(4): e93535. https://journals.plos.org/plosone/article?id=10.1371/journal.pone.0093535

Preetham A. J., Shirley P., Smits B. (1999). A Practical Analytic Model for Daylight. SIGGRAPH ’99.

https://papers.cumincad.org/data/works/att/74bb.content.pdf

Bruneton E., Neyret F. (2008). Precomputed Atmospheric Scattering. EGSR 2008; author’s modern implementation.

https://ebruneton.github.io/precomputed_atmospheric_scattering/

Schneider A., Vos N. (2015). The Real-Time Volumetric Cloudscapes of Horizon: Zero Dawn. SIGGRAPH 2015 Advances in Real-Time Rendering. https://advances.realtimerendering.com/s2015/The%20Real-time%20Volumetric%20Cloudscapes %20of%20Horizon%20-%20Zero%20Dawn%20-%20ARTR.pdf

three.js r187 (three@0.187.0). InstancedMesh source (verified: setMatrixAt/getMatrixAt/setColorAt, instanceColor, computeBoundingSphere). https://raw.githubusercontent.com/mrdoob/three.js/r187/src/objects/InstancedMesh.js

three.js r187. BatchedMesh source (verified constructor: maxInstanceCount, maxVertexCount, maxIndexCount = maxVertexCount \* 2, material). https://raw.githubusercontent.com/mrdoob/three.js/r187/src/objects/BatchedMesh.js

three.js r187. Fog source (verified constructor Fog(color, near = 1, far = 1000)); FogExp2 documented in the API docs.

https://raw.githubusercontent.com/mrdoob/three.js/r187/src/scenes/Fog.js

three.js docs. Sky addon - Preetham-based analytic sky; source path examples/jsm/objects/Sky.js.

https://threejs.org/docs/pages/Sky.html

three.js r187. CSM addon source (verified options: cascades = 3, maxFar, mode = 'practical', lightDirection, lightIntensity, shadowMapSize, fade). https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/csm/CSM.js

three.js migration guide r151 → r152 (verified: outputColorSpace replaces outputEncoding with SRGBColorSpace default) and the r152 color management announcement (ColorManagement.enabled default true). https://github.com/mrdoob/three.js/wiki/Migration-Guide

three.js releases. r187 (three@0.187.0) marked Latest; GitHub Releases page (accessed for version verification).

https://github.com/mrdoob/three.js/releases

three.js example webgl_shaders_ocean (Water addon with external waternormals.jpg texture - look reference, not a dependency; Water docs note WebGLRenderer-only, WaterMesh for WebGPU). https://threejs.org/examples/webgl_shaders_ocean.html

three.js r187. SimplexNoise addon (examples/jsm/math/SimplexNoise.js, constructor accepts a seeded random) - optional CPU alternative per Guide 02’s ruling. https://raw.githubusercontent.com/mrdoob/three.js/r187/examples/jsm/math/SimplexNoise.js

simondevyoutube. Quick_Grass repository (Ghost of Tsushima GDC grass implementation) - published demo + code pairing for vegetation wind. https://github.com/simondevyoutube/Quick_Grass

Source attachment. 08-procedural-environments-sources.pdf (45 pages): Guide 01/02/03 excerpts, visual-recipes.mjs, smoke.html, test.mjs, test-results.txt; cited inline as (guide, p. N / att. M).

Attribution and licenses: three.js is MIT; the PRNG constants follow the public-domain family used in Guide 01; The Algorithmic Beauty of Plants is freely available from the authors’ site; papers are linked to author-hosted or repository copies where available. Reuse in derived work should preserve those terms.
