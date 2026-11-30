import React from 'react';
import { Inbox } from 'lucide-react';
import { Button } from './button';

/**
 * État vide unifié aux couleurs SII (#002B7F) pour tous les écrans de liste.
 */
export function EmptyState({
    icon: Icon = Inbox,
    title = 'Aucune donnée disponible',
    description = 'Aucun élément ne correspond aux critères actuels.',
    actionLabel,
    onAction
}) {
    return (
        <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-[#002B7F] flex items-center justify-center mb-3 border border-blue-100">
                <Icon className="h-5 w-5" />
            </div>
            <p className="text-sm font-bold text-slate-800">{title}</p>
            <p className="text-xs text-slate-500 mt-1 max-w-sm">{description}</p>
            {actionLabel && onAction && (
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={onAction}
                    className="mt-4 rounded-xl text-xs font-semibold"
                >
                    {actionLabel}
                </Button>
            )}
        </div>
    );
}
