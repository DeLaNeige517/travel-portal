# Still review

Status: PASS — approved by user; handoff ready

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

Selected candidate:
`first-frame/candidates/tc01-heshun-rain-lane-16x9_still_v05.png`

- v05 is an exact project-local copy of the PNG the user attached and preferred.
  Its SHA-256 is
  `2e6239aa67fe1c8deada197ec0337a165168e9ab61e2ba03b4c444b106c88212`.
- 1672×941 RGB PNG; clean 16:9 composition and adequate source resolution for
  the planned 720p-class Grok output.
- The user explicitly preferred its mountain mist, deep stone-lane perspective,
  near timber eave, hanging rain bead and foreground water composition over the
  brighter v03 alternative.
- The left approximately 34% is dark jade and low-detail, but full-detail review
  still shows wet-wall, moss and paving texture. It is suitable for cream HTML
  copy inside the portal's deep forest-green “Cinematic Notes” presentation.
- Roof pitches, timber posts, window geometry, lane perspective, paving joints,
  raised shallow stone-basin edge, water level and mountain silhouette are
  coherent and provide stable animation anchors.
- One restrained ripple phase is already visible at frame 1. Rather than alter
  the user-selected image or ask Grok to recreate the same ripple at the end,
  the optimized video prompt locks that water state and the camera.
- No visible text, pseudo-writing, commercial sign, logo, watermark, person,
  face, hand, vehicle, red-lantern street, paifang, temple or pagoda is present.
- Residual animation risk: Grok may release or duplicate the hanging bead even
  when asked only for a millimetre-scale surface-tension oscillation. The prompt
  therefore locks every other element and requires the same bead to remain
  attached and return to its exact frame-1 shape.

Other retained candidates:

- `first-frame/candidates/tc01-heshun-rain-lane-16x9_still_v01.png` is the
  original generated candidate with nearly the same visual composition but a
  different file checksum from the user's attached PNG.
- `first-frame/candidates/tc01-heshun-rain-lane-16x9_still_v02.png` corrected
  the water geometry but was rejected by the user as too dark.
- `first-frame/candidates/tc01-heshun-rain-lane-16x9_still_v03.png` used a
  brighter portal-oriented old-town bridge composition, but the user preferred
  the original stone-lane framing.
- `first-frame/candidates/tc01-heshun-rain-lane-16x9_still_v04.png` attempted a
  subtle shadow lift and ripple removal while preserving the preferred
  composition. Codex rejected it because the edit introduced visible
  crosshatch and moire texture across walls, paving and timber.

Codex visual decision: v05 remains suitable after the motion-plan correction.
The user approved this frame; the approved copy and checksum are recorded in
the manifest. The prepared handoff does not by itself authorize another paid
or quota-consuming rerender.
