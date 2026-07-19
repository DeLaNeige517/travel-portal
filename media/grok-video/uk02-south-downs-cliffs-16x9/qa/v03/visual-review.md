# Visual review — v03

Decision: REVISE — Technical QA passes and the cliff profile, horizon, sea, exposure, and left copy-safe zone remain stable. However, QuickTime normal-speed playback shows the foreground grass begins deforming by about 0.15 seconds despite the full static lock, continues changing between 4.5 and 6.0 seconds, and visibly jumps when the 6.042-second endpoint cuts back to the opening. First/last SSIM is 0.556565, so the requested loop is not seamless.

## Evidence

- Video: `media/grok-video/uk02-south-downs-cliffs-16x9/video/raw/uk02-south-downs-cliffs-16x9_v03_grok-raw.mp4`
- Contact sheet: `media/grok-video/uk02-south-downs-cliffs-16x9/qa/v03/contact-sheet.png`
- Technical report: `media/grok-video/uk02-south-downs-cliffs-16x9/qa/v03/technical-report.json`

## Detail

- Earliest failing timestamp: `0.145s`
- Visible defect: The renderer ignored the full grass lock: central and right foreground grass silhouettes animate from the opening, continue moving through the final 1.5 seconds, and jump visibly at the loop seam.
- Targeted prompt change: Preserve the approved frame, composition, cliff, sea, horizon, exposure, and safe zone; change only the motion plan to a completely static six-second hold with no environmental animation and no camera movement.

Recorded at: `2026-07-19T08:26:00.344540+00:00`
