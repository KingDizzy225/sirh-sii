import React, { useState, useEffect, useMemo } from 'react';
import { 
  BrainCircuit, TrendingUp, Sparkles, AlertTriangle, CheckCircle2, 
  Users, Award, BookOpen, Layers, ArrowUpRight, Search, 
  Filter, ChevronRight, BarChart3, Target, ShieldCheck, Zap, X, GraduationCap
} from 'lucide-react';
import { api } from '../lib/api';

const BASE_METIERS = [
  {
    id: 1,
    titre: 'Conseiller Clientèle & Ventes Agence',
    famille: 'Commercial & Réseau Agences',
    keywords: ['commercial', 'vente', 'agence', 'client', 'caisse', 'guichet', 'boutique'],
    referentVitrine: 'Direction Commerciale Plateau',
    tendance: 'MUTATION',
    evolutionHorizon: 'Horizon 2027 · Digitalisation & Mobile Money',
    impactIA: 'Automatisation des requêtes simples ; montée en conseil à forte valeur ajoutée et fidélisation client.',
    effectifParDefaut: 68,
    competences: [
      { nom: 'Conseil & Vente Solutions Télécoms / Fibre', niveauActuel: 4, niveauCible: 5, ecart: 1, alerte: false },
      { nom: 'Maîtrise Outils CRM & Paiement Mobile Money', niveauActuel: 3, niveauCible: 5, ecart: 2, alerte: true },
      { nom: 'Gestion des Réclamations Complexes & Rétention', niveauActuel: 3, niveauCible: 4, ecart: 1, alerte: false },
      { nom: 'Conformité KYC / Anti-Fraude Agence', niveauActuel: 3, niveauCible: 5, ecart: 2, alerte: true }
    ],
    formationsRecommandees: [
      { titre: 'Certification Relation Client Digitale & Omnicanale', organisme: 'Cabinet Agréé FDFP Abidjan', duree: '14 h (2 jours)', budget: '450 000 FCFA' },
      { titre: 'Conformité KYC, Lutte Anti-Fraude & Sécurité Caisse', organisme: 'Institut Formation Bancaire CI', duree: '7 h (1 jour)', budget: '280 000 FCFA' }
    ]
  },
  {
    id: 2,
    titre: 'Technicien Fibre Optique & Réseaux Télécoms',
    famille: 'Technique, Fibre & Déploiement',
    keywords: ['tech', 'fibre', 'reseau', 'telecom', 'it', 'informatique', 'maintenance', 'terrain', 'ingenieur'],
    referentVitrine: 'Direction Technique Abidjan',
    tendance: 'EMERGENT',
    evolutionHorizon: 'Horizon 2027 · Forte croissance FTTH CI',
    impactIA: 'Diagnostic réseau assisté par IA et maintenance prédictive sur les boucles fibre.',
    effectifParDefaut: 44,
    competences: [
      { nom: 'Soudure, Mesure Réflectométrie & FTTH', niveauActuel: 4, niveauCible: 5, ecart: 1, alerte: false },
      { nom: 'Sécurité Travail en Hauteur & Habilitation HSE', niveauActuel: 3, niveauCible: 5, ecart: 2, alerte: true },
      { nom: 'Diagnostic Automatisé & Outils Terrain Mobiles', niveauActuel: 2, niveauCible: 4, ecart: 2, alerte: true }
    ],
    formationsRecommandees: [
      { titre: 'Recyclage Habilitation Électrique & Travaux en Hauteur (HSE)', organisme: 'Centre HSE Côte d’Ivoire', duree: '14 h (2 jours)', budget: '380 000 FCFA' },
      { titre: 'Diagnostic Réseau Optique Nouvelle Génération', organisme: 'ESATIC / Partenaire FDFP', duree: '21 h (3 jours)', budget: '620 000 FCFA' }
    ]
  },
  {
    id: 3,
    titre: 'Gestionnaire Paie, Social & Conformité CCNI',
    famille: 'Siège, RH & Finance',
    keywords: ['rh', 'ressources', 'paie', 'finance', 'comptab', 'admin', 'direction', 'juridique', 'audit', 'logistique'],
    referentVitrine: 'Direction des Ressources Humaines',
    tendance: 'STABLE',
    evolutionHorizon: 'Horizon 2027 · Automatisation déclarative e-CNPS / DGI',
    impactIA: 'Contrôle automatisé des anomalies pré-paie et audit conformité CCNI/ITS en temps réel.',
    effectifParDefaut: 12,
    competences: [
      { nom: 'Paie Côte d’Ivoire (ITS, CNPS, CCNI, STC)', niveauActuel: 4, niveauCible: 5, ecart: 1, alerte: false },
      { nom: 'Audit Données RH & Pilotage SIRH-SII', niveauActuel: 3, niveauCible: 5, ecart: 2, alerte: true },
      { nom: 'Droit Social Ivoirien & Procédures Disciplinaires', niveauActuel: 4, niveauCible: 4, ecart: 0, alerte: false }
    ],
    formationsRecommandees: [
      { titre: 'Maîtrise Réforme Fiscale ITS & Déclarations DISA e-CNPS', organisme: 'Cabinet Social & Fiscal CI (FDFP)', duree: '14 h (2 jours)', budget: '420 000 FCFA' },
      { titre: 'Pilotage SIRH & Contrôle Qualité Pré-Paie', organisme: 'Académie RH Abidjan', duree: '7 h (1 jour)', budget: '250 000 FCFA' }
    ]
  }
];

const EMPTY_METIER = {
  id: 0,
  titre: 'Aucun métier sélectionné',
  famille: 'GPEC',
  referentVitrine: 'Direction RH',
  tendance: 'STABLE',
  evolutionHorizon: '—',
  impactIA: '',
  effectifActuel: 0,
  competences: [],
  formationsRecommandees: []
};

export function ObservatoireGPEC() {
  const [selectedMetierId, setSelectedMetierId] = useState(1);
  const [filterEvolution, setFilterEvolution] = useState('TOUS'); // 'TOUS', 'EMERGENT', 'STABLE', 'MUTATION'
  const [showSimulateModal, setShowSimulateModal] = useState(false);
  const [liveEmployees, setLiveEmployees] = useState([]);
  const [selectedSimEmpId, setSelectedSimEmpId] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/employees')
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res.data) ? res.data : (res.data?.employees || []);
        setLiveEmployees(list);
        if (list.length > 0) setSelectedSimEmpId(String(list[0].id));
      })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  // Cartographie prospective enrichie des effectifs réels SII (API Render / PostgreSQL)
  const metiers = useMemo(() => {
    if (liveEmployees.length === 0) {
      return BASE_METIERS.map((m) => ({ ...m, effectifActuel: m.effectifParDefaut }));
    }
    return BASE_METIERS.map((m) => {
      const matched = liveEmployees.filter((e) => {
        const hay = `${e.position || ''} ${e.department?.name || ''} ${e.departmentName || ''}`
          .normalize('NFD')
          .replace(/[\u0300-\u036f]/g, '')
          .toLowerCase();
        return m.keywords.some((kw) => hay.includes(kw));
      }).length;
      return {
        ...m,
        effectifActuel: matched > 0 ? matched : m.effectifParDefaut
      };
    });
  }, [liveEmployees]);

  const currentMetier = metiers.find(m => m.id === selectedMetierId) || metiers[0] || EMPTY_METIER;

  const selectedSimEmp = useMemo(
    () => liveEmployees.find((e) => String(e.id) === String(selectedSimEmpId)) || liveEmployees[0] || null,
    [liveEmployees, selectedSimEmpId]
  );

  // Calculs KPI dynamiques
  const totalMetiers = metiers.length;
  const metiersEmergents = metiers.filter(m => m.tendance === 'EMERGENT').length;
  const metiersMutation = metiers.filter(m => m.tendance === 'MUTATION').length;
  const adequationGlobale = useMemo(() => {
    const allComps = metiers.flatMap((m) => m.competences || []);
    if (allComps.length === 0) return 0;
    const sumActuel = allComps.reduce((acc, c) => acc + (c.niveauActuel || 0), 0);
    const sumCible = allComps.reduce((acc, c) => acc + (c.niveauCible || 1), 0);
    return Math.round((sumActuel / sumCible) * 100);
  }, [metiers]);

  // Filtrage
  const filteredMetiers = metiers.filter(m => {
    if (filterEvolution === 'TOUS') return true;
    return m.tendance === filterEvolution;
  });

  const getTendanceBadge = (tendance) => {
    switch (tendance) {
      case 'EMERGENT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800">
            <TrendingUp className="w-3.5 h-3.5" /> Métier Émergent & En Croissance
          </span>
        );
      case 'STABLE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-100 text-blue-800 dark:bg-blue-950/70 dark:text-blue-300 border border-blue-300 dark:border-blue-800">
            <ShieldCheck className="w-3.5 h-3.5" /> Métier Pilier Stable
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/70 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
            <Zap className="w-3.5 h-3.5" /> En Forte Mutation (Reconversion)
          </span>
        );
    }
  };

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* En-tête */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-5">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-[#002B7F] text-white rounded-lg shadow-sm">
              <BrainCircuit className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
                Observatoire GPEC & Diagnostic des Écarts de Compétences
              </h1>
              <p className="text-sm text-slate-500 dark:text-slate-400">
                Gestion Prévisionnelle des Emplois et des Compétences, prospective métiers et plans de formation certifiants
                {liveEmployees.length > 0 && (
                  <span className="ml-2 inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-[#008000] border border-emerald-200">
                    Connecté • {liveEmployees.length} salariés SII
                  </span>
                )}
              </p>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowSimulateModal(true)}
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#002B7F] hover:bg-blue-900 text-white rounded-lg text-sm font-semibold transition shadow-sm cursor-pointer"
          >
            <Sparkles className="w-4 h-4" />
            Simuler un Diagnostic Collaborateur
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Familles de Métiers
            </span>
            <div className="p-2 bg-sky-50 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400 rounded-lg">
              <Layers className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 dark:text-white mt-2">{totalMetiers}</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Référentiel cartographié de l'entreprise</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Métiers d'Avenir (Expansion)
            </span>
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <TrendingUp className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-2">{metiersEmergents}</p>
          <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium mt-1">Forte demande en compétences digitales</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Métiers en Mutation
            </span>
            <div className="p-2 bg-amber-50 dark:bg-amber-950/50 text-amber-600 dark:text-amber-400 rounded-lg">
              <Zap className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-amber-600 dark:text-amber-400 mt-2">{metiersMutation}</p>
          <p className="text-xs text-amber-500 font-medium mt-1">Passerelles de reconversion requises</p>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
              Adéquation Globale
            </span>
            <div className="p-2 bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 rounded-lg">
              <Award className="w-5 h-5" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-[#002B7F] dark:text-blue-400 mt-2">{adequationGlobale}%</p>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">Compétences maîtrisées vs Cible 2027</p>
        </div>
      </div>

      {/* Interface GPEC : Sélection du métier & Diagnostic Skill Gap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Colonne Gauche : Répertoire des métiers */}
        <div className="lg:col-span-1 space-y-4">
          <div className="bg-white dark:bg-slate-900 p-4 rounded-xl border border-slate-200 dark:border-slate-800 shadow-sm space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
                Postes & Familles de Métiers
              </h3>
              <select
                value={filterEvolution}
                onChange={(e) => setFilterEvolution(e.target.value)}
                className="text-xs px-2 py-1 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-600 dark:text-slate-300"
              >
                <option value="TOUS">Toutes tendances</option>
                <option value="EMERGENT">Émergents</option>
                <option value="STABLE">Stables</option>
                <option value="MUTATION">En mutation</option>
              </select>
            </div>

            <div className="space-y-2">
              {filteredMetiers.map((m) => (
                <button
                  type="button"
                  key={m.id}
                  onClick={() => setSelectedMetierId(m.id)}
                  className={`w-full text-left p-3.5 rounded-xl border transition ${
                    selectedMetierId === m.id
                      ? 'border-sky-600 bg-sky-50/70 dark:bg-sky-950/40 shadow-sm'
                      : 'border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850'
                  }`}
                >
                  <div className="flex items-start justify-between gap-1 mb-1">
                    <span className="font-bold text-xs text-slate-900 dark:text-white">
                      {m.titre}
                    </span>
                    <ChevronRight className={`w-4 h-4 shrink-0 transition ${
                      selectedMetierId === m.id ? 'text-sky-600 rotate-90' : 'text-slate-400'
                    }`} />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">{m.famille}</p>
                  <div className="mt-2 flex items-center justify-between text-[11px]">
                    <span className="text-slate-400">Effectif : <strong>{m.effectifActuel}</strong></span>
                    {getTendanceBadge(m.tendance)}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Colonne Droite : Radar des Écarts (Skill Gap Comparator) */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
            {/* Titre du Métier sélectionné */}
            <div className="border-b border-slate-100 dark:border-slate-800 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs uppercase tracking-wider font-semibold text-sky-600 dark:text-sky-400">
                    {currentMetier.famille}
                  </span>
                  <span className="text-xs text-slate-400">• Réf : <strong>{currentMetier.referentVitrine}</strong></span>
                </div>
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  {currentMetier.titre}
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {currentMetier.impactIA}
                </p>
              </div>

              <div className="text-right">
                {getTendanceBadge(currentMetier.tendance)}
                <span className="text-[11px] text-slate-400 block mt-1">
                  {currentMetier.evolutionHorizon}
                </span>
              </div>
            </div>

            {/* Comparateur Visuel des Compétences */}
            <div>
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                  <Target className="w-4 h-4 text-sky-600" />
                  Diagnostic des Écarts de Compétences (Niveau Actuel vs Cible 2027)
                </h3>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <span className="flex items-center gap-1.5 text-slate-500">
                    <span className="w-3 h-3 rounded-full bg-slate-400 inline-block" /> Niveau Actuel (1 à 5)
                  </span>
                  <span className="flex items-center gap-1.5 text-sky-600 dark:text-sky-400 font-bold">
                    <span className="w-3 h-3 rounded-full bg-sky-600 inline-block" /> Cible Requise (1 à 5)
                  </span>
                </div>
              </div>

              {/* Barres d'écart */}
              <div className="space-y-4">
                {currentMetier.competences.map((comp, idx) => (
                  <div key={idx} className="p-3.5 rounded-lg border border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-850/50 space-y-2">
                    <div className="flex justify-between items-center text-xs">
                      <span className="font-bold text-slate-800 dark:text-slate-200">
                        {comp.nom}
                      </span>
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-slate-500">Actuel : <strong>{comp.niveauActuel}/5</strong></span>
                        <span className="text-slate-300">→</span>
                        <span className="text-sky-600 dark:text-sky-400 font-bold">Cible : {comp.niveauCible}/5</span>
                        {comp.alerte && (
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300 border border-rose-300">
                            Déficit Critique (-{comp.ecart})
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Barres doubles comparatives */}
                    <div className="space-y-1">
                      {/* Barre niveau actuel */}
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-slate-400 h-2 rounded-full"
                          style={{ width: `${(comp.niveauActuel / 5) * 100}%` }}
                        />
                      </div>
                      {/* Barre cible requise */}
                      <div className="w-full bg-slate-200 dark:bg-slate-700 h-2 rounded-full overflow-hidden">
                        <div
                          className={`h-2 rounded-full ${
                            comp.alerte ? 'bg-rose-500' : 'bg-sky-600'
                          }`}
                          style={{ width: `${(comp.niveauCible / 5) * 100}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Recommandations de Formations Agréées FDFP */}
            <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300 flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-sky-600" />
                Actions d'Upskilling & Formations Prioritaires (Financement FDFP Éligible)
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {currentMetier.formationsRecommandees.map((form, idx) => (
                  <div
                    key={idx}
                    className="p-3.5 rounded-lg border border-sky-200 dark:border-sky-900/60 bg-sky-50/40 dark:bg-sky-950/20 text-xs space-y-1"
                  >
                    <p className="font-bold text-slate-900 dark:text-white">{form.titre}</p>
                    <p className="text-slate-500 text-[11px]">{form.organisme} • Durée : {form.duree}</p>
                    <div className="pt-1 flex items-center justify-between text-[11px]">
                      <span className="font-mono text-sky-700 dark:text-sky-300 font-bold">{form.budget}</span>
                      <span className="text-emerald-600 font-semibold flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Remboursable FDFP
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Simulation Diagnostic */}
      {showSimulateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-lg w-full border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
              <h3 className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-sky-600" />
                Simulation d'Adéquation de Profil Collaborateur
              </h3>
              <button onClick={() => setShowSimulateModal(false)} className="text-slate-400 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Choisir le collaborateur à évaluer ({liveEmployees.length > 0 ? `${liveEmployees.length} salariés en base` : 'mode aperçu'}) :
                </label>
                <select
                  value={selectedSimEmpId}
                  onChange={(e) => setSelectedSimEmpId(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-white"
                >
                  {liveEmployees.length > 0 ? (
                    liveEmployees.map((emp) => (
                      <option key={emp.id} value={emp.id}>
                        {emp.firstName} {emp.lastName} — {emp.position || 'Collaborateur SII'}
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="1">Kouassi Konan Marc — Chef de Caisse Senior</option>
                      <option value="2">Aya Touré Cissé — Chargée de Clientèle Entreprises</option>
                    </>
                  )}
                </select>
              </div>

              <div className="p-3.5 bg-blue-50/70 dark:bg-slate-800/80 rounded-xl border border-blue-200 dark:border-slate-700 space-y-2">
                <p className="font-bold text-[#002B7F] dark:text-blue-300">
                  Résultat du diagnostic — {currentMetier.titre} :
                </p>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                  <strong>
                    {selectedSimEmp ? `${selectedSimEmp.firstName} ${selectedSimEmp.lastName}` : 'Collaborateur sélectionné'}
                  </strong>{' '}
                  présente une adéquation estimée de <strong>{adequationGlobale}%</strong> avec les exigences 2027 du métier{' '}
                  <strong>{currentMetier.titre}</strong>.
                  {(currentMetier.competences || []).find((c) => c.alerte) && (
                    <>
                      {' '}Axe prioritaire identifié :{' '}
                      <strong>{(currentMetier.competences || []).find((c) => c.alerte).nom}</strong>.
                    </>
                  )}
                </p>
                {currentMetier.formationsRecommandees?.[0] && (
                  <p className="text-[#008000] dark:text-emerald-300 font-semibold pt-1">
                    Parcours FDFP recommandé : {currentMetier.formationsRecommandees[0].titre} ({currentMetier.formationsRecommandees[0].duree}).
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-200 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setShowSimulateModal(false)}
                className="px-4 py-2 bg-[#002B7F] hover:bg-blue-900 text-white rounded-lg text-xs font-bold shadow-sm cursor-pointer"
              >
                Fermer la Simulation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
