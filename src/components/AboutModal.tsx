import React, { useEffect, useRef } from 'react';
import { Download, FileText, Keyboard, ShieldCheck, Trash2, Upload, X } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';

interface AboutModalProps {
  t: TranslationDictionary;
  onClose: () => void;
  onExportSettings: () => void;
  onImportSettings: (file: File) => void;
  onExportLogs: () => void;
  onCleanReset: () => void;
}

export const AboutModal: React.FC<AboutModalProps> = ({
  t,
  onClose,
  onExportSettings,
  onImportSettings,
  onExportLogs,
  onCleanReset,
}) => {
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const shortcuts = [
    { keys: 'F10', desc: t.shortcutStopF10 },
    { keys: 'Alt + R', desc: t.shortcutStartStop },
    { keys: 'Alt + P', desc: t.shortcutPause },
    { keys: 'Alt + M', desc: t.shortcutMute },
    { keys: 'Alt + Z', desc: t.shortcutZoom },
    { keys: 'Alt + L', desc: t.shortcutLowerThird },
    { keys: 'Alt + K', desc: t.shortcutMarker },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl rounded-2xl bg-white dark:bg-[#131A2A] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="./app-icon.png"
              alt={t.appName}
              className="w-10 h-10 rounded-xl object-cover shadow-xs shrink-0"
            />
            <div>
              <h2
                id="about-modal-title"
                className="text-base font-bold text-slate-900 dark:text-white"
              >
                {t.aboutTitle}
              </h2>
              <p className="text-xs text-sky-600 dark:text-sky-400 font-medium mt-0.5">
                {t.orgName} · {t.versionLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-5 overflow-y-auto studio-scroll">
          <div className="space-y-2.5">
            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {t.aboutDesc}
            </p>
            <div className="flex items-center gap-2 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>{t.offlineBadgeText}</span>
            </div>
          </div>

          {/* Cultural Wisdom Quote */}
          <div className="p-3.5 rounded-xl bg-sky-500/8 border border-sky-500/20 text-center space-y-1">
            <p className="text-xs font-semibold text-sky-800 dark:text-sky-300">
              {t.qutadghuQuote}
            </p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {t.qutadghuSource}
            </p>
          </div>

          {/* Keyboard Shortcuts */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-slate-100">
              <Keyboard className="w-4 h-4 text-sky-500" />
              <h3>{t.shortcutsTitle}</h3>
            </div>
            <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
              {shortcuts.map((sc) => (
                <div
                  key={sc.keys}
                  className="px-3.5 py-2 flex items-center justify-between text-xs bg-slate-50/60 dark:bg-[#0D1322]/60"
                >
                  <span className="text-slate-700 dark:text-slate-300">{sc.desc}</span>
                  <kbd
                    dir="ltr"
                    className="px-2 py-0.5 rounded bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-mono-tabular text-[11px] font-semibold"
                  >
                    {sc.keys}
                  </kbd>
                </div>
              ))}
            </div>
          </div>

          {/* Data Sovereignty Section (RULES §3.3) */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-slate-900 dark:text-slate-100">
              {t.dataSovereigntyTitle}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onExportSettings}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-500" />
                <span>{t.exportSettingsBtn}</span>
              </button>

              <input
                ref={importRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) onImportSettings(file);
                  e.target.value = '';
                }}
              />
              <button
                type="button"
                onClick={() => importRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-sky-500" />
                <span>{t.importSettingsBtn}</span>
              </button>

              <button
                type="button"
                onClick={onExportLogs}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <FileText className="w-3.5 h-3.5 text-amber-500" />
                <span>{t.exportLogsBtn}</span>
              </button>

              <button
                type="button"
                onClick={onCleanReset}
                className="inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-lg text-xs font-semibold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>{t.cleanResetBtn}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
