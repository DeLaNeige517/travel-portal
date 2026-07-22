# TC04 v01 generation attempts

Status: OUTPUT_RETAINED_REVISION_REQUIRED

## Attempt 1 — API failure

- Attempted at: 2026-07-22T00:27:24Z
- Grok Build: 0.2.106
- Grok session: `019f8736-6c76-7fe1-b3db-2e4fabcdb01f`
- Media tool calls: 1
- Successful outputs: 0
- Error: HTTP 400 `Zero Data Retention teams must provide output.upload_url for video generation.`

The Console team ZDR setting was subsequently confirmed disabled. Grok Build's
separate `/privacy` status remained in privacy mode. No setting was changed.

## Attempt 2 — successful 0.2.103 control render

- Authorized retry: one bounded render
- Generated at: 2026-07-22T04:58:42Z
- Grok Build: 0.2.103 (`89c3d36fb6f1`), run side-by-side from an official MD5-verified binary
- Grok session: `019f882f-ebce-74f1-ad11-966ff1fc8d9c`
- Media tool: `image_to_video`
- Tool calls: 1
- Successful outputs: 1
- Automatic media retries: 0
- Tool resolution argument: `resolution_name=480p`
- Raw output: `video/raw/tc04-volcanic-plateau-dawn-16x9_v01_grok-raw.mp4`
- Raw SHA-256: `b8bd7b1b40a70b7ad18f5503066883594f3f6d16eda620faa6336e49d1062acb`
- Byte-identical to the Grok session export: yes

The control render proves that 0.2.103 still completes `image_to_video` under the
same account/privacy state, so the ZDR rejection is specific to 0.2.106 or its
newer media route rather than the visible Console setting.

## QA result

- Duration: 6.041667 seconds
- Frame rate: 24 fps
- Output dimensions: 736×400
- Audio: AAC present
- Technical gate: FAIL
- Decision: REVISE

The shot is visually stable in the representative frames, but the tool selected
480p and returned 736×400 instead of the locked 1264×720 16:9 delivery size.
The original bytes are retained without cropping or transcoding. No further
generation was attempted.
