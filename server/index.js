const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const zlib = require('zlib');
const crypto = require('crypto');

const helmet = require('helmet');
const rateLimit = require('express-rate-limit');

// Load environment variables
dotenv.config();

const app = express();

/**
 * L'application tourne derrière le proxy de l'hébergeur.
 *
 * Sans cette ligne, `req.ip` vaut l'adresse du proxy pour tout le monde : le
 * limiteur de débit compte alors tous les visiteurs comme un seul client — il
 * bloque tout le monde à la fois, ou ne protège personne. Les traces d'audit
 * enregistraient de leur côté la même adresse pour chaque salarié.
 *
 * `1` et non `true` : on ne fait confiance qu'au premier relais, celui de
 * l'hébergeur. Faire confiance à toute la chaîne laisserait un client forger
 * son adresse en ajoutant un en-tête.
 */
app.set('trust proxy', 1);
const PORT = process.env.PORT || 3000;

// Security Middleware
app.disable('x-powered-by');
app.use(helmet()); // Protect HTTP headers

// Éviter la mise en cache intermédiaire des données RH/Paie sensibles
// + Correlation ID (X-Request-Id) + Timeout 25s + Compression Brotli / Gzip native (> 1 Ko)
app.use('/api', (req, res, next) => {
    const reqId = req.headers['x-request-id'] || crypto.randomUUID();
    req.requestId = reqId;
    res.setHeader('X-Request-Id', reqId);
    res.setHeader('Cache-Control', 'no-store');
    req.setTimeout(25000);

    const acceptEncoding = req.headers['accept-encoding'] || '';
    const useBrotli = acceptEncoding.includes('br') && typeof zlib.brotliCompress === 'function';
    const useGzip = !useBrotli && acceptEncoding.includes('gzip');

    if (useBrotli || useGzip) {
        const origJson = res.json.bind(res);
        res.json = (body) => {
            // SEC-11 : En production, ne jamais exposer de messages Prisma/SQL bruts sur HTTP 500
            const safeBody =
                process.env.NODE_ENV === 'production' && res.statusCode >= 500 && body && typeof body === 'object'
                    ? { error: 'Erreur interne du serveur.', requestId: reqId }
                    : body;
            const payload = Buffer.from(JSON.stringify(safeBody), 'utf8');
            if (payload.length < 1024) return origJson(safeBody);
            const compress = useBrotli
                ? (buf, cb) => zlib.brotliCompress(buf, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 } }, cb)
                : zlib.gzip;
            compress(payload, (err, compressed) => {
                if (err) return origJson(safeBody);
                res.setHeader('Content-Type', 'application/json; charset=utf-8');
                res.setHeader('Content-Encoding', useBrotli ? 'br' : 'gzip');
                res.setHeader('Vary', 'Accept-Encoding');
                res.send(compressed);
            });
            return res;
        };
    }
    next();
});

// Global Rate Limiting
const limiter = rateLimit({
    windowMs: 15 * 60 * 1000, // 15 minutes
    max: 1000, // Limit each IP to 1000 requests per `window`
    standardHeaders: true,
    legacyHeaders: false,
    message: 'Too many requests from this IP, please try again after 15 minutes'
});
app.use(limiter);

app.use((req, res, next) => {
    // Journalise uniquement req.path (sans query string) afin de ne jamais exposer ?token=... dans les logs
    console.log(`[REQUEST] ${req.method} ${req.path}`);
    next();
});

// Middleware CORS (supporte une liste d'origines séparées par virgules dans FRONTEND_URL)
const allowedOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

const corsOptions = {
    origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
    optionsSuccessStatus: 200
};
app.use(cors(corsOptions)); // Allow cross-origin requests from the React frontend
app.use(express.json({
    limit: '10mb', // plafonné à 10 Mo pour prévenir les saturations mémoire (DoS) sur Render
    // Le corps brut est conservé pour les appels dont l'authenticité se vérifie
    // par signature (webhook WhatsApp) : la signature porte sur les octets
    // reçus, qu'une réécriture en JSON ne reproduirait pas à l'identique.
    verify: (req, res, buf) => { req.rawBody = buf; }
}));
app.use(express.urlencoded({ limit: '10mb', extended: true }));

// Express 5 laisse req.body à undefined lorsqu'aucun corps n'a été transmis ou
// que le type de contenu ne correspond à aucun analyseur. Les contrôleurs
// déstructurent tous req.body : une requête malformée provoquait alors une
// erreur serveur là où un 400 était attendu — y compris sur les routes
// publiques, exposées à n'importe quel appel.
app.use((req, res, next) => {
    if (req.body === undefined) req.body = {};
    next();
});

// Health Check Route
app.get('/api/health', async (req, res) => {
    // Indicateur d'exploitation : savoir si des comptes ont été provisionnés
    // permet de distinguer « mot de passe erroné » de « base sans compte »,
    // les deux se traduisant sinon par le même 401 côté connexion.
    // Volontairement booléen : aucun décompte ni aucune adresse n'est exposé.
    let comptesProvisionnes = null;
    try {
        const prisma = require('./prismaClient');
        comptesProvisionnes = (await prisma.user.count()) > 0;
    } catch {
        comptesProvisionnes = null; // base injoignable
    }

    res.status(200).json({
        status: 'success',
        message: 'SIRH API is running and healthy!',
        comptesProvisionnes,
        timestamp: new Date().toISOString()
    });
});

// API Routes
const authRoutes = require('./routes/authRoutes');
const employeeRoutes = require('./routes/employeeRoutes');
const leaveRoutes = require('./routes/leaveRoutes');
const recruitmentRoutes = require('./routes/recruitmentRoutes');
const trainingRoutes = require('./routes/trainingRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const payrollRoutes = require('./routes/payrollRoutes');
const performanceRoutes = require('./routes/performanceRoutes');
const documentRoutes = require('./routes/documentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const assetRoutes = require('./routes/assetRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const digestRoutes = require('./routes/digestRoutes');
const supportRoutes = require('./routes/supportRoutes');
const timeLogRoutes = require('./routes/timeLogRoutes');
const careerRoutes = require('./routes/careerRoutes');
const webhookRoutes = require('./routes/webhookRoutes');
const complianceRoutes = require('./routes/complianceRoutes');
const publicRoutes = require('./routes/publicRoutes');

const verifyToken = require('./middleware/authMiddleware');

// Serve static files for uploads (like generated payslip PDFs)
const path = require('path');
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Middleware d'Audit Trail
const auditLog = require('./middleware/auditMiddleware');
app.use('/api', auditLog);

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/employees', verifyToken, employeeRoutes);
app.use('/api/time-logs', verifyToken, timeLogRoutes);
app.use('/api/leaves', leaveRoutes);
app.use('/api/recruitment', verifyToken, recruitmentRoutes);
app.use('/api/trainings', verifyToken, trainingRoutes);
app.use('/api/analytics', verifyToken, analyticsRoutes);
app.use('/api/expenses', verifyToken, expenseRoutes);
app.use('/api/payrolls', verifyToken, payrollRoutes);
app.use('/api/performance', verifyToken, performanceRoutes);
app.use('/api/documents', verifyToken, documentRoutes);
app.use('/api/notifications', verifyToken, notificationRoutes);
app.use('/api/assets', verifyToken, assetRoutes);
app.use('/api/dashboard', verifyToken, dashboardRoutes);
app.use('/api/digest', verifyToken, digestRoutes);
app.use('/api/support/tickets', verifyToken, supportRoutes);
app.use('/api/career', careerRoutes); // verifyToken appliqué route par route (/catalog est public)
app.use('/api/webhooks', webhookRoutes);
app.use('/api/compliance', complianceRoutes);
// SEC-12 : Limiteur dédié anti-énumération / anti-spam sur les routes publiques
const publicLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 60,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Trop de requêtes sur le portail public. Réessayez dans quelques minutes.' }
});
app.use('/api/public', publicLimiter, publicRoutes);

// V4 New Modules
const announcementRoutes = require('./routes/announcementRoutes');
const advanceRoutes = require('./routes/advanceRoutes');
const medicalRoutes = require('./routes/medicalRoutes');
const rewardsRoutes = require('./routes/rewardsRoutes');
const gpecRoutes = require('./routes/gpecRoutes');
const talentRoutes = require('./routes/talentRoutes');

// V5 New Modules
const offboardingRoutes = require('./routes/offboardingRoutes');
const shiftRoutes = require('./routes/shiftRoutes');
const benefitsRoutes = require('./routes/benefitsRoutes');
const ethicsRoutes = require('./routes/ethicsRoutes');
const subcontractorRoutes = require('./routes/subcontractorRoutes');
const pieceRoutes = require('./routes/pieceRoutes');
const jourFerieRoutes = require('./routes/jourFerieRoutes');
const pretRoutes = require('./routes/pretRoutes');
const remiseRoutes = require('./routes/remiseRoutes');
const simulationRoutes = require('./routes/simulationRoutes');

app.use('/api/announcements', announcementRoutes);
app.use('/api/advances', advanceRoutes);
app.use('/api/medical', medicalRoutes);
app.use('/api/rewards', rewardsRoutes);
app.use('/api/gpec', gpecRoutes);
app.use('/api/talents', verifyToken, talentRoutes);

app.use('/api/offboarding', verifyToken, offboardingRoutes); // offboardingRoutes internal verifyToken usage handles admin checks
app.use('/api/shifts', verifyToken, shiftRoutes);
app.use('/api/benefits', verifyToken, benefitsRoutes);
app.use('/api/ethics', ethicsRoutes); // Public & Admin inside
app.use('/api/subcontractors', verifyToken, subcontractorRoutes);
// Titres et habilitations à échéance des salariés : le pendant, côté
// personnel, du dossier de conformité des prestataires.
app.use('/api/pieces', verifyToken, pieceRoutes);
// Calendrier des jours fériés : il conditionne le décompte des congés.
app.use('/api/jours-feries', verifyToken, jourFerieRoutes);
// Prêts au personnel : les avances ne se remboursaient qu'en une fois.
app.use('/api/prets', verifyToken, pretRoutes);
// Suivi des CDD : durée cumulée, renouvellements, plafond.
app.use('/api/cdd', verifyToken, require('./routes/cddRoutes'));
// Remise de documents aux salariés : la partie publique vit dans publicRoutes.
app.use('/api/remises', verifyToken, remiseRoutes);
app.use('/api/ecrans', verifyToken, require('./routes/ecranRoutes'));
app.use('/api/badges', verifyToken, require('./routes/badgeRoutes'));
app.use('/api/retrospectives', verifyToken, require('./routes/retrospectiveRoutes'));
app.use('/api/remplacements', verifyToken, require('./routes/remplacementRoutes'));
app.use('/api/preaccueil', verifyToken, require('./routes/preAccueilRoutes'));
app.use('/api/livres-dor', verifyToken, require('./routes/livreDorRoutes'));
app.use('/api/passations', verifyToken, require('./routes/passationRoutes'));
app.use('/api/emargements', verifyToken, require('./routes/emargementRoutes'));
app.use('/api/identite', verifyToken, require('./routes/identiteRoutes'));
app.use('/api/previsions', verifyToken, require('./routes/previsionRoutes'));
app.use('/api/sonde', verifyToken, require('./routes/sondeRoutes'));
app.use('/api/virements', verifyToken, require('./routes/virementRoutes'));
app.use('/api/stages', verifyToken, require('./routes/stageRoutes'));
app.use('/api/avantages', verifyToken, require('./routes/avantageRoutes'));
app.use('/api/rappels', verifyToken, require('./routes/rappelRoutes'));
app.use('/api/prime-annuelle', verifyToken, require('./routes/primeAnnuelleRoutes'));
app.use('/api/provisions', verifyToken, require('./routes/provisionRoutes'));
app.use('/api/astreintes', verifyToken, require('./routes/astreinteRoutes'));
app.use('/api/bilan-social', verifyToken, require('./routes/bilanSocialRoutes'));
app.use('/api/retraites', verifyToken, require('./routes/retraiteRoutes'));
app.use('/api/missions', verifyToken, require('./routes/missionRoutes'));

// L'identité de l'entreprise est lue partout de façon synchrone : on la charge dès le démarrage.
require('./lib/identite').rafraichir();
app.use('/api/simulations', verifyToken, simulationRoutes);
app.use('/api/equity', verifyToken, require('./routes/equityRoutes'));
app.use('/api/succession', verifyToken, require('./routes/successionRoutes'));
app.use('/api/job-descriptions', verifyToken, require('./routes/jobDescriptionRoutes'));
app.use('/api/retention', verifyToken, require('./routes/retentionRoutes'));
app.use('/api/audit', verifyToken, require('./routes/auditRoutes'));
app.use('/api/juridique', verifyToken, require('./routes/juridiqueRoutes'));

// V6 Enterprise Upgrade - Chatbot IA
const chatRoutes = require('./routes/chatRoutes');
app.use('/api/chat', verifyToken, chatRoutes);

const absenceRoutes = require('./routes/absenceRoutes');
app.use('/api/absences', absenceRoutes);

const qrRoutes = require('./routes/qrRoutes');
app.use('/api/qr', qrRoutes); // No verifyToken because /scan is public, and /generate requires it in the route definition


// V8 Gamification & Kudos & Referrals
const kudoRoutes = require('./routes/kudoRoutes');
app.use('/api/kudos', kudoRoutes);

const referralRoutes = require('./routes/referralRoutes');
app.use('/api/referrals', referralRoutes);

const mentorshipRoutes = require('./routes/mentorshipRoutes');
app.use('/api/mentorship', mentorshipRoutes);

const contractRoutes = require('./routes/contractRoutes');
app.use('/api/contracts', contractRoutes);

const whatsappRoutes = require('./routes/whatsappRoutes');
app.use('/api/whatsapp', whatsappRoutes);

const surveyRoutes = require('./routes/surveyRoutes');
app.use('/api/surveys', surveyRoutes);

// Innovations RH - Continuité, Covoiturage, Battle Inter-Boutiques & Pulsation Émotionnelle
app.use('/api/continuite', verifyToken, require('./routes/continuiteRoutes'));
app.use('/api/covoiturage', verifyToken, require('./routes/covoiturageRoutes'));
app.use('/api/battle', verifyToken, require('./routes/battleRoutes'));
app.use('/api/pulsations', require('./routes/pulsationRoutes'));

// Nouvelles Innovations Opérationnelles Agences Orange CI
app.use('/api/quiz-vente', verifyToken, require('./routes/quizVenteRoutes'));
app.use('/api/ouverture-agence', verifyToken, require('./routes/ouvertureAgenceRoutes'));
app.use('/api/bourse-stock', verifyToken, require('./routes/bourseStockRoutes'));
app.use('/api/sante-express', verifyToken, require('./routes/santeExpressRoutes'));
app.use('/api/titularisation', verifyToken, require('./routes/titularisationRoutes'));
app.use('/api/caisse-securite', verifyToken, require('./routes/caisseSecuriteRoutes'));
app.use('/api/tontine-rh', verifyToken, require('./routes/tontineRhRoutes'));
app.use('/api/assistance-silence', verifyToken, require('./routes/assistanceSilenceRoutes'));
app.use('/api/berceau-sii', verifyToken, require('./routes/berceauSiiRoutes'));
app.use('/api/cles-coffres', verifyToken, require('./routes/clesCoffresRoutes'));
app.use('/api/smartphone-secours', verifyToken, require('./routes/smartphoneSecoursRoutes'));
app.use('/api/secourisme-boutique', verifyToken, require('./routes/secourismeBoutiqueRoutes'));
app.use('/api/solidarite-conges', verifyToken, require('./routes/solidariteCongesRoutes'));
app.use('/api/meteo-confort', verifyToken, require('./routes/meteoConfortRoutes'));
app.use('/api/equipements-demo', verifyToken, require('./routes/equipementsDemoRoutes'));
app.use('/api/popote-agence', verifyToken, require('./routes/popoteAgenceRoutes'));
app.use('/api/parrainage-stagiaires', verifyToken, require('./routes/parrainageStagiairesRoutes'));
app.use('/api/commissions-live', verifyToken, require('./routes/commissionsLiveRoutes'));
app.use('/api/etoile-ombre', verifyToken, require('./routes/etoileOmbreRoutes'));

// Mega-Pack 20 Innovations Opérationnelles SII CI
app.use('/api/pass-deluge', verifyToken, require('./routes/passDelugeRoutes'));
app.use('/api/permutation-quartier', verifyToken, require('./routes/permutationQuartierRoutes'));
app.use('/api/constat-moto', verifyToken, require('./routes/constatMotoRoutes'));
app.use('/api/badgeuse-nomade', verifyToken, require('./routes/badgeuseNomadeRoutes'));
app.use('/api/sim-swap-artci', verifyToken, require('./routes/simSwapArtciRoutes'));
app.use('/api/sos-micro-avance', verifyToken, require('./routes/sosMicroAvanceRoutes'));
app.use('/api/rentree-scolaire', verifyToken, require('./routes/rentreeScolaireRoutes'));
app.use('/api/bons-festifs', verifyToken, require('./routes/bonsFestifsRoutes'));
app.use('/api/cagnotte-solidarite', verifyToken, require('./routes/cagnotteSolidariteRoutes'));
app.use('/api/allo-incivilites', verifyToken, require('./routes/alloIncivilitesRoutes'));
app.use('/api/passeport-hauteur', verifyToken, require('./routes/passeportHauteurRoutes'));
app.use('/api/ambassadeur-fibre', verifyToken, require('./routes/ambassadeurFibreRoutes'));
app.use('/api/frais-carburant', verifyToken, require('./routes/fraisCarburantRoutes'));
app.use('/api/top-vendeur-regions', verifyToken, require('./routes/topVendeurRegionsRoutes'));
app.use('/api/kiosque-uniformes', verifyToken, require('./routes/kiosqueUniformesRoutes'));
app.use('/api/academie-manager', verifyToken, require('./routes/academieManagerRoutes'));
app.use('/api/audit-client-mystere', verifyToken, require('./routes/auditClientMystereRoutes'));
app.use('/api/passeport-evenements', verifyToken, require('./routes/passeportEvenementsRoutes'));
app.use('/api/bilan-sante-boutique', verifyToken, require('./routes/bilanSanteBoutiqueRoutes'));
app.use('/api/alumni-elite', verifyToken, require('./routes/alumniEliteRoutes'));

// Méga-Pack Final SII CI (12 Modules d'Excellence Opérationnelle)
app.use('/api/gasoil-groupe', verifyToken, require('./routes/gasoilGroupeRoutes'));
app.use('/api/urgence-province', verifyToken, require('./routes/urgenceProvinceRoutes'));
app.use('/api/sav-cartes-sim', verifyToken, require('./routes/savCartesSimRoutes'));
app.use('/api/objets-trouves', verifyToken, require('./routes/objetsTrouvesRoutes'));
app.use('/api/requisitions-artci', verifyToken, require('./routes/requisitionsArtciRoutes'));
app.use('/api/vente-privee-staff', verifyToken, require('./routes/ventePriveeStaffRoutes'));
app.use('/api/maracana-ligue', verifyToken, require('./routes/maracanaLigueRoutes'));
app.use('/api/sprint-fin-mois', verifyToken, require('./routes/sprintFinMoisRoutes'));
app.use('/api/fast-cnps', verifyToken, require('./routes/fastCnpsRoutes'));
app.use('/api/leadership-feminin', verifyToken, require('./routes/leadershipFemininRoutes'));
app.use('/api/recyclage-boutique', verifyToken, require('./routes/recyclageBoutiqueRoutes'));
app.use('/api/kit-energie-nomade', verifyToken, require('./routes/kitEnergieNomadeRoutes'));

// Packs Axes 2 à 5 (Opérations d'Élite, Résilience & Sécurité SII CI)
app.use('/api/voice-to-hr', verifyToken, require('./routes/voiceToHrRoutes'));
app.use('/api/churn-predictor', verifyToken, require('./routes/churnPredictorRoutes'));
app.use('/api/attestations-securisees', verifyToken, require('./routes/attestationsSecuriseesRoutes'));
app.use('/api/offline-sync', verifyToken, require('./routes/offlineSyncRoutes'));
app.use('/api/entraide-materiel', verifyToken, require('./routes/entraideMaterielRoutes'));
app.use('/api/maintenance-qhse', verifyToken, require('./routes/maintenanceQhseRoutes'));
app.use('/api/pass-sante', verifyToken, require('./routes/passSanteRoutes'));
app.use('/api/retour-village', verifyToken, require('./routes/retourVillageRoutes'));
app.use('/api/bourse-scolaire', verifyToken, require('./routes/bourseScolaireRoutes'));
app.use('/api/biometrie-presence', verifyToken, require('./routes/biometriePresenceRoutes'));
app.use('/api/audit-caisses-sim', verifyToken, require('./routes/auditCaissesSimRoutes'));

// Pack 4 : Sérénité Juridique & Contrôles Officiels
app.use('/api/bouclier-meps', verifyToken, require('./routes/bouclierMepsRoutes'));
app.use('/api/titres-cedeao', verifyToken, require('./routes/titresCedeaoRoutes'));

// Packs 1, 2, 3 & 5 : Opérations Terrain, Mobilité Abidjan, Compétences & Bien-être
app.use('/api/caravane-marketing', verifyToken, require('./routes/caravaneMarketingRoutes'));
app.use('/api/job-dating-qr', verifyToken, require('./routes/jobDatingQrRoutes'));
app.use('/api/eco-score-moto', verifyToken, require('./routes/ecoScoreMotoRoutes'));
app.use('/api/pass-lagunaire', verifyToken, require('./routes/passLagunaireRoutes'));
app.use('/api/podcasts-dialectes', verifyToken, require('./routes/podcastsDialectesRoutes'));
app.use('/api/choc-des-guichets', verifyToken, require('./routes/chocDesGuichetsRoutes'));
app.use('/api/conciergerie-papiers', verifyToken, require('./routes/conciergeriePapiersRoutes'));
app.use('/api/ecoute-serenite', verifyToken, require('./routes/ecouteSereniteRoutes'));

// Modules Enterprise d'Élite : Hay Mercer, Coffre-Fort, SPM, Heures Sup CI, Sécurité Crise
app.use('/api/pesee-hay', verifyToken, require('./routes/peseeHayRoutes'));
app.use('/api/coffre-fort-numerique', verifyToken, require('./routes/coffreFortNumeriqueRoutes'));
app.use('/api/moteur-commissions-spm', verifyToken, require('./routes/moteurCommissionsSpmRoutes'));
app.use('/api/heures-sup-legales', verifyToken, require('./routes/heuresSupLegalesRoutes'));
app.use('/api/securite-crise-rh', verifyToken, require('./routes/securiteCriseRhRoutes'));

// Pack Gouvernance, Éthique, Dialogue Social & Finance (NAO, Conflits, SoD, Capacité, IDR)
app.use('/api/accords-nao', verifyToken, require('./routes/accordsNaoRoutes'));
app.use('/api/compliance-conflits', verifyToken, require('./routes/complianceConflitsRoutes'));
app.use('/api/segregation-sod', verifyToken, require('./routes/segregationDevoirsSodRoutes'));
app.use('/api/capacite-charge', verifyToken, require('./routes/capaciteChargeRoutes'));
app.use('/api/indemnites-idr', verifyToken, require('./routes/indemnitesIdrRoutes'));

// V9 Pointage géolocalisé
const workSiteRoutes = require('./routes/workSiteRoutes');
app.use('/api/worksites', verifyToken, workSiteRoutes);

// Suivi des traitements RH planifiés (contrôles de rôle dans les routes)
const jobRoutes = require('./routes/jobRoutes');
app.use('/api/jobs', jobRoutes);

// Dossiers disciplinaires — le fichier de routes existait mais n'était monté
// nulle part : la fiche employé appelait une API absente.
const disciplinaryRoutes = require('./routes/disciplinaryRoutes');
app.use('/api/disciplinary', disciplinaryRoutes);

// Tableau des tâches : réunit intégrations et départs, jusqu'ici consultables
// une fiche employé à la fois pendant que le tableau affichait des cartes
// écrites en dur dans la page.
const taskBoardRoutes = require('./routes/taskBoardRoutes');
app.use('/api/tasks', taskBoardRoutes);

// Santé et sécurité : registre des accidents du travail et conformité des
// visites médicales. La page tenait les deux dans des tableaux en dur.
const hseRoutes = require('./routes/hseRoutes');
app.use('/api/hse', hseRoutes);

// Modèles de parcours d'intégration et de départ. Ils pilotent les tâches
// créées à l'embauche, jusqu'ici figées dans un fichier de code.
const taskTemplateRoutes = require('./routes/taskTemplateRoutes');
app.use('/api/task-templates', taskTemplateRoutes);

// Règles internes de l'entreprise : elles fondent les réponses de l'assistant
// RH, dont le contexte était jusqu'ici écrit en dur dans son prompt.
const policyRoutes = require('./routes/policyRoutes');
app.use('/api/policies', policyRoutes);

const procedureRoutes = require('./routes/procedureRoutes');
app.use('/api/procedures', procedureRoutes);

const budgetRoutes = require('./routes/budgetRoutes');
app.use('/api/budget', budgetRoutes);

const signataireRoutes = require('./routes/signataireRoutes');
app.use('/api/signataires', signataireRoutes);

const delegationRoutes = require('./routes/delegationRoutes');
app.use('/api/delegations', delegationRoutes);

const requeteurRoutes = require('./routes/requeteurRoutes');
app.use('/api/requeteur', requeteurRoutes);

// Global Error Logger for Express internals
app.use((err, req, res, next) => {
    console.error("[GLOBAL EXPRESS ERROR]", err);
    res.status(err.status || 500).json({ error: err.message });
});

const http = require('http');
/**
 * Service du frontend par l'application elle-même.
 *
 * Sur un hébergement en nuage, le frontend vit ailleurs — Vercel — et l'API ne
 * sert que du JSON. Sur un serveur installé dans l'entreprise, faire cohabiter
 * deux serveurs pour une seule application complique l'installation sans rien
 * apporter : un seul processus, un seul port, et plus aucune question
 * d'origines croisées.
 *
 * Désactivé par défaut. Poser SERVE_FRONTEND=true après avoir construit le
 * frontend (npm run build à la racine du dépôt).
 *
 * Placé après toutes les routes de l'API : le repli ci-dessous répond à tout ce
 * qui n'a pas été servi, et intercepterait sinon les appels applicatifs.
 */
if (process.env.SERVE_FRONTEND === 'true') {
    const cheminFront = require('path');
    const fsFront = require('fs');
    const dossierFront = process.env.FRONTEND_DIST_DIR
        ? cheminFront.resolve(process.env.FRONTEND_DIST_DIR)
        : cheminFront.join(__dirname, '..', 'dist');

    if (!fsFront.existsSync(dossierFront)) {
        // Un frontend annoncé mais absent produirait des pages blanches sans
        // que rien n'en dise la cause.
        console.error(
            `[FRONT] SERVE_FRONTEND=true mais ${dossierFront} est introuvable. ` +
            'Construire le frontend (npm run build) ou corriger FRONTEND_DIST_DIR.'
        );
    } else {
        app.use(express.static(dossierFront));

        // Toute adresse hors /api rend l'application : les routes du navigateur
        // (/employees, /verify/xxx) n'existent pas côté serveur, et un
        // rechargement de page tomberait autrement sur une erreur 404.
        app.get(/^(?!\/api\/).*/, (req, res) => {
            res.sendFile(cheminFront.join(dossierFront, 'index.html'));
        });
        console.log(`[FRONT] Interface servie depuis ${dossierFront}.`);
    }
}

const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const { JWT_SECRET } = require('./config/jwt');

const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: allowedOrigins.length > 0 ? allowedOrigins : '*',
        methods: ["GET", "POST", "PUT", "DELETE"]
    }
});

// Expose io to the global object or requests if needed
app.set('io', io);

// SEC-01 : Authentification JWT obligatoire sur le handshake WebSocket Socket.IO
io.use((socket, next) => {
    const token =
        socket.handshake.auth?.token ||
        (socket.handshake.headers?.authorization || '').replace(/^Bearer\s+/i, '');
    if (!token) {
        return next(new Error('Authentification WebSocket requise'));
    }
    try {
        socket.user = jwt.verify(token, JWT_SECRET);
        return next();
    } catch {
        return next(new Error('Jeton WebSocket invalide ou expiré'));
    }
});

io.on('connection', (socket) => {
    const authUserId = String(socket.user.id);
    socket.join(`user_${authUserId}`);
    console.log(`[Socket] Client authentifié connecté: ${socket.id} (user_${authUserId})`);

    // Empêche tout abonnement à la room d'un autre utilisateur
    socket.on('join_room', (requestedUserId) => {
        if (String(requestedUserId) === authUserId) {
            socket.join(`user_${authUserId}`);
        }
    });

    socket.on('disconnect', () => {
        console.log(`[Socket] Déconnexion: ${socket.id}`);
    });
});

// Tuning Keep-Alive pour Render.com (évite les 502 Bad Gateway derrière le proxy 60s)
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

// Arrêt propre lors des redéploiements zero-downtime (Render / Docker)
const gracefulShutdown = (signal) => {
    console.log(`[SERVER] Signal ${signal} reçu, arrêt gracieux en cours...`);
    server.close(async () => {
        try {
            const prisma = require('./prismaClient');
            await prisma.$disconnect();
        } catch {}
        process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
};
process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
process.on('SIGINT', () => gracefulShutdown('SIGINT'));

// Start the server
server.listen(PORT, '0.0.0.0', async () => {
    console.log(`🚀 SIRH Backend Server running on port ${PORT}`);
    try {
        const prisma = require('./prismaClient');
        await prisma.$connect();
        console.log("✅ Connexion à la base de données PostgreSQL établie avec succès.");

        // Comptes de démonstration annoncés sur l'écran de connexion.
        // N'écrase jamais un compte existant ; désactivable avec
        // DISABLE_TEST_ACCOUNTS=true avant une ouverture à de vrais salariés.
        const { bootstrapTestAccounts } = require('./lib/bootstrapTestAccounts');
        await bootstrapTestAccounts();

        // Création éventuelle d'un administrateur nominatif depuis les
        // variables d'environnement (sans effet si le compte existe déjà).
        const { bootstrapAdminFromEnv } = require('./lib/bootstrapAdmin');
        await bootstrapAdminFromEnv();

        // Traitements RH récurrents (acquisition des congés, alertes d'échéances).
        // Démarrés après la connexion : ils rattrapent les périodes manquées
        // pendant la mise en veille du service.
        const { startScheduledJobs } = require('./jobs');
        startScheduledJobs();
    } catch (dbErr) {
        console.warn("⚠️ Avertissement Connexion Base de Données : La base distante est en veille ou en cours de connexion.", dbErr.message);
    }
});
