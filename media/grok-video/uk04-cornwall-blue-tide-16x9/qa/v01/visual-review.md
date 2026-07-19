# Visual review — v01

Decision: REVISE — The raw output is 736x400 rather than the requested 16:9, and the wave crosses the left copy-safe area before leaving a visibly different foam state at the loop endpoint.

## Evidence

- Video: `media/grok-video/uk04-cornwall-blue-tide-16x9/video/raw/uk04-cornwall-blue-tide-16x9_v01_grok-raw.mp4`
- Contact sheet: `media/grok-video/uk04-cornwall-blue-tide-16x9/qa/v01/contact-sheet.png`
- Technical report: `media/grok-video/uk04-cornwall-blue-tide-16x9/qa/v01/technical-report.json`

## Detail

- Earliest failing timestamp: `00:01.250`
- Visible defect: A dark swell enters from the lower-left copy-safe area by 1.25 s, becomes a bright breaking wave there, and the final frame retains broad foam absent from frame 1; the 736x400 raw frame also fails the requested aspect ratio.
- Targeted prompt change: Preserve the approved frame and every rock, horizon, camera and lighting detail; confine all water motion to the existing right-side channel, allow only a low 2 cm wash around the right rocks, and keep the entire left 55 percent completely still and foam-free for all six seconds.

Recorded at: `2026-07-19T07:27:24.871819+00:00`
