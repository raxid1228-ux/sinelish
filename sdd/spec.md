# Technical Specification — ProScreen Studio Pro

**تەۋەلىكى:** زېرەك يۇمشاق دېتال گۇرۇپپىسى (UyghurAI)  
**نەشرى:** `v1.1.0`

---

## 1. سىستېما قۇرۇلمىسى (System Architecture)

ProScreen Studio Pro بولسا پۈتۈنلەي خېرىدار تەرەپتە (100% Client-Side SPA + Optional Offline Electron Shell) ئىجرا بولىدىغان React + TypeScript + HTML5 Canvas + Web Audio API قوللىنىشچان پروگراممىسىدۇر.

```
[Capture Source Selection (Clean Launchpad — No Demo Screen)]
  ├─ Browser: navigator.mediaDevices.getDisplayMedia()
  ├─ Desktop (Electron): desktopCapturer IPC Source Picker Modal
  └─ Webcam-Only: navigator.mediaDevices.getUserMedia({ video: deviceId })
           │
           ▼
[Optional Interactive Region Crop Selector (x, y, w, h in normalized 0..1)]
           │
           ▼
[Canvas 2D Compositor (16:9 / 9:16 / 1:1 / 4:3, 30/60fps)]
  ├─ Studio Frame (Gradients / Custom Image / Padding / Radius)
  ├─ Cropped Screen or Full Webcam + Smooth Zoom & Pan
  ├─ Live Annotations + Laser Pointer + Click Ripples + Spotlight
  ├─ Keystroke HUD Overlay (fades out over 1.6s)
  ├─ Webcam PiP + Custom Watermark + Animated Lower-Third
           │
           ▼
[canvas.captureStream(fps) + Web Audio API Mixer] ─► [MediaRecorder API]
                                                          │
                                          ┌───────────────┴───────────────┐
                                          ▼                               ▼
                                [Auto-Stop Timer]               [Chapter Markers (Alt+K)]
                                          └───────────────┬───────────────┘
                                                          ▼
                                            [Session Library & Quick Trimmer]
```

---

## 2. `v1.1.0` يېڭى مودۇل ۋە تېخنىكىلىق لايىھىلەر (New Technical Designs)

### 2.1 سىناق ئېكرانىنى چىقىرىۋېتىش ۋە پاكىز باشلىنىش تاختىسى
- `canvasRenderer.ts` دىن تەقلىدىي IDE/سىناق ئېكرانى (`drawStudioDemoScene`) پۈتۈنلەي ئۆچۈرۈلدى.
- ھېچقانداق سىن مەنبەسى ئۇلانمىغان ھالەتتە (`!hasLiveScreen && !isWebcamOnlyActive`), `StudioCanvas` ئۈستىدە پاكىز مەنبە تاللاش تاختىسى كۆرۈنىدۇ:
  1. **ئېكران / كۆزنەك / بەتكۈچ تاللاش** (توركۆرگۈچتە `getDisplayMedia`، Electron دا يەرلىك `SourcePickerModal`).
  2. **دائىرە تاللاپ سىنغا ئېلىش** (ئېكران ئۇلانغاندىن كېيىن بىۋاسىتە دائىرە تاللاش ھالىتىنى ئاچىدۇ).
  3. **پەقەت كامېرا سىنغا ئېلىش** (`captureMode = 'webcam-only'`، `getUserMedia` ئېقىمىنى ئاساسىي Canvas قا چىقىرىدۇ).

### 2.2 دائىرە تاللاپ سىنغا ئېلىش ماتورى (Region / Area Capture Pipeline)
- **سانلىق مەلۇمات قۇرۇلمىسى:** `CaptureRegion { enabled: boolean; x: number; y: number; width: number; height: number }` (0..1 نورماللاشتۇرۇلغان كوئوردىنات).
- **تەھرىرلەش ھالىتى (`isSelectingRegion`):**
  - مەنبە ئېكراننى تولۇق كۆرسىتىپ، سىرتىنى يېرىم سۈزۈك قاراڭغۇ پەردە بىلەن يېپىپ، تاللانغان رايوننى يورۇق كۆك رامكا ۋە 4 بۇلۇڭ تۇتقۇچى بىلەن كۆرسىتىدۇ.
  - نىسبەت تېز تاللاش (`Free`, `16:9`, `9:16`, `4:3`, `1:1`) ۋە جانلىق پىكسېل چوڭلۇقى (`W × H`) كۆرسىتىلىدۇ.
  - «جەزملەش» نى باسقاندا `canvasRenderer.ts` سىن مەنبەسىنى `computeRegionCropRect()` ئارقىلىق پەقەت شۇ `(sx, sy, sw, sh)` دائىرىسىدىن كېسىپ سىزىدۇ؛ نەتىجىدە چىقىرىلغان سىندا پەقەت تاللانغان رايونلا كۆرۈنىدۇ.

### 2.3 چىقىرىش نىسبىتى (Aspect Ratio Presets)
- `resolveCanvasDimensions(preset, aspectRatio, nativeW, nativeH)`:
  - `16:9` (1920×1080 / 1280×720)
  - `9:16` (1080×1920 / 720×1280 — قىسقا سىن/Reels/Shorts)
  - `1:1` (1080×1080 / 720×720 — چاسا)
  - `4:3` (1440×1080 / 960×720)

### 2.4 ئۈسكۈنە تاللاش (Media Device Selection)
- `navigator.mediaDevices.enumerateDevices()` ئارقىلىق `audioinput` ۋە `videoinput` تىزىملىكىنى ئوقۇپ، تاللانغان `deviceId` نى `getUserMedia({ audio: { deviceId: { exact } } })` ۋە `video: { deviceId: { exact } }` قا بېرىدۇ؛ `devicechange` ھادىسىسىدە ئاپتوماتىك يېڭىلىنىدۇ.

### 2.5 كۇنۇپكا كۆرسەتكۈچى (Keystroke HUD)
- `window` `keydown` تىڭشىغۇچى ئارقىلىق ئىشلەتكۈچى باسقان كۇنۇپكا بىرىكمىلىرىنى (`formatKeystrokeEvent`) قېلىپلاشتۇرۇپ، پارول/كىرگۈزۈش رامكىسى (`INPUT`/`TEXTAREA`) ئىچىدە مەخپىيەتلىك ئۈچۈن ئاپتوماتىك توختىتىدۇ، ھەمدە Canvas نىڭ تۆۋەنكى ئوتتۇرىسىدا 1.6 سېكۇنت كۆرسىتىپ سىلىق غايىب قىلىدۇ.

### 2.6 ۋاقىتلىق ئاپتوماتىك توختىتىش ۋە سىن بۆلەك بەلگىسى (Auto-Stop & Chapter Markers)
- **Auto-Stop:** `autoStopMinutes` (`0 | 1 | 5 | 15 | 30`). سىنغا ئېلىش ۋاقتى تەڭشەلگەن چەككە يەتكەندە `stopRecording()` ئاپتوماتىك چاقىرىلىپ سىن بىخەتەر ساقلىنىدۇ.
- **Chapter Markers (`Alt + K`):** ھەر بىر `RecordedClip` تەركىبىدە `markers: ClipMarker[]` (`{ id, timeSec, label }`) ساقلىنىدۇ؛ `TrimmerModal` دا بۆلەك بەلگىلىرىنى چېكىپ بىۋاسىتە شۇ ۋاقىتقا سەكرىگىلى ياكى Trim Start/End قىلىپ بېكىتكىلى بولىدۇ.

### 2.7 Electron ئۈستەل يۈزى ئېكران/كۆزنەك تاللىغۇچى (Desktop Source Picker IPC)
- `electron/main.cjs` ئىچىدە `ipcMain.handle('proscreen:get-sources')` ۋە `ipcMain.handle('proscreen:select-source')` قوشۇلۇپ، `electron/preload.cjs` ئارقىلىق `window.proScreenDesktop` غا بىخەتەر (`contextIsolation: true`) ئۇلىنىدۇ. ئىشلەتكۈچى كۆپ ئېكران ياكى پروگرامما كۆزنىكىنى كىچىك رەسىم بىلەن تاللىيالايدۇ.

---

## 3. بىخەتەرلىك مودېلى (Security & Privacy Model)

- كۇنۇپكا كۆرسەتكۈچى (Keystroke HUD) `INPUT` / `TEXTAREA` / `contentEditable` ئىچىدە ئاپتوماتىك ئېتىلىپ، شەخسىي تېكىست ياكى پاروللارنىڭ سىنغا چۈشۈپ قېلىشىنىڭ ئالدىنى ئالىدۇ.
- Electron `desktopCapturer` پەقەت ئىشلەتكۈچىنىڭ بىۋاسىتە بۇيرۇقى بىلەن ئىشلەيدۇ، بارلىق سىرتقى URL ۋە يېڭى كۆزنەكلەر چەكلەنگەن.
- %100 تورسىز، نۆل سىرتقا ئۇلىنىش، خىتاي API/CDN/AI مودېللىرى نۆل.
