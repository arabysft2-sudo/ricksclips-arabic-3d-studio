# RicksClips3000-Grade 3D Arabic Shorts — Master Programming & Production Specification (v2.0)

> **الهدف الهندسي:** ملف مواصفات برمجية وتشغيلية متكامل (Drop-in Master Spec & Engine Blueprint) لبناء وإنتاج **33 فيديو شورتس عمودي (2K 1440×2560 @ 30fps)** بأسلوب [Ricks Clips (@ricksclips3000)](https://vidiq.com/youtube-stats/channel/@ricksclips3000/videos/) في مرحلتيه المتقدمتين (المرحلة 2 و3 — عوالم 3D واقعية/مؤسلَبة عالية التفاصيل + شخصيات 2.5D/3D بحواف حبر + كاميرات سينمائية لا تتوقف + كابشن عربي احترافي RTL بدون أخطاء تشكيل أو تقطيع).
>
> **الميزة التنافسية على كل ملفات السوق:** يدمج هذا الملف الثوابت الرياضية المُقاسة من [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) (رخصة MIT) وهيكلية الشخصيات ثلاثية الأبعاد وسلسلة المعالجة من [thuann-vn/claude-3d-animated-shorts](https://github.com/thuann-vn/claude-3d-animated-shorts)، ويتجاوزهما بـ 4 ترقيات حاسمة: **(1) بيئات 3D واقعية-مؤسلَبة (PBR + Blender GLB + Shaders)** بدلاً من مكعبات Low-Poly، **(2) محرك كابشن عربي RTL احترافي (HarfBuzz/libass)** مع مسار منفصل للشاشة الخضراء/الشفافية، **(3) معمارية مصنع لـ 33 حلقة متوازية على Linux/GitHub Fleet**، و**(4) بوابات جودة آلية (QA Gates) + ناقد أعمى (Blind Critic)**.

---

## 1. البنية الهندسية للمشروع (Repository & 33-Episode Factory Layout)

```text
ricksclips-arabic-3d-factory/
├── SKILL.md                          # هذا الملف — الدليل التنفيذي لوكيل البرمجة (Claude Code / Gemini / Codex)
├── config/
│   ├── style_constants.json          # كافة الثوابت الرقمية المقفلة (الألوان، الحبر، الكاميرا، الإضاءة)
│   └── batch_33_manifest.json        # جدول إنتاج الـ 33 حلقة (الموضوع، البيئة، مجسمات GLB، الـ Shaders، حالة الإنجاز)
├── engine/
│   ├── character_rig.ts              # محرك الشخصيات (3D Mixamo/Procedural Rig + رأس أبيض مسطّح + حبر 2D + IK)
│   ├── world_builder.ts              # محرك البيئات الواقعية المؤسلَبة (Poly Haven PBR + Blender GLB + Sight-Line Culler)
│   ├── camera_director.ts            # محرك الكاميرا (Smootherstep + Punch Push-in + Match-Cut + 7-Frame Shake)
│   ├── post_pipeline.ts              # سلسلة المعالجة المرتّبة (n8ao → World Ink → DOF → Bloom → ACES → SMAA)
│   └── shaders/
│       ├── world_ink_pass.glsl       # شادر حواف العالم (Silhouettes + Depth + Normal Creases قبل الـ DOF)
│       ├── thermal_ramp.glsl         # شادر التمدد الحراري/الفيزيائي (بنفسجي → وردي → أصفر متوهّج)
│       └── volumetric_shaft.glsl     # أشعة الضوء الحجمية للنوافذ والفضاء
├── blender/
│   ├── build_worlds.py               # سكربت Blender لتصدير عوالم وـ Hero Props عالية التفاصيل بصيغة .glb مضغوطة (Draco)
│   └── pbr_to_stylized_bake.py       # تحويل خامات PBR الواقعية (Poly Haven) إلى خامات Painted-Realistic موحّدة
├── captions/
│   ├── arabic_caption_engine.py      # مولّد الكابشن العربي الاحترافي (words.json → 2K .ass + مسار Green-Screen/Alpha)
│   └── fonts/                        # Cairo-Black.ttf + Tajawal-ExtraBold.ttf + IBM-Plex-Sans-Arabic-Bold.ttf
├── audio/
│   ├── voice_align.py                # ElevenLabs Arabic TTS + WhisperX Word-Level Alignment → words.json
│   └── sfx_mixer.py                  # خلط الصوت (Voice -14 LUFS + Music -24 LUFS مع Sidechain Ducking + SFX)
├── qa/
│   ├── short_qa.py                   # فحص الإطارات المجمدة، الصمت، مناطق اليوتيوب الآمنة، ومقارنة 360px للموبايل
│   └── blind_critic_sheet.py         # توليد لوحة 23 صورة عشوائية (12 من الحلقة + 11 مرجعية) للتحكيم الأعمى
└── episodes/
    ├── ep01_... /                    # script.md, words.json, story.ts, world.glb, out/master_2k_clean.mp4, out/captions_2k_green.mp4
    └── ep33_... /
```

---

## 2. الثوابت الرقمية المقفلة للأسلوب (Machine-Executable Style Laws)

لا تُستخدم صفات إنشائية غامضة (مثل «إضاءة جميلة» أو «كاميرا سريعة») داخل الكود أو أوامر الوكيل؛ كل عنصر بصري محكوم بقيم رقمية دقيقة ومقاسة:

| العنصر التقني | القيمة الرقمية المقفلة (2K 1440×2560 @ 30fps) | ملاحظات التنفيذ الحرجة (Gotchas) |
| :--- | :--- | :--- |
| **الدقة ومعدل الإطارات** | `1440×2560` (نسبة 9:16)، `30 fps`، ترميز `H.264 High@L5.1` (`CRF 16`, `yuv420p`) | للمعاينات السريعة استخدم `--scale 0.5` (`720×1280`)؛ واضرب كافة قياسات البكسل في الـ Post-Processing بمعامل `1.333×` عند الرندر النهائي 2K مقارنة بـ 1080p ([mromidev SKILL.md](https://www.typingmind.com/skills/mromidev-cartoon-3d-short)). |
| **حبر العالم (World Ink)** | سُمك `4.0 px` عند عرض 1440 (`3.0 px` عند 1080)، لون `#0B0A0C`، ثابت تقريباً مع المسافة | يُطبّق على الـ Silhouettes وقفزات العمق (Depth Jumps) وثنيات الـ Normals فقط. **ممنوع** رسم خطوط على التقاء الجدار بالأرض أو الأفق، و**ممنوع** شمول الشخصيات داخل World Ink. |
| **أبعاد الشخصية** | الطول الكلي `3.5 × ارتفاع الرأس (HH)`، الساقان `1.4 HH`، الرأس بيضاوي `h/w = 0.93` | ذقن أضيق قليلاً وتاج رأس أكثر استدارة. لون الوجه أبيض مطفي بسطوع `0.93` (`#EDEDEB`)، بدون لمعان (No Specular)، بدون Blush، بدون لمعان عين. |
| **حبر الشخصية والأطراف** | لون الحبر `#201628` إلى `#2F1D28` (برقوقي داكن)، سُمك مضاعف `1.4×` أسفل الرأس والظل | أطراف خيطية (Noodle/Stick limbs) بسُمك `0.055 × عرض الرأس`، أيدٍ بنقطة حبر أو Mitten، مع IK لتثبيت القدمين على الأرض (Planted Feet) دون انزلاق. |
| **الحياة الدقيقة (Micro-Life)** | تمايل المشي `3%–7%`، ميل الجذع `1°–7°`، رمش العين كل `0.5–2.3s` لمدة `4 إطارات` | تعبيرات الوجه: جفن نصف مغلق (Deadpan) للبطل الواثق، وعيون واسعة + قطرات عرق 2D + اهتزاز حواجب + بخار أذن عند الذعر أو الغضب ([Why Perfect Railroads Don't Work](http://www.youtube.com/watch?v=7xS87iActkU)). |
| **الإضاءة والتلوين** | مفتاح دافئ `#FFB86C` (`3500K`, شدة `2.4`) + ظل بارد `#2A4B7C` (Hemisphere/Rim) | استخدام `ACESFilmicToneMapping` بتعرّض `1.08`، مع `n8ao` (Ambient Occlusion) لمنح البيئات الواقعية ثقلاً وعمقاً سينمائياً ([thuann-vn/claude-3d-animated-shorts](https://github.com/thuann-vn/claude-3d-animated-shorts)). |
| **ترتيب المعالجة (Post Order)** | `Render → n8ao → World Ink → Shallow DOF → Selective Bloom → ACES → SMAA` | **تحذير قاتل:** دمج الـ Ink مع الـ DOF في Pass واحد يمحو الحبر. يجب تنفيذ `World Ink` في Pass مستقل **قبل** `DOF` مباشرة. |
| **إيقاع السرد العربي** | `3.2–3.7 كلمة/ثانية` (~195–225 كلمة عربية لمدة 60 ثانية)، استباق بصري `150ms` | تبدأ الحركة البصرية قبل نطق الكلمة المفتاحية بـ 4–5 إطارات (`150ms`) لتبدو الاستجابة طبيعية وحية. |

---

## 3. معمارية البيئات الاحترافية الواقعية المؤسلَبة (Realistic-Stylized 3D Worlds)

الفرق الجوهري بين الفيديوهات الهاوية وفيديوهات المرحلة 2 و3 في [Ricks Clips](http://www.youtube.com/watch?v=VS1Z_Q-Klt8) (مثل قاعة العرش والتنانين البرونزية، وادي السكك الحديدية، ومركبة الفضاء *LODESTAR* في [Why Astronauts Can't Flush in Space](http://www.youtube.com/watch?v=NpRAk-5VKlo)) هو **البيئة الواقعية ذات القوام المرسوم (Painterly PBR Realism)** وليس المكعبات البلاستيكية المسطّحة:

1. **خط بناء الأصول في Blender (`blender/build_worlds.py`):**
   - استيراد خامات PBR عالية الدقة (2K Albedo + Normal + Roughness) من مكتبات CC0 الموثوقة مثل Poly Haven (أخشاب متشققة، صخور كانيون طبقية، معادن مصقولة، بلاط شطرنجي عاكس، أقمشة مخملية).
   - تطبيق فلتر **Kuwahara / Bilateral Smoothing** خفيف على خريطة الـ Albedo داخل Blender أو Python لإزالة الضوضاء الفوتوغرافية الدقيقة وتحويل السطح إلى **واقعية مرسومة بفرشاة (Painterly Realism)** تحافظ على العمق والانكسار الضوئي.
   - الأجسام المحورية (Hero Props: قطار بخاري، تنين برونزي، مفاعل، مركبة فضائية، ساعة قديمة) تُبنى أو تُستورد كـ `.glb` مضغوط بـ Draco/Meshopt وتُعيّن لها `Roughness` بين `0.35–0.75` (مع معادن `Metalness 0.85` للبرونز والفولاذ) حتى تلتقط الإضاءة الدافئة والـ Rim Light البارد.
2. **النصوص والواجهات داخل العالم (Diegetic Text & Live HUDs):**
   - جميع اللافتات والصحف وشاشات التحكم (مثل شاشات المراقبة، لافتات المحال، شاشات الهاتف) تُرسم كـ **CanvasTexture عالية الدقة (1024×1024+)** بتوجيه عربي سليم (أو إنجليزي حسب سياق القصة) ومربوطة مباشرة بمادة الـ Mesh، مما يضمن قراءة 100% بوضوح 2K دون أي تشوّه.
3. **نظام حجب العوائق الذكي (Sight-Line Raycast Culler):**
   - في كل إطار، يُطلق المحرك أشعة (Raycasting) من موقع الكاميرا نحو رأس الشخصية البطل؛ أي جدار أو سقف أو عمود يقطع خط الرؤية يُخفى تلقائياً أو تتحوّل شفافيته تدريجياً، لمنع الكاميرا من الوقوع داخل جدار في اللقطات الضيقة.

---

## 4. محرك الكاميرا السينمائية والانتقالات (`engine/camera_director.ts`)

قواعد الحركة الصارمة المستخلصة من آخر 33 شورتس:
- **لا وجود لإطار جامد:** كل لقطة ثابتة (Hold) تتقدّم (Push-in) بمعدل `0.15%–0.35%` لكل إطار، وتقفز إلى `0.60%` لكل إطار عند كلمات الصدمة (Punch Words).
- **انتقالات ناعمة (Smootherstep Glides):** مدتها `18–40 إطاراً` بسرعة قصوى لا تتجاوز `37.5 px/frame` عند 1080p (`50 px/frame` عند 2K) لمنع الدوار البصري.
- **اهتزاز الصدمة (Impact Shake):** بدون حركة يد عشوائية (No Handheld Float)؛ عند الانفجار أو السقوط، يعكس الاهتزاز إشارته كل إطار ويتلاشى أسياً خلال `7 إطارات` بالضبط.

```typescript
// engine/camera_director.ts — Production Camera Rig & 5 RicksClips Signature Moves
import * as THREE from 'three';

export type CameraMoveType =
  | 'HOLD_PUSH'
  | 'BULLET_TRACK'
  | 'PUPIL_MATCH_CUT'
  | 'CRANE_REVEAL'
  | 'CUTAWAY_ORBIT';

export interface ShotSpec {
  id: string;
  startFrame: number;
  endFrame: number;
  move: CameraMoveType;
  fromPos: [number, number, number];
  toPos: [number, number, number];
  fromLook: [number, number, number];
  toLook: [number, number, number];
  fovStart?: number;
  fovEnd?: number;
  rollDeg?: number;           // 4–5 deg max for tension
  punchFrames?: number[];     // frames triggering 0.6%/f push
  impactFrames?: number[];    // frames triggering 7-frame decaying shake
  dofFocusDist: number;
  dofAperture: number;
}

export function smootherstep(t: number): number {
  const x = Math.max(0, Math.min(1, t));
  return x * x * x * (x * (x * 6 - 15) + 10);
}

export function applyImpactShake(frame: number, impactFrames: number[] = []): THREE.Vector3 {
  const offset = new THREE.Vector3();
  for (const imp of impactFrames) {
    const dt = frame - imp;
    if (dt >= 0 && dt < 7) {
      const sign = dt % 2 === 0 ? 1 : -1;
      const decay = Math.pow(0.55, dt); // decays cleanly over 7 frames
      offset.x += sign * 0.14 * decay;
      offset.y += -sign * 0.09 * decay;
    }
  }
  return offset;
}

export function updateCameraForFrame(
  camera: THREE.PerspectiveCamera,
  shot: ShotSpec,
  frame: number,
  sceneOccluders: THREE.Object3D[],
  heroHeadPos: THREE.Vector3
) {
  const dur = Math.max(1, shot.endFrame - shot.startFrame);
  const rawT = (frame - shot.startFrame) / dur;
  const easedT = shot.move === 'BULLET_TRACK' ? rawT : smootherstep(rawT);

  const pos = new THREE.Vector3(...shot.fromPos).lerp(new THREE.Vector3(...shot.toPos), easedT);
  const look = new THREE.Vector3(...shot.fromLook).lerp(new THREE.Vector3(...shot.toLook), easedT);

  // Continuous push-in on HOLD_PUSH (0.25%/f standard, 0.6%/f on punch words)
  if (shot.move === 'HOLD_PUSH') {
    const isPunch = shot.punchFrames?.some((pf) => Math.abs(frame - pf) <= 2);
    const rate = isPunch ? 0.006 : 0.0025;
    const dir = look.clone().sub(pos).normalize();
    pos.addScaledVector(dir, (frame - shot.startFrame) * rate * pos.distanceTo(look));
  }

  // Impact shake
  pos.add(applyImpactShake(frame, shot.impactFrames));
  camera.position.copy(pos);
  camera.lookAt(look);

  // FOV interpolation & Dutch roll (4-5 deg)
  camera.fov = THREE.MathUtils.lerp(shot.fovStart ?? 38, shot.fovEnd ?? 38, easedT);
  if (shot.rollDeg) camera.rotateZ(THREE.MathUtils.degToRad(shot.rollDeg * easedT));
  camera.updateProjectionMatrix();

  // Sight-Line Raycast Culler: hide blocking geometry between camera and hero
  const rayDir = heroHeadPos.clone().sub(camera.position).normalize();
  const distToHero = camera.position.distanceTo(heroHeadPos);
  const raycaster = new THREE.Raycaster(camera.position, rayDir, 0.05, distToHero - 0.35);
  sceneOccluders.forEach((obj) => (obj.visible = true));
  const hits = raycaster.intersectObjects(sceneOccluders, true);
  for (const h of hits) {
    if (h.object.userData?.cullable !== false) h.object.visible = false;
  }
}
```

---

## 5. سلسلة المعالجة السينمائية المرتّبة (`engine/post_pipeline.ts`)

تضمن هذه السلسلة الحصول على **نفس مظهر Ricks Clips بالضبط** (تباين دافئ/بارد + حواف حبر لا تُمحى بالضبابية + عمق ميدان ناعم + حدة 2K):

```typescript
// engine/post_pipeline.ts — Ordered Post-Processing Chain (Ink BEFORE DOF!)
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, DepthOfFieldEffect, BloomEffect, ToneMappingEffect, ToneMappingMode, SMAAEffect } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { WorldInkPass } from './shaders/world_ink_pass';

export function buildPostPipeline(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
  camera: THREE.PerspectiveCamera,
  width: number,
  height: number
) {
  const resScale = width / 1080; // 1.3333 at 2K (1440x2560), 0.6667 at 720p preview
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType });

  // 1. Base Scene Render
  composer.addPass(new RenderPass(scene, camera));

  // 2. N8AO Ambient Occlusion (gives realistic 3D environments cinematic contact shadows)
  const aoPass = new N8AOPostPass(scene, camera, width, height);
  aoPass.configuration.aoRadius = 1.15;
  aoPass.configuration.intensity = 1.8;
  aoPass.configuration.distanceFalloff = 1.0;
  composer.addPass(aoPass);

  // 3. World Ink Pass (MUST run BEFORE DOF so outlines are never overwritten by blur)
  const inkPass = new WorldInkPass(scene, camera, {
    thicknessPx: 3.0 * resScale,
    color: new THREE.Color('#0B0A0C'),
    depthThreshold: 0.015,
    normalThreshold: 0.35,
    excludeLayer: 2 // Characters sit on Layer 2 with their own plum #201628 ink
  });
  composer.addPass(inkPass);

  // 4. Shallow Depth of Field + Selective Bloom + ACES + SMAA
  const dof = new DepthOfFieldEffect(camera, {
    focusDistance: 0.02,
    focalLength: 0.035,
    bokehScale: 3.2 * resScale
  });
  const bloom = new BloomEffect({
    luminanceThreshold: 0.88,
    intensity: 0.42,
    mipmapBlur: true
  });
  const toneMap = new ToneMappingEffect({ mode: ToneMappingMode.ACES_FILMIC });
  const smaa = new SMAAEffect();

  composer.addPass(new EffectPass(camera, dof, bloom, toneMap, smaa));
  return { composer, dof, inkPass };
}
```

---

## 6. محرك الكابشن العربي الاحترافي RTL (`captions/arabic_caption_engine.py`)

لضمان كابشن عربي بمستوى استوديوهات عالمية **دون تقطّع الحروف أو انقلاب الترتيب (BiDi Bug)**، نستخدم **محرك `libass` مع `HarfBuzz` عبر FFmpeg** بدلاً من `drawtext` البدائي، مع تصدير مسارين إلزاميين لكل حلقة:
1. `master_2k_clean.mp4`: فيديو 2K نظيف تماماً بدون كابشن محروق (للمونتاج أو إعادة الاستخدام بلغات أخرى).
2. `captions_2k_green.mp4` + `captions.ass` + `captions.srt`: مسار كابشن عربي مستقل على خلفية خضراء `#00FF00` بدقة 2K (مع خيار حرقه مباشرة في نسخة النشر `final_2k_ar.mp4`).

**قواعد الكابشن العربي المقفلة:**
- **الخط:** `Cairo Black` (وزن 900) أو `Tajawal ExtraBold` (وزن 800) بحجم `96px` على ارتفاع `2560px`.
- **الموقع الآمن (Safe Zone):** منتصف العرض (`X = 720`)، والارتفاع `Y = 1894px` (`MarginV = 666px` من الأسفل)، بعيداً تماماً عن واجهة YouTube Shorts السفلية وأزرار الإعجاب الجانبية.
- **التقسيم:** `1 إلى 3 كلمات` عربية كحد أقصى في السطر الواحد (بحد أقصى 18 حرفاً)، مع انبثاق حركي ناعم (`\t(0,90,\fscx108\fscy108)\t(90,160,\fscx100\fscy100)`) عند لحظة نطق أول كلمة في المجموعة.
- **الألوان:** أبيض ناصع `#FFFFFF`، حافة سوداء سميكة `Outline=11` بلون `#0B0A0C`، ظل ناعم `Shadow=4` بشفافية 65%، وبدون صناديق خلفية ملوّنة.

```python
# captions/arabic_caption_engine.py — Professional 2K RTL Arabic Caption Generator (HarfBuzz/libass)
import json
import subprocess
from pathlib import Path

ASS_HEADER = """[Script Info]
ScriptType: v4.00+
PlayResX: 1440
PlayResY: 2560
ScaledBorderAndShadow: yes
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: RicksAr,Cairo Black,98,&H00FFFFFF,&H00FFFFFF,&H000C0A0B,&H96000000,-1,0,0,0,100,100,0,0,1,11,4,2,110,110,666,178

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""

def fmt_ass_time(sec: float) -> str:
    cs = int(round(sec * 100))
    h, rem = divmod(cs, 360000)
    m, rem = divmod(rem, 6000)
    s, c = divmod(rem, 100)
    return f"{h}:{m:02d}:{s:02d}.{c:02d}"

def group_arabic_words(words: list[dict], max_words: int = 3, max_chars: int = 18) -> list[dict]:
    chunks, buf = [], []
    for w in words:
        text = w["word"].strip()
        if not text:
            continue
        candidate = " ".join([x["word"].strip() for x in buf] + [text])
        if buf and (len(buf) >= max_words or len(candidate) > max_chars or (w["start"] - buf[-1]["end"]) > 0.35):
            chunks.append({"text": " ".join(x["word"].strip() for x in buf), "start": buf[0]["start"], "end": buf[-1]["end"]})
            buf = [w]
        else:
            buf.append(w)
    if buf:
        chunks.append({"text": " ".join(x["word"].strip() for x in buf), "start": buf[0]["start"], "end": buf[-1]["end"]})
    return chunks

def build_ass_and_render(words_json: Path, out_dir: Path, fonts_dir: Path, duration_sec: float):
    words = json.loads(words_json.read_text(encoding="utf-8"))
    chunks = group_arabic_words(words)
    lines = [ASS_HEADER]
    for ch in chunks:
        # Subtle 3-frame elastic pop-in + RLE/PDF bidi isolation for clean Arabic shaping
        pop = r"{\fscx92\fscy92\t(0,90,\fscx107\fscy107)\t(90,150,\fscx100\fscy100)}"
        rtl_text = f"\u202B{ch['text']}\u202C"
        lines.append(f"Dialogue: 0,{fmt_ass_time(ch['start'])},{fmt_ass_time(ch['end'])},RicksAr,,0,0,0,,{pop}{rtl_text}")

    ass_path = out_dir / "captions.ass"
    ass_path.write_text("\n".join(lines), encoding="utf-8")

    # Render standalone 2K Green-Screen captions clip (30 fps)
    green_mp4 = out_dir / "captions_2k_green.mp4"
    vf = f"ass={ass_path}:fontsdir={fonts_dir}:shaping=complex"
    subprocess.run([
        "ffmpeg", "-y",
        "-f", "lavfi", "-i", f"color=c=0x00FF00:s=1440x2560:r=30:d={duration_sec:.2f}",
        "-vf", vf,
        "-c:v", "libx264", "-crf", "16", "-pix_fmt", "yuv420p",
        str(green_mp4)
    ], check=True)
    return ass_path, green_mp4
```

---

## 7. مصنع الـ 33 حلقة ونظام التشغيل الموزّع (33-Episode Batch Schema & Linux Fleet)

لإنتاج **33 فيديو متكامل** بنفس الجودة والثبات دون اختناق أو امتلاء القرص الصلب، يُدار الإنتاج عبر ملف `config/batch_33_manifest.json` الموصول بأسطول Linux/GitHub:

```json
{
  "factory_version": "2.0-ricksclips-ar",
  "resolution": [1440, 2560],
  "fps": 30,
  "target_duration_range_sec": [56, 67],
  "episodes": [
    {
      "id": "ep01",
      "slug": "ancient_earthquake_jar",
      "arabic_title": "الجرّة التي أنذرت إمبراطورية كاملة قبل الزلزال",
      "environment_biome": "imperial_throne_hall_and_hillside",
      "hero_glb_assets": ["bronze_dragon_jar.glb", "pendulum_cutaway.glb", "imperial_throne.glb"],
      "lighting_preset": "warm_torch_vs_cool_moonlight",
      "signature_moves": ["CRANE_REVEAL", "CUTAWAY_ORBIT"],
      "special_shaders": ["world_ink_pass", "volumetric_shaft"],
      "status": "queued"
    }
  ]
}
```

### قواعد التشغيل الإلزامية على Linux / GitHub Fleet (تجنّب أخطاء السوق المعروفة)
1. **إدارة القرص المؤقت (Anti-ENOSPC Rule):** محرك Remotion/Chromium ينسخ مجلد الأصول مع كل رندر إلى المجلد المؤقت؛ لذا يجب دائماً ضبط `export TEMP="/mnt/fast-nvme/render-tmp" TMP="/mnt/fast-nvme/render-tmp"` ومسح مجلدات `remotion-webpack-bundle-*` فور نجاح فحص الحلقة ([mromidev Gotchas](https://www.typingmind.com/skills/mromidev-cartoon-3d-short)).
2. **دمج الصوت الصحيح:** عند الرندر بـ Remotion/Chromium، يُدمج الصوت النهائي صراحةً عبر `-map 0:v:0 -map 1:a:0` لضمان عدم خروج مسار صامت.
3. **قانون التحقق الصارم قبل الاعتماد (Mandatory QA Gates):**
   - **بوابة الصوت (`audio_gate`):** مستوى صوت المعلّق `-14 LUFS`، لا توجد فجوة صمت تتجاوز `0.45s`، وتنتهي آخر كلمة قبل نهاية الفيديو بـ `≤ 0.15s` لضمان اللوب الفوري.
   - **بوابة الإطارات (`frame_gate`):** لا يوجد إطار مجمد (Freeze Frame) في أي جزء وخاصة الإطارات الأخيرة؛ جميع العناصر والكابشن داخل المنطقة الآمنة على شاشة موبايل `360px`.
   - **بوابة الناقد الأعمى (`blind_critic`):** خلط **12 لقطة من الحلقة الجديدة + 11 لقطة من المرجع (23 لقطة PNG موحّدة)**؛ لا تُعتمد الحلقة للرفع إلا بحكم `SHIP` وتقييم `≥ 8.5/10`.

---

## 8. بروتوكول تنفيذ الحلقة الواحدة (End-to-End 6-Step Agent Runbook)

عند إعطاء وكيل البرمجة أمر: `Build ep01 from batch_33_manifest.json using RICKSCLIPS_ARABIC_3D_MASTER_SPEC.md`، ينفّذ الوكيل الخطوات الست الآتية بالترتيب دون تخطّي:
1. **السكربت العربي وفق معادلة الـ 6 نبضات:** 195–225 كلمة عربية فصحى/بيضاء سريعة (خطاف مفارقة 0–4s ← إعداد 4–17s ← سخرية 17–31s ← كارثة 31–45s ← آلية علمية + قياس عصري 45–56s ← قطع لوب فوري 56–60s)، مع إخفاء الاسم الموسوعي عمداً لتعزيز التعليقات.
2. **التعليق الصوتي والمزامنة:** توليد الصوت العربي + استخراج `words.json` بتوقيت كل كلمة بدقة المللي ثانية.
3. **بناء البيئة الواقعية والمجسّمات:** تشغيل `blender/build_worlds.py` لإنتاج `world.glb` وخامات Painterly PBR + نصوص Diegetic عالية الدقة.
4. **إخراج الكاميرات والمشاهد:** كتابة `story.ts` (22–32 لقطة متتابعة مربوطة بـ `words.json` مع استباق `150ms`) ورندر 12 لقطة اختبارية (`--scale 0.5`) للناقد الأعمى قبل الرندر الكامل.
5. **الرندر النهائي المزدوج:** إخراج `master_2k_clean.mp4` (نظيف 2K) + تشغيل `arabic_caption_engine.py` لإخراج `captions_2k_green.mp4` و`captions.ass` و`final_2k_ar.mp4`.
6. **بوابات QA والرفع:** تشغيل `qa/short_qa.py` و`qa/blind_critic_sheet.py`؛ في حال نجاح كافة البوابات وتقييم `≥ 8.5/10`، تُحدّث حالة الحلقة في `batch_33_manifest.json` إلى `shipped` وتنتقل الماكينة تلقائياً للحلقة التالية حتى اكتمال الـ 33 حلقة.
