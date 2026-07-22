# Generation failure — v02

Decision: BLOCKED — No v02 media file was produced.

## Attempt

- Attempted at: `2026-07-22T06:03:13Z`
- Grok Build: `0.2.106` (`bde89716f679`)
- Grok session: `019f886b-452c-7a72-9814-a6e9a03828f3`
- Tool: `image_to_video`
- Tool arguments confirmed by Grok: approved v03 image, verbatim locked prompt, duration `6`, `resolution_name: "720p"`
- Image-to-video calls: `1`
- Successful outputs: `0`
- Automatic media retries: `0`
- Expected raw path: `media/grok-video/tc04-volcanic-plateau-dawn-16x9/video/raw/tc04-volcanic-plateau-dawn-16x9_v02_grok-raw.mp4`
- Raw exists: `false`

## Error

```text
HTTP 400 Bad Request:
{"code":"invalid-argument","error":"Zero Data Retention teams must provide output.upload_url for video generation."}
```

The installed `image_to_video` schema exposes `prompt`, `image`, `duration` and
`resolution_name`, but not the required `output.upload_url`. The handoff stopped
after the single authorized call. No substitute provider, text-to-video path or
automatic media retry was used.

A future retry requires new explicit user authorization after the Grok media
route exposes a valid upload target or no longer applies the ZDR requirement.
