import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '../components/ui/card';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';
import { Badge } from '../components/ui/badge';
import { Button } from '../components/ui/button';
import { 
    ChevronLeft, 
    User, 
    Mail, 
    Briefcase, 
    Calendar, 
    Award, 
    Monitor, 
    TrendingUp, 
    Shield, 
    MapPin,
    Phone,
    Star,
    FolderOpen,
    Upload,
    Download,
    FileText,
    Trash2,
    X,
    History,
    Gavel,
    TrendingDown,
    Plus,
    CheckCircle2,
    ShieldCheck
} from 'lucide-react';
import { motion } from 'framer-motion';

/** Libellés des documents émis. Le code interne n'a pas à s'afficher tel quel. */
const LIBELLES_DOCUMENT = {
    ATTESTATION_TRAVAIL: 'Attestation de travail',
    BULLETIN_PAIE: 'Bulletin de paie',
    CONTRAT_TRAVAIL: 'Contrat de travail',
    CERTIFICAT_TRAVAIL: 'Certificat de travail',
    ATTESTATION_CESSATION: "Attestation de cessation d'emploi",
    RECU_SOLDE_TOUT_COMPTE: 'Reçu pour solde de tout compte'
};


export function EmployeeProfile() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    
    const [employee, setEmployee] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [activeTab, setActiveTab] = useState('competences');
    const [personnelDocs, setPersonnelDocs] = useState([]);
    const [showUploadModal, setShowUploadModal] = useState(false);
    const [uploadForm, setUploadForm] = useState({ title: '', type: 'Contrat' });
    const [uploadFile, setUploadFile] = useState(null);
    const [isUploading, setIsUploading] = useState(false);
    const [careerHistory, setCareerHistory] = useState([]);
    const [timelineEvents, setTimelineEvents] = useState([]);
    const [disciplinaryRecords, setDisciplinaryRecords] = useState([]);
    const [showDisciplinaryModal, setShowDisciplinaryModal] = useState(false);
    const [disciplinaryForm, setDisciplinaryForm] = useState({ date: new Date().toISOString().split('T')[0], type: 'Warning', reason: '', sanction: '' });
    const [showHistoryModal, setShowHistoryModal] = useState(false);
    const [historyForm, setHistoryForm] = useState({ eventDate: new Date().toISOString().split('T')[0], type: 'PROMOTION', previousValue: '', newValue: '', comment: '' });
    
    const [issuedDocs, setIssuedDocs] = useState([]);

    const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000';
    const token = localStorage.getItem('sirh_token');
    const isHrOrAdmin = ['HR', 'ADMIN', 'Administrator'].includes(user?.role);

    // Registre des attestations émises pour ce collaborateur
    const fetchIssuedDocs = async () => {
        try {
            const res = await fetch(`${API_URL}/api/documents/issued/${id}`, {
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) setIssuedDocs(await res.json());
        } catch (err) {
            console.error('Erreur chargement attestations émises', err);
        }
    };

    const handleRevokeDocument = async (doc) => {
        const reason = window.prompt(
            "Motif de la révocation (visible lors d'une vérification) :",
            'Attestation émise par erreur'
        );
        if (reason === null) return;
        try {
            const res = await fetch(`${API_URL}/api/documents/issued/${doc.id}/revoke`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({ reason })
            });
            if (res.ok) fetchIssuedDocs();
            else {
                const data = await res.json().catch(() => ({}));
                alert(data.error || 'Révocation impossible.');
            }
        } catch (err) {
            alert('Erreur serveur lors de la révocation.');
        }
    };

    useEffect(() => {
        let active = true;
        const fetchEmployee = async () => {
            if (!id) {
                if (active) {
                    setError('Identifiant collaborateur manquant.');
                    setLoading(false);
                }
                return;
            }
            setLoading(true);
            setError(null);
            const headers = token ? { Authorization: `Bearer ${token}` } : {};
            try {
                const empRes = await fetch(`${API_URL}/api/employees/${id}`, { headers });
                if (!empRes.ok) {
                    const errBody = await empRes.json().catch(() => ({}));
                    throw new Error(errBody.error || 'Collaborateur introuvable.');
                }
                const empData = await empRes.json();
                if (!active) return;
                setEmployee(empData);

                // Chargement parallèle non bloquant des sous-dossiers (documents, parcours, disciplinaire, attestations)
                const [docsRes, careerRes, discRes, issuedRes] = await Promise.allSettled([
                    fetch(`${API_URL}/api/documents/employee/${id}`, { headers }),
                    fetch(`${API_URL}/api/career/${id}`, { headers }),
                    fetch(`${API_URL}/api/disciplinary/${id}`, { headers }),
                    fetch(`${API_URL}/api/documents/issued/${id}`, { headers })
                ]);

                if (!active) return;
                if (docsRes.status === 'fulfilled' && docsRes.value.ok) {
                    const d = await docsRes.value.json().catch(() => []);
                    if (Array.isArray(d)) setPersonnelDocs(d);
                }
                if (careerRes.status === 'fulfilled' && careerRes.value.ok) {
                    const c = await careerRes.value.json().catch(() => []);
                    if (Array.isArray(c)) {
                        setCareerHistory(c);
                        setTimelineEvents(c);
                    }
                }
                if (discRes.status === 'fulfilled' && discRes.value.ok) {
                    const dr = await discRes.value.json().catch(() => []);
                    if (Array.isArray(dr)) setDisciplinaryRecords(dr);
                }
                if (issuedRes.status === 'fulfilled' && issuedRes.value.ok) {
                    const iss = await issuedRes.value.json().catch(() => []);
                    if (Array.isArray(iss)) setIssuedDocs(iss);
                }
            } catch (err) {
                if (active) setError(err.message || 'Impossible de charger la fiche collaborateur.');
            } finally {
                if (active) setLoading(false);
            }
        };

        fetchEmployee();
        return () => { active = false; };
    }, [id, API_URL, token]);

    if (loading) {
        return (
            <div className="flex-1 p-8 flex justify-center items-center h-[calc(100vh-4rem)]">
                <span className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full"></span>
            </div>
        );
    }

    if (error || !employee) {
        return (
            <div className="flex-1 p-8">
                <div className="bg-red-50 text-red-700 p-6 rounded-lg flex items-center justify-between shadow-sm">
                    <div>
                        <h3 className="font-bold text-lg">Erreur</h3>
                        <p>{error || "Employé introuvable."}</p>
                    </div>
                    <Button onClick={() => navigate('/employees')} variant="outline" className="border-red-200 text-red-700 hover:bg-red-100">
                        Retour à l'annuaire
                    </Button>
                </div>
            </div>
        );
    }

    const formatDate = (dateString) => {
        if (!dateString) return 'N/A';
        return new Date(dateString).toLocaleDateString('fr-FR', {
            year: 'numeric', month: 'long', day: 'numeric'
        });
    };

    const calculateAge = (dateString) => {
        if (!dateString) return null;
        const today = new Date();
        const birthDate = new Date(dateString);
        let age = today.getFullYear() - birthDate.getFullYear();
        const m = today.getMonth() - birthDate.getMonth();
        if (m < 0 || (m === 0 && today.getDate() < birthDate.getDate())) age--;
        return age;
    };

    const getStatusColor = (status) => {
        switch(status) {
            case 'ACTIVE': return 'success';
            case 'ON_LEAVE': return 'warning';
            case 'TERMINATED': return 'destructive';
            default: return 'secondary';
        }
    };

    const getStatusText = (status) => {
        switch(status) {
            case 'ACTIVE': return 'Actif';
            case 'ON_LEAVE': return 'En Congé';
            case 'TERMINATED': return 'Ancien';
            default: return status;
        }
    };

    const handleUploadDoc = async (e) => {
        e.preventDefault();
        if (!uploadFile) return;
        setIsUploading(true);
        try {
            const formData = new FormData();
            formData.append('file', uploadFile);
            formData.append('title', uploadForm.title);
            formData.append('type', uploadForm.type);
            const res = await fetch(`${API_URL}/api/documents/employee/${id}/upload`, {
                method: 'POST',
                headers: { 'Authorization': `Bearer ${token}` },
                body: formData
            });
            if (res.ok) {
                const newDoc = await res.json();
                setPersonnelDocs(prev => [newDoc, ...prev]);
                setShowUploadModal(false);
                setUploadForm({ title: '', type: 'Contrat' });
                setUploadFile(null);
            }
        } catch (err) {
            console.error('Upload error', err);
        } finally {
            setIsUploading(false);
        }
    };

    const docTypeIcon = (type) => {
        const icons = { Contrat: '📜', Identité: '🪹', Diplôme: '🎓', Paie: '💰', Avenant: '✍️', Médical: '🏥', Autre: '📁' };
        return icons[type] || '📁';
    };

    const handleAddDisciplinary = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`${API_URL}/api/disciplinary/${id}`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(disciplinaryForm)
            });
            if (res.ok) {
                const newRecord = await res.json();
                setDisciplinaryRecords(prev => [newRecord, ...prev]);
                setShowDisciplinaryModal(false);
                setDisciplinaryForm({ date: new Date().toISOString().split('T')[0], type: 'Warning', reason: '', sanction: '' });
            }
        } catch (err) {
            console.error('Error adding disciplinary record', err);
        }
    };

    const handleAddHistory = async (e) => {
        e.preventDefault();
        try {
            const res = await fetch(`${API_URL}/api/career/${id}`, {
                method: 'POST',
                headers: { 
                    'Authorization': `Bearer ${token}`,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(historyForm)
            });
            if (res.ok) {
                const newEvent = await res.json();
                setCareerHistory(prev => [newEvent, ...prev]);
                setShowHistoryModal(false);
                setHistoryForm({ eventDate: new Date().toISOString().split('T')[0], type: 'PROMOTION', previousValue: '', newValue: '', comment: '' });
            }
        } catch (err) {
            console.error('Error adding history event', err);
        }
    };

    // Prepare Radar Data (Mocking expected vs actual based on skills)
    const radarData = employee?.skills?.length > 0 
        ? employee.skills.map(s => ({
            subject: s.skillName || 'Inconnu',
            A: s.proficiencyLevel === 'Expert' ? 95 : s.proficiencyLevel === 'Avancé' ? 80 : s.proficiencyLevel === 'Intermédiaire' ? 60 : 35,
            fullMark: 100,
        }))
        : [
            { subject: 'Leadership', A: 80, fullMark: 100 },
            { subject: 'Communication', A: 90, fullMark: 100 },
            { subject: 'Technique', A: 60, fullMark: 100 },
            { subject: 'Gestion', A: 70, fullMark: 100 },
            { subject: 'Innovation', A: 85, fullMark: 100 },
        ];

    return (
        <div className="flex-1 space-y-6 p-8 pt-6 bg-slate-50 min-h-[calc(100vh-4rem)] overflow-y-auto">
            {/* Header / Navigation */}
            <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
                <div className="flex items-center gap-3.5">
                    <Button 
                        variant="outline" 
                        className="p-2 bg-white border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl"
                        onClick={() => navigate('/employees')}
                    >
                        <ChevronLeft size={20} />
                    </Button>
                    <div>
                        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Dossier Collaborateur</h2>
                        <p className="text-slate-500 text-xs font-medium">Vue complète des informations, compétences, pièces et parcours RH.</p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 no-print">
                    {employee.phone && (
                        <a
                            href={`tel:${employee.phone}`}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-[#002B7F]/40 hover:text-[#002B7F] text-xs font-bold text-slate-700 transition-colors"
                        >
                            <Phone size={14} /> Appeler
                        </a>
                    )}
                    {employee.email && (
                        <a
                            href={`mailto:${employee.email}`}
                            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-200 bg-white hover:border-[#002B7F]/40 hover:text-[#002B7F] text-xs font-bold text-slate-700 transition-colors"
                        >
                            <Mail size={14} /> Email
                        </a>
                    )}
                    {isHrOrAdmin && (
                        <Button
                            variant="outline"
                            size="sm"
                            className="rounded-xl text-xs font-bold border-amber-300 text-amber-800 hover:bg-amber-50 gap-1.5"
                            onClick={() => navigate(`/procedures?employeeId=${employee.id}&type=SANCTION&new=1`)}
                        >
                            <Gavel size={14} /> Demande d&apos;explication
                        </Button>
                    )}
                    <Button
                        size="sm"
                        className="rounded-xl text-xs font-bold bg-[#002B7F] hover:bg-[#001F5C] text-white gap-1.5"
                        onClick={() => window.print()}
                    >
                        <FileText size={14} /> Imprimer A4
                    </Button>
                </div>
            </div>

            {/* Top Section : Identité Visuelle Enterprise SII */}
            <div className="bg-white rounded-2xl shadow-[0_2px_10px_rgba(0,43,127,0.06)] border border-slate-200/80 overflow-hidden">
                <div className="h-2.5 bg-gradient-to-r from-[#001440] via-[#002B7F] to-[#008000]" />
                <div className="p-6 md:p-8 flex flex-col md:flex-row items-center md:items-start gap-7">
                    <div className="w-24 h-24 md:w-28 md:h-28 rounded-2xl bg-gradient-to-br from-[#001440] to-[#002B7F] flex items-center justify-center text-white text-3xl font-black shadow-lg shrink-0">
                        {employee?.firstName?.[0] || ''}{employee?.lastName?.[0] || ''}
                    </div>
                    
                    <div className="flex-1 text-center md:text-left space-y-2.5 min-w-0">
                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5">
                            <h1 className="text-2xl md:text-3xl font-extrabold text-slate-900">
                                {employee.firstName} {employee.lastName}
                            </h1>
                            <Badge variant={getStatusColor(employee.status)}>
                                {getStatusText(employee.status)}
                            </Badge>
                            {employee.matricule && (
                                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                    {employee.matricule}
                                </span>
                            )}
                        </div>
                        
                        <div className="text-base text-slate-600 font-semibold flex flex-wrap items-center justify-center md:justify-start gap-2">
                            <Briefcase size={16} className="text-[#002B7F]"/>
                            <span>{employee.positionTitle || 'Collaborateur'}</span>
                            <span className="text-slate-300">·</span>
                            <span className="text-[#002B7F]">{employee.department || 'SII Côte d’Ivoire'}</span>
                        </div>

                        <div className="flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 mt-4 pt-4 border-t border-slate-100 text-xs font-medium text-slate-600">
                            <div className="flex items-center gap-1.5">
                                <Mail size={14} className="text-slate-400"/>
                                {employee.email}
                            </div>
                            {employee.phone && (
                                <div className="flex items-center gap-1.5">
                                    <Phone size={14} className="text-slate-400"/>
                                    {employee.phone}
                                </div>
                            )}
                            <div className="flex items-center gap-1.5">
                                <Calendar size={14} className="text-slate-400"/>
                                Embauché(e) le {formatDate(employee.hireDate)}
                            </div>
                            {employee.manager && (
                                <div className="flex items-center gap-1.5">
                                    <Shield size={14} className="text-slate-400"/>
                                    Manager : {employee.manager.firstName} {employee.manager.lastName}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* Tabs (Segmentés SII, zéro emoji) */}
            <div className="inline-flex flex-wrap gap-1 bg-white p-1.5 rounded-2xl border border-slate-200/80 shadow-xs mb-6">
                {[
                    { id: 'competences', label: 'Compétences & Matériel', icon: Award }, 
                    { id: 'dossier', label: 'Dossier & Pièces', icon: FolderOpen },
                    { id: 'timeline', label: 'Parcours & Timeline', icon: History },
                    { id: 'disciplinary', label: 'Disciplinaire', icon: Gavel }
                ].map(tab => {
                    const Icon = tab.icon;
                    const active = activeTab === tab.id;
                    return (
                    <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                            active
                                ? 'bg-[#002B7F] text-white shadow-xs' 
                                : 'text-slate-600 hover:text-[#002B7F] hover:bg-slate-50'
                        }`}
                    >
                        <Icon size={14} />
                        <span>{tab.label}</span>
                    </button>
                    );
                })}
            </div>

            {/* Grid 2 colonnes */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                
                {/* Colonne Gauche : Compétences & Matériel */}
                <div className="lg:col-span-2 space-y-6">
                    
                    {/* Carte Compétences */}
                    {activeTab === 'competences' && (
                    <Card className="border-slate-100 shadow-sm">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <Award size={20} className="text-blue-600" />
                                Cartographie des Compétences
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            {employee.skills && employee.skills.length > 0 ? (
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    {employee.skills.map((skill) => (
                                        <div key={skill.id} className="flex justify-between items-center p-3 rounded-lg border border-slate-100 bg-white hover:border-blue-200 transition-colors">
                                            <span className="font-medium text-slate-700">{skill.skillName}</span>
                                            <Badge variant={
                                                skill.proficiencyLevel === 'Expert' ? 'success' : 
                                                skill.proficiencyLevel === 'Intermédiaire' ? 'primary' : 'warning'
                                            }>
                                                {skill.proficiencyLevel}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-4 text-slate-500 bg-slate-50 rounded-lg border border-dashed border-slate-200 mb-4">
                                    <p>Aucune compétence recensée pour cet employé. Radar par défaut affiché.</p>
                                </div>
                            )}

                            <div className="mt-6 border-t border-slate-100 pt-6">
                                <h4 className="text-sm font-semibold text-slate-700 mb-4 text-center">GPEC : Cartographie des Compétences</h4>
                                <div className="h-[300px] w-full">
                                    <ResponsiveContainer width="100%" height="100%">
                                        <RadarChart cx="50%" cy="50%" outerRadius="80%" data={radarData}>
                                            <PolarGrid stroke="#e2e8f0" />
                                            <PolarAngleAxis dataKey="subject" tick={{ fill: '#64748b', fontSize: 12 }} />
                                            <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
                                            <Radar name="Employé" dataKey="A" stroke="#002B7F" fill="#002B7F" fillOpacity={0.22} />
                                        </RadarChart>
                                    </ResponsiveContainer>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    )}

                    {/* Onglet Dossier Personnel */}
                    {activeTab === 'dossier' && (
                        <div className="space-y-4">
                            {/* Modal Upload */}
                            {showUploadModal && (
                                <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                                    <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
                                        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                                            <h3 className="text-lg font-bold text-slate-900">Ajouter un document</h3>
                                            <Button variant="ghost" size="icon" className="rounded-full h-8 w-8" onClick={() => setShowUploadModal(false)}><X size={18} /></Button>
                                        </div>
                                        <form onSubmit={handleUploadDoc} className="px-6 py-5 space-y-4">
                                            <div className="space-y-1">
                                                <label className="text-sm font-medium text-slate-700">Intitulé du document</label>
                                                <input
                                                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                                                    placeholder="ex: Contrat CDI 2024"
                                                    value={uploadForm.title}
                                                    onChange={e => setUploadForm(f => ({ ...f, title: e.target.value }))}
                                                    required
                                                />
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-sm font-medium text-slate-700">Catégorie</label>
                                                <select
                                                    className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"
                                                    value={uploadForm.type}
                                                    onChange={e => setUploadForm(f => ({ ...f, type: e.target.value }))}
                                                >
                                                    {['Contrat', 'Identité', 'Diplôme', 'Paie', 'Avenant', 'Médical', 'Autre'].map(t => (
                                                        <option key={t} value={t}>{t}</option>
                                                    ))}
                                                </select>
                                            </div>
                                            <div className="space-y-1">
                                                <label className="text-sm font-medium text-slate-700">Fichier (PDF, image)</label>
                                                <label className="block border-2 border-dashed border-slate-300 rounded-lg p-4 text-center cursor-pointer hover:border-blue-400 transition-colors">
                                                    <input type="file" className="hidden" accept=".pdf,.jpg,.jpeg,.png" onChange={e => setUploadFile(e.target.files[0])} />
                                                    {uploadFile ? (
                                                        <p className="text-sm font-medium text-emerald-600">✅ {uploadFile.name}</p>
                                                    ) : (
                                                        <p className="text-sm text-slate-500">Cliquez pour sélectionner</p>
                                                    )}
                                                </label>
                                            </div>
                                            <div className="flex justify-end gap-3 pt-2">
                                                <Button type="button" variant="outline" onClick={() => setShowUploadModal(false)}>Annuler</Button>
                                                <Button type="submit" disabled={isUploading || !uploadFile} className="bg-blue-600 hover:bg-blue-700 text-white">
                                                    {isUploading ? 'Envoi...' : 'Enregistrer'}
                                                </Button>
                                            </div>
                                        </form>
                                    </div>
                                </div>
                            )}

                            <Card className="border-slate-100 shadow-sm">
                                <CardHeader className="flex flex-row items-center justify-between bg-slate-50/50 border-b border-slate-100">
                                    <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                        <FolderOpen size={20} className="text-amber-600" /> Dossier Personnel
                                    </CardTitle>
                                    <div className="flex gap-2">
                                        {(user?.role === 'HR' || user?.role === 'ADMIN' || user?.id === id) && (
                                            <Button size="sm" variant="outline" className="text-blue-600 border-blue-200 hover:bg-blue-50 gap-2" onClick={() => {
                                                window.open(`${API_URL}/api/documents/generate-attestation/${id}?token=${token}`, '_blank');
                                            }}>
                                                <FileText size={14} /> Attestation
                                            </Button>
                                        )}
                                        {(user?.role === 'HR' || user?.role === 'ADMIN') && (
                                            <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white gap-2" onClick={() => setShowUploadModal(true)}>
                                                <Upload size={14} /> Ajouter
                                            </Button>
                                        )}
                                    </div>
                                </CardHeader>
                                <CardContent className="p-0">
                                    {personnelDocs.length === 0 ? (
                                        <div className="text-center py-12 text-slate-500">
                                            <FolderOpen size={40} className="mx-auto text-slate-300 mb-3" />
                                            <p className="font-medium">Aucun document dans le dossier</p>
                                            {(user?.role === 'HR' || user?.role === 'ADMIN') && (
                                                <p className="text-sm mt-1">Cliquez sur "Ajouter" pour enrichir ce dossier.</p>
                                            )}
                                        </div>
                                    ) : (
                                        <div className="divide-y divide-slate-100">
                                            {personnelDocs.map(doc => (
                                                <div key={doc.id} className="flex items-center gap-4 px-6 py-4 hover:bg-slate-50 transition-colors">
                                                    <div className="text-2xl w-10 text-center flex-shrink-0">{docTypeIcon(doc.type)}</div>
                                                    <div className="flex-1 min-w-0">
                                                        <p className="font-semibold text-slate-800 truncate">{doc.title}</p>
                                                        <p className="text-xs text-slate-500">{doc.type} • Ajouté par {doc.uploadedBy} • {new Date(doc.createdAt).toLocaleDateString('fr-FR')}</p>
                                                    </div>
                                                    <a
                                                        href={`${API_URL}${doc.filePath}`}
                                                        target="_blank"
                                                        rel="noreferrer"
                                                        className="flex-shrink-0 flex items-center gap-1.5 text-blue-600 hover:text-blue-700 text-sm font-medium px-3 py-1.5 rounded-lg hover:bg-blue-50 transition-colors"
                                                    >
                                                        <Download size={14} /> Télécharger
                                                    </a>
                                                </div>
                                            ))}
                                        </div>
                                    )}
                                </CardContent>
                            </Card>

                            {/* Attestations émises : chacune porte un QR vérifiable
                                publiquement. Révoquer une attestation la signale
                                comme invalide à tout scan ultérieur. */}
                            {isHrOrAdmin && (
                                <Card className="border-slate-100 shadow-sm overflow-hidden">
                                    <CardHeader className="border-b border-slate-100">
                                        <CardTitle className="flex items-center gap-2 text-base">
                                            <ShieldCheck size={18} className="text-emerald-600" />
                                            Attestations émises
                                        </CardTitle>
                                        <p className="text-xs text-slate-500 mt-1">
                                            Chaque attestation porte un QR code permettant à un tiers de vérifier
                                            son authenticité. Une attestation révoquée est signalée comme invalide.
                                        </p>
                                    </CardHeader>
                                    <CardContent className="p-0">
                                        {issuedDocs.length === 0 ? (
                                            <div className="text-center py-10 text-slate-500">
                                                <p className="text-sm">Aucune attestation émise pour ce collaborateur.</p>
                                            </div>
                                        ) : (
                                            <div className="divide-y divide-slate-100">
                                                {issuedDocs.map(doc => (
                                                    <div key={doc.id} className="flex items-center gap-4 px-6 py-4">
                                                        <div className="flex-1 min-w-0">
                                                            <p className="font-semibold text-slate-800 text-sm">
                                                                {LIBELLES_DOCUMENT[doc.type] || doc.type}
                                                                {doc.revokedAt && (
                                                                    <span className="ml-2 text-xs font-bold text-rose-600">RÉVOQUÉE</span>
                                                                )}
                                                            </p>
                                                            <p className="text-xs text-slate-500">
                                                                Émise le {new Date(doc.issuedAt).toLocaleDateString('fr-FR')}
                                                                {doc.issuedByEmail ? ` par ${doc.issuedByEmail}` : ''}
                                                                {' • Réf. '}
                                                                <span className="font-mono">{doc.token.slice(0, 12).toUpperCase()}</span>
                                                            </p>
                                                            {doc.revokedAt && doc.revokedReason && (
                                                                <p className="text-xs text-rose-500 mt-1">Motif : {doc.revokedReason}</p>
                                                            )}
                                                        </div>
                                                        {!doc.revokedAt && (
                                                            <button
                                                                type="button"
                                                                onClick={() => handleRevokeDocument(doc)}
                                                                className="flex-shrink-0 text-sm font-medium text-rose-600 hover:text-rose-700 px-3 py-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                                                            >
                                                                Révoquer
                                                            </button>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </CardContent>
                                </Card>
                            )}
                        </div>
                    )}

                    {/* Onglet Timeline (Nouveau) */}
                    {activeTab === 'timeline' && (
                        <Card className="border-slate-100 shadow-sm overflow-hidden">
                            <CardHeader className="bg-slate-900 text-white border-b border-slate-800">
                                <CardTitle className="text-lg flex items-center gap-2">
                                    <History size={20} className="text-blue-400" />
                                    Timeline de Vie SII
                                </CardTitle>
                                <CardDescription className="text-slate-400">
                                    Retracez les moments forts de votre parcours au sein de l'entreprise.
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="p-8 bg-slate-900 text-white">
                                <div className="relative border-l-2 border-slate-800 ml-4 space-y-12">
                                    {timelineEvents.map((event, idx) => (
                                        <motion.div
                                            key={event.id}
                                            initial={{ opacity: 0, x: -20 }}
                                            animate={{ opacity: 1, x: 0 }}
                                            transition={{ delay: idx * 0.1 }}
                                            className="relative pl-10"
                                        >
                                            {/* Icon Dot */}
                                            <div className="absolute -left-[11px] top-0 h-5 w-5 rounded-full bg-slate-900 border-2 border-blue-500 flex items-center justify-center z-10">
                                                <div className="h-1.5 w-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.5)]"></div>
                                            </div>

                                            <div className="space-y-1">
                                                <div className="flex items-center justify-between">
                                                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-500">
                                                        {new Date(event.date).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', day: 'numeric' })}
                                                    </span>
                                                    <Badge className="bg-blue-600/10 text-blue-400 border-none text-[8px] px-1.5 py-0">
                                                        {event.type}
                                                    </Badge>
                                                </div>
                                                <h4 className="text-lg font-black tracking-tighter uppercase">{event.title}</h4>
                                                <p className="text-sm text-slate-400 font-medium italic">"{event.description}"</p>
                                            </div>
                                        </motion.div>
                                    ))}
                                    {timelineEvents.length === 0 && (
                                        <div className="text-center py-12 text-slate-500 italic">Aucun événement à afficher pour le moment.</div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Onglet Dossier Disciplinaire */}
                    {activeTab === 'disciplinary' && (
                        <Card className="border-slate-100 shadow-sm">
                            <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                                <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                    <Gavel size={20} className="text-rose-600" />
                                    Dossier Disciplinaire
                                </CardTitle>
                                <CardDescription>Sanctions, avertissements et mesures disciplinaires.</CardDescription>
                                {(user?.role === 'HR' || user?.role === 'ADMIN') && (
                                    <Button size="sm" className="absolute top-4 right-4 bg-rose-600 hover:bg-rose-700 text-white gap-2" onClick={() => setShowDisciplinaryModal(true)}>
                                        <Plus size={14} /> Ajouter
                                    </Button>
                                )}
                            </CardHeader>
                            <CardContent className="p-6">
                                {/* Modal Disciplinary */}
                                {showDisciplinaryModal && (
                                    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
                                        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
                                            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
                                                <h3 className="text-lg font-bold text-slate-900">Ajouter une mesure</h3>
                                                <Button variant="ghost" size="icon" className="rounded-full h-8 w-8" onClick={() => setShowDisciplinaryModal(false)}><X size={18} /></Button>
                                            </div>
                                            <form onSubmit={handleAddDisciplinary} className="px-6 py-5 space-y-4">
                                                <div className="grid grid-cols-2 gap-4">
                                                    <div className="space-y-1">
                                                        <label className="text-sm font-medium text-slate-700">Date</label>
                                                        <input
                                                            type="date"
                                                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                                                            value={disciplinaryForm.date}
                                                            onChange={e => setDisciplinaryForm(f => ({ ...f, date: e.target.value }))}
                                                            required
                                                        />
                                                    </div>
                                                    <div className="space-y-1">
                                                        <label className="text-sm font-medium text-slate-700">Type</label>
                                                        <select
                                                            className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                                                            value={disciplinaryForm.type}
                                                            onChange={e => setDisciplinaryForm(f => ({ ...f, type: e.target.value }))}
                                                        >
                                                            {['Warning', 'Sanction', 'Blame', 'Suspension'].map(t => (
                                                                <option key={t} value={t}>{t}</option>
                                                            ))}
                                                        </select>
                                                    </div>
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-sm font-medium text-slate-700">Motif</label>
                                                    <textarea
                                                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm h-20"
                                                        placeholder="Description des faits..."
                                                        value={disciplinaryForm.reason}
                                                        onChange={e => setDisciplinaryForm(f => ({ ...f, reason: e.target.value }))}
                                                        required
                                                    />
                                                </div>
                                                <div className="space-y-1">
                                                    <label className="text-sm font-medium text-slate-700">Sanction appliquée</label>
                                                    <input
                                                        className="w-full border border-slate-200 rounded-lg px-3 py-2 text-sm"
                                                        placeholder="ex: Mise à pied de 3 jours"
                                                        value={disciplinaryForm.sanction}
                                                        onChange={e => setDisciplinaryForm(f => ({ ...f, sanction: e.target.value }))}
                                                    />
                                                </div>
                                                <div className="flex justify-end gap-3 pt-2">
                                                    <Button type="button" variant="outline" onClick={() => setShowDisciplinaryModal(false)}>Annuler</Button>
                                                    <Button type="submit" className="bg-rose-600 hover:bg-rose-700 text-white">Enregistrer</Button>
                                                </div>
                                            </form>
                                        </div>
                                    </div>
                                )}
                                {disciplinaryRecords.length === 0 ? (
                                    <div className="text-center py-12 bg-emerald-50 rounded-xl border border-dashed border-emerald-200">
                                        <CheckCircle2 size={40} className="mx-auto text-emerald-500 mb-3" />
                                        <p className="font-bold text-emerald-800 text-lg">Dossier exemplaire</p>
                                        <p className="text-emerald-600">Aucune sanction ou avertissement enregistré.</p>
                                    </div>
                                ) : (
                                    <div className="space-y-4">
                                        {disciplinaryRecords.map(record => (
                                            <div key={record.id} className="p-5 rounded-2xl border border-slate-100 bg-white hover:shadow-md transition-shadow">
                                                <div className="flex justify-between items-start mb-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className={`p-2 rounded-lg ${record.type === 'Warning' ? 'bg-amber-100 text-amber-600' : 'bg-rose-100 text-rose-600'}`}>
                                                            <Gavel size={18} />
                                                        </div>
                                                        <div>
                                                            <h4 className="font-bold text-slate-900">{record.type}</h4>
                                                            <p className="text-xs text-slate-500">{formatDate(record.date)}</p>
                                                        </div>
                                                    </div>
                                                    <Badge variant={record.status === 'Active' ? 'destructive' : 'secondary'}>
                                                        {record.status}
                                                    </Badge>
                                                </div>
                                                <div className="space-y-2 mt-4">
                                                    <p className="text-sm font-semibold text-slate-400 uppercase tracking-widest">Motif</p>
                                                    <p className="text-slate-700 text-sm">{record.reason}</p>
                                                </div>
                                                {record.sanction && (
                                                    <div className="mt-4 p-3 bg-slate-50 rounded-lg border border-slate-100">
                                                        <p className="text-xs font-bold text-slate-400 uppercase mb-1">Sanction appliquée</p>
                                                        <p className="text-sm font-medium text-slate-800">{record.sanction}</p>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </CardContent>
                        </Card>
                    )}

                    {/* Carte Équipement - visible dans l'onglet compétences */}
                    {activeTab === 'competences' && (
                        <Card className="border-slate-100 shadow-sm">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <Monitor size={20} className="text-sky-600" />
                                Matériel Assigné
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6">
                            {employee?.assets && employee.assets.length > 0 ? (
                                <div className="space-y-3">
                                    {employee.assets.filter(a => a && a.asset && !a.returnedDate).map((assignment) => (
                                        <div key={assignment.id} className="flex items-center justify-between p-4 rounded-xl border border-slate-100 bg-slate-50/50">
                                            <div className="flex items-center gap-4">
                                                <div className="w-10 h-10 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-sky-600">
                                                    <Monitor size={18} />
                                                </div>
                                                <div>
                                                    <p className="font-semibold text-slate-800">{assignment.asset.model}</p>
                                                    <p className="text-xs text-slate-500">Tag : {assignment.asset.assetTag} • {assignment.asset.category}</p>
                                                </div>
                                            </div>
                                            <Badge variant="outline" className="bg-white">
                                                Depuis le {formatDate(assignment.assignedDate)}
                                            </Badge>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-6 text-slate-500">
                                    <p>Aucun équipement assigné en cours.</p>
                                </div>
                            )}
                        </CardContent>
                        </Card>
                    )}

                </div>

                {/* Colonne Droite : Infos Perso, Talent, Solde Congés */}
                <div className="space-y-6">

                    {/* Carte Informations Personnelles */}
                    <Card className="border-slate-100 shadow-sm overflow-hidden">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100 pb-3">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <User size={20} className="text-blue-600" />
                                Informations Personnelles
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 space-y-4">
                            {employee.birthDate && (
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                        <Calendar size={14} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Date de Naissance</p>
                                        <p className="font-medium text-slate-800">{formatDate(employee.birthDate)} <span className="text-slate-500 font-normal">({calculateAge(employee.birthDate)} ans)</span></p>
                                    </div>
                                </div>
                            )}
                            {employee.gender && employee.gender !== 'Non spécifié' && (
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center">
                                        <User size={14} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Genre / Sexe</p>
                                        <p className="font-medium text-slate-800">{employee.gender}</p>
                                    </div>
                                </div>
                            )}
                            {employee.nationality && (
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
                                        <Award size={14} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Nationalité</p>
                                        <p className="font-medium text-slate-800">{employee.nationality}</p>
                                    </div>
                                </div>
                            )}
                            {employee.phone && (
                                <div className="flex items-center gap-3">
                                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
                                        <Phone size={14} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Téléphone</p>
                                        <p className="font-medium text-slate-800">{employee.phone}</p>
                                    </div>
                                </div>
                            )}
                            {employee.address && (
                                <div className="flex items-start gap-3">
                                    <div className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mt-0.5">
                                        <MapPin size={14} />
                                    </div>
                                    <div>
                                        <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Adresse</p>
                                        <p className="font-medium text-slate-800 leading-snug">{employee.address}</p>
                                    </div>
                                </div>
                            )}
                            {(!employee.birthDate && !employee.phone && !employee.address && (!employee.gender || employee.gender === 'Non spécifié') && !employee.nationality) && (
                                <p className="text-sm text-slate-500 italic text-center py-2">Aucune information personnelle renseignée.</p>
                            )}
                        </CardContent>
                    </Card>
                    
                    {/* Carte Talent Profile */}
                    <Card className="border-slate-100 shadow-sm overflow-hidden relative">
                        <div className="absolute top-0 right-0 p-4 opacity-5 text-sky-600">
                            <TrendingUp size={100} />
                        </div>
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100 relative z-10">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <Star size={20} className="text-sky-600" />
                                Profil Talent (GPEC)
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 relative z-10 space-y-5">
                            {employee.talentProfile ? (
                                <>
                                    <div>
                                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Performance</div>
                                        <div className="font-medium text-slate-800 text-lg">{employee.talentProfile.performance}</div>
                                    </div>
                                    <div>
                                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Potentiel</div>
                                        <div className="font-medium text-slate-800 text-lg">{employee.talentProfile.potential}</div>
                                    </div>
                                    <div>
                                        <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Risque de départ</div>
                                        <Badge variant={employee.talentProfile.flightRisk === 'High' ? 'destructive' : 'success'}>
                                            {employee.talentProfile.flightRisk === 'High' ? 'Élevé' : 'Faible / Moyen'}
                                        </Badge>
                                    </div>
                                    {employee.talentProfile.readyForPromotion && (
                                        <div className="mt-4 p-3 bg-sky-50 border border-sky-100 rounded-lg text-sky-700 font-medium flex items-center gap-2 text-sm">
                                            <TrendingUp size={16} />
                                            Prêt(e) pour une promotion
                                        </div>
                                    )}
                                </>
                            ) : (
                                <p className="text-slate-500 text-center py-4">Profil talent non évalué.</p>
                            )}
                        </CardContent>
                    </Card>

                    {/* Carte Synthèse Temps */}
                    <Card className="border-slate-100 shadow-sm">
                        <CardHeader className="bg-slate-50/50 border-b border-slate-100">
                            <CardTitle className="text-lg flex items-center gap-2 text-slate-800">
                                <Calendar size={20} className="text-emerald-600" />
                                Congés & Absences
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="p-6 text-center">
                            <div className="text-5xl font-black text-slate-800 mb-2">
                                {employee?.annualLeaveBalance || 0}
                            </div>
                            <p className="text-slate-500 font-medium">Jours de congés disponibles</p>
                            
                            {employee?.leaves && employee.leaves.length > 0 && (
                                <div className="mt-6 text-left border-t border-slate-100 pt-4">
                                    <h4 className="text-sm font-semibold text-slate-700 mb-3">Derniers congés</h4>
                                    <div className="space-y-2">
                                        {employee.leaves.slice(0,3).map(l => (
                                            <div key={l.id} className="flex justify-between items-center text-sm">
                                                <span className="text-slate-600">{formatDate(l.startDate)}</span>
                                                <Badge variant="outline" className="text-xs">{l.durationDays}j</Badge>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )}
                        </CardContent>
                    </Card>

                </div>
            </div>
        </div>
    );
}
