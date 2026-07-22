# TC04 v02 generation attempts

Status: OUTPUT_RETAINED_VISUAL_QA_PENDING

## Attempt 1 — installed Grok 0.2.106 API failure

- Attempted at: `2026-07-22T06:03:13Z`
- Grok Build: `0.2.106` (`bde89716f679`)
- Grok session: `019f886b-452c-7a72-9814-a6e9a03828f3`
- Media tool calls: `1`
- Successful outputs: `0`
- Error: HTTP 400 `Zero Data Retention teams must provide output.upload_url for video generation.`
- Automatic media retries: `0`

The failed attempt is documented in `qa/v02/generation-failure.md`.

## Attempt 2 — successful authorized 0.2.103 bypass render

- User explicitly authorized the `/tmp` bypass version on 2026-07-22.
- Grok executable: `/tmp/travel-portal-grok-0.2.103-macos-aarch64`
- Grok Build: `0.2.103` (`89c3d36fb6f1`)
- Executable MD5: `468721254c834b0491abfffc1f8cddad`
- Executable SHA-256: `1be9de92f31566f2d38992125f902220b022f4f1e3fb7330532a0513d1d6f0f2`
- Grok session: `019f8870-2dda-7260-9537-69801c958ad5`
- Media tool: `image_to_video`
- Tool arguments: approved v03 frame, locked prompt, duration `6`, `resolution_name=720p`
- Media tool calls: `1`
- Successful outputs: `1`
- Automatic media retries: `0`
- Raw output: `video/raw/tc04-volcanic-plateau-dawn-16x9_v02_grok-raw.mp4`
- Raw SHA-256: `9da97a866fa2c841069c714d4f0568cc5bd7c207bb78bfdc09f84b2a897731de`
- Byte-identical to the Grok session export: `yes`

## Technical result

- Codec: H.264
- Duration: 6.041667 seconds
- Frame rate: 24 fps, 145 frames
- Dimensions: 1264×720
- Audio: AAC, 48 kHz stereo, retained in the raw master
- Technical gate: PASS
- Visual gate: pending normal-speed playback and final decision

The bypass executable was used directly and did not replace or modify the
installed `/opt/homebrew/bin/grok` command.
