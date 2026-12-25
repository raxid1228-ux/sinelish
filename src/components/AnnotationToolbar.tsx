import React from 'react';
import {
  ArrowUpRight,
  Captions,
  Eraser,
  MousePointer2,
  PenTool,
  RotateCcw,
  Sparkles,
  Square,
  Undo2,
  ZoomIn,
} from 'lucide-react';
import { TranslationDictionary } from '../i18n/translations';
import { ANNOTATION_COLORS, AnnotationTool } from '../types/studio';

interface AnnotationToolbarProps {
  t: TranslationDictionary;
  activeTool: AnnotationTool;
  color: string;
  strokeWidth: number;
  zoomActive: boolean;
  lowerThirdVisible: boolean;
  hasAnnotations: boolean;
  onSelectTool: (tool: AnnotationTool) => void;
  onSelectColor: (color: string) => void;
  onSelectStrokeWidth: (w: number) => void;
  onUndo: () => void;
  onClearAll: () => void;
  onToggleZoom: () => void;
  onResetZoom: () => void;
  onToggleLowerThird: () => void;
}

export const AnnotationToolbar: React.FC<AnnotationToolbarProps> = ({
  t,
  activeTool,
  color,
  strokeWidth,
  zoomActive,
  lowerThirdVisible,
  hasAnnotations,
  onSelectTool,
  onSelectColor,
  onSelectStrokeWidth,
  onUndo,
  onClearAll,
  onToggleZoom,
  onResetZoom,
  onToggleLowerThird,
}) => {
  const tools: { id: AnnotationTool; label: string; icon: React.ReactNode }[] = [
    { id: 'pointer', label: t.toolPointer, icon: <MousePointer2 className="w-3.5 h-3.5" /> },
    { id: 'pen', label: t.toolPen, icon: <PenTool className="w-3.5 h-3.5" /> },
    { id: 'arrow', label: t.toolArrow, icon: <ArrowUpRight className="w-3.5 h-3.5" /> },
    { id: 'rect', label: t.toolRect, icon: <Square className="w-3.5 h-3.5" /> },
    { id: 'laser', label: t.toolLaser, icon: <Sparkles className="w-3.5 h-3.5" /> },
  ];

  const strokePresets = [
    { value: 3, label: t.strokeThin },
    { value: 6, label: t.strokeMedium },
    { value: 10, label: t.strokeThick },
  ];

  return (
    <div
      role="toolbar"
      aria-label="Canvas Annotation Toolbar"
      className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white/90 dark:bg-[#131A2A]/85 backdrop-blur-md border border-slate-200 dark:border-slate-800/90"
    >
      {/* Drawing tools */}
      <div className="flex items-center gap-1 flex-wrap">
        {tools.map((item) => {
          const isActive = activeTool === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTool(item.id)}
              aria-pressed={isActive}
              title={item.label}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
                isActive
                  ? item.id === 'laser'
                    ? 'bg-rose-600 text-white shadow-sm'
                    : 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              {item.icon}
              <span className="hidden sm:inline">{item.label}</span>
            </button>
          );
        })}

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-1" aria-hidden="true" />

        {/* 5 Color swatches */}
        <div className="flex items-center gap-1.5 px-1">
          {ANNOTATION_COLORS.map((swatch) => {
            const selected = color === swatch;
            return (
              <button
                key={swatch}
                type="button"
                onClick={() => onSelectColor(swatch)}
                aria-label={`Color ${swatch}`}
                aria-pressed={selected}
                className={`w-5 h-5 rounded-full border transition-transform cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
                  selected
                    ? 'scale-115 ring-2 ring-sky-400 ring-offset-1 ring-offset-white dark:ring-offset-[#131A2A] border-white'
                    : 'border-slate-400/50 hover:scale-110'
                }`}
                style={{ backgroundColor: swatch }}
              />
            );
          })}
        </div>

        <div className="w-px h-5 bg-slate-200 dark:bg-slate-700/80 mx-1" aria-hidden="true" />

        {/* Stroke widths */}
        <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-900/70 p-0.5 rounded-lg">
          {strokePresets.map((preset) => (
            <button
              key={preset.value}
              type="button"
              onClick={() => onSelectStrokeWidth(preset.value)}
              aria-pressed={strokeWidth === preset.value}
              className={`px-2 py-1 rounded-md text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                strokeWidth === preset.value
                  ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {preset.label}
            </button>
          ))}
        </div>

        {/* Undo / Clear */}
        <button
          type="button"
          onClick={onUndo}
          disabled={!hasAnnotations}
          aria-label={t.undoBtn}
          title={t.undoBtn}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Undo2 className="w-3.5 h-3.5" />
        </button>
        <button
          type="button"
          onClick={onClearAll}
          disabled={!hasAnnotations}
          aria-label={t.clearAnnotationsBtn}
          title={t.clearAnnotationsBtn}
          className="p-1.5 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 disabled:opacity-35 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <Eraser className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Pro Studio Quick Toggles: Zoom & Lower-Third */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onToggleZoom}
          aria-pressed={zoomActive}
          title="Alt + Z"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
            zoomActive
              ? 'bg-sky-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <ZoomIn className="w-3.5 h-3.5" />
          <span>{t.zoomToggle}</span>
        </button>

        {zoomActive && (
          <button
            type="button"
            onClick={onResetZoom}
            aria-label={t.zoomReset}
            title={t.zoomReset}
            className="p-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}

        <button
          type="button"
          onClick={onToggleLowerThird}
          aria-pressed={lowerThirdVisible}
          title="Alt + L"
          className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-sky-500 ${
            lowerThirdVisible
              ? 'bg-amber-600 text-white shadow-sm'
              : 'bg-slate-100 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
          }`}
        >
          <Captions className="w-3.5 h-3.5" />
          <span>{t.lowerThirdToggle}</span>
        </button>
      </div>
    </div>
  );
};
