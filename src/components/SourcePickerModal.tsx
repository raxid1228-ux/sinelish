import React, { useEffect } from 'react';
import { AppWindow, Monitor, RefreshCw, X } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { DesktopCaptureSource } from '../types/studio';

interface SourcePickerModalProps {
  t: TranslationDictionary;
  sources: DesktopCaptureSource[];
  loading: boolean;
  onRefresh: () => void;
  onSelectSource: (sourceId: string) => void;
  onClose: () => void;
}

export const SourcePickerModal: React.FC<SourcePickerModalProps> = ({
  t,
  sources,
  loading,
  onRefresh,
  onSelectSource,
  onClose,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const screens = sources.filter((s) => s.kind === 'screen');
  const windows = sources.filter((s) => s.kind === 'window');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="source-picker-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
    >
      <div className="w-full max-w-3xl rounded-2xl bg-white dark:bg-[#131A2A] border border-slate-200 dark:border-slate-700/80 shadow-2xl overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 min-w-0">
            <Monitor className="w-4 h-4 text-sky-500 shrink-0" />
            <h2
              id="source-picker-title"
              className="text-sm font-bold text-slate-900 dark:text-white truncate"
            >
              {t.sourcePickerTitle}
            </h2>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700 transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>{t.sourcePickerRefresh}</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeBtn}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Source Grid */}
        <div className="p-5 space-y-6 overflow-y-auto studio-scroll">
          {sources.length === 0 && !loading && (
            <p className="text-center text-xs text-slate-500 dark:text-slate-400 py-10">
              {t.sourcePickerEmpty}
            </p>
          )}

          {screens.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <Monitor className="w-3.5 h-3.5 text-sky-500" />
                <h3>{t.sourcePickerScreens}</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {screens.map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => onSelectSource(src.id)}
                    className="group flex flex-col rounded-xl overflow-hidden bg-slate-50 dark:bg-[#0C1220] border border-slate-200 dark:border-slate-800 hover:border-sky-500 transition-all text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500"
                  >
                    <div className="aspect-video bg-black overflow-hidden">
                      <img
                        src={src.thumbnailDataUrl}
                        alt={src.name}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                      />
                    </div>
                    <div className="px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {src.name}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}

          {windows.length > 0 && (
            <section className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                <AppWindow className="w-3.5 h-3.5 text-emerald-500" />
                <h3>{t.sourcePickerWindows}</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {windows.map((src) => (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => onSelectSource(src.id)}
                    className="group flex flex-col rounded-xl overflow-hidden bg-slate-50 dark:bg-[#0C1220] border border-slate-200 dark:border-slate-800 hover:border-emerald-500 transition-all text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-500"
                  >
                    <div className="aspect-video bg-black overflow-hidden">
                      <img
                        src={src.thumbnailDataUrl}
                        alt={src.name}
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform"
                      />
                    </div>
                    <div className="px-3 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 truncate">
                      {src.name}
                    </div>
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
};
