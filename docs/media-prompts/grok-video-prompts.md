# 「银幕行笺」Grok 单镜头视频生成提示词

> **每次只生成一个 6 秒单镜头，不要一次生成整片。** 每条视频均为单一连续镜头、24 fps、无剪辑。先逐条生成横版 16:9 候选，选定后再生成对应竖版 9:16。

## 生成顺序与统一规范

第一批先生成 `P01 → UK01 → UK02 → UK03 → UK04`，用于门户 Hero 与英国章节原型。每条建议生成两个候选版本。视觉确认后，再生成腾冲和云南。

- 单次只复制一个代码块给 Grok，不要把多条提示词合并。
- AI 视频只承担电影氛围；不得生成地图、路线、坐标或事实标签，路线、地名、日期、标题和字幕均由网页 HTML/CSS 叠加。
- 不需要声音、旁白、音乐或口型。若 Grok 自动生成声轨，回传时保留原文件即可，网站接入时统一移除。
- 云南国庆素材属于未来旅程，上线时必须在真实网页文字层标注“旅前意象 · AI-assisted concept”。
- 横竖版尽量使用相同 seed、参考帧或同一候选风格，保证色彩、光线和物体一致。

## P01｜门户片头：旅行地图册苏醒

**中文用途：** 门户 Hero；保留纸张与地图册基因，同时建立高端电影感。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action cinematic shot for a high-end personal travel atlas website. A refined museum-like tabletop viewed from a 35-degree overhead angle: pale handmade paper, one closed forest-green leather travel journal, a small aged-brass compass, translucent blank vellum, and three unprinted photographic cards arranged with quiet editorial restraint. Every paper surface and card is completely blank, with no geography or labels. Cool dawn side light slowly crosses the paper while a faint breeze lifts one vellum corner and lets it settle naturally. The camera makes a very slow 5 cm lateral glide and imperceptibly returns to the exact opening position. Reserve the left 40 percent as clean warm-paper negative space for an HTML title. Photorealistic paper fibers, restrained cream, sage, ink-blue and brass palette, natural shadows, subtle fine 35mm grain, luxury travel editorial realism. The first and last frames must closely match in camera position, exposure and major object placement for a seamless loop. Silent image only. Hard constraints: no cuts, no text, letters, numbers, captions, maps, geographic outlines, route lines, dotted paths, coordinates, map labels, logos, watermarks, hands, faces, identifiable people, fantasy landmarks, invented architecture, objects appearing or disappearing, morphing, warped paper edges, compass deformation, flicker, frame jitter, abrupt exposure changes, time-lapse, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action cinematic shot for a high-end personal travel atlas mobile website. On a pale handmade-paper tabletop, place one closed forest-green leather travel journal and a small aged-brass compass in the lower-middle of the frame, with translucent blank vellum and the corners of three unprinted photographic cards around them. Every paper surface and card is completely blank. Keep the top 26 percent calm and nearly empty for an HTML title and keep the bottom 18 percent visually quiet for mobile controls. Cool dawn side light moves gently across the paper; one vellum corner lifts slightly and settles. Use a subtle 4 cm vertical-diagonal camera glide that returns to the exact opening position. Photorealistic paper fibers, cream, sage, ink-blue and brass palette, natural shadows, subtle fine 35mm grain. First and last frames must closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, letters, numbers, captions, maps, geographic outlines, route lines, dotted paths, coordinates, map labels, logos, watermarks, hands, faces, people, fantasy landmarks, invented architecture, morphing, warped paper or compass, duplicated objects, flicker, jitter, sudden zoom, CGI, illustration, oversaturated HDR.
```

**验收点：**

- 左侧或顶部留白足够承载标题。
- 指南针、纸张和卡片全程不变形、不增减。
- 首尾曝光与物体位置接近，可自然循环。

## UK01｜英国：雨滴列车窗

**中文用途：** 英国章节开场，表现从 Gatwick 清晨列车出发。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action shot from inside a quiet early-morning British train, looking through a rain-speckled window toward softly blurred green fields and a distant pale coastline. Use a locked 50 mm camera with only subtle natural carriage vibration. A few real raindrops move slowly down the glass while a restrained window reflection drifts across the frame. A broad soft bridge shadow darkens the opening moment, the landscape becomes visible, and a matching soft shadow returns at the end so the first and last frames connect naturally. Keep the right 36 percent dark and visually calm for HTML copy. Cool mist-blue, sage green and a tiny restrained railway-red accent, soft overcast dawn, physically accurate glass reflections, photorealistic live-action travel cinema, subtle fine film grain. Silent image only. Hard constraints: no cuts, no readable station signs, no text, letters, numbers, railway logos, watermarks, face reflections, close-up faces, identifiable passengers, invented landmarks, impossible coastline, duplicated raindrops, melting window geometry, morphing fields, flicker, frame jitter, speed ramp, time-lapse, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action shot from inside a quiet early-morning British train. Frame one tall rain-speckled window centrally, with softly blurred green fields and a pale distant coast outside. Keep the upper 22 percent as calm misty sky for HTML copy and the lower 18 percent as a dark, quiet carriage edge for mobile controls. Use a locked 50 mm camera with subtle natural carriage vibration. A few raindrops descend slowly; a broad soft bridge shadow covers the opening and a matching shadow returns at the end for a seamless loop. Cool mist-blue and sage-green grade, natural overcast dawn, physically accurate reflections, photorealistic live-action, subtle fine film grain. Silent image only. Hard constraints: no cuts, no text, station signs, logos, watermarks, faces or face reflections, identifiable passengers, fantasy landmarks, impossible geography, morphing, warped window frames, duplicated objects, flicker, jitter, sudden exposure changes, CGI, illustration.
```

**验收点：**

- 窗框保持笔直，雨滴不复制或倒流。
- 不出现人脸反射、车标、站名。
- 开头和结尾均由相似阴影包住，循环接缝不突兀。

## UK02｜英国：南部白崖与海风

**中文用途：** Brighton / Seven Sisters 海岸意象。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action coastal shot inspired by the South Downs chalk-cliff landscape, without claiming an exact landmark reconstruction. The camera is low among wind-bent coastal grass, looking toward documentary-plausible white chalk cliffs, a muted blue-grey sea and soft overcast sky. Use a restrained 35 mm lens and a very slow 6 cm push forward that eases back to the opening frame. Grass and one small wave pattern move in a gentle natural cycle. Reserve the left 34 percent as quiet sky and sea for HTML copy. Refined mist-blue, chalk-white and sage palette, soft diffused morning light, realistic cliff geology, natural sea physics, subtle fine 35mm grain, high-end live-action travel editorial. First and last frames must closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, houses, castles, lighthouses, invented monuments, impossible cliff formations, crumbling or morphing geology, duplicated birds, warped horizon, flicker, jitter, artificial waves, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action coastal shot inspired by the South Downs chalk-cliff landscape, not an exact landmark replica. Compose wind-bent grass in the lower foreground, one stable white chalk-cliff profile through the middle, and a large calm overcast sky in the upper 28 percent for HTML text. Keep important cliff detail inside the central 60 percent so mobile cropping remains safe. Use a 35 mm lens with a subtle 4 cm push and return. Grass and a small wave pattern move cyclically; first and last frames closely match. Mist-blue, chalk-white and sage palette, soft natural morning light, physically plausible geology and water, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, buildings, castles, lighthouses, invented landmarks, impossible geology, morphing cliffs, warped horizon, duplicated birds, flicker, jitter, CGI, illustration.
```

**验收点：**

- 白崖地质与海岸透视可信，不出现城堡或灯塔。
- 地平线稳定，崖体不“融化”。
- 草和浪的首尾运动可衔接。

## UK03｜英国：科茨沃尔德石桥晨雾

**中文用途：** Cotswolds 章节意象。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action shot of a quiet documentary-plausible Cotswolds landscape at dawn: one small honey-limestone footbridge over a narrow clear stream, soft meadow grass, mature trees and thin morning mist. No village signage and no landmark claim. Use a 50 mm lens from waist height. The camera makes a delicate 7 cm side arc and returns to the opening composition while leaves, mist and water move subtly and naturally. Reserve the right 34 percent as soft mist and foliage negative space for HTML copy. Warm limestone, sage green, muted cream and cool shadow palette, gentle low-angle light, realistic stone texture and water refraction, subtle fine 35mm grain, premium live-action travel cinema. First and last frames must closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, fantasy cottages, castles, church towers, invented landmarks, bent bridge geometry, changing stone count, morphing trees, floating leaves, flicker, jitter, time-lapse, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action dawn shot of a documentary-plausible Cotswolds landscape. Center one small honey-limestone footbridge in the middle third, with clear stream and meadow below and quiet misty foliage in the upper 25 percent for HTML copy. Keep bridge ends fully inside the central safe area. Use a 50 mm lens and a subtle 5 cm side arc that returns to the opening frame. Leaves, mist and water move gently in a cyclic pattern. Warm limestone, sage green, cream and cool shadow palette, realistic stone and water, soft low-angle light, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, fantasy buildings, castles, church towers, invented landmarks, warped bridge, changing stones, morphing trees, flicker, jitter, CGI, illustration.
```

**验收点：**

- 石桥拱形与石块纹理全程稳定。
- 不生成虚构村庄、教堂或旅游标牌。
- 水面自然，没有倒流或果冻感。

## UK04｜英国：康沃尔蓝色潮汐

**中文用途：** Cornwall 海岸章节或英国章节尾镜。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action shot of a quiet Cornwall-inspired granite cove at blue hour, without recreating a specific landmark. Weathered dark granite occupies the lower foreground, restrained turquoise and ink-blue water moves through the cove, and a thin line of warm late light touches the horizon. Use a stable 65 mm lens with an almost imperceptible 5 cm lateral drift that returns to the opening frame. One complete small wave washes around the same rocks and recedes to create a natural loop. Reserve the left 35 percent as calm sea and sky for HTML copy. Physically accurate water, wet-rock reflections and coastal haze, restrained cinematic contrast, subtle fine film grain, photorealistic luxury travel editorial. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, boats, castles, tidal causeways, lighthouses, invented landmarks, impossible coastline, changing rocks, morphing water, warped horizon, duplicated waves, flicker, jitter, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action shot of a Cornwall-inspired granite cove at blue hour, not a specific landmark replica. Place stable wet granite in the lower third, the small repeating wave in the middle, and calm ink-blue sky in the upper 28 percent for HTML copy. Use a 65 mm lens and a minimal lateral drift that returns to the opening frame. One small wave washes around the same rocks and recedes, with first and last frames closely matched. Restrained turquoise, ink-blue and warm-horizon palette, physically accurate water and reflections, coastal haze, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, boats, castles, lighthouses, causeways, invented landmarks, changing rocks, morphing water, warped horizon, flicker, jitter, CGI, illustration.
```

**验收点：**

- 岩石数量、轮廓全程固定。
- 不出现圣迈克尔山、城堡或其他虚构地标。
- 单次浪涌完整，首尾水位接近。

## TC01｜腾冲：和顺古镇雨后清晨

**中文用途：** 腾冲章节开场。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action shot of a quiet rain-washed lane inspired by Heshun in western Yunnan, presented as an atmospheric travel concept rather than an exact landmark reconstruction. Documentary-plausible grey-tile roofs, dark timber walls, local stone paving, moss and distant mountain haze; no readable shopfronts. Use a 40 mm lens at eye level and a very slow 8 cm forward glide that eases back to the opening position. A roof drip falls into one shallow puddle and soft mist moves gently. Reserve the left 34 percent as calm haze and dark wall for HTML copy. Moss green, charcoal tile, copper brown and cool rain-blue palette, diffused morning light, physically accurate wet reflections, subtle fine film grain, high-end photorealistic travel cinema. First and last frames closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, red-lantern theme-park styling, invented temples, pagodas or gates, warped roofs, bending walls, changing windows, morphing stones, floating objects, flicker, jitter, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action shot of a quiet rain-washed lane inspired by Heshun in western Yunnan, not an exact landmark reconstruction. Frame a stable stone lane leading vertically through the center, with grey-tile roofs and dark timber walls kept inside the central safe area. Leave the upper 24 percent as soft mountain haze for HTML copy and the bottom 16 percent visually quiet for controls. Use a 40 mm lens and a gentle 6 cm push-and-return. One roof drip lands in a shallow puddle; mist moves subtly. Moss green, charcoal, copper brown and rain-blue palette, natural diffused morning light, physically accurate wet reflections, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, red lantern clutter, invented temples, pagodas or gates, warped architecture, morphing paving, flicker, jitter, CGI, illustration.
```

**验收点：**

- 屋檐、窗格、石板线条稳定。
- 不出现商业招牌、红灯笼街或虚构牌坊。
- 水滴与薄雾自然，不遮成白屏。

## TC02｜腾冲：北海湿地浮光

**中文用途：** 北海湿地章节。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action shot inspired by Beihai Wetland near Tengchong. A low camera looks across shallow reflective water, layered reeds and a simple straight wooden boardwalk toward soft western-Yunnan mountain silhouettes in early mist. Treat this as an atmospheric concept, not a survey-accurate landmark image. Use a 50 mm lens with a restrained 6 cm side glide that returns to the opening position. Reeds sway gently and one small circular ripple expands and fades. Reserve the right 35 percent as quiet water and mist for HTML copy. Moss green, pale silver-blue and warm wood palette, soft early-morning light, realistic water reflections and plant motion, subtle fine film grain, photorealistic high-end travel cinema. First and last frames closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, birds, fantasy bridges, temples, invented landmarks, impossible mountains, bent boardwalk rails, duplicated reeds, morphing water, flicker, jitter, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action shot inspired by Beihai Wetland near Tengchong. Compose a simple straight wooden boardwalk entering from the lower center, reflective shallow water and reeds through the middle, and soft mountain mist in the upper 26 percent for HTML copy. Keep boardwalk rails and main reed clusters inside the central safe area. Use a 50 mm lens with a subtle 4 cm side glide and return. Reeds sway gently and one small ripple expands and fades; first and last frames closely match. Moss green, silver-blue and warm wood palette, natural early-morning light, realistic reflections, subtle film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, birds, fantasy bridges, temples, invented landmarks, impossible mountains, warped boardwalk, duplicated reeds, morphing water, flicker, jitter, CGI, illustration.
```

**验收点：**

- 栈道保持笔直，栏杆不增减。
- 湿地水面和远山空间关系可信。
- 不生成鸟群、寺庙或虚构桥梁。

## TC03｜腾冲：热海蒸汽

**中文用途：** 热海温泉主视觉，适合作为腾冲章节首选循环片。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action close landscape shot inspired by the geothermal atmosphere of Tengchong Rehai. Dark volcanic rock, a small naturally steaming mineral-water pool, moss at the edges and soft forest shade fill the frame. Do not reconstruct a named tourist attraction or monument. Use a stable 55 mm camera at low waist height with a very slow 5 cm arc that returns to the opening composition. Steam curls upward, briefly reveals the water surface, then returns to a similar shape for a seamless loop. Reserve the left 36 percent as darker rock and translucent steam for HTML copy. Copper brown, deep moss, mineral blue and soft ivory-steam palette, diffused natural light, physically accurate condensation and water, restrained cinematic contrast, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, hands, spa props, eggs, pots, statues, invented landmarks, opaque whiteout steam, boiling lava, changing rocks, morphing pool edges, flicker, jitter, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action close landscape shot inspired by Tengchong geothermal scenery. Place a small stable mineral-water pool in the lower-middle, dark volcanic rock around it, and translucent rising steam through the center. Keep the upper 24 percent softly shaded and uncluttered for HTML copy. Use a stable 55 mm camera with a subtle 4 cm arc that returns to the opening frame. Steam curls upward, reveals the water, and settles into a similar shape for a seamless loop. Copper brown, deep moss, mineral blue and ivory-steam palette, diffused natural light, physically accurate condensation and water, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, hands, spa props, eggs, pots, statues, invented landmarks, whiteout steam, lava, changing rocks, morphing water edges, flicker, jitter, CGI, illustration.
```

**验收点：**

- 蒸汽半透明、有层次，不形成白场闪切。
- 岩石与池边轮廓固定。
- 不出现游客、温泉蛋、锅具或景区标识。

## TC04｜腾冲：铜瓢暖席

**中文用途：** 腾冲美食地图章节或卡片悬停视频。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous high-end food-cinema shot inspired by a Tengchong home-style copper-pot meal. A stable round hammered-copper pot containing clear simmering beef broth sits on a dark natural-wood table with a restrained arrangement of fresh herbs and two small unmarked earthenware side bowls. No restaurant branding and no hands. Use a 65 mm macro lens at a 40-degree angle. The camera performs a delicate 6 cm arc and returns to the opening position while a small amount of steam rises in a natural repeating pattern; the food itself remains stable. Reserve the right 32 percent as dark wood negative space for HTML copy. Warm copper, forest green and deep brown palette, soft window light, realistic food texture, controlled highlights, subtle fine film grain, premium editorial realism. First and last frames closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, labels, logos, watermarks, hands, faces, people, utensils moving by themselves, raw or unsafe-looking meat, ingredients appearing or disappearing, changing pot shape, duplicated bowls, morphing food, excessive steam, flicker, jitter, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous high-end food-cinema shot inspired by a Tengchong home-style copper-pot meal. Center one stable round hammered-copper pot in the lower-middle, with a restrained amount of fresh herbs and two small unmarked earthenware bowls around it. Keep the upper 24 percent as dark, softly lit wood for HTML copy and avoid cropping the pot rim. Use a 65 mm macro lens at a 40-degree angle with a subtle 4 cm arc that returns to the opening frame. A small amount of steam rises cyclically while the food remains stable. Warm copper, forest green and deep brown palette, natural window light, realistic food texture, subtle film grain, photorealistic editorial quality. Silent image only. Hard constraints: no cuts, no text, labels, logos, watermarks, hands, faces, people, moving utensils, ingredients appearing or disappearing, warped pot, duplicated bowls, morphing food, excessive steam, flicker, jitter, CGI, illustration.
```

**验收点：**

- 铜锅保持正圆，锅沿不扭曲。
- 食物、碗碟数量全程不变。
- 只让蒸汽和光影动，不让菜品“生长”。

## YN01｜云南国庆：昆明湖色晨光

**中文用途：** 云南旅前意象第一章，代表昆明。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action pre-trip cinematic concept inspired by a calm Kunming lakeshore at autumn dawn. A level water horizon, a few willow branches in the near foreground, muted distant hills and pale morning mist; no attempt to recreate a named park or landmark. Use a stable 50 mm lens with a gentle 6 cm side glide that returns to the opening position. Willow leaves move softly and one subtle ripple crosses the same patch of reflected sky. Reserve the left 35 percent as calm water and mist for HTML copy. Lake blue, soft willow green, pale grey and a small touch of autumn gold, physically accurate reflections, natural dawn light, restrained contrast, subtle fine film grain, photorealistic high-end travel cinema. First and last frames closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, birds, pagodas, pavilions, fantasy bridges, invented landmarks, impossible hills, warped horizon, duplicated leaves, morphing water, flicker, jitter, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action pre-trip cinematic concept inspired by a calm Kunming lakeshore at autumn dawn. Frame a level lake horizon in the middle, a few stable willow branches along one side, reflective water below and pale misty sky in the upper 28 percent for HTML copy. Use a 50 mm lens with a subtle 4 cm side glide and return. Willow leaves move gently and one small ripple crosses the water; first and last frames closely match. Lake blue, willow green, pale grey and restrained autumn gold, natural dawn light, physically accurate reflections, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, birds, pagodas, pavilions, bridges, invented landmarks, impossible hills, warped horizon, duplicated leaves, morphing water, flicker, jitter, CGI, illustration.
```

**验收点：**

- 明确是氛围概念，不出现可被误认的具体公园地标。
- 水平线始终平直。
- 柳枝不复制、不变粗或长出新叶。

## YN02｜云南国庆：洱海与苍山

**中文用途：** 云南章节主视觉首选，代表大理。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action pre-trip cinematic concept inspired by the Erhai lakeshore and Cangshan mountain relationship near Dali. A quiet autumn lakeshore with low reeds in the foreground, broad blue water and a documentary-plausible layered mountain ridge beyond; no exact landmark reconstruction and no buildings. Use a 45 mm lens and a restrained 7 cm lateral glide that returns to the opening frame. Reeds move gently, sunlight glints across one narrow band of water, and the mountain silhouette remains completely stable. Reserve the right 35 percent as open water and pale sky for HTML copy. Deep lake blue, mountain grey, dry-grass gold and cool morning light, natural atmospheric depth, physically accurate water, subtle fine 35mm grain, refined photorealistic travel cinema. First and last frames closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, boats, pagodas, temples, invented villages, fantasy mountains, impossible geography, changing ridge profile, duplicated reeds, warped horizon, morphing water, flicker, jitter, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action pre-trip cinematic concept inspired by Erhai and Cangshan near Dali. Place low autumn reeds in the bottom third, broad calm blue water through the middle, and one stable layered mountain ridge below a pale sky. Keep the upper 24 percent clear for HTML copy and all key mountain detail inside the central safe area. Use a 45 mm lens with a subtle 5 cm lateral glide and return. Reeds sway gently and a narrow band of sunlight glints on the water; first and last frames closely match. Lake blue, mountain grey and dry-grass gold palette, natural morning light, physically accurate water, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, boats, temples, pagodas, invented villages, fantasy mountains, changing ridge, duplicated reeds, warped horizon, morphing water, flicker, jitter, CGI, illustration.
```

**验收点：**

- 湖、山空间关系自然，山脊全程不变化。
- 不生成三塔、寺庙、游船或虚构村庄。
- 右侧或顶部留白可承载文案。

## YN03｜云南国庆：丽江蓝时古巷

**中文用途：** 代表丽江古城氛围，但不冒充具体街巷实拍。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action pre-trip cinematic concept inspired by a quiet traditional lane in the Lijiang region at blue hour. Use documentary-plausible local stone paving, dark timber courtyard walls and restrained grey-tile eaves, with rain-softened reflections and distant cool mountain haze. Do not recreate a named street, gate or landmark. Use a 40 mm eye-level lens with a very slow 7 cm forward glide that returns to the opening position. A faint breeze moves one plant and a single roof drip touches a puddle. Reserve the left 34 percent as dark wall and haze for HTML copy. Ink blue, weathered wood, stone grey and one subtle warm-window glow, natural blue-hour light, physically accurate wet surfaces, subtle fine film grain, high-end photorealistic travel cinema. First and last frames closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, red-lantern clutter, fantasy palace architecture, invented gates, pagodas, temples, warped roofs, bending walls, changing windows, morphing paving, flicker, jitter, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action pre-trip cinematic concept inspired by a quiet traditional lane in the Lijiang region at blue hour. Center a stable stone lane vertically, with dark timber walls and grey-tile eaves kept inside the central safe area. Leave the upper 22 percent as cool mountain haze for HTML copy and the lower 16 percent uncluttered for controls. Use a 40 mm lens with a gentle 5 cm push-and-return. One plant moves slightly and a single roof drip reaches a puddle. Ink blue, weathered wood, stone grey and one restrained warm-window glow, natural blue-hour light, realistic wet reflections, subtle film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, lantern clutter, fantasy palaces, gates, pagodas or temples, warped roofs, bending walls, changing windows, morphing stones, flicker, jitter, CGI, illustration.
```

**验收点：**

- 屋顶与墙面结构稳定，没有“古装影城”感。
- 不生成牌坊、寺庙、满街红灯笼或可读招牌。
- 雨后反光自然，石板不流动。

## YN04｜云南国庆：松林揭开雪山

**中文用途：** 云南章节高潮或丽江章节尾镜；上线标记为旅前意象。
**建议时长：** 6 秒。

### 横版 16:9

```text
Create a 6-second, 24 fps, 16:9 single continuous live-action pre-trip cinematic concept of an autumn alpine morning in northwestern Yunnan. Dark pine branches form a stable near foreground, slowly revealing a distant snow-dusted mountain ridge through pale moving mist. This is an atmospheric concept only, not an exact replica of Yulong Snow Mountain or any survey-accurate landmark. Use a 70 mm lens with a restrained 8 cm sideways camera slide that reveals the ridge and then returns to the opening composition. Pine needles move minimally; the mountain profile stays completely fixed. Reserve the right 34 percent as pale sky and mist for HTML copy. Snow grey, pine green, cool blue and restrained autumn gold, soft sunrise rim light, realistic atmospheric depth, subtle fine film grain, photorealistic premium travel cinema. First and last frames closely match for a seamless loop. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, prayer flags, temples, monasteries, fantasy peaks, impossible geography, changing snow line, morphing mountain profile, duplicated branches, flicker, jitter, sudden fog whiteout, CGI, illustration, oversaturated HDR.
```

### 竖版 9:16

```text
Create a 6-second, 24 fps, 9:16 single continuous live-action pre-trip cinematic concept of an autumn alpine morning in northwestern Yunnan. Frame stable dark pine branches along one side and lower foreground, a distant snow-dusted mountain ridge in the middle, and pale sky and mist in the upper 28 percent for HTML copy. This is an atmospheric concept, not an exact Yulong Snow Mountain replica. Use a 70 mm lens with a gentle 6 cm sideways reveal and return. Pine needles move minimally while the mountain profile remains fixed; first and last frames closely match. Snow grey, pine green, cool blue and restrained autumn gold, soft sunrise rim light, realistic depth, subtle fine film grain, photorealistic live-action. Silent image only. Hard constraints: no cuts, no text, signs, logos, watermarks, people, faces, prayer flags, temples, monasteries, fantasy peaks, impossible geography, changing snow line, morphing mountain, duplicated branches, flicker, jitter, whiteout fog, CGI, illustration.
```

**验收点：**

- 山脊和雪线全程固定。
- 不出现寺庙、经幡或虚构尖峰。
- 松枝揭开后能按原路径回到首帧。

## 原片回传与命名规范

请保留 Grok 原始导出，不裁切、不调色、不二次压缩；若原片包含声轨，也不必提前处理。

命名格式：

```text
cinematic-atlas_<shot-id>_<slug>_<ratio>_v<variant>_grok-raw.mp4
```

文件名全部使用 ASCII 小写字母、数字与连字符；`shot-id` 也写成小写，例如 `uk01`。

示例：

```text
cinematic-atlas_p01_portal-atlas_16x9_v01_grok-raw.mp4
cinematic-atlas_p01_portal-atlas_9x16_v01_grok-raw.mp4
cinematic-atlas_uk02_chalk-cliffs_16x9_v02_grok-raw.mp4
cinematic-atlas_tc03_rehai-steam_9x16_v01_grok-raw.mp4
cinematic-atlas_yn02_erhai-cangshan_16x9_v01_grok-raw.mp4
```

若 Grok 导出为 `.mov` 或 `.webm`，保留原扩展名。每个镜头的两个候选分别使用 `v01`、`v02`；确认横版候选后，对应竖版继续沿用同一版本号。若只能先回传一版，优先回传横版原片。
