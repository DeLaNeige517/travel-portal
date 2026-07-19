# UK02 v03 palindrome-loop derivative

The accepted derivative preserves the original Grok v03 raw export and builds a
six-second loop from its first 72 video frames.

## Construction

- Forward section: source frames `0–71`.
- Reverse section: the same source frames in order `71–0`.
- Output: 144 frames, 24 fps, exactly 6 seconds.
- Encoding: H.264 via `libx264`, `preset=slow`, `crf=16`, `yuv420p`.
- Delivery flags: fast-start MP4.
- Audio: removed from the derivative for silent website looping.
- Raw v03 source: retained byte-for-byte and not overwritten.

The repeated endpoint frames create approximately `1/24s` of rest at the
turnaround and loop boundary. This trades an imperceptible single-frame hold for
an exact mirrored motion path and eliminates the generative end-to-start jump.

## Evidence

- Derived video:
  `media/grok-video/uk02-south-downs-cliffs-16x9/video/derived/uk02-south-downs-cliffs-16x9_v03_palindrome-loop_6s.mp4`
- Technical report:
  `media/grok-video/uk02-south-downs-cliffs-16x9/qa/v03-palindrome-loop/technical-report.json`
- Contact sheet:
  `media/grok-video/uk02-south-downs-cliffs-16x9/qa/v03-palindrome-loop/contact-sheet.png`
- Visual review:
  `media/grok-video/uk02-south-downs-cliffs-16x9/qa/v03-palindrome-loop/visual-review.md`
