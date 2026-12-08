const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const authController = require('../controllers/authController');
const verifyToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');
const totp = require('../lib/totp');

// Limitation anti-brute-force stricte sur les points d'entrée d'authentification
const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 15,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.' }
});

// Ces routes gèreront l'authentification
router.post('/login', authLimiter, authController.login);

// Authentification Google Workspace. Ces deux routes sont nécessairement
// publiques : elles précèdent l'existence d'une session.
router.get('/sso', authController.etatSso);
router.post('/google', authLimiter, authController.connexionGoogle);
router.put('/update-credentials', verifyToken, authController.updateCredentials);

// Authentification 2FA TOTP (RFC 6238) pour comptes sensibles Admin / RH
router.post('/2fa/setup', verifyToken, requireRole(['ADMIN', 'HR']), (req, res) => {
    const secret = totp.generateSecret();
    const otpauthUrl = totp.buildOtpAuthUri({
        secret,
        accountName: req.user.email || req.user.id,
        issuer: 'SIRH-SII'
    });
    res.json({ secret, otpauthUrl });
});

router.post('/2fa/verify', verifyToken, requireRole(['ADMIN', 'HR']), (req, res) => {
    const { secret, code } = req.body;
    if (typeof secret !== 'string' || typeof code !== 'string') {
        return res.status(400).json({ error: 'Secret et code TOTP (6 chiffres) requis.' });
    }
    const valid = totp.verifyTotp(secret, code);
    if (!valid) {
        return res.status(401).json({ valid: false, error: 'Code 2FA invalide ou expiré.' });
    }
    res.json({ valid: true, message: 'Code 2FA vérifié avec succès.' });
});

// Gestion des utilisateurs (Super Admin uniquement)
router.get('/users', verifyToken, requireRole(['ADMIN']), authController.getAllUsers);
router.post('/users', verifyToken, requireRole(['ADMIN']), authController.createUser);

module.exports = router;
