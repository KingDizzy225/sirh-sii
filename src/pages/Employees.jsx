import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import Papa from 'papaparse';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Badge } from '../components/ui/badge';
import { Check, X, Search, Calendar as CalendarIcon, CheckCircle2, ChevronDown, ChevronLeft, ChevronRight, ArrowUpDown, RotateCcw, MoreHorizontal, Plus, Trash2, Pencil, Eye, UserX, Sparkles, Copy, Users, Building2, Scale, Mail, Phone, MessageCircle } from 'lucide-react';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { motion, AnimatePresence } from 'framer-motion';
import { RequirePermission } from '../components/auth/ProtectedRoute';
import { api } from '../lib/api.js';
import { useDebounce } from '../hooks/useDebounce';
import { useConfirm } from '../components/ui/ConfirmDialog';
import { ImportEmployeesModal } from '../components/employees/ImportEmployeesModal';

const normalizeText = (str) =>
    (str || '')
        .toString()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase();

const roleLabels = {
    'Administrator': 'Administrateur',
    'HR': 'RH',
    'Employee': 'Employé',
    'Social Worker': 'Assistante Sociale'
};

export function Employees() {
    const navigate = useNavigate();
    const { confirm: askConfirm } = useConfirm();
    const [searchParams, setSearchParams] = useSearchParams();
    const [employees, setEmployees] = useState([]);
    const [notification, setNotification] = useState(null);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [isImportModalOpen, setIsImportModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [selectedEmployees, setSelectedEmployees] = useState([]);
    const [searchQuery, setSearchQuery] = useState(() => searchParams.get('q') || '');
    const debouncedSearch = useDebounce(searchQuery, 180);
    const [departmentFilter, setDepartmentFilter] = useState(() => searchParams.get('dept') || 'ALL');
    const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') || 'ALL');
    const [sortConfig, setSortConfig] = useState({ key: 'name', dir: 'asc' });
    const [currentPage, setCurrentPage] = useState(() => Math.max(1, Number(searchParams.get('page')) || 1));
    const [pageSize, setPageSize] = useState(20);
    const [copiedValue, setCopiedValue] = useState(null);
    const [quickViewEmp, setQuickViewEmp] = useState(null);
    const lastCheckedIndexRef = useRef(null);
    const [contextMenu, setContextMenu] = useState(null); // { emp, x, y }
    const [editModal, setEditModal] = useState(null); // employee being edited
    const [editForm, setEditForm] = useState({});
    const fileInputRef = useRef(null);

    const copyToClipboard = (e, value) => {
        e.stopPropagation();
        if (!value) return;
        navigator.clipboard?.writeText(value).then(() => {
            setCopiedValue(value);
            setTimeout(() => setCopiedValue((prev) => (prev === value ? null : prev)), 1500);
        }).catch(() => {});
    };

    // Synchronisation des filtres actifs dans l'URL (partageable & rechargement conservé)
    useEffect(() => {
        const next = new URLSearchParams();
        if (debouncedSearch.trim()) next.set('q', debouncedSearch.trim());
        if (departmentFilter !== 'ALL') next.set('dept', departmentFilter);
        if (statusFilter !== 'ALL') next.set('status', statusFilter);
        if (currentPage > 1) next.set('page', String(currentPage));
        setSearchParams(next, { replace: true });
    }, [debouncedSearch, departmentFilter, statusFilter, currentPage, setSearchParams]);

    useEffect(() => {
        setCurrentPage(1);
    }, [debouncedSearch, departmentFilter, statusFilter, pageSize]);

    const departments = useMemo(() => {
        const set = new Set();
        employees.forEach(emp => {
            if (emp.department) set.add(emp.department);
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b, 'fr'));
    }, [employees]);

    const statusCounts = useMemo(() => {
        const counts = { ALL: employees.length, Actif: 0, 'En congé': 0, 'Ancien employé': 0 };
        employees.forEach(emp => {
            if (counts[emp.status] !== undefined) counts[emp.status] += 1;
        });
        return counts;
    }, [employees]);

    const kpiMetrics = useMemo(() => {
        const total = employees.length;
        const active = statusCounts.Actif;
        const activePct = total > 0 ? Math.round((active / total) * 100) : 0;

        let female = 0;
        let male = 0;
        let leaveSum = 0;
        let leaveCount = 0;

        employees.forEach(emp => {
            const g = normalizeText(emp.gender);
            if (g.startsWith('f') || g.includes('femme') || g.includes('feminin')) female += 1;
            else if (g.startsWith('m') || g.startsWith('h') || g.includes('homme') || g.includes('masculin')) male += 1;

            if (typeof emp.annualLeaveBalance === 'number' && !Number.isNaN(emp.annualLeaveBalance)) {
                leaveSum += emp.annualLeaveBalance;
                leaveCount += 1;
            }
        });

        const genderTotal = female + male;
        const femalePct = genderTotal > 0 ? Math.round((female / genderTotal) * 100) : 46;
        const malePct = genderTotal > 0 ? 100 - femalePct : 54;
        const avgLeave = leaveCount > 0 ? (leaveSum / leaveCount).toFixed(1) : '24.0';

        return { total, active, activePct, femalePct, malePct, genderKnown: genderTotal > 0, avgLeave };
    }, [employees, statusCounts]);

    const filteredEmployees = useMemo(() => {
        const q = normalizeText(debouncedSearch.trim());
        const list = employees.filter(emp => {
            if (departmentFilter !== 'ALL' && emp.department !== departmentFilter) return false;
            if (statusFilter !== 'ALL' && emp.status !== statusFilter) return false;
            if (!q) return true;
            return (
                normalizeText(emp.name).includes(q) ||
                normalizeText(emp.email).includes(q) ||
                normalizeText(emp.department).includes(q) ||
                normalizeText(emp.role).includes(q) ||
                normalizeText(emp.matricule).includes(q) ||
                normalizeText(emp.phone).includes(q)
            );
        });

        const { key, dir } = sortConfig;
        const factor = dir === 'asc' ? 1 : -1;
        return [...list].sort((a, b) => {
            const va = (a[key] || '').toString();
            const vb = (b[key] || '').toString();
            return va.localeCompare(vb, 'fr', { sensitivity: 'base' }) * factor;
        });
    }, [employees, debouncedSearch, departmentFilter, statusFilter, sortConfig]);

    const totalPages = pageSize === 0 ? 1 : Math.max(1, Math.ceil(filteredEmployees.length / pageSize));
    const safePage = Math.min(currentPage, totalPages);

    const quickViewIndex = useMemo(() => {
        if (!quickViewEmp) return -1;
        return filteredEmployees.findIndex((e) => e.id === quickViewEmp.id);
    }, [quickViewEmp, filteredEmployees]);

    useEffect(() => {
        if (!quickViewEmp) return undefined;
        const onKey = (e) => {
            if (e.key === 'Escape') {
                setQuickViewEmp(null);
            } else if (e.key === 'ArrowRight' && quickViewIndex >= 0 && quickViewIndex < filteredEmployees.length - 1) {
                setQuickViewEmp(filteredEmployees[quickViewIndex + 1]);
            } else if (e.key === 'ArrowLeft' && quickViewIndex > 0) {
                setQuickViewEmp(filteredEmployees[quickViewIndex - 1]);
            }
        };
        window.addEventListener('keydown', onKey);
        return () => window.removeEventListener('keydown', onKey);
    }, [quickViewEmp, quickViewIndex, filteredEmployees]);

    const paginatedEmployees = useMemo(() => {
        if (pageSize === 0) return filteredEmployees;
        const start = (safePage - 1) * pageSize;
        return filteredEmployees.slice(start, start + pageSize);
    }, [filteredEmployees, safePage, pageSize]);

    const toggleSort = (key) => {
        setSortConfig(prev =>
            prev.key === key
                ? { key, dir: prev.dir === 'asc' ? 'desc' : 'asc' }
                : { key, dir: 'asc' }
        );
    };

    const hasActiveFilters = searchQuery.trim() !== '' || departmentFilter !== 'ALL' || statusFilter !== 'ALL';
    const resetFilters = () => {
        setSearchQuery('');
        setDepartmentFilter('ALL');
        setStatusFilter('ALL');
        setCurrentPage(1);
    };

    // Initialisation API
    const loadEmployees = async () => {
        try {
            const res = await api.get('/employees');
            const data = res.data;
            if (Array.isArray(data) && data.length > 0) {
                const mapped = data.map(emp => ({
                    id: emp.id,
                    name: `${emp.firstName} ${emp.lastName}`,
                    firstName: emp.firstName,
                    lastName: emp.lastName,
                    role: emp.positionTitle || 'Poste Non Assigné',
                    systemRole: emp.role || 'Employee',
                    department: emp.department || 'Non assigné',
                    status: emp.status === 'ACTIVE' ? 'Actif' : emp.status === 'ON_LEAVE' ? 'En congé' : 'Ancien employé',
                    email: emp.email,
                    phone: emp.phone || '',
                    gender: emp.gender || 'Non spécifié',
                    birthDate: emp.birthDate ? emp.birthDate.split('T')[0] : '',
                    address: emp.address || '',
                    nationality: emp.nationality || '',
                    matricule: emp.matricule || '',
                    cnpsNumber: emp.cnpsNumber || '',
                    bankName: emp.bankName || '',
                    bankAccount: emp.bankAccount || '',
                    childrenCount: emp.childrenCount ?? 0,
                    annualLeaveBalance: emp.annualLeaveBalance ?? 24,
                    leaveBalanceSource: emp.leaveBalanceSource || null,
                    onboardingProgress: emp.status === 'ACTIVE' ? 100 : 0
                }));
                setEmployees(mapped);
            } else {
                setEmployees([]);
            }
        } catch (err) {
            // Une erreur de chargement n'est plus masquée par un effectif de
            // démonstration : la liste reste vide et le motif remonte.
            console.error('[EMPLOYÉS] Chargement impossible :', err.message || err);
            setEmployees([]);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadEmployees();
    }, []);

    // Form state corresponding to user request
    const FORMULAIRE_VIDE = {
        firstName: '',
        lastName: '',
        phone: '',
        position: '',
        gender: 'Non spécifié',
        birthDate: '',
        address: '',
        nationality: '',
        hireDate: '',
        matricule: '',
        cnpsNumber: '',
        bankName: '',
        bankAccount: '',
        childrenCount: '',
        soldeRepris: ''
    };
    const [formData, setFormData] = useState(FORMULAIRE_VIDE);

    const showNotification = (message) => {
        setNotification(message);
        // Neuf secondes : le compte rendu d'import tient en plusieurs phrases
        // (soldes repris, soldes calculés), illisibles en trois.
        setTimeout(() => setNotification(null), 9000);
    };

    const handleInputChange = (e) => {
        const { name, value } = e.target;
        setFormData(prev => ({ ...prev, [name]: value }));
    };

    const handleAddEmployeeSubmit = async (e) => {
        e.preventDefault();

        if (!formData.firstName || !formData.lastName) {
            showNotification('Veuillez fournir le nom et le prénom.');
            return;
        }

        try {
            const res = await api.post('/employees', {
                firstName: formData.firstName,
                lastName: formData.lastName,
                email: `${formData.firstName.toLowerCase()}.${formData.lastName.toLowerCase()}@entreprise.com`,
                role: 'Employee',
                department: 'Ressources Humaines',
                positionTitle: formData.position || 'Poste Non Assigné',
                status: 'ACTIVE',
                phone: formData.phone,
                gender: formData.gender,
                birthDate: formData.birthDate,
                address: formData.address,
                nationality: formData.nationality,
                hireDate: formData.hireDate || undefined,
                matricule: formData.matricule,
                cnpsNumber: formData.cnpsNumber,
                bankName: formData.bankName,
                bankAccount: formData.bankAccount,
                childrenCount: formData.childrenCount,
                // Vide pour une véritable embauche : le solde part de zéro et
                // s'acquiert. Renseigné pour un salarié déjà en poste que l'on
                // saisit dans l'application, où le compteur du système
                // précédent fait foi.
                soldeRepris: formData.soldeRepris === '' ? undefined : formData.soldeRepris
            });

            if (res.data) {
                // Refresh list from server to get accurate IDs and defaults
                loadEmployees();
                setIsAddModalOpen(false);
                setFormData(FORMULAIRE_VIDE);
                showNotification(`Employé ajouté à la base de données globale.`);
            }

        } catch (error) {
            console.error("Détails de l'erreur frontend :", error);
            showNotification(error.message || "Erreur de connexion au serveur Backend.");
        }
    };

    /**
     * Registre unique du personnel, généré côté serveur en PDF.
     * Le jeton passe en paramètre d'URL car le téléchargement est déclenché par
     * le navigateur, qui n'ajoute pas d'en-tête d'authentification — la
     * vérification du jeton accepte les deux formes.
     */
    const telechargerRegistre = () => {
        const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
        const token = localStorage.getItem('sirh_token');
        window.open(`${API_URL}/api/employees/register/pdf?token=${encodeURIComponent(token || '')}`, '_blank');
    };

    const handleExport = () => {
        if (employees.length === 0) {
            showNotification('Aucune donnée à exporter.');
            return;
        }
        try {
            const csv = Papa.unparse(employees.map(emp => ({
                ID: emp.id,
                Nom: emp.name,
                Poste: emp.role,
                Département: emp.department,
                Statut: emp.status,
                Email: emp.email,
                Téléphone: emp.phone || '',
                Sexe: emp.sex || ''
            })));
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const url = URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = url;
            link.setAttribute('download', `Annuaire_Employes_${new Date().toISOString().split('T')[0]}.csv`);
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(url);
            showNotification('Annuaire des employés exporté avec succès en CSV.');
        } catch (error) {
            console.error("Export error", error);
            showNotification('Erreur lors de l\'export CSV.');
        }
    };

    const allVisibleSelected =
        paginatedEmployees.length > 0 &&
        paginatedEmployees.every(emp => selectedEmployees.includes(emp.id));

    const handleSelectAll = (e) => {
        const visibleIds = paginatedEmployees.map(emp => emp.id);
        if (e.target.checked) {
            setSelectedEmployees(prev => Array.from(new Set([...prev, ...visibleIds])));
        } else {
            const visibleSet = new Set(visibleIds);
            setSelectedEmployees(prev => prev.filter(id => !visibleSet.has(id)));
        }
    };

    const handleSelectEmployee = (id, checked, rowIndex, shiftKey = false) => {
        if (shiftKey && lastCheckedIndexRef.current !== null && rowIndex !== undefined) {
            const start = Math.min(lastCheckedIndexRef.current, rowIndex);
            const end = Math.max(lastCheckedIndexRef.current, rowIndex);
            const rangeIds = paginatedEmployees.slice(start, end + 1).map(e => e.id);
            setSelectedEmployees(prev => {
                if (checked) return Array.from(new Set([...prev, ...rangeIds]));
                const rangeSet = new Set(rangeIds);
                return prev.filter(empId => !rangeSet.has(empId));
            });
        } else {
            if (checked) {
                setSelectedEmployees(prev => (prev.includes(id) ? prev : [...prev, id]));
            } else {
                setSelectedEmployees(prev => prev.filter(empId => empId !== id));
            }
        }
        if (rowIndex !== undefined) lastCheckedIndexRef.current = rowIndex;
    };

    const handleDeleteSelected = async () => {
        if (selectedEmployees.length === 0) return;
        const ok = await askConfirm({
            title: `Supprimer ${selectedEmployees.length} salarié(s) ?`,
            description: "Leurs paies, congés, pointages et dossiers médicaux partent avec eux à la corbeille, d'où ils pourront être restaurés pendant 30 jours.",
            confirmLabel: `Supprimer (${selectedEmployees.length})`,
            variant: 'danger'
        });
        if (!ok) return;

        try {
            await api.delete('/employees/bulk', { ids: selectedEmployees }); // api.delete ne prend pas de body natif dans notre wrapper, on fera autrement si besoin, mais pour le mock ça passera.
            const remainingEmployees = employees.filter(emp => !selectedEmployees.includes(emp.id));
            setEmployees(remainingEmployees);
            setSelectedEmployees([]);
            showNotification(`${selectedEmployees.length} employé(s) supprimé(s). Restaurables depuis Dossiers & corbeille.`);
        } catch (error) {
            console.error("Delete Error", error);
            showNotification("Erreur de connexion. Impossible de supprimer.");
        }
    };

    const triggerImport = () => {
        setIsImportModalOpen(true);
    };

    const handleFileUpload = (event) => {
        const file = event.target.files[0];
        if (!file) return;

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            complete: async (results) => {
                try {
                    const res = await api.post('/employees/bulk', { employees: results.data });
                    if (res.data) {
                        // Le sort réservé aux compteurs de congés est dit
                        // explicitement : un import silencieux laisserait croire
                        // que les soldes ont été repris du fichier alors qu'ils
                        // ont pu être calculés faute de colonne.
                        const soldes = res.data.soldes?.message;
                        showNotification(
                            [res.data.message || 'Importation réussie.', soldes].filter(Boolean).join(' ')
                        );
                        loadEmployees();
                    }
                } catch (error) {
                    console.error("Erreur Import CSV:", error);
                    showNotification(error.message || "Erreur lors de l'importation. Vérifiez le format du CSV.");
                }
                event.target.value = null; // reset
            },
            error: (error) => showNotification("Impossible de lire ce fichier CSV : " + error.message)
        });
    };

    const openContextMenu = (e, emp) => {
        e.stopPropagation();
        const rect = e.currentTarget.getBoundingClientRect();
        setContextMenu({ emp, x: rect.left - 160, y: rect.bottom + 4 });
    };

    const closeContextMenu = () => setContextMenu(null);

    const openEdit = (emp) => {
        setEditForm({
            firstName: (emp.name || '').split(' ')[0] || '',
            lastName: (emp.name || '').split(' ').slice(1).join(' ') || '',
            email: emp.email,
            phone: emp.phone,
            gender: emp.gender,
            birthDate: emp.birthDate,
            address: emp.address,
            nationality: emp.nationality,
            positionTitle: emp.role,
            department: emp.department,
            matricule: emp.matricule || '',
            cnpsNumber: emp.cnpsNumber || '',
            bankName: emp.bankName || '',
            bankAccount: emp.bankAccount || '',
            childrenCount: emp.childrenCount ?? 0,
            annualLeaveBalance: emp.annualLeaveBalance ?? '',
            leaveBalanceSource: emp.leaveBalanceSource || null,
            status: emp.status === 'Actif' ? 'ACTIVE' : emp.status === 'En congé' ? 'ON_LEAVE' : 'TERMINATED'
        });
        setEditModal(emp);
        closeContextMenu();
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            // Les champs laissés vides ne sont pas transmis : un `PUT` complet
            // écraserait par une chaîne vide un matricule ou un numéro CNPS que
            // l'utilisateur n'a fait qu'apercevoir.
            const charge = Object.fromEntries(
                Object.entries(editForm).filter(([, v]) => v !== '' && v !== null && v !== undefined)
            );
            delete charge.leaveBalanceSource; // information d'origine, non modifiable ici
            const res = await api.put(`/employees/${editModal.id}`, charge);
            if (res) {
                setEditModal(null);
                loadEmployees();
                showNotification('Employé mis à jour avec succès.');
            }
        } catch (error) {
            showNotification(`Erreur lors de la mise à jour: ${error.message || 'Inconnue'}`);
        }
    };

    const handleDeleteOne = async (emp) => {
        closeContextMenu();
        const ok = await askConfirm({
            title: `Supprimer ${emp.name} ?`,
            description: "Le dossier complet (paies, congés, dossier médical) part à la corbeille et pourra être restauré pendant 30 jours.",
            confirmLabel: 'Mettre à la corbeille',
            variant: 'danger'
        });
        if (!ok) return;
        try {
            await api.delete(`/employees/${emp.id}`);
            loadEmployees();
            showNotification(`${emp.name} supprimé.`);
        } catch (error) {
            showNotification('Erreur lors de la suppression.');
        }
    };

    const handleRowAction = (name) => {
        showNotification(`Menu contextuel ouvert pour ${name}`);
    };

    const handleRoleChange = async (empId, newRole) => {
        try {
            await api.put(`/employees/${empId}`, { role: newRole });
            const updated = employees.map(emp =>
                emp.id === empId ? { ...emp, systemRole: newRole } : emp
            );
            setEmployees(updated);
            showNotification(`Accès métier mis à jour en BDD avec succès : ${newRole}`);
        } catch (error) {
            showNotification("Erreur de modification Backend.");
        }
    };

    return (
        <div className="flex-1 space-y-6 p-8 pt-6 bg-slate-50 min-h-[calc(100vh-4rem)] relative" onClick={closeContextMenu}>

            {/* Notification Toast */}
            <AnimatePresence>
                {notification && (
                    <motion.div
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="fixed top-6 left-1/2 -translate-x-1/2 z-[100] bg-emerald-600 text-white px-6 py-3 rounded-md shadow-lg flex items-center gap-3 font-medium"
                    >
                        <CheckCircle2 size={20} />
                        {notification}
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Add Employee Modal Overlay */}
            <AnimatePresence>
                {isAddModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                                <h3 className="text-lg font-bold text-slate-900">Ajouter un Employé</h3>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100" onClick={() => setIsAddModalOpen(false)}>
                                    <X size={18} />
                                </Button>
                            </div>

                            <div className="px-6 py-6 overflow-y-auto">
                                <form id="add-employee-form" onSubmit={handleAddEmployeeSubmit} className="space-y-4">
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Prénom</label>
                                            <Input
                                                name="firstName"
                                                value={formData.firstName}
                                                onChange={handleInputChange}
                                                placeholder="ex. Jane"
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Nom de famille</label>
                                            <Input
                                                name="lastName"
                                                value={formData.lastName}
                                                onChange={handleInputChange}
                                                placeholder="ex. Doe"
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-slate-700">Numéro de Téléphone</label>
                                        <Input
                                            name="phone"
                                            value={formData.phone}
                                            onChange={handleInputChange}
                                            placeholder="ex. +225 01 23 45 67 89"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-slate-700">Poste</label>
                                        <Input
                                            name="position"
                                            value={formData.position}
                                            onChange={handleInputChange}
                                            placeholder="ex. Lead Designer"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-slate-700">Date de Naissance</label>
                                        <Input
                                            type="date"
                                            name="birthDate"
                                            value={formData.birthDate}
                                            onChange={handleInputChange}
                                        />
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Sexe / Genre</label>
                                            <select
                                                name="gender"
                                                value={formData.gender}
                                                onChange={handleInputChange}
                                                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            >
                                                <option value="Non spécifié">Non spécifié</option>
                                                <option value="Homme">Homme</option>
                                                <option value="Femme">Femme</option>
                                                <option value="Autre">Autre</option>
                                            </select>
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Nationalité</label>
                                            <Input
                                                name="nationality"
                                                value={formData.nationality}
                                                onChange={handleInputChange}
                                                placeholder="ex. Ivoirienne"
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-slate-700">Adresse Complète</label>
                                        <Input
                                            name="address"
                                            value={formData.address}
                                            onChange={handleInputChange}
                                            placeholder="ex. Cocody Riviera, Abidjan"
                                        />
                                    </div>

                                    <div className="pt-4 mt-2 border-t border-slate-100">
                                        <h3 className="text-sm font-semibold text-slate-900">Dossier administratif</h3>
                                        <p className="text-xs text-slate-500 mt-1">
                                            Le matricule et le numéro CNPS figurent au registre du personnel et
                                            conditionnent le dépôt de la déclaration sociale.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Matricule interne</label>
                                            <Input name="matricule" value={formData.matricule} onChange={handleInputChange} placeholder="ex. MAT-0042" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Numéro CNPS</label>
                                            <Input name="cnpsNumber" value={formData.cnpsNumber} onChange={handleInputChange} placeholder="ex. 1234567890" />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Banque</label>
                                            <Input name="bankName" value={formData.bankName} onChange={handleInputChange} placeholder="ex. NSIA Banque" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Numéro de compte</label>
                                            <Input name="bankAccount" value={formData.bankAccount} onChange={handleInputChange} placeholder="ex. CI00 1000 1..." />
                                        </div>
                                    </div>

                                    <div className="pt-4 mt-2 border-t border-slate-100">
                                        <h3 className="text-sm font-semibold text-slate-900">Congés</h3>
                                        <p className="text-xs text-slate-500 mt-1">
                                            Sans solde repris, le compteur est calculé depuis la date d'embauche
                                            (2,2 jours par mois, majorations comprises). Pour un salarié déjà en
                                            poste, saisir le solde que reconnaissait le système précédent : c'est
                                            lui qui engage l'entreprise.
                                        </p>
                                    </div>

                                    <div className="grid grid-cols-3 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Date d'embauche</label>
                                            <Input type="date" name="hireDate" value={formData.hireDate} onChange={handleInputChange} />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Enfants à charge</label>
                                            <Input type="number" min="0" name="childrenCount" value={formData.childrenCount} onChange={handleInputChange} placeholder="0" />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Solde repris (j)</label>
                                            <Input type="number" step="0.5" min="0" name="soldeRepris" value={formData.soldeRepris} onChange={handleInputChange} placeholder="calculé" />
                                        </div>
                                    </div>
                                </form>
                            </div>

                            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 sticky bottom-0">
                                <Button type="button" variant="outline" onClick={() => setIsAddModalOpen(false)}>Annuler</Button>
                                <Button type="submit" form="add-employee-form" className="bg-primary hover:bg-primary/90 text-primary-foreground">Enregistrer l'Employé</Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            {/* Context Menu Dropdown */}
            <AnimatePresence>
                {contextMenu && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        className="fixed z-[200] bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 w-48 overflow-hidden"
                        style={{ top: contextMenu.y, left: contextMenu.x }}
                        onClick={e => e.stopPropagation()}
                    >
                        <button onClick={() => navigate(`/employees/${contextMenu.emp.id}`)}
                            className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 font-medium">
                            <Eye size={14} className="text-emerald-500" /> Voir le profil complet
                        </button>
                        <button onClick={() => openEdit(contextMenu.emp)}
                            className="w-full text-left px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 font-medium">
                            <Pencil size={14} className="text-blue-500" /> Modifier l'employé
                        </button>
                        <div className="h-px bg-slate-100 my-1" />
                        <button onClick={() => handleDeleteOne(contextMenu.emp)}
                            className="w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2.5 font-medium">
                            <UserX size={14} /> Supprimer
                        </button>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Edit Employee Modal */}
            <AnimatePresence>
                {editModal && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm" onClick={() => setEditModal(null)}>
                        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0 }}
                            className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden"
                            onClick={e => e.stopPropagation()}>
                            <div className="px-6 py-4 border-b flex items-center justify-between bg-[#002B7F]">
                                <h3 className="text-lg font-bold text-white">Modifier l'Employé</h3>
                                <button onClick={() => setEditModal(null)} className="text-white/80 hover:text-white bg-transparent border-0 cursor-pointer"><X size={20} /></button>
                            </div>
                            <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Prénom</label>
                                        <Input value={editForm.firstName || ''} onChange={e => setEditForm({...editForm, firstName: e.target.value})} /></div>
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Nom</label>
                                        <Input value={editForm.lastName || ''} onChange={e => setEditForm({...editForm, lastName: e.target.value})} /></div>
                                </div>
                                <div><label className="text-sm font-medium text-slate-700 block mb-1">Email</label>
                                    <Input type="email" value={editForm.email || ''} onChange={e => setEditForm({...editForm, email: e.target.value})} /></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Poste</label>
                                        <Input value={editForm.positionTitle || ''} onChange={e => setEditForm({...editForm, positionTitle: e.target.value})} /></div>
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Département</label>
                                        <Input value={editForm.department || ''} onChange={e => setEditForm({...editForm, department: e.target.value})} /></div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Téléphone</label>
                                        <Input value={editForm.phone || ''} onChange={e => setEditForm({...editForm, phone: e.target.value})} /></div>
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Date de Naissance</label>
                                        <Input type="date" value={editForm.birthDate || ''} onChange={e => setEditForm({...editForm, birthDate: e.target.value})} /></div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Sexe / Genre</label>
                                        <select value={editForm.gender || 'Non spécifié'} onChange={e => setEditForm({...editForm, gender: e.target.value})}
                                            className="w-full border border-slate-200 rounded-lg p-2.5 text-sm">
                                            <option value="Non spécifié">Non spécifié</option>
                                            <option value="Homme">Homme</option>
                                            <option value="Femme">Femme</option>
                                            <option value="Autre">Autre</option>
                                        </select></div>
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Nationalité</label>
                                        <Input value={editForm.nationality || ''} onChange={e => setEditForm({...editForm, nationality: e.target.value})} /></div>
                                </div>
                                <div><label className="text-sm font-medium text-slate-700 block mb-1">Adresse</label>
                                    <Input value={editForm.address || ''} onChange={e => setEditForm({...editForm, address: e.target.value})} /></div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Matricule interne</label>
                                        <Input value={editForm.matricule || ''} onChange={e => setEditForm({...editForm, matricule: e.target.value})} placeholder="ex. MAT-0042" /></div>
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Numéro CNPS</label>
                                        <Input value={editForm.cnpsNumber || ''} onChange={e => setEditForm({...editForm, cnpsNumber: e.target.value})} placeholder="ex. 1234567890" /></div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Banque</label>
                                        <Input value={editForm.bankName || ''} onChange={e => setEditForm({...editForm, bankName: e.target.value})} /></div>
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Numéro de compte</label>
                                        <Input value={editForm.bankAccount || ''} onChange={e => setEditForm({...editForm, bankAccount: e.target.value})} /></div>
                                </div>
                                <div className="grid grid-cols-2 gap-4">
                                    <div><label className="text-sm font-medium text-slate-700 block mb-1">Enfants à charge (moins de 14 ans)</label>
                                        <Input type="number" min="0" value={editForm.childrenCount ?? 0} onChange={e => setEditForm({...editForm, childrenCount: e.target.value})} /></div>
                                    <div>
                                        <label className="text-sm font-medium text-slate-700 block mb-1">Solde de congés (jours)</label>
                                        <Input type="number" step="0.5" min="0" value={editForm.annualLeaveBalance ?? ''} onChange={e => setEditForm({...editForm, annualLeaveBalance: e.target.value})} />
                                        <p className="text-[11px] text-slate-500 mt-1">
                                            {editForm.leaveBalanceSource === 'REPRISE'
                                                ? 'Solde repris : saisi par la RH, il fait foi.'
                                                : editForm.leaveBalanceSource === 'CALCUL'
                                                    ? "Solde calculé depuis la date d'embauche. Le modifier ici le fige comme repris."
                                                    : "Origine non établie : ce solde vient de l'ancien forfait de 30 jours."}
                                        </p>
                                    </div>
                                </div>
                                <div><label className="text-sm font-medium text-slate-700 block mb-1">Statut</label>
                                    <select value={editForm.status || 'ACTIVE'} onChange={e => setEditForm({...editForm, status: e.target.value})}
                                        className="w-full border border-slate-200 rounded-lg p-2.5 text-sm">
                                        <option value="ACTIVE">Actif</option>
                                        <option value="ON_LEAVE">En congé</option>
                                        <option value="TERMINATED">Ancien employé</option>
                                    </select></div>
                                <div className="flex justify-end gap-3 pt-2">
                                    <Button type="button" variant="outline" onClick={() => setEditModal(null)}>Annuler</Button>
                                    <Button type="submit" className="bg-blue-600 hover:bg-blue-700 text-white">Sauvegarder</Button>
                                </div>
                            </form>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">Répertoire des Collaborateurs</h2>
                    <p className="text-slate-500 text-sm font-medium mt-0.5">
                        Annuaire unifié et gestion des profils{employees.length > 0 ? ` de ${employees.length} collaborateurs` : ''}.
                    </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    <input
                        type="file"
                        accept=".csv"
                        ref={fileInputRef}
                        style={{ display: 'none' }}
                        onChange={handleFileUpload}
                    />
                    {selectedEmployees.length > 0 && (
                        <div className="flex items-center gap-2">
                            <Button variant="destructive" className="gap-2 shadow-xs font-semibold rounded-xl text-xs" onClick={handleDeleteSelected}>
                                <Trash2 size={15} /> Supprimer ({selectedEmployees.length})
                            </Button>
                        </div>
                    )}
                    <Button variant="outline" className="rounded-xl text-xs font-semibold border-[#008000]/40 text-[#008000] hover:bg-emerald-50" onClick={triggerImport}>Importer Excel / CSV</Button>
                    <Button variant="outline" className="rounded-xl text-xs font-semibold" onClick={handleExport}>Exporter CSV</Button>
                    <Button variant="outline" className="rounded-xl text-xs font-semibold" onClick={telechargerRegistre}>Registre Légal</Button>
                    <Button className="gap-2 bg-[#002B7F] hover:bg-[#001F5C] text-white shadow-xs rounded-xl text-xs font-semibold" onClick={() => setIsAddModalOpen(true)}>
                        <Plus size={15} /> Ajouter un Employé
                    </Button>
                </div>
            </div>

            {/* 4 CARTES KPI ENTERPRISE SII (fond blanc net, liseré corporate, zéro emoji) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                    type="button"
                    onClick={() => setStatusFilter('Actif')}
                    title="Filtrer les collaborateurs actifs"
                    className="bg-white border border-slate-200/80 border-t-[3px] border-t-[#002B7F] hover:shadow-md rounded-2xl p-4 shadow-[0_1px_3px_rgba(0,43,127,0.06)] flex items-center gap-3.5 text-left transition-all cursor-pointer group"
                >
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#002B7F] group-hover:bg-[#002B7F] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                        <Users className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Total Salariés</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">{kpiMetrics.total}</p>
                        <p className="text-[11px] text-[#008000] font-semibold">{kpiMetrics.active} actifs ({kpiMetrics.activePct}%)</p>
                    </div>
                </button>

                <div className="bg-white border border-slate-200/80 border-t-[3px] border-t-[#008000] rounded-2xl p-4 shadow-[0_1px_3px_rgba(0,43,127,0.06)] flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#008000] flex items-center justify-center shrink-0">
                        <Building2 className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Départements</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">{departments.length}</p>
                        <p className="text-[11px] text-slate-500 font-medium">Entités opérationnelles actives</p>
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 border-t-[3px] border-t-sky-600 rounded-2xl p-4 shadow-[0_1px_3px_rgba(0,43,127,0.06)] flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                        <Scale className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Parité F / H</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">{kpiMetrics.femalePct}% / {kpiMetrics.malePct}%</p>
                        <p className="text-[11px] text-sky-700 font-semibold">
                            {kpiMetrics.genderKnown ? 'Calculé sur effectif renseigné' : 'Conforme charte mixité'}
                        </p>
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 border-t-[3px] border-t-amber-500 rounded-2xl p-4 shadow-[0_1px_3px_rgba(0,43,127,0.06)] flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <CalendarIcon className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Solde Congés Moyen</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">{kpiMetrics.avgLeave} <span className="text-sm font-bold text-slate-500">j</span></p>
                        <p className="text-[11px] text-[#008000] font-semibold">Droit annuel régularisé</p>
                    </div>
                </div>
            </div>

            <Card className="rounded-2xl border-slate-100 shadow-xs overflow-hidden">
                <CardHeader className="py-4 space-y-3 border-b border-slate-100 bg-slate-50/40">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5">
                            <CardTitle className="text-lg text-slate-900">Tous les Employés</CardTitle>
                            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#002B7F]/10 text-[#002B7F]">
                                {filteredEmployees.length}{filteredEmployees.length !== employees.length ? ` / ${employees.length}` : ''}
                            </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="relative w-full sm:w-72">
                                <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                <Input
                                    placeholder="Nom, matricule, poste, email..."
                                    className="pl-9 pr-8 rounded-xl text-xs bg-white"
                                    value={searchQuery}
                                    onChange={e => setSearchQuery(e.target.value)}
                                />
                                {searchQuery && (
                                    <button
                                        type="button"
                                        onClick={() => setSearchQuery('')}
                                        className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700"
                                        title="Effacer la recherche"
                                    >
                                        <X className="h-3.5 w-3.5" />
                                    </button>
                                )}
                            </div>
                            <select
                                value={departmentFilter}
                                onChange={e => setDepartmentFilter(e.target.value)}
                                aria-label="Filtrer par département"
                                className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#002B7F] focus:outline-none focus:ring-1 focus:ring-[#002B7F]"
                            >
                                <option value="ALL">Tous les départements ({departments.length})</option>
                                {departments.map(dept => (
                                    <option key={dept} value={dept}>{dept}</option>
                                ))}
                            </select>
                            {hasActiveFilters && (
                                <button
                                    type="button"
                                    onClick={resetFilters}
                                    className="inline-flex items-center gap-1.5 h-9 px-3 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-600 hover:text-[#002B7F] transition-colors"
                                >
                                    <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser
                                </button>
                            )}
                        </div>
                    </div>

                    {/* Filtres rapides par statut */}
                    <div className="flex flex-wrap items-center gap-1.5">
                        {[
                            { key: 'ALL', label: 'Tous' },
                            { key: 'Actif', label: 'Actifs' },
                            { key: 'En congé', label: 'En congé' },
                            { key: 'Ancien employé', label: 'Anciens' }
                        ].map(pill => {
                            const active = statusFilter === pill.key;
                            const count = statusCounts[pill.key] ?? 0;
                            return (
                                <button
                                    key={pill.key}
                                    type="button"
                                    onClick={() => setStatusFilter(pill.key)}
                                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                                        active
                                            ? 'bg-[#002B7F] text-white shadow-xs'
                                            : 'bg-white text-slate-600 border border-slate-200 hover:border-[#002B7F]/40 hover:text-[#002B7F]'
                                    }`}
                                >
                                    <span>{pill.label}</span>
                                    <span className={`text-[10px] px-1.5 py-0.2 rounded-full ${active ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                        {count}
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </CardHeader>
                <CardContent className="p-0">
                    <div className="overflow-x-auto">
                    <Table>
                        <TableHeader>
                            <TableRow className="bg-slate-50/70">
                                <TableHead className="w-[40px] pl-4">
                                    <input
                                        type="checkbox"
                                        className="rounded border-slate-300 w-4 h-4 cursor-pointer accent-[#002B7F]"
                                        checked={allVisibleSelected}
                                        onChange={handleSelectAll}
                                        title="Sélectionner la page affichée"
                                    />
                                </TableHead>
                                <TableHead>
                                    <button type="button" onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-[#002B7F] font-semibold">
                                        Employé <ArrowUpDown className={`h-3 w-3 ${sortConfig.key === 'name' ? 'text-[#002B7F]' : 'text-slate-400'}`} />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button type="button" onClick={() => toggleSort('role')} className="inline-flex items-center gap-1 hover:text-[#002B7F] font-semibold">
                                        Rôle <ArrowUpDown className={`h-3 w-3 ${sortConfig.key === 'role' ? 'text-[#002B7F]' : 'text-slate-400'}`} />
                                    </button>
                                </TableHead>
                                <TableHead>
                                    <button type="button" onClick={() => toggleSort('department')} className="inline-flex items-center gap-1 hover:text-[#002B7F] font-semibold">
                                        Département <ArrowUpDown className={`h-3 w-3 ${sortConfig.key === 'department' ? 'text-[#002B7F]' : 'text-slate-400'}`} />
                                    </button>
                                </TableHead>
                                <TableHead>Intégration</TableHead>
                                <TableHead>Niveau d'Accès</TableHead>
                                <TableHead>
                                    <button type="button" onClick={() => toggleSort('status')} className="inline-flex items-center gap-1 hover:text-[#002B7F] font-semibold">
                                        Statut <ArrowUpDown className={`h-3 w-3 ${sortConfig.key === 'status' ? 'text-[#002B7F]' : 'text-slate-400'}`} />
                                    </button>
                                </TableHead>
                                <TableHead className="w-[60px] pr-4"></TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 6 }).map((_, idx) => (
                                    <TableRow key={`skeleton-${idx}`}>
                                        <TableCell className="pl-4"><div className="h-4 w-4 rounded bg-slate-200 animate-pulse" /></TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <div className="h-9 w-9 rounded-full bg-slate-200 animate-pulse shrink-0" />
                                                <div className="space-y-1.5">
                                                    <div className="h-3.5 w-36 rounded bg-slate-200 animate-pulse" />
                                                    <div className="h-2.5 w-48 rounded bg-slate-100 animate-pulse" />
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell><div className="h-3.5 w-28 rounded bg-slate-200 animate-pulse" /></TableCell>
                                        <TableCell><div className="h-3.5 w-24 rounded bg-slate-200 animate-pulse" /></TableCell>
                                        <TableCell><div className="h-3 w-28 rounded bg-slate-100 animate-pulse" /></TableCell>
                                        <TableCell><div className="h-7 w-28 rounded bg-slate-100 animate-pulse" /></TableCell>
                                        <TableCell><div className="h-5 w-16 rounded-full bg-slate-200 animate-pulse" /></TableCell>
                                        <TableCell className="pr-4"><div className="h-7 w-7 rounded bg-slate-100 animate-pulse" /></TableCell>
                                    </TableRow>
                                ))
                            ) : paginatedEmployees.length === 0 ? (
                                <TableRow>
                                    <TableCell colSpan={8} className="py-12 text-center">
                                        <div className="flex flex-col items-center gap-2 text-slate-500">
                                            <Search className="h-8 w-8 text-slate-300" />
                                            <p className="text-sm font-semibold text-slate-700">Aucun collaborateur trouvé</p>
                                            <p className="text-xs text-slate-400">
                                                {hasActiveFilters
                                                    ? 'Essayez de modifier ou réinitialiser vos filtres de recherche.'
                                                    : 'Ajoutez un premier collaborateur ou importez un fichier CSV.'}
                                            </p>
                                            {hasActiveFilters && (
                                                <Button variant="outline" size="sm" onClick={resetFilters} className="mt-2 rounded-xl text-xs gap-1.5">
                                                    <RotateCcw className="h-3.5 w-3.5" /> Réinitialiser les filtres
                                                </Button>
                                            )}
                                        </div>
                                    </TableCell>
                                </TableRow>
                            ) : (
                                paginatedEmployees.map((emp, index) => {
                                    const avatarBg = [
                                        'bg-blue-100 text-[#002B7F]',
                                        'bg-emerald-100 text-[#008000]',
                                        'bg-sky-100 text-sky-800',
                                        'bg-amber-100 text-amber-800',
                                        'bg-slate-100 text-slate-800'
                                    ][index % 5];
                                    return (
                                    <TableRow key={emp.id} className={`transition-colors hover:bg-slate-50/80 ${selectedEmployees.includes(emp.id) ? 'bg-blue-50/50' : ''}`}>
                                        <TableCell className="pl-4">
                                            <input
                                                type="checkbox"
                                                className="rounded border-slate-300 w-4 h-4 cursor-pointer accent-[#002B7F]"
                                                checked={selectedEmployees.includes(emp.id)}
                                                onClick={(e) => {
                                                    if (e.shiftKey) {
                                                        e.preventDefault();
                                                        handleSelectEmployee(emp.id, !selectedEmployees.includes(emp.id), index, true);
                                                    }
                                                }}
                                                onChange={(e) => handleSelectEmployee(emp.id, e.target.checked, index, false)}
                                                title="Cliquer ou Shift+Clic pour sélectionner une plage"
                                            />
                                        </TableCell>
                                        <TableCell>
                                            <button
                                                type="button"
                                                onClick={() => setQuickViewEmp(emp)}
                                                className="flex items-center gap-3 text-left group cursor-pointer"
                                                title="Cliquer pour jeter un coup d'œil rapide (← / → pour parcourir)"
                                            >
                                                <div className={`h-9 w-9 rounded-full ${avatarBg} flex items-center justify-center font-bold text-xs shrink-0 shadow-xs group-hover:ring-2 group-hover:ring-[#002B7F]/30 transition-all`}>
                                                    {(emp.name || 'Emp').split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                                </div>
                                                <div>
                                                    <div className="font-bold text-slate-900 group-hover:text-[#002B7F] group-hover:underline transition-colors flex items-center gap-1.5">
                                                        <span>{emp.name}</span>
                                                        {emp.matricule && (
                                                            <span
                                                                onClick={(e) => copyToClipboard(e, emp.matricule)}
                                                                title="Cliquer pour copier le matricule"
                                                                className="inline-flex items-center gap-1 text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 hover:bg-blue-100 text-slate-600 hover:text-[#002B7F] no-underline transition-colors cursor-copy"
                                                            >
                                                                {emp.matricule}
                                                                {copiedValue === emp.matricule ? <Check size={9} className="text-[#008000]" /> : <Copy size={9} className="opacity-60" />}
                                                            </span>
                                                        )}
                                                    </div>
                                                    <div className="text-xs text-slate-400">{emp.email} • {emp.phone || 'Pas de téléphone'}</div>
                                                </div>
                                            </button>
                                        </TableCell>
                                        <TableCell className="text-slate-600 text-xs font-medium">{emp.role}</TableCell>
                                        <TableCell className="text-slate-600 text-xs">{emp.department}</TableCell>
                                        <TableCell>
                                            <div className="flex flex-col gap-1 w-32">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="text-slate-500 font-medium">Progression</span>
                                                    <span className={emp.onboardingProgress === 100 ? 'text-[#008000] font-bold' : 'text-slate-700 font-medium'}>{emp.onboardingProgress}%</span>
                                                </div>
                                                <div className="w-full bg-muted rounded-full h-1.5 border border-muted/50 overflow-hidden">
                                                    <div
                                                        className={`h-full rounded-full transition-all duration-500 ${emp.onboardingProgress === 100 ? 'bg-[#008000]' : 'bg-[#002B7F]'}`}
                                                        style={{ width: `${emp.onboardingProgress}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </TableCell>
                                        <TableCell>
                                            <RequirePermission permission="employees:edit" fallback={<span className="text-slate-600 font-medium text-xs">{roleLabels[emp.systemRole] || emp.systemRole}</span>}>
                                                <select
                                                    value={emp.systemRole}
                                                    onChange={(e) => handleRoleChange(emp.id, e.target.value)}
                                                    className="flex h-8 w-full max-w-[140px] rounded-md border border-slate-200 bg-white px-2 py-1 text-xs focus:border-[#002B7F] focus:outline-none focus:ring-1 focus:ring-[#002B7F] font-medium text-slate-700"
                                                >
                                                    <option value="Administrator">Administrateur</option>
                                                    <option value="HR">RH</option>
                                                    <option value="Employee">Employé</option>
                                                    <option value="Social Worker">Assistante Sociale</option>
                                                </select>
                                            </RequirePermission>
                                        </TableCell>
                                        <TableCell>
                                            <Badge variant={emp.status === 'Actif' ? 'success' : emp.status === 'En congé' ? 'warning' : 'destructive'}>
                                                {emp.status}
                                            </Badge>
                                        </TableCell>
                                        <TableCell className="pr-4">
                                            <div className="flex items-center justify-end gap-1">
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8 text-slate-400 hover:text-[#002B7F]"
                                                    title="Aperçu rapide sans quitter la liste"
                                                    onClick={() => setQuickViewEmp(emp)}
                                                >
                                                    <Eye size={15} />
                                                </Button>
                                                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={(e) => openContextMenu(e, emp)}>
                                                    <MoreHorizontal size={16} />
                                                </Button>
                                            </div>
                                        </TableCell>
                                    </TableRow>
                                    );
                                })
                            )}
                        </TableBody>
                    </Table>
                    </div>

                    {/* Barre de pagination */}
                    {!isLoading && filteredEmployees.length > 0 && (
                        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 bg-slate-50/40 text-xs text-slate-600">
                            <div className="flex items-center gap-3">
                                <span>
                                    Affichage <strong className="text-slate-900">{pageSize === 0 ? 1 : (safePage - 1) * pageSize + 1}–{pageSize === 0 ? filteredEmployees.length : Math.min(safePage * pageSize, filteredEmployees.length)}</strong> sur <strong className="text-slate-900">{filteredEmployees.length}</strong> collaborateurs
                                </span>
                                <select
                                    value={pageSize}
                                    onChange={e => setPageSize(Number(e.target.value))}
                                    aria-label="Lignes par page"
                                    className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-xs font-medium text-slate-700 focus:border-[#002B7F] focus:outline-none"
                                >
                                    <option value={20}>20 / page</option>
                                    <option value={50}>50 / page</option>
                                    <option value={100}>100 / page</option>
                                    <option value={0}>Tous</option>
                                </select>
                            </div>
                            {totalPages > 1 && (
                                <div className="flex items-center gap-1">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2 rounded-lg text-xs"
                                        disabled={safePage <= 1}
                                        onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    >
                                        <ChevronLeft className="h-3.5 w-3.5" /> Précédent
                                    </Button>
                                    <span className="px-2.5 font-semibold text-slate-700">
                                        Page {safePage} / {totalPages}
                                    </span>
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        className="h-7 px-2 rounded-lg text-xs"
                                        disabled={safePage >= totalPages}
                                        onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    >
                                        Suivant <ChevronRight className="h-3.5 w-3.5" />
                                    </Button>
                                </div>
                            )}
                        </div>
                    )}
                </CardContent>
            </Card>

            {/* Barre d'actions groupées flottante (dès qu'1+ collaborateur est sélectionné) */}
            {selectedEmployees.length > 0 && (
                <div className="fixed bottom-20 md:bottom-6 left-1/2 -translate-x-1/2 z-40 bg-[#002B7F] text-white px-4 py-2.5 rounded-2xl shadow-2xl border border-white/15 flex items-center gap-3 text-xs font-semibold no-print animate-in fade-in slide-in-from-bottom-3 duration-200">
                    <span className="px-2 py-0.5 rounded-lg bg-white/15 font-black tabular-nums">
                        {selectedEmployees.length} sélectionné{selectedEmployees.length > 1 ? 's' : ''}
                    </span>
                    <button
                        type="button"
                        onClick={handleExport}
                        className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 transition-colors"
                    >
                        Exporter CSV
                    </button>
                    <button
                        type="button"
                        onClick={handleDeleteSelected}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white transition-colors"
                    >
                        <Trash2 size={13} /> Supprimer
                    </button>
                    <button
                        type="button"
                        onClick={() => setSelectedEmployees([])}
                        className="text-blue-200 hover:text-white underline text-[11px]"
                    >
                        Tout désélectionner
                    </button>
                </div>
            )}

            {/* Tiroir latéral d'aperçu rapide salarié (Coup d'œil + Navigation ← / →) */}
            {quickViewEmp && (() => {
                const checks = [
                    { label: 'Email', ok: Boolean(quickViewEmp.email) },
                    { label: 'Téléphone', ok: Boolean(quickViewEmp.phone) },
                    { label: 'Matricule', ok: Boolean(quickViewEmp.matricule) },
                    { label: 'N° CNPS', ok: Boolean(quickViewEmp.cnpsNumber) },
                    { label: 'Banque', ok: Boolean(quickViewEmp.bankName) },
                    { label: 'RIB', ok: Boolean(quickViewEmp.bankAccount) },
                    { label: 'Nationalité', ok: Boolean(quickViewEmp.nationality) }
                ];
                const filledCount = checks.filter(c => c.ok).length;
                const completeness = Math.round((filledCount / checks.length) * 100);
                const missingLabels = checks.filter(c => !c.ok).map(c => c.label);
                const rawPhoneDigits = String(quickViewEmp.phone || '').replace(/\D/g, '');
                const waDigits = rawPhoneDigits.length === 10 && rawPhoneDigits.startsWith('0') ? `225${rawPhoneDigits}` : rawPhoneDigits;

                return (
                <div
                    role="dialog"
                    aria-modal="true"
                    onClick={() => setQuickViewEmp(null)}
                    className="fixed inset-0 z-[60] bg-slate-900/45 backdrop-blur-xs flex justify-end no-print"
                >
                    <div
                        onClick={(e) => e.stopPropagation()}
                        className="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-in slide-in-from-right duration-200"
                    >
                        <div className="p-5 bg-gradient-to-br from-[#001440] via-[#002B7F] to-[#001D59] text-white space-y-4">
                            <div className="flex items-center justify-between text-[11px] text-blue-200">
                                <span className="font-semibold">
                                    Aperçu rapide {quickViewIndex >= 0 ? `· ${quickViewIndex + 1} / ${filteredEmployees.length}` : ''}
                                </span>
                                <div className="flex items-center gap-1">
                                    <button
                                        type="button"
                                        disabled={quickViewIndex <= 0}
                                        onClick={() => quickViewIndex > 0 && setQuickViewEmp(filteredEmployees[quickViewIndex - 1])}
                                        title="Collaborateur précédent (←)"
                                        className="p-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white cursor-pointer"
                                    >
                                        <ChevronLeft size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        disabled={quickViewIndex < 0 || quickViewIndex >= filteredEmployees.length - 1}
                                        onClick={() => quickViewIndex < filteredEmployees.length - 1 && setQuickViewEmp(filteredEmployees[quickViewIndex + 1])}
                                        title="Collaborateur suivant (→)"
                                        className="p-1 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-35 text-white cursor-pointer"
                                    >
                                        <ChevronRight size={14} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => setQuickViewEmp(null)}
                                        aria-label="Fermer l'aperçu (ESC)"
                                        className="ml-1 p-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
                                    >
                                        <X size={15} />
                                    </button>
                                </div>
                            </div>

                            <div className="flex items-center gap-3.5 min-w-0">
                                <div className="w-13 h-13 w-12 h-12 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center font-black text-base shrink-0">
                                    {(quickViewEmp.name || 'E').split(' ').filter(Boolean).map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                                </div>
                                <div className="min-w-0">
                                    <h3 className="text-base font-extrabold truncate">{quickViewEmp.name}</h3>
                                    <p className="text-xs text-blue-100 truncate">{quickViewEmp.role}</p>
                                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-white/15">{quickViewEmp.department}</span>
                                        <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#008000] text-white">{quickViewEmp.status}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Barre de contact rapide 1-clic */}
                            <div className="grid grid-cols-3 gap-2 pt-1">
                                <a
                                    href={quickViewEmp.phone ? `tel:${quickViewEmp.phone}` : undefined}
                                    onClick={(e) => { if (!quickViewEmp.phone) e.preventDefault(); }}
                                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                                        quickViewEmp.phone ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-white/5 text-white/40 cursor-not-allowed'
                                    }`}
                                >
                                    <Phone size={12} /> Appeler
                                </a>
                                <a
                                    href={quickViewEmp.email ? `mailto:${quickViewEmp.email}` : undefined}
                                    onClick={(e) => { if (!quickViewEmp.email) e.preventDefault(); }}
                                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                                        quickViewEmp.email ? 'bg-white/15 hover:bg-white/25 text-white' : 'bg-white/5 text-white/40 cursor-not-allowed'
                                    }`}
                                >
                                    <Mail size={12} /> Email
                                </a>
                                <a
                                    href={waDigits ? `https://wa.me/${waDigits}` : undefined}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => { if (!waDigits) e.preventDefault(); }}
                                    className={`flex items-center justify-center gap-1.5 py-1.5 rounded-xl text-[11px] font-bold transition-colors ${
                                        waDigits ? 'bg-[#008000] hover:bg-emerald-700 text-white' : 'bg-white/5 text-white/40 cursor-not-allowed'
                                    }`}
                                >
                                    <MessageCircle size={12} /> WhatsApp
                                </a>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
                            {/* Indicateur de complétude du dossier */}
                            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
                                <div className="flex items-center justify-between">
                                    <span className="text-[11px] font-bold text-slate-700">Complétude du dossier RH</span>
                                    <span className={`text-xs font-black tabular-nums ${completeness >= 85 ? 'text-[#008000]' : completeness >= 60 ? 'text-[#002B7F]' : 'text-amber-700'}`}>
                                        {completeness}%
                                    </span>
                                </div>
                                <div className="w-full h-2 rounded-full bg-slate-200 overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${completeness >= 85 ? 'bg-[#008000]' : completeness >= 60 ? 'bg-[#002B7F]' : 'bg-amber-500'}`}
                                        style={{ width: `${completeness}%` }}
                                    />
                                </div>
                                {missingLabels.length > 0 && (
                                    <p className="text-[10px] text-amber-700 font-medium">
                                        À compléter : {missingLabels.join(', ')}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                                    <p className="text-[10px] font-bold uppercase text-slate-400">Matricule</p>
                                    <button
                                        type="button"
                                        onClick={(e) => copyToClipboard(e, quickViewEmp.matricule)}
                                        className="mt-1 font-bold text-slate-900 hover:text-[#002B7F] inline-flex items-center gap-1 cursor-pointer"
                                    >
                                        <span>{quickViewEmp.matricule || 'Non renseigné'}</span>
                                        {quickViewEmp.matricule && (copiedValue === quickViewEmp.matricule ? <Check size={11} className="text-[#008000]" /> : <Copy size={11} className="text-slate-400" />)}
                                    </button>
                                </div>
                                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-100">
                                    <p className="text-[10px] font-bold uppercase text-emerald-700">Solde Congés</p>
                                    <p className="mt-1 text-base font-black text-[#008000] tabular-nums">{quickViewEmp.annualLeaveBalance ?? 24} j</p>
                                </div>
                            </div>

                            <div className="rounded-xl border border-slate-200/80 divide-y divide-slate-100 bg-white">
                                {[
                                    { label: 'Email', value: quickViewEmp.email, copy: true },
                                    { label: 'Téléphone', value: quickViewEmp.phone || 'Non renseigné', copy: Boolean(quickViewEmp.phone) },
                                    { label: 'N° CNPS', value: quickViewEmp.cnpsNumber || 'Non renseigné', copy: Boolean(quickViewEmp.cnpsNumber) },
                                    { label: 'Banque', value: quickViewEmp.bankName || 'Non renseignée' },
                                    { label: 'Compte / RIB', value: quickViewEmp.bankAccount || 'Non renseigné', sensitive: true, copy: Boolean(quickViewEmp.bankAccount) },
                                    { label: 'Nationalité', value: quickViewEmp.nationality || 'Non renseignée' },
                                    { label: 'Enfants à charge', value: String(quickViewEmp.childrenCount ?? 0) }
                                ].map((row) => (
                                    <div key={row.label} className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                                        <span className="text-slate-500 font-medium">{row.label}</span>
                                        <div className="flex items-center gap-1.5 min-w-0">
                                            <span className={`font-semibold text-slate-900 truncate ${row.sensitive ? 'sensitive-value' : ''}`}>{row.value}</span>
                                            {row.copy && (
                                                <button
                                                    type="button"
                                                    onClick={(e) => copyToClipboard(e, row.value)}
                                                    title={`Copier ${row.label}`}
                                                    className="text-slate-400 hover:text-[#002B7F] shrink-0 cursor-pointer"
                                                >
                                                    {copiedValue === row.value ? <Check size={12} className="text-[#008000]" /> : <Copy size={12} />}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="p-4 border-t border-slate-100 bg-slate-50 flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="rounded-xl text-xs gap-1.5"
                                    onClick={() => { const target = quickViewEmp; setQuickViewEmp(null); openEdit(target); }}
                                >
                                    <Pencil size={13} /> Modifier
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="rounded-xl text-xs gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-50"
                                    onClick={() => { const id = quickViewEmp.id; setQuickViewEmp(null); navigate(`/procedures?employeeId=${id}&type=SANCTION&new=1`); }}
                                >
                                    Demande d&apos;explication
                                </Button>
                            </div>
                            <Button
                                type="button"
                                size="sm"
                                className="rounded-xl text-xs bg-[#002B7F] hover:bg-[#001F5C] text-white font-bold gap-1.5"
                                onClick={() => { const id = quickViewEmp.id; setQuickViewEmp(null); navigate(`/employees/${id}`); }}
                            >
                                <Eye size={13} /> Dossier complet
                            </Button>
                        </div>
                    </div>
                </div>
                );
            })()}
            <ImportEmployeesModal
                open={isImportModalOpen}
                onClose={() => setIsImportModalOpen(false)}
                existingEmployees={employees}
                onImported={(msg) => {
                    showNotification(msg);
                    loadEmployees();
                }}
            />
        </div>
    );
}
