# Visual review — v01

Decision: REVISE — Technical gate fails because the raw output is 736x400 rather than 16:9. From 0.4 seconds the intended small surface bubble becomes an opaque detached grey-white sphere, breaking food realism; the ending returns near the opening state, but the loop cannot be accepted with these defects.

## Evidence

- Video: `media/grok-video/tc04-copper-pot-supper-16x9/video/raw/tc04-copper-pot-supper-16x9_v01_grok-raw.mp4`
- Contact sheet: `media/grok-video/tc04-copper-pot-supper-16x9/qa/v01/contact-sheet.png`
- Technical report: `media/grok-video/tc04-copper-pot-supper-16x9/qa/v01/technical-report.json`

## Detail

- Earliest failing timestamp: `0.4s`
- Visible defect: A new opaque grey-white sphere begins forming above the broth at 0.4s and grows conspicuously by 0.6s, instead of a small physically plausible surface bubble; the file is also 736x400, outside the requested 16:9 ratio.
- Targeted prompt change: Preserve the approved frame, camera, food and lighting; keep the simmer entirely within the broth as one shallow transparent surface bulge no larger than 8 mm, never a detached or opaque sphere, and request native 16:9 output.

Recorded at: `2026-07-19T22:21:51.955017+00:00`
