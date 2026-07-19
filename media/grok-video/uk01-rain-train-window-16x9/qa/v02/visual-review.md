# Visual review — v02

Decision: REVISE — The 720p technical gate passes and the train-window geometry, landscape motion, raindrops, and right-side safe zone remain stable, but the requested loop has a visible exposure and shadow discontinuity.

## Evidence

- Video: `media/grok-video/uk01-rain-train-window-16x9/video/raw/uk01-rain-train-window-16x9_v02_grok-raw.mp4`
- Contact sheet: `media/grok-video/uk01-rain-train-window-16x9/qa/v02/contact-sheet.png`
- Technical report: `media/grok-video/uk01-rain-train-window-16x9/qa/v02/technical-report.json`

## Detail

- Earliest failing timestamp: `4.300s`
- Visible defect: A high-contrast dark bridge band sweeps in from the upper-right and lower edge, then remains through 6.0s; the end frame is substantially darker than frame 1 (first/last SSIM 0.661151), causing an obvious loop jump.
- Targeted prompt change: Keep the approved still, 720p resolution, locked camera, field parallax, raindrop motion, and safe zone unchanged; remove only the bridge-shadow animation and require the final 0.8 seconds to settle back to the same neutral exposure and major composition as frame 1.

Recorded at: `2026-07-18T00:15:18.254852+00:00`
