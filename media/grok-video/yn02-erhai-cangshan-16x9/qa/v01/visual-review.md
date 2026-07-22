# Visual review — v01

Decision: REVISE — 0.000s; the 736x400 canvas fails the required delivery aspect ratio even though representative frames preserve the lake, mountain ridge, copy-safe water and restrained reed motion. Retain the original raw without cropping and require the project's 1264x720 720p-class output canvas for any separately authorized v02.

## Evidence

- Video: `media/grok-video/yn02-erhai-cangshan-16x9/video/raw/yn02-erhai-cangshan-16x9_v01_grok-raw.mp4`
- Contact sheet: `media/grok-video/yn02-erhai-cangshan-16x9/qa/v01/contact-sheet.png`
- Technical report: `media/grok-video/yn02-erhai-cangshan-16x9/qa/v01/technical-report.json`

## Detail

- Earliest failing timestamp: `0.000s`
- Visible defect: The native 736x400 export is approximately 1.84:1 rather than the project's accepted 1264x720 720p-class delivery, so technical_pass=false before final loop acceptance. The representative frames are otherwise visually stable and contain no visible text, people, boats, temples or invented landmark.
- Targeted prompt change: Keep the approved first frame and entire motion prompt unchanged; add only an explicit requirement that the output canvas be exactly 1264x720 and reject 736x400 or every other canvas.

## User disposition

`RERENDER_REQUESTED` — The user withdrew the provisional usability decision
after noticing the 736x400 resolution and explicitly requested a v02 rerender on
2026-07-20. Preserve v01 as `revision_required` evidence and do not integrate
it.

Recorded at: `2026-07-19T22:27:41.513364+00:00`
