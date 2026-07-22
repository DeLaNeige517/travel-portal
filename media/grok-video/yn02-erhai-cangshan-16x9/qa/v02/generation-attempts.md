# Generation attempts — YN02 v02

## 2026-07-20 — failed API attempt

- Result: no output.
- `image_to_video` calls: 6 unsuccessful calls.
- Guardrail note: the repeated calls violated the no-automatic-retry rule; quota impact is unknown.
- Original evidence: `generation-failure.md`.

## 2026-07-22 — successful authorized bypass attempt

- Runner: `/tmp/travel-portal-grok-0.2.103-macos-aarch64`.
- Version: `grok 0.2.103 (89c3d36fb6f1)`.
- Runner SHA-256: `1be9de92f31566f2d38992125f902220b022f4f1e3fb7330532a0513d1d6f0f2`.
- Grok session: `019f887e-7163-7261-acf5-40e3f94cd35e`.
- `image_to_video` calls: 1; successful outputs: 1; automatic retries: 0.
- Raw SHA-256: `a0d6dbc6a66b77030648be8e8f25bb755e67cf128f6aa7b288196dc3ed27a4d5`.
- Raw media: H.264, 1264×720, 24 fps, 6.041667 s, AAC audio.
- Copy integrity: project raw is byte-identical to the Grok session output; no re-encode.
- Technical QA: PASS.
- Initial automated visual QA: REVISE at 3.021 s because the reed sway exceeds the locked 1–2 cm motion envelope.
- Final user disposition: ACCEPTED on 2026-07-22; the observed reed motion is accepted as a non-blocking artistic deviation.
- No additional render was attempted.
