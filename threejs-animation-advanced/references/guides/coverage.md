# Page map and conversion checks

[All guides](index.md) · [Source archive](../corrected-research-guides.zip)

Source archive SHA-256  
`f23a3ddccf34a8129a15278f0188822fab9d64ab538e1cae41717b171ada10b1`

Each row maps one corrected PDF page to every Markdown file that contains part of it. The character count and SHA-256 refer to the normalized PDF body, in extraction order. The hashes can be reproduced by concatenating the body text on that page, removing whitespace, replacing null bullet glyphs with • and encoding as UTF-8.

## What was checked

All 450 body texts were compared with the Markdown in source order, ignoring layout whitespace and Markdown formatting. The running page titles, edition labels and page numbers are represented by file metadata and this map. The repeated Appendix B was compared across all six editions before consolidation.

The earlier PDFs supplied paragraph, code, table and heading boundaries. Each original page was checked against the corrected text. Three truncated label endings in Guide 07 use the additional characters from the corrected edition. The 187 unmapped glyphs in list positions are represented as bullets. The six Appendix C listings were checked separately against the accompanying JavaScript, including whitespace.

The check measures text fidelity. It cannot establish mathematical correctness, code behavior or the meaning of a missing illustration. Equations retain the notation in the source. Table lines may wrap differently. References to paths and past verification inside the guides belong to the source authors.

## 04 · Object construction and geometry

[Subject index](04-geometry/index.md) · 04-procedural-object-construction-corrected.pdf

| PDF page | Markdown destinations | Characters | SHA-256 |
| ---: | --- | ---: | --- |
| 1 | [contents](04-geometry/contents.md) | 2993 | `9115a9c8921a63a80e86ae9b4dbf221589ff9e471ba4c3f9470399bfd7581f9c` |
| 2 | [contents](04-geometry/contents.md) | 3618 | `2ec5fa129f89c059b1ce120666a0f415929ff791345534437f6525404559fb52` |
| 3 | [contents](04-geometry/contents.md) · [foundations](04-geometry/foundations.md) | 2967 | `ab4dceb3599bca1dc97552508949687c73e8474bcb20a282a0d58362bc9f5906` |
| 4 | [foundations](04-geometry/foundations.md) · [construction-plan](04-geometry/construction-plan.md) | 3356 | `5266d1d50e112055072d01a965dcc4dbd10be0b3280a25ed346bb4b075d1eae6` |
| 5 | [construction-plan](04-geometry/construction-plan.md) · [mesh-data](04-geometry/mesh-data.md) | 3262 | `43b6f5d93232cc56b559edab525e98b09849365b4f28276a0c44f94f6609eb0c` |
| 6 | [mesh-data](04-geometry/mesh-data.md) | 2918 | `9bc7ee66d25704067958e94c0dfa8e0f241a9ac90a1e47837d8c2c03a174e100` |
| 7 | [mesh-data](04-geometry/mesh-data.md) · [normals](04-geometry/normals.md) | 2822 | `b113ed23bcbdabb47e9d3b8018ac1e237a468392009be5de0b529d24b002c976` |
| 8 | [normals](04-geometry/normals.md) | 2981 | `0b43481e69262f08179219a7488d5ce1071d7343f7662f5148ffc940faa1888c` |
| 9 | [normals](04-geometry/normals.md) · [curves](04-geometry/curves.md) | 2840 | `a6359d982724cb0b08f1cc4d1624a1d9391757bd417744d98abd291652f9bbcf` |
| 10 | [curves](04-geometry/curves.md) | 2827 | `c0cf84366770da3484f4c82c0c5294cbadddf612da5cb6f6d95f1fedbc4ef8fb` |
| 11 | [curves](04-geometry/curves.md) · [noise](04-geometry/noise.md) | 2022 | `cd2143731a192c7ce9c53052dcac46f0681ae303a13a5ea5a060b5b2ab89c57f` |
| 12 | [noise](04-geometry/noise.md) | 2565 | `a6e1d4694cdecf4150f9ec5c31ab2ca5bb58fe65470bd437e7c17b2bf2c799a6` |
| 13 | [noise](04-geometry/noise.md) · [sweeps](04-geometry/sweeps.md) | 2611 | `512827f56a8ac036915c9e26006a4bbb7f87faa01630f150e0631f51717e1faf` |
| 14 | [sweeps](04-geometry/sweeps.md) | 3261 | `98d9820d3f42dc64425de99502e2394bb5a42036dabd1a25a78f9717f435b66c` |
| 15 | [sweeps](04-geometry/sweeps.md) | 2819 | `eb9147a6cbaed7fa1cf4a65cdf202e16d14f461d987b99875c4773879e7e62cf` |
| 16 | [sweeps](04-geometry/sweeps.md) · [lofts](04-geometry/lofts.md) | 3584 | `0174bcf4677e1595c95f25d30fc51d09581acbb4db7df94fdb8d77327a126c4f` |
| 17 | [lofts](04-geometry/lofts.md) | 3134 | `e8d951ff5aae85419c92b3839de3ab0a3d8552d682df3f25741dbd7ecef49db0` |
| 18 | [lofts](04-geometry/lofts.md) · [implicit-surfaces](04-geometry/implicit-surfaces.md) | 3125 | `5a4dbebe2e67cc5c69734f8c996b75452044b7a10071f63f0388ad94e0082f78` |
| 19 | [implicit-surfaces](04-geometry/implicit-surfaces.md) | 2804 | `73aab4f3c2da3b8bc3ca2143938dedd9189ab88fb26b4796950c2c0d91c2e1e9` |
| 20 | [implicit-surfaces](04-geometry/implicit-surfaces.md) · [operators](04-geometry/operators.md) | 2919 | `a888869fc8cbcee7cd534859b8c441f76cb7be67052b72bd9db75e763832be8a` |
| 21 | [operators](04-geometry/operators.md) | 3056 | `fed66723e9e66f1ab4f882bcd869601f15e82a2605921413bce87218056bead9` |
| 22 | [operators](04-geometry/operators.md) | 3328 | `a444041193478cea715e867f37c011d6c60c878364dbc419e4204cba9ff3e470` |
| 23 | [operators](04-geometry/operators.md) · [deformation](04-geometry/deformation.md) | 2998 | `e0b66f7258d97cf7209dab5b8a928719f1f6f5a7e37e6cd4954bd1319e8fa4ea` |
| 24 | [deformation](04-geometry/deformation.md) | 2236 | `dec48a14cc69154b365aba188e3381c2bf322d407ebf670efdc035a0ba362c72` |
| 25 | [deformation](04-geometry/deformation.md) | 2059 | `6aee128a199edf292280ab966463b4b6f6f10023e2a559e5cb2887a45f2188a8` |
| 26 | [deformation](04-geometry/deformation.md) | 2168 | `6def8a9f20103e09a37e4045a60dcb56e08b021b2b43b27bc48c70832f25e077` |
| 27 | [smoothing](04-geometry/smoothing.md) | 3094 | `4727072583e357630a5c1f83655c036a53b01e5a5acfdef326d0d3cabfa912de` |
| 28 | [smoothing](04-geometry/smoothing.md) · [uv-mapping](04-geometry/uv-mapping.md) | 3179 | `15b06203f27dbe438628d804f6ac8c49bc5b6bb27667ca18364943fb1ecf8518` |
| 29 | [uv-mapping](04-geometry/uv-mapping.md) · [shape-design](04-geometry/shape-design.md) | 3142 | `8f07451fe411e222f084b0b5944477dc81cff9a7f11d7e71f9332a482cebb25e` |
| 30 | [shape-design](04-geometry/shape-design.md) | 2941 | `f455f454a60fdda2933a9bd26e2880986658b4ff4dc3ac25e7cac0f40efc86d6` |
| 31 | [shape-design](04-geometry/shape-design.md) | 3602 | `ccf5a9f752feafb64e25ea6607b10be433515bfc73135a1f6517d392ab2f3683` |
| 32 | [shape-design](04-geometry/shape-design.md) | 3613 | `3d11df2d379a9b2e1b6d8e8eb1b14e1b0c3e9c42b0edca662ca713d0de15b38e` |
| 33 | [shape-design](04-geometry/shape-design.md) · [lamp](04-geometry/lamp.md) | 3182 | `27245cbb0106c776456412de602c0f5a82eab844ce6efda39c890ab5279c9e9d` |
| 34 | [lamp](04-geometry/lamp.md) | 2734 | `1da6c6451b6ac17f2be2a76c6120c199cecaadde9a9c553f61a3018588a33cac` |
| 35 | [lamp](04-geometry/lamp.md) | 2474 | `848f85836edb2805fb9eebd04b23fe548c71264beff3676f67698b8143aeccc6` |
| 36 | [lamp-assembly](04-geometry/lamp-assembly.md) | 2504 | `cc57f31f704bb38e6e563271ca8d4d7d35b563391c926b05b8b73cf152d9aeef` |
| 37 | [lamp-assembly](04-geometry/lamp-assembly.md) | 2662 | `793dd9cf5494fdcf390095f748cf4e40dd37ff74c8a7bd17c12d897c61f3c0dc` |
| 38 | [lamp-assembly](04-geometry/lamp-assembly.md) | 2124 | `a26677445ecdaf012a2485c2730f8af791130447e18ce74fd5a7ccd640f4c27c` |
| 39 | [lamp-assembly](04-geometry/lamp-assembly.md) | 2215 | `db06a7530cff06db9580ac345098f97c99374fe0cb05ae38ac39078dd956d893` |
| 40 | [lamp-assembly](04-geometry/lamp-assembly.md) · [pear](04-geometry/pear.md) | 3085 | `4d79fc17b2a500526bb6a0d061b6146e1f6c7aa9604d9b145f36a49e4de818a5` |
| 41 | [pear](04-geometry/pear.md) | 3068 | `c09679b733d2c1d983f84cf7eaa899bc7c2b9dc849919f91efd842265ac197a2` |
| 42 | [pear](04-geometry/pear.md) · [validation](04-geometry/validation.md) | 3678 | `154a943ce92b0622ca0a83442946f8747b31b462b06966cd5455fd885f416280` |
| 43 | [validation](04-geometry/validation.md) | 2597 | `c838717914a77033ddcc223e22c23ae572895381512c0a16e718d9462736abc8` |
| 44 | [validation](04-geometry/validation.md) · [export](04-geometry/export.md) | 2856 | `642269815b8b0e79d8c6c0df1dae1f066a73a416c991a1c9d00f7cc1e4dc2e96` |
| 45 | [export](04-geometry/export.md) | 2982 | `1c8a98ffc04c0847650100545bd6eb010b20f3814818d91ca2ecc5f8dbd256f5` |
| 46 | [export](04-geometry/export.md) · [diagnosis](04-geometry/diagnosis.md) | 2785 | `2add4620cbf40c7df5027787f858640ddf6c82ca201b6ca0872b55c2f0c651e4` |
| 47 | [diagnosis](04-geometry/diagnosis.md) · [decisions](04-geometry/decisions.md) | 2214 | `3deac5d3b17bbe7904a0cdad12475e810ad83bd7e6d80611db8febdb6d4d68e0` |
| 48 | [decisions](04-geometry/decisions.md) | 1303 | `e8a1dea3590b1eb618432fff4472e2e92fd3dc416029189ef37c9a842cccf531` |
| 49 | [decisions](04-geometry/decisions.md) | 1800 | `4d98f60f6177082742a79dd2ab8c91080cda1a26145ae51f819f5e6e43554fae` |
| 50 | [decisions](04-geometry/decisions.md) · [ledger](04-geometry/ledger.md) | 3248 | `389213be514c7a547a8110ec6f1766fa54a6a8a778a72791a24dc0a73be8f1ff` |
| 51 | [ledger](04-geometry/ledger.md) | 3297 | `0570384717dbcf1097431ca3df4e259e59f8ba83f3082020b0d7abce512b9cb0` |
| 52 | [ledger](04-geometry/ledger.md) · [sources](04-geometry/sources.md) | 3258 | `0e7cd174c7ff95ce905a2bca985f5abc4d46ec9090704698f26b876b7f996399` |
| 53 | [sources](04-geometry/sources.md) | 3648 | `61e1a5c953f535fd5a0f27820c6a5a4e42ed67de89a300cfcef1a5b200dfcbf9` |
| 54 | [audit](04-geometry/audit.md) | 2114 | `11c864906339c4df9942b2acc31653fd5a3d8fa57de17c812a35b44d682429be` |
| 55 | [audit](04-geometry/audit.md) | 2184 | `d3749601d01a971dae7925c4ab492e0b979337988c97018c685b1f2879f7d7d5` |
| 56 | [audit](04-geometry/audit.md) | 1864 | `4fcd0fecca2f5936efee941a4444da275df72268d46128be9e139eba154126a8` |
| 57 | [audit](04-geometry/audit.md) | 1944 | `ad6f1876870efabb75bf5258c5571756e1bb37d0015dd97040a5e689c8c9ceea` |
| 58 | [issues](04-geometry/issues.md) | 2407 | `784fe26a6e1c8cc53d258a99e421d90f7066dba3dae268ebc28f92ecb2ed5964` |
| 59 | [issues](04-geometry/issues.md) | 2550 | `3a9d69d75b61219ec96fccef4dfcddc0e4913eb8cb9f18bccb1c88b50c8c0b89` |
| 60 | [issues](04-geometry/issues.md) | 2439 | `5b5d5a235350b08a00a5e0c82620ba8441eb2f0db684c96be42a17915d55bb01` |
| 61 | [issues](04-geometry/issues.md) | 1803 | `1e80626af2e8bbc1a243f9a84929126f6980859d68e6818e564014ea938a2489` |
| 62 | [issues](04-geometry/issues.md) | 1311 | `ba70d39204418864a75068d6806f4155d7b64c3a4194245f426c05168ed9441d` |
| 63 | [issues](04-geometry/issues.md) | 373 | `67f15a13e29ae2736b436a5a1360e90b6962a87cc7a8569fa8232cc5a0872102` |
| 64 | [architecture](architecture.md) | 2281 | `eaab454e5f5f7bdf11a019523819a0be675fc68b7e52049e59bc4ee64997b362` |
| 65 | [architecture](architecture.md) | 2771 | `1db944efcda75c18cef1fae95c7b3e599cfdc29243a454d6df94332351dc050f` |
| 66 | [architecture](architecture.md) | 1446 | `bb3258ffa04a9f3445e63b7e4d011166be3fbb7478091ee1db3c37c2fc1a8f63` |
| 67 | [architecture](architecture.md) | 2710 | `efda77417b2019d8ee1fea953ede7e96ff36d7cc08fa8fe090a548bcb67066c2` |
| 68 | [architecture](architecture.md) | 2431 | `ff7ca5debbcbd269fd625eae31dff99e3bb075aea40d374480402ad251a38338` |
| 69 | [architecture](architecture.md) · [contract](contract.md) | 2222 | `1e937ceec00c65a6146fa5f8590fda3beadea10dd85eb2bc51caca3d72159cbd` |
| 70 | [contract](contract.md) | 1076 | `8c8c5e2238419e745473b4a1f89f97464d49d57308b95428ef944a4481f0d703` |
| 71 | [study-mesh](04-geometry/study-mesh.md) | 1821 | `38380fa3e825795f32a7814d6700ccf93ff333cdc1cceb0b7916e7937c1a53b7` |
| 72 | [study-mesh](04-geometry/study-mesh.md) | 1668 | `4384a395ab841a74ca0e9ebe365be6b0b8341e94f146e3a67b3347d86c5772fb` |
| 73 | [study-mesh](04-geometry/study-mesh.md) | 1508 | `aa1776166a9be4a5787f58bcfad084128b66ac0ded7584481297d3db581eb83e` |
| 74 | [study-mesh](04-geometry/study-mesh.md) · [study-frames](04-geometry/study-frames.md) | 2035 | `17fb244d05c4544621ca3af02329410f66ed78b0870113fc27cfb869c5ae7f8e` |
| 75 | [study-frames](04-geometry/study-frames.md) · [study-noise](04-geometry/study-noise.md) | 1759 | `c94351e248b4648a87a37b996a4325c7d45d2d6619694094e3f4e5f923074af2` |
| 76 | [study-noise](04-geometry/study-noise.md) | 1278 | `d6c981021c5a4b246dc10dc9b5643d1e22c248dd3616ebbd703f0010df9a1095` |
| 77 | [study-noise](04-geometry/study-noise.md) | 1639 | `01f1d1244e5f7ed8623b8129318d0e5af169c5b6a79aa48773193f50abdb11a1` |
| 78 | [study-noise](04-geometry/study-noise.md) · [study-sweep](04-geometry/study-sweep.md) | 1697 | `8530a8596de3e4fa1170e5974f8d1cc245c4fcea3395d973c89ce5069e51ebd5` |
| 79 | [study-sweep](04-geometry/study-sweep.md) | 1602 | `b78c5fa200eb7426766feb5344f36e301e3d904f0bfd0e61acd011dc141da69b` |
| 80 | [study-sweep](04-geometry/study-sweep.md) · [study-loft](04-geometry/study-loft.md) | 1513 | `62d385074a7ed08bef307bce3b8fe94be40c4a21556ad007f5ad75559ac0983b` |
| 81 | [study-loft](04-geometry/study-loft.md) | 1722 | `45508b2544d788621f3c25cc8c64095258fd0076452f371acc63341c2ad69c0f` |
| 82 | [study-loft](04-geometry/study-loft.md) · [study-implicit](04-geometry/study-implicit.md) | 1678 | `19f917a0d1785a6a63e902f5f577f2d16e15807895d3fbc2b352659e4259a5ba` |
| 83 | [study-implicit](04-geometry/study-implicit.md) | 1653 | `e543ccfe8735c04567466cd68bf073869c2a648caae6eff3ac800e4e7d9e77e7` |
| 84 | [study-implicit](04-geometry/study-implicit.md) | 1526 | `af7379da6419a26060cd292d37926cf0ea98408ab680b90b93f47bef48249fc6` |
| 85 | [study-regions](04-geometry/study-regions.md) | 1918 | `5c20427756794b573d8b8c397672c62827f24e4f667cdd490b84934f7267cffe` |
| 86 | [study-regions](04-geometry/study-regions.md) · [study-deform](04-geometry/study-deform.md) | 2163 | `38d33d6b7adddc4026793206f2f605593a974766a494c06af77b466ab3915c57` |
| 87 | [study-deform](04-geometry/study-deform.md) | 1993 | `13887f7735133a200c72a57fc249a54eb1d67eaae45d3b87400a8e16eea9dd7c` |
| 88 | [study-deform](04-geometry/study-deform.md) | 1538 | `5fec0b5c88b049d6527e853ad46e1e0f5659b430947998ea29e11532f0d7e0d8` |
| 89 | [study-deform](04-geometry/study-deform.md) | 1441 | `29619fd0e0289083d953482b29c65e478b188008d14141179ed128079bc58e49` |
| 90 | [study-deform](04-geometry/study-deform.md) · [study-density](04-geometry/study-density.md) | 1929 | `f9e4bff6a74736be38022102e2097a59fa97f14e0d1845e11f9f945547a3a3ec` |
| 91 | [study-density](04-geometry/study-density.md) | 2286 | `0b61b27b68da351964400e37aca3b256a8d8a2c28f14f2f1fda71f01c6b6059c` |
| 92 | [study-density](04-geometry/study-density.md) · [study-repair](04-geometry/study-repair.md) | 2018 | `cca8414460172ab4a2f3b046813ee54cc5c4990cd6f346671e07f5bbb925efb7` |
| 93 | [study-repair](04-geometry/study-repair.md) | 1722 | `a885be117dee57b1ec6bd6c27a9eb3be1a7a34b9f635cd59e4275886d203551b` |
| 94 | [study-repair](04-geometry/study-repair.md) | 1719 | `ec38ecc0293219baf0ff2218f12d0b827f69e429fe73b1a5931cb3bd67d0b5bd` |
| 95 | [study-repair](04-geometry/study-repair.md) | 860 | `87366966639c157dcdd0294f132bd1d47bd54b15c1cd8837dd11fc5f4316aadd` |

## 05 · Material optics, wear and aging

[Subject index](05-materials/index.md) · 05-material-realism-corrected.pdf

| PDF page | Markdown destinations | Characters | SHA-256 |
| ---: | --- | ---: | --- |
| 1 | [contents](05-materials/contents.md) | 2872 | `eb5ac751631179b208619372191747e3576cdb14cb490cb9633dc3c1d51754e0` |
| 2 | [contents](05-materials/contents.md) · [workflow](05-materials/workflow.md) | 3346 | `5cb3297885f31fdf8039559d4568fc965020e060c12d882f2f356e7a1cf199ae` |
| 3 | [workflow](05-materials/workflow.md) | 4113 | `af56ffc090e54812cbb8e6b3cf40da2f26a67b9c34da1dbf229f56632bac3dbe` |
| 4 | [workflow](05-materials/workflow.md) | 3973 | `b79340596068b2156d76d8475a8fe8b4c84866d92cfa148fb02817bf1aad1587` |
| 5 | [workflow](05-materials/workflow.md) · [coordinates](05-materials/coordinates.md) | 3910 | `68d0c05ce8d9d497646fab392fbe00a8eb7aa8747818ed0189744946fd1b24e2` |
| 6 | [coordinates](05-materials/coordinates.md) | 3562 | `87848640459ead6c64c42bec8d770cb4762d6d43630b60190de47c4f071534d8` |
| 7 | [coordinates](05-materials/coordinates.md) · [noise](05-materials/noise.md) | 2616 | `4a91769ace7364915e691a51f270d69e0559ca53760f5cae2244d19c54c04392` |
| 8 | [noise](05-materials/noise.md) | 2719 | `833c3b1b363e9628f3eddd6658137e822f5550714072e093d445fb73994ceb1b` |
| 9 | [noise](05-materials/noise.md) · [maps](05-materials/maps.md) | 3542 | `4944ac6ad5f31b2061d091b24f1038f1d19569d1ad4d8d9b012d545fcf41bbef` |
| 10 | [maps](05-materials/maps.md) | 2192 | `e8f72433e48958b9a4aadb271b2f87846c0d8ec05004cb6f1fb1cde4a926a036` |
| 11 | [maps](05-materials/maps.md) · [color](05-materials/color.md) | 2608 | `457f1abbd4ff2a4a1abacdb45b04aca137bc6b8d91fad301b8d31a48f6529c79` |
| 12 | [color](05-materials/color.md) | 4085 | `7688f0be27c95e70668dd7ef5fe6737229b406c118ad039100847ffd8e57d737` |
| 13 | [color](05-materials/color.md) · [lighting](05-materials/lighting.md) | 3860 | `dab7ea2894572966bc4ee6e8c324e2e899a5855f497bca0e23c7d2108a50c9eb` |
| 14 | [lighting](05-materials/lighting.md) | 2967 | `483cf51f374be2203c5d539e4cc92dd001aec28cce102b145231197baa6529b7` |
| 15 | [lighting](05-materials/lighting.md) | 2411 | `983f4d0bf7e4853fb247c85c45e1f6cd600633a0994d86a56e7c04d3fc084936` |
| 16 | [lighting](05-materials/lighting.md) | 2522 | `ce9e9ad8dd2b456512fc1bbd7cc2e41fcaaa70c10f414221c2251f5d87d848ff` |
| 17 | [lighting](05-materials/lighting.md) · [metals](05-materials/metals.md) | 3895 | `06ccce7cea7629e0bff67ed0d62809012db13d15e1ce95282f6577c8bdefc0dd` |
| 18 | [metals](05-materials/metals.md) · [dielectrics](05-materials/dielectrics.md) | 4134 | `7f6008af61fcfba697cdc4dbb34d8b00accb518844db4973a3935e1878b59a5f` |
| 19 | [dielectrics](05-materials/dielectrics.md) | 4131 | `e8e7756502607f4be29dffed95c823ccf068a26dcfeb176ef83751b53ade0542` |
| 20 | [dielectrics](05-materials/dielectrics.md) · [aging](05-materials/aging.md) | 4120 | `5cdd3a0c751f0d7996aa1c78e283c145b2c32ef699443b7525997fd56acbf42f` |
| 21 | [aging](05-materials/aging.md) | 3810 | `75257c02d65a6567263198a30f736313c74604da89350eefb31196e27e39b692` |
| 22 | [aging](05-materials/aging.md) | 4071 | `d26f415df4e283591c9d46d6df260501ac88b4ba36b2be0e9b35f6dc744cfab8` |
| 23 | [aging](05-materials/aging.md) · [brushed-metal](05-materials/brushed-metal.md) | 3586 | `f630ce95bc1644e4a6981ad4f94624fe5878068c2530d20f27f97a4d754735c9` |
| 24 | [brushed-metal](05-materials/brushed-metal.md) | 3394 | `038f5bf75f2e227da8727c69559682fbe52fae44c475938c90007adf533e414e` |
| 25 | [brushed-metal](05-materials/brushed-metal.md) · [stone-wood](05-materials/stone-wood.md) | 3593 | `abe1c7d27dd0c2cd0ea76d0a9da09c09332a4a4053ea3b62aaf9416659174830` |
| 26 | [stone-wood](05-materials/stone-wood.md) · [fabric-glass-skin](05-materials/fabric-glass-skin.md) | 3785 | `c4f90ae41cd40fbdb418d59f36a13c158384cdb063322cef8d221c7697165362` |
| 27 | [fabric-glass-skin](05-materials/fabric-glass-skin.md) | 3460 | `9d18ff8f31dccbd96583bd3983277330bf97aef529a806bcbbb6f7c697873094` |
| 28 | [fabric-glass-skin](05-materials/fabric-glass-skin.md) · [diagnosis](05-materials/diagnosis.md) | 3655 | `c6ecc08c5a723bb52d81d22c18d33cb7f61f02780bd9c55620416492371dcb02` |
| 29 | [diagnosis](05-materials/diagnosis.md) | 2818 | `d017e7b7cc4d4767231992d91582af7d5c6d42b292b2a86388cdae363cc7836a` |
| 30 | [diagnosis](05-materials/diagnosis.md) | 2403 | `d41492bc5de54bf926d69e5110543a964663d520de949ef602698c5a158226a6` |
| 31 | [diagnosis](05-materials/diagnosis.md) · [hinge](05-materials/hinge.md) | 3539 | `9203fb9f7bedb8c5dce9f3a2b7ea3fcc0ab67cabd0d323736a01f723042f14d0` |
| 32 | [hinge](05-materials/hinge.md) | 2793 | `22459f94bbda20b2fcf87378f1e30b1071def6acaac7c6915d4faa65a288034f` |
| 33 | [hinge](05-materials/hinge.md) | 2676 | `6fa8a11202e2823178960e7ed87187dd05af73bbefec7722d00dd7d7625cf62f` |
| 34 | [hinge](05-materials/hinge.md) · [hinge-lighting](05-materials/hinge-lighting.md) | 3010 | `7d3e2b5449946a18c05fbc7f2bbd89f99d234eb0c11afc971e57cce046738c9a` |
| 35 | [hinge-lighting](05-materials/hinge-lighting.md) | 3474 | `22ada4659e1e165c72c3fb58dd997e48b43f3bd9e97ce8e1337edfd419a3e5a5` |
| 36 | [hinge-lighting](05-materials/hinge-lighting.md) | 2372 | `83e1807040bb08e4c41773cc073cbfa69ff32492ead5086e458b1de3c68ade8a` |
| 37 | [hinge-lighting](05-materials/hinge-lighting.md) · [stylization](05-materials/stylization.md) | 3562 | `3fab72fa2fdc22fc4287f147b193bedc70ca5ba467131e511fadb139758f62aa` |
| 38 | [stylization](05-materials/stylization.md) · [troubleshooting](05-materials/troubleshooting.md) | 3557 | `c1fda4c008569cb60ca2ca0506cd576235f038df0f75a2bf75fd7ec7da92d771` |
| 39 | [troubleshooting](05-materials/troubleshooting.md) · [ledger](05-materials/ledger.md) | 3074 | `9aef2369c539aef95dca3c3dedfbd44441d9f3d3b8ea946c42762eb6bdaaab7f` |
| 40 | [ledger](05-materials/ledger.md) | 3608 | `c358c1911559794efeecf64b3c175dc5c066099511eb95aadba2328ce88e3e8d` |
| 41 | [ledger](05-materials/ledger.md) | 3415 | `e5ee821c56d9da27eff3049cc9ebe7944e79aba8f52e1bd1e40e23d0c26f8423` |
| 42 | [ledger](05-materials/ledger.md) · [sources](05-materials/sources.md) | 3007 | `9439386af6f395001b3592560c84cd239348b7cae5f15c051ed7edb473674a42` |
| 43 | [sources](05-materials/sources.md) | 3390 | `97cc1c108961e759a6abadd23cd82c76641076a3f19188d35f27a2f99f0b23f5` |
| 44 | [audit](05-materials/audit.md) | 1850 | `c932e9e787d1b4a31df2b67476e1459beb4926bf785b6d528263c796e43d1dfa` |
| 45 | [audit](05-materials/audit.md) | 2048 | `bd7ec0626dff4ee166e981dd93f0bb568dbef8fe512f626f849b96b91c20200d` |
| 46 | [audit](05-materials/audit.md) | 1429 | `6facb41725dd40505804a32ff317d01ee5f9848a732711244c87dc5e234f09f2` |
| 47 | [audit](05-materials/audit.md) | 1236 | `81e64d5ba75698f5c503f56ab43378fcf8f8914972b5204aa8b622aebc32b714` |
| 48 | [audit](05-materials/audit.md) | 1755 | `4651f3b464112bbbbb04831496b0fe56c4b7bdb35b88c7100975e00392d43b3d` |
| 49 | [audit](05-materials/audit.md) | 539 | `fad605c2fe37a5edcc7db47810a89aa1c085f967e862fe95d1badd1f8ef66aee` |
| 50 | [architecture](architecture.md) | 2281 | `eaab454e5f5f7bdf11a019523819a0be675fc68b7e52049e59bc4ee64997b362` |
| 51 | [architecture](architecture.md) | 2771 | `1db944efcda75c18cef1fae95c7b3e599cfdc29243a454d6df94332351dc050f` |
| 52 | [architecture](architecture.md) | 1446 | `bb3258ffa04a9f3445e63b7e4d011166be3fbb7478091ee1db3c37c2fc1a8f63` |
| 53 | [architecture](architecture.md) | 2710 | `efda77417b2019d8ee1fea953ede7e96ff36d7cc08fa8fe090a548bcb67066c2` |
| 54 | [architecture](architecture.md) | 2431 | `ff7ca5debbcbd269fd625eae31dff99e3bb075aea40d374480402ad251a38338` |
| 55 | [architecture](architecture.md) · [contract](contract.md) | 2222 | `1e937ceec00c65a6146fa5f8590fda3beadea10dd85eb2bc51caca3d72159cbd` |
| 56 | [contract](contract.md) | 1076 | `8c8c5e2238419e745473b4a1f89f97464d49d57308b95428ef944a4481f0d703` |
| 57 | [study-optics](05-materials/study-optics.md) | 1827 | `60cc4f096690d609ee9a154b59e88aec370cac097cfdeef8de833f56e355987f` |
| 58 | [study-optics](05-materials/study-optics.md) | 1658 | `c51564244013de140819195256fbe58b1ecd5881091321170403dcee5e27448f` |
| 59 | [study-optics](05-materials/study-optics.md) · [study-hinge](05-materials/study-hinge.md) | 1597 | `14441233b07c51419aa6555ec944ee832dfe71a0cfbe6f96d96903ba04197c1c` |
| 60 | [study-hinge](05-materials/study-hinge.md) | 1715 | `ca2ef2b4402987816f750ad04adfff7a13375e5506e03addcad0c0c7fe705adc` |
| 61 | [study-hinge](05-materials/study-hinge.md) | 1857 | `7d84764736b86695b430d8864cd8e98748f6efbb2e35674fb6c660ff8f13f724` |
| 62 | [study-hinge](05-materials/study-hinge.md) | 70 | `4cae183f4bb51ae357a4796e96ba0c28d88031c1c6fc9b6f7de55c1f3c913bc2` |

## 06 · Motion, biomechanics and interaction

[Subject index](06-motion/index.md) · 06-motion-and-biomechanics-corrected.pdf

| PDF page | Markdown destinations | Characters | SHA-256 |
| ---: | --- | ---: | --- |
| 1 | [contents](06-motion/contents.md) | 2824 | `7ede056f39295c103f7b52a40a3308b8d930ba07fd61dd2afe1c03cea6940acf` |
| 2 | [contents](06-motion/contents.md) | 3469 | `5f96a137b42b2ebeee1e29584c36e3a45717ddb8d1f4dd3660547a9ad50c7623` |
| 3 | [contents](06-motion/contents.md) · [workflow](06-motion/workflow.md) | 3179 | `49c7b4f74400e8fef0dacf756a0ddc60870a4877f3264cd70c5bdd6994667bd1` |
| 4 | [workflow](06-motion/workflow.md) | 3751 | `2f8883a9ebfe5201d58a70d41579780ba584e08ec7b98a769403f32c9c31ab6f` |
| 5 | [workflow](06-motion/workflow.md) · [clock](06-motion/clock.md) | 3397 | `8dcc7ca42e64c88a27efe40b0658d8826f2f8d1fb84a8d48f128dc9347934219` |
| 6 | [clock](06-motion/clock.md) | 2897 | `831d9711662bae152b85a714791ecae645c94734118d25244694656503414a7c` |
| 7 | [clock](06-motion/clock.md) · [seeking](06-motion/seeking.md) | 3170 | `e4c3638ace7aa248e4744cb7184d573059e644e4b9bff73481354fd2b3940d98` |
| 8 | [seeking](06-motion/seeking.md) | 3049 | `d593183dd9da803e20c22edb3c7de14fccd19ddf8021fb799c6075701246227b` |
| 9 | [seeking](06-motion/seeking.md) · [interpolation](06-motion/interpolation.md) | 3227 | `9a8042d00e7a7ddf5864fb7c0ea71d903983e153add3c28d311f929fc81fb709` |
| 10 | [interpolation](06-motion/interpolation.md) | 3085 | `c5c47123a0c135fd4a7ecaa6c2e9aaa65a7a3bbb37a135d39dc95f8dd7424437` |
| 11 | [interpolation](06-motion/interpolation.md) · [skinning](06-motion/skinning.md) | 3358 | `6774413b746b55e328aece0fbd4306a53d784f384ef4bf0c755150ef75040bdd` |
| 12 | [skinning](06-motion/skinning.md) | 2801 | `e51cf673ad72bf04661d12e3425bddf9c6d78b77d4a6aa55abc4cd6d8c5d98f5` |
| 13 | [skinning](06-motion/skinning.md) | 2992 | `e2d5ca3627c56d0a304cc0477b6b7293b10bb19ffec37f685aff4a6888bf04d6` |
| 14 | [skinning](06-motion/skinning.md) · [clips](06-motion/clips.md) | 2635 | `f1cbb903135829fd635246a712834cfe891195c600c9df2beb6584ee21bbde1e` |
| 15 | [clips](06-motion/clips.md) | 2500 | `80a3e88fcdd06016d97aab89c627cddb1662487d83fa74869274905680dbca5a` |
| 16 | [clips](06-motion/clips.md) | 1897 | `825ba1f1be6e01639576df6dae35e3c2b45ffc1e08013e07d1acf03812615d29` |
| 17 | [clips](06-motion/clips.md) · [ik](06-motion/ik.md) | 2780 | `a835249bedf8f2f24d90b5cbb758c63790e3e4cb5c43fe38303fb4263a582f44` |
| 18 | [ik](06-motion/ik.md) | 2711 | `a41d2fa92a0890a726a0ce46e8e1ede010edacade1f57c02adc6d4838c279520` |
| 19 | [ik](06-motion/ik.md) · [physics](06-motion/physics.md) | 3152 | `dd18f0eaa196f63a8cd3b105160dbfd40ab35f75dee1dce72a846cf8c5c14620` |
| 20 | [physics](06-motion/physics.md) | 2797 | `f95c5371aab54e387047795a42c0928edac65ea19a5fa6dafcdaed1f6dc23381` |
| 21 | [physics](06-motion/physics.md) · [secondary-motion](06-motion/secondary-motion.md) | 3437 | `1ca4464ee7a9646c404bf8522db9833bfdda40ad9beb56566312082a96333970` |
| 22 | [secondary-motion](06-motion/secondary-motion.md) | 2486 | `5b9424787f013eac3441ba0e202ded80353bd570ae129e9e9761615b3a7914a3` |
| 23 | [secondary-motion](06-motion/secondary-motion.md) | 3002 | `5b5e18f19022681919cdc3f07b5e0aeab9b2a01165877c7c247243b62d937e36` |
| 24 | [secondary-motion](06-motion/secondary-motion.md) · [biomechanics](06-motion/biomechanics.md) | 3295 | `e64a7a6d1432914ab1c35f3ae9e5b49e3367e7fbb745d11a6c6507c8004043ce` |
| 25 | [biomechanics](06-motion/biomechanics.md) · [locomotion](06-motion/locomotion.md) | 3360 | `d3b3a0dea4936126783d589ac57df85f0581039d7db0e09392decb1900c29927` |
| 26 | [locomotion](06-motion/locomotion.md) | 3449 | `ee3d9e047e17e165bdf6abc4d9eab73a940c0c714143bdd8b34e5e030367a696` |
| 27 | [locomotion](06-motion/locomotion.md) · [face](06-motion/face.md) | 2963 | `f60fd0b653bc373c7bbeadcc430fbbadf0688eb50af9add9fcc83bcbc44fcc30` |
| 28 | [face](06-motion/face.md) | 3212 | `3fdbead9860c8b610f7eec5932bdb3e57116ad889707ad1532d553ef78e41ad9` |
| 29 | [face](06-motion/face.md) · [interaction](06-motion/interaction.md) | 2972 | `b6ff1123bfc9cdd9ffa10e739b995f9f31c364111f3eaf9370d0c0cf032accfd` |
| 30 | [interaction](06-motion/interaction.md) · [door](06-motion/door.md) | 3083 | `91acbd67c10cd84c51d6f7c6357fea5882edccec596c3a4fda07df7183ecea15` |
| 31 | [door](06-motion/door.md) | 2845 | `14799a6162f7ae7866a76a6bbc623914d110c80eea0efb133515f0128930c0cd` |
| 32 | [door](06-motion/door.md) | 2236 | `54b8d6564490b6255b641ddcb6f7acc5f748b73d60f9cd0bf4f05d235fd2cdbe` |
| 33 | [door](06-motion/door.md) | 2952 | `445368f70a276c9e5d0fced9e5b7474d898e6e945e283ecb032a96f51e4e86fc` |
| 34 | [gait-listing](06-motion/gait-listing.md) | 2916 | `796eda4e7f9ff33622dcfa68d8b1daea824edb364dbdb759478561ea1eba32a2` |
| 35 | [gait-listing](06-motion/gait-listing.md) | 2286 | `c0d18689a6b2a7e26a3fb6ff372319ad899fed96d709ce4a9792bcc30efd705a` |
| 36 | [gait-listing](06-motion/gait-listing.md) · [rig-listing](06-motion/rig-listing.md) | 2432 | `9f217342ca668e25e350dae6aa0ad90800a98777e9880233a04f69220ee99293` |
| 37 | [rig-listing](06-motion/rig-listing.md) | 2425 | `5b56725ff2a764eb0f9e23f7b2a8db623772674cce20296cc8afc58e92fca9fb` |
| 38 | [rig-listing](06-motion/rig-listing.md) | 1938 | `764559fa1b4a924a4a2146c4e19dc4cce60cd69c4134ed79ecb9b9cc369da679` |
| 39 | [rig-listing](06-motion/rig-listing.md) | 2313 | `d243d5555e700583e60608e709135a8b3e10dc7da0bb4daffceef49a43dcded5` |
| 40 | [rig-listing](06-motion/rig-listing.md) · [door-listing](06-motion/door-listing.md) | 2219 | `b2add24eaf5411686995245bd25532a8467e993e3b184ab4ceb637e711b458d3` |
| 41 | [door-listing](06-motion/door-listing.md) | 2334 | `36537ef72c5e9513e8a31f11d8c6ea9347e4a878813653ed9ffe361dc68a346a` |
| 42 | [door-listing](06-motion/door-listing.md) | 2848 | `ab2cd4e1562283ab02f0a17c5d7a5d9e0a41db4ff879dad969449f28c5fb069d` |
| 43 | [door-listing](06-motion/door-listing.md) | 2102 | `ecd7fae01c13bd513ab0545268495ce6bb5c371871ccb7092d1758bb9ee8f401` |
| 44 | [bounce](06-motion/bounce.md) | 1913 | `03a85f25ec6ed8bb146335d9925259a64c8acff33b74af216ca0f20f8aa3587d` |
| 45 | [bounce](06-motion/bounce.md) · [diagnosis](06-motion/diagnosis.md) | 3397 | `5c5880414b0be5991670b7115daf8fb64c119273df1266e1521b9e70ad8be29f` |
| 46 | [diagnosis](06-motion/diagnosis.md) · [decisions](06-motion/decisions.md) | 2842 | `c0235aab79c078b7463210b41a532eb368430964cbfb3bcfc80801b27b232606` |
| 47 | [decisions](06-motion/decisions.md) | 3151 | `4142492b8f0205b0abd1e0f1d382374405adfe17def72dd7ade1088ed0066936` |
| 48 | [ledger](06-motion/ledger.md) | 3084 | `d5c6bff3f3f5e8cd92ca027153c50f407a1a9eb3fef9fe85869b0db9c9ff4d3d` |
| 49 | [ledger](06-motion/ledger.md) | 2980 | `fd2ca77bc4ba2deba70165e45b632cc9d614595591d2fb39d3f1964b8bbe97aa` |
| 50 | [ledger](06-motion/ledger.md) · [sources](06-motion/sources.md) | 3646 | `6dbedcf9cfcf6a70c909773ad0614315afee6cea7ee18b3f4833aad2eb4050ff` |
| 51 | [sources](06-motion/sources.md) | 2289 | `18089f0f2dbbdbd698835b0204e8b3018bff01abefa9030c8989f3134fd36cd5` |
| 52 | [audit](06-motion/audit.md) | 2193 | `cf6acb10a98a5e1b67283c9e54a4022f504c2b687822c6bdf4aa2e6d0a72b0c9` |
| 53 | [audit](06-motion/audit.md) | 2247 | `f9219a76bd4d2208b7ad7b9bd6b4a9dbaac1c36c04c39010b1c44eeabc15019c` |
| 54 | [audit](06-motion/audit.md) | 2713 | `ea957749a6dce43672a23a0893a0f6bf795c98c68cf334db69e0feadca789135` |
| 55 | [audit](06-motion/audit.md) | 2797 | `91e1b04e4f23c8e9e358e06b4a69ef6c2702ecb1e18e3be2715496b9e892c808` |
| 56 | [audit](06-motion/audit.md) | 1825 | `d7f044ee3900cbd221c29ef41e823fe5f4f881ee4cfcc206c80e1bfe270fc6e1` |
| 57 | [architecture](architecture.md) | 2281 | `eaab454e5f5f7bdf11a019523819a0be675fc68b7e52049e59bc4ee64997b362` |
| 58 | [architecture](architecture.md) | 2771 | `1db944efcda75c18cef1fae95c7b3e599cfdc29243a454d6df94332351dc050f` |
| 59 | [architecture](architecture.md) | 1446 | `bb3258ffa04a9f3445e63b7e4d011166be3fbb7478091ee1db3c37c2fc1a8f63` |
| 60 | [architecture](architecture.md) | 2710 | `efda77417b2019d8ee1fea953ede7e96ff36d7cc08fa8fe090a548bcb67066c2` |
| 61 | [architecture](architecture.md) | 2431 | `ff7ca5debbcbd269fd625eae31dff99e3bb075aea40d374480402ad251a38338` |
| 62 | [architecture](architecture.md) · [contract](contract.md) | 2222 | `1e937ceec00c65a6146fa5f8590fda3beadea10dd85eb2bc51caca3d72159cbd` |
| 63 | [contract](contract.md) | 1076 | `8c8c5e2238419e745473b4a1f89f97464d49d57308b95428ef944a4481f0d703` |
| 64 | [study-door](06-motion/study-door.md) | 1316 | `26dd6d9295b8ff698adc8ebefd06e33e585f99061f8f6f02af93959d9b194ecf` |
| 65 | [study-door](06-motion/study-door.md) | 1728 | `87f27935c6cb8246b5194c5b916f2d9630c6e8ededb8929d1b14fc8bc83dfa93` |
| 66 | [study-door](06-motion/study-door.md) | 1182 | `b4707c9e4a21e87ca7f40ef75da74a9e31928a97a6171d7090376011d61d8377` |
| 67 | [study-door](06-motion/study-door.md) | 1226 | `d34b89894b158a0593833b9bf2f44ea7ac80c8c610fa51273b8db13c59f7082c` |
| 68 | [study-door](06-motion/study-door.md) | 1279 | `506828caa6a56b740b5056313b506ed2255fefdb64c066e0c50e6d5ae236a851` |

## 07 · Cinematography and direction

[Subject index](07-cinematography/index.md) · 07-cinematography-and-direction-corrected.pdf

| PDF page | Markdown destinations | Characters | SHA-256 |
| ---: | --- | ---: | --- |
| 1 | [contents](07-cinematography/contents.md) | 2818 | `7573df2cf77d427a103cc63e2824ee1ade9de5136427a45ef719ec1e6598bbda` |
| 2 | [contents](07-cinematography/contents.md) · [workflow](07-cinematography/workflow.md) | 3279 | `07012f9bd11889a5c5114ee0ebcdac803f842feab2050d3fe5303cb374a43125` |
| 3 | [workflow](07-cinematography/workflow.md) | 3141 | `949e3e9396302097aa33eac54eceffbf34ab8f9ae5bfc0932c9c234b32c35214` |
| 4 | [workflow](07-cinematography/workflow.md) | 1836 | `8765e6c7c7a4ef8492b604a24b09eaba3e7bc1e73a52b66d7538a3ca566b660e` |
| 5 | [workflow](07-cinematography/workflow.md) | 3262 | `42f8376c97110068a1b7c6376da49ebd41cdf6585c583a5d07255802d94bf5fa` |
| 6 | [workflow](07-cinematography/workflow.md) | 3379 | `1c240d6bbeb5c1058f8fbb280ed9c3bbebbf151eeebad91d21bccba59b873bde` |
| 7 | [workflow](07-cinematography/workflow.md) · [staging](07-cinematography/staging.md) | 3435 | `a367ab41e522bb88588bff87d9e504e79277c54f397f8d0aef17096b49d47c81` |
| 8 | [staging](07-cinematography/staging.md) | 3555 | `f92b9e5ecb2f652b71e96db4bb3a729a920176d253702174783a5723d7e99ca5` |
| 9 | [staging](07-cinematography/staging.md) | 2757 | `7e50283d802f453cb2fb0af83bc5b3ef68d43eabaf1bc57ad174f86d98133482` |
| 10 | [staging](07-cinematography/staging.md) · [lens](07-cinematography/lens.md) | 3103 | `d9719de0a04a0492091cf3de02a5a55b36f1a31a8cec0745f73666840fa80f5c` |
| 11 | [lens](07-cinematography/lens.md) | 3251 | `cc7d2c81d40321be7e38d62db8e1e5f0891f6d1f445444163708a4e62abae4e8` |
| 12 | [framing](07-cinematography/framing.md) | 2914 | `0ff62a19e480175ce0a34329230548f01ff15b66d6b156cd535d8ee9bba5a1ba` |
| 13 | [framing](07-cinematography/framing.md) | 3101 | `6eba64e28cd28f5320d8985bf5636719673840d3cfbbfd41b1f4dbaca584dddd` |
| 14 | [movement](07-cinematography/movement.md) | 3347 | `766cd54fca7f0388d75ff332298e617efe5ba4bcf7d09afe46e80b15a7bab07c` |
| 15 | [movement](07-cinematography/movement.md) | 2605 | `f0e27fc56e209a156bce549a40807ef3997938ad6297002936532c291fefe3c9` |
| 16 | [movement](07-cinematography/movement.md) · [shake](07-cinematography/shake.md) | 3061 | `b8ae67dd97e806b2cd35cef85db6777e912b67c54cb560a92f4cedd82a3fb314` |
| 17 | [shake](07-cinematography/shake.md) | 2048 | `7091c519eb85dbee26bc68b6570971e0b124b787881f58d0e88d7a5c040bf42d` |
| 18 | [shake](07-cinematography/shake.md) · [cuts](07-cinematography/cuts.md) | 3189 | `0339a7ec60e5b718989253a71309597c697c5462b2b3ddf81468ffbde5155a05` |
| 19 | [cuts](07-cinematography/cuts.md) | 2972 | `218bfdc73d847547fdcceb9e2c62e9b7e2e48e52040dbadd72f99af3b506154a` |
| 20 | [cuts](07-cinematography/cuts.md) | 2811 | `2e5a0befd41d2e0adb87ca60c7534f4af4607f1c7af0b97608df6936b5f20595` |
| 21 | [lighting](07-cinematography/lighting.md) | 3159 | `375fa259298af84478c3aadfa41dd6b2a693734b606a5264a7affea4d1a97c9d` |
| 22 | [lighting](07-cinematography/lighting.md) | 2779 | `f915e76c1db3fda700a28396658d068a485283d89cf6126dcb14e7d55591bd16` |
| 23 | [lighting](07-cinematography/lighting.md) · [atmosphere](07-cinematography/atmosphere.md) | 3141 | `d985bca8382bbedd8645143d139bdfe46d45733f7b02627d1f4afddd7f80e599` |
| 24 | [atmosphere](07-cinematography/atmosphere.md) | 3151 | `fcb16ca2c909408c99424fd397eaadcdc36be3f289dab394f905be8ae5613b6c` |
| 25 | [atmosphere](07-cinematography/atmosphere.md) · [preview](07-cinematography/preview.md) | 3274 | `7857c5782b0657c75006e0f08fdf79b135dc81de7088676f6b7ca842bd435322` |
| 26 | [preview](07-cinematography/preview.md) | 2992 | `6fba1961e992d05e7dd7b45513fa8ad05d3d648e31d33b0654943216cdf9fd87` |
| 27 | [preview](07-cinematography/preview.md) | 2697 | `aefe2799d3eff728e33257367814b71f8d67fc106190b07f7993e42c461ea6c8` |
| 28 | [preview](07-cinematography/preview.md) · [continuity](07-cinematography/continuity.md) | 2882 | `4456eb170b0905176ee1fb9850a1b0c917b4fabacd15e05070c1214ffc207923` |
| 29 | [continuity](07-cinematography/continuity.md) | 3454 | `ca9385a50de3a0e68dcd4d36140a30382958e0012beb59c81a4fd68e6bad5a5f` |
| 30 | [continuity](07-cinematography/continuity.md) · [workshop](07-cinematography/workshop.md) | 3501 | `6318fe35e208b31294acadde563a84f7329ef19024ab8960a41ebb5319dcbaa7` |
| 31 | [workshop](07-cinematography/workshop.md) | 3349 | `3d347489897cf824574612ab54569970111dfc23ff66401fb6dc2f559473d9c9` |
| 32 | [workshop](07-cinematography/workshop.md) | 3607 | `457f548c9854b49b66d57b04c1684071798a24a531a71799550a5ad5394f6168` |
| 33 | [workshop](07-cinematography/workshop.md) · [workshop-listing](07-cinematography/workshop-listing.md) | 3534 | `78e2c440e9101176f603533332608c9a076555eefd79d25952b8f69b14a95d16` |
| 34 | [workshop-listing](07-cinematography/workshop-listing.md) | 2874 | `9c010ab7c738528361238fba46288c4dc876ded83a38356ccdd99e29463e4087` |
| 35 | [workshop-listing](07-cinematography/workshop-listing.md) | 2422 | `f9cab329b4c219adb6787654f8ceac8b06ee0d2bc2c34518c67b19f16c25d1ab` |
| 36 | [workshop-listing](07-cinematography/workshop-listing.md) | 2313 | `a8208d95cc8f250cce1ba73d6d274f2d4f51e51d33d14ea447fbf4f4e7dd481f` |
| 37 | [workshop-listing](07-cinematography/workshop-listing.md) | 2899 | `5e5045b3894cd92db448fa669d72069072c4bed3dcf64ec44eb0beaddf635a7d` |
| 38 | [workshop-listing](07-cinematography/workshop-listing.md) · [diagnosis](07-cinematography/diagnosis.md) | 2571 | `bfb64b0eca82caf2b8aaf3c28527c351a917821b1764616645aaf6d0a5ecf500` |
| 39 | [diagnosis](07-cinematography/diagnosis.md) | 2693 | `15af0d9829a06261bc4438fbb0c68ce5f52edc4c007de9d2b6c6f22a46daf051` |
| 40 | [diagnosis](07-cinematography/diagnosis.md) · [ledger](07-cinematography/ledger.md) | 3211 | `424e7106439a7d6c5ad7ae31ec8208bdd9c652b06084865b931c45e0434579c2` |
| 41 | [ledger](07-cinematography/ledger.md) | 3434 | `e2b1e53fada3129b34b7976f17c0655b03a4f742a18ce8e5b45831c80b200e21` |
| 42 | [ledger](07-cinematography/ledger.md) · [decisions](07-cinematography/decisions.md) | 2772 | `9e730bc314218540da0c7fd928e04c7e7de6f7ab1fe1a6b7408a2f1358310787` |
| 43 | [decisions](07-cinematography/decisions.md) | 3536 | `ea414350b1618b91c82c665e78b4ba332f1d3e3df2e70c51d14f2cdacdf44ba3` |
| 44 | [decisions](07-cinematography/decisions.md) · [sources](07-cinematography/sources.md) | 3940 | `f5bb390cdfda8674ca4a5d7bba967efb4fbd38dace874c4115c8ce48f275cc11` |
| 45 | [sources](07-cinematography/sources.md) | 4180 | `4845ec6b8fe0fa2999acea52bbca7f83a1e6148e0c382d6000397853aa36d9df` |
| 46 | [sources](07-cinematography/sources.md) | 713 | `f09a8704dd20bc4ee0e2aa5b38111281123ef7b9cbf492a8e450fa5bf2716bbe` |
| 47 | [audit](07-cinematography/audit.md) | 2448 | `8e695b31798b930484d67a598edaea5add015f1c81a3b915cd602d9a456cd5b0` |
| 48 | [audit](07-cinematography/audit.md) | 2542 | `b79c2af3248aee0a874857904298576c5d29ebde815973cebd761f3bec22d1ed` |
| 49 | [audit](07-cinematography/audit.md) | 2510 | `2fa004179d614e25a42dbddbcc0c9e3ba48422cdd8b602eabbd0dcb02471c73f` |
| 50 | [audit](07-cinematography/audit.md) | 816 | `148c0404c9cd63c988c7b9db24af56eb228763518b313b0cdd512d7560a47754` |
| 51 | [architecture](architecture.md) | 2281 | `eaab454e5f5f7bdf11a019523819a0be675fc68b7e52049e59bc4ee64997b362` |
| 52 | [architecture](architecture.md) | 2771 | `1db944efcda75c18cef1fae95c7b3e599cfdc29243a454d6df94332351dc050f` |
| 53 | [architecture](architecture.md) | 1446 | `bb3258ffa04a9f3445e63b7e4d011166be3fbb7478091ee1db3c37c2fc1a8f63` |
| 54 | [architecture](architecture.md) | 2710 | `efda77417b2019d8ee1fea953ede7e96ff36d7cc08fa8fe090a548bcb67066c2` |
| 55 | [architecture](architecture.md) | 2431 | `ff7ca5debbcbd269fd625eae31dff99e3bb075aea40d374480402ad251a38338` |
| 56 | [architecture](architecture.md) · [contract](contract.md) | 2222 | `1e937ceec00c65a6146fa5f8590fda3beadea10dd85eb2bc51caca3d72159cbd` |
| 57 | [contract](contract.md) | 1076 | `8c8c5e2238419e745473b4a1f89f97464d49d57308b95428ef944a4481f0d703` |
| 58 | [study-lens](07-cinematography/study-lens.md) | 1950 | `7f80d72935b03c13408d1ad437d2c8478fef3faab19276713bd0d55d8ced05cf` |
| 59 | [study-lens](07-cinematography/study-lens.md) | 1842 | `96c9599821921356931ec7186d91e8cb00d76c9c3a218816faf01a9afc5a5fbb` |
| 60 | [study-lens](07-cinematography/study-lens.md) | 1612 | `2911c4f7b8e42e8157b00c5831620d71d84516dc7778e05380a9cba3919ff337` |
| 61 | [study-lens](07-cinematography/study-lens.md) · [study-motion](07-cinematography/study-motion.md) | 1531 | `911e1acc8130fe1e9000fa9f25447b05a7055b9731443f4f61374599438e40f2` |
| 62 | [study-motion](07-cinematography/study-motion.md) | 1483 | `5c8199f46e54b0b344798d8d6e5ab47715d6357283dcd460d4d0d0ddf83ed4cb` |
| 63 | [study-motion](07-cinematography/study-motion.md) | 1775 | `6f2f968c5672a3303b0a6360adc407c5cfae60817819c59952beaeea2d2aa733` |
| 64 | [study-motion](07-cinematography/study-motion.md) · [study-workshop](07-cinematography/study-workshop.md) | 1765 | `f18530bf8b9886fa0cc7ed2ff292557362386b5aae6ebffa6bce8043fabadb94` |
| 65 | [study-workshop](07-cinematography/study-workshop.md) | 1832 | `1ab0ade4e277a2495058c25eb6949429c7f8649f3fb33ef014d3efe095673dbd` |
| 66 | [study-workshop](07-cinematography/study-workshop.md) | 2832 | `40e749b6a046c924a64951eae006c53b9427bc009ddac6d295c87a8ecf519a78` |

## 08 · Environments and natural phenomena

[Subject index](08-environments/index.md) · 08-procedural-environments-corrected.pdf

| PDF page | Markdown destinations | Characters | SHA-256 |
| ---: | --- | ---: | --- |
| 1 | [contents](08-environments/contents.md) | 2861 | `05c2cc22e015f74c43ff60d3e45c1948b664af4c35c3d75d76b2fb233c0b1bc4` |
| 2 | [contents](08-environments/contents.md) | 3596 | `0aa9488606549168074afa36cbc55e35bfdc7dfc7a990017d8bca3d83c572a76` |
| 3 | [contents](08-environments/contents.md) · [workflow](08-environments/workflow.md) | 3482 | `c283d368bbd910312fb0f6f1dcd116cf1635c9a258622610775734084152d367` |
| 4 | [workflow](08-environments/workflow.md) | 3376 | `abdcbaec7437e29587d415b6738d7d34ace7db0b4c5f6e387c0d1c97f9c95fd4` |
| 5 | [workflow](08-environments/workflow.md) | 3357 | `d5c15138c2c22f39bb8d2a790e1c434733acf011f036e6ddedfac7586dad3f3b` |
| 6 | [workflow](08-environments/workflow.md) · [fields](08-environments/fields.md) | 3301 | `177000000ed80c029869c9c9e9ffcc11c883db08a0a6286db1f81aa8ed8e57c7` |
| 7 | [fields](08-environments/fields.md) | 2915 | `c8a352f32314eb9fa37c93b4d7800549521f84f37706192da287c4d44ea424ba` |
| 8 | [fields](08-environments/fields.md) · [terrain](08-environments/terrain.md) | 3337 | `ab23b199884f6dfde246c0334ed835763f1645c20cb36e066c14ac41bf8770e3` |
| 9 | [terrain](08-environments/terrain.md) | 3300 | `09628a73622bd9ed7885ecee075123e36c67722d728ced424e37f776027afa09` |
| 10 | [terrain](08-environments/terrain.md) · [erosion](08-environments/erosion.md) | 3422 | `f4dc9511b54be085344ee788438686b737a298df6712c8346d367074e7241d96` |
| 11 | [erosion](08-environments/erosion.md) | 3085 | `4e213373310fafca324bf1c99617800ee4da82e318ae7af375f480484921da9f` |
| 12 | [erosion](08-environments/erosion.md) · [water](08-environments/water.md) | 2935 | `8b541f0d632c589fc12c46fbe404c0dc00048d4c06f2a44f30275353b38334da` |
| 13 | [water](08-environments/water.md) | 3430 | `ce3ea7d4322fd1ce46a9461dbd941a59310fb1b61e841f19aca024f3793b19a5` |
| 14 | [water](08-environments/water.md) | 3217 | `f63faf680913565bee84feb7fdc188248ea66cb0856cab10dbea7803693b8b37` |
| 15 | [water](08-environments/water.md) · [vegetation](08-environments/vegetation.md) | 3400 | `89d99951d143209ab8298253a1eccc2f54a93e32be8d3a8776e7333e8996ff99` |
| 16 | [vegetation](08-environments/vegetation.md) | 2916 | `0447fdc902d27ef2283a345de6121525b3b297f5850a931b467dd9e4f150ce14` |
| 17 | [vegetation](08-environments/vegetation.md) · [placement](08-environments/placement.md) | 3530 | `a3c029e881deb9e079d888f7fcc3d062cfbb29ac16ef97f8bb8d855c17ca4611` |
| 18 | [placement](08-environments/placement.md) · [wind](08-environments/wind.md) | 3272 | `edef59c9bf76d80fbb7a99b7d0217216917c2f8a0c445740f009668ecb9f93d2` |
| 19 | [wind](08-environments/wind.md) | 3134 | `5a46cdbde7e186dbf31202f0981d0e4170aa0786539a62cd87d40acdb807f268` |
| 20 | [wind](08-environments/wind.md) · [rain](08-environments/rain.md) | 3447 | `a82cdce54bdc10fef45c76b79ca84c840294e3fe4933c3147187b04ad7a3df7c` |
| 21 | [rain](08-environments/rain.md) | 3327 | `71775c610c4d082b44213a34578c50782cf4edb68bb38750b78d2cd4dc1c7eb5` |
| 22 | [rain](08-environments/rain.md) · [sky](08-environments/sky.md) | 3344 | `e359eed492328e7ae98621da6e3d8e25b116bf891d6e3cbff8e288d18e948e71` |
| 23 | [sky](08-environments/sky.md) | 3436 | `889f363e65fc88a32ff8aefc4cd9635bf0a463aa97848d0323984693676d7093` |
| 24 | [sky](08-environments/sky.md) · [performance](08-environments/performance.md) | 3304 | `0fa737ae65f0f2c10821f2b82bc454b7ca99a1f93413c56b52c5fc50a3ee0cb0` |
| 25 | [performance](08-environments/performance.md) · [forest](08-environments/forest.md) | 3341 | `c33c6ec293391ec204499744755d9a6106b1d0f86768952c297ba0d54cb7a7cf` |
| 26 | [forest](08-environments/forest.md) | 2958 | `3251ad6e7cd87ea4b6a874295138aac45504113c501ad2a4b7e8d1670c669bde` |
| 27 | [forest](08-environments/forest.md) | 2944 | `e0688e00e99d9193228e566d5df7e3d236f9a37990bc78aa31827d9bfe876a77` |
| 28 | [forest](08-environments/forest.md) · [field-listing](08-environments/field-listing.md) | 3631 | `e0b1a54e2e151ea4687fe4bd5e91338c4b509464bdbe02a490b1aa330c684022` |
| 29 | [field-listing](08-environments/field-listing.md) | 1591 | `48665853a03918ebeaa11fdd987fb73e3712f0ea16edfab9f7386702c4597ea3` |
| 30 | [field-listing](08-environments/field-listing.md) · [terrain-listing](08-environments/terrain-listing.md) | 2190 | `18658db8f8b1ca45716a8f224e74e2ccd2f9dead8c29ee8c6b140db57973120c` |
| 31 | [terrain-listing](08-environments/terrain-listing.md) | 2222 | `747d26eda3987bd5249a079b5f5de6e0bfb941cbc0f882a9f9a3b49d05b6fc76` |
| 32 | [terrain-listing](08-environments/terrain-listing.md) | 1858 | `42bc84b0a393543734647768b81717214c5552f0a8e12bf9694fe1416c427178` |
| 33 | [terrain-listing](08-environments/terrain-listing.md) | 2167 | `7b078d10142cab9b68642e11f79fca41266018931c6f19a49495b4a29ef5701f` |
| 34 | [terrain-listing](08-environments/terrain-listing.md) · [water-listing](08-environments/water-listing.md) | 2702 | `df7c3c75c888bd4c33237d4ca535a387f252394d25fe43fa6294a66f8afffede` |
| 35 | [water-listing](08-environments/water-listing.md) | 2522 | `ba0c4807c8d08b419a2ce1467438804c385ca11093b8178fba541d41450e7ba5` |
| 36 | [water-listing](08-environments/water-listing.md) · [plant-listing](08-environments/plant-listing.md) | 2194 | `652cdc294a53fc1acc20bcf512cacf2765cc305ecced47cbb5ccc2628c63e3db` |
| 37 | [plant-listing](08-environments/plant-listing.md) | 2188 | `09ee7c1035ca97f1941a7ac35cdf78c908a71f102411df6d9ec856c827e892ca` |
| 38 | [plant-listing](08-environments/plant-listing.md) | 2198 | `b1c08c50e5ee15489146a0afffa666f269a0b5b945531e7186bcf50279c3dd66` |
| 39 | [plant-listing](08-environments/plant-listing.md) · [wind-listing](08-environments/wind-listing.md) | 2665 | `b4ec29c3ff78791ab747cb89d39c2773256c756b35c84b7735c14932585fbe29` |
| 40 | [wind-listing](08-environments/wind-listing.md) · [weather-listing](08-environments/weather-listing.md) | 2336 | `34a1bcfa8dd729d609dc0c1cdc0b86af57bb4bb40db5cd321f0919901690af6a` |
| 41 | [weather-listing](08-environments/weather-listing.md) | 2456 | `df41d87a086131f8b423447efed10a21bd08d42d11e0311eb378c3aaf1e67153` |
| 42 | [weather-listing](08-environments/weather-listing.md) | 2475 | `8177e78eeab3502c2ab8385886ff2a5644b3ec6acccdd56413c77d8585daa2d9` |
| 43 | [weather-listing](08-environments/weather-listing.md) · [forest-listing](08-environments/forest-listing.md) | 2530 | `7e15bc2b2cf7459a084ca24c25bd69bf9391be6a6afc925c3fc69adcb49cce7e` |
| 44 | [forest-listing](08-environments/forest-listing.md) | 2664 | `3d9c94534398a5bf670112b9a61600a7455c6d7632af44c5082d2515bc40f3a3` |
| 45 | [forest-listing](08-environments/forest-listing.md) | 2477 | `d1c86269d7e6eb20ace1bccf173ba2ec56e3adcae6a338117daf8c5dfd74cfe2` |
| 46 | [forest-listing](08-environments/forest-listing.md) · [diagnosis](08-environments/diagnosis.md) | 3006 | `b51f10d4dbc03dd00498dcad91ecef8cedcde4585adcfa54ddca2f27152c3386` |
| 47 | [diagnosis](08-environments/diagnosis.md) · [ledger](08-environments/ledger.md) | 3651 | `a2e9e767775aa54b23785fa1ea58192f4b96d7d5493e47c3c06f7fd428f58586` |
| 48 | [ledger](08-environments/ledger.md) | 2885 | `83af658118875a809c67b196ab7ac614f59c7027452560f719d308a7f0a46a59` |
| 49 | [ledger](08-environments/ledger.md) · [decisions](08-environments/decisions.md) | 3039 | `527c35ed635560509c0de78b59e122eece122243428cecd3460cffcd7339c7af` |
| 50 | [decisions](08-environments/decisions.md) | 2407 | `6eee3b49c43e5f23132d6f57b1c86b6c83f0837008e337d9b4e7b80165bb10e3` |
| 51 | [decisions](08-environments/decisions.md) · [sources](08-environments/sources.md) | 3874 | `e4973a97129643ff26e5c4ac9cda5be26ceef94825ea4c6f056366d7179d85d6` |
| 52 | [sources](08-environments/sources.md) | 1976 | `e961168c913fc647e19bd030284fe106a976d08a02a7f47fba6183d0d18f270e` |
| 53 | [audit](08-environments/audit.md) | 2176 | `2d5cac1a8d1d75db91ad66c58f946cd53cbf03783eb3bdd6f1a0ce9a7d8e03af` |
| 54 | [audit](08-environments/audit.md) | 2671 | `7eab3ef5a260107a2a40164e79d9a4e33d4083efc27dd1e343ea47c495acf6f7` |
| 55 | [audit](08-environments/audit.md) | 2661 | `2032d820bc1bcf0772e0b5a36b0477ea62b53d81a7414968b93d6ec826cd9859` |
| 56 | [audit](08-environments/audit.md) | 2630 | `b9bc160b6eb5ad47fa9dbafde7de319994a0aa5c37c6e5009543acbda5794490` |
| 57 | [audit](08-environments/audit.md) | 1119 | `8967b7d9669ce8e8ba4987ac156f6b7a4375b82ee753cf71e50a6f6fb519e859` |
| 58 | [architecture](architecture.md) | 2281 | `eaab454e5f5f7bdf11a019523819a0be675fc68b7e52049e59bc4ee64997b362` |
| 59 | [architecture](architecture.md) | 2771 | `1db944efcda75c18cef1fae95c7b3e599cfdc29243a454d6df94332351dc050f` |
| 60 | [architecture](architecture.md) | 1446 | `bb3258ffa04a9f3445e63b7e4d011166be3fbb7478091ee1db3c37c2fc1a8f63` |
| 61 | [architecture](architecture.md) | 2710 | `efda77417b2019d8ee1fea953ede7e96ff36d7cc08fa8fe090a548bcb67066c2` |
| 62 | [architecture](architecture.md) | 2431 | `ff7ca5debbcbd269fd625eae31dff99e3bb075aea40d374480402ad251a38338` |
| 63 | [architecture](architecture.md) · [contract](contract.md) | 2222 | `1e937ceec00c65a6146fa5f8590fda3beadea10dd85eb2bc51caca3d72159cbd` |
| 64 | [contract](contract.md) | 1076 | `8c8c5e2238419e745473b4a1f89f97464d49d57308b95428ef944a4481f0d703` |
| 65 | [study-fields](08-environments/study-fields.md) | 2087 | `c25a6bd6d9432028ba288acb09298803f12535bf0aceced4d4719a8559f030cc` |
| 66 | [study-fields](08-environments/study-fields.md) | 1609 | `2c3230bc65dcfbe18cb24e285dbac1b4ee7322f92417c83556dcf6e7818703ad` |
| 67 | [study-fields](08-environments/study-fields.md) · [study-terrain](08-environments/study-terrain.md) | 1477 | `817e9a6e0bf40643bbe03bad2a5a7788375fef1cbad55c68514b26b343d90f19` |
| 68 | [study-terrain](08-environments/study-terrain.md) | 1386 | `219f1f7b8ba48254470b85b7f698db434959051bc545bf66d3c527d5ad599296` |
| 69 | [study-terrain](08-environments/study-terrain.md) | 1454 | `9447a47385aad30a475a96dc1cd4e746d0b9001a8a77ccef2cfdabb127859300` |
| 70 | [study-terrain](08-environments/study-terrain.md) | 1373 | `9da167d3855ae4000c6e5b5bc196d9aaf76af4c982b35ff08ad964b8223a6eca` |
| 71 | [study-terrain](08-environments/study-terrain.md) · [study-drainage](08-environments/study-drainage.md) | 1309 | `31b89943ae1b27c5168549dfb978c2b34ab0e520450e7118eddf3a6a48bdac7f` |
| 72 | [study-drainage](08-environments/study-drainage.md) | 1222 | `fd4c266e8f49bba1dd3ae5d3860a42d0b71f507d4a9ef10d744a81aa8c854cdc` |
| 73 | [study-drainage](08-environments/study-drainage.md) | 1500 | `620161041be4f47d5c91aa15d22aa8990e936c1d4d1895892ac4507b84e3f2d1` |
| 74 | [study-drainage](08-environments/study-drainage.md) | 1807 | `c80c09f764129e6ad7cfce7762ed659d82e6313b155c053ed2a38aa401f31e3f` |
| 75 | [study-drainage](08-environments/study-drainage.md) · [study-water](08-environments/study-water.md) | 1653 | `fbb62f6f79e13b50a37ac8ec0f928f22e70e4be95d31e58ab386dce399c5590f` |
| 76 | [study-water](08-environments/study-water.md) | 1869 | `39ab988539d6ab4b29867075665d7969051b2b183813deaa9f6bf01cc4ea8769` |
| 77 | [study-water](08-environments/study-water.md) · [study-plants](08-environments/study-plants.md) | 1313 | `6a110327d895dfdb3c1eff9fa1f5b5f6519511bcf7ff69c157dee347dfef1efb` |
| 78 | [study-plants](08-environments/study-plants.md) | 1942 | `bc51aa0c8c293a6495915ab106fd1b59a75f4119d0bb55e7498f711223aa1e47` |
| 79 | [study-plants](08-environments/study-plants.md) | 1772 | `adf9b40889d073d087b7b72b50175ebc4e593e0d917bc9234a1183a3e159461e` |
| 80 | [study-plants](08-environments/study-plants.md) | 1708 | `ec83c921e005e710a016270eccb9a7009b2483e6e40d32cb5b9b41ba6ed164c0` |
| 81 | [study-plants](08-environments/study-plants.md) | 1821 | `b35b99b46c3ce97752d4a44f14108cbb4049a8be3e2abd1af5095bc8bb4a0b72` |
| 82 | [study-plants](08-environments/study-plants.md) · [study-wind](08-environments/study-wind.md) | 1450 | `69c99007b190824fadc378559f95593419f5502397cecb05b2444e434f8d75f1` |
| 83 | [study-wind](08-environments/study-wind.md) | 1712 | `5ae64639535a6053679bc26f883dac6ce99a600fc2f3a709f69485ec1fca236b` |
| 84 | [study-wind](08-environments/study-wind.md) · [study-rain](08-environments/study-rain.md) | 1431 | `deeba3d53c2334efebaf9c5bc5602b7f6d764a19a99647c66b96819ec2053b1f` |
| 85 | [study-rain](08-environments/study-rain.md) | 2047 | `737b7242f221d4c96b6768e0c93c8248d243d46f909b0e2a0c749ef246167cc2` |
| 86 | [study-rain](08-environments/study-rain.md) | 1652 | `53ace8894a5ee5f49188eaf4622378bdc596f19f7059ab9e9de8b50fb95dc6d5` |
| 87 | [study-rain](08-environments/study-rain.md) · [study-sky](08-environments/study-sky.md) | 1238 | `63c60488c4d66a3c401ea57e993ec47c4889b8b77520590e5a19a8b7fae1e57b` |
| 88 | [study-sky](08-environments/study-sky.md) · [study-forest](08-environments/study-forest.md) | 1460 | `cee4b2d63784e4ba268e0c75e5daea72939d380aa0692a3f82ebcb3c31049989` |
| 89 | [study-forest](08-environments/study-forest.md) | 1898 | `a545ab086b2f6f948c1006e5cba87c709b2068941e9dd0dc1185fcb0d4c9d23d` |
| 90 | [study-forest](08-environments/study-forest.md) | 1520 | `30317c18719639b3218753aa83326929aebd8a062ad9ba8a39e72c2edce20030` |
| 91 | [study-forest](08-environments/study-forest.md) | 838 | `8a5fe77122c27448e6f098e2b91578816b58236ddbb24c54b292551eb9f13d9f` |

## 09 · Temporal rendering and optics

[Subject index](09-rendering/index.md) · 09-temporal-rendering-corrected.pdf

| PDF page | Markdown destinations | Characters | SHA-256 |
| ---: | --- | ---: | --- |
| 1 | [contents](09-rendering/contents.md) | 2942 | `8e2ae2fd41213b39e7084b22bef55d76a9867fc96698ff4624c4109128cfb485` |
| 2 | [contents](09-rendering/contents.md) | 3509 | `67434ccc082c92aa095d6b3959bd182de21ab3f2b25d847592f0aca9e89e6c28` |
| 3 | [contents](09-rendering/contents.md) · [workflow](09-rendering/workflow.md) | 3301 | `e248afbffd83f2da8b63b5a6330b90f930a688954890a59faa9b20dfd180e64c` |
| 4 | [workflow](09-rendering/workflow.md) | 2119 | `6f1020bd4ca683a249bc465d361884eda22f5762530ad610f2623f6d71ce7981` |
| 5 | [workflow](09-rendering/workflow.md) · [frames](09-rendering/frames.md) | 3271 | `e0f439d494c7b027396695854a2c2ade9e312789830043c5ffbaa017ba4dea32` |
| 6 | [frames](09-rendering/frames.md) · [capture](09-rendering/capture.md) | 3243 | `aa579c13094f185377f4060241b2341ac9ed2b43d38f521327c732a831e05c04` |
| 7 | [capture](09-rendering/capture.md) | 2927 | `3ef6ae89b9ad875aa9f97d1706a7e2d6ff186b007e3077ede6f4d4634dbeb76e` |
| 8 | [capture](09-rendering/capture.md) | 2705 | `f7996f8f88933dffdf9e946889483cc532eacc49e9acf8835e527217d85c4308` |
| 9 | [capture](09-rendering/capture.md) | 2553 | `d686e943db5120a7ddacdebe952b4a10ab293903cd9acffd34bf97bd3f44ebda` |
| 10 | [capture](09-rendering/capture.md) | 2462 | `62e962748350852a0c0fcc3f944823b578b90284033d0d6faef183780a9c0ee6` |
| 11 | [capture](09-rendering/capture.md) · [shutter](09-rendering/shutter.md) | 3174 | `497e1b89333d0c8d43916e14ffac848e3c8d9be570cb5b413635b44b706c1343` |
| 12 | [shutter](09-rendering/shutter.md) | 3361 | `268ef68e7aa27e1fe7c81a80b63abddf603d1ae19dfa0665347b51de40094f30` |
| 13 | [shutter](09-rendering/shutter.md) · [accumulation](09-rendering/accumulation.md) | 2863 | `6bbe5cf75fc6cf35996e23b55abf25f767c4b1555e3d6e4065a882922964e64a` |
| 14 | [accumulation](09-rendering/accumulation.md) | 3054 | `f62b5a1280a20eaa8347df0c366309d280bb24c366b2432beccfca6dfc9e5462` |
| 15 | [accumulation](09-rendering/accumulation.md) | 1973 | `461219c72929cffc2556c353b786ed329f0cbe7e37986ee6bea5096f88a45a93` |
| 16 | [accumulation](09-rendering/accumulation.md) | 1742 | `a230fa16dcd323c5f6a5733d64c9241e397f4040b7b44ad3e2c68c14db518a58` |
| 17 | [accumulation](09-rendering/accumulation.md) | 3389 | `0b8a01b5337e8d6a8b62a4d7f93e7571734d7cf77e1580a085197525d8ebe7cb` |
| 18 | [accumulation](09-rendering/accumulation.md) · [velocity](09-rendering/velocity.md) | 2700 | `282bb50862e916ad4150a159509545a619184dd924fd52700df0431160bb2fb5` |
| 19 | [velocity](09-rendering/velocity.md) | 3280 | `0c566b57d3f759ddc8afdb893dad3ea25a025ded2365428e80211d7dbc0973fe` |
| 20 | [velocity](09-rendering/velocity.md) | 2359 | `5173a8dcbcdbb383e970bfdbfb40aff12565b779dc50a1c8bf0fc4f989b4d5d0` |
| 21 | [velocity](09-rendering/velocity.md) | 1753 | `b1ceb7cf890d3556f96d35951047689f3b0113673d7aa9d1a9b1be0052fd9330` |
| 22 | [velocity](09-rendering/velocity.md) · [taa](09-rendering/taa.md) | 2504 | `5dbebab3f8898cab50ce2907cc745d30a7f94a3f9f6fe0ca4a7294be75975986` |
| 23 | [taa](09-rendering/taa.md) | 3038 | `c59b823bb4f37731ec695b8cd448b0bd32746e9ef68da78272c6b4c8f10b1e5d` |
| 24 | [taa](09-rendering/taa.md) | 3255 | `6a6211d28694b0abb3f0cf09c0849415265902c76a075217426471ec6096a6c2` |
| 25 | [taa](09-rendering/taa.md) · [optics](09-rendering/optics.md) | 2847 | `58de876d106869494994fe45baf4ac62a2da936397a898a63aab13dbe7708622` |
| 26 | [optics](09-rendering/optics.md) | 3278 | `0065c42da81db0046f9692c529db37020f2f7d5862664e7c9383373a2b620d4f` |
| 27 | [optics](09-rendering/optics.md) · [path-tracing](09-rendering/path-tracing.md) | 2651 | `3eb79734096427364d0294f0d548b2c6083c878dcb55485d55612a10ca9401ed` |
| 28 | [path-tracing](09-rendering/path-tracing.md) | 3265 | `6b79a1f51d53af35ca5d460c2a3e9284ac9b63fa4c43463e0b83a119a26b63d6` |
| 29 | [path-tracing](09-rendering/path-tracing.md) · [wheel](09-rendering/wheel.md) | 3180 | `bb7119d4e59bcd744c5415da78f5149b0cc0df359e0c5640983222a8eb6b19ef` |
| 30 | [wheel](09-rendering/wheel.md) | 3279 | `2f4f2c3a08f3cd3849a195135fbd1816a00ca870776b5ae03b76236c38fa2e3c` |
| 31 | [wheel](09-rendering/wheel.md) | 2542 | `a0f4f9f91d6a64bfb36e9086088eb4759dd8f6eebe4429b298ffb1787ebc54e7` |
| 32 | [wheel](09-rendering/wheel.md) · [wheel-listing](09-rendering/wheel-listing.md) | 2442 | `6070e680a49865fdde4ee976f6caa139375ae9eb784bcbca4886182199e55375` |
| 33 | [wheel-listing](09-rendering/wheel-listing.md) | 2535 | `fb3e54e67077e1a59da64a4fd94ed2b4cb38d3abcf88bb42455f3aaedf0ae8be` |
| 34 | [wheel-listing](09-rendering/wheel-listing.md) | 2011 | `974fe6c0d636731260b0e2f4b14d7caa85039145bd1bf6d9f1e5e6407aa1349b` |
| 35 | [wheel-listing](09-rendering/wheel-listing.md) | 2105 | `77227bb9393b64214cfe403ddb098178e89989adcf9f19e47e80c59c8737ae09` |
| 36 | [wheel-listing](09-rendering/wheel-listing.md) · [pipeline-listing](09-rendering/pipeline-listing.md) | 1959 | `107043b495e549b3c812603041abe4319c03e90ee017c96a27a3429e25cc0dbf` |
| 37 | [pipeline-listing](09-rendering/pipeline-listing.md) | 1603 | `564ffef26bb75d8ba253a2617c73f7b333698dc7251b96b3c45837b86d8566b3` |
| 38 | [pipeline-listing](09-rendering/pipeline-listing.md) | 2400 | `89e85066f855023de8eb66e42974c8fc3e153b7c6dfe7c747d39c692309a3604` |
| 39 | [pipeline-listing](09-rendering/pipeline-listing.md) | 1920 | `65deef79e0e2fef5469a183f739877f11cf2886fd3a32a656ca98a19766825fe` |
| 40 | [pipeline-listing](09-rendering/pipeline-listing.md) · [diagnosis](09-rendering/diagnosis.md) | 2166 | `806560b3d1297d4f814bde639d2c77c5c77786df18a3bd253daabecf96ed0ac0` |
| 41 | [diagnosis](09-rendering/diagnosis.md) · [ledger](09-rendering/ledger.md) | 3102 | `2b82cd008ec7ed995a7fdfc4604cb777f82a1fcbcd23a161db8ec9b94e8bd469` |
| 42 | [ledger](09-rendering/ledger.md) | 3199 | `d299347468a1fd03e179f81d8689aba1251c6121450520f3fbe5c3bc45ecccf5` |
| 43 | [ledger](09-rendering/ledger.md) | 3192 | `24bcd4d69af91b23423bde69b5a6a2d1e6d8b894567c5eb38b8a441bc0e4ab0d` |
| 44 | [ledger](09-rendering/ledger.md) · [decisions](09-rendering/decisions.md) | 3065 | `24cc1e7e8b31a5d8fbd1bad2324b40dc52d84fb7ce99e3e99abc38ab2b2bbc34` |
| 45 | [decisions](09-rendering/decisions.md) | 2998 | `89439de36c3d2e331adf2f3a45cf986b7469d6a919d1dfac232a2af60c4ffdef` |
| 46 | [decisions](09-rendering/decisions.md) · [sources](09-rendering/sources.md) | 2637 | `4b5e101a2684cd8c851a5feddf189cbc9182f5a4c507c093aac9dfac20df2b50` |
| 47 | [sources](09-rendering/sources.md) | 3475 | `1ce986cd6c2b862dcc4c17ca876bb97eeaf38c76f0f7f3870bf171f7c4a2cda8` |
| 48 | [sources](09-rendering/sources.md) · [numerical-checks](09-rendering/numerical-checks.md) | 3048 | `3867fe94e2e6ac9381b5d1f5ca87d0b734687a70ac3a9c4caf2c075545689e6a` |
| 49 | [numerical-checks](09-rendering/numerical-checks.md) | 2453 | `8bf8bca9b9a849b18ceaa79c99e01967b451eae6cad957967083c9150b72fb23` |
| 50 | [audit](09-rendering/audit.md) | 2229 | `5eb5c9248407389daada3293ddb30142b7f284f084ba32a6aae7864bb71cc25d` |
| 51 | [audit](09-rendering/audit.md) | 2333 | `d2ee6e6a9c232e92014a3424952ca1f974bcc3b7f0355ca324bf75385f699042` |
| 52 | [audit](09-rendering/audit.md) | 2278 | `849f1d0f6ebec8412b64a153463fd21b1f28037371f59f3e574ae4bdc807d3b1` |
| 53 | [audit](09-rendering/audit.md) | 1747 | `2cf7d3c789189b1284a44485a678f45dcbdb44bf2324cdb5e31adb43c18e60c4` |
| 54 | [architecture](architecture.md) | 2281 | `eaab454e5f5f7bdf11a019523819a0be675fc68b7e52049e59bc4ee64997b362` |
| 55 | [architecture](architecture.md) | 2771 | `1db944efcda75c18cef1fae95c7b3e599cfdc29243a454d6df94332351dc050f` |
| 56 | [architecture](architecture.md) | 1446 | `bb3258ffa04a9f3445e63b7e4d011166be3fbb7478091ee1db3c37c2fc1a8f63` |
| 57 | [architecture](architecture.md) | 2710 | `efda77417b2019d8ee1fea953ede7e96ff36d7cc08fa8fe090a548bcb67066c2` |
| 58 | [architecture](architecture.md) | 2431 | `ff7ca5debbcbd269fd625eae31dff99e3bb075aea40d374480402ad251a38338` |
| 59 | [architecture](architecture.md) · [contract](contract.md) | 2222 | `1e937ceec00c65a6146fa5f8590fda3beadea10dd85eb2bc51caca3d72159cbd` |
| 60 | [contract](contract.md) | 1076 | `8c8c5e2238419e745473b4a1f89f97464d49d57308b95428ef944a4481f0d703` |
| 61 | [study-lens](09-rendering/study-lens.md) | 1705 | `071d06bc5825d482d96ae006f16fb2efb8436e609e0895caa9835faa8f965836` |
| 62 | [study-lens](09-rendering/study-lens.md) | 1759 | `b8da5bd5ba647e2efef9f628acc2c1b5590e566d9d38d141efc3c98236aa8e92` |
| 63 | [study-lens](09-rendering/study-lens.md) | 1520 | `3bcf671ee6555a798cea769533c33160337eb0ff0484b8d655d6b91a962ea809` |
| 64 | [study-lens](09-rendering/study-lens.md) · [study-shutter](09-rendering/study-shutter.md) | 1696 | `91e2393ead7888ec08bcb575f9ad7aedd8c2c32ea72adafd047555e81bcde8e8` |
| 65 | [study-shutter](09-rendering/study-shutter.md) | 1642 | `1416854e039a42b1f60dc10933f5e6cf7e1a5ce0d4b554d60a65247646055415` |
| 66 | [study-shutter](09-rendering/study-shutter.md) · [study-velocity](09-rendering/study-velocity.md) | 1550 | `e465514a2f3fabfe1daeb1bd65ed4b1bb6ee28a6f21ac944ad5869270f88b573` |
| 67 | [study-velocity](09-rendering/study-velocity.md) · [study-focus](09-rendering/study-focus.md) | 1792 | `e7c20bbfb535f5ed8a95f24a2224e4d1d9c28c717981132f0943c789d2131c80` |
| 68 | [study-focus](09-rendering/study-focus.md) | 1763 | `110aeb3abaa0c6384ff9e2929b66ede17398ec260b5a9f3687d1d03f3206983f` |

