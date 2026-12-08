const crypto = require('crypto');

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

function base32Encode(buffer) {
    let bits = 0;
    let value = 0;
    let output = '';
    for (const byte of buffer) {
        value = (value << 8) | byte;
        bits += 8;
        while (bits >= 5) {
            output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31];
            bits -= 5;
        }
    }
    if (bits > 0) {
        output += BASE32_ALPHABET[(value << (5 - bits)) & 31];
    }
    return output;
}

function base32Decode(str) {
    const clean = String(str || '').toUpperCase().replace(/[^A-Z2-7]/g, '');
    let bits = 0;
    let value = 0;
    const bytes = [];
    for (const ch of clean) {
        const idx = BASE32_ALPHABET.indexOf(ch);
        if (idx === -1) continue;
        value = (value << 5) | idx;
        bits += 5;
        if (bits >= 8) {
            bytes.push((value >>> (bits - 8)) & 0xff);
            bits -= 8;
        }
    }
    return Buffer.from(bytes);
}

/**
 * Génère un secret Base32 aléatoire 160 bits compatible Google Authenticator / Authy.
 */
function generateSecret(byteLength = 20) {
    return base32Encode(crypto.randomBytes(byteLength));
}

/**
 * Calcule le code TOTP RFC 6238 (6 chiffres, pas 30 s, HMAC-SHA1).
 */
function generateTotp(secret, { timestamp = Date.now(), step = 30, digits = 6 } = {}) {
    const counter = Math.floor(timestamp / 1000 / step);
    const buf = Buffer.alloc(8);
    buf.writeBigUInt64BE(BigInt(counter));

    const key = base32Decode(secret);
    const hmac = crypto.createHmac('sha1', key).update(buf).digest();
    const offset = hmac[hmac.length - 1] & 0x0f;
    const code =
        ((hmac[offset] & 0x7f) << 24) |
        ((hmac[offset + 1] & 0xff) << 16) |
        ((hmac[offset + 2] & 0xff) << 8) |
        (hmac[offset + 3] & 0xff);

    return String(code % 10 ** digits).padStart(digits, '0');
}

/**
 * Vérifie un code TOTP en temps constant avec fenêtre de tolérance ±window pas (±30 s).
 */
function verifyTotp(secret, token, { timestamp = Date.now(), step = 30, digits = 6, window = 1 } = {}) {
    const clean = String(token || '').replace(/\s+/g, '');
    if (!/^\d{6}$/.test(clean)) return false;

    const givenBuf = Buffer.from(clean, 'utf8');
    for (let delta = -window; delta <= window; delta += 1) {
        const expected = generateTotp(secret, { timestamp: timestamp + delta * step * 1000, step, digits });
        const expectedBuf = Buffer.from(expected, 'utf8');
        if (givenBuf.length === expectedBuf.length && crypto.timingSafeEqual(givenBuf, expectedBuf)) {
            return true;
        }
    }
    return false;
}

/**
 * Construit l'URI standard otpauth:// à encoder en QR Code pour Google Authenticator.
 */
function buildOtpAuthUri({ secret, accountName, issuer = 'SIRH-SII' }) {
    const label = encodeURIComponent(`${issuer}:${accountName}`);
    const iss = encodeURIComponent(issuer);
    return `otpauth://totp/${label}?secret=${secret}&issuer=${iss}&algorithm=SHA1&digits=6&period=30`;
}

module.exports = {
    generateSecret,
    generateTotp,
    verifyTotp,
    buildOtpAuthUri,
    base32Encode,
    base32Decode
};
