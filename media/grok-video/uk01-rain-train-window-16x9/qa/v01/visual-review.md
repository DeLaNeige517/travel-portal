# Visual review — v01

Decision: REVISE — Technical gate failed despite otherwise stable UK rail motion and preserved safe zone: the raw export is 736x400 (1.84:1), outside the requested 16:9 aspect-ratio tolerance. The first/last SSIM is 0.822928 and the requested bridge-shadow loop remains visually subtle.

## Evidence

- Video: `media/grok-video/uk01-rain-train-window-16x9/video/raw/uk01-rain-train-window-16x9_v01_grok-raw.mp4`
- Contact sheet: `media/grok-video/uk01-rain-train-window-16x9/qa/v01/contact-sheet.png`
- Technical report: `media/grok-video/uk01-rain-train-window-16x9/qa/v01/technical-report.json`

## Detail

- Earliest failing timestamp: `0.000s`
- Visible defect: The frame is 736x400 from the first frame onward, so the approved 16:9 composition is slightly widened and cannot be accepted without destructive cropping.
- Targeted prompt change: Keep the approved still and video motion prompt unchanged; rerender only with Grok image_to_video resolution_name set to 720p so the output remains within the 16:9 tolerance. Do not crop or re-encode v01.

Recorded at: `2026-07-18T00:09:31.528000+00:00`
