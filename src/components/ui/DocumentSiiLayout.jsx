import React from 'react';

export const SII_LEGAL_FOOTER_LINES = [
    'SA – Siège Social : Cocody DANGA à 100m de la pharmacie de la cité Rouge face Inspection Primaire Cocody II',
    '06BP 207 Abidjan 06 - Tél : (225) 22 44 04 54 - Fax : (225) 22 44 04 81',
    "N CC : 0330532 H - Régime d'imposition : Réel Normal – centre des impôts : Cocody - RCCM : CI-AB-2002-B-274589",
    'SGBCI : N°111 483 348 08 - E-mail : sii@aviso.ci'
];

/**
 * Gabarit officiel A4 de la Société Ivoirienne d'Investissement (SII)
 * pour la prévisualisation et l'impression de tous les documents produits côté interface.
 */
export function DocumentSiiLayout({ title, subtitle, children, className = '' }) {
    return (
        <div
            className={`bg-white text-black flex flex-col justify-between min-h-[260mm] px-8 py-6 ${className}`}
            style={{ fontFamily: '"Times New Roman", Times, Georgia, serif' }}
        >
            <div>
                {/* En-tête officiel SII */}
                <header className="pb-2.5 border-b-[4px] border-[#001B6B] flex items-center gap-4">
                    <img
                        src="/logo.png"
                        alt="Logo SII"
                        className="h-12 w-auto object-contain shrink-0"
                    />
                    <h1 className="text-2xl sm:text-3xl font-normal tracking-tight text-[#001B6B] leading-none">
                        Société Ivoirienne d&apos;Investissement
                    </h1>
                </header>

                {/* Titre encadré arrondi bordure noire */}
                {title && (
                    <div className="mt-10 mb-8 flex flex-col items-center">
                        <div className="inline-block border-[3px] border-black rounded-xl px-8 py-2.5 bg-white">
                            <h2 className="text-base sm:text-lg font-bold tracking-wide uppercase text-black text-center">
                                {title}
                            </h2>
                        </div>
                        {subtitle && (
                            <p className="mt-2 text-xs italic text-slate-600 text-center">{subtitle}</p>
                        )}
                    </div>
                )}

                {/* Corps du document */}
                <div className="text-[13.5px] leading-relaxed text-black space-y-4">
                    {children}
                </div>
            </div>

            {/* Pied de page légal officiel SII */}
            <footer className="mt-12 pt-2.5 border-t-[4px] border-[#001B6B] text-center text-[10px] italic text-[#001B6B] leading-snug space-y-0.5">
                {SII_LEGAL_FOOTER_LINES.map((line) => (
                    <p key={line}>{line}</p>
                ))}
            </footer>
        </div>
    );
}

export default DocumentSiiLayout;
