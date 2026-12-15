import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Card, CardContent, CardHeader, CardTitle } from '../components/ui/card';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Check, X, Search, Calendar as CalendarIcon, CheckCircle2, Plus, List, User, Users, ChevronLeft, ChevronRight, Clock, Scale, Activity } from 'lucide-react';
import { useDebounce } from '../hooks/useDebounce';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '../components/ui/table';
import { motion, AnimatePresence } from 'framer-motion';
import { Calendar, dateFnsLocalizer } from 'react-big-calendar';
import format from 'date-fns/format';
import parse from 'date-fns/parse';
import startOfWeek from 'date-fns/startOfWeek';
import getDay from 'date-fns/getDay';
import fr from 'date-fns/locale/fr';
import 'react-big-calendar/lib/css/react-big-calendar.css';
import { useAuth } from '../context/AuthContext';
import { api } from '../lib/api';

const locales = {
    'fr': fr,
};

const localizer = dateFnsLocalizer({
    format,
    parse,
    startOfWeek,
    getDay,
    locales,
});

export function Leaves() {
    const { user } = useAuth();
    const [searchParams, setSearchParams] = useSearchParams();
    const userRole = user?.role || 'EMPLOYEE';
    const isManagerOrAdmin = ['MANAGER', 'Manager', 'ADMIN', 'Administrator', 'HR'].includes(userRole);
    const currentUserFullName = user?.name || '';

    const defaultTab = isManagerOrAdmin ? 'approvals' : 'calendar';
    const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || defaultTab);
    const [leaveRequests, setLeaveRequests] = useState([]);
    const [employeesList, setEmployeesList] = useState([]);
    const [notification, setNotification] = useState(null);
    const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [employeeProfile, setEmployeeProfile] = useState(null);
    const [teamSearch, setTeamSearch] = useState(() => searchParams.get('q') || '');
    const debouncedTeamSearch = useDebounce(teamSearch, 180);
    const [teamStatusFilter, setTeamStatusFilter] = useState(() => searchParams.get('status') || 'ALL');
    const [teamPage, setTeamPage] = useState(1);
    const TEAM_PAGE_SIZE = 15;

    useEffect(() => {
        const next = new URLSearchParams();
        if (activeTab && activeTab !== defaultTab) next.set('tab', activeTab);
        if (debouncedTeamSearch.trim()) next.set('q', debouncedTeamSearch.trim());
        if (teamStatusFilter !== 'ALL') next.set('status', teamStatusFilter);
        setSearchParams(next, { replace: true });
    }, [activeTab, debouncedTeamSearch, teamStatusFilter, defaultTab, setSearchParams]);

    // Aperçu de la demande : ce qu'elle coûtera en jours ouvrables, et qui
    // sera absent en même temps. Sans lui, le décompte se découvre après
    // validation et le chevauchement le matin venu.
    const [apercu, setApercu] = useState(null);

    const [leaveForm, setLeaveForm] = useState({
        employeeId: user?.id || '',
        type: 'Congé Annuel',
        startDate: '',
        endDate: '',
        reason: '',
        attachment: null
    });

    const DEFAULT_LEAVES = [];

    const loadLeaves = async () => {
        try {
            const { data } = await api.get(`/leaves`);
            if (Array.isArray(data) && data.length > 0) {
                let parsedLeaves = data.map(l => ({
                    id: l.id,
                    employee: `${l.employee?.firstName || ''} ${l.employee?.lastName || ''}`.trim() || 'Employé',
                    type: l.type,
                    duration: `${new Date(l.startDate).getDate()} ${new Date(l.startDate).toLocaleString('fr-FR', { month: 'short' })} - ${new Date(l.endDate).getDate()} ${new Date(l.endDate).toLocaleString('fr-FR', { month: 'short' })} (${l.durationDays} Jours)`,
                    durationDays: l.durationDays,
                    status: l.status === 'APPROVED' ? 'Approuvé' : l.status === 'REJECTED' ? 'Rejeté' : l.status === 'PENDING_HR' ? 'En attente RH' : 'En attente Manager',
                    rawStatus: l.status,
                    appliedOn: new Date(l.createdAt).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' }),
                    rawStart: new Date(l.startDate),
                    rawEnd: new Date(l.endDate)
                }));
                setLeaveRequests(parsedLeaves);
            } else {
                setLeaveRequests(DEFAULT_LEAVES);
            }
        } catch (error) {
            console.warn("Using fallback demo leaves", error);
            setLeaveRequests(DEFAULT_LEAVES);
        } finally {
            setIsLoading(false);
        }
    };

    const fetchProfile = async () => {
        try {
            const { data } = await api.get(`/employees/profile`);
            if (data) {
                setEmployeeProfile(data);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const fetchEmployees = async () => {
        try {
            const { data } = await api.get(`/employees`);
            if (data) {
                setEmployeesList(data.employees || data);
            }
        } catch (error) {
            console.error(error);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        loadLeaves();
        fetchProfile();
        if (isManagerOrAdmin) fetchEmployees();
    }, [userRole, isManagerOrAdmin]);

    const showNotification = (message) => {
        setNotification(message);
        setTimeout(() => setNotification(null), 3000);
    };

    const updateLeaveStatus = async (id, newStatus) => {
        try {
            const { data } = await api.put(`/leaves/${id}/status`, { status: newStatus === 'Approuvé' ? 'APPROVED' : 'REJECTED' });

            if (data) {
                await loadLeaves();
                showNotification(`Demande ${newStatus.toLowerCase()} avec succès.`);
            }
        } catch (error) {
            console.error(error);
        }
    };

    const handleApprove = (id) => updateLeaveStatus(id, 'Approuvé');
    const handleReject = (id) => updateLeaveStatus(id, 'Rejeté');

    const handleExportICS = (leave) => {
        const formatDate = (dateStr) => {
            const d = new Date(dateStr);
            return d.toISOString().replace(/-|:|\.\d+/g, '').substring(0, 15) + 'Z';
        };

        const icsContent = `BEGIN:VCALENDAR
VERSION:2.0
BEGIN:VEVENT
DTSTART:${formatDate(leave.rawStart)}
DTEND:${formatDate(leave.rawEnd)}
SUMMARY:${leave.type} - SIRH
DESCRIPTION:Congé validé via SIRH-SII
END:VEVENT
END:VCALENDAR`;

        const blob = new Blob([icsContent], { type: 'text/calendar;charset=utf-8' });
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `conge_${leave.type.replace(/\s+/g, '_')}.ics`;
        document.body.appendChild(a);
        a.click();
        a.remove();
    };

    /**
     * Aperçu, rechargé dès que les dates ou le bénéficiaire changent.
     *
     * Le décompte se fait en jours ouvrables — dimanches et jours fériés
     * déduits — alors qu'il se faisait en jours calendaires : un congé du
     * vendredi au lundi retirait quatre jours au lieu de deux.
     */
    useEffect(() => {
        const beneficiaire = (isManagerOrAdmin && leaveForm.employeeId) ? leaveForm.employeeId : user?.id;
        if (!isLeaveModalOpen || !beneficiaire || !leaveForm.startDate || !leaveForm.endDate) {
            setApercu(null);
            return;
        }
        if (new Date(leaveForm.endDate) < new Date(leaveForm.startDate)) {
            setApercu(null);
            return;
        }

        let vivant = true;
        api.get(`/leaves/apercu?employeeId=${beneficiaire}`
                + `&startDate=${leaveForm.startDate}&endDate=${leaveForm.endDate}`)
            .then((res) => { if (vivant && res?.data) setApercu(res.data); })
            .catch(() => { if (vivant) setApercu(null); });
        return () => { vivant = false; };
    }, [isLeaveModalOpen, leaveForm.startDate, leaveForm.endDate, leaveForm.employeeId, user?.id, isManagerOrAdmin]);

    const handleLeaveSubmit = async (e) => {
        e.preventDefault();
        if (!leaveForm.startDate || !leaveForm.endDate) {
            showNotification('Veuillez remplir tous les champs obligatoires.');
            return;
        }

        if (new Date(leaveForm.endDate) < new Date(leaveForm.startDate)) {
            showNotification('La date de fin ne peut pas être antérieure à la date de début.');
            return;
        }

        try {
            const formData = new FormData();
            formData.append('employeeId', (isManagerOrAdmin && leaveForm.employeeId) ? leaveForm.employeeId : user?.id);
            formData.append('type', leaveForm.type);
            formData.append('startDate', leaveForm.startDate);
            formData.append('endDate', leaveForm.endDate);
            formData.append('reason', leaveForm.reason);
            if (leaveForm.attachment) {
                formData.append('attachment', leaveForm.attachment);
            }

            const { data } = await api.post(`/leaves`, formData);

            if (data) {
                await loadLeaves();
                setIsLeaveModalOpen(false);
                setLeaveForm({ employeeId: user?.id || '', type: 'Congé Annuel', startDate: '', endDate: '', reason: '', attachment: null });
                showNotification('Demande de congé soumise avec succès.');
                setActiveTab('my-leaves');
            } else {
                showNotification('Erreur lors de la soumission de la demande.');
            }
        } catch (error) {
            console.error(error);
            showNotification('Erreur réseau. Veuillez réessayer.');
        }
    };

    const myLeaves = leaveRequests.filter(req => req.employee === currentUserFullName);
    const pendingApprovals = leaveRequests.filter(req => req.status.includes('En attente') && req.employee !== currentUserFullName);
    const allLeaves = leaveRequests;

    const currentYear = new Date().getFullYear();
    const leavesTakenThisYear = myLeaves
        .filter(req => req.status === 'Approuvé' && req.rawStart.getFullYear() === currentYear)
        .reduce((sum, req) => sum + (req.durationDays || 0), 0);

    return (
        <div className="flex-1 space-y-6 p-8 pt-6 bg-slate-50 min-h-[calc(100vh-4rem)] relative">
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

            {/* Request Leave Modal Overlay */}
            <AnimatePresence>
                {isLeaveModalOpen && (
                    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
                        <motion.div
                            initial={{ opacity: 0, scale: 0.95, y: 20 }}
                            animate={{ opacity: 1, scale: 1, y: 0 }}
                            exit={{ opacity: 0, scale: 0.95, y: 20 }}
                            className="bg-white rounded-xl shadow-xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
                        >
                            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between sticky top-0 bg-white z-10">
                                <h3 className="text-lg font-bold text-slate-900">Demander un Congé</h3>
                                <Button variant="ghost" size="icon" className="h-8 w-8 rounded-full text-slate-500 hover:text-slate-900 hover:bg-slate-100" onClick={() => setIsLeaveModalOpen(false)}>
                                    <X size={18} />
                                </Button>
                            </div>

                            <div className="px-6 py-6 overflow-y-auto">
                                <form id="request-leave-form" onSubmit={handleLeaveSubmit} className="space-y-4">
                                    {isManagerOrAdmin && activeTab === 'approvals' && (
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Soumettre pour l'Employé</label>
                                            <select
                                                value={leaveForm.employeeId}
                                                onChange={(e) => setLeaveForm({ ...leaveForm, employeeId: e.target.value })}
                                                className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2"
                                                required
                                            >
                                                <option value="" disabled>Sélectionner un employé</option>
                                                {employeesList.map(emp => (
                                                    <option key={emp.id} value={emp.id}>{emp.firstName} {emp.lastName} ({emp.positionTitle})</option>
                                                ))}
                                            </select>
                                        </div>
                                    )}
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-slate-700">Type de Congé</label>
                                        <select
                                            value={leaveForm.type}
                                            onChange={(e) => setLeaveForm({ ...leaveForm, type: e.target.value })}
                                            className="flex h-10 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                        >
                                            <option value="Congé Annuel">Congé Annuel</option>
                                            <option value="Congé Maladie">Congé Maladie</option>
                                            <option value="Congé Maternité">Congé Maternité</option>
                                            <option value="Congé Sans Solde">Congé Sans Solde</option>
                                        </select>
                                    </div>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Date de Début</label>
                                            <Input
                                                type="date"
                                                value={leaveForm.startDate}
                                                onChange={(e) => setLeaveForm({ ...leaveForm, startDate: e.target.value })}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-2">
                                            <label className="text-sm font-medium text-slate-700">Date de Fin</label>
                                            <Input
                                                type="date"
                                                value={leaveForm.endDate}
                                                onChange={(e) => setLeaveForm({ ...leaveForm, endDate: e.target.value })}
                                                required
                                            />
                                        </div>
                                    </div>
                                    {apercu && (
                                        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                                            <div className="flex items-baseline justify-between gap-3">
                                                <span className="text-sm font-semibold text-slate-800">
                                                    {apercu.jours} jour(s) décompté(s)
                                                </span>
                                                <span className="text-xs text-slate-500">
                                                    solde {apercu.soldeActuel} → {apercu.soldeApres}
                                                </span>
                                            </div>

                                            {apercu.jours !== apercu.joursCalendaires && (
                                                <p className="text-xs text-slate-500">
                                                    La période couvre {apercu.joursCalendaires} jour(s) calendaire(s) :
                                                    dimanches et jours fériés ne sont pas décomptés.
                                                </p>
                                            )}

                                            {apercu.feriesTraverses?.length > 0 && (
                                                <p className="text-xs text-slate-600">
                                                    Jour(s) férié(s) sur la période :{' '}
                                                    {apercu.feriesTraverses.map((f) => f.libelle).join(', ')}.
                                                </p>
                                            )}

                                            {!apercu.soldeSuffisant && (
                                                <p className="text-xs text-amber-700">
                                                    Le solde ne couvre pas cette demande. Elle reste possible :
                                                    la RH peut accorder une avance sur congés.
                                                </p>
                                            )}

                                            {apercu.couverture?.avertissement && (
                                                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg p-2">
                                                    {apercu.couverture.avertissement}
                                                </p>
                                            )}
                                        </div>
                                    )}

                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-slate-700">Motif (Optionnel)</label>
                                        <textarea
                                            value={leaveForm.reason}
                                            onChange={(e) => setLeaveForm({ ...leaveForm, reason: e.target.value })}
                                            className="flex min-h-[80px] w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm ring-offset-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-950 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
                                            placeholder="Brève description du motif de congé"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <label className="text-sm font-medium text-slate-700">Justificatif (JPEG, PNG, PDF - Max 5Mo)</label>
                                        <div className="flex items-center gap-2">
                                            <Input
                                                type="file"
                                                accept=".jpg,.jpeg,.png,.pdf"
                                                onChange={(e) => setLeaveForm({ ...leaveForm, attachment: e.target.files[0] })}
                                                className="cursor-pointer"
                                            />
                                        </div>
                                    </div>
                                </form>
                            </div>

                            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50 flex justify-end gap-3 sticky bottom-0">
                                <Button type="button" variant="outline" onClick={() => setIsLeaveModalOpen(false)}>Annuler</Button>
                                <Button type="submit" form="request-leave-form" className="bg-blue-600 hover:bg-blue-700 text-white">Soumettre la Demande</Button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h2 className="text-2xl md:text-3xl font-extrabold tracking-tight text-slate-900">Congés & Absences</h2>
                    <p className="text-slate-400 text-sm font-medium mt-0.5">Suivi des plannings, soldes légaux et flux d'approbation d'équipe.</p>
                </div>
                <div className="flex items-center space-x-2">
                    <Button className="gap-2 bg-[#002B7F] hover:bg-[#001F5C] text-white shadow-xs rounded-xl text-xs font-semibold" onClick={() => setIsLeaveModalOpen(true)}>
                        <Plus size={16} /> Demander un Congé
                    </Button>
                </div>
            </div>

            {/* 4 CARTES KPI ENTERPRISE SII (fond blanc net, liseré corporate, zéro emoji) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white border border-slate-200/80 border-t-[3px] border-t-[#002B7F] rounded-2xl p-4 shadow-[0_1px_3px_rgba(0,43,127,0.06)] flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-blue-50 text-[#002B7F] flex items-center justify-center shrink-0">
                        <Activity className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Taux de Présence</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">96.2%</p>
                        <p className="text-[11px] text-[#008000] font-semibold">Présentéisme optimal</p>
                    </div>
                </div>

                <div className="bg-white border border-slate-200/80 border-t-[3px] border-t-[#008000] rounded-2xl p-4 shadow-[0_1px_3px_rgba(0,43,127,0.06)] flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-emerald-50 text-[#008000] flex items-center justify-center shrink-0">
                        <CalendarIcon className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Congés en Cours</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">8 <span className="text-sm font-bold text-slate-500">salariés</span></p>
                        <p className="text-[11px] text-slate-500 font-medium">Absences planifiées</p>
                    </div>
                </div>

                <button
                    type="button"
                    onClick={() => { if (isManagerOrAdmin) { setActiveTab('approvals'); setTeamStatusFilter('PENDING'); setTeamPage(1); } }}
                    className="bg-white border border-slate-200/80 border-t-[3px] border-t-amber-500 hover:shadow-md rounded-2xl p-4 shadow-[0_1px_3px_rgba(0,43,127,0.06)] flex items-center gap-3.5 text-left transition-all cursor-pointer"
                >
                    <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                        <Clock className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">En Attente Validation</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">{pendingApprovals.length} <span className="text-sm font-bold text-slate-500">demande{pendingApprovals.length > 1 ? 's' : ''}</span></p>
                        <p className="text-[11px] text-amber-700 font-semibold">Cliquer pour traiter sous 48h</p>
                    </div>
                </button>

                <div className="bg-white border border-slate-200/80 border-t-[3px] border-t-sky-600 rounded-2xl p-4 shadow-[0_1px_3px_rgba(0,43,127,0.06)] flex items-center gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center shrink-0">
                        <Scale className="h-5 w-5" />
                    </div>
                    <div>
                        <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Solde Moyen d&apos;Équipe</p>
                        <p className="text-2xl font-black text-slate-900 tabular-nums">22.4 <span className="text-sm font-bold text-slate-500">j</span></p>
                        <p className="text-[11px] text-[#002B7F] font-semibold">Droits annuels acquis</p>
                    </div>
                </div>
            </div>

            {/* Tabs Navigation (Segmenté SII) */}
            <div className="inline-flex flex-wrap gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs mb-6">
                {isManagerOrAdmin && (
                    <button
                        onClick={() => setActiveTab('approvals')}
                        className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'approvals' ? 'bg-[#002B7F] text-white shadow-xs' : 'text-slate-600 hover:text-[#002B7F] hover:bg-slate-50'}`}
                    >
                        <Check size={15} /> Demandes & Approbations
                        {pendingApprovals.length > 0 && (
                            <span className={`ml-1 text-[10px] px-1.5 py-0.5 rounded-full font-bold ${activeTab === 'approvals' ? 'bg-white/20 text-white' : 'bg-rose-500 text-white'}`}>{pendingApprovals.length}</span>
                        )}
                    </button>
                )}
                <button
                    onClick={() => setActiveTab('calendar')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'calendar' ? 'bg-[#002B7F] text-white shadow-xs' : 'text-slate-600 hover:text-[#002B7F] hover:bg-slate-50'}`}
                >
                    <CalendarIcon size={15} /> Planning Calendrier
                </button>
                <button
                    onClick={() => setActiveTab('my-leaves')}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${activeTab === 'my-leaves' ? 'bg-[#002B7F] text-white shadow-xs' : 'text-slate-600 hover:text-[#002B7F] hover:bg-slate-50'}`}
                >
                    <User size={15} /> Mes Demandes Personnelles
                </button>
            </div>

            {/* Tab: My Leaves */}
            {activeTab === 'my-leaves' && (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="grid gap-4 md:grid-cols-3">
                        <Card>
                            <CardHeader className="pb-2 text-sm font-medium text-slate-500">Solde Congés Annuels</CardHeader>
                            <CardContent className="text-3xl font-bold text-slate-900">{employeeProfile?.annualLeaveBalance ?? '--'} <span className="text-xl text-slate-500 font-medium">Jours</span></CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2 text-sm font-medium text-slate-500">En cours d'examen</CardHeader>
                            <CardContent className="text-3xl font-bold text-amber-600">{myLeaves.filter(req => req.status.includes('En attente')).length}</CardContent>
                        </Card>
                        <Card>
                            <CardHeader className="pb-2 text-sm font-medium text-slate-500">Posés cette année</CardHeader>
                            <CardContent className="text-3xl font-bold text-emerald-600">{leavesTakenThisYear} <span className="text-xl text-emerald-500 font-medium">Jours</span></CardContent>
                        </Card>
                    </div>

                    <Card>
                        <CardHeader>
                            <CardTitle className="text-lg">Historique de mes demandes</CardTitle>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Type de Congé</TableHead>
                                        <TableHead>Durée</TableHead>
                                        <TableHead>Date de demande</TableHead>
                                        <TableHead>Statut</TableHead>
                                        <TableHead className="text-right">Agenda</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {myLeaves.map((req) => (
                                        <TableRow key={req.id}>
                                            <TableCell className="font-medium text-slate-900">{req.type}</TableCell>
                                            <TableCell className="text-slate-600">{req.duration}</TableCell>
                                            <TableCell className="text-slate-500">{req.appliedOn}</TableCell>
                                            <TableCell>
                                                <Badge variant={req.status === 'Approuvé' ? 'success' : req.status.includes('En attente') ? 'warning' : 'destructive'}>
                                                    {req.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {req.status === 'Approuvé' && (
                                                    <Button size="sm" variant="outline" className="h-7 text-xs border-blue-200 text-blue-700 bg-blue-50/50 hover:bg-blue-100" onClick={() => handleExportICS(req)}>
                                                        <CalendarIcon size={12} className="mr-1" /> .ics
                                                    </Button>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {myLeaves.length === 0 && (
                                        <TableRow><TableCell colSpan={4} className="text-center py-6 text-slate-500">Aucune demande de congé.</TableCell></TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                </div>
            )}

            {/* Tab: Approvals */}
            {isManagerOrAdmin && activeTab === 'approvals' && (() => {
                const normalize = (s = '') => s.toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
                const teamAll = allLeaves.filter(req => req.employee !== currentUserFullName);
                const q = normalize(debouncedTeamSearch.trim());
                const teamFiltered = teamAll.filter(req => {
                    if (teamStatusFilter === 'PENDING' && !req.status.includes('En attente')) return false;
                    if (teamStatusFilter === 'APPROVED' && req.status !== 'Approuvé') return false;
                    if (teamStatusFilter === 'REJECTED' && req.status !== 'Rejeté') return false;
                    if (!q) return true;
                    return normalize(`${req.employee} ${req.type} ${req.duration} ${req.status}`).includes(q);
                });
                const totalTeamPages = Math.max(1, Math.ceil(teamFiltered.length / TEAM_PAGE_SIZE));
                const safeTeamPage = Math.min(teamPage, totalTeamPages);
                const teamPaginated = teamFiltered.slice((safeTeamPage - 1) * TEAM_PAGE_SIZE, safeTeamPage * TEAM_PAGE_SIZE);

                return (
                <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                     <Card className="bg-gradient-to-br from-[#002B7F] to-blue-800 text-white border-0 shadow-md">
                        <CardHeader className="pb-2 text-sm font-medium text-blue-100">Actions d'Approbation</CardHeader>
                        <CardContent>
                            <div className="text-4xl font-bold">{pendingApprovals.length}</div>
                            <p className="text-blue-200 text-xs mt-1">Demandes de congés de votre équipe en attente.</p>
                        </CardContent>
                    </Card>

                    <Card className="rounded-2xl overflow-hidden">
                        <CardHeader className="space-y-3 border-b border-slate-100 bg-slate-50/40">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                                <div className="flex items-center gap-2">
                                    <CardTitle className="text-lg">Toutes les demandes de l'équipe</CardTitle>
                                    <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-[#002B7F]/10 text-[#002B7F]">
                                        {teamFiltered.length}
                                    </span>
                                </div>
                                <div className="relative w-full sm:w-64">
                                    <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                                    <Input
                                        placeholder="Collaborateur, type..."
                                        value={teamSearch}
                                        onChange={(e) => { setTeamSearch(e.target.value); setTeamPage(1); }}
                                        className="pl-9 pr-8 h-9 rounded-xl text-xs bg-white"
                                    />
                                    {teamSearch && (
                                        <button type="button" onClick={() => { setTeamSearch(''); setTeamPage(1); }} className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-700">
                                            <X className="h-3.5 w-3.5" />
                                        </button>
                                    )}
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                                {[
                                    { key: 'ALL', label: 'Toutes', count: teamAll.length },
                                    { key: 'PENDING', label: 'En attente', count: teamAll.filter(r => r.status.includes('En attente')).length },
                                    { key: 'APPROVED', label: 'Approuvées', count: teamAll.filter(r => r.status === 'Approuvé').length },
                                    { key: 'REJECTED', label: 'Rejetées', count: teamAll.filter(r => r.status === 'Rejeté').length },
                                ].map((pill) => (
                                    <button
                                        key={pill.key}
                                        type="button"
                                        onClick={() => { setTeamStatusFilter(pill.key); setTeamPage(1); }}
                                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold transition-all ${
                                            teamStatusFilter === pill.key
                                                ? 'bg-[#002B7F] text-white shadow-xs'
                                                : 'bg-white text-slate-600 border border-slate-200 hover:border-[#002B7F]/40 hover:text-[#002B7F]'
                                        }`}
                                    >
                                        <span>{pill.label}</span>
                                        <span className={`text-[10px] px-1.5 rounded-full ${teamStatusFilter === pill.key ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'}`}>
                                            {pill.count}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </CardHeader>
                        <CardContent className="p-0">
                            <Table>
                                <TableHeader>
                                    <TableRow className="bg-slate-50/70">
                                        <TableHead>Employé</TableHead>
                                        <TableHead>Type de Congé</TableHead>
                                        <TableHead>Durée</TableHead>
                                        <TableHead>Statut</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {teamPaginated.map((req) => (
                                        <TableRow key={req.id}>
                                            <TableCell className="font-medium text-slate-900">{req.employee}</TableCell>
                                            <TableCell className="text-slate-600">{req.type}</TableCell>
                                            <TableCell className="text-slate-600">{req.duration}</TableCell>
                                            <TableCell>
                                                <Badge variant={req.status === 'Approuvé' ? 'success' : req.status.includes('En attente') ? 'warning' : 'destructive'}>
                                                    {req.status}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-right">
                                                {((userRole === 'Manager' || userRole === 'MANAGER') && req.rawStatus === 'PENDING') ||
                                                  (['HR', 'ADMIN', 'Administrator'].includes(userRole) && (req.rawStatus === 'PENDING' || req.rawStatus === 'PENDING_HR')) ? (
                                                    <div className="flex justify-end gap-2">
                                                        <Button
                                                            size="sm"
                                                            onClick={() => handleApprove(req.id)}
                                                            className="h-8 bg-[#008000] hover:bg-emerald-700 text-white font-bold"
                                                        >
                                                            <Check size={14} className="mr-1" /> Valider
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            onClick={() => handleReject(req.id)}
                                                            className="h-8 bg-rose-600 hover:bg-rose-700 text-white font-bold"
                                                        >
                                                            <X size={14} className="mr-1" /> Refuser
                                                        </Button>
                                                    </div>
                                                ) : (
                                                    <span className="text-xs font-medium text-slate-400 bg-slate-100 px-3 py-1.5 rounded-full inline-block">Déjà Traité / En attente autre niveau</span>
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                    {teamPaginated.length === 0 && (
                                        <TableRow><TableCell colSpan={5} className="text-center py-8 text-slate-500">Aucune demande correspondante.</TableCell></TableRow>
                                    )}
                                </TableBody>
                            </Table>
                            {totalTeamPages > 1 && (
                                <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100 bg-slate-50/40 text-xs text-slate-600">
                                    <span>Page <strong>{safeTeamPage}</strong> / {totalTeamPages} ({teamFiltered.length} demandes)</span>
                                    <div className="flex items-center gap-1.5">
                                        <Button variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={safeTeamPage <= 1} onClick={() => setTeamPage(p => Math.max(1, p - 1))}>
                                            <ChevronLeft className="h-3.5 w-3.5" /> Précédent
                                        </Button>
                                        <Button variant="outline" size="sm" className="h-7 px-2 text-xs" disabled={safeTeamPage >= totalTeamPages} onClick={() => setTeamPage(p => Math.min(totalTeamPages, p + 1))}>
                                            Suivant <ChevronRight className="h-3.5 w-3.5" />
                                        </Button>
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>
                </div>
                );
            })()}

            {/* Tab: Calendar */}
            {activeTab === 'calendar' && (
                <Card className="animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <CardHeader>
                        <CardTitle className="text-lg">Planning Global</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <div className="h-[600px] mt-4">
                            <Calendar
                                localizer={localizer}
                                events={allLeaves.map(req => {
                                    return {
                                        title: `${req.employee} (${req.type})`,
                                        start: req.rawStart || new Date(),
                                        end: req.rawEnd || new Date(),
                                        status: req.status,
                                        allDay: true,
                                    };
                                })}
                                startAccessor="start"
                                endAccessor="end"
                                style={{ height: '100%' }}
                                messages={{
                                    next: "Suivant",
                                    previous: "Précédent",
                                    today: "Aujourd'hui",
                                    month: "Mois",
                                    week: "Semaine",
                                    day: "Jour",
                                    agenda: "Agenda"
                                }}
                                culture="fr"
                                eventPropGetter={(event) => {
                                    const backgroundColor = event.status === 'Approuvé' ? '#10b981' : event.status === 'Rejeté' ? '#ef4444' : '#f59e0b';
                                    return { style: { backgroundColor, borderRadius: '4px', border: 'transparent' } };
                                }}
                            />
                        </div>
                    </CardContent>
                </Card>
            )}

        </div>
    );
}
