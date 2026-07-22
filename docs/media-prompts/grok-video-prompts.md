# 「银幕行笺」Grok 首帧锁定视频提示词

更新日期：2026-07-22

> 本文件只用于 Grok Build 的 image-to-video。每条视频都必须从 Codex 已检查、用户已明确批准并锁定的静态首帧开始。没有 `first-frame/approved.*` 和对应哈希时，不得把下方提示词交给 Grok。

## 1. 当前状态

| 镜头 | 状态 | 执行动作 |
| --- | --- | --- |
| `P01` | `accepted`，已上线 | 冻结，不重做 |
| `UK01` | `v03 accepted`，已上线 | 冻结，不重做 |
| `UK02` | `v03-palindrome-loop accepted`，已上线 | 冻结，不重做 |
| `UK03` | `v02 accepted`，已上线 | 冻结，不重做 |
| `UK04` | `v02 accepted`，已上线 | 冻结，不重做 |
| `TC01` | `v01 accepted`，已上线 | 冻结；用户接受其落水滴与单次涟漪，不再重做 |
| `YN01` | `v01 accepted`，已接入 | 湖面、山脊、薄雾与柳枝运动通过 QA |
| `TC02` | `v02 accepted`，已接入 | 1264×720 修复成功；湿地构图、芦苇动作和首尾状态通过技术与逐帧视觉 QA |
| `TC03` | `v01 accepted`，已接入 | 用户明确接受水面凹陷、涟漪与浓白汽柱作为地热动作；不做回文或重渲染 |
| `TC04` | `v02 accepted`，已接入 | 使用火山台地替换镜头；原铜锅 `v01/v02` 仅保留为失败证据 |
| `YN02` | `v02 accepted`，已接入 | `v01` 为 736×400 失败版；用户明确接受 `v02` 的芦苇摆幅 |
| `YN03–YN04` | `v01 accepted`，已接入 | 技术与正常速度视觉 QA 通过 |

已上线镜头的真实提示词、handoff、原片和 QA 结论保存在各自 `media/grok-video/<job-id>/` 中。本文件不把历史镜头重新包装成待生成任务。

## 2. 为什么只做 16:9

当前门户在桌面和手机上都使用横版 `<video>`，并分别选择 `960×546` 桌面衍生版与 `640×364` 移动衍生版。模块进入视口后可自动播放；用户暂停后保持暂停，`prefers-reduced-motion` 环境默认静止。现阶段生成 9:16 视频没有页面消费者，因此全部延期；手机「光影片章」继续使用已完成的竖版静态图。

## 3. 统一执行规则

1. 每次只处理一个镜头、一个比例和一个版本。
2. Codex 先生成静态首帧、检查原图并写 `qa/still-review.md`。
3. 用户明确批准后，才把候选复制为 `first-frame/approved.*` 并锁定哈希。
4. Grok 使用批准首帧作为 frame 1，不从文字重新生成场景。
5. 默认锁定相机，只设计一个主要动作；不再把主体、环境、光线与相机往返塞进同一条六秒视频。
6. Grok 每次只生成一个版本。若失败，保留原片，写明最早缺陷时间，只改一个变量并重新征得生成许可。
7. 云南镜头属于未来旅程，网页必须显示“旅前想象 · 生成式影像 · 非实拍记录”。提示词中的免责声明不能替代网页文字。

## 4. 电影感控制原则

- 电影感由已批准首帧中的焦段、机位、构图、自然光、空气透视、材质、色彩与黑位层次建立。
- 视频只加入一个很小的生命迹象，使画面像一张缓慢呼吸的旅行剧照。
- 相机默认完全锁定。若后续确有叙事理由使用相机运动，应移除主体运动，仍保持全片只有一个主动作。
- 文案安全区必须在六秒内保持低细节、稳定曝光和稳定几何。
- 不能把“请回到首帧”当作循环保证。动作必须在物理上能完成一个周期，或适合通过独立 QA 的回文派生。

## 5. TC01｜和顺雨后石巷

**用途：** 腾冲视频试点与章节开场。

**首帧作业：** `media/grok-video/tc01-heshun-rain-lane-16x9/`
**当前状态：** 用户偏好的静帧 `v05` 已锁定，`v01` 技术 QA 通过并获用户明确验收。成片实际出现落水滴与单次涟漪，偏离下方锁定水面提示词，但用户将其接受为有意动作；该版本冻结，不再重做。

旧方案让首帧中的涟漪先消失、屋檐水滴再落下，并要求结尾重新长出同一颗水滴和同相位涟漪。下方提示词曾尝试把动作收敛为附着水滴的毫米级摆动；Grok 仍生成了落水滴与涟漪。该偏差已经由用户对 `v01` 的明确验收覆盖，但不能作为其他镜头忽略锁定提示词的先例。

```text
Create one 6-second, 24 fps, 16:9 continuous photorealistic live-action image-to-video shot, using the supplied approved source image exactly as frame 1. Preserve the complete source composition and photographic character: every grey-tile roof edge, timber post and window, stone-paving line, moss patch, raised shallow stone-basin edge, water level and existing restrained ripple phase, mountain profile, hanging eave droplet, object count, scale, cool rainy-dawn exposure, tiny amber interior accent, and the quiet dark-jade left 34 percent HTML-copy area must remain fixed and recognizable.

The camera is completely locked. The only principal motion is the single hanging rain bead already attached to the near eave: a faint residual breeze and natural surface tension make that same bead elongate downward by only about 1–2 mm, sway once by less than 1 mm, and return to its exact frame-1 rounded shape without releasing. Hold the approved opening state from 0.0 to 1.0 seconds; begin the microscopic deformation gradually, reach the maximum elongation around 2.8 seconds, and settle fully from 4.4 to 6.0 seconds. Preserve realistic gravity, adhesion, transparency and the same specular highlight. Keep the existing basin ripple phase, water level, reflections, mist, architecture, vegetation, exposure and left copy-safe zone effectively still. End with the same attached bead shape and tonal state as frame 1 for an unobtrusive website loop.

Silent image intent; retain any automatically generated audio only in the raw master. Hard constraints: no cuts, no camera movement, no zoom, no falling droplet, no new droplet, no ripple growth or contraction, no rainfall, no vegetation motion, no moving mist, no text, pseudo-writing, signs, logos, watermarks, people, faces, hands, vehicles, red lantern clutter, paifang, temples, pagodas, tourist gates, invented landmarks, objects appearing or disappearing, warped roofs, bending walls, changing windows, changing basin edges or water level, morphing paving, flicker, frame jitter, exposure pulse, time-lapse, CGI, illustration, crosshatch, moire pattern, or oversaturated HDR.
```

**重点验收：**

- 首帧与批准图一致，左侧浅色文案区不脉冲、不变暗。
- 水滴全程附着，只做毫米级形变后回到首帧，不落下、不复制。
- 首帧已有的克制涟漪相位保持不变，水面不产生新的波纹或水位变化。

## 6. YN01｜昆明湖色晨光

**用途：** 云南旅前意象试点。

**首帧作业：** `media/grok-video/yn01-kunming-lakeshore-16x9/`
**当前状态：** 另一会话已锁定静帧 `v01`，生成并验收 `v01` 原片；本镜头不再重复生成。

旧方案同时安排柳叶、涟漪和相机往返，动作过多。优化后锁定相机、湖面、雾和山脊，只让右侧同一组柳枝完成一次轻摆。

```text
Create one 6-second, 24 fps, 16:9 continuous photorealistic live-action image-to-video pre-trip concept shot, using the supplied approved source image exactly as frame 1. Preserve the exact source composition and natural cinema grade: every willow branch fork and connected leaf group, the strictly level lake horizon, low continuous snow-free ridge, mist boundary, waterline, reflections, object count, cool autumn-dawn exposure, and the calm open-water and pale-mist left HTML-copy area must remain fixed and recognizable.

The camera is completely locked. The only principal motion is the same connected willow group already entering from the upper-right and right edge: one extremely light morning breeze moves that group through a small coherent arc of no more than 1–2 cm and returns it to the exact frame-1 resting silhouette. Hold the approved opening pose from 0.0 to 0.8 seconds; ease into the movement, reach the maximum displacement around 2.8 seconds, and settle fully from 4.6 to 6.0 seconds. Maintain believable flexible leaf tips with stable branch forks and no independent leaf flutter. Keep the lake surface, mist, ridge, horizon, reflections, exposure and left copy-safe zone effectively still. End with the same branch silhouette, water state and tonal balance as frame 1 for an unobtrusive website loop.

Silent image intent; retain any automatically generated audio only in the raw master. This is an atmospheric pre-trip concept, not documentary evidence of a named Kunming location. Hard constraints: no cuts, no camera movement, no zoom, no ripple band, no waves, no drifting mist, no new branches or leaves, no falling leaves, no duplicated leaves, no text, pseudo-writing, signs, labels, logos, watermarks, maps, people, faces, birds, boats, bridges, pavilions, pagodas, temples, buildings, railings, benches, lamps, invented landmarks, snow mountains, fantasy peaks, changing ridge profile, warped horizon, morphing water, flicker, frame jitter, exposure pulse, CGI, illustration, or oversaturated HDR.
```

**重点验收：**

- 左侧湖面和雾保持安静，米白色文案能够稳定叠加。
- 水平线、山脊、雾层和水面纹理不漂移。
- 柳枝按一个整体轻摆并回位，不长叶、不复制、不闪烁。

## 7. TC02｜北海湿地浮光

**用途：** 腾冲第二批自然镜头。
**启动条件：** `TC01` 与 `YN01` 均通过视频 QA，且播放器扩容方案已确定。
**当前状态：** `v01` 因 736×400 画布未通过技术门槛。`v02` 保持首帧和运动完全不变，只要求项目既有的 1264×720 720p-class 输出；生成结果为 1264×720、24 fps、6.0417 秒，技术与逐帧视觉 QA 通过，状态为 `accepted`。

首帧必须原生建立低机位浅水、结构简单的直线栈道、少量芦苇和可信的滇西低山。不要把密集芦苇、鸟群或复杂倒影放进首帧。

```text
Create one 6-second, 24 fps, 16:9 continuous photorealistic live-action image-to-video shot, using the supplied approved source image exactly as frame 1. Lock the exact boardwalk geometry, rail count, shallow-water edge, reflection layout, distant mountain silhouette, mist boundary, object count, early-morning exposure, and the approved HTML-copy safe zone.

The camera is completely locked. The only principal motion is one connected foreground reed cluster identified in the approved frame: a very light breeze bends that same cluster through one small coherent arc and returns it to its exact opening silhouette. Hold still for 0.8 seconds, move gradually to the maximum displacement around 2.8 seconds, and settle fully by 6.0 seconds. Keep all other reeds, the boardwalk, water, reflections, mist and mountains effectively still. Preserve realistic reed flexibility and stem attachment without texture shimmer. End at the frame-1 reed pose and tonal state.

The output canvas must be exactly 1264×720 pixels, the approved 720p-class delivery used by this project; 736×400 and every other canvas are invalid. Hard constraints: no cuts, no camera motion, no ripple, no birds, no people, no text, signs, logos, fantasy bridges, temples, invented landmarks, impossible mountains, bent rails, duplicated reeds, changing reflections, morphing water, warped horizon, flicker, jitter, exposure pulse, CGI, illustration, or oversaturated HDR.
```

## 8. TC03｜热海矿物水与薄汽

**用途：** 腾冲地热氛围镜头。
**启动条件：** 先确认当前无限循环播放器接受“低层底汽 + 单次小汽团生成并消散”的完整周期。
**当前状态：** `v01` 为 1264×720、24 fps、6.0417 秒，技术 QA 通过。用户在看到从约 `0.250s` 起的水面凹陷、涟漪与浓白垂直汽柱后，明确将其接受为有意地热动作；状态已改为 `accepted`，不制作回文或重渲染。下方更克制的“已有底汽密度呼吸”只保留为未来可选替代，不是当前待生成任务。

首帧必须是小尺度、非景点复刻的矿物水与火山岩近景；底层蒸汽半透明，岩石和池边轮廓清楚。不要让大团白汽占据安全区。

```text
Create one 6-second, 24 fps, 16:9 continuous photorealistic live-action image-to-video shot, using the supplied approved source image exactly as frame 1. Lock every volcanic-rock contour, mineral-pool edge, moss patch, waterline, background forest shape, object count, natural diffused exposure, and the approved HTML-copy safe zone. Preserve the same thin translucent base-steam layer visible in frame 1.

The camera is completely locked. Do not create a new plume, jet, vent or object. The only principal motion is a barely perceptible breathing change inside the same thin translucent base-steam patch already visible above the right-center pool surface: its local density increases by no more than 5 percent while the soft upper edge drifts laterally by only 1–2 cm, then both return to the exact frame-1 state. Hold frame 1 unchanged from 0.0 to 1.0 seconds; ease into this low horizontal steam movement from 1.0 to 2.8 seconds, then settle completely from 2.8 to 5.0 seconds and hold the opening state through 6.0 seconds. Keep the water surface, rocks, moss, forest and exposure completely still.

Hard constraints: no cuts, no camera movement, no zoom, no second steam plume, no opaque vertical column, no geyser, no water dimple, no bubble, no ripple, no whiteout, no changing rocks or pool edges, no boiling lava, no people, hands, spa props, eggs, pots, statues, text, signs, logos, invented landmarks, flicker, jitter, exposure pulse, CGI, illustration, or oversaturated HDR.
```

## 9. TC04｜火山台地晨雾

**用途：** 作为腾冲自然地貌收束镜头，补齐和顺古镇、北海湿地、热海地热之后尚未出现的“火山”概念。
**事实要求：** 只表达可信的腾冲湿润火山高地意象，不复刻或声称某个具名观景点。
**首帧作业：** `media/grok-video/tc04-volcanic-plateau-dawn-16x9/`
**当前状态：** 原铜锅作业 `tc04-copper-pot-supper-16x9` 的 `v01/v02` 均因灰白球状气泡失败，完整保留为退役审计记录，不制作食物 `v03`。新火山作业的 1672×941 `candidate-v02` 已获用户明确批准并锁定。2026-07-22 唯一一次 `image_to_video` 调用因当前 xAI 团队启用 ZDR、请求缺少必需的 `output.upload_url` 而返回 HTTP 400；没有原片且没有自动重试。v01 handoff 保留，等待上传目标或 ZDR 状态解除后重新授权。

首帧使用自然平视 40 mm 视角：圆润覆草的休眠火山台地位于中右侧，湿润玄武岩和苔绿色草坡建立地域概念，左 34% 是适合米白文字的中暗雾灰安全区。右下只保留一簇根部清楚、姿态中性的银草，作为唯一运动对象；禁止喷发、烟柱、熔岩、雪峰、游客设施和具名地标复刻。

```text
Create exactly one 6-second, 24 fps, 16:9 continuous photorealistic live-action image-to-video shot, using the supplied approved source image exactly as frame 1. The output canvas must be exactly 1264×720 pixels. Preserve the exact dormant-volcanic ridge silhouette, level horizon, basalt and scoria placement, ground contours, grass roots, object count, cloud-grey mist boundary, dawn exposure, color balance and the approved left-side HTML-copy safe zone.

The camera is completely locked. Hold the opening frame unchanged from 0.0 to 1.0 seconds. From 1.0 to 2.8 seconds, the only principal motion is the single connected silvergrass tuft in the lower-right foreground bending laterally by only 1–2 cm under one very light breeze. From 2.8 to 5.0 seconds, ease the same tuft back to its exact frame-1 pose, then hold that opening state unchanged through 6.0 seconds. The roots remain fixed and every blade moves as one connected plant. Keep the ridge, basalt, ground, all other vegetation, mist, sky and exposure completely still.

Hard constraints: no cuts, no camera movement, no pan, tilt, push-in, zoom, parallax or lens breathing; no moving mist or clouds; no eruption smoke, steam plume, lava, geyser, birds, people, vehicles, tourist infrastructure, buildings, signs, text, logos or invented landmarks; no new grass, duplicated blades, morphing ridge, shifting stones, changing horizon, flicker, jitter, exposure pulse, CGI, illustration or oversaturated HDR. The last frame must match frame 1 closely enough for an invisible infinite loop.
```

**重点验收：**

- 必须输出 1264×720；736×400 或其他画布直接失败。
- 火山轮廓、雾、天空、玄武岩、曝光和左侧文字区全程静止。
- 只有右下同一簇银草连根保持固定，完成 1–2 cm 的整体轻摆并回到首帧姿态。

## 10. YN02｜洱海与苍山关系

**用途：** 云南第二批自然镜头。
**披露：** 旅前意象，不重建具体观景点。
**当前状态：** `v01` 的湖面、山脊、文案安全区与芦苇动作在代表帧中保持稳定，但 736×400 画布使技术门槛失败。用户曾短暂认为 v01 可用，发现分辨率后立即撤回并要求 v02。已授权的 `v02` 在 xAI 视频生成 API 路径连续失败，没有原片；Grok 违背 handoff 自动重试，共发起六次失败调用，是否计入额度无法确认。停止重试，等待 API 路径恢复并重新授权。

首帧应使用宽阔湖面、低芦苇与可信的层叠山脊表达湖山关系；禁止三塔、寺庙、游船、村庄和夸张雪线。

```text
Create one 6-second, 24 fps, 16:9 continuous photorealistic live-action image-to-video pre-trip concept shot, using the supplied approved source image exactly as frame 1. Lock the level water horizon, exact layered mountain ridge and snow-free profile, low reed layout, shoreline relation, reflection pattern, object count, cool morning exposure, and the approved HTML-copy safe zone.

The camera is completely locked. The only principal motion is one connected low reed cluster already isolated in the approved foreground: a very light lakeshore breeze bends that cluster through one small coherent arc and returns it to its exact frame-1 silhouette. Hold still for 0.8 seconds, reach the smallest natural displacement around 2.8 seconds, and settle fully by 6.0 seconds. Keep the lake, reflections, every other reed, mountain ridge, sky and exposure effectively still.

The output canvas must be exactly 1264×720 pixels, the approved 720p-class delivery used by this project; 736×400 and every other canvas are invalid. Hard constraints: no cuts, no camera movement, no zoom, no water glint sweep, no waves, no boats, people, text, signs, temples, pagodas, invented villages, fantasy mountains, changing ridge profile, duplicated reeds, warped horizon, morphing water, flicker, jitter, exposure pulse, CGI, illustration, or oversaturated HDR.
```

## 11. YN03｜丽江蓝时古巷

**用途：** 丽江地区旅前氛围，不冒充具体古城街巷实拍。
**循环修正：** 不再使用落水滴动作。

首帧必须使用可信石板、克制木构与灰瓦，不出现牌坊、寺庙、满街红灯笼、商业招牌或“古装影城”式夸张布景。

```text
Create one 6-second, 24 fps, 16:9 continuous photorealistic live-action image-to-video pre-trip concept shot, using the supplied approved source image exactly as frame 1. Lock every roof edge, timber frame, window, stone-paving line, wet reflection, mountain-haze boundary, warm-window accent, object count, blue-hour exposure, and the approved HTML-copy safe zone.

The camera is completely locked. The only principal motion is one connected broad-leaf plant already isolated beside the lane: one faint breeze moves that same plant through a small coherent arc and returns it to its exact frame-1 silhouette. Hold the opening pose for 0.8 seconds, reach the maximum displacement around 2.8 seconds, and settle fully by 6.0 seconds. Keep the wet paving, reflections, roofs, windows, haze and light completely stable.

Hard constraints: no cuts, no camera movement, no zoom, no falling droplets, no ripples, no new plants, no text, signs, logos, people, faces, lantern clutter, fantasy palaces, invented gates, pagodas or temples, warped roofs, bending walls, changing windows, morphing stones, flicker, jitter, exposure pulse, CGI, illustration, or oversaturated HDR.
```

## 12. YN04｜松林与远山晨雾

**用途：** 云南旅前意象的收束镜头。
**事实要求：** 不声称复刻玉龙雪山；山脊、雪线和地理关系不得在视频中变化。

首帧必须让一组结构清楚的近景松枝与远处可信山脊形成层次；文案区使用淡雾和天空，不使用寺庙、经幡或虚构尖峰。

```text
Create one 6-second, 24 fps, 16:9 continuous photorealistic live-action image-to-video pre-trip concept shot, using the supplied approved source image exactly as frame 1. Lock the exact distant mountain and snow-line profile, mist boundary, sky, every foreground branch fork, object count, cool sunrise exposure, and the approved HTML-copy safe zone.

The camera is completely locked. The only principal motion is one connected foreground pine-needle group identified in the approved frame: a very light highland breeze moves that group through one small coherent arc and returns it to the exact opening silhouette. Hold still for 0.8 seconds, move gradually to the maximum displacement around 2.8 seconds, and settle fully from 4.6 to 6.0 seconds. Keep all other branches, mist, mountain, snow line, sky and exposure effectively still.

Hard constraints: no cuts, no camera movement, no zoom, no revealing slide, no moving fog bank, no new or duplicated branches, no text, signs, logos, people, prayer flags, temples, monasteries, fantasy peaks, impossible geography, changing snow line, morphing mountain profile, flicker, jitter, whiteout, exposure pulse, CGI, illustration, or oversaturated HDR.
```

## 13. Grok handoff 与回传

不要直接把本文件整段交给 Grok。批准首帧后，从对应镜头复制一个代码块到该作业的 `prompts/video.md`，补齐与真实首帧一致的对象名称和安全区，再使用项目的 Grok 视频流程生成锁定 handoff。

原片保存在：

```text
media/grok-video/<job-id>/video/raw/<job-id>_v<variant>_grok-raw.mp4
```

例如：

```text
media/grok-video/tc01-heshun-rain-lane-16x9/video/raw/tc01-heshun-rain-lane-16x9_v01_grok-raw.mp4
```

保留 Grok 原始导出，不裁切、不调色、不静音、不二次压缩。若原片包含声轨，原样保留。网页衍生版只在 `PASS` 后另行生成。

## 14. PASS / REVISE 规则

技术报告必须记录容器、编码、尺寸、帧率、时长、音轨、首帧相似度与首尾诊断，并生成代表帧和联系表。视觉结论只能写：

```text
PASS — <已满足的画面、运动、循环和产品条件>
```

或：

```text
REVISE — <最早失败时间>; <可见缺陷>; <唯一的提示词修改>
```

不能使用 `PASS WITH FIXES`。如果必须修复，就仍然是 `REVISE`。
