// Tests de l'API avec une base D1 simulée en mémoire.
// Lancer :  node tests/api.test.mjs
// Aucune dépendance, aucun réseau.

import { handleRequest } from '../functions/api/_lib.js';

// ------------------------------------------------------------
// Mock D1 minimal : comprend uniquement les requêtes SQL
// utilisées par functions/api/_lib.js (prepare/bind/first/run/all).
// ------------------------------------------------------------
function createMockDb() {
  const db = { users: [], sessions: [], plans: [], user_state: [] };

  function execute(sqlRaw, args) {
    const sql = sqlRaw.replace(/\s+/g, ' ').trim();
    const done = (changes = 1) => ({ meta: { changes }, success: true });

    if (sql.startsWith('INSERT INTO users')) {
      const withHandle = sql.includes('discord_handle');
      const [id, username, username_lower, pin_hash, pin_salt, pin_iterations, failed_attempts, locked_until, created_at,
        discord_id, discord_username, discord_avatar] = args;
      const discord_handle = withHandle ? args[12] : null;
      const pin_set = withHandle ? args[13] : args[12];
      if (db.users.some((u) => u.username_lower === username_lower)) {
        throw new Error('UNIQUE constraint failed: users.username_lower');
      }
      if (discord_id && db.users.some((u) => u.discord_id === discord_id)) {
        throw new Error('UNIQUE constraint failed: users.discord_id');
      }
      db.users.push({ id, username, username_lower, pin_hash, pin_salt, pin_iterations, failed_attempts, locked_until, created_at,
        discord_id: discord_id ?? null, discord_username: discord_username ?? null,
        discord_avatar: discord_avatar ?? null, discord_handle: discord_handle ?? null, pin_set: pin_set ?? 1 });
      return done();
    }
    if (sql.startsWith('SELECT discord_id, discord_username, discord_avatar')) {
      const u = db.users.find((x) => x.id === args[0]);
      return u ? { discord_id: u.discord_id ?? null, discord_username: u.discord_username ?? null, discord_avatar: u.discord_avatar ?? null, discord_handle: u.discord_handle ?? null, pin_set: u.pin_set ?? 1 } : null;
    }
    if (sql.startsWith('SELECT * FROM users WHERE discord_id')) {
      return db.users.find((x) => x.discord_id === args[0]) || null;
    }
    if (sql.startsWith('UPDATE users SET discord_id')) {
      const withHandle = sql.includes('discord_handle');
      const u = db.users.find((x) => x.id === args[withHandle ? 4 : 3]);
      if (u) { u.discord_id = args[0]; u.discord_username = args[1]; u.discord_avatar = args[2]; if (withHandle) u.discord_handle = args[3]; }
      return done(u ? 1 : 0);
    }
    if (sql.startsWith('UPDATE users SET discord_username')) {
      const withHandle = sql.includes('discord_handle');
      const u = db.users.find((x) => x.id === args[withHandle ? 3 : 2]);
      if (u) { u.discord_username = args[0]; u.discord_avatar = args[1]; if (withHandle) u.discord_handle = args[2]; }
      return done(u ? 1 : 0);
    }
    if (sql.startsWith('SELECT id FROM users WHERE username_lower')) {
      const u = db.users.find((x) => x.username_lower === args[0]);
      return u ? { id: u.id } : null;
    }
    if (sql.startsWith('SELECT * FROM users WHERE username_lower')) {
      return db.users.find((x) => x.username_lower === args[0]) || null;
    }
    if (sql.startsWith('UPDATE users SET failed_attempts')) {
      const u = db.users.find((x) => x.id === args[2]);
      if (u) { u.failed_attempts = args[0]; u.locked_until = args[1]; }
      return done(u ? 1 : 0);
    }
    if (sql.startsWith('UPDATE users SET pin_hash')) {
      const u = db.users.find((x) => x.id === args[3]);
      if (u) { u.pin_hash = args[0]; u.pin_salt = args[1]; u.pin_iterations = args[2]; if (sql.includes('pin_set = 1')) u.pin_set = 1; }
      return done(u ? 1 : 0);
    }
    if (sql.startsWith('DELETE FROM users')) {
      const before = db.users.length;
      db.users = db.users.filter((x) => x.id !== args[0]);
      return done(before - db.users.length);
    }

    if (sql.startsWith('INSERT INTO sessions')) {
      db.sessions.push({ token_hash: args[0], user_id: args[1], expires_at: args[2] });
      return done();
    }
    if (sql.includes('FROM sessions s JOIN users u')) {
      const s = db.sessions.find((x) => x.token_hash === args[0]);
      if (!s) return null;
      const u = db.users.find((x) => x.id === s.user_id);
      if (!u) return null;
      return { ...u, expires_at: s.expires_at };
    }
    if (sql.startsWith('DELETE FROM sessions WHERE user_id = ? AND expires_at')) {
      const before = db.sessions.length;
      db.sessions = db.sessions.filter((x) => !(x.user_id === args[0] && x.expires_at < args[1]));
      return done(before - db.sessions.length);
    }
    if (sql.startsWith('DELETE FROM sessions WHERE user_id = ? AND token_hash !=')) {
      const before = db.sessions.length;
      db.sessions = db.sessions.filter((x) => !(x.user_id === args[0] && x.token_hash !== args[1]));
      return done(before - db.sessions.length);
    }
    if (sql.startsWith('DELETE FROM sessions WHERE token_hash')) {
      const before = db.sessions.length;
      db.sessions = db.sessions.filter((x) => x.token_hash !== args[0]);
      return done(before - db.sessions.length);
    }
    if (sql.startsWith('DELETE FROM sessions WHERE user_id')) {
      const before = db.sessions.length;
      db.sessions = db.sessions.filter((x) => x.user_id !== args[0]);
      return done(before - db.sessions.length);
    }

    if (sql.startsWith('SELECT COUNT(*) AS c FROM plans')) {
      return { c: db.plans.filter((p) => p.user_id === args[0]).length };
    }
    if (sql.startsWith('INSERT INTO plans')) {
      db.plans.push({ id: args[0], user_id: args[1], name: args[2], data: args[3], updated_at: args[4] });
      return done();
    }
    if (sql.startsWith('SELECT id, name, data, updated_at FROM plans WHERE user_id')) {
      return db.plans
        .filter((p) => p.user_id === args[0])
        .sort((a, b) => b.updated_at - a.updated_at)
        .map(({ id, name, data, updated_at }) => ({ id, name, data, updated_at }));
    }
    if (sql.startsWith('SELECT id, name, data, updated_at FROM plans WHERE id')) {
      const p = db.plans.find((x) => x.id === args[0] && x.user_id === args[1]);
      return p ? { id: p.id, name: p.name, data: p.data, updated_at: p.updated_at } : null;
    }
    if (sql.startsWith('UPDATE plans')) {
      const p = db.plans.find((x) => x.id === args[3] && x.user_id === args[4]);
      if (p) { p.name = args[0]; p.data = args[1]; p.updated_at = args[2]; }
      return done(p ? 1 : 0);
    }
    if (sql.startsWith('DELETE FROM plans WHERE id')) {
      const before = db.plans.length;
      db.plans = db.plans.filter((x) => !(x.id === args[0] && x.user_id === args[1]));
      return done(before - db.plans.length);
    }
    if (sql.startsWith('DELETE FROM plans WHERE user_id')) {
      const before = db.plans.length;
      db.plans = db.plans.filter((x) => x.user_id !== args[0]);
      return done(before - db.plans.length);
    }

    if (sql.startsWith('SELECT data, updated_at FROM user_state')) {
      const row = db.user_state.find((x) => x.user_id === args[0]);
      return row ? { data: row.data, updated_at: row.updated_at } : null;
    }
    if (sql.startsWith('INSERT INTO user_state')) {
      const existing = db.user_state.find((x) => x.user_id === args[0]);
      if (existing) { existing.data = args[1]; existing.updated_at = args[2]; }
      else db.user_state.push({ user_id: args[0], data: args[1], updated_at: args[2] });
      return done();
    }
    if (sql.startsWith('DELETE FROM review_reports') || sql.startsWith('DELETE FROM reviews')) {
      return done(0);
    }
    if (sql.startsWith('DELETE FROM user_state')) {
      const before = db.user_state.length;
      db.user_state = db.user_state.filter((x) => x.user_id !== args[0]);
      return done(before - db.user_state.length);
    }

    throw new Error('Mock D1: requête non gérée : ' + sql);
  }

  db.prepare = (sql) => ({
    bind: (...args) => ({
      first: async () => execute(sql, args),
      run: async () => execute(sql, args),
      all: async () => ({ results: execute(sql, args) }),
    }),
  });
  return db;
}

// ------------------------------------------------------------
// Harnais de test
// ------------------------------------------------------------
let passed = 0;
let failed = 0;
function check(label, condition, extra = '') {
  if (condition) {
    passed++;
    console.log('  ok  ' + label);
  } else {
    failed++;
    console.log('FAIL  ' + label + (extra ? ' — ' + extra : ''));
  }
}

const db = createMockDb();
const env = { DB: db };

async function call(method, path, { body, rawBody, cookie } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  let payload;
  if (rawBody !== undefined) payload = rawBody;
  else if (body !== undefined) {
    payload = JSON.stringify(body);
    headers['Content-Type'] = 'application/json';
  }
  const res = await handleRequest(
    new Request('https://exemple.pages.dev' + path, { method, headers, body: payload }),
    env,
  );
  const data = await res.json().catch(() => null);
  const setCookie = res.headers.get('set-cookie') || '';
  return { status: res.status, data, setCookie, cookie: setCookie.split(';')[0] || null };
}

async function main() {
  console.log('Inscription');
  let r = await call('POST', '/api/register', { body: { username: 'QuentinTest', pin: '123456' } });
  check('PIN trop simple 123456 refusé', r.status === 400 && r.data.error === 'INVALID_PIN');
  r = await call('POST', '/api/register', { body: { username: 'QuentinTest', pin: '0000' } });
  check('PIN 0000 refusé', r.status === 400 && r.data.error === 'INVALID_PIN');
  r = await call('POST', '/api/register', { body: { username: 'QuentinTest', pin: '121212' } });
  check('PIN répété 121212 refusé', r.status === 400 && r.data.error === 'INVALID_PIN');
  r = await call('POST', '/api/register', { body: { username: 'ab', pin: '4815' } });
  check('pseudo trop court refusé', r.status === 400 && r.data.error === 'INVALID_USERNAME');

  r = await call('POST', '/api/register', { body: { username: 'QuentinTest', pin: '4815' } });
  check('inscription OK (201)', r.status === 201 && r.data.user.username === 'QuentinTest');
  check('cookie httpOnly + Secure + SameSite=Lax',
    /HttpOnly/.test(r.setCookie) && /Secure/.test(r.setCookie) && /SameSite=Lax/.test(r.setCookie));
  const cookieA = r.cookie;
  const userId = r.data.user.id;
  check('le PIN n\'est pas stocké en clair',
    db.users[0].pin_hash !== '4815' && db.users[0].pin_salt.length === 32 && db.users[0].pin_iterations === 50000);
  check('le token de session n\'est pas stocké en clair',
    !db.sessions.some((s) => cookieA.includes(s.token_hash)));

  r = await call('POST', '/api/register', { body: { username: 'quentintest', pin: '9264' } });
  check('pseudo déjà pris (casse différente)', r.status === 409 && r.data.error === 'USERNAME_TAKEN');

  console.log('Session / me / logout');
  r = await call('GET', '/api/me', { cookie: cookieA });
  check('me connecté', r.status === 200 && r.data.user.username === 'QuentinTest');
  r = await call('GET', '/api/me');
  check('me sans cookie = 401', r.status === 401 && r.data.error === 'UNAUTHORIZED');
  r = await call('POST', '/api/logout', { cookie: cookieA });
  check('logout OK', r.status === 200);
  r = await call('GET', '/api/me', { cookie: cookieA });
  check('me après logout = 401', r.status === 401);

  console.log('Connexion');
  r = await call('POST', '/api/login', { body: { username: 'Personne', pin: '4815' } });
  check('login pseudo inconnu = INVALID_CREDENTIALS', r.status === 401 && r.data.error === 'INVALID_CREDENTIALS');
  r = await call('POST', '/api/login', { body: { username: 'QuentinTest', pin: '4816' } });
  check('login mauvais PIN', r.status === 401 && r.data.attemptsRemaining === 4);
  r = await call('POST', '/api/login', { body: { username: 'quentintest', pin: '4815' } });
  check('login OK (casse indifférente)', r.status === 200 && !!r.cookie);
  const session1 = r.cookie;
  r = await call('POST', '/api/login', { body: { username: 'QuentinTest', pin: '4815' } });
  const session2 = r.cookie;
  check('deuxième session OK', r.status === 200 && session2 !== session1);

  console.log('Verrouillage après 5 échecs');
  await call('POST', '/api/register', { body: { username: 'Verrou', pin: '7391' } });
  for (let i = 1; i <= 4; i++) {
    r = await call('POST', '/api/login', { body: { username: 'Verrou', pin: '7392' } });
    check(`échec ${i}/5 = INVALID_CREDENTIALS`, r.status === 401);
  }
  r = await call('POST', '/api/login', { body: { username: 'Verrou', pin: '7392' } });
  check('5e échec = LOCKED', r.status === 423 && r.data.error === 'LOCKED' && r.data.retryAfterSeconds > 0);
  r = await call('POST', '/api/login', { body: { username: 'Verrou', pin: '7391' } });
  check('bon PIN pendant le verrouillage = LOCKED', r.status === 423);
  // On simule la fin des 15 minutes.
  db.users.find((u) => u.username === 'Verrou').locked_until = Date.now() - 1;
  r = await call('POST', '/api/login', { body: { username: 'Verrou', pin: '7391' } });
  check('login OK après expiration du verrouillage', r.status === 200);

  console.log('Plans');
  r = await call('GET', '/api/plans');
  check('plans sans session = 401', r.status === 401);
  r = await call('POST', '/api/plans', { cookie: session1, body: { name: 'Usine fer', data: { items: { fer: 120 } } } });
  check('création plan (201)', r.status === 201 && r.data.plan.name === 'Usine fer');
  const planId = r.data.plan.id;
  r = await call('POST', '/api/plans', { cookie: session1, body: { name: '', data: {} } });
  check('plan sans nom refusé', r.status === 400 && r.data.error === 'INVALID_PLAN');
  r = await call('GET', '/api/plans', { cookie: session1 });
  check('liste des plans', r.status === 200 && r.data.plans.length === 1 && r.data.plans[0].data.items.fer === 120);
  r = await call('PUT', `/api/plans/${planId}`, { cookie: session1, body: { name: 'Usine fer v2', data: { items: { fer: 240 } } } });
  check('modification plan', r.status === 200 && r.data.plan.name === 'Usine fer v2' && r.data.plan.data.items.fer === 240);

  r = await call('POST', '/api/register', { body: { username: 'AutreJoueur', pin: '6042' } });
  const autreCookie = r.cookie;
  r = await call('GET', '/api/plans', { cookie: autreCookie });
  check('les plans des autres sont invisibles', r.status === 200 && r.data.plans.length === 0);
  r = await call('PUT', `/api/plans/${planId}`, { cookie: session1, body: { name: '  Mon usine à fer  ' } });
  check('renommer seul : nom nettoyé, données préservées',
    r.status === 200 && r.data.plan.name === 'Mon usine à fer' && r.data.plan.data.items.fer === 240);
  r = await call('PUT', `/api/plans/${planId}`, { cookie: session1, body: { name: '   ' } });
  check('renommer avec un nom vide = 400', r.status === 400 && r.data.error === 'INVALID_PLAN');
  r = await call('PUT', `/api/plans/${planId}`, { cookie: session1, body: { name: 'x'.repeat(81) } });
  check('renommer avec un nom trop long = 400', r.status === 400 && r.data.error === 'INVALID_PLAN');
  r = await call('PUT', `/api/plans/${planId}`, { cookie: session1, body: { data: { items: { fer: 480 } } } });
  check('écraser sans nom garde le nom renommé',
    r.status === 200 && r.data.plan.name === 'Mon usine à fer' && r.data.plan.data.items.fer === 480);
  r = await call('PUT', `/api/plans/${planId}`, { cookie: autreCookie, body: { name: 'Volé' } });
  check('renommer le plan d\'autrui = 404', r.status === 404);
  r = await call('DELETE', `/api/plans/${planId}`, { cookie: autreCookie });
  check('supprimer le plan d\'autrui = 404', r.status === 404);

  // Limite de 50 plans : on remplit directement la fausse base.
  for (let i = db.plans.filter((p) => p.user_id === userId).length; i < 50; i++) {
    db.plans.push({ id: 'seed-' + i, user_id: userId, name: 'Seed ' + i, data: '{}', updated_at: Date.now() });
  }
  r = await call('POST', '/api/plans', { cookie: session1, body: { name: 'Un de trop', data: {} } });
  check('51e plan refusé (PLAN_LIMIT)', r.status === 409 && r.data.error === 'PLAN_LIMIT');
  db.plans = db.plans.filter((p) => !p.id.startsWith('seed-'));

  r = await call('DELETE', `/api/plans/${planId}`, { cookie: session1 });
  check('suppression plan', r.status === 200);
  r = await call('DELETE', `/api/plans/${planId}`, { cookie: session1 });
  check('re-suppression = 404', r.status === 404);

  console.log('État (state)');
  r = await call('GET', '/api/state', { cookie: session1 });
  check('state par défaut', r.status === 200 && r.data.state.tier === 0 && Array.isArray(r.data.state.altUnlocked));
  const state = { tier: 7, altUnlocked: ['recette-a'], achievements: ['premier-pas'], collectibles: { mercer: 3 } };
  r = await call('PUT', '/api/state', { cookie: session1, body: { state } });
  check('PUT state {state}', r.status === 200 && r.data.state.tier === 7);
  r = await call('GET', '/api/state', { cookie: session1 });
  check('GET state relit la valeur', r.status === 200 && r.data.state.collectibles.mercer === 3);
  r = await call('PUT', '/api/state', { cookie: session1, body: { ...state, tier: 8 } });
  check('PUT state objet direct accepté', r.status === 200 && r.data.state.tier === 8);
  r = await call('PUT', '/api/state', { cookie: session1, body: { state: 'pas un objet' } });
  check('state invalide refusé', r.status === 400 && r.data.error === 'INVALID_STATE');

  console.log('Changement de PIN');
  r = await call('POST', '/api/change-pin', { cookie: session1, body: { pin: '0001', newPin: '9264' } });
  check('change-pin mauvais PIN actuel', r.status === 401);
  r = await call('POST', '/api/change-pin', { cookie: session1, body: { pin: '4815', newPin: '1234' } });
  check('change-pin nouveau PIN trop simple', r.status === 400 && r.data.error === 'INVALID_PIN');
  r = await call('POST', '/api/change-pin', { cookie: session1, body: { pin: '4815', newPin: '9264' } });
  check('change-pin OK', r.status === 200);
  r = await call('GET', '/api/me', { cookie: session2 });
  check('autre session révoquée', r.status === 401);
  r = await call('GET', '/api/me', { cookie: session1 });
  check('session courante conservée', r.status === 200);
  r = await call('POST', '/api/login', { body: { username: 'QuentinTest', pin: '4815' } });
  check('ancien PIN refusé au login', r.status === 401);
  r = await call('POST', '/api/login', { body: { username: 'QuentinTest', pin: '9264' } });
  check('nouveau PIN accepté au login', r.status === 200);


  console.log('Discord OAuth');
  // Mock des endpoints Discord (aucun réseau réel).
  let mockDiscordUser = { id: '111222333444555666', username: 'profquentin', global_name: 'ProfQuentin', avatar: 'abc123' };
  const realFetch = globalThis.fetch;
  globalThis.fetch = async (url, opts = {}) => {
    const u = String(url);
    if (u.endsWith('/oauth2/token')) {
      const body = new URLSearchParams(opts.body);
      if (body.get('code') === 'bad-code') return new Response('{}', { status: 400 });
      return Response.json({ access_token: 'mock-token', token_type: 'Bearer' });
    }
    if (u.endsWith('/users/@me')) return Response.json(mockDiscordUser);
    throw new Error('fetch inattendu: ' + u);
  };
  const discordEnv = { DB: db, DISCORD_CLIENT_ID: '123456789', DISCORD_CLIENT_SECRET: 'secret-de-test' };
  async function callDiscord(path, { cookie, envOverride } = {}) {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    const res = await handleRequest(
      new Request('https://exemple.pages.dev' + path, { headers }),
      envOverride || discordEnv,
    );
    return {
      status: res.status,
      location: res.headers.get('location') || '',
      setCookie: res.headers.getSetCookie ? res.headers.getSetCookie() : [res.headers.get('set-cookie') || ''],
    };
  }
  // Env manquant -> erreur propre, pas de crash.
  let d = await callDiscord('/api/auth/discord/start', { envOverride: { DB: db } });
  check('discord sans env = redirect config', d.status === 302 && d.location.includes('discord_error=config'));
  // Start : redirect Discord + cookie state.
  d = await callDiscord('/api/auth/discord/start');
  const stateCookie = (d.setCookie.find((c) => c.startsWith('discord_state=')) || '').split(';')[0];
  const stateValue = stateCookie.split('=')[1];
  check('discord start redirige vers discord.com/oauth2/authorize',
    d.status === 302 && d.location.startsWith('https://discord.com/oauth2/authorize'));
  const authUrl = new URL(d.location);
  check('discord start scope identify + redirect_uri exacte',
    authUrl.searchParams.get('scope') === 'identify' &&
    authUrl.searchParams.get('redirect_uri') === 'https://exemple.pages.dev/api/auth/discord/callback' &&
    authUrl.searchParams.get('state') === stateValue);
  // State CSRF invalide.
  d = await callDiscord('/api/auth/discord/callback?code=ok&state=faux', { cookie: stateCookie });
  check('discord state CSRF invalide refusé', d.location.includes('discord_error=state'));
  // Refus utilisateur.
  d = await callDiscord('/api/auth/discord/callback?error=access_denied&state=' + stateValue, { cookie: stateCookie });
  check('discord refus utilisateur = denied', d.location.includes('discord_error=denied'));
  // Callback OK : création de compte + session.
  d = await callDiscord('/api/auth/discord/callback?code=ok&state=' + stateValue, { cookie: stateCookie });
  check('discord callback OK redirect discord=ok', d.location.includes('discord=ok'));
  const discordSession = (d.setCookie.find((c) => c.startsWith('session=')) || '').split(';')[0];
  check('discord session cookie créé', discordSession.length > 'session='.length);
  r = await call('GET', '/api/me', { cookie: discordSession });
  check('me discord : pseudo + discord + hasPin false',
    r.status === 200 && r.data.user.username === 'ProfQuentin' &&
    r.data.user.discord && r.data.user.discord.username === 'ProfQuentin' &&
    r.data.user.discord.avatarUrl.includes('cdn.discordapp.com/avatars/111222333444555666/abc123') &&
    r.data.user.hasPin === false);
  // Deuxième connexion Discord : même compte, pas de doublon.
  const usersBefore = db.users.length;
  d = await callDiscord('/api/auth/discord/start');
  const sc2 = (d.setCookie.find((c) => c.startsWith('discord_state=')) || '').split(';')[0];
  d = await callDiscord('/api/auth/discord/callback?code=ok&state=' + sc2.split('=')[1], { cookie: sc2 });
  check('discord reconnexion sans doublon', d.location.includes('discord=ok') && db.users.length === usersBefore);
  // Définir un PIN sur le compte Discord, puis login PIN.
  r = await call('POST', '/api/change-pin', { cookie: discordSession, body: { newPin: '7391' } });
  check('discord définir un PIN sans PIN actuel', r.status === 200);
  r = await call('POST', '/api/login', { body: { username: 'ProfQuentin', pin: '7391' } });
  check('login PIN après définition sur compte Discord', r.status === 200);
  // Liaison : session PIN de QuentinTest + nouveau Discord -> lié au même compte.
  mockDiscordUser = { id: '999888777666555444', username: 'autre', global_name: 'Autre', avatar: null };
  d = await callDiscord('/api/auth/discord/start');
  const sc3 = (d.setCookie.find((c) => c.startsWith('discord_state=')) || '').split(';')[0];
  d = await callDiscord('/api/auth/discord/callback?code=ok&state=' + sc3.split('=')[1],
    { cookie: session1 + '; ' + sc3 });
  check('discord liaison au compte PIN connecté', d.location.includes('discord=linked'));
  r = await call('GET', '/api/me', { cookie: session1 });
  check('me après liaison montre Discord', r.data.user.discord && r.data.user.discord.username === 'Autre');
  // Conflit : ce Discord est déjà lié à QuentinTest, tentative depuis le compte ProfQuentin.
  d = await callDiscord('/api/auth/discord/start');
  const sc4 = (d.setCookie.find((c) => c.startsWith('discord_state=')) || '').split(';')[0];
  d = await callDiscord('/api/auth/discord/callback?code=ok&state=' + sc4.split('=')[1],
    { cookie: discordSession + '; ' + sc4 });
  check('discord conflit de liaison refusé', d.location.includes('discord_error=conflict'));
  globalThis.fetch = realFetch;

  console.log('Robustesse');
  r = await call('POST', '/api/login', { rawBody: '{pas du json' });
  check('JSON invalide = INVALID_JSON', r.status === 400 && r.data.error === 'INVALID_JSON');
  r = await call('POST', '/api/plans', { cookie: session1, body: { name: 'Énorme', data: { blob: 'x'.repeat(300 * 1024) } } });
  check('corps trop gros = 413', r.status === 413 && r.data.error === 'PAYLOAD_TOO_LARGE');
  r = await call('GET', '/api/inconnu');
  check('route inconnue = 404', r.status === 404);
  r = await call('GET', '/api/login');
  check('mauvaise méthode = 405', r.status === 405 && r.data.error === 'METHOD_NOT_ALLOWED');
  const noDb = await handleRequest(new Request('https://x.dev/api/me'), {});
  check('binding DB manquant = DB_NOT_CONFIGURED', noDb.status === 500 && (await noDb.json()).error === 'DB_NOT_CONFIGURED');

  console.log('Suppression de compte');
  r = await call('POST', '/api/delete-account', { cookie: session1, body: { pin: '0001' } });
  check('delete mauvais PIN refusé', r.status === 401);
  r = await call('POST', '/api/delete-account', { cookie: session1, body: { pin: '9264' } });
  check('delete OK', r.status === 200);
  r = await call('GET', '/api/me', { cookie: session1 });
  check('me après suppression = 401', r.status === 401);
  r = await call('POST', '/api/login', { body: { username: 'QuentinTest', pin: '9264' } });
  check('login après suppression refusé', r.status === 401);
  check('données effacées de la base',
    !db.users.some((u) => u.id === userId) &&
    !db.plans.some((p) => p.user_id === userId) &&
    !db.user_state.some((s) => s.user_id === userId) &&
    !db.sessions.some((s) => s.user_id === userId));

  console.log(`\n${passed} tests réussis, ${failed} échec(s).`);
  if (failed > 0) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
