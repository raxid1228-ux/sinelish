import { Language } from '../types/studio';

export interface TranslationDictionary {
  appName: string;
  orgName: string;
  tagline: string;
  // Top Bar & Status
  recLive: string;
  recPaused: string;
  readyStatus: string;
  countdownStatus: string;
  langSwitch: string;
  themeDark: string;
  themeLight: string;
  aboutBtn: string;
  // Compact Mini Tool Mode & Countdown HUD
  compactModeBtn: string;
  expandStudioBtn: string;
  compactTitle: string;
  compactSubtitle: string;
  compactHintF10: string;
  countdownHintF10: string;
  hideToTrayBtn: string;
  savedClipsQuick: string;
  shortcutStopF10: string;
  // Clean Capture Launchpad (No Demo Screen)
  launchpadTitle: string;
  launchpadSubtitle: string;
  captureFullScreenTitle: string;
  captureFullScreenDesc: string;
  captureRegionTitle: string;
  captureRegionDesc: string;
  captureWebcamOnlyTitle: string;
  captureWebcamOnlyDesc: string;
  // Region Selection Overlay
  regionEditBtn: string;
  regionApplyBtn: string;
  regionResetBtn: string;
  regionActiveLabel: string;
  regionGuideHint: string;
  regionPresetFree: string;
  // Desktop Source Picker Modal (Electron)
  sourcePickerTitle: string;
  sourcePickerScreens: string;
  sourcePickerWindows: string;
  sourcePickerEmpty: string;
  sourcePickerRefresh: string;
  // Capture & Controls
  selectScreen: string;
  changeSource: string;
  stopScreen: string;
  screenActive: string;
  webcamOnlyActive: string;
  startRecording: string;
  stopRecording: string;
  pauseRecording: string;
  resumeRecording: string;
  discardRecording: string;
  snapshotBtn: string;
  addMarkerBtn: string;
  countdownLabel: string;
  countdownOff: string;
  autoStopLabel: string;
  autoStopOff: string;
  autoStopRemaining: string;
  // Annotation Toolbar
  toolPointer: string;
  toolPen: string;
  toolArrow: string;
  toolRect: string;
  toolLaser: string;
  undoBtn: string;
  clearAnnotationsBtn: string;
  strokeThin: string;
  strokeMedium: string;
  strokeThick: string;
  zoomToggle: string;
  zoomReset: string;
  lowerThirdToggle: string;
  // Inspector Tabs
  tabCaptureAudio: string;
  tabEffectsFrame: string;
  tabBrandFont: string;
  // Video Quality & Aspect Ratio
  videoSettingsTitle: string;
  resolutionLabel: string;
  aspectRatioLabel: string;
  resNative: string;
  fpsLabel: string;
  bitrateLabel: string;
  codecLabel: string;
  // Device Selection & Audio Mixer
  devicesTitle: string;
  micDeviceLabel: string;
  camDeviceLabel: string;
  defaultDevice: string;
  refreshDevicesBtn: string;
  audioMixerTitle: string;
  micLabel: string;
  enableMic: string;
  disableMic: string;
  systemAudioLabel: string;
  systemAudioHint: string;
  muteBtn: string;
  unmuteBtn: string;
  liveMeterLabel: string;
  // Webcam PiP
  webcamPipTitle: string;
  enableWebcam: string;
  disableWebcam: string;
  pipShapeLabel: string;
  pipCircle: string;
  pipRounded: string;
  pipPositionLabel: string;
  pipSizeLabel: string;
  pipMirrorLabel: string;
  pipGlowLabel: string;
  // Studio Frame
  studioFrameTitle: string;
  enableFrame: string;
  paddingLabel: string;
  cornerRadiusLabel: string;
  backgroundGradientLabel: string;
  uploadBgImage: string;
  clearBgImage: string;
  // Zoom, Cursor & Keystroke HUD
  zoomEffectsTitle: string;
  zoomLevelLabel: string;
  zoomHint: string;
  clickRippleLabel: string;
  cursorSpotlightLabel: string;
  spotlightColorLabel: string;
  keystrokeHudLabel: string;
  // Watermark & Lower Third
  watermarkTitle: string;
  enableWatermark: string;
  watermarkModeText: string;
  watermarkModeLogo: string;
  watermarkTextLabel: string;
  uploadLogoBtn: string;
  positionLabel: string;
  scaleLabel: string;
  opacityLabel: string;
  lowerThirdTitle: string;
  showLowerThird: string;
  mainTitleLabel: string;
  subtitleLabel: string;
  // Custom Font
  customFontTitle: string;
  uploadFontBtn: string;
  activeFontLabel: string;
  defaultFontName: string;
  resetFontBtn: string;
  fontHint: string;
  // Corners
  cornerTopLeft: string;
  cornerTopRight: string;
  cornerBottomLeft: string;
  cornerBottomRight: string;
  // Session Library
  libraryTitle: string;
  libraryEmptyTitle: string;
  libraryEmptyDesc: string;
  qutadghuQuote: string;
  qutadghuSource: string;
  clipPlayTrim: string;
  clipDownload: string;
  clipDelete: string;
  clipRenamePlaceholder: string;
  clipsCount: string;
  // Trimmer Modal
  trimmerTitle: string;
  playbackSpeed: string;
  trimStart: string;
  trimEnd: string;
  trimDuration: string;
  previewTrimBtn: string;
  exportTrimBtn: string;
  exportingTrim: string;
  downloadFullBtn: string;
  closeBtn: string;
  markersTitle: string;
  markerSetStart: string;
  markerSetEnd: string;
  // About & Data Sovereignty Modal
  aboutTitle: string;
  aboutDesc: string;
  offlineBadgeText: string;
  shortcutsTitle: string;
  shortcutStartStop: string;
  shortcutPause: string;
  shortcutMute: string;
  shortcutZoom: string;
  shortcutLowerThird: string;
  shortcutMarker: string;
  dataSovereigntyTitle: string;
  exportSettingsBtn: string;
  importSettingsBtn: string;
  exportLogsBtn: string;
  cleanResetBtn: string;
  versionLabel: string;
  // Footer
  footerCredit: string;
  footerOfflineNote: string;
  // Toasts & Errors
  toastSelectSourceFirst: string;
  toastScreenConnected: string;
  toastScreenDenied: string;
  toastScreenStopped: string;
  toastNoSystemAudio: string;
  toastWebcamConnected: string;
  toastWebcamDenied: string;
  toastMicConnected: string;
  toastMicDenied: string;
  toastRecStarted: string;
  toastRecSaved: string;
  toastRecDiscarded: string;
  toastAutoStopped: string;
  toastMarkerAdded: string;
  toastRegionApplied: string;
  toastRegionCleared: string;
  toastSnapshotSaved: string;
  toastFontLoaded: string;
  toastFontError: string;
  toastSettingsExported: string;
  toastSettingsImported: string;
  toastSettingsInvalid: string;
  toastLogsExported: string;
  toastCleanResetDone: string;
  toastTrimExported: string;
  toastTrimError: string;
  toastRecorderError: string;
  // Error Boundary
  errorBoundaryTitle: string;
  errorBoundaryDesc: string;
  errorBoundaryReload: string;
}

export const TRANSLATIONS: Record<Language, TranslationDictionary> = {
  ug: {
    appName: 'ProScreen Studio Pro',
    orgName: 'زېرەك يۇمشاق دېتال گۇرۇپپىسى (UyghurAI)',
    tagline: 'تورسىز ۋە بىخەتەر كەسپىي ئېكران سىن ستۇدىيىسى',
    recLive: 'سىنغا ئېلىۋاتىدۇ',
    recPaused: 'توختىتىلدى',
    readyStatus: 'تەييار',
    countdownStatus: 'باشلىنىۋاتىدۇ',
    langSwitch: 'English',
    themeDark: 'قاراڭغۇ ھالەت',
    themeLight: 'يورۇق ھالەت',
    aboutBtn: 'قۇرال ھەققىدە',
    compactModeBtn: 'كىچىك ھالەت',
    expandStudioBtn: 'تولۇق كۆزنەك',
    compactTitle: 'كۆزنەك ئىكران سىنغا ئېلىش قۇرالى',
    compactSubtitle: 'تېز سىنغا ئېلىش قۇرالى',
    compactHintF10: 'سىنغا ئېلىشنى توختىتىش ۋە چوڭ كۆزنەككە ئۆتۈش: F10',
    countdownHintF10: 'تەتۈر ساناق ئۆچكەندىن كېيىن ئوڭ ئاستىدىكى كىچىك سىنبەلگە رايونىغا يىغىلىدۇ · توختىتىش: F10',
    hideToTrayBtn: 'ئوڭ ئاستى سىنبەلگىگە يىغىش',
    savedClipsQuick: 'ساقلانغان سىن',
    shortcutStopF10: 'سىنغا ئېلىشنى ئاخىرلاشتۇرۇش (تېز كۇنۇپكا)',
    launchpadTitle: 'سىنغا ئېلىش مەنبەسىنى تاللاڭ',
    launchpadSubtitle: 'پۈتۈن ئېكران، پروگرامما كۆزنىكى، خاس دائىرە ياكى پەقەت كامېرانى تاللاپ سىنغا ئېلىشنى باشلاڭ.',
    captureFullScreenTitle: 'ئېكران / كۆزنەك تاللاش',
    captureFullScreenDesc: 'پۈتۈن ئېكران، پروگرامما كۆزنىكى ياكى توركۆرگۈچ بەتكۈچىنى تۇتۇش',
    captureRegionTitle: 'دائىرە تاللاپ سىنغا ئېلىش',
    captureRegionDesc: 'ئېكراننىڭ پەقەت سىز بەلگىلىگەن مەلۇم رايونىنى كېسىپ سىنغا ئېلىش',
    captureWebcamOnlyTitle: 'پەقەت كامېرا ھالىتى',
    captureWebcamOnlyDesc: 'ئېكران ھەمبەھىرلىمەيلا كامېرا، ئاۋاز ۋە تۆۋەنكى لېنتا بىلەن سىنغا ئېلىش',
    regionEditBtn: 'دائىرە تاللاش',
    regionApplyBtn: 'دائىرىنى جەزملەش',
    regionResetBtn: 'پۈتۈن ئېكرانغا قايتۇرۇش',
    regionActiveLabel: 'كېسىلگەن دائىرە',
    regionGuideHint: 'مائۇس بىلەن سىيرىپ سىنغا ئالىدىغان دائىرىنى بەلگىلەڭ، ئاندىن «دائىرىنى جەزملەش» نى بېسىڭ',
    regionPresetFree: 'ئەركىن',
    sourcePickerTitle: 'ئېكران ياكى پروگرامما كۆزنىكىنى تاللاڭ',
    sourcePickerScreens: 'ئېكرانلار',
    sourcePickerWindows: 'ئوچۇق كۆزنەكلەر',
    sourcePickerEmpty: 'ئېكران ياكى كۆزنەك تېپىلمىدى.',
    sourcePickerRefresh: 'يېڭىلاش',
    selectScreen: 'ئېكران تاللاش',
    changeSource: 'مەنبە ئالماشتۇرۇش',
    stopScreen: 'مەنبەنى ئۈزۈش',
    screenActive: 'ئېكران ئۇلاندى',
    webcamOnlyActive: 'كامېرا ھالىتى',
    startRecording: 'سىنغا ئېلىشنى باشلاش',
    stopRecording: 'تاماملاپ ساقلاش',
    pauseRecording: 'ۋاقىتلىق توختىتىش',
    resumeRecording: 'داۋاملاشتۇرۇش',
    discardRecording: 'بىكار قىلىش',
    snapshotBtn: 'رەسىم تۇتۇش',
    addMarkerBtn: 'بەلگە قوشۇش',
    countdownLabel: 'تەتۈر ساناش',
    countdownOff: 'تاقاق',
    autoStopLabel: 'ئاپتوماتىك توختىتىش',
    autoStopOff: 'چەكسىز',
    autoStopRemaining: 'قالغان ۋاقىت',
    toolPointer: 'مائۇس',
    toolPen: 'قەلەم',
    toolArrow: 'ئوقيا',
    toolRect: 'رامكا',
    toolLaser: 'لازېر',
    undoBtn: 'قايتۇرۇش',
    clearAnnotationsBtn: 'پاكىزلاش',
    strokeThin: 'ئىنچىكە',
    strokeMedium: 'ئوتتۇرا',
    strokeThick: 'قېلىن',
    zoomToggle: 'چوڭايتىش',
    zoomReset: 'ئەسلىگە قايتۇرۇش',
    lowerThirdToggle: 'لېنتا',
    tabCaptureAudio: 'مەنبە',
    tabEffectsFrame: 'ئۈنۈم',
    tabBrandFont: 'تامغا',
    videoSettingsTitle: 'سىن سۈپىتى ۋە نىسبىتى',
    resolutionLabel: 'ئېنىقلىق دەرىجىسى',
    aspectRatioLabel: 'كۆرۈنۈش نىسبىتى',
    resNative: 'ئەسلى',
    fpsLabel: 'كادىر سۈرئىتى',
    bitrateLabel: 'بىت سۈرئىتى',
    codecLabel: 'كودېك',
    devicesTitle: 'ئۈسكۈنە تاللاش',
    micDeviceLabel: 'مىكروفون ئۈسكۈنىسى',
    camDeviceLabel: 'كامېرا ئۈسكۈنىسى',
    defaultDevice: 'سىستېما سۈكۈتى',
    refreshDevicesBtn: 'ئۈسكۈنىلەرنى يېڭىلاش',
    audioMixerTitle: 'ئاۋاز ئارىلاشتۇرغۇچ',
    micLabel: 'مىكروفون',
    enableMic: 'مىكروفوننى ئېچىش',
    disableMic: 'مىكروفوننى تاقاش',
    systemAudioLabel: 'سىستېما ئاۋازى',
    systemAudioHint: 'ئېكران تاللىغاندا «ئاۋازنى ھەمبەھىرلەش» نى تاللاڭ',
    muteBtn: 'ئۈنسىز قىلىش',
    unmuteBtn: 'ئاۋازنى ئېچىش',
    liveMeterLabel: 'جانلىق ئاۋاز دەرىجىسى',
    webcamPipTitle: 'كامېرا قىستۇرمىسى (PiP)',
    enableWebcam: 'كامېرانى ئېچىش',
    disableWebcam: 'كامېرانى تاقاش',
    pipShapeLabel: 'شەكلى',
    pipCircle: 'يۇمىلاق',
    pipRounded: 'تۆتبۇلۇڭ',
    pipPositionLabel: 'ئورنى',
    pipSizeLabel: 'چوڭلۇقى',
    pipMirrorLabel: 'ئەينەك ئايلاندۇرۇش',
    pipGlowLabel: 'نۇرلۇق گىرۋەك',
    studioFrameTitle: 'ستۇدىيە رامكىسى',
    enableFrame: 'رامكىنى قوزغىتىش',
    paddingLabel: 'گىرۋەك بوشلۇقى',
    cornerRadiusLabel: 'بۇلۇڭ يۇمىلاقلىقى',
    backgroundGradientLabel: 'تەگلىك رەڭگى',
    uploadBgImage: 'تەگلىك رەسىم يۈكلەش',
    clearBgImage: 'رەسىمنى ئۆچۈرۈش',
    zoomEffectsTitle: 'چوڭايتىش، نۇر ۋە كۇنۇپكا كۆرسەتكۈچى',
    zoomLevelLabel: 'چوڭايتىش نىسبىتى',
    zoomHint: 'چوڭايتىش ئوچۇق چاغدا Canvas ئۈستىنى چەكسىڭىز سىلىق چوڭىيىدۇ',
    clickRippleLabel: 'چېكىش دولقۇنى',
    cursorSpotlightLabel: 'مائۇس نۇر چەمبىرى',
    spotlightColorLabel: 'نۇر رەڭگى',
    keystrokeHudLabel: 'بېسىلغان كۇنۇپكىنى كۆرسىتىش (Keystroke HUD)',
    watermarkTitle: 'ماركا تامغىسى (Watermark)',
    enableWatermark: 'تامغىنى كۆرسىتىش',
    watermarkModeText: 'تېكىست',
    watermarkModeLogo: 'لوگو رەسىم',
    watermarkTextLabel: 'تامغا تېكىستى (ئۇيغۇرچە RTL)',
    uploadLogoBtn: 'PNG / SVG لوگو يۈكلەش',
    positionLabel: 'بۇلۇڭ ئورنى',
    scaleLabel: 'چوڭلۇق نىسبىتى',
    opacityLabel: 'سۈزۈكلۈك',
    lowerThirdTitle: 'تۆۋەنكى تونۇشتۇرۇش لېنتىسى',
    showLowerThird: 'لېنتىنى كۆرسىتىش (Alt+L)',
    mainTitleLabel: 'باش ماۋزۇ',
    subtitleLabel: 'قوشۇمچە چۈشەندۈرۈش',
    customFontTitle: 'ئۇيغۇرچە فونت يۈكلەش',
    uploadFontBtn: 'يەرلىك فونت يۈكلەش (.ttf / .otf)',
    activeFontLabel: 'نۆۋەتتىكى فونت',
    defaultFontName: 'UKIJ Tuz / Alkatip سىستېما زەنجىرى',
    resetFontBtn: 'ئەسلى فونتقا قايتۇرۇش',
    fontHint: 'يەرلىك فونت ھۆججىتىڭىز پەقەت توركۆرگۈچتە ئىشلىتىلىدۇ، تامغا ۋە لېنتىغا بىۋاسىتە تەسىر كۆرسىتىدۇ.',
    cornerTopLeft: 'ئۈستى سول',
    cornerTopRight: 'ئۈستى ئوڭ',
    cornerBottomLeft: 'ئاستى سول',
    cornerBottomRight: 'ئاستى ئوڭ',
    libraryTitle: 'سىن ئامبىرى',
    libraryEmptyTitle: 'تېخى سىنغا ئېلىنمىدى',
    libraryEmptyDesc: 'ئالدى بىلەن ئېكران، دائىرە ياكى كامېرانى تاللاپ سىنغا ئېلىشنى باشلاڭ.',
    qutadghuQuote: '«بىلىم بىلەن كىشى ئۇلۇغلۇق تاپىدۇ.»',
    qutadghuSource: 'يۈسۈپ خاس ھاجىپ — قۇتادغۇبىلىك',
    clipPlayTrim: 'كۆرۈش ۋە كېسىش',
    clipDownload: 'چۈشۈرۈش',
    clipDelete: 'ئۆچۈرۈش',
    clipRenamePlaceholder: 'سىن نامى...',
    clipsCount: 'دانە سىن',
    trimmerTitle: 'سىن كۆرۈش ۋە تېز كېسىش',
    playbackSpeed: 'قويۇش سۈرئىتى',
    trimStart: 'باشلىنىش ۋاقتى',
    trimEnd: 'ئاخىرلىشىش ۋاقتى',
    trimDuration: 'تاللانغان ئۇزۇنلۇق',
    previewTrimBtn: 'بۆلەكنى قويۇپ بېقىش',
    exportTrimBtn: 'كېسىلگەن بۆلەكنى چىقىرىش',
    exportingTrim: 'كېسىلگەن سىن ياسىلىۋاتىدۇ...',
    downloadFullBtn: 'پۈتۈن سىننى چۈشۈرۈش',
    closeBtn: 'تاقاش',
    markersTitle: 'بۆلەك بەلگىلىرى',
    markerSetStart: 'باشلىنىش قىلىش',
    markerSetEnd: 'ئاخىرلىشىش قىلىش',
    aboutTitle: 'ProScreen Studio Pro ھەققىدە',
    aboutDesc:
      'بۇ قۇرال زېرەك يۇمشاق دېتال گۇرۇپپىسى (UyghurAI) تەرىپىدىن شەرقىي تۈركىستانلىقلار ئۈچۈن پاكىز، بىخەتەر، %100 تورسىز ۋە مەخپىيەتلىككە ھۆرمەت قىلىدىغان كەسپىي ئېكران سىنغا ئېلىش ستۇدىيىسى سۈپىتىدە ياسالدى.',
    offlineBadgeText: '%100 تورسىز · نۆل تېلېمېتىرىيە · يەرلىك بىر تەرەپ قىلىش',
    shortcutsTitle: 'تېزلەتمە كۇنۇپكىلار',
    shortcutStartStop: 'سىنغا ئېلىشنى باشلاش / توختىتىش',
    shortcutPause: 'ۋاقىتلىق توختىتىش / داۋاملاشتۇرۇش',
    shortcutMute: 'مىكروفوننى ئۈنسىز قىلىش / ئېچىش',
    shortcutZoom: 'سىلىق چوڭايتىشنى ئېچىش / تاقاش',
    shortcutLowerThird: 'تۆۋەنكى لېنتىنى كۆرسىتىش / يوشۇرۇش',
    shortcutMarker: 'بۆلەك بەلگىسى قوشۇش',
    dataSovereigntyTitle: 'سانلىق مەلۇمات ئىگىلىك ھوقۇقى',
    exportSettingsBtn: 'تەڭشەكلەرنى چىقىرىش (JSON)',
    importSettingsBtn: 'تەڭشەكلەرنى ئەسلىگە كەلتۈرۈش',
    exportLogsBtn: 'يەرلىك خاتىرىنى چۈشۈرۈش',
    cleanResetBtn: 'بارلىق تەڭشەكلەرنى تازىلاش',
    versionLabel: 'نەشرى: v1.3.0',
    footerCredit: 'زېرەك يۇمشاق دېتال گۇرۇپپىسى (UyghurAI) — شەرقىي تۈركىستانلىقلار ئۈچۈن پاكىز ۋە ئەركىن قۇرال',
    footerOfflineNote: '%100 تورسىز ئىشلەيدۇ · ھېچقانداق سىن ياكى ئۇچۇر سىرتقا يوللانمايدۇ',
    toastSelectSourceFirst: 'ئالدى بىلەن سىنغا ئالىدىغان ئېكران، دائىرە ياكى كامېرانى تاللاڭ.',
    toastScreenConnected: 'ئېكران مەنبەسى مۇۋەپپەقىيەتلىك ئۇلاندى.',
    toastScreenDenied: 'ئېكران ھەمبەھىرلەش ئىجازىتى رەت قىلىندى ياكى بىكار قىلىندى.',
    toastScreenStopped: 'ئېكران ھەمبەھىرلەش ئاخىرلاشتى؛ سىن بىخەتەر ساقلاندى.',
    toastNoSystemAudio: 'سىستېما ئاۋازى بايقالمىدى. ئاۋاز ئۈچۈن بەتكۈچ ياكى سىستېما ئاۋازىنى تاللاڭ.',
    toastWebcamConnected: 'كامېرا مۇۋەپپەقىيەتلىك ئېچىلدى.',
    toastWebcamDenied: 'كامېرا ئىجازىتى رەت قىلىندى ياكى كامېرا تېپىلمىدى.',
    toastMicConnected: 'مىكروفون مۇۋەپپەقىيەتلىك ئۇلاندى.',
    toastMicDenied: 'مىكروفون ئىجازىتى رەت قىلىندى ياكى ئۈسكۈنە تېپىلمىدى.',
    toastRecStarted: 'سىنغا ئېلىش باشلاندى.',
    toastRecSaved: 'سىن مۇۋەپپەقىيەتلىك ساقلاندى ۋە ئامبارغا قوشۇلدى.',
    toastRecDiscarded: 'نۆۋەتتىكى سىنغا ئېلىش بىكار قىلىندى.',
    toastAutoStopped: 'بەلگىلەنگەن ۋاقىت توشتى؛ سىن ئاپتوماتىك ساقلاندى.',
    toastMarkerAdded: 'بۆلەك بەلگىسى قوشۇلدى.',
    toastRegionApplied: 'دائىرە كېسىش قوللىنىلدى؛ پەقەت تاللانغان رايون سىنغا ئېلىنىدۇ.',
    toastRegionCleared: 'دائىرە چەكلىمىسى بىكار قىلىنىپ پۈتۈن ئېكرانغا قايتتى.',
    toastSnapshotSaved: 'PNG ئېكران رەسىمى چۈشۈرۈلدى.',
    toastFontLoaded: 'ئۇيغۇرچە فونت مۇۋەپپەقىيەتلىك يۈكلەندى.',
    toastFontError: 'فونت ھۆججىتىنى ئوقۇش مەغلۇپ بولدى. ئىناۋەتلىك .ttf ياكى .otf ھۆججىتى تاللاڭ.',
    toastSettingsExported: 'ستۇدىيە تەڭشەكلىرى JSON ھۆججىتى سۈپىتىدە چۈشۈرۈلدى.',
    toastSettingsImported: 'تەڭشەكلەر مۇۋەپپەقىيەتلىك ئەسلىگە كەلتۈرۈلدى.',
    toastSettingsInvalid: 'تەڭشەك ھۆججىتىنىڭ فورماتى خاتا ياكى بۇزۇلغان.',
    toastLogsExported: 'يەرلىك دىئاگنوز خاتىرىسى چۈشۈرۈلدى.',
    toastCleanResetDone: 'بارلىق يەرلىك تەڭشەك ۋە خاتىرىلەر پاكىز تازىلاندى.',
    toastTrimExported: 'كېسىلگەن سىن بۆلىكى مۇۋەپپەقىيەتلىك چۈشۈرۈلدى.',
    toastTrimError: 'سىن بۆلىكىنى كېسىشتە خاتالىق كۆرۈلدى. پۈتۈن سىننى چۈشۈرۈپ سىناپ بېقىڭ.',
    toastRecorderError: 'توركۆرگۈچ سىن خاتىرىلىگۈچنى قوزغىتالمىدى. باشقا ئېنىقلىق ياكى كودېك بىلەن سىناڭ.',
    errorBoundaryTitle: 'كۈتۈلمىگەن خاتالىق كۆرۈلدى',
    errorBoundaryDesc: 'ستۇدىيە بىخەتەر ھالەتتە توختىتىلدى. ھېچقانداق شەخسىي ئۇچۇر سىرتقا يوللانمىدى. قايتا قوزغىتىپ داۋاملاشتۇرالايسىز.',
    errorBoundaryReload: 'ستۇدىيەنى قايتا يۈكلەش',
  },
  en: {
    appName: 'ProScreen Studio Pro',
    orgName: 'UyghurAI Software Group',
    tagline: 'Offline-first, privacy-respecting screen recording studio',
    recLive: 'REC',
    recPaused: 'Paused',
    readyStatus: 'Ready',
    countdownStatus: 'Starting',
    langSwitch: 'ئۇيغۇرچە',
    themeDark: 'Dark Mode',
    themeLight: 'Light Mode',
    aboutBtn: 'About',
    compactModeBtn: 'Compact Mode',
    expandStudioBtn: 'Full Studio',
    compactTitle: 'Window Screen Recording Tool',
    compactSubtitle: 'Quick Screen Capture Tool',
    compactHintF10: 'Stop Recording & Open Full Studio: F10',
    countdownHintF10: 'Moves to bottom-right System Tray automatically · Press F10 to stop & expand',
    hideToTrayBtn: 'Hide to System Tray',
    savedClipsQuick: 'Saved Clips',
    shortcutStopF10: 'Stop & Save Recording (Global F10)',
    launchpadTitle: 'Choose Capture Source',
    launchpadSubtitle: 'Select a full screen, application window, custom crop region, or webcam-only mode to begin.',
    captureFullScreenTitle: 'Screen / Window / Tab',
    captureFullScreenDesc: 'Capture an entire display, single application window, or browser tab',
    captureRegionTitle: 'Custom Region Capture',
    captureRegionDesc: 'Select a screen and drag an exact rectangular area to crop and record',
    captureWebcamOnlyTitle: 'Webcam-Only Mode',
    captureWebcamOnlyDesc: 'Record directly from your camera with audio, lower-third, and watermark',
    regionEditBtn: 'Select Region',
    regionApplyBtn: 'Apply Region',
    regionResetBtn: 'Reset Full Screen',
    regionActiveLabel: 'Cropped Region',
    regionGuideHint: 'Drag across the preview to mark the exact recording area, then click Apply Region',
    regionPresetFree: 'Free',
    sourcePickerTitle: 'Select Screen or Window',
    sourcePickerScreens: 'Screens',
    sourcePickerWindows: 'Application Windows',
    sourcePickerEmpty: 'No screens or windows found.',
    sourcePickerRefresh: 'Refresh',
    selectScreen: 'Select Screen',
    changeSource: 'Change Source',
    stopScreen: 'Disconnect Source',
    screenActive: 'Screen Connected',
    webcamOnlyActive: 'Webcam Mode',
    startRecording: 'Start Recording',
    stopRecording: 'Stop & Save',
    pauseRecording: 'Pause',
    resumeRecording: 'Resume',
    discardRecording: 'Discard',
    snapshotBtn: 'PNG Snapshot',
    addMarkerBtn: 'Add Marker',
    countdownLabel: 'Countdown',
    countdownOff: 'Off',
    autoStopLabel: 'Auto-Stop',
    autoStopOff: 'Unlimited',
    autoStopRemaining: 'Left',
    toolPointer: 'Pointer',
    toolPen: 'Pen',
    toolArrow: 'Arrow',
    toolRect: 'Highlight',
    toolLaser: 'Laser',
    undoBtn: 'Undo',
    clearAnnotationsBtn: 'Clear All',
    strokeThin: 'Thin',
    strokeMedium: 'Medium',
    strokeThick: 'Thick',
    zoomToggle: 'Zoom',
    zoomReset: 'Reset Zoom',
    lowerThirdToggle: 'Banner',
    tabCaptureAudio: 'Audio',
    tabEffectsFrame: 'Effects',
    tabBrandFont: 'Brand',
    videoSettingsTitle: 'Video Output & Aspect',
    resolutionLabel: 'Resolution',
    aspectRatioLabel: 'Aspect Ratio',
    resNative: 'Native',
    fpsLabel: 'Frame Rate',
    bitrateLabel: 'Bitrate',
    codecLabel: 'Codec',
    devicesTitle: 'Media Devices',
    micDeviceLabel: 'Microphone Input',
    camDeviceLabel: 'Camera Input',
    defaultDevice: 'System Default',
    refreshDevicesBtn: 'Refresh Devices',
    audioMixerTitle: 'Web Audio Mixer',
    micLabel: 'Microphone',
    enableMic: 'Enable Mic',
    disableMic: 'Disable Mic',
    systemAudioLabel: 'System Audio',
    systemAudioHint: 'Enable "Share audio" in the screen picker for system sound',
    muteBtn: 'Mute',
    unmuteBtn: 'Unmute',
    liveMeterLabel: 'Live Audio Level',
    webcamPipTitle: 'Webcam Picture-in-Picture',
    enableWebcam: 'Enable Webcam',
    disableWebcam: 'Disable Webcam',
    pipShapeLabel: 'Shape',
    pipCircle: 'Circle',
    pipRounded: 'Rounded Rect',
    pipPositionLabel: 'Corner',
    pipSizeLabel: 'Size',
    pipMirrorLabel: 'Horizontal Mirror',
    pipGlowLabel: 'Glow Border',
    studioFrameTitle: 'Studio Frame',
    enableFrame: 'Enable Studio Frame',
    paddingLabel: 'Frame Padding',
    cornerRadiusLabel: 'Corner Radius',
    backgroundGradientLabel: 'Background Gradient',
    uploadBgImage: 'Upload Background',
    clearBgImage: 'Clear Image',
    zoomEffectsTitle: 'Zoom, Cursor & Keystroke HUD',
    zoomLevelLabel: 'Zoom Level',
    zoomHint: 'When Zoom is active, click anywhere on the canvas to smoothly zoom & pan',
    clickRippleLabel: 'Click Ripple Rings',
    cursorSpotlightLabel: 'Cursor Spotlight',
    spotlightColorLabel: 'Spotlight Color',
    keystrokeHudLabel: 'Show Pressed Keys (Keystroke HUD)',
    watermarkTitle: 'Watermark & Branding',
    enableWatermark: 'Show Watermark',
    watermarkModeText: 'Text',
    watermarkModeLogo: 'Logo Image',
    watermarkTextLabel: 'Watermark Text (RTL Supported)',
    uploadLogoBtn: 'Upload PNG / SVG Logo',
    positionLabel: 'Corner Position',
    scaleLabel: 'Scale',
    opacityLabel: 'Opacity',
    lowerThirdTitle: 'Animated Lower-Third Banner',
    showLowerThird: 'Show Lower-Third (Alt+L)',
    mainTitleLabel: 'Main Title',
    subtitleLabel: 'Subtitle',
    customFontTitle: 'Custom Uyghur Font Upload',
    uploadFontBtn: 'Upload Font (.ttf / .otf)',
    activeFontLabel: 'Active Font',
    defaultFontName: 'UKIJ Tuz / Alkatip System Stack',
    resetFontBtn: 'Reset Font',
    fontHint: 'Loaded locally via the FontFace API for crisp rendering in watermarks and lower-thirds.',
    cornerTopLeft: 'Top Left',
    cornerTopRight: 'Top Right',
    cornerBottomLeft: 'Bottom Left',
    cornerBottomRight: 'Bottom Right',
    libraryTitle: 'Session Library',
    libraryEmptyTitle: 'No recordings yet',
    libraryEmptyDesc: 'Choose a screen, custom region, or webcam source to start recording.',
    qutadghuQuote: '"Through knowledge, one attains greatness."',
    qutadghuSource: 'Yusuf Khass Hajib — Qutadghu Bilig',
    clipPlayTrim: 'Preview & Trim',
    clipDownload: 'Download',
    clipDelete: 'Delete',
    clipRenamePlaceholder: 'Clip title...',
    clipsCount: 'clips',
    trimmerTitle: 'Preview & Quick Trimmer',
    playbackSpeed: 'Playback Speed',
    trimStart: 'Trim Start',
    trimEnd: 'Trim End',
    trimDuration: 'Selected Duration',
    previewTrimBtn: 'Preview Trim',
    exportTrimBtn: 'Export Trimmed Clip',
    exportingTrim: 'Exporting trimmed clip...',
    downloadFullBtn: 'Download Full Clip',
    closeBtn: 'Close',
    markersTitle: 'Chapter Markers',
    markerSetStart: 'Set Start',
    markerSetEnd: 'Set End',
    aboutTitle: 'About ProScreen Studio Pro',
    aboutDesc:
      'Built by UyghurAI Software Group as a clean, privacy-first, 100% offline screen recording studio for educators, engineers, and creators.',
    offlineBadgeText: '100% Offline · Zero Telemetry · Local Processing Only',
    shortcutsTitle: 'Keyboard Shortcuts',
    shortcutStartStop: 'Start / Stop Recording',
    shortcutPause: 'Pause / Resume Recording',
    shortcutMute: 'Mute / Unmute Microphone',
    shortcutZoom: 'Toggle Smooth Zoom',
    shortcutLowerThird: 'Toggle Lower-Third Banner',
    shortcutMarker: 'Drop Chapter Marker',
    dataSovereigntyTitle: 'Data Sovereignty & Backup',
    exportSettingsBtn: 'Export Settings (JSON)',
    importSettingsBtn: 'Import Settings',
    exportLogsBtn: 'Download Local Logs',
    cleanResetBtn: 'Clean Reset All Data',
    versionLabel: 'Version: v1.3.0',
    footerCredit: 'UyghurAI Software Group — Clean, open-minded tools built for East Turkistanis',
    footerOfflineNote: '100% offline execution · Zero external requests or uploads',
    toastSelectSourceFirst: 'Please select a screen, region, or webcam source first.',
    toastScreenConnected: 'Screen capture source connected.',
    toastScreenDenied: 'Screen capture permission was denied or cancelled.',
    toastScreenStopped: 'Screen sharing stopped; recording finalized safely.',
    toastNoSystemAudio: 'No system audio track detected. Enable "Share audio" in the picker if needed.',
    toastWebcamConnected: 'Webcam connected.',
    toastWebcamDenied: 'Webcam permission denied or no camera device found.',
    toastMicConnected: 'Microphone connected to audio mixer.',
    toastMicDenied: 'Microphone permission denied or device unavailable.',
    toastRecStarted: 'Recording started.',
    toastRecSaved: 'Recording saved to Session Library.',
    toastRecDiscarded: 'Recording discarded.',
    toastAutoStopped: 'Scheduled timer reached; recording saved automatically.',
    toastMarkerAdded: 'Chapter marker added.',
    toastRegionApplied: 'Custom capture region applied.',
    toastRegionCleared: 'Capture region reset to full screen.',
    toastSnapshotSaved: 'PNG snapshot saved.',
    toastFontLoaded: 'Custom font loaded successfully.',
    toastFontError: 'Failed to load font file. Please choose a valid .ttf or .otf file.',
    toastSettingsExported: 'Studio settings exported as JSON.',
    toastSettingsImported: 'Studio settings imported successfully.',
    toastSettingsInvalid: 'Invalid or corrupted settings JSON file.',
    toastLogsExported: 'Local diagnostic logs downloaded.',
    toastCleanResetDone: 'All local settings and logs have been cleanly cleared.',
    toastTrimExported: 'Trimmed clip exported successfully.',
    toastTrimError: 'Could not export trimmed clip. You can still download the full clip.',
    toastRecorderError: 'MediaRecorder could not start in this browser context.',
    errorBoundaryTitle: 'An unexpected error occurred',
    errorBoundaryDesc: 'The studio stopped safely with zero data sent externally. Reload to resume your session.',
    errorBoundaryReload: 'Reload Studio',
  },
};
