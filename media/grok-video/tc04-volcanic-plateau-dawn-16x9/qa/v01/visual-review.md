# Visual review — v01

Decision: REVISE — Technical gate failed: the otherwise stable volcanic shot was exported at 736x400 rather than the locked 1264x720 16:9 delivery size.

## Evidence

- Video: `media/grok-video/tc04-volcanic-plateau-dawn-16x9/video/raw/tc04-volcanic-plateau-dawn-16x9_v01_grok-raw.mp4`
- Contact sheet: `media/grok-video/tc04-volcanic-plateau-dawn-16x9/qa/v01/contact-sheet.png`
- Technical report: `media/grok-video/tc04-volcanic-plateau-dawn-16x9/qa/v01/technical-report.json`

## Detail

- Earliest failing timestamp: `0.000s`
- Visible defect: The raw export is 736x400 (1.84:1), not 1264x720 (16:9); this changes the approved framing and is below the required resolution.
- Targeted prompt change: For the next authorized variant, call image_to_video with resolution_name set explicitly to 720p and reject any 480p output.

Recorded at: `2026-07-22T05:02:12.596815+00:00`
