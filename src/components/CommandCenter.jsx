import React, { useState, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    Search, X, User, ArrowRight, CornerDownLeft, Sparkles, Building2,
    Zap, Plus, Calendar, Banknote, Network, Printer
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useEffectif, nomDe } from '../lib/effectif.js';
import { getAllNavItems } from './layout/Sidebar';
import { prefetchRoute } from '../lib/routePrefetch';

const normalizeText = (str = '') =>
    String(str).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// Score flou (fuzzy) : correspondance exacte > sous-chaîne > sous-séquence tolérante
function fuzzyScore(haystack, query) {
    if (!query) return 1;
    if (haystack.includes(query)) return 100 - haystack.indexOf(query) * 0.1;
    let hi = 0;
    let qi = 0;
    let consecutive = 0;
    let score = 0;
    while (hi < haystack.length && qi < query.length) {
        if (haystack[hi] === query[qi]) {
            consecutive += 1;
            score += 2 + consecutive;
            qi += 1;
        } else {
            consecutive = 0;
        }
        hi += 1;
    }
    return qi === query.length ? score : 0;
}

const QUICK_ACTIONS = [
    { id: 'act-emp', title: 'Ajouter / Gérer les Collaborateurs', category: 'Action rapide › Annuaire', path: '/employees', icon: Plus, isAction: true },
    { id: 'act-leave', title: 'Poser ou valider un Congé', category: 'Action rapide › Absences', path: '/leaves', icon: Calendar, isAction: true },
    { id: 'act-pay', title: 'Lancer ou vérifier la Paie du mois', category: 'Action rapide › Paie CI', path: '/payroll', icon: Banknote, isAction: true },
    { id: 'act-org', title: 'Ouvrir l’Organigramme Complet', category: 'Action rapide › Organisation', path: '/org-chart', icon: Network, isAction: true },
    { id: 'act-print', title: 'Imprimer l’écran actuel (Format A4)', category: 'Action rapide › Document', action: () => window.print(), icon: Printer, isAction: true }
];

export function CommandCenter() {
    const [isOpen, setIsOpen] = useState(false);
    const [query, setQuery] = useState('');
    const [scope, setScope] = useState('ALL'); // 'ALL' | 'MODULES' | 'EMPLOYEES'
    const [selectedIndex, setSelectedIndex] = useState(0);
    const navigate = useNavigate();
    const inputRef = useRef(null);
    const itemRefs = useRef([]);
    const { t } = useTranslation();

    const { salaries } = useEffectif();

    // Indexation de 100% des modules de la plateforme + tous les collaborateurs
    const allItems = useMemo(() => {
        const navModules = getAllNavItems(t).map((item, idx) => ({
            id: `mod-${idx}-${item.path}`,
            title: item.name,
            category: `${item.domain} › ${item.category || 'Général'}`,
            domain: item.domain,
            path: item.path,
            icon: item.icon,
            isEmployee: false
        }));

        const empItems = (salaries || []).map((emp) => ({
            id: `emp-${emp.id}`,
            title: nomDe(emp),
            category: `Collaborateur • ${emp.department || 'Opérations SII'}`,
            domain: 'Collaborateur',
            path: `/employees/${emp.id}`,
            icon: User,
            isEmployee: true,
            data: emp
        }));

        return [...QUICK_ACTIONS, ...navModules, ...empItems];
    }, [t, salaries]);

    useEffect(() => {
        const handleKeyDown = (e) => {
            if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
                e.preventDefault();
                setIsOpen((prev) => !prev);
            }
            if (e.key === 'Escape') {
                setIsOpen(false);
            }
        };

        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    useEffect(() => {
        if (isOpen) {
            setQuery('');
            setScope('ALL');
            setSelectedIndex(0);
            setTimeout(() => inputRef.current?.focus(), 60);
        }
    }, [isOpen]);

    const filteredItems = useMemo(() => {
        const scoped = scope === 'MODULES'
            ? allItems.filter((i) => !i.isEmployee && !i.isAction)
            : scope === 'EMPLOYEES'
            ? allItems.filter((i) => i.isEmployee)
            : allItems;
        const q = normalizeText(query.trim());
        if (!q) return scoped.slice(0, 18);
        return scoped
            .map((item) => {
                const titleNorm = normalizeText(item.title);
                const hay = normalizeText(
                    `${item.title} ${item.category} ${item.path || ''} ${item.data?.department || ''} ${item.data?.positionTitle || ''} ${item.data?.email || ''}`
                );
                const s = Math.max(fuzzyScore(titleNorm, q) * 1.5, fuzzyScore(hay, q));
                return { item, score: s };
            })
            .filter((x) => x.score > 0)
            .sort((a, b) => b.score - a.score)
            .slice(0, 30)
            .map((x) => x.item);
    }, [allItems, query, scope]);

    useEffect(() => {
        setSelectedIndex(0);
    }, [query, scope]);

    useEffect(() => {
        if (!isOpen) return;
        const activeItem = filteredItems[selectedIndex];
        if (activeItem?.path) prefetchRoute(activeItem.path);
        itemRefs.current[selectedIndex]?.scrollIntoView({ block: 'nearest' });
    }, [selectedIndex, filteredItems, isOpen]);

    const handleSelect = (item) => {
        if (!item) return;
        setIsOpen(false);
        if (typeof item.action === 'function') {
            setTimeout(() => item.action(), 80);
            return;
        }
        if (item.path) navigate(item.path);
    };

    const onKeyDown = (e) => {
        if (e.key === 'Tab') {
            e.preventDefault();
            const order = ['ALL', 'MODULES', 'EMPLOYEES'];
            setScope((prev) => order[(order.indexOf(prev) + 1) % order.length]);
            return;
        }
        if (!filteredItems.length) return;
        if (e.key === 'ArrowDown') {
            e.preventDefault();
            setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
        } else if (e.key === 'Enter') {
            e.preventDefault();
            handleSelect(filteredItems[selectedIndex]);
        }
    };

    return (
        <AnimatePresence>
            {isOpen && (
                <div className="fixed inset-0 z-[9999] flex items-start justify-center pt-[10vh] px-4">
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        onClick={() => setIsOpen(false)}
                        className="absolute inset-0 bg-slate-900/55 backdrop-blur-sm"
                    />

                    <motion.div
                        initial={{ opacity: 0, scale: 0.96, y: -12 }}
                        animate={{ opacity: 1, scale: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.96, y: -12 }}
                        className="relative w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[75vh]"
                    >
                        {/* Barre de recherche universelle */}
                        <div className="flex items-center px-5 py-4 border-b border-slate-100 gap-3 bg-white">
                            <div className="p-2 bg-blue-50 text-[#002B7F] rounded-xl">
                                <Search size={18} />
                            </div>
                            <input
                                ref={inputRef}
                                type="text"
                                placeholder="Rechercher un module RH (Paie, Organigramme, Bradford, STC...) ou un salarié..."
                                className="flex-1 bg-transparent border-none outline-none text-sm text-slate-900 placeholder-slate-400 font-medium"
                                value={query}
                                onChange={(e) => setQuery(e.target.value)}
                                onKeyDown={onKeyDown}
                            />
                            {query && (
                                <button onClick={() => setQuery('')} className="text-slate-400 hover:text-slate-700 p-1">
                                    <X size={16} />
                                </button>
                            )}
                            <button
                                onClick={() => setIsOpen(false)}
                                className="px-2 py-1 text-[10px] font-bold text-slate-500 bg-slate-100 rounded-md border border-slate-200 hover:bg-slate-200"
                            >
                                ESC
                            </button>
                        </div>

                        {/* Onglets de filtre rapide (Tab) */}
                        <div className="flex items-center justify-between px-4 py-2 bg-slate-50/70 border-b border-slate-100">
                            <div className="flex items-center gap-1.5">
                                {[
                                    { id: 'ALL', label: 'Tout' },
                                    { id: 'MODULES', label: 'Modules RH' },
                                    { id: 'EMPLOYEES', label: 'Collaborateurs' }
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        onClick={() => setScope(tab.id)}
                                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-colors ${
                                            scope === tab.id
                                                ? 'bg-[#002B7F] text-white shadow-xs'
                                                : 'text-slate-600 hover:bg-slate-200/60'
                                        }`}
                                    >
                                        {tab.label}
                                    </button>
                                ))}
                            </div>
                            <span className="hidden sm:inline text-[10px] text-slate-400 font-medium">
                                <kbd className="px-1 py-0.5 bg-white border border-slate-200 rounded font-mono text-[9px] mr-1">TAB</kbd>
                                Changer de filtre
                            </span>
                        </div>

                        {/* Résultats */}
                        <div className="overflow-y-auto p-2 flex-1 divide-y divide-slate-50">
                            {filteredItems.length === 0 ? (
                                <div className="py-12 text-center text-xs text-slate-400 space-y-1">
                                    <Sparkles className="w-6 h-6 mx-auto text-slate-300" />
                                    <p className="font-semibold text-slate-600">Aucun résultat pour « {query} »</p>
                                    <p>Essayez un autre mot-clé (ex : Organigramme, Paie, Congés, Bradford, PIP...)</p>
                                </div>
                            ) : (
                                filteredItems.map((item, index) => {
                                    const isSelected = index === selectedIndex;
                                    const IconComp = item.icon || Building2;
                                    return (
                                        <button
                                            key={item.id}
                                            ref={(el) => { itemRefs.current[index] = el; }}
                                            type="button"
                                            onMouseEnter={() => {
                                                setSelectedIndex(index);
                                                prefetchRoute(item.path);
                                            }}
                                            onClick={() => handleSelect(item)}
                                            className={`w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left transition-all ${
                                                isSelected
                                                    ? 'bg-[#002B7F] text-white shadow-xs'
                                                    : 'text-slate-700 hover:bg-slate-50'
                                            }`}
                                        >
                                            <div className="flex items-center gap-3 min-w-0">
                                                <div className={`p-2 rounded-lg shrink-0 ${
                                                    isSelected
                                                        ? 'bg-white/15 text-white'
                                                        : item.isEmployee
                                                        ? 'bg-emerald-50 text-[#008000]'
                                                        : 'bg-blue-50 text-[#002B7F]'
                                                }`}>
                                                    <IconComp size={15} />
                                                </div>
                                                <div className="min-w-0">
                                                    <div className={`text-xs font-bold truncate ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                                                        {item.title}
                                                    </div>
                                                    <div className={`text-[11px] truncate ${isSelected ? 'text-blue-100' : 'text-slate-500'}`}>
                                                        {item.category}
                                                    </div>
                                                </div>
                                            </div>
                                            <ArrowRight size={14} className={`shrink-0 ${isSelected ? 'text-white' : 'text-slate-300'}`} />
                                        </button>
                                    );
                                })
                            )}
                        </div>

                        {/* Pied de palette */}
                        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                            <div className="flex items-center gap-3">
                                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px]">↑↓</kbd> Naviguer</span>
                                <span className="flex items-center gap-1"><kbd className="px-1.5 py-0.5 bg-white border border-slate-200 rounded font-mono text-[10px]"><CornerDownLeft size={10} className="inline" /></kbd> Ouvrir</span>
                            </div>
                            <span className="font-semibold text-[#002B7F]">
                                {allItems.length} accès indexés (Modules & Salariés)
                            </span>
                        </div>
                    </motion.div>
                </div>
            )}
        </AnimatePresence>
    );
}
export default CommandCenter;
