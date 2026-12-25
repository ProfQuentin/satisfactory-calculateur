// ============================================================
// Backend API — Calculateur Satisfactory (Cloudflare Pages Functions + D1)
//
// Comptes pseudo + code PIN (pas d'email, pas de mot de passe).
// Session : cookie httpOnly, token aléatoire de 32 octets,
// seul son hachage SHA-256 est stocké en base (table `sessions`).
//
// --- Compromis de sécurité assumé (à lire) -------------------
// Un PIN de 4 à 6 chiffres n'a que 10 000 à 1 000 000 de
// combinaisons : aucun hachage ne le rendra « fort » si la base
// fuitait. Les vraies défenses ici sont :
//   1. le verrouillage après 5 échecs (15 minutes),
//   2. un sel unique de 16 octets par utilisateur,
//   3. PBKDF2-SHA256 à 50 000 itérations (lenteur relative :
//      ~8 ms mesurées en local sous Node ; le plan Workers Free
//      limite à ~10 ms de CPU par requête, donc on ne peut pas
//      monter aux 600 000 itérations recommandées pour de vrais
//      mots de passe sans risquer des erreurs sur /login).
// Le nombre d'itérations est stocké par utilisateur
// (pin_iterations) : on pourra l'augmenter plus tard, les anciens
// comptes continueront de fonctionner.
// Ne réutilise JAMAIS un PIN bancaire ou de téléphone ici.
// ============================================================

const PBKDF2_ITERATIONS = 50_000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000; // 15 minutes
const MAX_PLANS_PER_USER = 50;
const COOKIE_NAME = 'session';

// Limites de taille des corps JSON (octets), par type de requête.
const LIMIT_AUTH = 4 * 1024;
const LIMIT_PLAN = 256 * 1024;
const LIMIT_STATE = 256 * 1024;

const DEFAULT_STATE = { tier: 0, altUnlocked: [], achievements: [], collectibles: [] };

// ------------------------------------------------------------
// Petits utilitaires
// ------------------------------------------------------------

function json(data, status = 200, extraHeaders = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extraHeaders },
  });
}

function error(code, status, extra = {}) {
  return json({ error: code, ...extra }, status);
}

const encoder = new TextEncoder();

function bytesToHex(bytes) {
  return [...bytes].map((b) => b.toString(16).padStart(2, '0')).join('');
}

function hexToBytes(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

// Comparaison à temps constant (évite de fuiter via le timing).
function timingSafeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256Hex(text) {
  const digest = await crypto.subtle.digest('SHA-256', encoder.encode(text));
  return bytesToHex(new Uint8Array(digest));
}

// Hachage du PIN : PBKDF2-SHA256, sortie 32 octets.
async function hashPin(pin, saltBytes, iterations) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(pin), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: saltBytes, iterations },
    key,
    256,
  );
  return new Uint8Array(bits);
}

async function verifyPin(pin, user) {
  const computed = await hashPin(pin, hexToBytes(user.pin_salt), user.pin_iterations);
  return timingSafeEqual(computed, hexToBytes(user.pin_hash));
}

// ------------------------------------------------------------
// Validation des entrées
// ------------------------------------------------------------

function validUsername(username) {
  if (typeof username !== 'string') return null;
  const name = username.trim();
  if (name.length < 3 || name.length > 24) return null;
  // Lettres (accents acceptés), chiffres, espace, _ . -
  if (!/^[\p{L}\p{N}][\p{L}\p{N} _.\-]*$/u.test(name)) return null;
  return name;
}

// Accepte le PIN en chaîne ("0123") ou, par tolérance, en nombre.
function normalizePin(pin) {
  if (typeof pin === 'number' && Number.isInteger(pin)) pin = String(pin);
  if (typeof pin !== 'string') return null;
  if (!/^\d{4,6}$/.test(pin)) return null;
  return pin;
}

const COMMON_PINS = new Set(['2580', '0852', '1212', '2121', '1122', '2211', '1010', '0101', '1004', '2000', '2020', '2024', '2025', '2026']);

// Refuse les PIN évidents : 0000, 111111, 123456, 654321, 121212, 123123…
function isWeakPin(pin) {
  if (COMMON_PINS.has(pin)) return true;
  const digits = [...pin].map(Number);
  if (digits.every((d) => d === digits[0])) return true; // tous identiques
  const ascending = digits.every((d, i) => i === 0 || d === digits[i - 1] + 1);
  const descending = digits.every((d, i) => i === 0 || d === digits[i - 1] - 1);
  if (ascending || descending) return true; // suite
  for (const block of [1, 2, 3]) { // motif répété : 1212, 123123…
    if (pin.length % block === 0 && pin === pin.slice(0, block).repeat(pin.length / block)) return true;
  }
  return false;
}

function validPlanName(name) {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim();
  if (trimmed.length < 1 || trimmed.length > 80) return null;
  return trimmed;
}

function isPlainObject(v) {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

// Lit et parse le corps JSON avec limite de taille.
// Renvoie { body } ou { response } (réponse d'erreur prête à renvoyer).
async function readJson(request, limit) {
  const text = await request.text();
  if (encoder.encode(text).length > limit) {
    return { response: error('PAYLOAD_TOO_LARGE', 413) };
  }
  if (!text) return { body: {} };
  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return { response: error('INVALID_JSON', 400) };
  }
  if (!isPlainObject(body)) return { response: error('INVALID_JSON', 400) };
  return { body };
}

// ------------------------------------------------------------
// Sessions / cookies
// ------------------------------------------------------------

function sessionCookie(token) {
  const maxAge = Math.floor(SESSION_TTL_MS / 1000);
  return `${COOKIE_NAME}=${token}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=Lax`;
}

function clearedCookie() {
  return `${COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`;
}

function readCookie(request) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === COOKIE_NAME) return rest.join('=');
  }
  return null;
}

// Crée une session, renvoie le token en clair (uniquement pour le cookie).
async function createSession(db, userId) {
  const token = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(32)));
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  // Ménage opportuniste des sessions expirées de cet utilisateur.
  await db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at < ?').bind(userId, now).run();
  await db
    .prepare('INSERT INTO sessions (token_hash, user_id, expires_at) VALUES (?, ?, ?)')
    .bind(tokenHash, userId, now + SESSION_TTL_MS)
    .run();
  return token;
}

// Renvoie { user, tokenHash } si le cookie est valide, sinon null.
async function authenticate(db, request) {
  const token = readCookie(request);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await db
    .prepare(
      `SELECT u.id, u.username, u.pin_hash, u.pin_salt, u.pin_iterations,
              u.failed_attempts, u.locked_until, u.created_at, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ?`,
    )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  return { user: row, tokenHash };
}

// ------------------------------------------------------------
// Verrouillage anti-brute-force
// ------------------------------------------------------------

function lockRemainingSeconds(user) {
  if (user.locked_until && user.locked_until > Date.now()) {
    return Math.ceil((user.locked_until - Date.now()) / 1000);
  }
  return 0;
}

// Enregistre un échec de PIN. Renvoie true si le compte vient d'être verrouillé.
async function registerFailure(db, user) {
  const attempts = (user.failed_attempts || 0) + 1;
  if (attempts >= MAX_FAILED_ATTEMPTS) {
    await db
      .prepare('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?')
      .bind(0, Date.now() + LOCK_MS, user.id)
      .run();
    return true;
  }
  await db
    .prepare('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?')
    .bind(attempts, null, user.id)
    .run();
  user.failed_attempts = attempts;
  return false;
}

async function resetFailures(db, user) {
  if (user.failed_attempts || user.locked_until) {
    await db
      .prepare('UPDATE users SET failed_attempts = ?, locked_until = ? WHERE id = ?')
      .bind(0, null, user.id)
      .run();
  }
}

// Vérifie un PIN pour un utilisateur connu, en appliquant le verrouillage.
// Renvoie null si OK, sinon la réponse d'erreur à renvoyer.
async function checkPinWithLockout(db, user, pin) {
  const remaining = lockRemainingSeconds(user);
  if (remaining > 0) return error('LOCKED', 423, { retryAfterSeconds: remaining });
  if (pin && (await verifyPin(pin, user))) {
    await resetFailures(db, user);
    return null;
  }
  const locked = await registerFailure(db, user);
  if (locked) return error('LOCKED', 423, { retryAfterSeconds: Math.ceil(LOCK_MS / 1000) });
  return error('INVALID_CREDENTIALS', 401, {
    attemptsRemaining: MAX_FAILED_ATTEMPTS - (user.failed_attempts || 0),
  });
}

// ------------------------------------------------------------
// Routes
// ------------------------------------------------------------

async function handleRegister(db, request) {
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  const username = validUsername(body.username);
  if (!username) return error('INVALID_USERNAME', 400);
  const pin = normalizePin(body.pin);
  if (!pin || isWeakPin(pin)) return error('INVALID_PIN', 400);

  const usernameLower = username.toLowerCase();
  const existing = await db
    .prepare('SELECT id FROM users WHERE username_lower = ?')
    .bind(usernameLower)
    .first();
  if (existing) return error('USERNAME_TAKEN', 409);

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPin(pin, salt, PBKDF2_ITERATIONS);
  const id = crypto.randomUUID();
  const now = Date.now();
  try {
    await db
      .prepare(
        `INSERT INTO users (id, username, username_lower, pin_hash, pin_salt, pin_iterations,
                            failed_attempts, locked_until, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .bind(id, username, usernameLower, bytesToHex(hash), bytesToHex(salt), PBKDF2_ITERATIONS, 0, null, now)
      .run();
  } catch (e) {
    // Course entre deux inscriptions simultanées : l'index UNIQUE tranche.
    if (String(e && e.message).includes('UNIQUE')) return error('USERNAME_TAKEN', 409);
    throw e;
  }
  const token = await createSession(db, id);
  return json({ user: { id, username, createdAt: now } }, 201, { 'Set-Cookie': sessionCookie(token) });
}

async function handleLogin(db, request) {
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  const username = typeof body.username === 'string' ? body.username.trim() : '';
  const pin = normalizePin(body.pin);
  const user = username
    ? await db.prepare('SELECT * FROM users WHERE username_lower = ?').bind(username.toLowerCase()).first()
    : null;

  if (!user) {
    // Hachage factice : même temps de réponse que si le compte existait,
    // pour ne pas révéler quels pseudos sont inscrits.
    await hashPin(pin || '0000', new Uint8Array(16), PBKDF2_ITERATIONS);
    return error('INVALID_CREDENTIALS', 401);
  }
  const failure = await checkPinWithLockout(db, user, pin);
  if (failure) return failure;
  const token = await createSession(db, user.id);
  return json(
    { user: { id: user.id, username: user.username, createdAt: user.created_at } },
    200,
    { 'Set-Cookie': sessionCookie(token) },
  );
}

async function handleLogout(db, request) {
  const token = readCookie(request);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
  }
  return json({ ok: true }, 200, { 'Set-Cookie': clearedCookie() });
}

async function handleMe(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { user } = auth;
  return json({ user: { id: user.id, username: user.username, createdAt: user.created_at } });
}

function planToJson(row) {
  let data;
  try {
    data = JSON.parse(row.data);
  } catch {
    data = null;
  }
  return { id: row.id, name: row.name, data, updatedAt: row.updated_at };
}

async function handleListPlans(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { results } = await db
    .prepare('SELECT id, name, data, updated_at FROM plans WHERE user_id = ? ORDER BY updated_at DESC')
    .bind(auth.user.id)
    .all();
  return json({ plans: results.map(planToJson) });
}

async function handleCreatePlan(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_PLAN);
  if (response) return response;
  const name = validPlanName(body.name);
  if (!name || body.data === undefined || body.data === null) return error('INVALID_PLAN', 400);

  const countRow = await db
    .prepare('SELECT COUNT(*) AS c FROM plans WHERE user_id = ?')
    .bind(auth.user.id)
    .first();
  if (countRow && countRow.c >= MAX_PLANS_PER_USER) return error('PLAN_LIMIT', 409);

  const id = crypto.randomUUID();
  const now = Date.now();
  const dataText = JSON.stringify(body.data);
  await db
    .prepare('INSERT INTO plans (id, user_id, name, data, updated_at) VALUES (?, ?, ?, ?, ?)')
    .bind(id, auth.user.id, name, dataText, now)
    .run();
  return json({ plan: { id, name, data: body.data, updatedAt: now } }, 201);
}

async function handleUpdatePlan(db, request, planId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_PLAN);
  if (response) return response;

  const existing = await db
    .prepare('SELECT id, name, data, updated_at FROM plans WHERE id = ? AND user_id = ?')
    .bind(planId, auth.user.id)
    .first();
  if (!existing) return error('NOT_FOUND', 404);

  let name = existing.name;
  if (body.name !== undefined) {
    name = validPlanName(body.name);
    if (!name) return error('INVALID_PLAN', 400);
  }
  let dataText = existing.data;
  let data;
  try {
    data = JSON.parse(existing.data);
  } catch {
    data = null;
  }
  if (body.data !== undefined) {
    if (body.data === null) return error('INVALID_PLAN', 400);
    data = body.data;
    dataText = JSON.stringify(body.data);
  }
  const now = Date.now();
  await db
    .prepare('UPDATE plans SET name = ?, data = ?, updated_at = ? WHERE id = ? AND user_id = ?')
    .bind(name, dataText, now, planId, auth.user.id)
    .run();
  return json({ plan: { id: planId, name, data, updatedAt: now } });
}

async function handleDeletePlan(db, request, planId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const result = await db
    .prepare('DELETE FROM plans WHERE id = ? AND user_id = ?')
    .bind(planId, auth.user.id)
    .run();
  if (!result.meta || result.meta.changes === 0) return error('NOT_FOUND', 404);
  return json({ ok: true });
}

async function handleGetState(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const row = await db
    .prepare('SELECT data, updated_at FROM user_state WHERE user_id = ?')
    .bind(auth.user.id)
    .first();
  if (!row) return json({ state: { ...DEFAULT_STATE }, updatedAt: null });
  let state;
  try {
    state = JSON.parse(row.data);
  } catch {
    state = { ...DEFAULT_STATE };
  }
  return json({ state, updatedAt: row.updated_at });
}

async function handlePutState(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_STATE);
  if (response) return response;
  // Accepte { state: {...} } ou directement l'objet d'état
  // { tier, altUnlocked, achievements, collectibles }.
  const state = body.state !== undefined ? body.state : body;
  if (!isPlainObject(state)) return error('INVALID_STATE', 400);
  const now = Date.now();
  await db
    .prepare(
      `INSERT INTO user_state (user_id, data, updated_at) VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    )
    .bind(auth.user.id, JSON.stringify(state), now)
    .run();
  return json({ state, updatedAt: now });
}

async function handleChangePin(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  const newPin = normalizePin(body.newPin);
  if (!newPin || isWeakPin(newPin)) return error('INVALID_PIN', 400);
  const currentPin = normalizePin(body.pin !== undefined ? body.pin : body.currentPin);
  const failure = await checkPinWithLockout(db, auth.user, currentPin);
  if (failure) return failure;

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPin(newPin, salt, PBKDF2_ITERATIONS);
  await db
    .prepare('UPDATE users SET pin_hash = ?, pin_salt = ?, pin_iterations = ? WHERE id = ?')
    .bind(bytesToHex(hash), bytesToHex(salt), PBKDF2_ITERATIONS, auth.user.id)
    .run();
  // Révoque toutes les autres sessions (les autres appareils devront
  // se reconnecter avec le nouveau PIN). La session courante survit.
  await db
    .prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash != ?')
    .bind(auth.user.id, auth.tokenHash)
    .run();
  return json({ ok: true });
}

async function handleDeleteAccount(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_AUTH);
  if (response) return response;
  const pin = normalizePin(body.pin);
  const failure = await checkPinWithLockout(db, auth.user, pin);
  if (failure) return failure;

  const userId = auth.user.id;
  // Suppression explicite des données liées, puis du compte
  // (on ne dépend pas de l'activation des clés étrangères dans D1).
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
  await db.prepare('DELETE FROM plans WHERE user_id = ?').bind(userId).run();
  await db.prepare('DELETE FROM user_state WHERE user_id = ?').bind(userId).run();
  await db.prepare('DELETE FROM users WHERE id = ?').bind(userId).run();
  return json({ ok: true }, 200, { 'Set-Cookie': clearedCookie() });
}

// ------------------------------------------------------------
// Routeur principal (appelé par [[path]].js)
// ------------------------------------------------------------

const ROUTES = [
  { method: 'POST', pattern: /^\/api\/register$/, handler: handleRegister },
  { method: 'POST', pattern: /^\/api\/login$/, handler: handleLogin },
  { method: 'POST', pattern: /^\/api\/logout$/, handler: handleLogout },
  { method: 'GET', pattern: /^\/api\/me$/, handler: handleMe },
  { method: 'GET', pattern: /^\/api\/plans$/, handler: handleListPlans },
  { method: 'POST', pattern: /^\/api\/plans$/, handler: handleCreatePlan },
  { method: 'PUT', pattern: /^\/api\/plans\/([\w-]{1,64})$/, handler: handleUpdatePlan },
  { method: 'DELETE', pattern: /^\/api\/plans\/([\w-]{1,64})$/, handler: handleDeletePlan },
  { method: 'GET', pattern: /^\/api\/state$/, handler: handleGetState },
  { method: 'PUT', pattern: /^\/api\/state$/, handler: handlePutState },
  { method: 'POST', pattern: /^\/api\/change-pin$/, handler: handleChangePin },
  { method: 'POST', pattern: /^\/api\/delete-account$/, handler: handleDeleteAccount },
];

export async function handleRequest(request, env) {
  if (!env || !env.DB) return error('DB_NOT_CONFIGURED', 500);
  const url = new URL(request.url);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;

  const pathMatches = ROUTES.filter((r) => r.pattern.test(path));
  if (pathMatches.length === 0) return error('NOT_FOUND', 404);
  const route = pathMatches.find((r) => r.method === request.method);
  if (!route) {
    return json(
      { error: 'METHOD_NOT_ALLOWED' },
      405,
      { Allow: pathMatches.map((r) => r.method).join(', ') },
    );
  }
  try {
    const match = path.match(route.pattern);
    return await route.handler(env.DB, request, match && match[1] ? decodeURIComponent(match[1]) : undefined);
  } catch (e) {
    console.error('API error:', e);
    return error('INTERNAL', 500);
  }
}
