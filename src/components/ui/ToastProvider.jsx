import React, { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

const ToastContext = createContext(null);

const STYLES = {
    success: { icon: CheckCircle2, bar: 'bg-[#008000]', iconColor: 'text-[#008000]', border: 'border-emerald-200' },
    error: { icon: XCircle, bar: 'bg-rose-600', iconColor: 'text-rose-600', border: 'border-rose-200' },
    warning: { icon: AlertTriangle, bar: 'bg-amber-500', iconColor: 'text-amber-600', border: 'border-amber-200' },
    info: { icon: Info, bar: 'bg-[#002B7F]', iconColor: 'text-[#002B7F]', border: 'border-blue-200' },
};

export function ToastProvider({ children }) {
    const [toasts, setToasts] = useState([]);

    const dismiss = useCallback((id) => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
    }, []);

    const toast = useCallback(({ title, message, type = 'success', duration = 4200, undoLabel, onUndo } = {}) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        setToasts((prev) => [...prev.slice(-3), { id, title, message, type, undoLabel, onUndo }]);
        if (duration > 0) {
            setTimeout(() => dismiss(id), duration);
        }
        return id;
    }, [dismiss]);

    return (
        <ToastContext.Provider value={{ toast, dismiss }}>
            {children}
            <div
                aria-live="polite"
                className="fixed bottom-20 md:bottom-5 right-4 z-[9998] flex flex-col gap-2 w-[calc(100vw-2rem)] max-w-sm pointer-events-none no-print"
            >
                {toasts.map((t) => {
                    const st = STYLES[t.type] || STYLES.info;
                    const Icon = st.icon;
                    return (
                        <div
                            key={t.id}
                            className={`pointer-events-auto bg-white/95 backdrop-blur-md rounded-xl shadow-xl border ${st.border} overflow-hidden animate-in fade-in slide-in-from-right-4 duration-200`}
                        >
                            <div className="p-3.5 flex items-start gap-3">
                                <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${st.iconColor}`} />
                                <div className="flex-1 min-w-0">
                                    {t.title && <p className="text-xs font-bold text-slate-900">{t.title}</p>}
                                    {t.message && <p className="text-xs text-slate-600 leading-relaxed">{t.message}</p>}
                                    {t.onUndo && (
                                        <button
                                            type="button"
                                            onClick={() => { t.onUndo(); dismiss(t.id); }}
                                            className="mt-1.5 text-[11px] font-bold text-[#002B7F] hover:underline"
                                        >
                                            {t.undoLabel || 'Annuler'}
                                        </button>
                                    )}
                                </div>
                                <button
                                    type="button"
                                    onClick={() => dismiss(t.id)}
                                    aria-label="Fermer la notification"
                                    className="text-slate-400 hover:text-slate-700 p-0.5"
                                >
                                    <X className="h-3.5 w-3.5" />
                                </button>
                            </div>
                            <div className={`h-0.5 w-full ${st.bar}`} />
                        </div>
                    );
                })}
            </div>
        </ToastContext.Provider>
    );
}

export function useToast() {
    const ctx = useContext(ToastContext);
    if (!ctx) return { toast: () => {}, dismiss: () => {} };
    return ctx;
}
