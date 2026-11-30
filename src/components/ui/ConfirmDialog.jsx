import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { AlertTriangle, ShieldAlert } from 'lucide-react';
import { Button } from './button';

const ConfirmContext = createContext(null);

export function ConfirmProvider({ children }) {
    const [dialog, setDialog] = useState(null);

    const confirm = useCallback((options = {}) => {
        return new Promise((resolve) => {
            setDialog({
                title: options.title || 'Confirmer cette action',
                description: options.description || '',
                confirmLabel: options.confirmLabel || 'Confirmer',
                cancelLabel: options.cancelLabel || 'Annuler',
                variant: options.variant || 'danger', // 'danger' | 'primary'
                resolve
            });
        });
    }, []);

    const close = useCallback((result) => {
        setDialog((curr) => {
            if (curr?.resolve) curr.resolve(result);
            return null;
        });
    }, []);

    useEffect(() => {
        if (!dialog) return;
        const onKey = (e) => {
            if (e.key === 'Escape') close(false);
            if (e.key === 'Enter') close(true);
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [dialog, close]);

    return (
        <ConfirmContext.Provider value={{ confirm }}>
            {children}
            {dialog && (
                <div
                    role="dialog"
                    aria-modal="true"
                    onClick={() => close(false)}
                    className="fixed inset-0 z-[10000] bg-slate-900/55 backdrop-blur-xs flex items-center justify-center p-4 no-print"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150"
                    >
                        <div className="p-5 flex items-start gap-3.5">
                            <div className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center ${
                                dialog.variant === 'danger' ? 'bg-rose-50 text-rose-600' : 'bg-blue-50 text-[#002B7F]'
                            }`}>
                                {dialog.variant === 'danger' ? <AlertTriangle className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
                            </div>
                            <div className="space-y-1.5 min-w-0">
                                <h3 className="text-sm font-extrabold text-slate-900">{dialog.title}</h3>
                                {dialog.description && (
                                    <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line">{dialog.description}</p>
                                )}
                            </div>
                        </div>
                        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
                            <Button type="button" variant="outline" size="sm" onClick={() => close(false)} className="rounded-xl text-xs">
                                {dialog.cancelLabel}
                            </Button>
                            <Button
                                type="button"
                                size="sm"
                                onClick={() => close(true)}
                                className={`rounded-xl text-xs font-bold text-white ${
                                    dialog.variant === 'danger' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#002B7F] hover:bg-[#001F5C]'
                                }`}
                            >
                                {dialog.confirmLabel}
                            </Button>
                        </div>
                    </div>
                </div>
            )}
        </ConfirmContext.Provider>
    );
}

export function useConfirm() {
    const ctx = useContext(ConfirmContext);
    if (!ctx) return { confirm: async (o) => window.confirm(o?.description || o?.title || 'Confirmer ?') };
    return ctx;
}
