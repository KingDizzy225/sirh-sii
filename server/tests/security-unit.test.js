const test = require('node:test');
const assert = require('node:assert/strict');

const { encryptField, decryptField, maskSensitive, PREFIX } = require('../lib/cryptoField');
const { generateSecret, generateTotp, verifyTotp, buildOtpAuthUri } = require('../lib/totp');
const { normalizeRole, hasRole } = require('../middleware/roleMiddleware');

test('AES-256-GCM : chiffrement/déchiffrement aller-retour et IV aléatoire', () => {
    const iban = 'CI93 CI00 8011 1100 1234 5678 9012';
    const c1 = encryptField(iban);
    const c2 = encryptField(iban);

    assert.ok(c1.startsWith(PREFIX), 'Doit porter le préfixe enc:v1:');
    assert.notEqual(c1, iban, 'Ne doit pas rester en clair');
    assert.notEqual(c1, c2, 'Deux chiffrements identiques doivent avoir un IV distinct');
    assert.equal(decryptField(c1), iban);
    assert.equal(decryptField(c2), iban);
});

test('AES-256-GCM : détection d’altération (tampering) et rétro-compatibilité clair', () => {
    assert.equal(decryptField('ANCIEN_RIB_EN_CLAIR'), 'ANCIEN_RIB_EN_CLAIR');
    assert.equal(encryptField(null), null);

    const enc = encryptField('CNPS-1234567890');
    const tampered = enc.slice(0, -2) + (enc.endsWith('AA') ? 'BB' : 'AA');
    assert.throws(() => decryptField(tampered), 'Un texte chiffré altéré doit lever une erreur GCM');

    const masked = maskSensitive(enc, 4);
    assert.ok(masked.endsWith('7890'));
    assert.ok(masked.startsWith('•'));
});

test('2FA TOTP RFC 6238 : génération, vérification, tolérance ±30s et rejet', () => {
    const secret = generateSecret();
    assert.ok(secret.length >= 32, 'Secret Base32 160 bits attendu');

    const now = 1765000000000;
    const validCode = generateTotp(secret, { timestamp: now });
    assert.match(validCode, /^\d{6}$/);
    assert.equal(verifyTotp(secret, validCode, { timestamp: now }), true);
    assert.equal(verifyTotp(secret, validCode, { timestamp: now + 30_000 }), true, 'Tolérance +30s');
    assert.equal(verifyTotp(secret, validCode, { timestamp: now + 120_000 }), false, 'Expiré au-delà de la fenêtre');
    assert.equal(verifyTotp(secret, '000000', { timestamp: now }), validCode === '000000');
    assert.equal(verifyTotp(secret, 'abc'), false);

    const uri = buildOtpAuthUri({ secret, accountName: 'drh@sirh-sii.ci', issuer: 'SIRH-SII' });
    assert.ok(uri.startsWith('otpauth://totp/SIRH-SII%3Adrh%40sirh-sii.ci?secret='));
});

test('RBAC : normalisation des rôles et vérification hasRole', () => {
    assert.equal(normalizeRole('Administrator'), 'ADMIN');
    assert.equal(normalizeRole('admin'), 'ADMIN');
    assert.equal(normalizeRole('Ressources Humaines'), 'HR');
    assert.equal(hasRole({ role: 'Administrator' }, ['ADMIN']), true);
    assert.equal(hasRole({ role: 'Employee' }, ['ADMIN', 'HR']), false);
    assert.equal(hasRole(null, ['ADMIN']), false);
});
