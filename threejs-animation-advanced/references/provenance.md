# Source inventory and interpretation

[Entry point](../SKILL.md) · [Reading paths](routes.md) · [SHA-256 inventory](source-hashes.json)

The library combines the original production sources, six PDF guides and two human research packages. The production workflow, adaptation guidance, Level 5 checks and shot sampling tool combine those materials with the user's quality requirements.

| Material | Location and use |
|---|---|
| Human construction and rigging · 31 Markdown files | [Guides 14 and 18](guides/index-human-14-18.md) from human-construction-14-18-corrected.zip, including [design revisions](guides/construction-revisions.md) and [historical findings](guides/coverage-human-14-18.md) |
| Human motion · 36 Markdown files | [Guides 19–21](guides/index-human-19-21.md) from human-motion-19-21-aligned.zip, including the [shared v2 schema](guides/interface-human-19-21.md) and [coverage](guides/coverage-human-19-21.md) |
| All 173 original Markdown files | [Original guide index](guides/index-04-09.md), with [page map](guides/coverage.md), chapter indexes, cross-links, corrections and six source listings divided into studies |
| Corrected edition | [Source ZIP](corrected-research-guides.zip) contains all six PDFs, their accompanying source modules and correction report. Consult it when mathematical typesetting or source indentation is ambiguous. |
| Figure sources and review | The earlier PDFs in `corrected-research-guides/.working/` support the original diagram links. [Review](corrected-guides-review.md) documents unresolved implementation issues. Preserve the hidden subfolder when moving the skill. |
| Previous production skill | [Research navigation](source-navigation.md), [180-page index](sources/page-index.md), [manifest](sources/manifest.md), text, embedded listings, motion notes and fact-video study |
| Creative and production code | [Kit](../assets/kit/README.md), [contact demo](../assets/demo/scene.mjs), tests and [capture utility](../assets/kit/render.py) |
| Earlier entry text | [Archived instructions](../assets/original-instructions.txt) retained verbatim for comparison. Its paths refer to the skill root. Only the new root entry governs the workflow. |

The inventory contains 238 preserved files. The original six-guide index moved to `guides/index-04-09.md` with its hash unchanged. The combined index and the 67 integrated human research files are outside that inventory. The integrated edition consolidates duplicate schema and builder listings and updates navigation. Each hash is for the exact source bytes at the corresponding package-relative path. A generated Python bytecode cache was excluded. Authored instructions, metadata, this inventory and the new review script are separate from the preserved material. The local Three.js dependency and browser tools are runtime requirements for their respective examples, not bundled source material.

### How to read historical claims

Use the project's actual version and dependencies. Check [known conflicts](routes.md) and the subject audits before adapting a listing. Use the corrected examples where applicable and keep the [remaining forest issues](corrected-guides-review.md) in view. Check behavior in the new shot. Preserve original source statements about missing files, renderer support, timings and previous tests as evidence of what the author reported at the time. They do not describe the current machine.

When a past example prescribes a particular landscape, camera, preset or workflow, extract the underlying technique and apply the [adaptation rules](adaptation.md). Neither the old demo nor any study is a universal starting scene. Code and tests inside the source archive are references. Inspect them before selectively adapting them.
