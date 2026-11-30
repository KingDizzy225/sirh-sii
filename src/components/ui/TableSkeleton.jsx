import React from 'react';
import { TableRow, TableCell } from './table';

/**
 * Squelette de chargement réutilisable pour tous les tableaux SIRH-SII.
 * Évite les sauts de mise en page (CLS = 0) pendant le chargement API.
 */
export function TableSkeleton({ rows = 6, columns = 5 }) {
    return (
        <>
            {Array.from({ length: rows }).map((_, rIdx) => (
                <TableRow key={`tbl-skel-${rIdx}`}>
                    {Array.from({ length: columns }).map((__, cIdx) => (
                        <TableCell key={`tbl-skel-${rIdx}-${cIdx}`}>
                            <div
                                className="h-3.5 rounded bg-slate-200/80 animate-pulse"
                                style={{ width: cIdx === 0 ? '70%' : `${45 + ((rIdx * 13 + cIdx * 17) % 35)}%` }}
                            />
                        </TableCell>
                    ))}
                </TableRow>
            ))}
        </>
    );
}

export function KpiSkeleton({ count = 4 }) {
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: count }).map((_, i) => (
                <div key={`kpi-skel-${i}`} className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs flex items-center gap-3.5">
                    <div className="w-10 h-10 rounded-xl bg-slate-200 animate-pulse shrink-0" />
                    <div className="flex-1 space-y-2">
                        <div className="h-2.5 w-20 rounded bg-slate-200 animate-pulse" />
                        <div className="h-6 w-16 rounded bg-slate-200 animate-pulse" />
                        <div className="h-2 w-28 rounded bg-slate-100 animate-pulse" />
                    </div>
                </div>
            ))}
        </div>
    );
}
