# Technical Specification — ProScreen Studio Pro

**تەۋەلىكى:** زېرەك يۇمشاق دېتال گۇرۇپپىسى (UyghurAI)  
**نەشرى:** `v1.0.0`

---

## 1. سىستېما قۇرۇلمىسى (System Architecture)

ProScreen Studio Pro بولسا پۈتۈنلەي خېرىدار تەرەپتە (100% Client-Side SPA) ئىجرا بولىدىغان React + TypeScript + HTML5 Canvas + Web Audio API قوللىنىشچان پروگراممىسىدۇر.

```
[getDisplayMedia (Screen + Sys Audio)] ─┐
[getUserMedia (Webcam + Microphone)]   ─┼─► [Canvas 2D Compositor (30/60fps)]
[Studio Effects / Annotations / UI]    ─┘         │
                                                  ▼
                                    canvas.captureStream(fps)
                                                  │
[Web Audio API AudioContext]                      ▼
  ├─ System Gain (0-150%) ──┐         [Combined MediaStream]
  ├─ Mic Gain (0-150%)    ──┼─► MediaStreamAudioDestinationNode
  └─ AnalyserNode (VU)    ──┘                     │
                                                  ▼
                                        [MediaRecorder API]
                                   (MP4 preferred / WebM VP9)
                                                  │
                                                  ▼
                                   [In-Memory Blob + Thumbnail]
                                     ├─ Session Library Sidebar
                                     ├─ Instant Preview & Quick Trimmer
                                     └─ Direct Local Download
```

---

## 2. تېخنىكا تاللاش (Technology Stack)

- **UI Framework:** React 19 + TypeScript (Strict static typing, zero `any` leaks).
- **Styling:** Tailwind CSS v4 (`@import "tailwindcss";` + `@custom-variant dark`), zero external CDN stylesheets or webfont network calls.
- **Icons:** `lucide-react` (bundled locally into the JS chunk — works 100% offline).
- **Media Pipelines:** Native Browser Web APIs only (`MediaDevices`, `CanvasRenderingContext2D`, `Web Audio API`, `FontFace API`, `MediaRecorder`).
- **Build & Test:** Vite 8 + TypeScript + Node built-in `node:test` runner via `tsx`.

---

## 3. ھۆججەت قۇرۇلمىسى (Directory Structure)

```
/
├── README.md
├── CHANGELOG.md
├── sdd/
│   ├── prd.md
│   ├── spec.md
│   └── adr.md
├── src/
│   ├── types/studio.ts           # Domain types & defaults
│   ├── i18n/translations.ts      # Uyghur (RTL) & English (LTR) dictionaries
│   ├── utils/
│   │   ├── studioMath.ts         # Pure math, codec picker, formatters, JSON validation
│   │   ├── localLogger.ts        # Zero-PII local structured diagnostic logger
│   │   └── canvasRenderer.ts     # Stateless 2D canvas compositing pipeline
│   ├── hooks/
│   │   ├── useAudioMixer.ts      # Web Audio API mixer + VU meter
│   │   └── useRecorderEngine.ts  # Capture, MediaRecorder, Snapshot, Trimmer export
│   ├── components/
│   │   ├── ErrorBoundary.tsx     # Zero-crash Uyghur/English fallback UI
│   │   ├── TopBar.tsx            # Brand, live REC status, Language/Theme/About
│   │   ├── StudioCanvas.tsx      # Interactive canvas preview + workflow bar
│   │   ├── AnnotationToolbar.tsx # Pen, Arrow, Rect, Laser, Zoom, Lower-Third, Colors
│   │   ├── InspectorPanel.tsx    # Tabbed settings (Audio, Frame/PiP/Effects, Brand/Font)
│   │   ├── SessionLibrary.tsx    # Recorded clips sidebar with rename/play/download/delete
│   │   ├── TrimmerModal.tsx      # Video preview, speed, Start/End trim & export
│   │   ├── AboutModal.tsx        # UyghurAI info, shortcuts, JSON backup/restore, logs
│   │   └── ToastContainer.tsx    # Accessible alert toasts
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
└── tests/
    ├── test-plan.md
    ├── test-cases.md
    ├── test-report.md
    ├── unit/studio-engine.test.ts
    ├── integration/i18n-and-state.test.ts
    └── security/static-audit.test.ts
```

---

## 4. سانلىق مەلۇمات ئېقىمى ۋە يەرلىك ساقلاش (Data Flow & Local Storage)

1. **تەڭشەكلەر (`localStorage` key: `uyghurai_proscreen_settings_v1`):**
   - تىل (`ug`/`en`)، كۆرۈنۈش (`dark`/`light`)، ئېنىقلىق، FPS، بىت سۈرئىتى، تەتۈر ساناش، رامكا رەڭگى، PiP تەڭشىكى، ماركا تېكىستى، تۆۋەنكى لېنتا تېكىستى، ئاۋاز كۈچەيتىش.
   - JSON چىقىرىش/كىرگۈزۈش قاتتىق سىخېما تەكشۈرۈشى (`validateImportedSettings`) ئارقىلىق ئېلىپ بېرىلىدۇ.
2. **سىن ھۆججەتلىرى (Session Memory):**
   - `Blob` ۋە `URL.createObjectURL` ئارقىلىق توركۆرگۈچنىڭ يەرلىك ئىچكى ساقلىغۇچىدا تۇرىدۇ؛ ئۆچۈرۈلگەندە ياكى بەت يېپىلغاندا دەرھال `URL.revokeObjectURL` قىلىنىدۇ.
3. **يەرلىك خاتىرىلەش (`localStorage` key: `uyghurai_proscreen_logs_v1`):**
   - ئەڭ كۆپ بولغاندا 100 قۇر قۇرۇلمىلىق خاتىرە ساقلايدۇ، بارلىق يول/توكېن/شەخسىي ئۇچۇر ئېھتىماللىقلىرىنى سۈزۈۋېتىدۇ، سىرتقا ھەرگىز يوللىمايدۇ.

---

## 5. بىخەتەرلىك مودېلى (Threat Model & Hardening)

| تەھدىت (Threat) | مۇداپىئە تەدبىرى (Mitigation) |
|---|---|
| سىرتقا ئۇچۇر ئېقىپ كېتىش (Data Exfiltration) | كودتا ھېچقانداق `fetch`، `XMLHttpRequest`، `WebSocket` ياكى سىرتقى URL يوق؛ ستاتىك تېست ئارقىلىق دەلىللىنىدۇ. |
| خىتاي API / CDN باغلىنىشى | بارلىق كۇتۇپخانا ۋە ئىكونكىلار يەرلىك بوغچىلانغان؛ تاشقى فونت CDN ئىشلىتىلمەيدۇ. |
| XSS / كود سىڭدۈرۈش | `dangerouslySetInnerHTML`، `eval`، `new Function` قەتئىي چەكلەنگەن؛ بارلىق تېكىستلەر React ياكى Canvas `fillText` ئارقىلىق بىخەتەر سىزىلىدۇ. |
| بۇزۇلغان JSON تەڭشەك ھۆججىتى | كىرگۈزۈلگەن JSON قاتتىق تىپ، چەك (range clamp) ۋە ئاق تىزىملىك (allowlist) بىلەن سۈزۈلىدۇ. |
| ئىچكى ساقلىغۇچ ئېقىپ كېتىش (Memory Leak) | `useEffect` تازىلاش فۇنكسىيەسىدە `cancelAnimationFrame`، `track.stop()`، `audioCtx.close()` ۋە `URL.revokeObjectURL()` قاتتىق ئىجرا قىلىنىدۇ. |
| توركۆرگۈچ «ھەمبەھىرلەشنى توختىتىش» كۇنۇپكىسى | `videoTrack.onended` تىڭشىغۇچى سىنغا ئېلىشنى بىخەتەر ئاخىرلاشتۇرۇپ ساقلايدۇ. |
