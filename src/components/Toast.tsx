import React from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import { ToastMessage } from '../types';

interface ToastProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastProps> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;

  return (
    <aside 
      aria-label="Notifications" 
      aria-live="polite" 
      className="fixed bottom-4 inset-x-4 sm:inset-x-auto sm:right-4 z-50 flex flex-col gap-2 sm:max-w-sm sm:w-full pointer-events-none"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role="alert"
          className={`pointer-events-auto flex items-start p-4 rounded-2xl shadow-xl border text-sm transition-all duration-300 transform translate-y-0 ${
            toast.type === 'success'
              ? 'bg-white dark:bg-zinc-900 border-amber-500/50 text-slate-900 dark:text-zinc-100'
              : toast.type === 'error'
              ? 'bg-rose-50 dark:bg-zinc-900 border-rose-400 dark:border-rose-900/60 text-slate-900 dark:text-zinc-100'
              : 'bg-zinc-900 border-zinc-800 text-white'
          }`}
        >
          <div className="flex-shrink-0 mr-3 mt-0.5">
            {toast.type === 'success' && <CheckCircle2 className="w-5 h-5 text-amber-500" aria-hidden="true" />}
            {toast.type === 'error' && <AlertCircle className="w-5 h-5 text-rose-500" aria-hidden="true" />}
            {toast.type === 'info' && <Info className="w-5 h-5 text-amber-400" aria-hidden="true" />}
          </div>
          <div className="flex-1 mr-2">
            <p className="font-bold text-xs uppercase tracking-wider mb-0.5 text-amber-600 dark:text-amber-400">
              {toast.title}
            </p>
            <p className="leading-snug text-xs text-slate-700 dark:text-zinc-300">
              {toast.message}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Close notification"
            className="flex-shrink-0 text-slate-400 hover:text-slate-700 dark:text-zinc-500 dark:hover:text-white p-1 rounded-md transition-colors focus-visible:outline-amber-500"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ))}
    </aside>
  );
};
