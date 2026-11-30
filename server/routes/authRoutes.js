const express = require('express');
const rateLimit = require('express-rate-limit');
const router = express.Router();
const authController = require('../controllers/authController');
const verifyToken = require('../middleware/authMiddleware');
const requireRole = require('../middleware/roleMiddleware');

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

// Gestion des utilisateurs (Super Admin uniquement)
router.get('/users', verifyToken, requireRole(['ADMIN']), authController.getAllUsers);
router.post('/users', verifyToken, requireRole(['ADMIN']), authController.createUser);

module.exports = router;
