import React, { lazy, Suspense, useState, useEffect, useRef, useMemo } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation, useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { PanelLeftClose, PanelLeftOpen, ChevronLeft, ChevronRight, Home, WifiOff, Wifi, ArrowUp, Eye, EyeOff, Rows3 } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ui/ToastProvider';
import { ConfirmProvider } from './components/ui/ConfirmDialog';

import { Sidebar, getAllNavItems } from './components/layout/Sidebar';
import { Header } from './components/layout/Header';
import { useAuth } from './context/AuthContext';
import { prefetchCoreRoutesOnIdle } from './lib/routePrefetch';

/**
 * Écrans chargés à la demande.
 *
 * Les 128 écrans étaient importés au démarrage : ouvrir la page de connexion
 * téléchargeait l'écran de paie, la matrice de compétences et le registre des
 * visiteurs — 4,5 Mo avant le premier affichage utile, sur des connexions
 * mobiles qui ne les supportent pas.
 *
 * Chacun devient un fragment récupéré au moment où on l'ouvre. Les écrans
 * exportent des composants nommés : l'import dynamique les réexpose en export
 * par défaut, seule forme que `lazy` accepte.
 */
const MurAgence = lazy(() => import('./pages/MurAgence').then((m) => ({ default: m.MurAgence })));
const EcransAgence = lazy(() => import('./pages/EcransAgence').then((m) => ({ default: m.EcransAgence })));
const Badges = lazy(() => import('./pages/Badges').then((m) => ({ default: m.Badges })));
const BadgeCarte = lazy(() => import('./pages/BadgePublic').then((m) => ({ default: m.BadgeCarte })));
const BadgeVerification = lazy(() => import('./pages/BadgePublic').then((m) => ({ default: m.BadgeVerification })));
const MonAnnee = lazy(() => import('./pages/MonAnnee').then((m) => ({ default: m.MonAnnee })));
const Retrospectives = lazy(() => import('./pages/Retrospectives').then((m) => ({ default: m.Retrospectives })));
const CarteAgences = lazy(() => import('./pages/CarteAgences').then((m) => ({ default: m.CarteAgences })));
const Pointer = lazy(() => import('./pages/Pointer').then((m) => ({ default: m.Pointer })));
const Emarger = lazy(() => import('./pages/Pointer').then((m) => ({ default: m.Emarger })));
const EcranEmargement = lazy(() => import('./pages/EcranEmargement').then((m) => ({ default: m.EcranEmargement })));
const Passations = lazy(() => import('./pages/Passations').then((m) => ({ default: m.Passations })));
const Emargements = lazy(() => import('./pages/Emargements').then((m) => ({ default: m.Emargements })));
const PrevisionAbsences = lazy(() => import('./pages/PrevisionAbsences').then((m) => ({ default: m.PrevisionAbsences })));
const DroitAcces = lazy(() => import('./pages/DroitAcces').then((m) => ({ default: m.DroitAcces })));
const Virements = lazy(() => import('./pages/Virements').then((m) => ({ default: m.Virements })));
const Stages = lazy(() => import('./pages/Stages').then((m) => ({ default: m.Stages })));
const Avantages = lazy(() => import('./pages/Avantages').then((m) => ({ default: m.Avantages })));
const Rappels = lazy(() => import('./pages/Rappels').then((m) => ({ default: m.Rappels })));
const PrimeAnnuelle = lazy(() => import('./pages/PrimeAnnuelle').then((m) => ({ default: m.PrimeAnnuelle })));
const ProvisionConges = lazy(() => import('./pages/ProvisionConges').then((m) => ({ default: m.ProvisionConges })));
const Astreintes = lazy(() => import('./pages/Astreintes').then((m) => ({ default: m.Astreintes })));
const BilanSocial = lazy(() => import('./pages/BilanSocial').then((m) => ({ default: m.BilanSocial })));
const Retraites = lazy(() => import('./pages/Retraites').then((m) => ({ default: m.Retraites })));
const Missions = lazy(() => import('./pages/Missions').then((m) => ({ default: m.Missions })));
const Remplacements = lazy(() => import('./pages/Remplacements').then((m) => ({ default: m.Remplacements })));
const PreAccueil = lazy(() => import('./pages/PreAccueil').then((m) => ({ default: m.PreAccueil })));
const Bienvenue = lazy(() => import('./pages/Bienvenue').then((m) => ({ default: m.Bienvenue })));
const LivresDor = lazy(() => import('./pages/LivresDor').then((m) => ({ default: m.LivresDor })));
const LivreDorEcrire = lazy(() => import('./pages/LivreDorPublic').then((m) => ({ default: m.LivreDorEcrire })));
const LivreDorRemise = lazy(() => import('./pages/LivreDorPublic').then((m) => ({ default: m.LivreDorRemise })));
const Dashboard = lazy(() => import('./pages/Dashboard').then((m) => ({ default: m.Dashboard })));
const EmployeePortal = lazy(() => import('./pages/EmployeePortal').then((m) => ({ default: m.EmployeePortal })));
const Employees = lazy(() => import('./pages/Employees').then((m) => ({ default: m.Employees })));
const EmployeeProfile = lazy(() => import('./pages/EmployeeProfile').then((m) => ({ default: m.EmployeeProfile })));
const OrgChart = lazy(() => import('./pages/OrgChart').then((m) => ({ default: m.OrgChart })));
const OrgSimulation = lazy(() => import('./pages/OrgSimulation').then((m) => ({ default: m.OrgSimulation })));
const PayEquityScanner = lazy(() => import('./pages/PayEquityScanner').then((m) => ({ default: m.PayEquityScanner })));
const JobDescriptionStudio = lazy(() => import('./pages/JobDescriptionStudio').then((m) => ({ default: m.JobDescriptionStudio })));
const RetentionCenter = lazy(() => import('./pages/RetentionCenter').then((m) => ({ default: m.RetentionCenter })));
const Leaves = lazy(() => import('./pages/Leaves').then((m) => ({ default: m.Leaves })));
const Payroll = lazy(() => import('./pages/Payroll').then((m) => ({ default: m.Payroll })));
const Recruitment = lazy(() => import('./pages/Recruitment').then((m) => ({ default: m.Recruitment })));
const Settings = lazy(() => import('./pages/Settings').then((m) => ({ default: m.Settings })));
const AuditLogs = lazy(() => import('./pages/AuditLogs').then((m) => ({ default: m.AuditLogs })));
const Performance = lazy(() => import('./pages/Performance').then((m) => ({ default: m.Performance })));
const PayslipViewer = lazy(() => import('./pages/PayslipViewer').then((m) => ({ default: m.PayslipViewer })));
const Onboarding = lazy(() => import('./pages/Onboarding').then((m) => ({ default: m.Onboarding })));
const Learning = lazy(() => import('./pages/Learning').then((m) => ({ default: m.Learning })));
const Support = lazy(() => import('./pages/Support').then((m) => ({ default: m.Support })));
const SupportDashboard = lazy(() => import('./pages/SupportDashboard').then((m) => ({ default: m.SupportDashboard })));
const Documents = lazy(() => import('./pages/Documents').then((m) => ({ default: m.Documents })));
const WorkflowBuilder = lazy(() => import('./pages/WorkflowBuilder').then((m) => ({ default: m.WorkflowBuilder })));
const PolicyRules = lazy(() => import('./pages/PolicyRules').then((m) => ({ default: m.PolicyRules })));
const Conformite = lazy(() => import('./pages/Conformite').then((m) => ({ default: m.Conformite })));
const PiecesEcheances = lazy(() => import('./pages/PiecesEcheances').then((m) => ({ default: m.PiecesEcheances })));
const Absenteisme = lazy(() => import('./pages/Absenteisme').then((m) => ({ default: m.Absenteisme })));
const JoursFeries = lazy(() => import('./pages/JoursFeries').then((m) => ({ default: m.JoursFeries })));
const Prets = lazy(() => import('./pages/Prets').then((m) => ({ default: m.Prets })));
const SuiviCdd = lazy(() => import('./pages/SuiviCdd').then((m) => ({ default: m.SuiviCdd })));
const Procedures = lazy(() => import('./pages/Procedures').then((m) => ({ default: m.Procedures })));
const Budget = lazy(() => import('./pages/Budget').then((m) => ({ default: m.Budget })));
const Signataires = lazy(() => import('./pages/Signataires').then((m) => ({ default: m.Signataires })));
const Remuneration = lazy(() => import('./pages/Remuneration').then((m) => ({ default: m.Remuneration })));
const Delegations = lazy(() => import('./pages/Delegations').then((m) => ({ default: m.Delegations })));
const FichesPoste = lazy(() => import('./pages/FichesPoste').then((m) => ({ default: m.FichesPoste })));
const Requeteur = lazy(() => import('./pages/Requeteur').then((m) => ({ default: m.Requeteur })));
const ReleveHeures = lazy(() => import('./pages/ReleveHeures').then((m) => ({ default: m.ReleveHeures })));
const Historique = lazy(() => import('./pages/Historique').then((m) => ({ default: m.Historique })));
const TaskBoard = lazy(() => import('./pages/TaskBoard').then((m) => ({ default: m.TaskBoard })));
const SkillsMatrix = lazy(() => import('./pages/SkillsMatrix').then((m) => ({ default: m.SkillsMatrix })));
const Timesheet = lazy(() => import('./pages/Timesheet').then((m) => ({ default: m.Timesheet })));
const Expenses = lazy(() => import('./pages/Expenses').then((m) => ({ default: m.Expenses })));
const Engagement = lazy(() => import('./pages/Engagement').then((m) => ({ default: m.Engagement })));
const Workflows = lazy(() => import('./pages/Workflows').then((m) => ({ default: m.Workflows })));
const HSE = lazy(() => import('./pages/HSE').then((m) => ({ default: m.HSE })));
const Assets = lazy(() => import('./pages/Assets').then((m) => ({ default: m.Assets })));
const Analytics = lazy(() => import('./pages/Analytics').then((m) => ({ default: m.Analytics })));
const Announcements = lazy(() => import('./pages/Announcements').then((m) => ({ default: m.Announcements })));
const SalaryAdvances = lazy(() => import('./pages/SalaryAdvances').then((m) => ({ default: m.SalaryAdvances })));
const Rewards = lazy(() => import('./pages/Rewards').then((m) => ({ default: m.Rewards })));
const Login = lazy(() => import('./pages/Login').then((m) => ({ default: m.Login })));
const PublicCareers = lazy(() => import('./pages/PublicCareers').then((m) => ({ default: m.PublicCareers })));
const PublicDocument = lazy(() => import('./pages/PublicDocument').then((m) => ({ default: m.PublicDocument })));
const PublicSignature = lazy(() => import('./pages/PublicSignature').then((m) => ({ default: m.PublicSignature })));
const Referrals = lazy(() => import('./pages/Referrals').then((m) => ({ default: m.Referrals })));
const Mentorship = lazy(() => import('./pages/Mentorship').then((m) => ({ default: m.Mentorship })));
const ContractStudio = lazy(() => import('./pages/ContractStudio').then((m) => ({ default: m.ContractStudio })));
const MedicalVisitsHub = lazy(() => import('./pages/MedicalVisitsHub').then((m) => ({ default: m.MedicalVisitsHub })));
const ClimateSurveys = lazy(() => import('./pages/ClimateSurveys').then((m) => ({ default: m.ClimateSurveys })));
const Offboarding = lazy(() => import('./pages/Offboarding').then((m) => ({ default: m.Offboarding })));
const KudosWall = lazy(() => import('./pages/KudosWall').then((m) => ({ default: m.KudosWall })));
const AiSourcing = lazy(() => import('./pages/AiSourcing').then((m) => ({ default: m.AiSourcing })));
const PayrollSimulation = lazy(() => import('./pages/PayrollSimulation').then((m) => ({ default: m.PayrollSimulation })));
const ShiftScheduler = lazy(() => import('./pages/ShiftScheduler').then((m) => ({ default: m.ShiftScheduler })));
const Benefits = lazy(() => import('./pages/Benefits').then((m) => ({ default: m.Benefits })));
const Ethics = lazy(() => import('./pages/Ethics').then((m) => ({ default: m.Ethics })));
const Subcontractors = lazy(() => import('./pages/Subcontractors').then((m) => ({ default: m.Subcontractors })));
const DeiDashboard = lazy(() => import('./pages/DeiDashboard').then((m) => ({ default: m.DeiDashboard })));
const CareerPath = lazy(() => import('./pages/CareerPath').then((m) => ({ default: m.CareerPath })));
const TeamHealth = lazy(() => import('./pages/TeamHealth').then((m) => ({ default: m.TeamHealth })));
const PublicPortal = lazy(() => import('./pages/PublicPortal').then((m) => ({ default: m.PublicPortal })));
const VerifyDocument = lazy(() => import('./pages/VerifyDocument').then((m) => ({ default: m.VerifyDocument })));
const SimulateurEmbauche = lazy(() => import('./pages/SimulateurEmbauche').then((m) => ({ default: m.SimulateurEmbauche })));
const TalentMarketplace = lazy(() => import('./pages/TalentMarketplace').then((m) => ({ default: m.TalentMarketplace })));
const DoleancesDelegues = lazy(() => import('./pages/DoleancesDelegues').then((m) => ({ default: m.DoleancesDelegues })));
const GestionFDFP = lazy(() => import('./pages/GestionFDFP').then((m) => ({ default: m.GestionFDFP })));
const Feedback360 = lazy(() => import('./pages/Feedback360').then((m) => ({ default: m.Feedback360 })));
const ParcoursOnboarding = lazy(() => import('./pages/ParcoursOnboarding').then((m) => ({ default: m.ParcoursOnboarding })));
const PlanSuccession = lazy(() => import('./pages/PlanSuccession').then((m) => ({ default: m.PlanSuccession })));
const MutuelleSante = lazy(() => import('./pages/MutuelleSante').then((m) => ({ default: m.MutuelleSante })));
const BarometreQVT = lazy(() => import('./pages/BarometreQVT').then((m) => ({ default: m.BarometreQVT })));
const KiosqueAttestations = lazy(() => import('./pages/KiosqueAttestations').then((m) => ({ default: m.KiosqueAttestations })));
const PeriodesEssai = lazy(() => import('./pages/PeriodesEssai').then((m) => ({ default: m.PeriodesEssai })));
const StudioOKR = lazy(() => import('./pages/StudioOKR').then((m) => ({ default: m.StudioOKR })));
const ObservatoireGPEC = lazy(() => import('./pages/ObservatoireGPEC').then((m) => ({ default: m.ObservatoireGPEC })));
const RegistreUniquePersonnel = lazy(() => import('./pages/RegistreUniquePersonnel').then((m) => ({ default: m.RegistreUniquePersonnel })));
const ComiteCSST = lazy(() => import('./pages/ComiteCSST').then((m) => ({ default: m.ComiteCSST })));
const FlotteMobile = lazy(() => import('./pages/FlotteMobile').then((m) => ({ default: m.FlotteMobile })));
const RegistreVisiteurs = lazy(() => import('./pages/RegistreVisiteurs').then((m) => ({ default: m.RegistreVisiteurs })));
const EnquetesAccidents = lazy(() => import('./pages/EnquetesAccidents').then((m) => ({ default: m.EnquetesAccidents })));
const EntretiensDepart = lazy(() => import('./pages/EntretiensDepart').then((m) => ({ default: m.EntretiensDepart })));
const BilansCarriere = lazy(() => import('./pages/BilansCarriere').then((m) => ({ default: m.BilansCarriere })));
const InnovationParticipative = lazy(() => import('./pages/InnovationParticipative').then((m) => ({ default: m.InnovationParticipative })));
const RelationsEcolesCampus = lazy(() => import('./pages/RelationsEcolesCampus').then((m) => ({ default: m.RelationsEcolesCampus })));
const SentinelleBurnout = lazy(() => import('./pages/SentinelleBurnout').then((m) => ({ default: m.SentinelleBurnout })));
const SmartAutomations = lazy(() => import('./pages/SmartAutomations').then((m) => ({ default: m.SmartAutomations })));
const SalaireALaDemande = lazy(() => import('./pages/SalaireALaDemande').then((m) => ({ default: m.SalaireALaDemande })));
const SimulateurCarriereIA = lazy(() => import('./pages/SimulateurCarriereIA').then((m) => ({ default: m.SimulateurCarriereIA })));
const GreenHR = lazy(() => import('./pages/GreenHR').then((m) => ({ default: m.GreenHR })));

import { FloatingChat } from './components/FloatingChat';
import { CommandCenter } from './components/CommandCenter';
import { FeedbackWidget } from './components/FeedbackWidget';
import { BottomNav } from './components/layout/BottomNav';
const CampagneEntretiensEap = lazy(() => import('./pages/CampagneEntretiensEap').then((m) => ({ default: m.CampagneEntretiensEap })));
const RevueSalarialeMerite = lazy(() => import('./pages/RevueSalarialeMerite').then((m) => ({ default: m.RevueSalarialeMerite })));
const CongesEvenementsFamiliaux = lazy(() => import('./pages/CongesEvenementsFamiliaux').then((m) => ({ default: m.CongesEvenementsFamiliaux })));
const BourseInterneMobilite = lazy(() => import('./pages/BourseInterneMobilite').then((m) => ({ default: m.BourseInterneMobilite })));
const ConseillerJuridique = lazy(() => import('./pages/ConseillerJuridique').then((m) => ({ default: m.ConseillerJuridique })));
const ContinuiteActivite = lazy(() => import('./pages/ContinuiteActivite').then((m) => ({ default: m.ContinuiteActivite })));
const CovoiturageSecurite = lazy(() => import('./pages/CovoiturageSecurite').then((m) => ({ default: m.CovoiturageSecurite })));
const AgenceBattle = lazy(() => import('./pages/AgenceBattle').then((m) => ({ default: m.AgenceBattle })));
const QuizVenteMatin = lazy(() => import('./pages/QuizVenteMatin').then((m) => ({ default: m.QuizVenteMatin })));
const OuvertureAgence = lazy(() => import('./pages/OuvertureAgence').then((m) => ({ default: m.OuvertureAgence })));
const BourseStock = lazy(() => import('./pages/BourseStock').then((m) => ({ default: m.BourseStock })));
const SanteExpress = lazy(() => import('./pages/SanteExpress').then((m) => ({ default: m.SanteExpress })));
const TitularisationHonneur = lazy(() => import('./pages/TitularisationHonneur').then((m) => ({ default: m.TitularisationHonneur })));
const CaisseSecurite = lazy(() => import('./pages/CaisseSecurite').then((m) => ({ default: m.CaisseSecurite })));
const TontineRh = lazy(() => import('./pages/TontineRh').then((m) => ({ default: m.TontineRh })));
const AssistanceSilence = lazy(() => import('./pages/AssistanceSilence').then((m) => ({ default: m.AssistanceSilence })));
const BerceauSii = lazy(() => import('./pages/BerceauSii').then((m) => ({ default: m.BerceauSii })));
const ClesCoffres = lazy(() => import('./pages/ClesCoffres').then((m) => ({ default: m.ClesCoffres })));
const SmartphoneSecours = lazy(() => import('./pages/SmartphoneSecours').then((m) => ({ default: m.SmartphoneSecours })));
const SecourismeBoutique = lazy(() => import('./pages/SecourismeBoutique').then((m) => ({ default: m.SecourismeBoutique })));
const SolidariteConges = lazy(() => import('./pages/SolidariteConges').then((m) => ({ default: m.SolidariteConges })));
const MeteoConfort = lazy(() => import('./pages/MeteoConfort').then((m) => ({ default: m.MeteoConfort })));
const EquipementsDemo = lazy(() => import('./pages/EquipementsDemo').then((m) => ({ default: m.EquipementsDemo })));
const PopoteAgence = lazy(() => import('./pages/PopoteAgence').then((m) => ({ default: m.PopoteAgence })));
const ParrainageStagiaires = lazy(() => import('./pages/ParrainageStagiaires').then((m) => ({ default: m.ParrainageStagiaires })));
const CommissionsLive = lazy(() => import('./pages/CommissionsLive').then((m) => ({ default: m.CommissionsLive })));
const EtoileOmbre = lazy(() => import('./pages/EtoileOmbre').then((m) => ({ default: m.EtoileOmbre })));
const PassDeluge = lazy(() => import('./pages/PassDeluge').then((m) => ({ default: m.PassDeluge })));
const PermutationQuartier = lazy(() => import('./pages/PermutationQuartier').then((m) => ({ default: m.PermutationQuartier })));
const ConstatMoto = lazy(() => import('./pages/ConstatMoto').then((m) => ({ default: m.ConstatMoto })));
const BadgeuseNomade = lazy(() => import('./pages/BadgeuseNomade').then((m) => ({ default: m.BadgeuseNomade })));
const SimSwapArtci = lazy(() => import('./pages/SimSwapArtci').then((m) => ({ default: m.SimSwapArtci })));
const SosMicroAvance = lazy(() => import('./pages/SosMicroAvance').then((m) => ({ default: m.SosMicroAvance })));
const RentreeScolaire = lazy(() => import('./pages/RentreeScolaire').then((m) => ({ default: m.RentreeScolaire })));
const BonsFestifs = lazy(() => import('./pages/BonsFestifs').then((m) => ({ default: m.BonsFestifs })));
const CagnotteSolidarite = lazy(() => import('./pages/CagnotteSolidarite').then((m) => ({ default: m.CagnotteSolidarite })));
const AlloIncivilites = lazy(() => import('./pages/AlloIncivilites').then((m) => ({ default: m.AlloIncivilites })));
const PasseportHauteur = lazy(() => import('./pages/PasseportHauteur').then((m) => ({ default: m.PasseportHauteur })));
const AmbassadeurFibre = lazy(() => import('./pages/AmbassadeurFibre').then((m) => ({ default: m.AmbassadeurFibre })));
const FraisCarburant = lazy(() => import('./pages/FraisCarburant').then((m) => ({ default: m.FraisCarburant })));
const TopVendeurRegions = lazy(() => import('./pages/TopVendeurRegions').then((m) => ({ default: m.TopVendeurRegions })));
const KiosqueUniformes = lazy(() => import('./pages/KiosqueUniformes').then((m) => ({ default: m.KiosqueUniformes })));
const AcademieManager = lazy(() => import('./pages/AcademieManager').then((m) => ({ default: m.AcademieManager })));
const AuditClientMystere = lazy(() => import('./pages/AuditClientMystere').then((m) => ({ default: m.AuditClientMystere })));
const PasseportEvenements = lazy(() => import('./pages/PasseportEvenements').then((m) => ({ default: m.PasseportEvenements })));
const BilanSanteBoutique = lazy(() => import('./pages/BilanSanteBoutique').then((m) => ({ default: m.BilanSanteBoutique })));
const AlumniElite = lazy(() => import('./pages/AlumniElite').then((m) => ({ default: m.AlumniElite })));
const GasoilGroupe = lazy(() => import('./pages/GasoilGroupe').then((m) => ({ default: m.GasoilGroupe })));
const UrgenceProvince = lazy(() => import('./pages/UrgenceProvince').then((m) => ({ default: m.UrgenceProvince })));
const SavCartesSim = lazy(() => import('./pages/SavCartesSim').then((m) => ({ default: m.SavCartesSim })));
const ObjetsTrouves = lazy(() => import('./pages/ObjetsTrouves').then((m) => ({ default: m.ObjetsTrouves })));
const RequisitionsArtci = lazy(() => import('./pages/RequisitionsArtci').then((m) => ({ default: m.RequisitionsArtci })));
const VentePriveeStaff = lazy(() => import('./pages/VentePriveeStaff').then((m) => ({ default: m.VentePriveeStaff })));
const MaracanaLigue = lazy(() => import('./pages/MaracanaLigue').then((m) => ({ default: m.MaracanaLigue })));
const SprintFinMois = lazy(() => import('./pages/SprintFinMois').then((m) => ({ default: m.SprintFinMois })));
const FastCnps = lazy(() => import('./pages/FastCnps').then((m) => ({ default: m.FastCnps })));
const LeadershipFeminin = lazy(() => import('./pages/LeadershipFeminin').then((m) => ({ default: m.LeadershipFeminin })));
const RecyclageBoutique = lazy(() => import('./pages/RecyclageBoutique').then((m) => ({ default: m.RecyclageBoutique })));
const KitEnergieNomade = lazy(() => import('./pages/KitEnergieNomade').then((m) => ({ default: m.KitEnergieNomade })));
const VoiceToHr = lazy(() => import('./pages/VoiceToHr').then((m) => ({ default: m.VoiceToHr })));
const ChurnPredictor = lazy(() => import('./pages/ChurnPredictor').then((m) => ({ default: m.ChurnPredictor })));
const AttestationsSecurisees = lazy(() => import('./pages/AttestationsSecurisees').then((m) => ({ default: m.AttestationsSecurisees })));
const OfflineModeSync = lazy(() => import('./pages/OfflineModeSync').then((m) => ({ default: m.OfflineModeSync })));
const EntraideMateriel = lazy(() => import('./pages/EntraideMateriel').then((m) => ({ default: m.EntraideMateriel })));
const MaintenanceQhse = lazy(() => import('./pages/MaintenanceQhse').then((m) => ({ default: m.MaintenanceQhse })));
const PassSante = lazy(() => import('./pages/PassSante').then((m) => ({ default: m.PassSante })));
const RetourVillage = lazy(() => import('./pages/RetourVillage').then((m) => ({ default: m.RetourVillage })));
const BourseScolaire = lazy(() => import('./pages/BourseScolaire').then((m) => ({ default: m.BourseScolaire })));
const BiometriePresence = lazy(() => import('./pages/BiometriePresence').then((m) => ({ default: m.BiometriePresence })));
const AuditCaissesSim = lazy(() => import('./pages/AuditCaissesSim').then((m) => ({ default: m.AuditCaissesSim })));
const BouclierMeps = lazy(() => import('./pages/BouclierMeps').then((m) => ({ default: m.BouclierMeps })));
const TitresCedeao = lazy(() => import('./pages/TitresCedeao').then((m) => ({ default: m.TitresCedeao })));
const CaravaneStreetMarketing = lazy(() => import('./pages/CaravaneStreetMarketing').then((m) => ({ default: m.CaravaneStreetMarketing })));
const JobDatingQr = lazy(() => import('./pages/JobDatingQr').then((m) => ({ default: m.JobDatingQr })));
const EcoScoreMoto = lazy(() => import('./pages/EcoScoreMoto').then((m) => ({ default: m.EcoScoreMoto })));
const PassLagunaire = lazy(() => import('./pages/PassLagunaire').then((m) => ({ default: m.PassLagunaire })));
const PodcastsDialectes = lazy(() => import('./pages/PodcastsDialectes').then((m) => ({ default: m.PodcastsDialectes })));
const ChocDesGuichets = lazy(() => import('./pages/ChocDesGuichets').then((m) => ({ default: m.ChocDesGuichets })));
const ConciergeriePapiers = lazy(() => import('./pages/ConciergeriePapiers').then((m) => ({ default: m.ConciergeriePapiers })));
const EcouteSerenite = lazy(() => import('./pages/EcouteSerenite').then((m) => ({ default: m.EcouteSerenite })));
const PeseePostesHay = lazy(() => import('./pages/PeseePostesHay').then((m) => ({ default: m.PeseePostesHay })));
const CoffreFortNumerique = lazy(() => import('./pages/CoffreFortNumerique').then((m) => ({ default: m.CoffreFortNumerique })));
const MoteurCommissionsSpm = lazy(() => import('./pages/MoteurCommissionsSpm').then((m) => ({ default: m.MoteurCommissionsSpm })));
const HeuresSupLegales = lazy(() => import('./pages/HeuresSupLegales').then((m) => ({ default: m.HeuresSupLegales })));
const SecuriteCriseRh = lazy(() => import('./pages/SecuriteCriseRh').then((m) => ({ default: m.SecuriteCriseRh })));
const AccordsEntrepriseNao = lazy(() => import('./pages/AccordsEntrepriseNao').then((m) => ({ default: m.AccordsEntrepriseNao })));
const ComplianceConflitsInterets = lazy(() => import('./pages/ComplianceConflitsInterets').then((m) => ({ default: m.ComplianceConflitsInterets })));
const SegregationDevoirsSod = lazy(() => import('./pages/SegregationDevoirsSod').then((m) => ({ default: m.SegregationDevoirsSod })));
const CapaciteChargeAgences = lazy(() => import('./pages/CapaciteChargeAgences').then((m) => ({ default: m.CapaciteChargeAgences })));
const IndemnitesFinCarriereIdr = lazy(() => import('./pages/IndemnitesFinCarriereIdr').then((m) => ({ default: m.IndemnitesFinCarriereIdr })));
const MatricePolyvalenceSuppleance = lazy(() => import('./pages/MatricePolyvalenceSuppleance'));
const EvaluationEfficaciteFdfp = lazy(() => import('./pages/EvaluationEfficaciteFdfp'));
const RuptureConventionnelleAmiable = lazy(() => import('./pages/RuptureConventionnelleAmiable'));
const SimulateurNoriaGvt = lazy(() => import('./pages/SimulateurNoriaGvt'));
const BilanSocialIndividuelBsi = lazy(() => import('./pages/BilanSocialIndividuelBsi'));
const StrategicWorkforcePlanning = lazy(() => import('./pages/StrategicWorkforcePlanning'));
const ContinuousFeedbackCheckins = lazy(() => import('./pages/ContinuousFeedbackCheckins'));
const PeopleAnalyticsFlightRisk = lazy(() => import('./pages/PeopleAnalyticsFlightRisk'));
const OrchestrationOnboardingOffboarding = lazy(() => import('./pages/OrchestrationOnboardingOffboarding'));
const EspaceDialogueSocialBdese = lazy(() => import('./pages/EspaceDialogueSocialBdese'));
const TalentReview9Box = lazy(() => import('./pages/TalentReview9Box'));
const BouclierPreAuditCnps = lazy(() => import('./pages/BouclierPreAuditCnps'));
const BoursePermutationAgences = lazy(() => import('./pages/BoursePermutationAgences'));
const BarometrePeriodeEssai = lazy(() => import('./pages/BarometrePeriodeEssai'));
const FacteurBradfordAbsenteisme = lazy(() => import('./pages/FacteurBradfordAbsenteisme'));
const RegistreDisciplinaireSanctions = lazy(() => import('./pages/RegistreDisciplinaireSanctions'));
const SoldeDeToutCompte = lazy(() => import('./pages/SoldeDeToutCompte'));
const MaterniteAllaitementProtection = lazy(() => import('./pages/MaterniteAllaitementProtection'));
const SaisiesArretsQuotiteCessible = lazy(() => import('./pages/SaisiesArretsQuotiteCessible'));
const CreditHeuresDeleguesProteges = lazy(() => import('./pages/CreditHeuresDeleguesProteges'));
const ClassificationCcniEchelons = lazy(() => import('./pages/ClassificationCcniEchelons'));
const RapportSocialInspectionMeps = lazy(() => import('./pages/RapportSocialInspectionMeps'));
const PlanAmeliorationPerformancePip = lazy(() => import('./pages/PlanAmeliorationPerformancePip'));
const PromessesEmbaucheOffres = lazy(() => import('./pages/PromessesEmbaucheOffres'));
const AnalytiqueRecrutementRoi = lazy(() => import('./pages/AnalytiqueRecrutementRoi'));
const PassationPosteKnowledgeHandover = lazy(() => import('./pages/PassationPosteKnowledgeHandover'));
const BarometreManagerialUpwardFeedback = lazy(() => import('./pages/BarometreManagerialUpwardFeedback'));
const NotesServiceAccusesLecture = lazy(() => import('./pages/NotesServiceAccusesLecture'));
const MutationsGeographiquesInstallation = lazy(() => import('./pages/MutationsGeographiquesInstallation'));
const LicenciementEconomiqueOrdreLegal = lazy(() => import('./pages/LicenciementEconomiqueOrdreLegal'));
const OuverturePosteHeadcount = lazy(() => import('./pages/OuverturePosteHeadcount'));
const DemandesModificationEtatCivil = lazy(() => import('./pages/DemandesModificationEtatCivil'));
const CalendrierConflitsCongesAgence = lazy(() => import('./pages/CalendrierConflitsCongesAgence'));
const AuditAnomaliesPrePaie = lazy(() => import('./pages/AuditAnomaliesPrePaie'));

const Unauthorized = () => (
  <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center space-y-3">
    <div className="w-14 h-14 rounded-2xl bg-red-50 border border-red-200 flex items-center justify-center text-2xl">🔒</div>
    <h2 className="text-xl font-black text-[#002B7F]">Accès Restreint</h2>
    <p className="text-sm text-slate-500 max-w-md">Votre profil actuel ne dispose pas des habilitations requises pour consulter ce module. Contactez la Direction RH si nécessaire.</p>
    <a href="/" className="mt-2 inline-flex items-center px-4 py-2 rounded-lg bg-[#002B7F] text-white text-xs font-bold hover:bg-blue-900 transition-colors">Retour au Tableau de Bord</a>
  </div>
);

const AppContent = () => {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try { return localStorage.getItem('sirh_sidebar_collapsed') === 'true'; } catch { return false; }
  });
  const [currentDomain, setCurrentDomain] = useState('Accueil');

  useEffect(() => {
    try { localStorage.setItem('sirh_sidebar_collapsed', String(isSidebarCollapsed)); } catch {}
  }, [isSidebarCollapsed]);
  const [isOffline, setIsOffline] = useState(!navigator.onLine);
  const [justReconnected, setJustReconnected] = useState(false);
  const [showScrollTop, setShowScrollTop] = useState(false);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [goChordActive, setGoChordActive] = useState(false);
  const [privacyMode, setPrivacyMode] = useState(() => {
    try { return localStorage.getItem('sirh_privacy_mode') === 'true'; } catch { return false; }
  });
  const [compactMode, setCompactMode] = useState(() => {
    try { return localStorage.getItem('sirh_density') === 'compact'; } catch { return false; }
  });
  const [routeProgress, setRouteProgress] = useState(false);
  const goChordTimerRef = useRef(null);
  const mainRef = useRef(null);

  useEffect(() => {
    document.body.classList.toggle('privacy-mode', privacyMode);
    try { localStorage.setItem('sirh_privacy_mode', String(privacyMode)); } catch {}
  }, [privacyMode]);

  useEffect(() => {
    document.body.classList.toggle('density-compact', compactMode);
    try { localStorage.setItem('sirh_density', compactMode ? 'compact' : 'comfortable'); } catch {}
  }, [compactMode]);

  // Surveillance temps réel de la connexion réseau (agences 4G / terrain)
  useEffect(() => {
    const handleOffline = () => {
      setIsOffline(true);
      setJustReconnected(false);
    };
    const handleOnline = () => {
      setIsOffline(false);
      setJustReconnected(true);
      setTimeout(() => setJustReconnected(false), 3500);
    };
    window.addEventListener('offline', handleOffline);
    window.addEventListener('online', handleOnline);
    return () => {
      window.removeEventListener('offline', handleOffline);
      window.removeEventListener('online', handleOnline);
    };
  }, []);

  const activeNavItem = useMemo(() => {
    const items = getAllNavItems(t);
    return items.find((i) => i.path === location.pathname) || null;
  }, [location.pathname, t]);

  // Préchargement silencieux des 5 écrans les plus utilisés lorsque le navigateur est inactif
  useEffect(() => {
    if (user) {
      prefetchCoreRoutesOnIdle();
    }
  }, [user]);

  // Titre d'onglet dynamique + Scroll-to-Top + Barre de progression fine de transition
  useEffect(() => {
    document.title = activeNavItem ? `${activeNavItem.name} · SIRH-SII` : 'SIRH-SII · Côte d\'Ivoire';
    if (mainRef.current) {
      mainRef.current.scrollTo({ top: 0, behavior: 'instant' });
    }
    setRouteProgress(true);
    const tmr = setTimeout(() => setRouteProgress(false), 320);
    return () => clearTimeout(tmr);
  }, [location.pathname, activeNavItem]);

  // Raccourcis clavier globaux : ⌘B (Sidebar), ? (Aide), G+touche (Navigation éclair)
  useEffect(() => {
    const GO_ROUTES = {
      d: '/',
      e: '/employees',
      o: '/org-chart',
      p: '/payroll',
      c: '/leaves',
      r: '/recruitment'
    };
    const isTypingTarget = () => {
      const el = document.activeElement;
      return !!(el && (['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName) || el.isContentEditable));
    };

    const onKey = (e) => {
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setPrivacyMode((prev) => !prev);
        return;
      }
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'b') {
        e.preventDefault();
        setIsSidebarCollapsed((prev) => !prev);
        return;
      }
      if (e.key === 'Escape') {
        setShowShortcuts(false);
        setGoChordActive(false);
        return;
      }
      if (isTypingTarget() || e.metaKey || e.ctrlKey || e.altKey) return;

      if (e.key === '/') {
        const searchEl = mainRef.current?.querySelector('input[type="text"], input[type="search"], input:not([type])');
        if (searchEl) {
          e.preventDefault();
          searchEl.focus();
          searchEl.select?.();
          return;
        }
      }

      if (e.key === '?') {
        e.preventDefault();
        setShowShortcuts((prev) => !prev);
        return;
      }

      const key = e.key.toLowerCase();
      if (goChordActive && GO_ROUTES[key]) {
        e.preventDefault();
        clearTimeout(goChordTimerRef.current);
        setGoChordActive(false);
        navigate(GO_ROUTES[key]);
        return;
      }

      if (key === 'g') {
        setGoChordActive(true);
        clearTimeout(goChordTimerRef.current);
        goChordTimerRef.current = setTimeout(() => setGoChordActive(false), 1600);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      clearTimeout(goChordTimerRef.current);
    };
  }, [goChordActive, navigate]);

  // Vérification publique d'un document (QR d'attestation) : rendue hors de
  // toute session, qu'un utilisateur soit connecté ou non — le visiteur est
  // typiquement un tiers (banque, bailleur) sans compte.
  /**
   * Retrait d'un document remis par la RH. Rendu hors de toute session, comme
   * la vérification : les salariés n'ouvrent plus de compte, et c'est le jeton
   * du lien qui vaut autorisation.
   */
  if (location.pathname.startsWith('/document/')) {
    return (
      <Routes>
        <Route path="/document/:token" element={<PublicDocument />} />
      </Routes>
    );
  }

  // Écran d'agence, badge et bilan annuel : ouverts par jeton, hors session.
  // La TV de la boutique, le client qui scanne et le salarié qui ouvre son
  // bilan n'ont pas de compte.
  if (location.pathname.startsWith('/ecran/')) {
    return (
      <Routes>
        <Route path="/ecran/:token" element={<MurAgence />} />
      </Routes>
    );
  }

  if (location.pathname.startsWith('/badge/')) {
    return (
      <Routes>
        <Route path="/badge/verifier/:jeton" element={<BadgeVerification />} />
        <Route path="/badge/:jeton" element={<BadgeCarte />} />
      </Routes>
    );
  }

  if (location.pathname === '/emarger') {
    return (
      <Routes>
        <Route path="/emarger" element={<Emarger />} />
      </Routes>
    );
  }

  if (location.pathname.startsWith('/emargement/')) {
    return (
      <Routes>
        <Route path="/emargement/:token" element={<EcranEmargement />} />
      </Routes>
    );
  }

  if (location.pathname === '/pointer') {
    return (
      <Routes>
        <Route path="/pointer" element={<Pointer />} />
      </Routes>
    );
  }

  if (location.pathname.startsWith('/bienvenue/')) {
    return (
      <Routes>
        <Route path="/bienvenue/:token" element={<Bienvenue />} />
      </Routes>
    );
  }

  if (location.pathname.startsWith('/livre-dor/')) {
    return (
      <Routes>
        <Route path="/livre-dor/remise/:jeton" element={<LivreDorRemise />} />
        <Route path="/livre-dor/:jeton" element={<LivreDorEcrire />} />
      </Routes>
    );
  }

  if (location.pathname.startsWith('/mon-annee/')) {
    return (
      <Routes>
        <Route path="/mon-annee/:token" element={<MonAnnee />} />
      </Routes>
    );
  }

  if (location.pathname.startsWith('/verify/')) {
    return (
      <Routes>
        <Route path="/verify/:token" element={<VerifyDocument />} />
      </Routes>
    );
  }

  if (isLoading) {
    return (
      <div className="h-screen w-screen flex items-center justify-center bg-slate-50">
        <span className="animate-spin h-10 w-10 border-4 border-blue-600 border-t-transparent rounded-full"></span>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/ethics" element={<Ethics />} />
        <Route path="/login" element={<Login />} />
        <Route path="/careers" element={<PublicCareers />} />
        <Route path="/sign/:token" element={<PublicSignature />} />
        <Route path="/portal" element={<PublicPortal />} />
        <Route path="/verify/:token" element={<VerifyDocument />} />
        <Route path="*" element={<Login />} />
      </Routes>
    );
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden bg-slate-50 font-sans relative">
      {/* Lien d'accessibilité clavier : Aller au contenu principal */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[10001] focus:px-4 focus:py-2 focus:rounded-xl focus:bg-[#002B7F] focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Aller au contenu principal
      </a>

      {/* Barre de progression fine de transition d'écran */}
      {routeProgress && (
        <div className="fixed top-0 left-0 right-0 h-[2.5px] z-[9999] bg-gradient-to-r from-[#002B7F] via-sky-500 to-[#008000] animate-pulse pointer-events-none no-print" />
      )}

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-sm md:hidden"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Full Width Top Navigation (Header) */}
      <Header 
        onMenuClick={() => setIsMobileMenuOpen(true)} 
        currentDomain={currentDomain}
        setCurrentDomain={setCurrentDomain}
      />

      <div className="flex flex-1 overflow-hidden relative">
        {/* Contextual Sidebar (rétractable sur Desktop avec ⌘B) */}
        <Sidebar
          className={`fixed inset-y-0 left-0 z-50 shrink-0 transition-all duration-300 ease-in-out md:relative ${
            isMobileMenuOpen ? 'translate-x-0 shadow-xl' : '-translate-x-full'
          } ${isSidebarCollapsed ? 'md:hidden' : 'md:translate-x-0'}`}
          setIsMobileMenuOpen={setIsMobileMenuOpen}
          currentDomain={currentDomain}
        />
        
        <main
          id="main-content"
          ref={mainRef}
          onScroll={(e) => setShowScrollTop(e.currentTarget.scrollTop > 400)}
          className="flex-1 overflow-y-auto bg-[#F1F5F9] pb-20 md:pb-6"
        >
          {/* Alerte réseau hors-ligne / reconnexion */}
          {isOffline && (
            <div className="bg-amber-600 text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 no-print">
              <WifiOff size={14} />
              <span>Connexion réseau interrompue — Passage en mode hors-ligne. Vos écrans restent consultables.</span>
            </div>
          )}
          {justReconnected && (
            <div className="bg-[#008000] text-white px-4 py-2 text-xs font-bold flex items-center justify-center gap-2 no-print">
              <Wifi size={14} />
              <span>Connexion rétablie — Synchronisation temps réel active.</span>
            </div>
          )}
          {/* Barre contextuelle : Rétractation Sidebar (⌘B) + Fil d'Ariane */}
          <div className="sticky top-0 z-10 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 md:px-6 py-2 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={() => setIsSidebarCollapsed((c) => !c)}
                title={isSidebarCollapsed ? 'Afficher le menu latéral (⌘B)' : 'Masquer le menu latéral pour élargir la vue (⌘B)'}
                className="hidden md:inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-slate-500 hover:text-[#002B7F] hover:bg-blue-50 border border-transparent hover:border-blue-200/70 transition-all shrink-0 cursor-pointer"
              >
                {isSidebarCollapsed ? <PanelLeftOpen size={15} /> : <PanelLeftClose size={15} />}
                <span className="text-[11px] font-semibold hidden lg:inline">
                  {isSidebarCollapsed ? 'Afficher menu' : 'Pleine largeur'}
                </span>
              </button>

              <div className="hidden md:block h-4 w-px bg-slate-200 shrink-0" />

              {/* Navigation Historique Rapide (Précédent / Suivant) */}
              <div className="hidden sm:inline-flex items-center gap-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => navigate(-1)}
                  title="Page précédente"
                  aria-label="Page précédente"
                  className="p-1 rounded-md text-slate-400 hover:text-[#002B7F] hover:bg-blue-50 transition-colors"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  onClick={() => navigate(1)}
                  title="Page suivante"
                  aria-label="Page suivante"
                  className="p-1 rounded-md text-slate-400 hover:text-[#002B7F] hover:bg-blue-50 transition-colors"
                >
                  <ChevronRight size={14} />
                </button>
              </div>

              {/* Fil d'Ariane */}
              <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-slate-500 truncate">
                <Link to="/" className="hover:text-[#002B7F] flex items-center gap-1 font-medium shrink-0">
                  <Home size={13} />
                  <span className="hidden sm:inline">Accueil</span>
                </Link>
                {activeNavItem && activeNavItem.path !== '/' && (
                  <>
                    <ChevronRight size={13} className="text-slate-300 shrink-0" />
                    <span className="font-medium text-slate-500 hidden sm:inline shrink-0">{activeNavItem.domain}</span>
                    {activeNavItem.category && (
                      <>
                        <ChevronRight size={13} className="text-slate-300 hidden md:inline shrink-0" />
                        <span className="font-medium text-slate-500 hidden md:inline shrink-0">{activeNavItem.category}</span>
                      </>
                    )}
                    <ChevronRight size={13} className="text-slate-300 shrink-0" />
                    <span className="font-bold text-[#002B7F] truncate">{activeNavItem.name}</span>
                  </>
                )}
              </nav>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setCompactMode((c) => !c)}
                title={compactMode ? 'Passer en affichage Confort (aéré)' : 'Passer en affichage Compact (haute densité tableaux)'}
                className={`hidden md:inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                  compactMode
                    ? 'bg-blue-50 text-[#002B7F] border-blue-200'
                    : 'text-slate-400 hover:text-[#002B7F] hover:bg-blue-50 border-transparent'
                }`}
              >
                <Rows3 size={13} />
                <span className="hidden lg:inline">{compactMode ? 'Compact' : 'Confort'}</span>
              </button>

              <button
                type="button"
                onClick={() => setPrivacyMode((p) => !p)}
                title={privacyMode ? 'Désactiver le mode confidentialité (⌘⇧P)' : 'Masquer les données sensibles en open-space (⌘⇧P)'}
                className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-lg text-[11px] font-semibold transition-all cursor-pointer border ${
                  privacyMode
                    ? 'bg-amber-50 text-amber-800 border-amber-200'
                    : 'text-slate-400 hover:text-[#002B7F] hover:bg-blue-50 border-transparent'
                }`}
              >
                {privacyMode ? <EyeOff size={13} /> : <Eye size={13} />}
                <span className="hidden lg:inline">{privacyMode ? 'Confidentiel actif' : 'Discrétion'}</span>
              </button>

              <button
                type="button"
                onClick={() => setShowShortcuts(true)}
                className="hidden xl:inline-flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 hover:text-[#002B7F] shrink-0 cursor-pointer transition-colors"
                title="Afficher tous les raccourcis clavier (?)"
              >
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-mono">⌘K</kbd>
                <span>Recherche</span>
                <span>·</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-mono">/</kbd>
                <span>Filtrer</span>
                <span>·</span>
                <kbd className="px-1.5 py-0.5 rounded bg-slate-100 border border-slate-200 text-slate-600 font-mono">?</kbd>
              </button>
            </div>
          </div>

          <div className="p-4 md:p-6">
          <ErrorBoundary key={location.pathname}>
          <Suspense fallback={<EcranEnChargement />}>
          <Routes>
            {/* Redirect root based on role */}
            <Route path="/" element={<Dashboard />} />
            
            {/* Redirect legacy /my-space to root */}
            <Route path="/my-space" element={<Navigate to="/" replace />} />

            {/* Employee Accessible Routes (Self-Service) */}
            <Route path="/leaves" element={<Leaves />} />
            <Route path="/expenses" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Expenses />
              </ProtectedRoute>
            } />
            <Route path="/absences" element={
              <ProtectedRoute>
                <Timesheet />
              </ProtectedRoute>
            } />
            <Route path="/payroll/:id" element={<PayslipViewer />} />
            
            {/* Restricted Directory Routes */}
            <Route path="/employees" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Employees />
              </ProtectedRoute>
            } />
            <Route path="/employees/:id" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <EmployeeProfile />
              </ProtectedRoute>
            } />
            <Route path="/org-chart" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <OrgChart />
              </ProtectedRoute>
            } />
            <Route path="/orgchart" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <OrgChart />
              </ProtectedRoute>
            } />
            <Route path="/campagne-eap" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <CampagneEntretiensEap />
              </ProtectedRoute>
            } />
            <Route path="/entretiens-annuels" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <CampagneEntretiensEap />
              </ProtectedRoute>
            } />
            <Route path="/revue-salariale-merite" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <RevueSalarialeMerite />
              </ProtectedRoute>
            } />
            <Route path="/conges-evenements-familiaux" element={
              <ProtectedRoute>
                <CongesEvenementsFamiliaux />
              </ProtectedRoute>
            } />
            <Route path="/bourse-mobilite-interne" element={
              <ProtectedRoute>
                <BourseInterneMobilite />
              </ProtectedRoute>
            } />
            <Route path="/matrice-polyvalence-suppleance" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <MatricePolyvalenceSuppleance />
              </ProtectedRoute>
            } />
            <Route path="/evaluation-formations-fdfp" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <EvaluationEfficaciteFdfp />
              </ProtectedRoute>
            } />
            <Route path="/rupture-conventionnelle-amiable" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <RuptureConventionnelleAmiable />
              </ProtectedRoute>
            } />
            <Route path="/simulateur-noria-gvt" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Finance']}>
                <SimulateurNoriaGvt />
              </ProtectedRoute>
            } />
            <Route path="/bilan-social-individuel" element={
              <ProtectedRoute>
                <BilanSocialIndividuelBsi />
              </ProtectedRoute>
            } />
            <Route path="/strategic-workforce-planning" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <StrategicWorkforcePlanning />
              </ProtectedRoute>
            } />
            <Route path="/continuous-feedback-checkins" element={
              <ProtectedRoute>
                <ContinuousFeedbackCheckins />
              </ProtectedRoute>
            } />
            <Route path="/people-analytics-flight-risk" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <PeopleAnalyticsFlightRisk />
              </ProtectedRoute>
            } />
            <Route path="/orchestration-onboarding-offboarding" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <OrchestrationOnboardingOffboarding />
              </ProtectedRoute>
            } />
            <Route path="/espace-dialogue-social-bdese" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <EspaceDialogueSocialBdese />
              </ProtectedRoute>
            } />
            <Route path="/talent-review-9box" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <TalentReview9Box />
              </ProtectedRoute>
            } />
            <Route path="/bouclier-preaudit-cnps" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <BouclierPreAuditCnps />
              </ProtectedRoute>
            } />
            <Route path="/bourse-permutation-agences" element={
              <ProtectedRoute>
                <BoursePermutationAgences />
              </ProtectedRoute>
            } />
            <Route path="/barometre-periode-essai" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <BarometrePeriodeEssai />
              </ProtectedRoute>
            } />
            <Route path="/facteur-bradford-absenteisme" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <FacteurBradfordAbsenteisme />
              </ProtectedRoute>
            } />
            <Route path="/registre-disciplinaire-sanctions" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <RegistreDisciplinaireSanctions />
              </ProtectedRoute>
            } />
            <Route path="/solde-de-tout-compte" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <SoldeDeToutCompte />
              </ProtectedRoute>
            } />
            <Route path="/maternite-allaitement-protection" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <MaterniteAllaitementProtection />
              </ProtectedRoute>
            } />
            <Route path="/saisies-arrets-quotite-cessible" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <SaisiesArretsQuotiteCessible />
              </ProtectedRoute>
            } />
            <Route path="/credit-heures-delegues-proteges" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <CreditHeuresDeleguesProteges />
              </ProtectedRoute>
            } />
            <Route path="/classification-ccni-echelons" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <ClassificationCcniEchelons />
              </ProtectedRoute>
            } />
            <Route path="/rapport-social-inspection-meps" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <RapportSocialInspectionMeps />
              </ProtectedRoute>
            } />
            <Route path="/plan-amelioration-performance-pip" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <PlanAmeliorationPerformancePip />
              </ProtectedRoute>
            } />
            <Route path="/promesses-embauche-offres" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <PromessesEmbaucheOffres />
              </ProtectedRoute>
            } />
            <Route path="/analytique-recrutement-roi" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <AnalytiqueRecrutementRoi />
              </ProtectedRoute>
            } />
            <Route path="/passation-poste-handover" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <PassationPosteKnowledgeHandover />
              </ProtectedRoute>
            } />
            <Route path="/barometre-managerial-upward" element={
              <ProtectedRoute>
                <BarometreManagerialUpwardFeedback />
              </ProtectedRoute>
            } />
            <Route path="/notes-service-accuses-lecture" element={
              <ProtectedRoute>
                <NotesServiceAccusesLecture />
              </ProtectedRoute>
            } />
            <Route path="/mutations-geographiques-province" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <MutationsGeographiquesInstallation />
              </ProtectedRoute>
            } />
            <Route path="/licenciement-economique-ordre" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <LicenciementEconomiqueOrdreLegal />
              </ProtectedRoute>
            } />
            <Route path="/ouverture-poste-headcount" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <OuverturePosteHeadcount />
              </ProtectedRoute>
            } />
            <Route path="/demandes-modification-etat-civil" element={
              <ProtectedRoute>
                <DemandesModificationEtatCivil />
              </ProtectedRoute>
            } />
            <Route path="/calendrier-conflits-conges-agence" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <CalendrierConflitsCongesAgence />
              </ProtectedRoute>
            } />
            <Route path="/audit-anomalies-pre-paie" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <AuditAnomaliesPrePaie />
              </ProtectedRoute>
            } />
            <Route path="/org-simulation" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <OrgSimulation />
              </ProtectedRoute>
            } />
            <Route path="/pay-equity" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <PayEquityScanner />
              </ProtectedRoute>
            } />
            <Route path="/job-studio" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <JobDescriptionStudio />
              </ProtectedRoute>
            } />
            <Route path="/retention-center" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <RetentionCenter />
              </ProtectedRoute>
            } />
            
            {/* Other Restricted Routes */}
            <Route path="/timesheet" element={
              <ProtectedRoute>
                <Timesheet />
              </ProtectedRoute>
            } />
            <Route path="/performance" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Performance />
              </ProtectedRoute>
            } />
            <Route path="/learning" element={
              <ProtectedRoute>
                <Learning />
              </ProtectedRoute>
            } />

            {/* Restricted Routes */}
            <Route path="/engagement" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Engagement />
              </ProtectedRoute>
            } />

            <Route path="/recruitment" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Recruitment />
              </ProtectedRoute>
            } />

            <Route path="/onboarding" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Onboarding />
              </ProtectedRoute>
            } />

            <Route path="/payroll" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <Payroll />
              </ProtectedRoute>
            } />

            <Route path="/documents" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Social Worker']}>
                <Documents />
              </ProtectedRoute>
            } />

            <Route path="/historique" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Historique />
              </ProtectedRoute>
            } />

            <Route path="/requeteur" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Requeteur />
              </ProtectedRoute>
            } />

            <Route path="/releve-heures" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <ReleveHeures />
              </ProtectedRoute>
            } />

            <Route path="/fiches-poste" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <FichesPoste />
              </ProtectedRoute>
            } />

            <Route path="/remunerations" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Remuneration />
              </ProtectedRoute>
            } />

            <Route path="/delegations" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Delegations />
              </ProtectedRoute>
            } />

            <Route path="/signataires" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Signataires />
              </ProtectedRoute>
            } />

            <Route path="/budget" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Budget />
              </ProtectedRoute>
            } />

            <Route path="/procedures" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Procedures />
              </ProtectedRoute>
            } />

            <Route path="/conformite" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Conformite />
              </ProtectedRoute>
            } />

            <Route path="/pieces" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <PiecesEcheances />
              </ProtectedRoute>
            } />

            <Route path="/absenteisme" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <Absenteisme />
              </ProtectedRoute>
            } />

            <Route path="/jours-feries" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <JoursFeries />
              </ProtectedRoute>
            } />

            <Route path="/prets" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Prets />
              </ProtectedRoute>
            } />

            <Route path="/ecrans" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <EcransAgence />
              </ProtectedRoute>
            } />

            <Route path="/badges" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Badges />
              </ProtectedRoute>
            } />

            <Route path="/retrospectives" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Retrospectives />
              </ProtectedRoute>
            } />


            <Route path="/virements" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Virements />
              </ProtectedRoute>
            } />


            <Route path="/stages" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Stages />
              </ProtectedRoute>
            } />

            <Route path="/avantages" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Avantages />
              </ProtectedRoute>
            } />

            <Route path="/rappels" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Rappels />
              </ProtectedRoute>
            } />

            <Route path="/prime-annuelle" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <PrimeAnnuelle />
              </ProtectedRoute>
            } />

            <Route path="/provisions" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <ProvisionConges />
              </ProtectedRoute>
            } />

            {/* Le planning d'astreinte est aussi celui des responsables : ils
                inscrivent leurs équipes, la compensation reste aux RH. */}
            <Route path="/astreintes" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <Astreintes />
              </ProtectedRoute>
            } />

            <Route path="/bilan-social" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <BilanSocial />
              </ProtectedRoute>
            } />

            <Route path="/retraites" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Retraites />
              </ProtectedRoute>
            } />

            {/* Les responsables demandent une mission pour leur équipe ;
                autoriser et solder restent aux RH, côté serveur. */}
            <Route path="/missions" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <Missions />
              </ProtectedRoute>
            } />


            <Route path="/droit-acces" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <DroitAcces />
              </ProtectedRoute>
            } />

            <Route path="/passations" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Passations />
              </ProtectedRoute>
            } />

            <Route path="/emargements" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Emargements />
              </ProtectedRoute>
            } />

            <Route path="/prevision-absences" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <PrevisionAbsences />
              </ProtectedRoute>
            } />

            <Route path="/remplacements" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <Remplacements />
              </ProtectedRoute>
            } />

            <Route path="/pre-accueil" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <PreAccueil />
              </ProtectedRoute>
            } />

            <Route path="/livres-dor" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <LivresDor />
              </ProtectedRoute>
            } />

            <Route path="/carte-agences" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <CarteAgences />
              </ProtectedRoute>
            } />

            <Route path="/cdd" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <SuiviCdd />
              </ProtectedRoute>
            } />

            <Route path="/conseiller-juridique" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <ConseillerJuridique />
              </ProtectedRoute>
            } />

            <Route path="/continuite-agences" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <ContinuiteActivite />
              </ProtectedRoute>
            } />

            <Route path="/retour-serein" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <CovoiturageSecurite />
              </ProtectedRoute>
            } />

            <Route path="/battle-agences" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <AgenceBattle />
              </ProtectedRoute>
            } />

            <Route path="/quiz-vente" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <QuizVenteMatin />
              </ProtectedRoute>
            } />

            <Route path="/ouverture-agence" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <OuvertureAgence />
              </ProtectedRoute>
            } />

            <Route path="/bourse-stock" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <BourseStock />
              </ProtectedRoute>
            } />

            <Route path="/sante-express" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <SanteExpress />
              </ProtectedRoute>
            } />

            <Route path="/titularisation-honneur" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <TitularisationHonneur />
              </ProtectedRoute>
            } />

            <Route path="/caisse-securite" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <CaisseSecurite />
              </ProtectedRoute>
            } />

            <Route path="/tontine-rh" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <TontineRh />
              </ProtectedRoute>
            } />

            <Route path="/assistance-silence" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <AssistanceSilence />
              </ProtectedRoute>
            } />

            <Route path="/berceau-sii" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <BerceauSii />
              </ProtectedRoute>
            } />

            <Route path="/cles-coffres" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <ClesCoffres />
              </ProtectedRoute>
            } />

            <Route path="/smartphone-secours" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <SmartphoneSecours />
              </ProtectedRoute>
            } />

            <Route path="/secourisme-boutique" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <SecourismeBoutique />
              </ProtectedRoute>
            } />

            <Route path="/solidarite-conges" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <SolidariteConges />
              </ProtectedRoute>
            } />

            <Route path="/meteo-confort" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <MeteoConfort />
              </ProtectedRoute>
            } />

            <Route path="/equipements-demo" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <EquipementsDemo />
              </ProtectedRoute>
            } />

            <Route path="/popote-agence" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <PopoteAgence />
              </ProtectedRoute>
            } />

            <Route path="/parrainage-stagiaires" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <ParrainageStagiaires />
              </ProtectedRoute>
            } />

            <Route path="/commissions-live" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <CommissionsLive />
              </ProtectedRoute>
            } />

            <Route path="/etoile-ombre" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <EtoileOmbre />
              </ProtectedRoute>
            } />

            <Route path="/pass-deluge" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <PassDeluge />
              </ProtectedRoute>
            } />

            <Route path="/permutation-quartier" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <PermutationQuartier />
              </ProtectedRoute>
            } />

            <Route path="/constat-moto" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <ConstatMoto />
              </ProtectedRoute>
            } />

            <Route path="/badgeuse-nomade" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <BadgeuseNomade />
              </ProtectedRoute>
            } />

            <Route path="/sim-swap-artci" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <SimSwapArtci />
              </ProtectedRoute>
            } />

            <Route path="/sos-micro-avance" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <SosMicroAvance />
              </ProtectedRoute>
            } />

            <Route path="/rentree-scolaire" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <RentreeScolaire />
              </ProtectedRoute>
            } />

            <Route path="/bons-festifs" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <BonsFestifs />
              </ProtectedRoute>
            } />

            <Route path="/cagnotte-solidarite" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <CagnotteSolidarite />
              </ProtectedRoute>
            } />

            <Route path="/allo-incivilites" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <AlloIncivilites />
              </ProtectedRoute>
            } />

            <Route path="/passeport-hauteur" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <PasseportHauteur />
              </ProtectedRoute>
            } />

            <Route path="/ambassadeur-fibre" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <AmbassadeurFibre />
              </ProtectedRoute>
            } />

            <Route path="/frais-carburant" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <FraisCarburant />
              </ProtectedRoute>
            } />

            <Route path="/top-vendeur-regions" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <TopVendeurRegions />
              </ProtectedRoute>
            } />

            <Route path="/kiosque-uniformes" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <KiosqueUniformes />
              </ProtectedRoute>
            } />

            <Route path="/academie-manager" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <AcademieManager />
              </ProtectedRoute>
            } />

            <Route path="/audit-client-mystere" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <AuditClientMystere />
              </ProtectedRoute>
            } />

            <Route path="/passeport-evenements" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <PasseportEvenements />
              </ProtectedRoute>
            } />

            <Route path="/bilan-sante-boutique" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <BilanSanteBoutique />
              </ProtectedRoute>
            } />

            <Route path="/alumni-elite" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <AlumniElite />
              </ProtectedRoute>
            } />

            <Route path="/gasoil-groupe" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <GasoilGroupe />
              </ProtectedRoute>
            } />

            <Route path="/urgence-province" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <UrgenceProvince />
              </ProtectedRoute>
            } />

            <Route path="/sav-cartes-sim" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <SavCartesSim />
              </ProtectedRoute>
            } />

            <Route path="/objets-trouves" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <ObjetsTrouves />
              </ProtectedRoute>
            } />

            <Route path="/requisitions-artci" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <RequisitionsArtci />
              </ProtectedRoute>
            } />

            <Route path="/vente-privee-staff" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <VentePriveeStaff />
              </ProtectedRoute>
            } />

            <Route path="/maracana-ligue" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <MaracanaLigue />
              </ProtectedRoute>
            } />

            <Route path="/sprint-fin-mois" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <SprintFinMois />
              </ProtectedRoute>
            } />

            <Route path="/fast-cnps" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <FastCnps />
              </ProtectedRoute>
            } />

            <Route path="/leadership-feminin" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <LeadershipFeminin />
              </ProtectedRoute>
            } />

            <Route path="/recyclage-boutique" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <RecyclageBoutique />
              </ProtectedRoute>
            } />

            <Route path="/kit-energie-nomade" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager', 'Employee']}>
                <KitEnergieNomade />
              </ProtectedRoute>
            } />

            <Route path="/policy-rules" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <PolicyRules />
              </ProtectedRoute>
            } />

            <Route path="/workflow-builder" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <WorkflowBuilder />
              </ProtectedRoute>
            } />

            <Route path="/task-board" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <TaskBoard />
              </ProtectedRoute>
            } />

            <Route path="/skills" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <SkillsMatrix />
              </ProtectedRoute>
            } />

            <Route path="/simulateur-embauche" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee']}>
                <SimulateurEmbauche />
              </ProtectedRoute>
            } />

            <Route path="/marketplace-talents" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee']}>
                <TalentMarketplace />
              </ProtectedRoute>
            } />

            <Route path="/mentorship" element={
              <ProtectedRoute>
                <Mentorship />
              </ProtectedRoute>
            } />

            <Route path="/contracts" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <ContractStudio />
              </ProtectedRoute>
            } />

            <Route path="/medical-hub" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Social Worker']}>
                <MedicalVisitsHub />
              </ProtectedRoute>
            } />

            <Route path="/climate-surveys" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <ClimateSurveys />
              </ProtectedRoute>
            } />

            <Route path="/settings" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Settings />
              </ProtectedRoute>
            } />
            <Route path="/audit-logs" element={
              <ProtectedRoute allowedRoles={['Administrator']}>
                <AuditLogs />
              </ProtectedRoute>
            } />

            <Route path="/social-support" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Social Worker']}>
                <Support />
              </ProtectedRoute>
            } />

            <Route path="/social-worker-dashboard" element={
              <ProtectedRoute allowedRoles={['Administrator', 'Social Worker']}>
                <SupportDashboard />
              </ProtectedRoute>
            } />

            <Route path="/hse" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Social Worker']}>
                <HSE />
              </ProtectedRoute>
            } />
            <Route path="/assets" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <Assets />
              </ProtectedRoute>
            } />

            <Route path="/analytics" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Analytics />
              </ProtectedRoute>
            } />



            {/* V4 Modules */}
            <Route path="/announcements" element={<Announcements />} />
            <Route path="/kudos" element={<ProtectedRoute><KudosWall /></ProtectedRoute>} />
            <Route path="/ai-sourcing" element={<ProtectedRoute allowedRoles={['Administrator', 'HR']}><AiSourcing /></ProtectedRoute>} />
            <Route path="/payroll-simulation" element={<ProtectedRoute allowedRoles={['Administrator', 'HR']}><PayrollSimulation /></ProtectedRoute>} />
            <Route path="/team-health" element={<ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}><TeamHealth /></ProtectedRoute>} />
            <Route path="/workflows" element={<ProtectedRoute allowedRoles={['Administrator', 'HR']}><Workflows /></ProtectedRoute>} />
            <Route path="/career-path" element={<ProtectedRoute><CareerPath /></ProtectedRoute>} />
            <Route path="/advances" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <SalaryAdvances />
              </ProtectedRoute>
            } />
            {/* L'ancienne page /medical faisait doublon avec le Hub, en saisissant
                moins de champs (ni statut d'aptitude, ni date de prochain contrôle,
                pourtant nécessaire aux alertes de replanification). */}
            <Route path="/medical" element={<Navigate to="/medical-hub" replace />} />
            <Route path="/rewards" element={<Rewards />} />

            {/* V5 Modules */}
            <Route path="/offboarding" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Offboarding />
              </ProtectedRoute>
            } />
            <Route path="/shifts" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <ShiftScheduler />
              </ProtectedRoute>
            } />
            <Route path="/benefits" element={<Benefits />} />
            <Route path="/subcontractors" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <Subcontractors />
              </ProtectedRoute>
            } />
            <Route path="/dei-dashboard" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <DeiDashboard />
              </ProtectedRoute>
            } />
            <Route path="/referrals" element={
              <ProtectedRoute>
                <Referrals />
              </ProtectedRoute>
            } />

            {/* Nouveaux modules RH & Dialogue Social */}
            <Route path="/doleances-delegues" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <DoleancesDelegues />
              </ProtectedRoute>
            } />
            <Route path="/fdfp-gestion" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR']}>
                <GestionFDFP />
              </ProtectedRoute>
            } />
            <Route path="/feedback-360" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <Feedback360 />
              </ProtectedRoute>
            } />
            <Route path="/parcours-onboarding" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <ParcoursOnboarding />
              </ProtectedRoute>
            } />
            <Route path="/plan-succession" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <PlanSuccession />
              </ProtectedRoute>
            } />
            <Route path="/mutuelle-sante" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <MutuelleSante />
              </ProtectedRoute>
            } />
            <Route path="/barometre-qvt" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <BarometreQVT />
              </ProtectedRoute>
            } />
            <Route path="/kiosque-attestations" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <KiosqueAttestations />
              </ProtectedRoute>
            } />
            <Route path="/periodes-essai" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <PeriodesEssai />
              </ProtectedRoute>
            } />
            <Route path="/studio-okr" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <StudioOKR />
              </ProtectedRoute>
            } />
            <Route path="/observatoire-gpec" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <ObservatoireGPEC />
              </ProtectedRoute>
            } />
            <Route path="/registre-personnel" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <RegistreUniquePersonnel />
              </ProtectedRoute>
            } />
            <Route path="/csst-comite" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <ComiteCSST />
              </ProtectedRoute>
            } />
            <Route path="/flotte-mobile" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <FlotteMobile />
              </ProtectedRoute>
            } />
            <Route path="/registre-visiteurs" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <RegistreVisiteurs />
              </ProtectedRoute>
            } />
            <Route path="/enquetes-accidents" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <EnquetesAccidents />
              </ProtectedRoute>
            } />
            <Route path="/entretiens-depart" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <EntretiensDepart />
              </ProtectedRoute>
            } />
            <Route path="/bilans-carriere" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <BilansCarriere />
              </ProtectedRoute>
            } />
            <Route path="/innovation-participative" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <InnovationParticipative />
              </ProtectedRoute>
            } />
            <Route path="/relations-ecoles-campus" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <RelationsEcolesCampus />
              </ProtectedRoute>
            } />
            <Route path="/sentinelle-burnout" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <SentinelleBurnout />
              </ProtectedRoute>
            } />
            <Route path="/smart-automations" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <SmartAutomations />
              </ProtectedRoute>
            } />
            <Route path="/salaire-a-la-demande" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <SalaireALaDemande />
              </ProtectedRoute>
            } />
            <Route path="/simulateur-carriere-ia" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <SimulateurCarriereIA />
              </ProtectedRoute>
            } />
            <Route path="/green-hr" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <GreenHR />
              </ProtectedRoute>
            } />

            {/* Innovations Opérationnelles & Résilience (Axes 2 à 5) */}
            <Route path="/voice-to-hr" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <VoiceToHr />
              </ProtectedRoute>
            } />
            <Route path="/churn-predictor" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <ChurnPredictor />
              </ProtectedRoute>
            } />
            <Route path="/attestations-securisees" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <AttestationsSecurisees />
              </ProtectedRoute>
            } />
            <Route path="/offline-sync" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <OfflineModeSync />
              </ProtectedRoute>
            } />
            <Route path="/entraide-materiel" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <EntraideMateriel />
              </ProtectedRoute>
            } />
            <Route path="/maintenance-qhse" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <MaintenanceQhse />
              </ProtectedRoute>
            } />
            <Route path="/pass-sante" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <PassSante />
              </ProtectedRoute>
            } />
            <Route path="/retour-village" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <RetourVillage />
              </ProtectedRoute>
            } />
            <Route path="/bourse-scolaire" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <BourseScolaire />
              </ProtectedRoute>
            } />
            <Route path="/biometrie-presence" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <BiometriePresence />
              </ProtectedRoute>
            } />
            <Route path="/audit-caisses-sim" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <AuditCaissesSim />
              </ProtectedRoute>
            } />

            {/* Pack 4 : Sérénité Juridique & Contrôles Officiels */}
            <Route path="/bouclier-meps" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <BouclierMeps />
              </ProtectedRoute>
            } />
            <Route path="/titres-cedeao" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <TitresCedeao />
              </ProtectedRoute>
            } />

            {/* Packs 1, 2, 3 & 5 : Opérations Terrain, Mobilité Abidjan, Compétences & Bien-être */}
            <Route path="/caravane-marketing" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <CaravaneStreetMarketing />
              </ProtectedRoute>
            } />
            <Route path="/job-dating-qr" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <JobDatingQr />
              </ProtectedRoute>
            } />
            <Route path="/eco-score-moto" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <EcoScoreMoto />
              </ProtectedRoute>
            } />
            <Route path="/pass-lagunaire" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <PassLagunaire />
              </ProtectedRoute>
            } />
            <Route path="/podcasts-dialectes" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <PodcastsDialectes />
              </ProtectedRoute>
            } />
            <Route path="/choc-des-guichets" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <ChocDesGuichets />
              </ProtectedRoute>
            } />
            <Route path="/conciergerie-papiers" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <ConciergeriePapiers />
              </ProtectedRoute>
            } />
            <Route path="/ecoute-serenite" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <EcouteSerenite />
              </ProtectedRoute>
            } />

            {/* Modules Enterprise d'Élite (Hay Mercer, Coffre-Fort, SPM Commissions, Heures Sup CI, Sécurité Crise) */}
            <Route path="/pesee-postes-hay" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <PeseePostesHay />
              </ProtectedRoute>
            } />
            <Route path="/coffre-fort-numerique" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <CoffreFortNumerique />
              </ProtectedRoute>
            } />
            <Route path="/moteur-commissions-spm" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <MoteurCommissionsSpm />
              </ProtectedRoute>
            } />
            <Route path="/heures-sup-legales" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <HeuresSupLegales />
              </ProtectedRoute>
            } />
            <Route path="/securite-crise-rh" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <SecuriteCriseRh />
              </ProtectedRoute>
            } />

            {/* Modules Enterprise Stratégiques (Accords NAO, Compliance, SoD Matrix, Capacité Agences, Provisions IDR) */}
            <Route path="/accords-dentreprise-nao" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <AccordsEntrepriseNao />
              </ProtectedRoute>
            } />
            <Route path="/compliance-conflits-interets" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Employee', 'Manager']}>
                <ComplianceConflitsInterets />
              </ProtectedRoute>
            } />
            <Route path="/segregation-des-devoirs-sod" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <SegregationDevoirsSod />
              </ProtectedRoute>
            } />
            <Route path="/capacite-charge-agences" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <CapaciteChargeAgences />
              </ProtectedRoute>
            } />
            <Route path="/indemnites-fin-carriere-idr" element={
              <ProtectedRoute allowedRoles={['Administrator', 'HR', 'Manager']}>
                <IndemnitesFinCarriereIdr />
              </ProtectedRoute>
            } />

            {/* System Routes */}
            <Route path="/portal" element={<PublicPortal />} />
            {/* Alias : d'anciens fallbacks pointent vers /dashboard alors que le tableau de bord est sur / */}
            <Route path="/dashboard" element={<Navigate to="/" replace />} />
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="*" element={
              <div className="flex flex-col items-center justify-center min-h-[60vh] p-6 text-center space-y-3">
                <div className="w-14 h-14 rounded-2xl bg-blue-50 border border-blue-200 flex items-center justify-center text-2xl font-black text-[#002B7F]">404</div>
                <h2 className="text-xl font-black text-slate-900">Page introuvable</h2>
                <p className="text-sm text-slate-500 max-w-md">Cette adresse ne correspond à aucun module actif du SIRH-SII. Utilisez la recherche universelle (⌘K) ou revenez au tableau de bord.</p>
                <Link to="/" className="mt-2 inline-flex items-center px-4 py-2 rounded-lg bg-[#002B7F] text-white text-xs font-bold hover:bg-blue-900 transition-colors">Retour au Tableau de Bord</Link>
              </div>
            } />
          </Routes>
          </Suspense>
          </ErrorBoundary>
          </div>

          {showScrollTop && (
            <button
              type="button"
              onClick={() => mainRef.current?.scrollTo({ top: 0, behavior: 'smooth' })}
              title="Revenir en haut de la page"
              className="fixed bottom-24 md:bottom-6 left-1/2 -translate-x-1/2 z-30 px-3 py-1.5 rounded-full bg-[#002B7F] hover:bg-blue-900 text-white text-xs font-bold shadow-lg flex items-center gap-1.5 transition-all no-print"
            >
              <ArrowUp size={13} />
              <span>Haut de page</span>
            </button>
          )}
        </main>
      </div>
      
      {/* Navigation inférieure : mobile uniquement */}
      <BottomNav onMenuClick={() => setIsMobileMenuOpen(true)} />

      {/* Chatbot Flottant - Accessible depuis toutes les pages */}
      <FloatingChat />
      <FeedbackWidget />
      <CommandCenter />

      {/* Indicateur visuel Raccourci Éclair (G + touche) */}
      {goChordActive && (
        <div className="fixed bottom-20 md:bottom-6 left-4 md:left-6 z-50 bg-[#002B7F] text-white px-4 py-2.5 rounded-xl shadow-2xl border border-white/15 text-xs font-medium flex flex-wrap items-center gap-2 no-print">
          <span className="font-black text-emerald-300 uppercase tracking-wider text-[10px]">Aller à :</span>
          {[
            ['D', 'Accueil'],
            ['E', 'Employés'],
            ['O', 'Organigramme'],
            ['P', 'Paie'],
            ['C', 'Congés'],
            ['R', 'Recrutement']
          ].map(([k, lbl]) => (
            <span key={k} className="inline-flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 rounded bg-white/15 font-mono text-[10px] font-bold">{k}</kbd>
              <span className="text-blue-100">{lbl}</span>
            </span>
          ))}
        </div>
      )}

      {/* Modale Aide Raccourcis Clavier (?) */}
      {showShortcuts && (
        <div
          onClick={() => setShowShortcuts(false)}
          className="fixed inset-0 z-[9999] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 no-print"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden"
          >
            <div className="px-5 py-4 bg-[#002B7F] text-white flex items-center justify-between">
              <h3 className="text-sm font-bold">Raccourcis Clavier · SIRH-SII</h3>
              <button onClick={() => setShowShortcuts(false)} className="text-xs font-bold bg-white/15 px-2 py-0.5 rounded hover:bg-white/25">ESC</button>
            </div>
            <div className="p-5 space-y-2.5 text-xs">
              {[
                { key: '⌘K / Ctrl+K', desc: 'Ouvrir la Recherche Universelle (254 modules, actions & salariés)' },
                { key: '/', desc: 'Placer le curseur dans la barre de recherche de la page' },
                { key: '⌘B / Ctrl+B', desc: 'Masquer / Afficher la barre latérale (mode pleine largeur)' },
                { key: '⌘⇧P / Ctrl+⇧+P', desc: 'Activer / Désactiver le Mode Confidentialité (open-space)' },
                { key: 'G puis D / E / O', desc: 'Aller instantanément à Accueil, Employés ou Organigramme' },
                { key: 'G puis P / C / R', desc: 'Aller instantanément à Paie, Congés ou Recrutement' },
                { key: '?', desc: 'Afficher ou masquer cette aide des raccourcis' },
                { key: '⌘P / Ctrl+P', desc: 'Imprimer le document actif en format A4 propre' },
                { key: 'ESC', desc: 'Fermer la fenêtre ou la palette ouverte' }
              ].map((s) => (
                <div key={s.key} className="flex items-center justify-between gap-3 py-1.5 border-b border-slate-100 last:border-0">
                  <span className="text-slate-700 font-medium">{s.desc}</span>
                  <kbd className="px-2 py-0.5 rounded bg-slate-100 border border-slate-200 font-mono text-[11px] font-bold text-[#002B7F] shrink-0">{s.key}</kbd>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Attente de chargement d'un écran.
 *
 * Les écrans arrivent désormais par fragments : entre le clic et l'affichage,
 * il s'écoule le temps d'une requête. Sans cet écran d'attente, la page
 * resterait blanche — ce qui se lit comme une panne, pas comme un chargement.
 */
function EcranEnChargement() {
  return (
    <div className="flex min-h-[55vh] w-full items-center justify-center">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#002B7F] border-t-[#008000]" />
        <p className="text-xs font-semibold text-slate-500 tracking-wide">Chargement du module…</p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <ToastProvider>
        <ConfirmProvider>
          <BrowserRouter>
            <Suspense fallback={<EcranEnChargement />}>
              <AppContent />
            </Suspense>
          </BrowserRouter>
        </ConfirmProvider>
      </ToastProvider>
    </AuthProvider>
  );
}
