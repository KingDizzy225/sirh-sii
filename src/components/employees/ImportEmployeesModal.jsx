import React, { useState, useMemo, useRef } from 'react';
import Papa from 'papaparse';
import {
    X, Upload, FileSpreadsheet, Download, CheckCircle2,
    AlertTriangle, XCircle, Loader2, Users, Sparkles
} from 'lucide-react';
import { Button } from '../ui/button';
import { api } from '../../lib/api';

const TEMPLATE_HEADERS = [
    'Prénom', 'Nom', 'Email', 'Téléphone', 'Poste', 'Département',
    'Contrat', 'Salaire', 'Date Embauche', 'CNPS', 'Matricule'
];

const TEMPLATE_SAMPLE_ROWS = [
    ['Awa', 'Kouadio', 'awa.kouadio@sii-ci.com', '+225 07 08 11 22 33', 'Conseillère Clientèle', 'Commercial & Agences', 'CDI', '550000', '2026-01-15', 'CI-1994-001122-1', 'SII-2026-01'],
    ['Moussa', 'Diabaté', 'moussa.diabate@sii-ci.com', '+225 05 44 55 66 77', 'Technicien Fibre Optique', 'Technique & Réseaux', 'CDI', '620000', '2026-02-01', 'CI-1992-003344-8', 'SII-2026-02']
];

function extractField(row, aliases) {
    if (!row || typeof row !== 'object') return '';
    const keys = Object.keys(row);
    for (const alias of aliases) {
        if (row[alias] !== undefined && row[alias] !== null && String(row[alias]).trim() !== '') {
            return String(row[alias]).trim();
        }
        const normAlias = alias.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
        const match = keys.find(
            (k) => k.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim() === normAlias
        );
        if (match && row[match] !== undefined && row[match] !== null && String(row[match]).trim() !== '') {
            return String(row[match]).trim();
        }
    }
    return '';
}

export function ImportEmployeesModal({ open, onClose, existingEmployees = [], onImported }) {
    const fileRef = useRef(null);
    const [dragActive, setDragActive] = useState(false);
    const [fileName, setFileName] = useState('');
    const [rawRows, setRawRows] = useState([]);
    const [skipDuplicates, setSkipDuplicates] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [errorMsg, setErrorMsg] = useState('');

    const existingEmailSet = useMemo(() => {
        const s = new Set();
        existingEmployees.forEach((e) => {
            if (e?.email) s.add(String(e.email).trim().toLowerCase());
        });
        return s;
    }, [existingEmployees]);

    const analyzedRows = useMemo(() => {
        const seenInFile = new Set();
        return rawRows.map((row, idx) => {
            let firstName = extractField(row, ['firstName', 'Prénom', 'Prenom', 'prenom']);
            let lastName = extractField(row, ['lastName', 'Nom', 'nom', 'Nom de famille']);
            const fullName = extractField(row, ['Nom Complet', 'name', 'Collaborateur', 'Nom & Prénoms']);

            if ((!firstName || !lastName) && fullName) {
                const parts = fullName.split(/\s+/).filter(Boolean);
                if (!firstName && parts.length > 0) firstName = parts[0];
                if (!lastName && parts.length > 1) lastName = parts.slice(1).join(' ');
            }

            const email = extractField(row, ['email', 'Email', 'E-mail', 'Adresse Email']);
            const phone = extractField(row, ['phone', 'Téléphone', 'Telephone', 'Tel', 'Mobile']);
            const position = extractField(row, ['position', 'Poste', 'Fonction', 'Intitulé']);
            const department = extractField(row, ['department', 'Département', 'Departement', 'Service', 'Direction']);
            const salary = extractField(row, ['salary', 'baseSalary', 'Salaire', 'Salaire Brut', 'Salaire de base']);

            const issues = [];
            if (!firstName && !lastName) issues.push('Nom/Prénom manquant');
            const normEmail = email.toLowerCase();
            const isDuplicate = Boolean(normEmail && (existingEmailSet.has(normEmail) || seenInFile.has(normEmail)));
            if (normEmail) seenInFile.add(normEmail);

            let status = 'valid';
            if (issues.length > 0) status = 'error';
            else if (isDuplicate) status = 'duplicate';

            return {
                idx: idx + 1,
                raw: row,
                firstName,
                lastName,
                email,
                phone,
                position,
                department,
                salary,
                status,
                issues
            };
        });
    }, [rawRows, existingEmailSet]);

    const stats = useMemo(() => {
        const valid = analyzedRows.filter((r) => r.status === 'valid').length;
        const duplicate = analyzedRows.filter((r) => r.status === 'duplicate').length;
        const error = analyzedRows.filter((r) => r.status === 'error').length;
        return { total: analyzedRows.length, valid, duplicate, error };
    }, [analyzedRows]);

    const rowsReadyToSend = useMemo(() => {
        return analyzedRows
            .filter((r) => r.status === 'valid' || (!skipDuplicates && r.status === 'duplicate'))
            .map((r) => r.raw);
    }, [analyzedRows, skipDuplicates]);

    if (!open) return null;

    const resetState = () => {
        setFileName('');
        setRawRows([]);
        setErrorMsg('');
    };

    const handleClose = () => {
        resetState();
        onClose();
    };

    const parseFile = (file) => {
        if (!file) return;
        setErrorMsg('');
        setFileName(file.name);

        Papa.parse(file, {
            header: true,
            skipEmptyLines: 'greedy',
            delimitersToGuess: [';', ',', '\t', '|'],
            complete: (results) => {
                if (!results.data || results.data.length === 0) {
                    setErrorMsg('Le fichier est vide ou ne contient aucune ligne exploitable.');
                    setRawRows([]);
                    return;
                }
                setRawRows(results.data);
            },
            error: (err) => {
                setErrorMsg(`Lecture impossible : ${err.message}. Enregistrez votre classeur Excel en « CSV UTF-8 » avant import.`);
            }
        });
    };

    const downloadTemplate = () => {
        const lines = [
            TEMPLATE_HEADERS.join(';'),
            ...TEMPLATE_SAMPLE_ROWS.map((r) => r.join(';'))
        ];
        // BOM UTF-8 pour ouverture directe dans Excel avec accents français intacts
        const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'modele_import_salaries_SII.csv';
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    };

    const handleConfirmImport = async () => {
        if (rowsReadyToSend.length === 0) return;
        setSubmitting(true);
        setErrorMsg('');
        try {
            const res = await api.post('/employees/bulk', { employees: rowsReadyToSend });
            const soldes = res.data?.soldes?.message;
            const summary = [
                res.data?.message || `${rowsReadyToSend.length} collaborateur(s) importé(s) avec succès.`,
                soldes
            ].filter(Boolean).join(' ');
            resetState();
            onImported?.(summary);
            onClose();
        } catch (err) {
            setErrorMsg(err?.message || "Erreur lors de l'importation en base.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4"
            onClick={handleClose}
        >
            <div
                className="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden"
                onClick={(e) => e.stopPropagation()}
            >
                {/* En-tête Bleu SII avec liseré Vert SII */}
                <div className="bg-[#002B7F] text-white px-6 py-4 relative">
                    <div className="absolute top-0 inset-x-0 h-1 bg-[#008000]" />
                    <div className="flex items-center justify-between gap-4">
                        <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-white/15 border border-white/20">
                                <FileSpreadsheet size={20} />
                            </div>
                            <div>
                                <h2 className="text-base font-extrabold tracking-tight">
                                    Assistant d'Import Express Salariés (CSV / Excel)
                                </h2>
                                <p className="text-xs text-white/80">
                                    Aperçu instantané, détection automatique des doublons et contrôle des champs SII
                                </p>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleClose}
                            className="p-1.5 rounded-lg text-white/80 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                            aria-label="Fermer"
                        >
                            <X size={18} />
                        </button>
                    </div>
                </div>

                {/* Corps */}
                <div className="p-6 overflow-y-auto flex-1 space-y-5 bg-[#F8FAFC]">
                    {/* Étape 1 : Modèle & Zone de dépôt */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200 shadow-2xs">
                        <div className="text-xs text-slate-600 space-y-0.5">
                            <p className="font-bold text-slate-900 flex items-center gap-1.5">
                                <Sparkles size={14} className="text-[#008000]" />
                                Modèle Excel / CSV prêt à l'emploi (compatible séparateur `;` et `,`)
                            </p>
                            <p>Colonnes reconnues : Prénom, Nom, Email, Téléphone, Poste, Département, Contrat, Salaire, Date Embauche, CNPS, Matricule.</p>
                        </div>
                        <Button
                            type="button"
                            variant="outline"
                            onClick={downloadTemplate}
                            className="shrink-0 gap-2 rounded-xl text-xs font-bold border-[#002B7F]/30 text-[#002B7F] hover:bg-blue-50 cursor-pointer"
                        >
                            <Download size={14} /> Télécharger le modèle SII
                        </Button>
                    </div>

                    {/* Zone Drag & Drop */}
                    <div
                        onDragOver={(e) => { e.preventDefault(); setDragActive(true); }}
                        onDragLeave={() => setDragActive(false)}
                        onDrop={(e) => {
                            e.preventDefault();
                            setDragActive(false);
                            const f = e.dataTransfer.files?.[0];
                            if (f) parseFile(f);
                        }}
                        onClick={() => fileRef.current?.click()}
                        className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                            dragActive
                                ? 'border-[#008000] bg-emerald-50/70'
                                : 'border-slate-300 bg-white hover:border-[#002B7F] hover:bg-blue-50/30'
                        }`}
                    >
                        <input
                            ref={fileRef}
                            type="file"
                            accept=".csv,.txt"
                            className="hidden"
                            onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) parseFile(f);
                                e.target.value = '';
                            }}
                        />
                        <div className="mx-auto w-11 h-11 rounded-2xl bg-[#002B7F]/10 text-[#002B7F] flex items-center justify-center mb-2.5">
                            <Upload size={20} />
                        </div>
                        <p className="text-sm font-bold text-slate-800">
                            {fileName ? `Fichier chargé : ${fileName}` : 'Glissez-déposez votre fichier CSV ici ou cliquez pour parcourir'}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            Depuis Excel : Fichier → Enregistrer sous → <strong>CSV UTF-8 (délimité par des virgules)</strong>
                        </p>
                    </div>

                    {errorMsg && (
                        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
                            <XCircle size={16} className="shrink-0 text-rose-600" />
                            <span>{errorMsg}</span>
                        </div>
                    )}

                    {/* Étape 2 : Compteurs & Aperçu */}
                    {analyzedRows.length > 0 && (
                        <div className="space-y-4">
                            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                                <div className="bg-white p-3.5 rounded-xl border border-slate-200">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Lues</div>
                                    <div className="text-xl font-black text-slate-900 mt-0.5">{stats.total}</div>
                                </div>
                                <div className="bg-emerald-50/70 p-3.5 rounded-xl border border-emerald-200">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-[#008000]">Prêtes à importer</div>
                                    <div className="text-xl font-black text-[#008000] mt-0.5">{stats.valid}</div>
                                </div>
                                <div className="bg-amber-50/70 p-3.5 rounded-xl border border-amber-200">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-amber-700">Doublons email</div>
                                    <div className="text-xl font-black text-amber-700 mt-0.5">{stats.duplicate}</div>
                                </div>
                                <div className="bg-rose-50/70 p-3.5 rounded-xl border border-rose-200">
                                    <div className="text-[10px] font-bold uppercase tracking-wider text-rose-700">Incomplètes</div>
                                    <div className="text-xl font-black text-rose-700 mt-0.5">{stats.error}</div>
                                </div>
                            </div>

                            {stats.duplicate > 0 && (
                                <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 bg-amber-50/60 border border-amber-200 rounded-xl px-3.5 py-2.5 cursor-pointer">
                                    <input
                                        type="checkbox"
                                        checked={skipDuplicates}
                                        onChange={(e) => setSkipDuplicates(e.target.checked)}
                                        className="rounded border-amber-400 text-[#002B7F]"
                                    />
                                    Ignorer automatiquement les {stats.duplicate} doublon(s) déjà présent(s) dans l'annuaire SII (recommandé)
                                </label>
                            )}

                            <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
                                <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-700">
                                    <span className="flex items-center gap-1.5">
                                        <Users size={14} className="text-[#002B7F]" />
                                        Aperçu des données ({Math.min(analyzedRows.length, 50)} / {analyzedRows.length} lignes)
                                    </span>
                                    <button
                                        type="button"
                                        onClick={resetState}
                                        className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 cursor-pointer"
                                    >
                                        Changer de fichier
                                    </button>
                                </div>
                                <div className="overflow-x-auto max-h-60">
                                    <table className="w-full text-left text-xs">
                                        <thead className="bg-slate-50/80 text-[10px] uppercase tracking-wider text-slate-500 border-b border-slate-200 sticky top-0">
                                            <tr>
                                                <th className="px-3 py-2">#</th>
                                                <th className="px-3 py-2">Collaborateur</th>
                                                <th className="px-3 py-2">Email</th>
                                                <th className="px-3 py-2">Poste</th>
                                                <th className="px-3 py-2">Département</th>
                                                <th className="px-3 py-2">Statut</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {analyzedRows.slice(0, 50).map((r) => (
                                                <tr key={r.idx} className="hover:bg-slate-50/60">
                                                    <td className="px-3 py-2 font-mono text-slate-400">{r.idx}</td>
                                                    <td className="px-3 py-2 font-bold text-slate-900">
                                                        {`${r.firstName} ${r.lastName}`.trim() || '—'}
                                                    </td>
                                                    <td className="px-3 py-2 text-slate-600">{r.email || '—'}</td>
                                                    <td className="px-3 py-2 text-slate-600">{r.position || '—'}</td>
                                                    <td className="px-3 py-2 text-slate-600">{r.department || '—'}</td>
                                                    <td className="px-3 py-2">
                                                        {r.status === 'valid' && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-[#008000] border border-emerald-200">
                                                                <CheckCircle2 size={11} /> Valide
                                                            </span>
                                                        )}
                                                        {r.status === 'duplicate' && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                                                <AlertTriangle size={11} /> Doublon
                                                            </span>
                                                        )}
                                                        {r.status === 'error' && (
                                                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                                                <XCircle size={11} /> {r.issues[0]}
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}
                </div>

                {/* Pied de modale */}
                <div className="px-6 py-4 bg-white border-t border-slate-200 flex items-center justify-between gap-3">
                    <span className="text-xs text-slate-500">
                        {rowsReadyToSend.length > 0
                            ? `${rowsReadyToSend.length} collaborateur(s) seront ajoutés à votre base SII.`
                            : 'Sélectionnez un fichier CSV pour activer l’importation.'}
                    </span>
                    <div className="flex items-center gap-2.5">
                        <Button type="button" variant="outline" onClick={handleClose} className="rounded-xl text-xs font-semibold cursor-pointer">
                            Annuler
                        </Button>
                        <Button
                            type="button"
                            disabled={rowsReadyToSend.length === 0 || submitting}
                            onClick={handleConfirmImport}
                            className="gap-2 rounded-xl bg-[#008000] hover:bg-emerald-800 text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-50"
                        >
                            {submitting ? (
                                <><Loader2 size={14} className="animate-spin" /> Import en cours...</>
                            ) : (
                                <><Upload size={14} /> Importer {rowsReadyToSend.length > 0 ? `(${rowsReadyToSend.length})` : ''}</>
                            )}
                        </Button>
                    </div>
                </div>
            </div>
        </div>
    );
}
