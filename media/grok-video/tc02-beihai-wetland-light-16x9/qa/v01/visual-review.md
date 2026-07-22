# Visual review — v01

Decision: REVISE — 0.000s; the 736x400 canvas is not 16:9, so the clip fails the required delivery ratio before artistic loop acceptance; keep the approved frame and motion contract, but require a true 16:9 output canvas on any separately authorized rerender.

## Evidence

- Video: `media/grok-video/tc02-beihai-wetland-light-16x9/video/raw/tc02-beihai-wetland-light-16x9_v01_grok-raw.mp4`
- Contact sheet: `media/grok-video/tc02-beihai-wetland-light-16x9/qa/v01/contact-sheet.png`
- Technical report: `media/grok-video/tc02-beihai-wetland-light-16x9/qa/v01/technical-report.json`

## Detail

- Earliest failing timestamp: `0.000s`
- Visible defect: The entire raw clip is 736x400 (1.84:1) instead of the required 16:9 canvas; this is visible from frame 1 and technical_pass is false.
- Targeted prompt change: Preserve the approved still and existing reed-only motion, but explicitly require a true 16:9 output size such as 1280x720 with no crop or stretch.

Recorded at: `2026-07-19T17:00:40.157896+00:00`
