import React from 'react';
import { Download, Film, Play, Scissors, Trash2 } from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { RecordedClip } from '../types/studio';
import { formatFileSize, formatTimecode } from '../utils/studioMath';

interface SessionLibraryProps {
  t: TranslationDictionary;
  clips: RecordedClip[];
  onRenameClip: (id: string, title: string) => void;
  onPreviewClip: (clip: RecordedClip) => void;
  onDownloadClip: (clip: RecordedClip) => void;
  onDeleteClip: (id: string) => void;
}

export const SessionLibrary: React.FC<SessionLibraryProps> = ({
  t,
  clips,
  onRenameClip,
  onPreviewClip,
  onDownloadClip,
  onDeleteClip,
}) => {
  return (
    <aside
      aria-label={t.libraryTitle}
      className="flex flex-col rounded-2xl bg-white/90 dark:bg-[#131A2A]/80 backdrop-blur-md border border-slate-200 dark:border-slate-800/90 overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800/80 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Film className="w-4 h-4 text-sky-600 dark:text-sky-400" />
          <h2 className="text-xs font-bold text-slate-900 dark:text-slate-100">
            {t.libraryTitle}
          </h2>
        </div>
        <span className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
          {clips.length} {t.clipsCount}
        </span>
      </div>

      <div className="p-3 space-y-3 overflow-y-auto studio-scroll max-h-[calc(100vh-14rem)]">
        {clips.length === 0 ? (
          <div className="py-8 px-4 text-center space-y-4">
            {/* Subtle Uyghur octagonal lattice ornament */}
            <svg
              width="52"
              height="52"
              viewBox="0 0 64 64"
              fill="none"
              aria-hidden="true"
              className="mx-auto text-sky-500/45"
            >
              <polygon
                points="32,6 42,22 58,32 42,42 32,58 22,42 6,32 22,22"
                stroke="currentColor"
                strokeWidth="1.5"
                fill="currentColor"
                fillOpacity="0.08"
              />
              <rect
                x="20"
                y="20"
                width="24"
                height="24"
                rx="3"
                stroke="currentColor"
                strokeWidth="1.2"
                strokeDasharray="3 3"
              />
              <circle cx="32" cy="32" r="4" fill="currentColor" />
            </svg>

            <div className="space-y-1.5">
              <p className="text-xs font-bold text-slate-800 dark:text-slate-200">
                {t.libraryEmptyTitle}
              </p>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                {t.libraryEmptyDesc}
              </p>
            </div>

            <div className="pt-3 border-t border-slate-200/80 dark:border-slate-800/80 space-y-1">
              <p className="text-xs font-medium text-sky-700 dark:text-sky-300/90">
                {t.qutadghuQuote}
              </p>
              <p className="text-[10px] text-slate-500 dark:text-slate-400">
                {t.qutadghuSource}
              </p>
            </div>
          </div>
        ) : (
          <ul className="space-y-3" data-testid="session-library-list">
            {clips.map((clip) => (
              <li
                key={clip.id}
                className="rounded-xl bg-slate-50 dark:bg-[#0D1322]/90 border border-slate-200 dark:border-slate-800 overflow-hidden transition-colors hover:border-sky-500/40"
              >
                {/* Thumbnail Preview */}
                <button
                  type="button"
                  onClick={() => onPreviewClip(clip)}
                  aria-label={`${t.clipPlayTrim}: ${clip.title}`}
                  className="relative w-full aspect-video bg-slate-950 block overflow-hidden group cursor-pointer"
                >
                  {clip.thumbnailUrl ? (
                    <img
                      src={clip.thumbnailUrl}
                      alt={clip.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-600">
                      <Film className="w-6 h-6" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent flex items-end justify-between p-2">
                    <span className="inline-flex items-center gap-1 text-[11px] font-medium text-white">
                      <Play className="w-3 h-3 fill-current" />
                      {t.clipPlayTrim}
                    </span>
                    <span className="font-mono-tabular text-[11px] font-semibold text-white">
                      {formatTimecode(clip.durationSec)}
                    </span>
                  </div>
                </button>

                {/* Title & Unboxed Metadata */}
                <div className="p-2.5 space-y-2">
                  <input
                    type="text"
                    value={clip.title}
                    aria-label={t.clipRenamePlaceholder}
                    placeholder={t.clipRenamePlaceholder}
                    onChange={(e) => onRenameClip(clip.id, e.target.value)}
                    className="w-full px-2 py-1 rounded-md text-xs font-semibold bg-transparent hover:bg-slate-200/50 dark:hover:bg-slate-800/70 focus:bg-white dark:focus:bg-slate-900 border border-transparent focus:border-sky-500 text-slate-900 dark:text-slate-100 focus:outline-none"
                  />

                  <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono-tabular px-2">
                    <span>{formatFileSize(clip.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>{clip.resolutionLabel}</span>
                    <span aria-hidden="true">·</span>
                    <span>{clip.extension.toUpperCase()}</span>
                  </div>

                  {/* Actions */}
                  <div className="flex items-center gap-1.5 pt-1">
                    <button
                      type="button"
                      onClick={() => onPreviewClip(clip)}
                      className="flex-1 inline-flex items-center justify-center gap-1 py-1.5 px-2 rounded-lg text-[11px] font-semibold bg-sky-600/12 hover:bg-sky-600/20 text-sky-700 dark:text-sky-300 transition-colors cursor-pointer"
                    >
                      <Scissors className="w-3 h-3" />
                      <span>{t.clipPlayTrim}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => onDownloadClip(clip)}
                      aria-label={`${t.clipDownload} ${clip.title}`}
                      title={t.clipDownload}
                      className="p-1.5 rounded-lg text-slate-700 dark:text-slate-300 bg-slate-200/70 hover:bg-slate-300/70 dark:bg-slate-800 dark:hover:bg-slate-700 transition-colors cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteClip(clip.id)}
                      aria-label={`${t.clipDelete} ${clip.title}`}
                      title={t.clipDelete}
                      className="p-1.5 rounded-lg text-rose-600 dark:text-rose-400 hover:bg-rose-500/15 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </aside>
  );
};
