const test = require('node:test');
const assert = require('node:assert/strict');

const BASE_URL = process.env.TEST_API_URL || 'http://localhost:3000';

test('GET /api/health répond 200 avec en-têtes de sécurité et no-store', async () => {
    const res = await fetch(`${BASE_URL}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-powered-by'), null, 'x-powered-by doit être masqué');
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.match(res.headers.get('cache-control') || '', /no-store/i);
    const body = await res.json();
    assert.equal(body.status, 'success');
});

test('Routes protégées refusent tout accès non authentifié (HTTP 401)', async () => {
    for (const path of ['/api/employees', '/api/payrolls', '/api/leaves', '/api/digest/executive']) {
        const res = await fetch(`${BASE_URL}${path}`);
        assert.equal(res.status, 401, `${path} doit renvoyer 401 sans jeton JWT`);
    }
});

test('POST /api/auth/login rejette un payload malformé (HTTP 400) et un mauvais mot de passe', async () => {
    const badRes = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 12345, password: null })
    });
    assert.ok([400, 429].includes(badRes.status), `Payload malformé attendu 400, reçu ${badRes.status}`);

    const res = await fetch(`${BASE_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'inexistant@sirh-sii.ci', password: 'wrong' })
    });
    assert.ok([400, 401, 429].includes(res.status), `Statut inattendu: ${res.status}`);
});
