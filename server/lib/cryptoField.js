const crypto = require('crypto');
const { JWT_SECRET } = require('../config/jwt');

const PREFIX = 'enc:v1:';
const ALGO = 'aes-256-gcm';

/**
 * Dérive une clé 256 bits stable depuis ENCRYPTION_KEY (ou JWT_SECRET en dev).
 */
function getKey() {
    const raw = process.env.ENCRYPTION_KEY || JWT_SECRET;
    return crypto.createHash('sha256').update(String(raw)).digest();
}

/**
 * Chiffre une donnée sensible (IBAN/RIB, N° CNPS, donnée médicale) en AES-256-GCM.
 * Préfixé `enc:v1:<iv_b64>:<tag_b64>:<cipher_b64>` pour migration transparente.
 */
function encryptField(plaintext) {
    if (plaintext === null || plaintext === undefined) return plaintext;
    const str = String(plaintext);
    if (!str || str.startsWith(PREFIX)) return str;

    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv(ALGO, getKey(), iv);
    const encrypted = Buffer.concat([cipher.update(str, 'utf8'), cipher.final()]);
    const tag = cipher.getAuthTag();
    return `${PREFIX}${iv.toString('base64')}:${tag.toString('base64')}:${encrypted.toString('base64')}`;
}

/**
 * Déchiffre une valeur chiffrée `enc:v1:...`.
 * Rétro-compatible : renvoie telle quelle une valeur non encore chiffrée.
 */
function decryptField(value) {
    if (value === null || value === undefined) return value;
    const str = String(value);
    if (!str.startsWith(PREFIX)) return str;

    const parts = str.slice(PREFIX.length).split(':');
    if (parts.length !== 3) {
        throw new Error('Format de champ chiffré invalide');
    }
    const [ivB64, tagB64, dataB64] = parts;
    const decipher = crypto.createDecipheriv(ALGO, getKey(), Buffer.from(ivB64, 'base64'));
    decipher.setAuthTag(Buffer.from(tagB64, 'base64'));
    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataB64, 'base64')),
        decipher.final()
    ]);
    return decrypted.toString('utf8');
}

/**
 * Masque une donnée sensible pour affichage écran (ex. IBAN -> "••••••••1234").
 */
function maskSensitive(value, visibleEnd = 4) {
    if (!value) return '';
    const clear = decryptField(value);
    if (clear.length <= visibleEnd) return '•'.repeat(clear.length);
    return `${'•'.repeat(Math.min(12, clear.length - visibleEnd))}${clear.slice(-visibleEnd)}`;
}

module.exports = { encryptField, decryptField, maskSensitive, PREFIX };
