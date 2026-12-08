const prisma = require('../prismaClient');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const { JWT_SECRET } = require('../config/jwt');
const crypto = require('crypto');
const googleSso = require('../lib/googleSso');
const acces = require('../lib/acces');

exports.login = async (req, res) => {
    try {
        const { email, password } = req.body;

        if (typeof email !== 'string' || typeof password !== 'string' || !email.trim() || !password) {
            return res.status(400).json({ error: 'Adresse email et mot de passe requis.' });
        }

        // 1. Chercher l'utilisateur
        const user = await prisma.user.findUnique({
            where: { email: email.trim() }
        });

        if (!user) {
            return res.status(401).json({ error: 'Identifiants incorrects' });
        }

        // 2. Vérifier le mot de passe hashé
        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Identifiants incorrects' });
        }

        /**
         * 3. Le rôle donne-t-il accès à l'application ?
         *
         * Elle est réservée aux ressources humaines. Un salarié dispose du
         * portail public, qui n'affiche aucune donnée personnelle et se
         * contente de recevoir ses demandes.
         *
         * Le refus intervient après la vérification du mot de passe et ne se
         * confond pas avec elle : le compte existe, le mot de passe était bon,
         * et dire « identifiants incorrects » ferait recommencer l'intéressé
         * indéfiniment.
         */
        if (!acces.peutSeConnecter(user)) {
            return res.status(403).json({ error: acces.MESSAGE_REFUS, portail: '/portal' });
        }

        // 4. Créer le jeton (Token) JWT
        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role, name: user.name },
            JWT_SECRET,
            { expiresIn: '8h' } // Expire après 8 heures (1 journée de travail)
        );

        // On ne renvoie pas le mot de passe dans la réponse
        const { password: _, ...userWithoutPassword } = user;

        res.status(200).json({
            message: 'Connexion réussie',
            token,
            user: userWithoutPassword
        });

    } catch (error) {
        console.error('Login error:', error);
        res.status(500).json({ error: 'Erreur Serveur lors de la connexion' });
    }
};

exports.getProfile = async (req, res) => {
    // Cette route sera protégée par le middleware, donc req.user existera
    try {
        const user = await prisma.user.findUnique({
            where: { id: req.user.id }
        });

        if (!user) return res.status(404).json({ error: 'Utilisateur non trouvé' });

        const { password: _, ...userWithoutPassword } = user;
        res.status(200).json(userWithoutPassword);

    } catch (error) {
        res.status(500).json({ error: 'Erreur de récupération de profil' });
    }
};

exports.updateCredentials = async (req, res) => {
    try {
        const { email, currentPassword, newPassword } = req.body;
        const userId = req.user.id;

        // 1. Chercher l'utilisateur
        const user = await prisma.user.findUnique({
            where: { id: userId }
        });

        if (!user) {
            return res.status(404).json({ error: 'Utilisateur non trouvé' });
        }

        // 2. Vérifier le mot de passe actuel
        if (!currentPassword) {
            return res.status(400).json({ error: 'Mot de passe actuel requis' });
        }

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            return res.status(401).json({ error: 'Le mot de passe actuel est incorrect' });
        }

        // 3. Préparer les données de mise à jour
        const updateData = {};
        if (email && email.trim() !== '') {
            updateData.email = email.trim();
        }
        if (newPassword && newPassword.trim() !== '') {
            if (typeof newPassword !== 'string' || newPassword.trim().length < 8) {
                return res.status(400).json({ error: 'Le nouveau mot de passe doit contenir au moins 8 caractères.' });
            }
            updateData.password = await bcrypt.hash(newPassword, 10);
        }

        // 4. Mettre à jour en base de données
        if (Object.keys(updateData).length > 0) {
            await prisma.user.update({
                where: { id: userId },
                data: updateData
            });
        }

        res.status(200).json({ message: 'Identifiants mis à jour avec succès' });
    } catch (error) {
        console.error('Update credentials error:', error);
        res.status(500).json({ error: 'Erreur Serveur lors de la mise à jour' });
    }
};

// --- Gestion des utilisateurs par l'Admin ---

exports.getAllUsers = async (req, res) => {
    try {
        const users = await prisma.user.findMany({
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true,
                updatedAt: true
            },
            orderBy: { createdAt: 'desc' }
        });
        res.status(200).json(users);
    } catch (error) {
        console.error('Error fetching users:', error);
        res.status(500).json({ error: 'Erreur lors de la récupération des utilisateurs' });
    }
};

exports.createUser = async (req, res) => {
    try {
        const { name, email, password, role } = req.body;

        if (!name || !email || !password || !role) {
            return res.status(400).json({ error: 'Tous les champs sont requis' });
        }

        // Vérifier si l'utilisateur existe déjà
        const existingUser = await prisma.user.findUnique({
            where: { email }
        });

        if (existingUser) {
            return res.status(400).json({ error: 'Un utilisateur avec cet email existe déjà' });
        }

        // Hacher le mot de passe
        const hashedPassword = await bcrypt.hash(password, 10);

        // Créer l'utilisateur
        const newUser = await prisma.user.create({
            data: {
                name,
                email,
                password: hashedPassword,
                role
            },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                createdAt: true
            }
        });

        res.status(201).json(newUser);
    } catch (error) {
        console.error('Error creating user:', error);
        res.status(500).json({ error: 'Erreur lors de la création de l\'utilisateur' });
    }
};

// ----------------------------------------------------
// Authentification Google Workspace
// ----------------------------------------------------

/** Ce que l'écran de connexion doit savoir avant d'afficher le bouton. */
exports.etatSso = (req, res) => {
    res.json(googleSso.etat());
};

const ROLE_PAR_PROFIL = {
    Administrator: 'ADMIN', ADMIN: 'ADMIN',
    HR: 'HR', HR_MANAGER: 'HR',
    Manager: 'MANAGER', MANAGER: 'MANAGER'
};

/**
 * Connexion par Google Workspace.
 *
 * Le navigateur obtient un jeton d'identité auprès de Google ; il est vérifié
 * ici — signature, émetteur, destinataire, expiration, domaine de
 * l'organisation — puis l'application délivre sa propre session.
 *
 * Point de doctrine : se connecter avec Google ne vaut pas appartenir à
 * l'entreprise. Un compte du bon domaine mais inconnu du fichier du personnel
 * est refusé. L'accès au SIRH suit l'inscription au registre, jamais l'inverse.
 */
exports.connexionGoogle = async (req, res) => {
    try {
        const identite = await googleSso.verifierJeton(req.body && req.body.credential);

        let user = await prisma.user.findUnique({ where: { email: identite.email } });

        if (!user) {
            const salarie = await prisma.employee.findUnique({ where: { email: identite.email } });

            if (!salarie) {
                return res.status(403).json({
                    error: "Ce compte Google n'est rattaché à aucun dossier salarié.",
                    remede: 'Faites créer votre dossier par les ressources humaines avant de vous connecter.'
                });
            }
            if (salarie.status === 'TERMINATED') {
                return res.status(403).json({ error: "Ce dossier salarié est clos." });
            }
            if (process.env.GOOGLE_SSO_AUTO_PROVISION === 'false') {
                return res.status(403).json({
                    error: "Aucun compte n'existe pour cette adresse, et la création automatique est désactivée."
                });
            }

            /**
             * Le compte est créé avec un mot de passe aléatoire qui n'est
             * communiqué à personne : l'accès passe alors uniquement par
             * Google, ce qui est l'objet de l'authentification unique. Laisser
             * un mot de passe utilisable rouvrirait la porte qu'elle ferme.
             */
            user = await prisma.user.create({
                data: {
                    name: `${salarie.firstName} ${salarie.lastName}`.trim(),
                    email: identite.email,
                    password: await bcrypt.hash(crypto.randomBytes(32).toString('hex'), 10),
                    role: ROLE_PAR_PROFIL[salarie.role] || 'EMPLOYEE'
                }
            });
            console.log(`[SSO] Compte créé pour ${identite.email} (rôle ${user.role}).`);
        }

        // Le contrôle vaut pour Google comme pour le mot de passe : une
        // authentification réussie n'est pas une autorisation d'entrer.
        if (!acces.peutSeConnecter(user)) {
            return res.status(403).json({ error: acces.MESSAGE_REFUS, portail: '/portal' });
        }

        const token = jwt.sign(
            { id: user.id, email: user.email, role: user.role, name: user.name },
            JWT_SECRET,
            { expiresIn: '8h' }
        );

        const { password: _, ...sansMotDePasse } = user;
        res.json({ message: 'Connexion réussie', token, user: sansMotDePasse, via: 'google' });
    } catch (error) {
        if (['NON_CONFIGURE', 'JETON', 'SIGNATURE', 'EMAIL', 'DOMAINE'].includes(error.code)) {
            // Le motif exact est rendu : un domaine refusé, un jeton expiré et
            // une configuration absente appellent des suites différentes, et
            // « connexion impossible » ne dit rien à personne.
            return res.status(error.code === 'NON_CONFIGURE' ? 503 : 401).json({ error: error.message });
        }
        console.error('Erreur connexion Google :', error);
        res.status(500).json({ error: 'Erreur lors de la connexion par Google.' });
    }
};
