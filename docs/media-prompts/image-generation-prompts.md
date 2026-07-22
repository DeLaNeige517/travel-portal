# 「银幕行笺」图片生成提示词包

更新日期：2026-07-22

> **强制规则：图内不得生成任何文字、数字、Logo、标签、地图或路线；所有标题、日期、路线、按钮与说明文字均由 HTML/CSS 或确定性 OG 合成流程添加。**

本提示词包用于「行笺地图册 · A Personal Journey Atlas」门户及英国、腾冲、云南三条独立旅行路线站。目标是把现有“精美旅行杂志 + 地图档案馆”升级为高端、克制、有电影感的视觉体系，同时保留暖纸、墨色、地图蓝、山林绿和朱红点缀。

AI 图片只负责气氛、光线、材质和电影包装，不负责生成地图、路线、日期、地名、交通、酒店或其他事实信息。云南国庆旅程尚未发生，相关资产必须在网页的真实文字层中标注“旅前想象 · 生成式影像 · 非实拍记录”。

## 1. 使用方法

每次只生成一个资产，不要让模型一次生成九宫格、联系表或多张拼图。

每次复制给图片生成模型时，按以下顺序组合：

1. “共享品牌前缀”；
2. 对应资产的专属 Prompt；
3. “共享负面约束”。

先生成横版视觉锚点并选定风格，再把入选横版作为参考图生成同路线的竖版与海报。参考图只用于保持色调、光线、材质和世界观一致；竖版必须重新构图，不能直接裁切、拉伸或镜像横版。

当前 14 张规划母版已完成并冻结。后续只有真实页面用途发生变化时才扩展：每次先生成 1 个候选，完成原图检查后再决定是否针对安全区、雾量、焦点位置或对比度中的单一变量迭代，避免无目的地批量重做。

## 2. 视觉基线

### 门户统一品牌

- 暖纸：#F6F0E5
- 明纸：#FFFAF1
- 墨色：#1B1915
- 地图蓝：#173D5B
- 山林绿：#173F30
- 朱红：#AD2C1D

### 英国路线

- 关键词：早夏、雨窗、铁路、白崖、海盐、蜂蜜色石屋、旅后回忆
- 暖纸：#F6EFE1
- 海湾蓝绿：#1F6572
- 铁路红：#AA2F24

### 腾冲路线

- 关键词：七月雨季、湿石、古镇、苔绿、茶香、温泉白雾、缓慢疗愈
- 暖纸：#F7F0E5
- 玉色：#4F7667
- 锈铜：#A95733
- 矿物蓝：#466F7A
- 琥珀：#BD8646

### 云南国庆路线

- 关键词：昆明湖色、大理风、丽江雪影、动车窗景、旅前期待
- 暖纸：#FBF2DF
- 深湖蓝：#244F68
- 山林绿：#5D6F42
- 赭红：#7B3328
- 秋金：#B9822B

## 3. 资产规格与建议命名

| 资产 | 比例 | 建议母版 | 建议文件名 |
|---|---:|---:|---|
| 门户 Hero 桌面 Poster | 16:9 | 3840×2160 | portal-hero-desktop-source.png |
| 门户 Hero 手机 Poster | 9:16 | 2160×3840 | portal-hero-mobile-source.png |
| 英国旅程海报 | 2:3 | 2048×3072 | uk-poster-source.png |
| 英国章节桌面静帧 | 16:9 | 3840×2160 | uk-chapter-desktop-source.png |
| 英国章节手机静帧 | 9:16 | 2160×3840 | uk-chapter-mobile-source.png |
| 英国 OG 底板 | 1.91:1 | 2400×1260 | uk-og-source.png |
| 腾冲旅程海报 | 2:3 | 2048×3072 | tengchong-poster-source.png |
| 腾冲章节桌面静帧 | 16:9 | 3840×2160 | tengchong-chapter-desktop-source.png |
| 腾冲章节手机静帧 | 9:16 | 2160×3840 | tengchong-chapter-mobile-source.png |
| 腾冲 OG 底板 | 1.91:1 | 2400×1260 | tengchong-og-source.png |
| 云南旅程海报 | 2:3 | 2048×3072 | yunnan-poster-source.png |
| 云南章节桌面静帧 | 16:9 | 3840×2160 | yunnan-chapter-desktop-source.png |
| 云南章节手机静帧 | 9:16 | 2160×3840 | yunnan-chapter-mobile-source.png |
| 云南 OG 底板 | 1.91:1 | 2400×1260 | yunnan-og-source.png |

图片模型输出的是最高质量母版。网页使用的 AVIF/WebP、响应式尺寸和压缩版本由本地图片管线生成，不要求模型直接输出网页最终压缩格式。

## 4. 共享品牌前缀

每次生成都先复制本段：

~~~text
Brand system: “Cinematic Travel Atlas”, an original visual direction for a refined personal journey archive.

Creative intent: create a premium cinematic editorial travel image with the tactile memory of an atlas and a handwritten travel journal. The image should feel poetic, quiet, contemporary and collectible, never like a generic tourism advertisement or a generic luxury template.

Visual language: physically believable natural scenery, sophisticated cinematic composition, rich but controlled tonal depth, subtle organic film grain, realistic atmospheric perspective, real material texture, and only a restrained suggestion of cream paper fibers or translucent tracing paper near the peripheral edges. The central scene must remain photographic and immersive, not a scrapbook collage.

Brand palette: warm paper ivory, charcoal ink, muted map blue, deep forest green, with at most one very small restrained vermilion or rust accent.

Originality: create an original composition. Do not imitate any named artist, photographer, film, studio, hotel group, fashion house, travel brand, or existing campaign.

Text: none. This is a clean visual base plate for deterministic HTML/CSS typography added later.
~~~

## 5. 共享负面约束

每次生成都在专属 Prompt 后追加本段：

~~~text
Constraints and avoid:
No words, letters, numbers, dates, captions, title cards, signatures, logos, watermarks, flags, stamps, seals, brand marks, or pseudo-writing.
No generated maps, geographic outlines, route lines, dotted paths, coordinates, labels, compass roses, itineraries, transport numbers, hotel names, tickets, road signs, or fact-like infographics.
Do not invent documentary claims or exact geographic relationships. This is atmospheric editorial imagery, not cartography or evidence.
No multi-panel layout, diptych, triptych, contact sheet, postcard collage, Polaroid collage, scrapbook clutter, or baked-in frame.
No identifiable faces. If human presence is used, show only one very small anonymous back-facing silhouette with natural anatomy.
No warped architecture, duplicated windows, repeated trees, impossible reflections, malformed hands, floating objects, fantasy geography, or physically impossible lighting.
No glossy CGI, plastic surfaces, game concept-art rendering, excessive HDR, oversharpening, crushed blacks, neon colors, heavy teal-and-orange grading, fake lens flare, exaggerated anamorphic streaks, artificial bokeh, or oversaturated sky.
No generic black-and-gold luxury styling, no crowded tourist-advertising look, no staged influencer pose, and no commercial product placement.
Preserve all specified UI-safe negative space. Keep every important subject, horizon and architectural detail outside that safe zone.
Produce one complete edge-to-edge image only.
~~~

## 6. 门户 Hero

### P01 · 门户 Hero 桌面横版 Poster

~~~text
Use case: stylized-concept
Asset type: cinematic website hero background, desktop landscape, 16:9
Output intent: a 3840×2160 master image for a full-viewport website hero
Primary request: create one continuous panoramic prologue for a personal journey atlas, blending three emotional climates without becoming a literal collage: a rain-softened maritime horizon, quiet subtropical mountain vapor, and a clear highland lake beneath distant snow ridges.
Scene/backdrop: an immersive dawn landscape seen across the surface and edge of an open, completely blank cream atlas page; sea mist transitions naturally into thermal vapor and then into high mountain cloud through light and atmosphere, not through hard seams.
Subject: the atmosphere of departure and memory rather than a specific destination; a subtle unbranded railway-red reflection may appear as the single vermilion accent.
Style/medium: cinematic editorial photography blended with an extremely restrained tactile atlas material treatment at the outer edges; original, photorealistic, elegant and physically plausible.
Composition/framing: 40mm cinematic wide framing. Place the detailed landscape and brightest visual interest in the center-right and right 58% of the frame.
UI-safe area: keep the left 38% low-detail, even-toned and dark slate-blue to warm-paper shadow for ivory title copy and a primary CTA. Keep the top 12% calm for transparent navigation and the bottom 14% free of essential detail.
Lighting/mood: first light before sunrise, quiet anticipation, layered mist, soft directional glow, deep controlled shadows, no melodrama.
Color palette: #F6F0E5 paper ivory, #1B1915 charcoal, #173D5B map blue, #173F30 forest green, one tiny #AD2C1D accent.
Materials/textures: believable water, cloud, blank paper fiber only at the frame edge, subtle film grain.
Geographic integrity: the three travel moods should be felt, not shown as a literal world map or factual geographic composite.
Constraints: a seamless single scene with no hard divisions and no separate destination panels.
~~~

验收重点：

- 左侧文字区亮度均匀，能叠加米白中文标题；
- 一眼是“远行序章”，不是三张景点拼贴；
- 不出现世界地图、中国地图、英国轮廓或任何路线；
- 纸张只在边缘隐约出现，不能重新变成桌面拼贴。

### P02 · 门户 Hero 手机竖版 Poster

~~~text
Use case: stylized-concept
Asset type: cinematic website hero poster, mobile portrait, 9:16
Output intent: a 2160×3840 master image for 390×844, 375×667 and 320×568 mobile viewports
Primary request: recompose the Cinematic Travel Atlas prologue natively for a tall mobile screen. Rain haze, rising mountain vapor and a distant highland lake should form one vertical atmospheric journey from foreground to horizon.
Scene/backdrop: the lower foreground contains the soft edge of a completely blank cream atlas page in shadow; beyond it, vapor rises through forested layers toward a pale snow ridge and open dawn sky.
Subject: a feeling of beginning a journey, with no single landmark dominating and no literal geographic montage.
Style/medium: premium cinematic editorial photography with restrained atlas-paper materiality at the extreme edges, realistic and original.
Composition/framing: native 9:16 composition, not a crop. Put the primary landscape interest between 24% and 62% image height.
UI-safe area: keep the top 12% calm for navigation. Keep the lower 34% dark, low-detail and evenly graded for Chinese title, short copy and CTA. Maintain safe margins of 8% on both sides.
Lighting/mood: blue-hour dawn opening into warm first light, meditative and expansive.
Color palette: paper ivory, ink charcoal, mist blue, forest green, one extremely small rust-red reflection.
Materials/textures: natural mist, water, blank paper edge and subtle analog grain.
Geographic integrity: an atmospheric prologue only; no literal or factual connection between destinations.
Constraints: the image must remain readable behind UI at short mobile heights and must not be a stretched desktop crop.
~~~

验收重点：

- 下三分之一能稳定容纳两至三行中文与 CTA；
- 在 320×568 仍能读出雾、林、水、山的纵深；
- 竖版有独立构图，不是横版中间裁切。

## 7. 英国路线

### U01 · 英国 2:3 旅程海报

~~~text
Use case: stylized-concept
Asset type: collectible journey cover base, portrait 2:3
Output intent: a 2048×3072 source image for the UK journey archive cover
Primary request: create a cinematic book-cover image for a southbound journey through England, remembered through a rain-speckled railway window.
Scene/backdrop: an early-summer English coast after rain; white chalk cliffs meet a steel-blue sea while the soft reflection of a honey-stone village and a quiet rail carriage lives naturally in the glass.
Subject: the emotional continuity of railway, coast and small town; one subtle muted railway-red reflection, with no operator branding.
Style/medium: photorealistic cinematic editorial image with delicate watercolor softness only in the outer paper-like atmosphere, not a literal illustration and not a route map.
Composition/framing: vertical 2:3. Place the chalk cliffs and coast in the middle-right. Let the village reflection occupy the lower-right without duplicating buildings.
UI-safe area: keep the upper 25% pale, misty and low-detail for an HTML title. Keep the lower-left calm for date and route metadata added later.
Lighting/mood: cool June morning after rain, silver cloud light, salt air, intimate nostalgia.
Color palette: warm paper #F6EFE1, muted teal #1F6572, charcoal, chalk white, and one restrained #AA2F24 accent.
Materials/textures: realistic raindrops on glass, sea texture, weathered stone, subtle film grain.
Geographic integrity: evoke the south of England without assembling exact landmarks into a false route.
Constraints: no iconic landmark collage, no London skyline, no red double-decker bus, and no map line.
~~~

验收重点：

- 主图是单一完整电影场景，不能退回多景点拼贴；
- 雨滴、玻璃与反射符合物理关系；
- 上方标题安全区干净；
- 无运营商标识和伪造站牌。

### U02 · 英国 16:9 章节桌面静帧

~~~text
Use case: photorealistic-natural
Asset type: sticky cinematic journey chapter background, desktop landscape, 16:9
Output intent: a 3840×2160 master still for a full-width desktop chapter
Primary request: a quiet early-morning view from inside a southbound train, looking through a rain-speckled window toward white chalk cliffs and the English Channel.
Scene/backdrop: a believable rail-carriage edge in soft shadow, wet glass, pale sea, wind-shaped grass and chalk cliffs in the middle distance; no exact station or operator identity.
Subject: movement toward the coast, with only a faint red upholstery reflection and no visible passenger face.
Style/medium: high-end natural cinematic photography, 40mm lens character, restrained analog grain, realistic exposure and reflections.
Composition/framing: place the cliffs and strongest light in the right 55%.
UI-safe area: keep the left 38% as a dark, soft, low-detail window shadow for ivory chapter title and copy. Keep the top 10% and bottom 12% free from essential detail.
Lighting/mood: cool diffused June dawn, reflective, airy and calm rather than dramatic.
Color palette: mist blue, chalk white, wet sage green, charcoal, and one muted railway red.
Materials/textures: authentic glass droplets, weathered chalk, grass and sea surface.
Geographic integrity: a plausible coastal-rail memory, not a precise documented viewpoint.
Constraints: one believable moment, no landmark collection, no invented signage.
~~~

验收重点：

- 左侧可安全叠加米白标题；
- 白崖不能像奇幻冰山；
- 红色只做极小反射；
- 海、车窗和崖体在同一光线逻辑内。

### U03 · 英国 9:16 章节手机静帧

~~~text
Use case: photorealistic-natural
Asset type: mobile cinematic journey chapter poster, portrait 9:16
Output intent: a 2160×3840 master still for a mobile journey chapter
Primary request: recompose the English coastal rail memory as a vertical cinematic frame, seen through a wet train window after rain.
Scene/backdrop: a tall sweep of pale sky descends to white cliffs, steel-blue sea and a narrow band of wind-shaped grass; the dark edge of a carriage window creates depth.
Subject: coast and movement, with a subtle unbranded red reflection and no identifiable people.
Style/medium: natural cinematic photography, realistic rain and reflections, subtle film grain.
Composition/framing: native 9:16. Put the cliff edge and horizon between 30% and 58% image height.
UI-safe area: keep the top 20% quiet and misty for the chapter number. Keep the lower 30% dark and low-detail for title and CTA. Maintain an 8% side-safe margin.
Lighting/mood: soft overcast early-summer morning, fresh sea air, restrained nostalgia.
Color palette: chalk, slate blue, wet sage green, charcoal and muted red.
Materials/textures: wet glass, chalk, grass, seawater and light film grain.
Geographic integrity: preserve geographic plausibility without claiming a specific viewpoint.
Constraints: do not stretch the landscape vertically and do not exaggerate the rain effect.
~~~

验收重点：

- 底部不会被复杂岩石或浪花干扰文案；
- 竖向层次由天空、白崖、海和车窗构成；
- 小尺寸仍能看出英国路线的独特性。

## 8. 腾冲路线

### T01 · 腾冲 2:3 旅程海报

~~~text
Use case: stylized-concept
Asset type: collectible journey cover base, portrait 2:3
Output intent: a 2048×3072 source image for the Tengchong journey archive cover
Primary request: create a cinematic cover for a slow restorative journey in western Yunnan during the lush July season.
Scene/backdrop: a quiet old stone lane at dawn, dark tiled eaves, rain-darkened basalt, dense subtropical mountain foliage and soft natural thermal vapor drifting across a small water courtyard.
Subject: the meeting of old town, mountain forest and hot-spring calm; one simple unbranded ceramic tea cup may sit discreetly in the near foreground.
Style/medium: photorealistic cinematic editorial imagery with a restrained ink-wash softness in the mist and paper-like peripheral edges.
Composition/framing: vertical 2:3. Place the architectural focal point in the middle-right and the thermal water in the lower-middle.
UI-safe area: keep the upper 24% as pale, low-detail vapor for HTML title typography. Keep the lower-left uncluttered for metadata.
Lighting/mood: humid blue-green dawn with a small warm amber glow from inside one doorway, quiet, restorative and deeply tactile.
Color palette: paper #F7F0E5, jade #4F7667, rust #A95733, mineral blue #466F7A, amber #BD8646.
Materials/textures: wet stone, aged timber, tile, moss, vapor, ceramic and subtle film grain.
Geographic integrity: evoke Tengchong’s humid mountain and hot-spring atmosphere without inventing an exact attraction layout.
Constraints: no spa-resort advertising, no bathing person, no food banquet, no temple fantasy and no pseudo-Chinese signage.
~~~

验收重点：

- 蒸汽应来自合理水体；
- 建筑不能重复、歪斜或长出伪文字招牌；
- 不能像商业温泉酒店广告；
- 上方标题区清晰。

### T02 · 腾冲 16:9 章节桌面静帧

~~~text
Use case: photorealistic-natural
Asset type: sticky cinematic journey chapter background, desktop landscape, 16:9
Output intent: a 3840×2160 master still for a full-width desktop chapter
Primary request: a quiet western Yunnan old-town courtyard just after summer rain, with thermal vapor crossing wet stone and forested mountains fading into cloud.
Scene/backdrop: believable tiled eaves and stone paving on the right, a calm mineral-water surface near the center, mountain vegetation and morning mist beyond.
Subject: stillness, moisture and recovery; no identifiable people and no staged wellness props.
Style/medium: premium natural cinematic photography, 35mm lens, realistic humid air, controlled highlights and subtle organic grain.
Composition/framing: place architecture, water and the warm doorway light in the right 58%.
UI-safe area: keep the left 38% mostly vapor and dark jade shadow for cream chapter title and copy. Keep the top 10% and bottom 12% free of essential detail.
Lighting/mood: rainy-season dawn, cool jade shadows, one restrained copper-amber practical light, unhurried and restorative.
Color palette: jade, tea green, wet charcoal, mineral blue, rust and soft amber.
Materials/textures: physically accurate vapor, moss, wet basalt, aged wood and ceramic tile.
Geographic integrity: a plausible atmospheric courtyard, not a reconstruction of a named site.
Constraints: no fake hot-spring resort, no oversized steam cloud hiding all structure, no decorative lantern overload.
~~~

验收重点：

- 左侧雾区可以承载文字；
- 仍能看到真实湿石与木材质感；
- 暖光只能作为小面积视觉锚点；
- 蒸汽不能遮掉所有空间关系。

### T03 · 腾冲 9:16 章节手机静帧

~~~text
Use case: photorealistic-natural
Asset type: mobile cinematic journey chapter poster, portrait 9:16
Output intent: a 2160×3840 master still for a mobile journey chapter
Primary request: a vertical rainy-season dawn in a western Yunnan stone lane, where thermal mist rises slowly between old tiled roofs and mountain greenery.
Scene/backdrop: wet steps lead upward through restrained architecture; a small mineral-water edge and moss-covered stone appear in the lower middle; clouded forest fills the depth.
Subject: the sensation of slowing down after rain.
Style/medium: realistic cinematic photography, refined natural color, subtle grain, no fantasy illustration.
Composition/framing: native 9:16. Keep the main roofline and lane between 25% and 62% image height.
UI-safe area: keep the top 18% as pale vapor for chapter numbering. Keep the bottom 28% in simple dark stone and soft mist for title and CTA. Maintain 8% side-safe margins.
Lighting/mood: cool jade dawn, moist air, soft amber window glow, intimate and tranquil.
Color palette: jade green, rust brown, wet charcoal, mineral blue and paper cream.
Materials/textures: wet stone, moss, roof tile, vapor and mountain foliage.
Geographic integrity: an atmospheric old-town lane only, with no named-site claim.
Constraints: no visible face, no crowded market, no pseudo-signage and no excessive red lanterns.
~~~

验收重点：

- 纵向台阶引导自然；
- 屋檐和门窗不变形；
- 蒸汽、雨雾和远山层次清楚；
- 底部文案区不被水面高光切碎。

## 9. 云南国庆路线

### Y01 · 云南 2:3 旅程海报

~~~text
Use case: stylized-concept
Asset type: collectible pre-journey concept cover base, portrait 2:3
Output intent: a 2048×3072 source image for the Yunnan pre-journey archive cover
Primary request: create a cinematic visual anticipation of a late-September journey through Yunnan, centered on highland water, wind, railway movement and distant snow mountains.
Scene/backdrop: a calm blue highland lake in the foreground, dark pine and muted golden meadow along the shore, a distant believable snow ridge under moving cloud, with the faint reflection of a quiet train window suggesting travel.
Subject: openness and anticipation rather than a documented location; no exact landmark reconstruction.
Style/medium: photorealistic cinematic editorial concept with restrained paper-fiber softness at the edge, clear natural depth and subtle film grain.
Composition/framing: vertical 2:3. Place the mountain peak slightly right of center and the lake reflection in the middle.
UI-safe area: keep the upper 24% open sky and cloud, low-detail for title. Keep the lower-left calm for metadata and an AI-concept label added later in HTML.
Lighting/mood: blue hour moving toward warm first light, expansive, lucid and expectant.
Color palette: paper #FBF2DF, deep lake blue #244F68, muted mountain green #5D6F42, tiny brown-red #7B3328, restrained autumn gold #B9822B.
Materials/textures: real water, cloud, rock, pine, grass and glass reflection.
Geographic integrity: concept imagery only; do not imply this is a documentary photograph of one exact destination.
Constraints: no impossible combination of famous landmarks, no excessive snow, no fantasy turquoise water and no route line.
~~~

验收重点：

- 是明确的旅前意象，不伪装成实拍证据；
- 雪量、湖水颜色和秋色克制；
- 上方能叠加标题；
- 最终网页文字层必须标注“旅前想象 · 生成式影像 · 非实拍记录”。

### Y02 · 云南 16:9 章节桌面静帧

~~~text
Use case: photorealistic-natural
Asset type: sticky cinematic pre-journey chapter background, desktop landscape, 16:9
Output intent: a 3840×2160 master still for a full-width desktop chapter
Primary request: a serene highland lake opening toward a distant snow ridge, seen with a faint physically believable reflection from a moving train window.
Scene/backdrop: lake water and shoreline pines on the right, subdued golden meadow in the middle distance, layered mountain cloud and a restrained snow ridge beyond.
Subject: the promise of moving from city lake light toward wider mountain country, without claiming an exact viewpoint.
Style/medium: premium natural cinematic photography, 40mm lens, realistic atmosphere, subtle analog grain and controlled dynamic range.
Composition/framing: place lake highlights, shoreline and mountain focal point in the right 58%.
UI-safe area: keep the left 38% as deep blue window shadow and soft cloud reflection for cream chapter title and copy. Keep the top 10% and bottom 12% free of essential detail.
Lighting/mood: cool blue hour with a narrow band of warm autumn light, spacious and quietly cinematic.
Color palette: deep lake blue, snow gray, muted pine, restrained autumn gold and a tiny clay-red accent.
Materials/textures: believable glass reflection, rippled water, rock, cloud and grass.
Geographic integrity: an atmospheric pre-journey concept, not an exact documented viewpoint.
Constraints: no famous-building montage, no false map, no unreal saturation and no crowds.
~~~

验收重点：

- 左侧可叠加浅色文字；
- 车窗反射必须克制；
- 山、湖、林处于同一光线逻辑；
- 成品文字层带 AI 概念标识。

### Y03 · 云南 9:16 章节手机静帧

~~~text
Use case: photorealistic-natural
Asset type: mobile cinematic pre-journey chapter poster, portrait 9:16
Output intent: a 2160×3840 master still for a mobile journey chapter
Primary request: recompose the Yunnan highland anticipation as a native vertical frame: calm water below, pines and meadow in the middle, cloud and a distant snow ridge rising into open sky.
Scene/backdrop: a quiet lakeshore with a very faint train-window reflection; no exact tourist landmark.
Subject: vertical scale, clear air and the feeling of approaching the mountains.
Style/medium: photorealistic cinematic editorial concept, subtle film grain and physically believable natural color.
Composition/framing: native 9:16. Place the snow ridge between 28% and 48% image height and the waterline near 62%.
UI-safe area: keep the top 18% as open cloud for chapter numbering. Keep the lower 27% dark, simple and low-detail for title, concept label and CTA. Maintain an 8% side-safe margin.
Lighting/mood: blue-hour clarity with restrained warm light on grass, spacious, hopeful and calm.
Color palette: lake blue, snow gray, pine green, paper cream and muted gold.
Materials/textures: water, grass, pine, mountain rock, cloud and a minimal glass reflection.
Geographic integrity: a pre-journey mood image only, not a promise of an exact view.
Constraints: no vertical stretching, no fantasy mountain scale, no neon-blue water and no factual-looking labels.
~~~

验收重点：

- 小屏仍有明显空间尺度；
- 底部能同时容纳标题、“旅前意象”标签与按钮；
- 雪山比例自然，不像奇幻游戏场景。

## 10. 三个路线站 OG 底板

OG 图全部是无字底板，之后通过确定性合成添加真实标题、日期、站点名称与 AI 概念说明。必须原生生成 1.91:1，不要先生成 16:9 再硬裁。

### OG-U · 英国站

~~~text
Use case: photorealistic-natural
Asset type: social sharing OG base plate for an English travel journal, landscape 1.91:1
Output intent: a 2400×1260 master base plate, later exported to 1200×630
Primary request: a refined cinematic memory of an English coastal rail journey after rain.
Scene/backdrop: rain-softened train glass, white chalk coast and steel-blue sea on the right, with a faint honey-stone village reflection.
Subject: railway, coast and remembered early-summer light; one subtle muted red reflection.
Style/medium: premium editorial photography with restrained analog grain and a barely perceptible warm-paper texture at the outer edge.
Composition/framing: exact 1.91:1. Place all cliffs, village details and highlights in the right 48%.
UI-safe area: keep the left 44% as pale mist, soft paper warmth and low detail for deterministic dark-ink title composition. Keep 8% clear around every edge.
Lighting/mood: silver post-rain morning, poetic but natural.
Color palette: #F6EFE1, #1F6572, chalk white, charcoal and #AA2F24 accent.
Geographic integrity: an editorial coastal memory, not a factual route illustration.
Constraints: clean base plate, no text, no map and no London landmark collage.
~~~

验收重点：

- 缩到 600×315 仍能读出海岸与雨窗；
- 左侧能放三行中英文标题；
- 右侧主体不会被平台中央裁切破坏。

### OG-T · 腾冲站

~~~text
Use case: photorealistic-natural
Asset type: social sharing OG base plate for a western Yunnan slow-travel journal, landscape 1.91:1
Output intent: a 2400×1260 master base plate, later exported to 1200×630
Primary request: a cinematic rainy-season old-town courtyard with wet stone, tiled eaves, mountain foliage and quiet thermal vapor.
Scene/backdrop: pale steam and jade shadow on the left, detailed stone architecture, mineral water and one small warm doorway glow on the right.
Subject: humid calm, old town and restorative mountain atmosphere.
Style/medium: premium natural editorial photography with subtle film grain and restrained tactile paper warmth.
Composition/framing: exact 1.91:1. Place architecture, water and warm light in the right 50%.
UI-safe area: keep the left 44% as evenly toned pale vapor and soft jade shadow for deterministic dark-ink title. Keep 8% clear around every edge.
Lighting/mood: cool rainy dawn with one restrained amber accent.
Color palette: #F7F0E5, #4F7667, #466F7A, #A95733 and #BD8646.
Geographic integrity: an atmospheric western Yunnan scene, not an exact attraction reconstruction.
Constraints: no spa-advertising props, no food banquet, no fake signs, no text and no map.
~~~

验收重点：

- 蒸汽不会吞掉全部场景；
- 右侧在小尺寸仍有一个清晰建筑焦点；
- 左侧适合深墨色标题。

### OG-Y · 云南站

~~~text
Use case: photorealistic-natural
Asset type: social sharing OG base plate for a Yunnan pre-journey route journal, landscape 1.91:1
Output intent: a 2400×1260 master base plate, later exported to 1200×630
Primary request: a cinematic highland lake and distant snow ridge at blue hour, with subtle shoreline pines and restrained late-season gold.
Scene/backdrop: deep, calm window-shadow atmosphere on the left; lake highlights, meadow, pines and the believable snow ridge on the right.
Subject: spacious anticipation of a journey toward mountains, without claiming an exact viewpoint.
Style/medium: premium cinematic editorial concept, realistic natural materials, controlled color and subtle grain.
Composition/framing: exact 1.91:1. Place mountain, shoreline and lake highlights inside the right 50%.
UI-safe area: keep the left 44% dark, low-detail and evenly blue for deterministic cream title composition. Keep 8% clear around every edge.
Lighting/mood: cool blue hour, a thin warm horizon and quiet anticipation.
Color palette: #244F68, #5D6F42, #FBF2DF, restrained #B9822B and tiny #7B3328.
Geographic integrity: pre-journey concept imagery, not documentary evidence of a specific view.
Constraints: no famous-landmark montage, no fantasy snow peak, no neon lake, no route and no text.
~~~

验收重点：

- 最终标题使用米白色；
- 图外必须添加“旅前想象 · 生成式影像 · 非实拍记录”；
- 左侧暗部不能死黑，需保留细微层次。

## 11. 参考图连续性附加 Prompt

当横版视觉已经选定，需要生成同一路线的竖版、2:3 海报或 OG 变体时，把入选横版作为 Image 1，并在专属 Prompt 中追加：

~~~text
Input image: Image 1 is the approved landscape master and is a visual-continuity reference only.
Preserve its world, palette, lighting logic, material realism, film-grain character and overall color grade.
Recompose natively for the requested aspect ratio and UI-safe zones.
Do not crop, stretch, mirror or simply extend the source image.
Do not introduce new landmarks, text, route information, people, props or story events.
~~~

## 12. 当前状态与后续使用

截至 2026-07-23，本文件定义的 14 张门户、路线海报、章节静帧与 OG 底板母版已经生成并保存在 `media/cinematic-atlas/image-masters/`。其中 12 张已有页面用途：三条路线海报、六张桌面/手机章节图和三张地图时间线明信片；两张门户 Hero 母版保留为未来改版候选。版本化网页衍生图位于 `public/assets/generated/optimized/image/` 与 `public/assets/generated/cinematic-atlas/web/`，本提示词包现作为美术规范与重做依据，不再按旧批次顺序重复生成。

后续规则：

1. 保留现有母版和网页衍生版；仅在真实页面用途、构图安全区、事实披露或画质不再满足要求时重做单个资产。
2. 新的视频首帧不直接复用本文件中的海报 Prompt。应在 `media/grok-video/<job-id>/` 内根据真实播放器位置重新定义一张 16:9 frame 1；当前 TC04 替换首帧及其最终提示词位于 `media/grok-video/tc04-volcanic-plateau-dawn-16x9/`。
3. 门户与英国已通过的画面只作为曝光、颗粒、色彩和材质参考，不复制其主体、地理关系或建筑。
4. 需要新比例时，以入选母版作为视觉连续性参考并原生重构；不要机械裁切、拉伸或扩图后直接上线。
5. 只在 HTML/CSS 或 OG 合成器中添加真实标题、日期、路线、站点 Logo 和生成式影像说明。
6. 新图片进入 `public/` 前仍需执行本文件的全批次验收清单，并在真实桌面与手机视口中验证。

## 13. 全批次验收清单

### 品牌与美术

- [ ] 一眼具有高端、克制、电影感，不是普通旅游图库。
- [ ] 保留纸张与地图册记忆，但纸张只作为边缘材质，不重新变成全屏米色拼贴。
- [ ] 英国、腾冲、云南去掉标题后仍能通过光线、材质和配色区分。
- [ ] 三条路线共享相近的电影颗粒、黑位密度、自然对比度与高光控制。
- [ ] 没有模仿任何具名艺术家、摄影师、电影、品牌或广告项目。

### 内容与事实安全

- [ ] 图内没有文字、数字、Logo、水印、伪汉字、伪英文或签名。
- [ ] 没有地图、路线、坐标、车次、航班、酒店、站牌或事实性标签。
- [ ] AI 只生成氛围，不暗示伪造的准确地理关系。
- [ ] 云南资产在网页及最终 OG 文字层中标注“旅前想象 · 生成式影像 · 非实拍记录”。
- [ ] 没有可识别人物正脸；如有远景人物，比例和肢体自然。

### 构图与 UI

- [ ] 每张图都按目标比例原生构图，不是横版机械裁切或竖向拉伸。
- [ ] 指定的标题、导航、CTA 和元数据安全区确实低细节且亮度均匀。
- [ ] 重要主体、地平线和建筑不落在按钮、标题或平台裁切高风险区。
- [ ] 横版在 1366×768、1440×1000 下仍能保持焦点与安全区。
- [ ] 竖版在 390×844、375×667、320×568 下仍能保持叙事与文案空间。
- [ ] OG 缩到 600×315 后仍有清晰主体和足够标题对比度。

### 真实感与技术质量

- [ ] 建筑、屋檐、门窗、树木没有重复、扭曲或不可能结构。
- [ ] 雨滴、蒸汽、雾、湖面、玻璃反射和阴影符合物理关系。
- [ ] 没有过度 HDR、过饱和、假镜头光斑、塑料 CGI 或游戏概念图质感。
- [ ] 没有通用黑金奢华模板、商业温泉广告或拥挤旅游宣传画气质。
- [ ] 放大查看时不存在明显生成瑕疵；缩略查看时主题仍清晰。
- [ ] 所有母版保留完整无损或高质量源文件，再由本地管线生成网页衍生资产。
