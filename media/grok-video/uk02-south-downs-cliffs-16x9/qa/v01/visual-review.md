# Visual review — v01

Decision: REVISE — Rechecked in QuickTime at normal playback speed. The 720p technical gate passes and the cliff profile, strata, horizon, sea, exposure, and left copy-safe zone remain stable, but the foreground grass does not return close enough to its approved opening state for the requested loop.

## Evidence

- Video: `media/grok-video/uk02-south-downs-cliffs-16x9/video/raw/uk02-south-downs-cliffs-16x9_v01_grok-raw.mp4`
- Contact sheet: `media/grok-video/uk02-south-downs-cliffs-16x9/qa/v01/contact-sheet.png`
- Technical report: `media/grok-video/uk02-south-downs-cliffs-16x9/qa/v01/technical-report.json`

## Detail

- Earliest failing timestamp: `5.500s`
- Visible defect: During a complete normal-speed playback followed by an immediate restart from the `6.042s` endpoint, the central and right foreground grass clumps visibly jump in bend direction and silhouette as the video returns to the opening `0–0.5s`. The measured first/last SSIM remains `0.5614`.
- Targeted prompt change: Preserve the approved still, 720p resolution, cliff, sea, horizon, camera move, safe zone, and wave behavior; reduce only the grass wind amplitude to a subtle 2–3 cm bend and require all major grass clumps and the camera position to settle back to their exact opening states between 4.5 and 6.0 seconds.

Initial review recorded at: `2026-07-18T00:34:40.984846+00:00`

Rechecked with QuickTime normal playback at: `2026-07-18T08:45:00+08:00`
