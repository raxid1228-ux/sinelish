import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { ToastMessage } from '../types/studio';

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 end-5 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2.5rem)]"
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0" />
          ) : toast.type === 'error' || toast.type === 'warning' ? (
            <AlertCircle
              className={`w-4 h-4 shrink-0 ${
                toast.type === 'error' ? 'text-rose-500' : 'text-amber-500'
              }`}
            />
          ) : (
            <Info className="w-4 h-4 text-sky-500 shrink-0" />
          );

        return (
          <div
            key={toast.id}
            className="flex items-start gap-2.5 px-3.5 py-2.5 rounded-xl bg-white/95 dark:bg-[#131A2A]/95 backdrop-blur-md border border-slate-200 dark:border-slate-700/80 shadow-xl text-xs text-slate-800 dark:text-slate-100"
          >
            <div className="mt-0.5">{icon}</div>
            <p className="flex-1 leading-relaxed">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
