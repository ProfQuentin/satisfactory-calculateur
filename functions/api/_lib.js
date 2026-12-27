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

import { handleNews } from './_news.js';

const PBKDF2_ITERATIONS = 50_000;
const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 jours
const MAX_FAILED_ATTEMPTS = 5;
const LOCK_MS = 15 * 60 * 1000; // 15 minutes
const MAX_PLANS_PER_USER = 50;
const COOKIE_NAME = 'session';
const DISCORD_STATE_COOKIE = 'discord_state';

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

function readCookie(request, wanted = COOKIE_NAME) {
  const header = request.headers.get('Cookie') || '';
  for (const part of header.split(';')) {
    const [name, ...rest] = part.trim().split('=');
    if (name === wanted) return rest.join('=');
  }
  return null;
}

function isLocalhost(request) {
  const host = new URL(request.url).hostname;
  return host === 'localhost' || host === '127.0.0.1';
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
// Discord (OAuth2, scope "identify" uniquement)
// Le Client Secret vient des variables d'environnement Cloudflare
// (DISCORD_CLIENT_SECRET), jamais du code. Avant la migration
// 0002, les colonnes discord_* n'existent pas : on les lit dans
// un try/catch pour que le chemin PIN ne casse jamais.
// ------------------------------------------------------------

function discordAvatarUrl(discordId, avatar) {
  if (!discordId) return null;
  if (avatar) return `https://cdn.discordapp.com/avatars/${discordId}/${avatar}.png?size=64`;
  let index = 0;
  try { index = Number((BigInt(discordId) >> 22n) % 6n); } catch { index = 0; }
  return `https://cdn.discordapp.com/embed/avatars/${index}.png`;
}

async function discordInfo(db, userId) {
  // discord_handle (migration 0003) peut ne pas exister encore :
  // on retombe alors sur les colonnes de la migration 0002.
  for (const sql of [
    'SELECT discord_id, discord_username, discord_avatar, discord_handle, pin_set FROM users WHERE id = ?',
    'SELECT discord_id, discord_username, discord_avatar, pin_set FROM users WHERE id = ?',
  ]) {
    try {
      const row = await db.prepare(sql).bind(userId).first();
      if (!row) return { discord: null, hasPin: true, handle: null };
      return {
        discord: row.discord_id
          ? { username: row.discord_username, avatarUrl: discordAvatarUrl(row.discord_id, row.discord_avatar) }
          : null,
        hasPin: row.pin_set === undefined || row.pin_set === null ? true : !!row.pin_set,
        handle: row.discord_handle || null,
        discordUsername: row.discord_username || null,
      };
    } catch { /* colonne absente : on essaie la requête suivante */ }
  }
  return { discord: null, hasPin: true, handle: null }; // migration 0002 pas encore jouée
}

// Admin des avis : uniquement le compte lié au vrai pseudo Discord
// unique de Quentin. Le nom d'affichage Discord n'est pas unique,
// il ne suffit donc pas à lui seul sauf s'il vaut exactement le
// pseudo (cas des anciennes liaisons où discord_username le contient).
const ADMIN_DISCORD_HANDLE = 'tintin_001';
async function isReviewAdmin(db, userId) {
  if (!userId) return false;
  const info = await discordInfo(db, userId);
  return info.handle === ADMIN_DISCORD_HANDLE || info.discordUsername === ADMIN_DISCORD_HANDLE;
}

async function publicUser(db, user) {
  const info = await discordInfo(db, user.id);
  return {
    id: user.id,
    username: user.username,
    createdAt: user.created_at,
    discord: info.discord,
    hasPin: info.hasPin,
    isAdmin: info.handle === ADMIN_DISCORD_HANDLE || info.discordUsername === ADMIN_DISCORD_HANDLE,
  };
}

function discordRedirectUri(request, env) {
  if (env && env.DISCORD_REDIRECT_URI) return env.DISCORD_REDIRECT_URI;
  return new URL('/api/auth/discord/callback', request.url).toString();
}

function redirectHome(request, param, extraHeaders = {}) {
  const url = new URL('/', request.url);
  const [key, value] = param.split('=');
  url.searchParams.set(key, value);
  return new Response(null, { status: 302, headers: { Location: url.toString(), 'Cache-Control': 'no-store', ...extraHeaders } });
}

function clearedStateCookie(request) {
  const secure = isLocalhost(request) ? '' : '; Secure';
  return `${DISCORD_STATE_COOKIE}=; Path=/; Max-Age=0; HttpOnly${secure}; SameSite=Lax`;
}

async function handleDiscordStart(db, request, _param, env) {
  if (!env || !env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) {
    return redirectHome(request, 'discord_error=config');
  }
  const state = bytesToBase64Url(crypto.getRandomValues(new Uint8Array(24)));
  const authorize = new URL('https://discord.com/oauth2/authorize');
  authorize.searchParams.set('client_id', env.DISCORD_CLIENT_ID);
  authorize.searchParams.set('redirect_uri', discordRedirectUri(request, env));
  authorize.searchParams.set('response_type', 'code');
  authorize.searchParams.set('scope', 'identify');
  authorize.searchParams.set('state', state);
  const secure = isLocalhost(request) ? '' : '; Secure';
  return new Response(null, {
    status: 302,
    headers: {
      Location: authorize.toString(),
      'Cache-Control': 'no-store',
      'Set-Cookie': `${DISCORD_STATE_COOKIE}=${state}; Path=/; Max-Age=600; HttpOnly${secure}; SameSite=Lax`,
    },
  });
}

// Pseudo de site dérivé du nom Discord, rendu unique si besoin.
async function uniqueSiteUsername(db, discordUser) {
  let base = String(discordUser.global_name || discordUser.username || 'Pionnier')
    .replace(/[^\p{L}\p{N} _.\-]/gu, '')
    .trim()
    .slice(0, 24);
  if (base.length < 3) base = (base + 'Pionnier').slice(0, 24);
  let candidate = base;
  for (let n = 2; n < 100; n++) {
    const existing = await db
      .prepare('SELECT id FROM users WHERE username_lower = ?')
      .bind(candidate.toLowerCase())
      .first();
    if (!existing) return candidate;
    const suffix = '-' + n;
    candidate = base.slice(0, 24 - suffix.length) + suffix;
  }
  return base.slice(0, 16) + '-' + bytesToHex(crypto.getRandomValues(new Uint8Array(3)));
}

async function handleDiscordCallback(db, request, _param, env) {
  const clear = { 'Set-Cookie': clearedStateCookie(request) };
  if (!env || !env.DISCORD_CLIENT_ID || !env.DISCORD_CLIENT_SECRET) {
    return redirectHome(request, 'discord_error=config', clear);
  }
  const url = new URL(request.url);
  if (url.searchParams.get('error')) return redirectHome(request, 'discord_error=denied', clear);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state') || '';
  const expected = readCookie(request, DISCORD_STATE_COOKIE) || '';
  if (!code || !state || !expected || !timingSafeEqual(encoder.encode(state), encoder.encode(expected))) {
    return redirectHome(request, 'discord_error=state', clear);
  }

  const apiBase = (env.DISCORD_API_BASE || 'https://discord.com/api').replace(/\/+$/, '');
  let discordUser;
  try {
    const tokenRes = await fetch(apiBase + '/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: env.DISCORD_CLIENT_ID,
        client_secret: env.DISCORD_CLIENT_SECRET,
        grant_type: 'authorization_code',
        code,
        redirect_uri: discordRedirectUri(request, env),
      }),
    });
    if (!tokenRes.ok) return redirectHome(request, 'discord_error=discord', clear);
    const tokenData = await tokenRes.json();
    const meRes = await fetch(apiBase + '/users/@me', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });
    if (!meRes.ok) return redirectHome(request, 'discord_error=discord', clear);
    discordUser = await meRes.json();
  } catch {
    return redirectHome(request, 'discord_error=discord', clear);
  }
  if (!discordUser || !discordUser.id) return redirectHome(request, 'discord_error=discord', clear);

  const discordId = String(discordUser.id);
  const discordName = String(discordUser.global_name || discordUser.username || 'Discord').slice(0, 64);
  const discordAvatar = discordUser.avatar ? String(discordUser.avatar) : null;
  const discordHandle = discordUser.username ? String(discordUser.username).slice(0, 64) : null;

  try {
    const owner = await db.prepare('SELECT * FROM users WHERE discord_id = ?').bind(discordId).first();
    const auth = await authenticate(db, request);

    if (auth) {
      // Liaison au compte PIN déjà connecté.
      if (owner && owner.id !== auth.user.id) return redirectHome(request, 'discord_error=conflict', clear);
      try {
        await db
          .prepare('UPDATE users SET discord_id = ?, discord_username = ?, discord_avatar = ?, discord_handle = ? WHERE id = ?')
          .bind(discordId, discordName, discordAvatar, discordHandle, auth.user.id)
          .run();
      } catch {
        await db
          .prepare('UPDATE users SET discord_id = ?, discord_username = ?, discord_avatar = ? WHERE id = ?')
          .bind(discordId, discordName, discordAvatar, auth.user.id)
          .run();
      }
      return redirectHome(request, 'discord=linked', clear);
    }

    if (owner) {
      try {
        await db
          .prepare('UPDATE users SET discord_username = ?, discord_avatar = ?, discord_handle = ? WHERE id = ?')
          .bind(discordName, discordAvatar, discordHandle, owner.id)
          .run();
      } catch {
        await db
          .prepare('UPDATE users SET discord_username = ?, discord_avatar = ? WHERE id = ?')
          .bind(discordName, discordAvatar, owner.id)
          .run();
      }
      const token = await createSession(db, owner.id);
      const res = redirectHome(request, 'discord=ok');
      res.headers.append('Set-Cookie', sessionCookie(token));
      res.headers.append('Set-Cookie', clearedStateCookie(request));
      return res;
    }

    // Nouveau compte Discord : PIN factice inconnu (pin_set = 0),
    // l'utilisateur pourra définir un vrai PIN depuis Mon compte.
    const username = await uniqueSiteUsername(db, discordUser);
    const id = crypto.randomUUID();
    const now = Date.now();
    const pinHash = bytesToHex(crypto.getRandomValues(new Uint8Array(32)));
    const pinSalt = bytesToHex(crypto.getRandomValues(new Uint8Array(16)));
    try {
      await db
        .prepare(
          `INSERT INTO users (id, username, username_lower, pin_hash, pin_salt, pin_iterations,
                              failed_attempts, locked_until, created_at,
                              discord_id, discord_username, discord_avatar, discord_handle, pin_set)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(id, username, username.toLowerCase(), pinHash, pinSalt,
          PBKDF2_ITERATIONS, 0, null, now,
          discordId, discordName, discordAvatar, discordHandle, 0)
        .run();
    } catch (e) {
      if (!/discord_handle|no such column/i.test(String(e && e.message))) throw e;
      await db
        .prepare(
          `INSERT INTO users (id, username, username_lower, pin_hash, pin_salt, pin_iterations,
                              failed_attempts, locked_until, created_at,
                              discord_id, discord_username, discord_avatar, pin_set)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        )
        .bind(id, username, username.toLowerCase(), pinHash, pinSalt,
          PBKDF2_ITERATIONS, 0, null, now,
          discordId, discordName, discordAvatar, 0)
        .run();
    }
    const token = await createSession(db, id);
    const res = redirectHome(request, 'discord=ok');
    res.headers.append('Set-Cookie', sessionCookie(token));
    res.headers.append('Set-Cookie', clearedStateCookie(request));
    return res;
  } catch (e) {
    // Colonnes absentes = migration 0002 pas encore jouée.
    if (/discord_id|discord_username|pin_set|no such column/i.test(String(e && e.message))) {
      return redirectHome(request, 'discord_error=migration', clear);
    }
    console.error('Discord callback error:', e);
    return redirectHome(request, 'discord_error=discord', clear);
  }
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
  return json({ user: await publicUser(db, { id, username, created_at: now }) }, 201, { 'Set-Cookie': sessionCookie(token) });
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
    { user: await publicUser(db, user) },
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
  return json({ user: await publicUser(db, user) });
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
  const info = await discordInfo(db, auth.user.id);
  if (info.hasPin) {
    const currentPin = normalizePin(body.pin !== undefined ? body.pin : body.currentPin);
    const failure = await checkPinWithLockout(db, auth.user, currentPin);
    if (failure) return failure;
  }

  const salt = crypto.getRandomValues(new Uint8Array(16));
  const hash = await hashPin(newPin, salt, PBKDF2_ITERATIONS);
  await db
    .prepare('UPDATE users SET pin_hash = ?, pin_salt = ?, pin_iterations = ?' + (info.hasPin ? '' : ', pin_set = 1') + ' WHERE id = ?')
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
  const info = await discordInfo(db, auth.user.id);
  if (info.hasPin) {
    const pin = normalizePin(body.pin);
    const failure = await checkPinWithLockout(db, auth.user, pin);
    if (failure) return failure;
  }

  const userId = auth.user.id;
  // Suppression explicite des données liées, puis du compte
  // (on ne dépend pas de l'activation des clés étrangères dans D1).
  await db.prepare('DELETE FROM sessions WHERE user_id = ?').bind(userId).run();
  await db.prepare('DELETE FROM plans WHERE user_id = ?').bind(userId).run();
  await db.prepare('DELETE FROM user_state WHERE user_id = ?').bind(userId).run();
  try {
    await db.prepare('DELETE FROM review_reports WHERE reporter_id = ?').bind(userId).run();
    await db.prepare('DELETE FROM reviews WHERE user_id = ?').bind(userId).run();
  } catch { /* migration 0003 pas encore jouée */ }
  try {
    // Espace collaboratif : ses usines partent avec le compte, ses
    // messages aussi ; les plans des usines des autres restent,
    // simplement sans auteur.
    const owned = await db.prepare('SELECT id FROM collab_factories WHERE owner_id = ?').bind(userId).all();
    for (const f of owned.results || []) {
      await db.prepare('DELETE FROM collab_messages WHERE factory_id = ?').bind(f.id).run();
      await db.prepare('DELETE FROM collab_plans WHERE factory_id = ?').bind(f.id).run();
      await db.prepare('DELETE FROM collab_members WHERE factory_id = ?').bind(f.id).run();
      await db.prepare('DELETE FROM collab_factories WHERE id = ?').bind(f.id).run();
    }
    await db.prepare('DELETE FROM collab_messages WHERE author_id = ?').bind(userId).run();
    await db.prepare('UPDATE collab_plans SET author_id = NULL WHERE author_id = ?').bind(userId).run();
    await db.prepare('UPDATE collab_plans SET updated_by = NULL WHERE updated_by = ?').bind(userId).run();
    await db.prepare('DELETE FROM collab_members WHERE user_id = ?').bind(userId).run();
  } catch { /* migration 0004 pas encore jouée */ }
  await db.prepare('DELETE FROM users WHERE id = ?').bind(userId).run();
  return json({ ok: true }, 200, { 'Set-Cookie': clearedCookie() });
}


// ------------------------------------------------------------
// Avis des joueurs (migration 0003)
// Un avis par compte, note 1-5, commentaire public optionnel.
// Avant la migration : GET répond proprement « pas encore prêt »,
// les écritures renvoient REVIEWS_NOT_READY sans casser le site.
// ------------------------------------------------------------

const LIMIT_REVIEW = 4 * 1024;
const REVIEW_MAX_COMMENT = 500;
const REVIEW_REPORTS_TO_HIDE = 3;

// Rate limit best-effort en mémoire (par isolate Cloudflare) :
// la vraie défense anti-spam reste « un avis par compte ».
const reviewRate = new Map();
function reviewRateLimited(key, max, windowMs) {
  const now = Date.now();
  const hits = (reviewRate.get(key) || []).filter((ts) => now - ts < windowMs);
  if (hits.length >= max) { reviewRate.set(key, hits); return true; }
  hits.push(now);
  reviewRate.set(key, hits);
  if (reviewRate.size > 5000) reviewRate.clear();
  return false;
}
function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || request.headers.get('X-Forwarded-For') || 'inconnue';
}

function reviewsNotReady(e) {
  return /no such table: (reviews|review_reports)/i.test(String(e && e.message));
}

// Validation du commentaire : longueur, pas de liens, anti-spam grossier.
function validateReviewComment(raw) {
  if (raw === undefined || raw === null) return { comment: '' };
  if (typeof raw !== 'string') return { error: 'INVALID_REVIEW' };
  const comment = raw.trim().replace(/\s+/g, ' ');
  if (comment.length > REVIEW_MAX_COMMENT) return { error: 'REVIEW_TOO_LONG' };
  if (/(https?:\/\/|www\.|\b[a-z0-9][a-z0-9-]*\.(com|fr|net|org|io|gg|dev|xyz|top|info|me|co|be|eu|site|online|link)\b)/i.test(comment)) {
    return { error: 'REVIEW_LINK' };
  }
  if (/(.)\1{12,}/.test(comment)) return { error: 'REVIEW_SPAM' };
  const words = comment.toLowerCase().split(' ').filter(Boolean);
  const counts = Object.create(null);
  for (const w of words) {
    counts[w] = (counts[w] || 0) + 1;
    if (counts[w] > 8) return { error: 'REVIEW_SPAM' };
  }
  return { comment };
}

function reviewToJson(row, viewerId) {
  return {
    id: row.id,
    username: row.username,
    avatarUrl: row.discord_id ? discordAvatarUrl(row.discord_id, row.discord_avatar) : null,
    rating: row.rating,
    comment: row.comment || '',
    hidden: !!row.hidden,
    reports: row.reports || 0,
    mine: !!viewerId && row.user_id === viewerId,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

// Liste des avis. Les colonnes Discord peuvent manquer (avant 0002) :
// on retombe alors sur une requête sans avatar.
async function queryReviews(db, sqlWithDiscord, sqlPlain, args) {
  try {
    return await db.prepare(sqlWithDiscord).bind(...args).all();
  } catch (e) {
    if (reviewsNotReady(e)) throw e;
    return db.prepare(sqlPlain).bind(...args).all();
  }
}

async function handleListReviews(db, request) {
  const url = new URL(request.url);
  const limit = Math.min(50, Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 20));
  const offset = Math.max(0, parseInt(url.searchParams.get('offset'), 10) || 0);
  const auth = await authenticate(db, request).catch(() => null);
  const viewerId = auth ? auth.user.id : null;
  const admin = viewerId ? await isReviewAdmin(db, viewerId) : false;
  const empty = { available: false, average: null, count: 0, distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }, reviews: [], mine: null, isAdmin: admin, hasMore: false, nextOffset: null };
  try {
    const stats = await db
      .prepare('SELECT rating, COUNT(*) AS c, SUM(rating) AS total FROM reviews WHERE hidden = 0 GROUP BY rating')
      .bind()
      .all();
    const distribution = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
    let count = 0, total = 0;
    for (const row of stats.results || []) {
      if (distribution[row.rating] !== undefined) distribution[row.rating] = row.c;
      count += row.c; total += row.total || 0;
    }
    // L'admin voit aussi les avis masqués (pour modérer/restaurer),
    // l'auteur voit le sien même masqué via le champ « mine ».
    const where = admin ? '' : 'WHERE r.hidden = 0';
    const list = await queryReviews(db,
      `SELECT r.id, r.user_id, r.rating, r.comment, r.hidden, r.created_at, r.updated_at,
              u.username, u.discord_id, u.discord_avatar,
              (SELECT COUNT(*) FROM review_reports rr WHERE rr.review_id = r.id) AS reports
       FROM reviews r JOIN users u ON u.id = r.user_id ${where}
       ORDER BY r.updated_at DESC LIMIT ? OFFSET ?`,
      `SELECT r.id, r.user_id, r.rating, r.comment, r.hidden, r.created_at, r.updated_at,
              u.username, NULL AS discord_id, NULL AS discord_avatar,
              (SELECT COUNT(*) FROM review_reports rr WHERE rr.review_id = r.id) AS reports
       FROM reviews r JOIN users u ON u.id = r.user_id ${where}
       ORDER BY r.updated_at DESC LIMIT ? OFFSET ?`,
      [limit + 1, offset]);
    const rows = list.results || [];
    const hasMore = rows.length > limit;
    let mine = null;
    if (viewerId) {
      const mineRes = await queryReviews(db,
        `SELECT r.id, r.user_id, r.rating, r.comment, r.hidden, r.created_at, r.updated_at,
                u.username, u.discord_id, u.discord_avatar,
                (SELECT COUNT(*) FROM review_reports rr WHERE rr.review_id = r.id) AS reports
         FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.user_id = ?`,
        `SELECT r.id, r.user_id, r.rating, r.comment, r.hidden, r.created_at, r.updated_at,
                u.username, NULL AS discord_id, NULL AS discord_avatar,
                (SELECT COUNT(*) FROM review_reports rr WHERE rr.review_id = r.id) AS reports
         FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.user_id = ?`,
        [viewerId]);
      const mineRow = (mineRes.results || [])[0];
      mine = mineRow ? reviewToJson(mineRow, viewerId) : null;
    }
    return json({
      available: true,
      average: count ? Math.round((total / count) * 10) / 10 : null,
      count,
      distribution,
      reviews: rows.slice(0, limit).map((r) => reviewToJson(r, viewerId)),
      mine,
      isAdmin: admin,
      hasMore,
      nextOffset: hasMore ? offset + limit : null,
    });
  } catch (e) {
    if (reviewsNotReady(e)) return json(empty);
    throw e;
  }
}

async function handleUpsertReview(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (reviewRateLimited('review-user:' + auth.user.id, 30, 60 * 60 * 1000) ||
      reviewRateLimited('review-ip:' + clientIp(request), 60, 60 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_REVIEW);
  if (response) return response;
  const rating = Number(body.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) return error('INVALID_RATING', 400);
  const checked = validateReviewComment(body.comment);
  if (checked.error) return error(checked.error, 400);
  const now = Date.now();
  try {
    const existing = await db.prepare('SELECT id, created_at FROM reviews WHERE user_id = ?').bind(auth.user.id).first();
    if (existing) {
      await db
        .prepare('UPDATE reviews SET rating = ?, comment = ?, updated_at = ? WHERE id = ?')
        .bind(rating, checked.comment, now, existing.id)
        .run();
      return json({ review: { id: existing.id, rating, comment: checked.comment, createdAt: existing.created_at, updatedAt: now } });
    }
    const id = crypto.randomUUID();
    await db
      .prepare('INSERT INTO reviews (id, user_id, rating, comment, hidden, created_at, updated_at) VALUES (?, ?, ?, ?, 0, ?, ?)')
      .bind(id, auth.user.id, rating, checked.comment, now, now)
      .run();
    return json({ review: { id, rating, comment: checked.comment, createdAt: now, updatedAt: now } }, 201);
  } catch (e) {
    if (reviewsNotReady(e)) return error('REVIEWS_NOT_READY', 503);
    throw e;
  }
}

async function handleDeleteReview(db, request, reviewId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  let targetId = reviewId || null;
  if (!targetId) {
    const { body, response } = await readJson(request, LIMIT_REVIEW);
    if (response) return response;
    targetId = typeof body.id === 'string' ? body.id : null;
  }
  try {
    const row = targetId
      ? await db.prepare('SELECT id, user_id FROM reviews WHERE id = ?').bind(targetId).first()
      : await db.prepare('SELECT id, user_id FROM reviews WHERE user_id = ?').bind(auth.user.id).first();
    if (!row) return error('NOT_FOUND', 404);
    if (row.user_id !== auth.user.id && !(await isReviewAdmin(db, auth.user.id))) {
      return error('FORBIDDEN', 403);
    }
    await db.prepare('DELETE FROM review_reports WHERE review_id = ?').bind(row.id).run();
    await db.prepare('DELETE FROM reviews WHERE id = ?').bind(row.id).run();
    return json({ ok: true });
  } catch (e) {
    if (reviewsNotReady(e)) return error('REVIEWS_NOT_READY', 503);
    throw e;
  }
}

async function handleReportReview(db, request, reviewId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (reviewRateLimited('report-user:' + auth.user.id, 20, 60 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  try {
    const row = await db.prepare('SELECT id, user_id, hidden FROM reviews WHERE id = ?').bind(reviewId).first();
    if (!row) return error('NOT_FOUND', 404);
    if (row.user_id === auth.user.id) return error('CANNOT_REPORT_OWN', 400);
    let already = false;
    try {
      await db
        .prepare('INSERT INTO review_reports (review_id, reporter_id, created_at) VALUES (?, ?, ?)')
        .bind(reviewId, auth.user.id, Date.now())
        .run();
    } catch (e) {
      if (/UNIQUE|PRIMARY KEY/i.test(String(e && e.message))) already = true;
      else throw e;
    }
    const countRow = await db
      .prepare('SELECT COUNT(*) AS c FROM review_reports WHERE review_id = ?')
      .bind(reviewId)
      .first();
    const reports = countRow ? countRow.c : 0;
    let hidden = !!row.hidden;
    if (reports >= REVIEW_REPORTS_TO_HIDE && !hidden) {
      await db.prepare('UPDATE reviews SET hidden = 1 WHERE id = ?').bind(reviewId).run();
      hidden = true;
    }
    return json({ ok: true, reports, hidden, alreadyReported: already });
  } catch (e) {
    if (reviewsNotReady(e)) return error('REVIEWS_NOT_READY', 503);
    throw e;
  }
}

async function handleRestoreReview(db, request, reviewId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (!(await isReviewAdmin(db, auth.user.id))) return error('FORBIDDEN', 403);
  try {
    const row = await db.prepare('SELECT id FROM reviews WHERE id = ?').bind(reviewId).first();
    if (!row) return error('NOT_FOUND', 404);
    await db.prepare('DELETE FROM review_reports WHERE review_id = ?').bind(reviewId).run();
    await db.prepare('UPDATE reviews SET hidden = 0 WHERE id = ?').bind(reviewId).run();
    return json({ ok: true });
  } catch (e) {
    if (reviewsNotReady(e)) return error('REVIEWS_NOT_READY', 503);
    throw e;
  }
}


// ------------------------------------------------------------
// Espace collaboratif (migration 0004) : usines partagées
//
// Modèle de données :
//   collab_factories : usine nommée, plateforme ps5 (4 membres max)
//     ou pc (16 max), code d'invitation unique non devinable,
//     progression partagée JSON {tier, altUnlocked} + révision.
//   collab_members   : role 'admin' (créateur, seul à pouvoir virer
//     un membre, régénérer le code, supprimer l'usine) ou 'member'.
//   collab_plans     : plans de l'usine, revision anti-conflit :
//     une sauvegarde basée sur une révision périmée est refusée
//     (409 PLAN_CONFLICT), jamais d'écrasement silencieux.
//   collab_messages  : discussion sous chaque plan, 500 derniers
//     messages conservés par plan (élagage après chaque envoi).
// Progression partagée : à la création elle part de celle du
// créateur, à l'adhésion elle fusionne en union (palier le plus
// avancé, recettes réunies) : on ne perd jamais une coche. En cas
// d'écriture concurrente (révision périmée), union aussi plutôt
// qu'écrasement ; décocher seul reste possible (révision à jour).
// Avant la migration : GET liste répond {available:false}, les
// autres routes COLLAB_NOT_READY, le reste du site est intact.
// ------------------------------------------------------------

const LIMIT_COLLAB = 8 * 1024;
const COLLAB_MAX_CREATED = 10;    // usines créées par utilisateur
const COLLAB_MAX_JOINED = 20;     // usines rejointes au total
const COLLAB_MAX_PLANS = 50;      // plans par usine
const COLLAB_MAX_MESSAGES = 500;  // messages conservés par plan
const COLLAB_MSG_MAX_LEN = 500;
const COLLAB_PLATFORMS = { ps5: 4, pc: 16 };

function collabNotReady(e) {
  return /no such table: collab_/i.test(String(e && e.message));
}

// Code d'invitation : 8 caractères sans ambiguïté (pas de 0/O/1/I/L),
// affichés XXXX-XXXX. 31^8 ≈ 8,5e11 combinaisons : non devinable,
// et les tentatives d'adhésion sont limitées en rythme.
const INVITE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function newInviteCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let code = '';
  for (const b of bytes) code += INVITE_ALPHABET[b % INVITE_ALPHABET.length];
  return code.slice(0, 4) + '-' + code.slice(4);
}
function normalizeInviteCode(raw) {
  if (typeof raw !== 'string') return null;
  const clean = raw.toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (clean.length !== 8) return null;
  return clean.slice(0, 4) + '-' + clean.slice(4);
}

function validFactoryName(name) {
  if (typeof name !== 'string') return null;
  const trimmed = name.trim().replace(/\s+/g, ' ');
  if (trimmed.length < 2 || trimmed.length > 40) return null;
  return trimmed;
}

// Progression partagée propre : {tier: null|0..9, altUnlocked: [ids]}.
function sanitizeCollabProgress(raw) {
  const p = isPlainObject(raw) ? raw : {};
  let tier = null;
  if (p.tier !== null && p.tier !== undefined) {
    const n = parseInt(p.tier, 10);
    if (Number.isInteger(n) && n >= 0 && n <= 9) tier = n;
  }
  const seen = new Set();
  const alt = [];
  if (Array.isArray(p.altUnlocked)) {
    for (const id of p.altUnlocked) {
      const s = String(id == null ? '' : id).slice(0, 80);
      if (s && !seen.has(s)) { seen.add(s); alt.push(s); }
      if (alt.length >= 300) break;
    }
  }
  return { tier, altUnlocked: alt };
}
function mergeCollabProgress(a, b) {
  const pa = sanitizeCollabProgress(a), pb = sanitizeCollabProgress(b);
  return {
    tier: pa.tier === null ? pb.tier : pb.tier === null ? pa.tier : Math.max(pa.tier, pb.tier),
    altUnlocked: [...new Set([...pa.altUnlocked, ...pb.altUnlocked])],
  };
}
function parseCollabProgress(text) {
  try { return sanitizeCollabProgress(JSON.parse(text)); }
  catch { return { tier: null, altUnlocked: [] }; }
}

function factoryToJson(row, role) {
  return {
    id: row.id, name: row.name, platform: row.platform,
    maxMembers: row.max_members,
    memberCount: row.member_count != null ? row.member_count : undefined,
    planCount: row.plan_count != null ? row.plan_count : undefined,
    role: role || row.role || 'member',
    isAdmin: (role || row.role) === 'admin',
    ownerId: row.owner_id,
    inviteCode: row.invite_code,
    progress: parseCollabProgress(row.progress_data),
    progressRevision: row.progress_revision,
    createdAt: row.created_at, updatedAt: row.updated_at,
  };
}
function collabPlanToJson(row, withData) {
  const out = {
    id: row.id, factoryId: row.factory_id, name: row.name,
    authorId: row.author_id, authorName: row.author_name,
    updatedBy: row.updated_by, updatedByName: row.updated_by_name,
    revision: row.revision, createdAt: row.created_at, updatedAt: row.updated_at,
  };
  if (withData) {
    try { out.data = JSON.parse(row.data); } catch { out.data = null; }
  }
  return out;
}

// Appartenance vérifiée côté serveur sur CHAQUE route d'usine.
// Non-membre = 404 : on ne révèle même pas que l'usine existe.
async function collabMembership(db, factoryId, userId) {
  const row = await db
    .prepare(
      `SELECT f.*, m.role,
              (SELECT COUNT(*) FROM collab_members cm WHERE cm.factory_id = f.id) AS member_count,
              (SELECT COUNT(*) FROM collab_plans cp WHERE cp.factory_id = f.id) AS plan_count
       FROM collab_factories f JOIN collab_members m ON m.factory_id = f.id
       WHERE f.id = ? AND m.user_id = ?`,
    )
    .bind(factoryId, userId)
    .first();
  return row || null;
}

async function collabMembersList(db, factoryId) {
  // Avatar Discord si les colonnes existent (migration 0002), sinon sans.
  for (const sql of [
    `SELECT m.user_id, m.role, m.joined_at, u.username, u.discord_id, u.discord_avatar
     FROM collab_members m JOIN users u ON u.id = m.user_id
     WHERE m.factory_id = ? ORDER BY m.joined_at ASC`,
    `SELECT m.user_id, m.role, m.joined_at, u.username, NULL AS discord_id, NULL AS discord_avatar
     FROM collab_members m JOIN users u ON u.id = m.user_id
     WHERE m.factory_id = ? ORDER BY m.joined_at ASC`,
  ]) {
    try {
      const { results } = await db.prepare(sql).bind(factoryId).all();
      return (results || []).map((r) => ({
        userId: r.user_id, username: r.username, role: r.role, joinedAt: r.joined_at,
        avatarUrl: r.discord_id ? discordAvatarUrl(r.discord_id, r.discord_avatar) : null,
      }));
    } catch (e) {
      if (collabNotReady(e)) throw e;
      /* colonnes Discord absentes : requête suivante */
    }
  }
  return [];
}

async function collabFactoryDetail(db, factoryRow) {
  const members = await collabMembersList(db, factoryRow.id);
  const { results } = await db
    .prepare('SELECT id, factory_id, name, author_id, author_name, updated_by, updated_by_name, revision, created_at, updated_at FROM collab_plans WHERE factory_id = ? ORDER BY updated_at DESC')
    .bind(factoryRow.id)
    .all();
  return {
    factory: factoryToJson(factoryRow),
    members,
    plans: (results || []).map((r) => collabPlanToJson(r, false)),
  };
}

async function handleListFactories(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  try {
    const { results } = await db
      .prepare(
        `SELECT f.*, m.role,
                (SELECT COUNT(*) FROM collab_members cm WHERE cm.factory_id = f.id) AS member_count,
                (SELECT COUNT(*) FROM collab_plans cp WHERE cp.factory_id = f.id) AS plan_count
         FROM collab_factories f JOIN collab_members m ON m.factory_id = f.id
         WHERE m.user_id = ? ORDER BY f.updated_at DESC`,
      )
      .bind(auth.user.id)
      .all();
    return json({ available: true, factories: (results || []).map((r) => factoryToJson(r)) });
  } catch (e) {
    if (collabNotReady(e)) return json({ available: false, factories: [] });
    throw e;
  }
}

async function handleCreateFactory(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (reviewRateLimited('collab-create:' + auth.user.id, 20, 60 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_COLLAB);
  if (response) return response;
  const name = validFactoryName(body.name);
  if (!name) return error('INVALID_FACTORY_NAME', 400);
  const platform = body.platform === 'pc' ? 'pc' : body.platform === 'ps5' ? 'ps5' : null;
  if (!platform) return error('INVALID_PLATFORM', 400);
  try {
    const owned = await db.prepare('SELECT COUNT(*) AS c FROM collab_factories WHERE owner_id = ?')
      .bind(auth.user.id).first();
    if (owned && owned.c >= COLLAB_MAX_CREATED) return error('FACTORY_LIMIT', 409);
    const joined = await db.prepare('SELECT COUNT(*) AS c FROM collab_members WHERE user_id = ?')
      .bind(auth.user.id).first();
    if (joined && joined.c >= COLLAB_MAX_JOINED) return error('FACTORY_LIMIT', 409);
    const progress = sanitizeCollabProgress(body.progress);
    const id = crypto.randomUUID();
    const now = Date.now();
    let inviteCode = null;
    for (let attempt = 0; attempt < 5 && !inviteCode; attempt++) {
      const candidate = newInviteCode();
      try {
        await db
          .prepare('INSERT INTO collab_factories (id, name, platform, max_members, invite_code, owner_id, progress_data, progress_revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, ?)')
          .bind(id, name, platform, COLLAB_PLATFORMS[platform], candidate, auth.user.id, JSON.stringify(progress), now, now)
          .run();
        inviteCode = candidate;
      } catch (e) {
        if (!/UNIQUE/i.test(String(e && e.message))) throw e;
        /* collision de code (rarissime) : on retire un code */
      }
    }
    if (!inviteCode) return error('INTERNAL', 500);
    await db.prepare('INSERT INTO collab_members (factory_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)')
      .bind(id, auth.user.id, 'admin', now).run();
    const row = await collabMembership(db, id, auth.user.id);
    return json(await collabFactoryDetail(db, row), 201);
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleJoinFactory(db, request) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (reviewRateLimited('collab-join:' + auth.user.id, 10, 10 * 60 * 1000) ||
      reviewRateLimited('collab-join-ip:' + clientIp(request), 30, 10 * 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const { body, response } = await readJson(request, LIMIT_COLLAB);
  if (response) return response;
  const code = normalizeInviteCode(body.code);
  if (!code) return error('INVALID_CODE', 400);
  try {
    const factory = await db.prepare('SELECT * FROM collab_factories WHERE invite_code = ?').bind(code).first();
    if (!factory) return error('INVALID_CODE', 404);
    const existing = await collabMembership(db, factory.id, auth.user.id);
    const incoming = sanitizeCollabProgress(body.progress);
    if (!existing) {
      const count = await db.prepare('SELECT COUNT(*) AS c FROM collab_members WHERE factory_id = ?')
        .bind(factory.id).first();
      if (count && count.c >= factory.max_members) return error('FACTORY_FULL', 409);
      const joined = await db.prepare('SELECT COUNT(*) AS c FROM collab_members WHERE user_id = ?')
        .bind(auth.user.id).first();
      if (joined && joined.c >= COLLAB_MAX_JOINED) return error('FACTORY_LIMIT', 409);
      await db.prepare('INSERT INTO collab_members (factory_id, user_id, role, joined_at) VALUES (?, ?, ?, ?)')
        .bind(factory.id, auth.user.id, 'member', Date.now()).run();
    }
    // Fusion sans perte : les coches du nouvel arrivant rejoignent
    // la progression de l'usine (et inversement via la réponse).
    const merged = mergeCollabProgress(parseCollabProgress(factory.progress_data), incoming);
    if (JSON.stringify(merged) !== JSON.stringify(parseCollabProgress(factory.progress_data))) {
      await db.prepare('UPDATE collab_factories SET progress_data = ?, progress_revision = progress_revision + 1, updated_at = ? WHERE id = ?')
        .bind(JSON.stringify(merged), Date.now(), factory.id).run();
    }
    const row = await collabMembership(db, factory.id, auth.user.id);
    const detail = await collabFactoryDetail(db, row);
    detail.alreadyMember = !!existing;
    return json(detail, existing ? 200 : 201);
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleGetFactory(db, request, factoryId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    return json(await collabFactoryDetail(db, row));
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleDeleteFactory(db, request, factoryId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    if (row.role !== 'admin') return error('FORBIDDEN', 403);
    await db.prepare('DELETE FROM collab_messages WHERE factory_id = ?').bind(factoryId).run();
    await db.prepare('DELETE FROM collab_plans WHERE factory_id = ?').bind(factoryId).run();
    await db.prepare('DELETE FROM collab_members WHERE factory_id = ?').bind(factoryId).run();
    await db.prepare('DELETE FROM collab_factories WHERE id = ?').bind(factoryId).run();
    return json({ ok: true });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleRegenerateCode(db, request, factoryId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    if (row.role !== 'admin') return error('FORBIDDEN', 403);
    for (let attempt = 0; attempt < 5; attempt++) {
      const candidate = newInviteCode();
      try {
        await db.prepare('UPDATE collab_factories SET invite_code = ?, updated_at = ? WHERE id = ?')
          .bind(candidate, Date.now(), factoryId).run();
        return json({ inviteCode: candidate });
      } catch (e) {
        if (!/UNIQUE/i.test(String(e && e.message))) throw e;
      }
    }
    return error('INTERNAL', 500);
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleKickMember(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const factoryId = decodeURIComponent(match[1]);
  const targetId = decodeURIComponent(match[2]);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    if (row.role !== 'admin') return error('FORBIDDEN', 403);
    if (targetId === auth.user.id || targetId === row.owner_id) return error('CANNOT_KICK_ADMIN', 400);
    const result = await db.prepare('DELETE FROM collab_members WHERE factory_id = ? AND user_id = ?')
      .bind(factoryId, targetId).run();
    if (!result.meta || result.meta.changes === 0) return error('NOT_FOUND', 404);
    return json({ ok: true });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleLeaveFactory(db, request, factoryId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    if (row.role === 'admin') return error('ADMIN_CANNOT_LEAVE', 400);
    await db.prepare('DELETE FROM collab_members WHERE factory_id = ? AND user_id = ?')
      .bind(factoryId, auth.user.id).run();
    return json({ ok: true });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handlePutFactoryProgress(db, request, factoryId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_COLLAB);
  if (response) return response;
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    const incoming = sanitizeCollabProgress(body.progress);
    const current = parseCollabProgress(row.progress_data);
    const baseRevision = parseInt(body.baseRevision, 10);
    // Révision à jour : l'état envoyé fait foi (décocher marche).
    // Révision périmée (un pote a coché entre-temps) : union sans perte.
    const next = baseRevision === row.progress_revision
      ? incoming
      : mergeCollabProgress(current, incoming);
    const now = Date.now();
    await db.prepare('UPDATE collab_factories SET progress_data = ?, progress_revision = progress_revision + 1, updated_at = ? WHERE id = ?')
      .bind(JSON.stringify(next), now, factoryId).run();
    return json({ progress: next, progressRevision: row.progress_revision + 1, merged: baseRevision !== row.progress_revision });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleCreateCollabPlan(db, request, factoryId) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const { body, response } = await readJson(request, LIMIT_PLAN);
  if (response) return response;
  const name = validPlanName(body.name);
  if (!name || body.data === undefined || body.data === null) return error('INVALID_PLAN', 400);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    const count = await db.prepare('SELECT COUNT(*) AS c FROM collab_plans WHERE factory_id = ?')
      .bind(factoryId).first();
    if (count && count.c >= COLLAB_MAX_PLANS) return error('PLAN_LIMIT', 409);
    const id = crypto.randomUUID();
    const now = Date.now();
    await db
      .prepare('INSERT INTO collab_plans (id, factory_id, name, data, author_id, author_name, updated_by, updated_by_name, revision, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)')
      .bind(id, factoryId, name, JSON.stringify(body.data), auth.user.id, auth.user.username, auth.user.id, auth.user.username, now, now)
      .run();
    await db.prepare('UPDATE collab_factories SET updated_at = ? WHERE id = ?').bind(now, factoryId).run();
    const plan = await db.prepare('SELECT * FROM collab_plans WHERE id = ?').bind(id).first();
    return json({ plan: collabPlanToJson(plan, true) }, 201);
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleGetCollabPlan(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const factoryId = decodeURIComponent(match[1]);
  const planId = decodeURIComponent(match[2]);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    const plan = await db.prepare('SELECT * FROM collab_plans WHERE id = ? AND factory_id = ?')
      .bind(planId, factoryId).first();
    if (!plan) return error('NOT_FOUND', 404);
    return json({ plan: collabPlanToJson(plan, true), factory: factoryToJson(row) });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleUpdateCollabPlan(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const factoryId = decodeURIComponent(match[1]);
  const planId = decodeURIComponent(match[2]);
  const { body, response } = await readJson(request, LIMIT_PLAN);
  if (response) return response;
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    const existing = await db.prepare('SELECT * FROM collab_plans WHERE id = ? AND factory_id = ?')
      .bind(planId, factoryId).first();
    if (!existing) return error('NOT_FOUND', 404);
    let name = existing.name;
    if (body.name !== undefined) {
      name = validPlanName(body.name);
      if (!name) return error('INVALID_PLAN', 400);
    }
    let dataText = existing.data;
    if (body.data !== undefined) {
      if (body.data === null) return error('INVALID_PLAN', 400);
      dataText = JSON.stringify(body.data);
    }
    const baseRevision = parseInt(body.baseRevision, 10);
    if (!Number.isInteger(baseRevision)) return error('REVISION_REQUIRED', 400);
    const now = Date.now();
    // Écriture conditionnée à la révision : si un pote a sauvegardé
    // entre-temps, changes = 0 et on renvoie sa version (409).
    const result = await db
      .prepare('UPDATE collab_plans SET name = ?, data = ?, updated_by = ?, updated_by_name = ?, revision = revision + 1, updated_at = ? WHERE id = ? AND factory_id = ? AND revision = ?')
      .bind(name, dataText, auth.user.id, auth.user.username, now, planId, factoryId, baseRevision)
      .run();
    if (!result.meta || result.meta.changes === 0) {
      const current = await db.prepare('SELECT * FROM collab_plans WHERE id = ? AND factory_id = ?')
        .bind(planId, factoryId).first();
      return error('PLAN_CONFLICT', 409, { plan: current ? collabPlanToJson(current, false) : null });
    }
    await db.prepare('UPDATE collab_factories SET updated_at = ? WHERE id = ?').bind(now, factoryId).run();
    const plan = await db.prepare('SELECT * FROM collab_plans WHERE id = ?').bind(planId).first();
    return json({ plan: collabPlanToJson(plan, true) });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleDeleteCollabPlan(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const factoryId = decodeURIComponent(match[1]);
  const planId = decodeURIComponent(match[2]);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    const plan = await db.prepare('SELECT * FROM collab_plans WHERE id = ? AND factory_id = ?')
      .bind(planId, factoryId).first();
    if (!plan) return error('NOT_FOUND', 404);
    // Suppression : l'auteur du plan ou l'admin de l'usine.
    if (plan.author_id !== auth.user.id && row.role !== 'admin') return error('FORBIDDEN', 403);
    await db.prepare('DELETE FROM collab_messages WHERE plan_id = ?').bind(planId).run();
    await db.prepare('DELETE FROM collab_plans WHERE id = ? AND factory_id = ?').bind(planId, factoryId).run();
    return json({ ok: true });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

function collabMessageToJson(row, viewerId) {
  return {
    id: row.id, planId: row.plan_id, body: row.body,
    authorId: row.author_id, authorName: row.author_name,
    createdAt: row.created_at, mine: row.author_id === viewerId,
  };
}

async function handleListMessages(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const factoryId = decodeURIComponent(match[1]);
  const planId = decodeURIComponent(match[2]);
  const url = new URL(request.url);
  const limit = Math.min(100, Math.max(1, parseInt(url.searchParams.get('limit'), 10) || 50));
  const before = parseInt(url.searchParams.get('before'), 10);
  const after = parseInt(url.searchParams.get('after'), 10);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    const plan = await db.prepare('SELECT id FROM collab_plans WHERE id = ? AND factory_id = ?')
      .bind(planId, factoryId).first();
    if (!plan) return error('NOT_FOUND', 404);
    let results;
    if (Number.isInteger(after)) {
      // Rafraîchissement : seulement les messages plus récents.
      const res = await db
        .prepare('SELECT * FROM collab_messages WHERE plan_id = ? AND created_at > ? ORDER BY created_at ASC, id ASC LIMIT ?')
        .bind(planId, after, limit).all();
      results = res.results || [];
      return json({ messages: results.map((r) => collabMessageToJson(r, auth.user.id)), hasMore: false });
    }
    if (Number.isInteger(before)) {
      const res = await db
        .prepare('SELECT * FROM collab_messages WHERE plan_id = ? AND created_at < ? ORDER BY created_at DESC, id DESC LIMIT ?')
        .bind(planId, before, limit + 1).all();
      results = res.results || [];
    } else {
      const res = await db
        .prepare('SELECT * FROM collab_messages WHERE plan_id = ? ORDER BY created_at DESC, id DESC LIMIT ?')
        .bind(planId, limit + 1).all();
      results = res.results || [];
    }
    const hasMore = results.length > limit;
    const page = results.slice(0, limit).reverse();
    return json({ messages: page.map((r) => collabMessageToJson(r, auth.user.id)), hasMore });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handlePostMessage(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  if (reviewRateLimited('collab-msg:' + auth.user.id, 15, 60 * 1000)) {
    return error('RATE_LIMITED', 429);
  }
  const factoryId = decodeURIComponent(match[1]);
  const planId = decodeURIComponent(match[2]);
  const { body, response } = await readJson(request, LIMIT_COLLAB);
  if (response) return response;
  const text = typeof body.body === 'string'
    ? body.body.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    : '';
  if (!text) return error('INVALID_MESSAGE', 400);
  if (text.length > COLLAB_MSG_MAX_LEN) return error('MESSAGE_TOO_LONG', 400);
  if (/(.)\1{20,}/.test(text)) return error('MESSAGE_SPAM', 400);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    const plan = await db.prepare('SELECT id FROM collab_plans WHERE id = ? AND factory_id = ?')
      .bind(planId, factoryId).first();
    if (!plan) return error('NOT_FOUND', 404);
    const id = crypto.randomUUID();
    const now = Date.now();
    await db
      .prepare('INSERT INTO collab_messages (id, factory_id, plan_id, author_id, author_name, body, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .bind(id, factoryId, planId, auth.user.id, auth.user.username, text, now)
      .run();
    // Plafond : seuls les 500 derniers messages du plan sont conservés.
    await db
      .prepare('DELETE FROM collab_messages WHERE plan_id = ? AND id IN (SELECT id FROM collab_messages WHERE plan_id = ? ORDER BY created_at DESC, id DESC LIMIT -1 OFFSET ?)')
      .bind(planId, planId, COLLAB_MAX_MESSAGES)
      .run();
    const msg = await db.prepare('SELECT * FROM collab_messages WHERE id = ?').bind(id).first();
    return json({ message: collabMessageToJson(msg, auth.user.id) }, 201);
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

async function handleDeleteMessage(db, request, _param, _env, _ctx, match) {
  const auth = await authenticate(db, request);
  if (!auth) return error('UNAUTHORIZED', 401);
  const factoryId = decodeURIComponent(match[1]);
  const planId = decodeURIComponent(match[2]);
  const messageId = decodeURIComponent(match[3]);
  try {
    const row = await collabMembership(db, factoryId, auth.user.id);
    if (!row) return error('NOT_FOUND', 404);
    const msg = await db.prepare('SELECT * FROM collab_messages WHERE id = ? AND plan_id = ? AND factory_id = ?')
      .bind(messageId, planId, factoryId).first();
    if (!msg) return error('NOT_FOUND', 404);
    // Son propre message, ou n'importe lequel pour l'admin.
    if (msg.author_id !== auth.user.id && row.role !== 'admin') return error('FORBIDDEN', 403);
    await db.prepare('DELETE FROM collab_messages WHERE id = ?').bind(messageId).run();
    return json({ ok: true });
  } catch (e) {
    if (collabNotReady(e)) return error('COLLAB_NOT_READY', 503);
    throw e;
  }
}

// ------------------------------------------------------------
// Routeur principal (appelé par [[path]].js)
// ------------------------------------------------------------

const ROUTES = [
  { method: 'GET', pattern: /^\/api\/news$/, handler: handleNewsRoute },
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
  { method: 'GET', pattern: /^\/api\/auth\/discord\/start$/, handler: handleDiscordStart },
  { method: 'GET', pattern: /^\/api\/auth\/discord\/callback$/, handler: handleDiscordCallback },
  { method: 'GET', pattern: /^\/api\/reviews$/, handler: handleListReviews },
  { method: 'POST', pattern: /^\/api\/reviews$/, handler: handleUpsertReview },
  { method: 'PUT', pattern: /^\/api\/reviews$/, handler: handleUpsertReview },
  { method: 'DELETE', pattern: /^\/api\/reviews$/, handler: handleDeleteReview },
  { method: 'DELETE', pattern: /^\/api\/reviews\/([\w-]{1,64})$/, handler: handleDeleteReview },
  { method: 'POST', pattern: /^\/api\/reviews\/([\w-]{1,64})\/report$/, handler: handleReportReview },
  { method: 'POST', pattern: /^\/api\/reviews\/([\w-]{1,64})\/restore$/, handler: handleRestoreReview },
  { method: 'GET', pattern: /^\/api\/collab\/factories$/, handler: handleListFactories },
  { method: 'POST', pattern: /^\/api\/collab\/factories$/, handler: handleCreateFactory },
  { method: 'POST', pattern: /^\/api\/collab\/join$/, handler: handleJoinFactory },
  { method: 'GET', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})$/, handler: handleGetFactory },
  { method: 'DELETE', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})$/, handler: handleDeleteFactory },
  { method: 'POST', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/regenerate-code$/, handler: handleRegenerateCode },
  { method: 'POST', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/leave$/, handler: handleLeaveFactory },
  { method: 'DELETE', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/members\/([\w-]{1,64})$/, handler: handleKickMember },
  { method: 'PUT', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/progress$/, handler: handlePutFactoryProgress },
  { method: 'POST', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/plans$/, handler: handleCreateCollabPlan },
  { method: 'GET', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/plans\/([\w-]{1,64})$/, handler: handleGetCollabPlan },
  { method: 'PUT', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/plans\/([\w-]{1,64})$/, handler: handleUpdateCollabPlan },
  { method: 'DELETE', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/plans\/([\w-]{1,64})$/, handler: handleDeleteCollabPlan },
  { method: 'GET', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/plans\/([\w-]{1,64})\/messages$/, handler: handleListMessages },
  { method: 'POST', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/plans\/([\w-]{1,64})\/messages$/, handler: handlePostMessage },
  { method: 'DELETE', pattern: /^\/api\/collab\/factories\/([\w-]{1,64})\/plans\/([\w-]{1,64})\/messages\/([\w-]{1,64})$/, handler: handleDeleteMessage },
];

// Actualités Steam : publiques, sans compte et sans base de données.
// ctx (contexte Pages) sert au cache en arrière-plan (waitUntil).
async function handleNewsRoute(db, request, _param, env, ctx) {
  return handleNews(request, env, ctx);
}

export async function handleRequest(request, env, ctx) {
  const url = new URL(request.url);
  const path = url.pathname.length > 1 ? url.pathname.replace(/\/+$/, '') : url.pathname;
  // Les actualités fonctionnent même si D1 n'est pas configurée.
  if ((!env || !env.DB) && path !== '/api/news') return error('DB_NOT_CONFIGURED', 500);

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
    return await route.handler(env && env.DB, request, match && match[1] ? decodeURIComponent(match[1]) : undefined, env, ctx, match);
  } catch (e) {
    console.error('API error:', e);
    return error('INTERNAL', 500);
  }
}
