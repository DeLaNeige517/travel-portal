# Still review

Status: PASS_APPROVED_V03

## Candidate v03 — current recommendation

- Candidate: `first-frame/candidates/tc04-volcanic-plateau-dawn-candidate-v03.png`
- Prompt: `prompts/still-v03.md`
- Technical metadata: PNG, 1672×941, SHA-256 `2bf679dd28bee9f6c5318369c1e6d5a1d623a2f4320ab1781efcd1d452f1f653`.
- Codex visual decision: `PASS`; the user explicitly approved candidate v03 on 2026-07-22.

### Visual findings

- The humid forested basin, rain-dark basalt, moss and low valley mist read as a subtropical western-Yunnan volcanic impression rather than the colder bare-rock landscape of v01/v02.
- The three depth planes are clear: tactile basalt and fern, mist-filled basin, and rounded forested crater rim. The frame works as a restrained cinematic establishing shot without relying on a fantasy cone or spectacle.
- The left 36% remains calm enough for cream HTML copy: cloud-grey sky and mist dominate, with darker basalt confined mainly to the lower edge. The brightest dawn light remains on the upper-right away from the copy zone.
- The lower-right contains one coherent rooted fern cluster. It is visually separable as the only future motion object and does not overlap the copy-safe zone.
- Full-resolution inspection found no people, infrastructure, text, pseudo-writing, logo, watermark, eruption, smoke column, lava, snow peak or named-landmark claim.
- Residual animation risk: the fern leaflets and dense distant forest contain fine repeated detail. A future video prompt must lock the forest, mist boundary and exposure completely, restrict motion to a very small movement of the connected fern cluster, and reject shimmer or foliage multiplication.

### Approval gate

The user rejected the previous v02 visual direction and explicitly approved candidate v03 on 2026-07-22. `approve_still.py` copied v03 to `first-frame/approved.png`, verified SHA-256 `2bf679dd28bee9f6c5318369c1e6d5a1d623a2f4320ab1781efcd1d452f1f653`, and recorded the user approval in the manifest. The preserved v01/v02 candidates remain audit history only and must not be used for the next render.

## Candidate v01/v02 — retained history

## Technical

- [x] Retained inside this job
- [x] Correct aspect ratio
- [x] Sufficient resolution
- [x] Opens cleanly

## Visual

- [x] Intent and mood
- [x] Composition and safe zones
- [x] Geometry and physical plausibility
- [x] No text, pseudo-writing, logo, or watermark
- [x] No unintended factual claim
- [x] Intended frame-1 pose
- [x] Animation-ready stable anchors

## Notes

- `candidate-v01` established the volcano and foreground tuft, but its bright left sunrise failed the cream-copy safe zone and the exposed rock field read too close to a colder Icelandic landscape. It is retained as revision evidence.
- Recommended `candidate-v02`: `first-frame/candidates/tc04-volcanic-plateau-dawn-candidate-v02.png`.
- Technical metadata: PNG, 1672×941, SHA-256 `1d702503ea5d44cf5f7572c9cb6017322a7fc4def50ccbad14d1fe1f60c238a4`.
- Full-resolution review confirms a rounded grass-covered dormant cone, humid cloud-grey atmosphere, restrained basalt, a calm medium-dark left 34% copy zone, and one coherent rooted silvergrass tuft in the lower-right.
- The image makes no claim to reproduce a named viewpoint and contains no people, infrastructure, text, pseudo-writing, logo, watermark, eruption, lava or snow peak.
- The user explicitly approved `candidate-v02` on 2026-07-22. `approve_still.py` locked an exact copy at `first-frame/approved.png` with the same SHA-256, and the manifest records `approved_by: user`.
