# Existing Grok video asset inventory

Inspection date: 2026-07-18 (Asia/Shanghai)

## Scope

Inspected every MP4 currently under
`public/assets/generated/cinematic-atlas/grok/` using `ffprobe` metadata and
six-frame visual contact sheets. The original files were not modified.

## Findings

### `cinematic-atlas_p01_portal-atlas_16x9_v01_grok-raw.mp4`

- Purpose visible in frames: P01 portal tabletop atlas shot, not a UK route shot.
- Technical: H.264, 1264×720, 24 fps, 6.041667 seconds, 9,415,459 bytes.
- Audio: AAC, 48 kHz, stereo; retained in the raw master.
- Visual summary: forest-green journal, brass compass, three blank cards, and
  moving translucent vellum on a warm paper surface. No UK landscape content.
- Contact sheet:
  `contact-sheets/cinematic-atlas_p01_portal-atlas_16x9_v01_grok-raw.jpg`
- SHA-256:
  `d41af6ea5becd9f7e97603f418c47dd5e63a59d90d392069ff9927ef09851afc`

### `grok-cb0c5519-7f91-4def-9a31-66905b1fde3a-720p.mp4`

- Purpose visible in frames: another P01 portal tabletop atlas export, not a UK
  route shot.
- Technical: H.264, 1264×720, 24 fps, 6.041667 seconds, 4,864,938 bytes.
- Audio: AAC, 48 kHz, stereo; retained in the raw master.
- Visual summary: same P01 world and object set, with a different vellum-motion
  path and compression/export size. It is not byte-identical to the named raw
  master.
- Contact sheet:
  `contact-sheets/grok-cb0c5519-7f91-4def-9a31-66905b1fde3a-720p.jpg`
- SHA-256:
  `a7aa33d4b8eeda64ab510a73d5c6dd471fbc574b97bf5e970457d67863cee718`

## Conclusion

The repository currently contains two P01 portal-video exports and no completed
UK01–UK04 video asset. UK01 therefore starts as a new image-to-video job.
