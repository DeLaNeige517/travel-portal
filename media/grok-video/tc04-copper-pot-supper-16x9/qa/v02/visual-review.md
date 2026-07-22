# Visual review — v02

Decision: REVISE — Technical QA passes, but visual QA fails from about 0.375s: the intended attached transparent 8mm surface dome again detaches and grows into a conspicuous grey-white sphere over the broth. The renderer ignored the v02 anti-sphere constraints, so the food shot is not usable despite returning near the opening composition.

## Evidence

- Video: `media/grok-video/tc04-copper-pot-supper-16x9/video/raw/tc04-copper-pot-supper-16x9_v02_grok-raw.mp4`
- Contact sheet: `media/grok-video/tc04-copper-pot-supper-16x9/qa/v02/contact-sheet.png`
- Technical report: `media/grok-video/tc04-copper-pot-supper-16x9/qa/v02/technical-report.json`

## Detail

- Earliest failing timestamp: `0.375s`
- Visible defect: A detached grey-white sphere appears over the front-right broth by roughly 0.375s and rapidly grows to several centimetres across, resembling a glass ornament rather than a shallow transparent simmer bubble. This repeats the blocking v01 failure at higher resolution.
- Targeted prompt change: Stop using a discrete bubble for this shot. Keep the approved frame and camera, and if a separately authorized future version is attempted, replace the principal motion with only a barely perceptible 1–2 percent warm specular shimmer confined to the existing broth surface, with no new object or surface bulge.

Recorded at: `2026-07-20T03:03:53.041386+00:00`
