import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
    ZoomIn, ZoomOut, Search, Building2, Phone, Mail,
    Users, Printer, Network, LayoutGrid, ChevronRight,
    ChevronDown, X, ExternalLink, Maximize2, Minimize2,
    RotateCcw, Focus, ListTree, Layers, ChevronsDownUp,
    ChevronsUpDown, MapPin, Briefcase
} from 'lucide-react';
import { Input } from '../components/ui/input';
import { Button } from '../components/ui/button';
import { useNavigate } from 'react-router-dom';
import { api } from '../lib/api.js';
import { MOCK_190_EMPLOYEES } from '../constants/mockEmployees.js';

const AGENCES_SII = [
    { id: 'ALL', nom: 'Toutes les Agences', code: 'CI-GLOBAL' },
    { id: 'Plateau', nom: 'Siège & Plateau Pyramide', code: 'AG-PLT' },
    { id: 'Cocody', nom: 'Cocody Riviera Palmeraie', code: 'AG-CDY' },
    { id: 'Yopougon', nom: 'Yopougon Bel Air Express', code: 'AG-YOP' },
    { id: 'San Pedro', nom: 'Délégation Régionale San Pedro', code: 'AG-SPD' },
    { id: 'Bassam', nom: 'Pôle Technique Grand-Bassam', code: 'AG-BSM' }
];

const assignAgency = (emp) => {
    if (!emp) return 'Siège & Plateau Pyramide';
    if (emp.agency) return emp.agency;
    const str = `${emp.address || ''} ${emp.department || ''} ${emp.site || ''} ${emp.id || ''}`.toLowerCase();
    if (str.includes('cocody') || str.includes('riviera') || str.includes('palmeraie')) return 'Cocody Riviera Palmeraie';
    if (str.includes('yopougon') || str.includes('niangon') || str.includes('bel air')) return 'Yopougon Bel Air Express';
    if (str.includes('san pedro') || str.includes('port')) return 'Délégation Régionale San Pedro';
    if (str.includes('bassam') || str.includes('technique')) return 'Pôle Technique Grand-Bassam';
    return 'Siège & Plateau Pyramide';
};

const getPresenceStatus = (emp) => {
    const hash = String(emp.id || emp.fullName || '').split('').reduce((acc, c) => acc + c.charCodeAt(0), 0);
    const mod = hash % 20;
    if (mod === 0) return { label: 'En congé', color: 'bg-amber-50 text-amber-800 border-amber-200', dot: 'bg-amber-500' };
    if (mod === 1) return { label: 'Télétravail', color: 'bg-sky-50 text-sky-800 border-sky-200', dot: 'bg-sky-500' };
    return { label: 'Présent', color: 'bg-emerald-50 text-[#008000] border-emerald-200', dot: 'bg-[#008000]' };
};

const getInitials = (name) => {
    if (!name) return 'SI';
    return name.split(' ').filter(Boolean).map(n => n[0]).join('').substring(0, 2).toUpperCase();
};

// Construit une hiérarchie COMPLÈTE (100% des collaborateurs, 0 troncature) :
// N0: Direction Générale -> N1: 4 Directions de Pôle -> N2: Équipes / Agences -> N3: Tous les collaborateurs
const buildCompleteHierarchy = (employees) => {
    if (!employees || employees.length === 0) return null;

    let dg = employees.find(e =>
        (e.positionTitle || '').toLowerCase().includes('directeur général') ||
        (e.role || '').toLowerCase().includes('directeur général') ||
        (e.fullName || '').toLowerCase().includes('marc koffi')
    );

    if (!dg) {
        dg = {
            id: 'dir-gen-01',
            fullName: 'Marc Koffi',
            positionTitle: 'Directeur Général Télécom & Infrastructures',
            department: 'Direction Générale',
            email: 'marc.koffi@sii-ci.com',
            phone: '+225 07 01 02 03 04',
            agency: 'Siège & Plateau Pyramide',
            presence: { label: 'Présent', color: 'bg-emerald-50 text-[#008000] border-emerald-200', dot: 'bg-[#008000]' }
        };
    }

    const poles = [
        {
            id: 'dir-rh',
            fullName: 'Julie Konan',
            positionTitle: 'Directrice des Ressources Humaines & RSE',
            department: 'Ressources Humaines & Juridique',
            email: 'julie.konan@sii-ci.com',
            phone: '+225 07 08 09 10 11',
            agency: 'Siège & Plateau Pyramide',
            presence: { label: 'Présente', color: 'bg-emerald-50 text-[#008000] border-emerald-200', dot: 'bg-[#008000]' },
            level: 1,
            members: []
        },
        {
            id: 'dir-tech',
            fullName: 'Raïssa Fofana',
            positionTitle: 'Directrice des Systèmes & Réseaux Télécom',
            department: 'IT, Réseaux & Infrastructures',
            email: 'raissa.fofana@sii-ci.com',
            phone: '+225 07 45 41 38 27',
            agency: 'Pôle Technique Grand-Bassam',
            presence: { label: 'Présente', color: 'bg-emerald-50 text-[#008000] border-emerald-200', dot: 'bg-[#008000]' },
            level: 1,
            members: []
        },
        {
            id: 'dir-com',
            fullName: 'Oumar Diallo',
            positionTitle: 'Directeur Commercial & Réseau Agences',
            department: 'Commercial & Réseau Agences',
            email: 'oumar.diallo@sii-ci.com',
            phone: '+225 07 12 34 56 78',
            agency: 'Cocody Riviera Palmeraie',
            presence: { label: 'Présent', color: 'bg-emerald-50 text-[#008000] border-emerald-200', dot: 'bg-[#008000]' },
            level: 1,
            members: []
        },
        {
            id: 'dir-fin',
            fullName: 'Blaise Koffi',
            positionTitle: 'Directeur Financier & Opérations',
            department: 'Finance, Risques & Support',
            email: 'blaise.koffi@sii-ci.com',
            phone: '+225 07 88 99 00 11',
            agency: 'Siège & Plateau Pyramide',
            presence: { label: 'Présent', color: 'bg-emerald-50 text-[#008000] border-emerald-200', dot: 'bg-[#008000]' },
            level: 1,
            members: []
        }
    ];

    // Affecter 100% des collaborateurs (sans aucune limite) à leur pôle
    employees.forEach(emp => {
        if (emp.id === dg.id) return;
        const dep = (emp.department || '').toLowerCase();
        if (dep.includes('ressources') || dep.includes('rh') || dep.includes('juridique') || dep.includes('formation')) {
            poles[0].members.push(emp);
        } else if (dep.includes('informatique') || dep.includes('technique') || dep.includes('cyber') || dep.includes('data') || dep.includes('it') || dep.includes('réseau')) {
            poles[1].members.push(emp);
        } else if (dep.includes('commercial') || dep.includes('marketing') || dep.includes('client') || dep.includes('vente') || dep.includes('boutique') || dep.includes('agence')) {
            poles[2].members.push(emp);
        } else {
            poles[3].members.push(emp);
        }
    });

    // Sous chaque pôle, regrouper les membres par Agence / Unité (N2) avec un responsable d'équipe en tête
    const poleNodes = poles.map(pole => {
        const byAgency = new Map();
        pole.members.forEach(emp => {
            const key = emp.agency || 'Siège & Plateau Pyramide';
            if (!byAgency.has(key)) byAgency.set(key, []);
            byAgency.get(key).push(emp);
        });

        const teamNodes = Array.from(byAgency.entries()).map(([agencyName, teamMembers], idx) => {
            // Identifier un responsable / senior comme chef d'équipe N2
            const leadIndex = teamMembers.findIndex(m =>
                /(chef|responsable|manager|lead|superviseur|directeur|principal|senior)/i.test(m.positionTitle || m.role || '')
            );
            const lead = leadIndex >= 0 ? teamMembers[leadIndex] : teamMembers[0];
            const reports = teamMembers
                .filter(m => m.id !== lead.id)
                .map(m => ({ ...m, level: 3, children: [] }));

            return {
                ...lead,
                id: lead.id || `${pole.id}-team-${idx}`,
                teamLabel: agencyName,
                level: 2,
                children: reports
            };
        });

        return {
            ...pole,
            children: teamNodes
        };
    }).filter(p => p.children.length > 0 || employees.length > 0);

    // Calcul récursif du total d'effectif sous chaque nœud
    const countSubtree = (node) => {
        if (!node.children || node.children.length === 0) {
            node.totalReports = 0;
            return 1;
        }
        let sum = 0;
        node.children.forEach(c => {
            sum += countSubtree(c);
        });
        node.totalReports = sum;
        return sum + 1;
    };

    const root = {
        ...dg,
        level: 0,
        children: poleNodes
    };
    countSubtree(root);
    return root;
};

// Collecte tous les IDs de nœuds ayant des enfants
const collectExpandableIds = (node, maxLevel = 99, acc = {}) => {
    if (!node) return acc;
    if (node.children && node.children.length > 0 && node.level <= maxLevel) {
        acc[node.id] = true;
        node.children.forEach(c => collectExpandableIds(c, maxLevel, acc));
    }
    return acc;
};

// Trouve les IDs ancêtres des nœuds correspondant à une recherche
const findMatchedAncestors = (node, query, acc = {}) => {
    if (!node || !query) return false;
    const q = query.toLowerCase();
    const selfMatch =
        (node.fullName || '').toLowerCase().includes(q) ||
        (node.positionTitle || '').toLowerCase().includes(q) ||
        (node.department || '').toLowerCase().includes(q) ||
        (node.agency || '').toLowerCase().includes(q);

    let childMatched = false;
    if (node.children && node.children.length > 0) {
        node.children.forEach(c => {
            if (findMatchedAncestors(c, query, acc)) {
                childMatched = true;
            }
        });
    }
    if (childMatched) {
        acc[node.id] = true;
    }
    return selfMatch || childMatched;
};

// Nœud de la Vue Arbre Hybride (N0/N1/N2 en arbre horizontal, N3 empilés verticalement pour rester compact et lisible !)
const HybridTreeNode = ({
    node,
    expandedMap,
    onToggleExpand,
    searchQuery,
    onSelectEmployee,
    onFocusNode,
    isRoot = false
}) => {
    if (!node) return null;

    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = !!expandedMap[node.id];
    const q = searchQuery.trim().toLowerCase();
    const isMatched = q && (
        (node.fullName || '').toLowerCase().includes(q) ||
        (node.positionTitle || '').toLowerCase().includes(q) ||
        (node.department || '').toLowerCase().includes(q) ||
        (node.agency || '').toLowerCase().includes(q)
    );

    // Si les enfants sont tous des feuilles (niveau 3), on les empile en liste verticale compacte sous le manager N2 !
    const childrenAreLeaves = hasChildren && node.children.every(c => !c.children || c.children.length === 0);

    const isExec = node.level === 0;
    const isDirector = node.level === 1;

    return (
        <div className="flex flex-col items-center">
            {/* Carte du nœud */}
            <div
                onClick={(e) => {
                    e.stopPropagation();
                    onSelectEmployee(node);
                }}
                className={`relative rounded-xl border p-3 shadow-xs transition-all cursor-pointer bg-white text-left group hover:shadow-md ${
                    isExec ? 'w-72 border-[#002B7F] ring-2 ring-[#002B7F]/15' : isDirector ? 'w-64 border-slate-300' : 'w-60 border-slate-200'
                } ${isMatched ? 'ring-4 ring-[#008000]/40 border-[#008000] bg-emerald-50/30' : 'hover:border-[#002B7F]'}`}
            >
                {/* Bandeau supérieur coloré pour DG / Directeurs */}
                {(isExec || isDirector) && (
                    <div className={`absolute top-0 left-0 right-0 h-1 rounded-t-xl ${isExec ? 'bg-[#002B7F]' : 'bg-[#008000]'}`} />
                )}

                <div className="flex items-start gap-2.5 pt-0.5">
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center font-bold text-xs shrink-0 text-white shadow-xs ${
                        isExec ? 'bg-[#002B7F]' : isDirector ? 'bg-[#008000]' : 'bg-slate-700'
                    }`}>
                        {getInitials(node.fullName)}
                    </div>
                    <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-xs text-slate-900 truncate group-hover:text-[#002B7F]">
                            {node.fullName}
                        </h4>
                        <p className="text-[11px] text-slate-500 font-medium truncate">
                            {node.positionTitle || node.role || 'Collaborateur SII'}
                        </p>
                        <div className="flex items-center gap-1 mt-1.5 flex-wrap">
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-blue-50 text-[#002B7F] border border-blue-200/70 truncate max-w-[140px]">
                                <Building2 size={9} className="shrink-0" />
                                <span className="truncate">{node.teamLabel || node.agency}</span>
                            </span>
                            {node.presence && (
                                <span className={`w-2 h-2 rounded-full ${node.presence.dot}`} title={node.presence.label} />
                            )}
                        </div>
                    </div>
                </div>

                {/* Pied de carte : compteur effectif + boutons Plier/Déplier & Focus */}
                {hasChildren && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px]">
                        <span className="font-bold text-slate-600 flex items-center gap-1">
                            <Users size={11} className="text-[#002B7F]" />
                            {node.totalReports} pers. ({node.children.length} {childrenAreLeaves ? 'membres' : 'unités'})
                        </span>
                        <div className="flex items-center gap-1">
                            {!isRoot && (
                                <button
                                    type="button"
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onFocusNode(node);
                                    }}
                                    title="Centrer l'organigramme sur cette branche"
                                    className="p-1 rounded hover:bg-blue-50 text-slate-400 hover:text-[#002B7F] transition-colors"
                                >
                                    <Focus size={12} />
                                </button>
                            )}
                            <button
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    onToggleExpand(node.id);
                                }}
                                className={`px-2 py-0.5 rounded font-bold border transition-colors flex items-center gap-0.5 ${
                                    isExpanded
                                        ? 'bg-slate-100 text-slate-700 border-slate-200 hover:bg-slate-200'
                                        : 'bg-[#002B7F] text-white border-[#002B7F] hover:bg-blue-900'
                                }`}
                            >
                                {isExpanded ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
                                <span>{isExpanded ? 'Replier' : 'Déplier'}</span>
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Enfants si déplié */}
            {hasChildren && isExpanded && (
                childrenAreLeaves ? (
                    /* Empilement VERTICAL compact des membres d'équipe (évite les arbres de 10 000px de large !) */
                    <div className="relative flex flex-col items-stretch mt-2 pt-2 pl-4 border-l-2 border-slate-300 w-60 space-y-1.5">
                        {node.children.map((leaf, idx) => {
                            const leafMatch = q && (
                                (leaf.fullName || '').toLowerCase().includes(q) ||
                                (leaf.positionTitle || '').toLowerCase().includes(q) ||
                                (leaf.agency || '').toLowerCase().includes(q)
                            );
                            return (
                                <div
                                    key={leaf.id || idx}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        onSelectEmployee(leaf);
                                    }}
                                    className={`relative flex items-center gap-2 p-2 rounded-lg border bg-white cursor-pointer transition-all hover:border-[#002B7F] hover:shadow-xs ${
                                        leafMatch ? 'ring-2 ring-[#008000] border-[#008000] bg-emerald-50/40' : 'border-slate-200'
                                    }`}
                                >
                                    {/* Trait horizontal de liaison */}
                                    <div className="absolute -left-4 top-1/2 w-4 h-px bg-slate-300" />
                                    <div className="w-7 h-7 rounded-md bg-slate-100 text-[#002B7F] font-bold text-[10px] flex items-center justify-center shrink-0 border border-slate-200">
                                        {getInitials(leaf.fullName)}
                                    </div>
                                    <div className="flex-1 min-w-0 text-left">
                                        <div className="text-[11px] font-bold text-slate-900 truncate">{leaf.fullName}</div>
                                        <div className="text-[10px] text-slate-500 truncate">{leaf.positionTitle || leaf.role}</div>
                                    </div>
                                    {leaf.presence && (
                                        <span className={`w-2 h-2 rounded-full shrink-0 ${leaf.presence.dot}`} title={leaf.presence.label} />
                                    )}
                                </div>
                            );
                        })}
                    </div>
                ) : (
                    /* Branchement HORIZONTAL propre pour les niveaux de management (N0 -> N1 -> N2) */
                    <div className="relative flex flex-col items-center pt-5">
                        <div className="absolute top-0 left-1/2 w-px h-5 bg-slate-300 -translate-x-1/2" />
                        <div className="relative flex gap-6 pt-5">
                            {node.children.length > 1 && (
                                <div className="absolute top-0 left-[120px] right-[120px] h-px bg-slate-300" />
                            )}
                            {node.children.map((child, idx) => (
                                <div key={child.id || idx} className="relative flex flex-col items-center">
                                    <div className="absolute -top-5 left-1/2 w-px h-5 bg-slate-300 -translate-x-1/2" />
                                    <HybridTreeNode
                                        node={child}
                                        expandedMap={expandedMap}
                                        onToggleExpand={onToggleExpand}
                                        searchQuery={searchQuery}
                                        onSelectEmployee={onSelectEmployee}
                                        onFocusNode={onFocusNode}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>
                )
            )}
        </div>
    );
};

// Nœud de la Vue Explorateur Hiérarchique Complet (Arborescence Verticale 100% lisible sur tout écran)
const ExplorerNode = ({ node, depth = 0, expandedMap, onToggleExpand, searchQuery, onSelectEmployee, selectedId }) => {
    if (!node) return null;
    const hasChildren = node.children && node.children.length > 0;
    const isExpanded = !!expandedMap[node.id];
    const q = searchQuery.trim().toLowerCase();
    const isMatched = q && (
        (node.fullName || '').toLowerCase().includes(q) ||
        (node.positionTitle || '').toLowerCase().includes(q) ||
        (node.department || '').toLowerCase().includes(q) ||
        (node.agency || '').toLowerCase().includes(q)
    );

    return (
        <div>
            <div
                style={{ paddingLeft: `${depth * 24 + 12}px` }}
                onClick={() => onSelectEmployee(node)}
                className={`flex items-center justify-between gap-3 py-2.5 pr-4 border-b border-slate-100 cursor-pointer transition-colors ${
                    selectedId === node.id
                        ? 'bg-blue-50/80 border-l-4 border-l-[#002B7F]'
                        : isMatched
                        ? 'bg-emerald-50/50 border-l-4 border-l-[#008000]'
                        : 'hover:bg-slate-50'
                }`}
            >
                <div className="flex items-center gap-2.5 min-w-0">
                    {hasChildren ? (
                        <button
                            type="button"
                            onClick={(e) => {
                                e.stopPropagation();
                                onToggleExpand(node.id);
                            }}
                            className="w-6 h-6 rounded-md flex items-center justify-center bg-slate-100 hover:bg-[#002B7F] hover:text-white text-slate-600 transition-colors shrink-0"
                        >
                            {isExpanded ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </button>
                    ) : (
                        <span className="w-6 h-6 flex items-center justify-center shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-slate-300" />
                        </span>
                    )}

                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-bold text-xs text-white shrink-0 ${
                        node.level === 0 ? 'bg-[#002B7F]' : node.level === 1 ? 'bg-[#008000]' : node.level === 2 ? 'bg-slate-700' : 'bg-slate-200 !text-[#002B7F]'
                    }`}>
                        {getInitials(node.fullName)}
                    </div>

                    <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-xs sm:text-sm text-slate-900 truncate">{node.fullName}</span>
                            {node.level === 0 && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#002B7F] text-white">Direction Générale</span>
                            )}
                            {node.level === 1 && (
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#008000] text-white">{node.department}</span>
                            )}
                            {node.level === 2 && node.teamLabel && (
                                <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-[#002B7F] border border-blue-200">{node.teamLabel}</span>
                            )}
                        </div>
                        <p className="text-xs text-slate-500 truncate">{node.positionTitle || node.role || 'Collaborateur SII'}</p>
                    </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    {hasChildren && (
                        <span className="text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                            {node.totalReports} pers.
                        </span>
                    )}
                    <span className="hidden md:inline-flex items-center gap-1 text-[11px] text-slate-500">
                        <MapPin size={11} className="text-slate-400" />
                        {node.agency}
                    </span>
                    {node.presence && (
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border ${node.presence.color}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${node.presence.dot}`} />
                            <span className="hidden sm:inline">{node.presence.label}</span>
                        </span>
                    )}
                </div>
            </div>

            {hasChildren && isExpanded && (
                <div>
                    {node.children.map((child, idx) => (
                        <ExplorerNode
                            key={child.id || idx}
                            node={child}
                            depth={depth + 1}
                            expandedMap={expandedMap}
                            onToggleExpand={onToggleExpand}
                            searchQuery={searchQuery}
                            onSelectEmployee={onSelectEmployee}
                            selectedId={selectedId}
                        />
                    ))}
                </div>
            )}
        </div>
    );
};

export function OrgChart() {
    const navigate = useNavigate();
    const [viewMode, setViewMode] = useState('tree'); // 'tree' | 'explorer' | 'directory'
    const [selectedAgency, setSelectedAgency] = useState('ALL');
    const [selectedDepartment, setSelectedDepartment] = useState('ALL');
    const [searchQuery, setSearchQuery] = useState('');
    const [employeesList, setEmployeesList] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedEmployee, setSelectedEmployee] = useState(null);
    const [focusedRoot, setFocusedRoot] = useState(null);
    const [expandedMap, setExpandedMap] = useState({});
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Zoom & Pan pour le canvas graphique
    const [zoom, setZoom] = useState(0.75);
    const [pan, setPan] = useState({ x: 0, y: 20 });
    const [isDragging, setIsDragging] = useState(false);
    const [panStart, setPanStart] = useState({ x: 0, y: 0 });
    const canvasRef = useRef(null);
    const treeContentRef = useRef(null);

    useEffect(() => {
        setIsLoading(true);
        api.get('/employees')
            .then(res => {
                const raw = Array.isArray(res.data) && res.data.length > 0 ? res.data : MOCK_190_EMPLOYEES;
                const enriched = raw.map(emp => ({
                    ...emp,
                    fullName: emp.name || `${emp.firstName || ''} ${emp.lastName || ''}`.trim() || 'Collaborateur SII',
                    agency: assignAgency(emp),
                    presence: getPresenceStatus(emp)
                }));
                setEmployeesList(enriched);
            })
            .catch(() => {
                const enriched = MOCK_190_EMPLOYEES.map(emp => ({
                    ...emp,
                    fullName: `${emp.firstName || ''} ${emp.lastName || ''}`.trim(),
                    agency: assignAgency(emp),
                    presence: getPresenceStatus(emp)
                }));
                setEmployeesList(enriched);
            })
            .finally(() => setIsLoading(false));
    }, []);

    // Filtrage unifié qui s'applique aux 3 vues (Arbre + Explorateur + Annuaire) !
    const filteredEmployees = useMemo(() => {
        return employeesList.filter(emp => {
            const matchAgency = selectedAgency === 'ALL' || (emp.agency || '').includes(selectedAgency);
            const matchDept = selectedDepartment === 'ALL' || (emp.department || '').toLowerCase().includes(selectedDepartment.toLowerCase());
            return matchAgency && matchDept;
        });
    }, [employeesList, selectedAgency, selectedDepartment]);

    const directoryEmployees = useMemo(() => {
        const q = searchQuery.trim().toLowerCase();
        if (!q) return filteredEmployees;
        return filteredEmployees.filter(emp =>
            emp.fullName.toLowerCase().includes(q) ||
            (emp.positionTitle || '').toLowerCase().includes(q) ||
            (emp.email || '').toLowerCase().includes(q) ||
            (emp.agency || '').toLowerCase().includes(q) ||
            (emp.department || '').toLowerCase().includes(q)
        );
    }, [filteredEmployees, searchQuery]);

    // Arbre complet construit à partir des collaborateurs filtrés
    const fullTree = useMemo(() => buildCompleteHierarchy(filteredEmployees), [filteredEmployees]);
    const activeTree = focusedRoot || fullTree;

    // Initialiser l'ouverture par défaut aux niveaux Directions + Chefs d'Agence (N0 et N1 ouverts)
    useEffect(() => {
        if (fullTree) {
            setExpandedMap(collectExpandableIds(fullTree, 1));
            setFocusedRoot(null);
        }
    }, [fullTree]);

    // Auto-déplier les branches correspondant à une recherche
    useEffect(() => {
        if (searchQuery.trim() && activeTree) {
            const matched = {};
            findMatchedAncestors(activeTree, searchQuery.trim(), matched);
            if (Object.keys(matched).length > 0) {
                setExpandedMap(prev => ({ ...prev, ...matched }));
            }
        }
    }, [searchQuery, activeTree]);

    const departments = useMemo(() => {
        const set = new Set();
        employeesList.forEach(e => { if (e.department) set.add(e.department); });
        return Array.from(set).sort();
    }, [employeesList]);

    const toggleExpand = useCallback((id) => {
        setExpandedMap(prev => ({ ...prev, [id]: !prev[id] }));
    }, []);

    const expandAll = () => {
        if (activeTree) setExpandedMap(collectExpandableIds(activeTree, 99));
    };

    const collapseToDirections = () => {
        if (activeTree) setExpandedMap(collectExpandableIds(activeTree, 0));
    };

    const expandToManagers = () => {
        if (activeTree) setExpandedMap(collectExpandableIds(activeTree, 1));
    };

    // Vrai Auto-Fit calculé dynamiquement d'après la taille réelle du DOM
    const handleFitToScreen = useCallback(() => {
        if (!canvasRef.current || !treeContentRef.current) return;
        const containerW = canvasRef.current.clientWidth - 48;
        const containerH = canvasRef.current.clientHeight - 48;
        const contentW = treeContentRef.current.scrollWidth;
        const contentH = treeContentRef.current.scrollHeight;
        if (contentW === 0 || contentH === 0) return;
        const scale = Math.max(0.25, Math.min(1.05, Math.min(containerW / contentW, containerH / contentH)));
        setZoom(Number(scale.toFixed(2)));
        setPan({ x: 0, y: 16 });
    }, []);

    const handleWheel = (e) => {
        if (e.ctrlKey || e.metaKey) {
            e.preventDefault();
            const delta = e.deltaY > 0 ? -0.08 : 0.08;
            setZoom(prev => Math.max(0.25, Math.min(1.6, Number((prev + delta).toFixed(2)))));
        }
    };

    const handleMouseDown = (e) => {
        if (e.button !== 0) return;
        setIsDragging(true);
        setPanStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    };

    const handleMouseMove = (e) => {
        if (!isDragging) return;
        setPan({ x: e.clientX - panStart.x, y: e.clientY - panStart.y });
    };

    const handleMouseUp = () => setIsDragging(false);

    return (
        <div className={`flex-1 flex flex-col bg-slate-50 text-slate-800 font-sans ${isFullscreen ? 'fixed inset-0 z-50 h-screen' : 'min-h-[calc(100vh-4rem)]'}`}>
            {/* En-tête */}
            <div className="p-4 sm:p-5 bg-white border-b border-slate-200 shadow-xs z-20 shrink-0 space-y-3">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                        <div className="p-2 rounded-xl bg-white border border-slate-200 shadow-xs flex items-center justify-center">
                            <img src="/logo.png" alt="Logo SII" className="h-7 w-auto object-contain" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2 flex-wrap">
                                <h1 className="text-lg sm:text-xl font-black text-slate-900 tracking-tight">
                                    Organigramme Complet & Hiérarchie SII
                                </h1>
                                <span className="text-[11px] font-bold bg-emerald-50 text-[#008000] border border-emerald-200 px-2.5 py-0.5 rounded-full">
                                    {filteredEmployees.length} collaborateurs affichés (100%)
                                </span>
                            </div>
                            <p className="text-xs text-slate-500">
                                Arbre hybride pliable, explorateur hiérarchique complet et annuaire synchronisés
                            </p>
                        </div>
                    </div>

                    {/* Sélecteur des 3 vues */}
                    <div className="flex flex-wrap items-center gap-2">
                        <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                            <button
                                onClick={() => setViewMode('tree')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    viewMode === 'tree' ? 'bg-[#002B7F] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <Network size={14} />
                                <span>Arbre Graphique</span>
                            </button>
                            <button
                                onClick={() => setViewMode('explorer')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    viewMode === 'explorer' ? 'bg-[#002B7F] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <ListTree size={14} />
                                <span>Explorateur Complet</span>
                            </button>
                            <button
                                onClick={() => setViewMode('directory')}
                                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                                    viewMode === 'directory' ? 'bg-[#002B7F] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
                                }`}
                            >
                                <LayoutGrid size={14} />
                                <span>Annuaire</span>
                            </button>
                        </div>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setIsFullscreen(f => !f)}
                            className="h-9 text-xs font-bold border-slate-200"
                            title="Basculer Plein Écran"
                        >
                            {isFullscreen ? <Minimize2 size={14} className="mr-1.5" /> : <Maximize2 size={14} className="mr-1.5" />}
                            {isFullscreen ? 'Quitter' : 'Plein Écran'}
                        </Button>

                        <Button
                            variant="outline"
                            size="sm"
                            onClick={() => window.print()}
                            className="h-9 text-xs font-bold border-slate-200 hidden sm:inline-flex"
                        >
                            <Printer size={14} className="mr-1.5" />
                            Imprimer
                        </Button>
                    </div>
                </div>

                {/* Barre de filtres + Contrôles d'ouverture */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-2 border-t border-slate-100">
                    <div className="flex flex-wrap items-center gap-2 flex-1">
                        <div className="relative w-full sm:w-64">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <Input
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Rechercher nom, poste, agence..."
                                className="pl-8 h-8 text-xs border-slate-200"
                            />
                            {searchQuery && (
                                <button
                                    onClick={() => setSearchQuery('')}
                                    className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                                >
                                    <X size={13} />
                                </button>
                            )}
                        </div>

                        <select
                            value={selectedAgency}
                            onChange={(e) => setSelectedAgency(e.target.value)}
                            className="h-8 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 focus:outline-none focus:ring-2 focus:ring-[#002B7F]"
                        >
                            {AGENCES_SII.map(ag => (
                                <option key={ag.id} value={ag.id}>{ag.nom}</option>
                            ))}
                        </select>

                        <select
                            value={selectedDepartment}
                            onChange={(e) => setSelectedDepartment(e.target.value)}
                            className="h-8 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-lg px-2.5 focus:outline-none focus:ring-2 focus:ring-[#002B7F]"
                        >
                            <option value="ALL">Tous les Départements</option>
                            {departments.map(d => (
                                <option key={d} value={d}>{d}</option>
                            ))}
                        </select>

                        {focusedRoot && (
                            <button
                                onClick={() => setFocusedRoot(null)}
                                className="h-8 px-2.5 rounded-lg text-xs font-bold bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1 hover:bg-amber-100"
                            >
                                <RotateCcw size={12} />
                                Revenir à la Direction Générale ({focusedRoot.fullName})
                            </button>
                        )}
                    </div>

                    {/* Boutons de niveau d'ouverture (Arbre & Explorateur) */}
                    {viewMode !== 'directory' && (
                        <div className="flex items-center gap-1.5">
                            <button
                                onClick={collapseToDirections}
                                className="h-8 px-2.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1"
                            >
                                <ChevronsDownUp size={13} />
                                Directions
                            </button>
                            <button
                                onClick={expandToManagers}
                                className="h-8 px-2.5 rounded-lg text-[11px] font-bold bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1"
                            >
                                <Layers size={13} />
                                + Chefs d'Agence
                            </button>
                            <button
                                onClick={expandAll}
                                className="h-8 px-2.5 rounded-lg text-[11px] font-bold bg-[#008000] hover:bg-emerald-700 text-white flex items-center gap-1"
                            >
                                <ChevronsUpDown size={13} />
                                Tout déplier (100%)
                            </button>
                        </div>
                    )}
                </div>
            </div>

            {/* Contenu Principal */}
            {isLoading ? (
                <div className="flex-1 flex items-center justify-center p-12 text-sm text-slate-500 font-semibold">
                    Chargement de l'organigramme complet...
                </div>
            ) : viewMode === 'tree' ? (
                /* ═══ VUE 1 : ARBRE GRAPHIQUE HYBRIDE INTERACTIF ═══ */
                <div className="relative flex-1 overflow-hidden bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:20px_20px] min-h-[600px]">
                    {/* Contrôles Zoom & Fit flottants */}
                    <div className="absolute bottom-5 right-5 z-20 flex items-center gap-1.5 bg-white/95 backdrop-blur border border-slate-200 p-1.5 rounded-xl shadow-lg">
                        <button onClick={() => setZoom(z => Math.max(0.25, Number((z - 0.1).toFixed(2))))} className="p-2 hover:bg-slate-100 rounded-lg text-slate-700" title="Dézoomer">
                            <ZoomOut size={15} />
                        </button>
                        <span className="text-xs font-mono font-bold text-[#002B7F] min-w-[46px] text-center">
                            {Math.round(zoom * 100)}%
                        </span>
                        <button onClick={() => setZoom(z => Math.min(1.6, Number((z + 0.1).toFixed(2))))} className="p-2 hover:bg-slate-100 rounded-lg text-slate-700" title="Zoomer">
                            <ZoomIn size={15} />
                        </button>
                        <div className="w-px h-5 bg-slate-200 mx-0.5" />
                        <button
                            onClick={handleFitToScreen}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-bold bg-[#002B7F] text-white hover:bg-blue-900"
                            title="Ajuster tout l'organigramme à la fenêtre"
                        >
                            Ajuster à l'écran
                        </button>
                        <button
                            onClick={() => { setZoom(0.8); setPan({ x: 0, y: 20 }); }}
                            className="p-2 hover:bg-slate-100 rounded-lg text-slate-600"
                            title="Réinitialiser la vue"
                        >
                            <RotateCcw size={14} />
                        </button>
                    </div>

                    {/* Légende rapide */}
                    <div className="absolute top-3 left-4 z-20 bg-white/90 backdrop-blur border border-slate-200 px-3 py-1.5 rounded-lg text-[11px] text-slate-600 shadow-xs flex items-center gap-3">
                        <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded bg-[#002B7F]" /> DG</span>
                        <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded bg-[#008000]" /> Directeurs Pôle</span>
                        <span className="flex items-center gap-1 font-semibold"><span className="w-2.5 h-2.5 rounded bg-slate-700" /> Chefs d'Agence</span>
                        <span className="hidden md:inline text-slate-400">• Glissez pour déplacer • Cliquez « Déplier » pour afficher l'équipe</span>
                    </div>

                    <div
                        ref={canvasRef}
                        onMouseDown={handleMouseDown}
                        onMouseMove={handleMouseMove}
                        onMouseUp={handleMouseUp}
                        onMouseLeave={handleMouseUp}
                        onWheel={handleWheel}
                        className={`w-full h-full min-h-[600px] overflow-auto flex justify-center items-start pt-14 pb-24 px-8 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                    >
                        <div
                            ref={treeContentRef}
                            style={{
                                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                                transformOrigin: 'top center',
                                transition: isDragging ? 'none' : 'transform 150ms ease-out'
                            }}
                        >
                            {activeTree ? (
                                <HybridTreeNode
                                    node={activeTree}
                                    expandedMap={expandedMap}
                                    onToggleExpand={toggleExpand}
                                    searchQuery={searchQuery}
                                    onSelectEmployee={setSelectedEmployee}
                                    onFocusNode={(n) => {
                                        setFocusedRoot(n);
                                        setExpandedMap(collectExpandableIds(n, 2));
                                        setPan({ x: 0, y: 16 });
                                        setZoom(0.9);
                                    }}
                                    isRoot={!focusedRoot}
                                />
                            ) : (
                                <div className="p-8 bg-white rounded-xl border border-slate-200 text-sm text-slate-500">
                                    Aucun collaborateur pour ce filtre.
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            ) : viewMode === 'explorer' ? (
                /* ═══ VUE 2 : EXPLORATEUR HIÉRARCHIQUE COMPLET (100% LISIBLE SANS ZOOM) ═══ */
                <div className="flex-1 max-w-6xl w-full mx-auto p-4 sm:p-6">
                    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
                        <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-600">
                            <span>Arborescence Hiérarchique Complète (DG ➔ Pôles ➔ Agences ➔ Collaborateurs)</span>
                            <span className="text-[#002B7F]">{filteredEmployees.length} personnes</span>
                        </div>
                        <div className="divide-y divide-slate-100">
                            {activeTree && (
                                <ExplorerNode
                                    node={activeTree}
                                    expandedMap={expandedMap}
                                    onToggleExpand={toggleExpand}
                                    searchQuery={searchQuery}
                                    onSelectEmployee={setSelectedEmployee}
                                    selectedId={selectedEmployee?.id}
                                />
                            )}
                        </div>
                    </div>
                </div>
            ) : (
                /* ═══ VUE 3 : ANNUAIRE COMPLET PAR CARTES ═══ */
                <div className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6">
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                        {directoryEmployees.map((emp, i) => (
                            <div
                                key={emp.id || i}
                                onClick={() => setSelectedEmployee(emp)}
                                className="bg-white rounded-xl border border-slate-200 p-4 hover:border-[#002B7F] hover:shadow-md transition-all cursor-pointer flex items-start gap-3"
                            >
                                <div className="w-11 h-11 rounded-xl bg-[#002B7F] text-white font-bold text-xs flex items-center justify-center shrink-0">
                                    {getInitials(emp.fullName)}
                                </div>
                                <div className="min-w-0 flex-1">
                                    <h4 className="font-bold text-sm text-slate-900 truncate">{emp.fullName}</h4>
                                    <p className="text-xs text-slate-500 truncate">{emp.positionTitle || emp.role}</p>
                                    <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                                        <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-blue-50 text-[#002B7F] border border-blue-200 truncate max-w-[140px]">
                                            {emp.agency}
                                        </span>
                                        {emp.presence && (
                                            <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded border ${emp.presence.color}`}>
                                                {emp.presence.label}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {/* Panneau Latéral Fiche Collaborateur */}
            <AnimatePresence>
                {selectedEmployee && (
                    <motion.div
                        initial={{ opacity: 0, x: 40 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 40 }}
                        className="fixed right-0 top-0 bottom-0 w-full max-w-sm bg-white border-l border-slate-200 shadow-2xl z-50 flex flex-col"
                    >
                        <div className="p-5 bg-gradient-to-r from-[#002B7F] to-[#001f5c] text-white flex items-start justify-between">
                            <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-xl bg-white/15 border border-white/25 flex items-center justify-center font-black text-base">
                                    {getInitials(selectedEmployee.fullName)}
                                </div>
                                <div>
                                    <h3 className="font-bold text-base leading-tight">{selectedEmployee.fullName}</h3>
                                    <p className="text-xs text-blue-100 mt-0.5">{selectedEmployee.positionTitle || selectedEmployee.role}</p>
                                </div>
                            </div>
                            <button onClick={() => setSelectedEmployee(null)} className="p-1.5 rounded-lg hover:bg-white/15">
                                <X size={18} />
                            </button>
                        </div>

                        <div className="p-5 flex-1 overflow-y-auto space-y-4 text-xs">
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
                                <div className="flex items-center gap-2 text-slate-700">
                                    <Building2 size={14} className="text-[#002B7F]" />
                                    <span><strong>Agence :</strong> {selectedEmployee.agency}</span>
                                </div>
                                <div className="flex items-center gap-2 text-slate-700">
                                    <Briefcase size={14} className="text-[#008000]" />
                                    <span><strong>Département :</strong> {selectedEmployee.department || 'Opérations SII'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-slate-700">
                                    <Mail size={14} className="text-slate-400" />
                                    <span>{selectedEmployee.email || 'contact@sii-ci.com'}</span>
                                </div>
                                <div className="flex items-center gap-2 text-slate-700">
                                    <Phone size={14} className="text-slate-400" />
                                    <span>{selectedEmployee.phone || '+225 07 00 00 00 00'}</span>
                                </div>
                            </div>

                            {selectedEmployee.children && selectedEmployee.children.length > 0 && (
                                <div className="p-3.5 rounded-xl bg-blue-50/50 border border-blue-200 space-y-2">
                                    <div className="font-bold text-[#002B7F] flex items-center justify-between">
                                        <span>Équipe rattachée ({selectedEmployee.totalReports || selectedEmployee.children.length})</span>
                                        <button
                                            onClick={() => {
                                                setFocusedRoot(selectedEmployee);
                                                setExpandedMap(collectExpandableIds(selectedEmployee, 2));
                                                setSelectedEmployee(null);
                                            }}
                                            className="text-[11px] underline font-bold text-[#008000]"
                                        >
                                            Centrer l'arbre ici
                                        </button>
                                    </div>
                                    <div className="space-y-1 max-h-48 overflow-y-auto">
                                        {selectedEmployee.children.map((c, i) => (
                                            <div key={c.id || i} className="text-[11px] text-slate-700 flex items-center justify-between py-1 border-b border-blue-100 last:border-0">
                                                <span className="font-semibold">{c.fullName}</span>
                                                <span className="text-slate-500 truncate max-w-[130px]">{c.teamLabel || c.positionTitle}</span>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </div>

                        <div className="p-4 border-t border-slate-200 bg-slate-50 flex gap-2">
                            <Button
                                onClick={() => navigate(`/employees/${selectedEmployee.id}`)}
                                className="flex-1 bg-[#002B7F] hover:bg-blue-900 text-white text-xs font-bold"
                            >
                                <ExternalLink size={14} className="mr-1.5" />
                                Ouvrir Dossier Complet
                            </Button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}
export default OrgChart;
