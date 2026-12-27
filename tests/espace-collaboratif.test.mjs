// Tests Espace collaboratif : API usines partagées avec D1 simulée
// + vérifications statiques (menu, i18n, guide, migration, cache).
// Lancer : node tests/espace-collaboratif.test.mjs
import assert from 'node:assert';
import fs from 'node:fs';
import { handleRequest } from '../functions/api/_lib.js';

let passed = 0;
function check(label, cond, extra = '') {
  assert.ok(cond, label + (extra ? ' — ' + extra : ''));
  passed++; console.log('  ok  ' + label);
}

// ------------------------------------------------------------
// Mock D1 : comprend les requêtes comptes + espace collaboratif.
// withCollab=false simule la migration 0004 pas encore jouée.
// ------------------------------------------------------------
function createMockDb(withCollab = true) {
  const db = {
    users: [], sessions: [], plans: [], user_state: [],
    collab_factories: [], collab_members: [], collab_plans: [], collab_messages: [],
  };
  const done = (changes = 1) => ({ meta: { changes }, success: true });
  const userById = (id) => db.users.find((u) => u.id === id);
  function factoryRow(f, role) {
    return {
      ...f, role,
      member_count: db.collab_members.filter((m) => m.factory_id === f.id).length,
      plan_count: db.collab_plans.filter((p) => p.factory_id === f.id).length,
    };
  }
  function execute(sqlRaw, args) {
    const sql = sqlRaw.replace(/\s+/g, ' ').trim();
    if (!withCollab && sql.includes('collab_')) {
      const table = (sql.match(/collab_\w+/) || ['collab_factories'])[0];
      throw new Error('no such table: ' + table);
    }
    // --- comptes (minimum) ---
    if (sql.startsWith('INSERT INTO users')) {
      const [id, username, username_lower, pin_hash, pin_salt, pin_iterations, failed_attempts, locked_until, created_at] = args;
      if (db.users.some((u) => u.username_lower === username_lower)) throw new Error('UNIQUE constraint failed');
      db.users.push({ id, username, username_lower, pin_hash, pin_salt, pin_iterations, failed_attempts, locked_until, created_at, discord_id: null, discord_username: null, discord_avatar: null, discord_handle: null, pin_set: 1 });
      return done();
    }
    if (sql.startsWith('SELECT discord_id')) {
      const u = userById(args[0]);
      return u ? { discord_id: null, discord_username: null, discord_avatar: null, discord_handle: null, pin_set: 1 } : null;
    }
    if (sql.startsWith('SELECT id FROM users WHERE username_lower')) {
      const u = db.users.find((x) => x.username_lower === args[0]);
      return u ? { id: u.id } : null;
    }
    if (sql.startsWith('SELECT * FROM users WHERE username_lower')) {
      return db.users.find((x) => x.username_lower === args[0]) || null;
    }
    if (sql.startsWith('UPDATE users SET failed_attempts')) {
      const u = userById(args[2]); if (u) { u.failed_attempts = args[0]; u.locked_until = args[1]; }
      return done(u ? 1 : 0);
    }
    if (sql.startsWith('DELETE FROM users')) {
      const n = db.users.length; db.users = db.users.filter((x) => x.id !== args[0]);
      return done(n - db.users.length);
    }
    if (sql.startsWith('INSERT INTO sessions')) { db.sessions.push({ token_hash: args[0], user_id: args[1], expires_at: args[2] }); return done(); }
    if (sql.includes('FROM sessions s JOIN users u')) {
      const s = db.sessions.find((x) => x.token_hash === args[0]);
      const u = s && userById(s.user_id);
      return u ? { ...u, expires_at: s.expires_at } : null;
    }
    if (sql.startsWith('DELETE FROM sessions')) {
      const n = db.sessions.length;
      if (sql.includes('expires_at')) db.sessions = db.sessions.filter((x) => !(x.user_id === args[0] && x.expires_at < args[1]));
      else if (sql.includes('token_hash =')) db.sessions = db.sessions.filter((x) => x.token_hash !== args[0]);
      else db.sessions = db.sessions.filter((x) => x.user_id !== args[0]);
      return done(n - db.sessions.length);
    }
    if (sql.startsWith('DELETE FROM plans') || sql.startsWith('DELETE FROM user_state') ||
        sql.startsWith('DELETE FROM review')) return done(0);

    // --- espace collaboratif ---
    if (sql.startsWith('SELECT COUNT(*) AS c FROM collab_factories WHERE owner_id')) {
      return { c: db.collab_factories.filter((f) => f.owner_id === args[0]).length };
    }
    if (sql.startsWith('SELECT COUNT(*) AS c FROM collab_members WHERE user_id')) {
      return { c: db.collab_members.filter((m) => m.user_id === args[0]).length };
    }
    if (sql.startsWith('SELECT COUNT(*) AS c FROM collab_members WHERE factory_id')) {
      return { c: db.collab_members.filter((m) => m.factory_id === args[0]).length };
    }
    if (sql.startsWith('SELECT COUNT(*) AS c FROM collab_plans WHERE factory_id')) {
      return { c: db.collab_plans.filter((p) => p.factory_id === args[0]).length };
    }
    if (sql.startsWith('INSERT INTO collab_factories')) {
      const [id, name, platform, max_members, invite_code, owner_id, progress_data, created_at, updated_at] = args;
      if (db.collab_factories.some((f) => f.invite_code === invite_code)) throw new Error('UNIQUE constraint failed: invite_code');
      db.collab_factories.push({ id, name, platform, max_members, invite_code, owner_id, progress_data, progress_revision: 1, created_at, updated_at });
      return done();
    }
    if (sql.startsWith('INSERT INTO collab_members')) {
      db.collab_members.push({ factory_id: args[0], user_id: args[1], role: args[2], joined_at: args[3] });
      return done();
    }
    if (sql.includes('FROM collab_factories f JOIN collab_members m') && sql.includes('WHERE f.id = ?')) {
      const m = db.collab_members.find((x) => x.factory_id === args[0] && x.user_id === args[1]);
      const f = m && db.collab_factories.find((x) => x.id === args[0]);
      return f ? factoryRow(f, m.role) : null;
    }
    if (sql.includes('FROM collab_factories f JOIN collab_members m') && sql.includes('WHERE m.user_id = ?')) {
      return db.collab_members.filter((m) => m.user_id === args[0])
        .map((m) => factoryRow(db.collab_factories.find((f) => f.id === m.factory_id), m.role))
        .filter(Boolean)
        .sort((a, b) => b.updated_at - a.updated_at);
    }
    if (sql.startsWith('SELECT * FROM collab_factories WHERE invite_code')) {
      return db.collab_factories.find((f) => f.invite_code === args[0]) || null;
    }
    if (sql.startsWith('SELECT id FROM collab_factories WHERE owner_id')) {
      return db.collab_factories.filter((f) => f.owner_id === args[0]).map((f) => ({ id: f.id }));
    }
    if (sql.includes('FROM collab_members m JOIN users u')) {
      return db.collab_members.filter((m) => m.factory_id === args[0])
        .sort((a, b) => a.joined_at - b.joined_at)
        .map((m) => ({ user_id: m.user_id, role: m.role, joined_at: m.joined_at, username: (userById(m.user_id) || {}).username || '?', discord_id: null, discord_avatar: null }));
    }
    if (sql.startsWith('SELECT id, factory_id, name, author_id')) {
      return db.collab_plans.filter((p) => p.factory_id === args[0])
        .sort((a, b) => b.updated_at - a.updated_at)
        .map(({ data, ...rest }) => rest);
    }
    if (sql.startsWith('UPDATE collab_factories SET progress_data')) {
      const f = db.collab_factories.find((x) => x.id === args[2]);
      if (f) { f.progress_data = args[0]; f.progress_revision += 1; f.updated_at = args[1]; }
      return done(f ? 1 : 0);
    }
    if (sql.startsWith('UPDATE collab_factories SET invite_code')) {
      if (db.collab_factories.some((f) => f.invite_code === args[0] && f.id !== args[2])) throw new Error('UNIQUE constraint failed');
      const f = db.collab_factories.find((x) => x.id === args[2]);
      if (f) { f.invite_code = args[0]; f.updated_at = args[1]; }
      return done(f ? 1 : 0);
    }
    if (sql.startsWith('UPDATE collab_factories SET updated_at')) {
      const f = db.collab_factories.find((x) => x.id === args[1]);
      if (f) f.updated_at = args[0];
      return done(f ? 1 : 0);
    }
    if (sql.startsWith('DELETE FROM collab_messages WHERE factory_id')) {
      const n = db.collab_messages.length; db.collab_messages = db.collab_messages.filter((m) => m.factory_id !== args[0]);
      return done(n - db.collab_messages.length);
    }
    if (sql.startsWith('DELETE FROM collab_messages WHERE plan_id = ? AND id IN')) {
      const keep = db.collab_messages.filter((m) => m.plan_id === args[0])
        .sort((a, b) => b.created_at - a.created_at || String(b.id).localeCompare(String(a.id)))
        .slice(0, args[2]).map((m) => m.id);
      const n = db.collab_messages.length;
      db.collab_messages = db.collab_messages.filter((m) => m.plan_id !== args[0] || keep.includes(m.id));
      return done(n - db.collab_messages.length);
    }
    if (sql.startsWith('DELETE FROM collab_messages WHERE plan_id')) {
      const n = db.collab_messages.length; db.collab_messages = db.collab_messages.filter((m) => m.plan_id !== args[0]);
      return done(n - db.collab_messages.length);
    }
    if (sql.startsWith('DELETE FROM collab_messages WHERE author_id')) {
      const n = db.collab_messages.length; db.collab_messages = db.collab_messages.filter((m) => m.author_id !== args[0]);
      return done(n - db.collab_messages.length);
    }
    if (sql.startsWith('DELETE FROM collab_messages WHERE id')) {
      const n = db.collab_messages.length; db.collab_messages = db.collab_messages.filter((m) => m.id !== args[0]);
      return done(n - db.collab_messages.length);
    }
    if (sql.startsWith('DELETE FROM collab_plans WHERE factory_id')) {
      const n = db.collab_plans.length; db.collab_plans = db.collab_plans.filter((p) => p.factory_id !== args[0]);
      return done(n - db.collab_plans.length);
    }
    if (sql.startsWith('DELETE FROM collab_plans WHERE id')) {
      const n = db.collab_plans.length; db.collab_plans = db.collab_plans.filter((p) => !(p.id === args[0] && p.factory_id === args[1]));
      return done(n - db.collab_plans.length);
    }
    if (sql.startsWith('DELETE FROM collab_members WHERE factory_id = ? AND user_id')) {
      const n = db.collab_members.length;
      db.collab_members = db.collab_members.filter((m) => !(m.factory_id === args[0] && m.user_id === args[1]));
      return done(n - db.collab_members.length);
    }
    if (sql.startsWith('DELETE FROM collab_members WHERE factory_id')) {
      const n = db.collab_members.length; db.collab_members = db.collab_members.filter((m) => m.factory_id !== args[0]);
      return done(n - db.collab_members.length);
    }
    if (sql.startsWith('DELETE FROM collab_members WHERE user_id')) {
      const n = db.collab_members.length; db.collab_members = db.collab_members.filter((m) => m.user_id !== args[0]);
      return done(n - db.collab_members.length);
    }
    if (sql.startsWith('DELETE FROM collab_factories WHERE id')) {
      const n = db.collab_factories.length; db.collab_factories = db.collab_factories.filter((f) => f.id !== args[0]);
      return done(n - db.collab_factories.length);
    }
    if (sql.startsWith('INSERT INTO collab_plans')) {
      const [id, factory_id, name, data, author_id, author_name, updated_by, updated_by_name, created_at, updated_at] = args;
      db.collab_plans.push({ id, factory_id, name, data, author_id, author_name, updated_by, updated_by_name, revision: 1, created_at, updated_at });
      return done();
    }
    if (sql.startsWith('SELECT * FROM collab_plans WHERE id = ? AND factory_id')) {
      return db.collab_plans.find((p) => p.id === args[0] && p.factory_id === args[1]) || null;
    }
    if (sql.startsWith('SELECT * FROM collab_plans WHERE id')) {
      return db.collab_plans.find((p) => p.id === args[0]) || null;
    }
    if (sql.startsWith('SELECT id FROM collab_plans WHERE id')) {
      const p = db.collab_plans.find((x) => x.id === args[0] && x.factory_id === args[1]);
      return p ? { id: p.id } : null;
    }
    if (sql.startsWith('UPDATE collab_plans SET name')) {
      const p = db.collab_plans.find((x) => x.id === args[5] && x.factory_id === args[6] && x.revision === args[7]);
      if (!p) return done(0);
      p.name = args[0]; p.data = args[1]; p.updated_by = args[2]; p.updated_by_name = args[3];
      p.revision += 1; p.updated_at = args[4];
      return done(1);
    }
    if (sql.startsWith('UPDATE collab_plans SET author_id = NULL')) {
      db.collab_plans.forEach((p) => { if (p.author_id === args[0]) p.author_id = null; });
      return done();
    }
    if (sql.startsWith('UPDATE collab_plans SET updated_by = NULL')) {
      db.collab_plans.forEach((p) => { if (p.updated_by === args[0]) p.updated_by = null; });
      return done();
    }
    if (sql.startsWith('INSERT INTO collab_messages')) {
      const [id, factory_id, plan_id, author_id, author_name, body, created_at] = args;
      db.collab_messages.push({ id, factory_id, plan_id, author_id, author_name, body, created_at });
      return done();
    }
    if (sql.startsWith('SELECT * FROM collab_messages WHERE plan_id = ? AND created_at >')) {
      return db.collab_messages.filter((m) => m.plan_id === args[0] && m.created_at > args[1])
        .sort((a, b) => a.created_at - b.created_at).slice(0, args[2]);
    }
    if (sql.startsWith('SELECT * FROM collab_messages WHERE plan_id = ? AND created_at <')) {
      return db.collab_messages.filter((m) => m.plan_id === args[0] && m.created_at < args[1])
        .sort((a, b) => b.created_at - a.created_at).slice(0, args[2]);
    }
    if (sql.startsWith('SELECT * FROM collab_messages WHERE plan_id')) {
      return db.collab_messages.filter((m) => m.plan_id === args[0])
        .sort((a, b) => b.created_at - a.created_at).slice(0, args[1]);
    }
    if (sql.startsWith('SELECT * FROM collab_messages WHERE id = ? AND plan_id')) {
      return db.collab_messages.find((m) => m.id === args[0] && m.plan_id === args[1] && m.factory_id === args[2]) || null;
    }
    if (sql.startsWith('SELECT * FROM collab_messages WHERE id')) {
      return db.collab_messages.find((m) => m.id === args[0]) || null;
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

const db = createMockDb(true);
const env = { DB: db };
async function call(method, path, { body, cookie, envOverride } = {}) {
  const headers = {};
  if (cookie) headers.Cookie = cookie;
  const res = await handleRequest(new Request('https://exemple.pages.dev' + path, {
    method, headers, body: body !== undefined ? JSON.stringify(body) : undefined,
  }), envOverride || env);
  const data = await res.json().catch(() => null);
  const setCookie = res.headers.get('set-cookie') || '';
  return { status: res.status, data, cookie: setCookie.split(';')[0] || null };
}
async function register(name, pin) {
  const r = await call('POST', '/api/register', { body: { username: name, pin } });
  assert.strictEqual(r.status, 201, 'register ' + name);
  return { cookie: r.cookie, id: r.data.user.id, name };
}

async function main() {
  console.log('Création + adhésion + plafonds');
  const A = await register('AdminQuentin', '4815');
  const B = await register('PoteLea', '9264');
  const C = await register('PoteMax', '7391');
  const D = await register('PoteNora', '6042');
  const E = await register('PoteTrop', '8153');
  const F = await register('Exterieur', '2947');

  let r = await call('GET', '/api/collab/factories');
  check('invité : 401', r.status === 401);
  r = await call('POST', '/api/collab/factories', { cookie: A.cookie, body: { name: 'X', platform: 'ps5' } });
  check('nom trop court refusé', r.status === 400 && r.data.error === 'INVALID_FACTORY_NAME');
  r = await call('POST', '/api/collab/factories', {
    cookie: A.cookie,
    body: { name: 'Copains PS5', platform: 'ps5', progress: { tier: 6, altUnlocked: ['recette-a'] } },
  });
  check('création usine PS5 (201), admin, 4 max, code XXXX-XXXX',
    r.status === 201 && r.data.factory.isAdmin && r.data.factory.maxMembers === 4 &&
    /^[A-Z2-9]{4}-[A-Z2-9]{4}$/.test(r.data.factory.inviteCode));
  check('progression du créateur reprise', r.data.factory.progress.tier === 6 &&
    r.data.factory.progress.altUnlocked.includes('recette-a'));
  const factory = r.data.factory;
  const code = factory.inviteCode;

  r = await call('POST', '/api/collab/join', { cookie: F.cookie, body: { code: 'ZZZZ-ZZZZ' } });
  check('code invalide = 404 générique', r.status === 404 && r.data.error === 'INVALID_CODE');
  r = await call('POST', '/api/collab/join', {
    cookie: B.cookie,
    body: { code: code.toLowerCase().replace('-', ' '), progress: { tier: 7, altUnlocked: ['recette-b'] } },
  });
  check('adhésion par code (casse/espaces tolérés)', r.status === 201 && r.data.factory.role === 'member');
  check('fusion progression à l’adhésion : palier max + union recettes',
    r.data.factory.progress.tier === 7 &&
    r.data.factory.progress.altUnlocked.includes('recette-a') &&
    r.data.factory.progress.altUnlocked.includes('recette-b'));
  r = await call('POST', '/api/collab/join', { cookie: B.cookie, body: { code } });
  check('ré-adhésion idempotente', r.status === 200 && r.data.alreadyMember === true);
  await call('POST', '/api/collab/join', { cookie: C.cookie, body: { code } });
  await call('POST', '/api/collab/join', { cookie: D.cookie, body: { code } });
  r = await call('POST', '/api/collab/join', { cookie: E.cookie, body: { code } });
  check('5e membre PS5 refusé (FACTORY_FULL)', r.status === 409 && r.data.error === 'FACTORY_FULL');
  r = await call('POST', '/api/collab/factories', { cookie: A.cookie, body: { name: 'Serveur PC', platform: 'pc' } });
  check('usine PC : 16 membres max', r.status === 201 && r.data.factory.maxMembers === 16);
  const pcFactory = r.data.factory;

  console.log('Droits membre / non-membre / admin');
  r = await call('GET', '/api/collab/factories/' + factory.id, { cookie: F.cookie });
  check('non-membre : usine invisible (404)', r.status === 404);
  r = await call('GET', '/api/collab/factories', { cookie: B.cookie });
  check('liste Mes usines du membre', r.status === 200 && r.data.available &&
    r.data.factories.length === 1 && r.data.factories[0].memberCount === 4);
  r = await call('DELETE', '/api/collab/factories/' + factory.id, { cookie: B.cookie });
  check('membre ne peut pas supprimer l’usine', r.status === 403);
  r = await call('POST', '/api/collab/factories/' + factory.id + '/regenerate-code', { cookie: B.cookie, body: {} });
  check('membre ne peut pas régénérer le code', r.status === 403);
  r = await call('DELETE', '/api/collab/factories/' + factory.id + '/members/' + C.id, { cookie: B.cookie });
  check('membre ne peut pas virer', r.status === 403);
  r = await call('POST', '/api/collab/factories/' + factory.id + '/leave', { cookie: A.cookie, body: {} });
  check('admin ne peut pas quitter (supprimer à la place)', r.status === 400);

  console.log('Plans partagés + conflit de version');
  r = await call('POST', '/api/collab/factories/' + factory.id + '/plans', {
    cookie: A.cookie, body: { name: 'Acier 480/min', data: { plans: [{ itemId: 'steel-beam', rate: 480 }] } },
  });
  check('création plan dans l’usine, révision 1, auteur affiché',
    r.status === 201 && r.data.plan.revision === 1 && r.data.plan.authorName === 'AdminQuentin');
  const plan = r.data.plan;
  r = await call('POST', '/api/collab/factories/' + factory.id + '/plans', {
    cookie: F.cookie, body: { name: 'Intrus', data: {} },
  });
  check('non-membre ne peut pas créer de plan', r.status === 404);
  r = await call('GET', '/api/collab/factories/' + factory.id + '/plans/' + plan.id, { cookie: B.cookie });
  check('membre ouvre le plan des autres', r.status === 200 && r.data.plan.data.plans[0].rate === 480);
  r = await call('PUT', '/api/collab/factories/' + factory.id + '/plans/' + plan.id, {
    cookie: B.cookie, body: { name: 'Acier 480/min', data: { plans: [{ itemId: 'steel-beam', rate: 600 }] }, baseRevision: 1 },
  });
  check('membre modifie le plan des autres (révision 2)', r.status === 200 && r.data.plan.revision === 2 &&
    r.data.plan.updatedByName === 'PoteLea');
  r = await call('PUT', '/api/collab/factories/' + factory.id + '/plans/' + plan.id, {
    cookie: A.cookie, body: { name: 'Acier 480/min', data: { plans: [] }, baseRevision: 1 },
  });
  check('sauvegarde périmée = 409 PLAN_CONFLICT avec version du pote',
    r.status === 409 && r.data.error === 'PLAN_CONFLICT' && r.data.plan.revision === 2 &&
    r.data.plan.updatedByName === 'PoteLea');
  r = await call('PUT', '/api/collab/factories/' + factory.id + '/plans/' + plan.id, {
    cookie: A.cookie, body: { name: 'Acier final', data: { plans: [{ itemId: 'steel-beam', rate: 720 }] }, baseRevision: 2 },
  });
  check('écraser quand même avec la révision à jour', r.status === 200 && r.data.plan.revision === 3 &&
    r.data.plan.name === 'Acier final');
  r = await call('PUT', '/api/collab/factories/' + factory.id + '/plans/' + plan.id, {
    cookie: B.cookie, body: { name: 'Renommé par Léa', baseRevision: 3 },
  });
  check('renommage par un membre', r.status === 200 && r.data.plan.name === 'Renommé par Léa' &&
    r.data.plan.data.plans[0].rate === 720);
  r = await call('DELETE', '/api/collab/factories/' + factory.id + '/plans/' + plan.id, { cookie: C.cookie });
  check('suppression plan réservée auteur/admin', r.status === 403);

  console.log('Discussion sous le plan');
  const msgUrl = '/api/collab/factories/' + factory.id + '/plans/' + plan.id + '/messages';
  r = await call('POST', msgUrl, { cookie: F.cookie, body: { body: 'intrus' } });
  check('non-membre ne peut pas écrire', r.status === 404);
  r = await call('POST', msgUrl, { cookie: B.cookie, body: { body: 'Je m’occupe de l’acier !' } });
  check('message posté', r.status === 201 && r.data.message.authorName === 'PoteLea' && r.data.message.mine);
  const msgB = r.data.message;
  r = await call('POST', msgUrl, { cookie: A.cookie, body: { body: 'x'.repeat(501) } });
  check('message trop long refusé', r.status === 400 && r.data.error === 'MESSAGE_TOO_LONG');
  await new Promise((res) => setTimeout(res, 5));
  r = await call('POST', msgUrl, { cookie: A.cookie, body: { body: 'Parfait, moi le pétrole.' } });
  const msgA = r.data.message;
  r = await call('GET', msgUrl + '?limit=50', { cookie: C.cookie });
  check('discussion lisible par les membres, ordre chronologique',
    r.status === 200 && r.data.messages.length === 2 && r.data.messages[0].id === msgB.id);
  r = await call('GET', msgUrl + '?after=' + msgB.createdAt, { cookie: C.cookie });
  check('rafraîchissement : seulement les nouveaux', r.data.messages.length === 1 && r.data.messages[0].id === msgA.id);
  r = await call('GET', msgUrl + '?limit=1&before=' + msgA.createdAt, { cookie: C.cookie });
  check('charger plus anciens', r.data.messages.length === 1 && r.data.messages[0].id === msgB.id);
  r = await call('DELETE', msgUrl + '/' + msgA.id, { cookie: B.cookie });
  check('supprimer le message d’un autre = interdit', r.status === 403);
  r = await call('DELETE', msgUrl + '/' + msgB.id, { cookie: B.cookie });
  check('supprimer son propre message', r.status === 200);
  r = await call('DELETE', msgUrl + '/' + msgA.id, { cookie: A.cookie });
  check('admin supprime n’importe quel message (le sien ici)', r.status === 200);
  // Plafond 500 : on sème 505 messages puis on en poste un.
  for (let i = 0; i < 505; i++) {
    db.collab_messages.push({ id: 'seed-' + i, factory_id: factory.id, plan_id: plan.id, author_id: A.id, author_name: 'AdminQuentin', body: 'm' + i, created_at: 1000 + i });
  }
  r = await call('POST', msgUrl, { cookie: C.cookie, body: { body: 'dernier' } });
  check('plafond 500 messages conservés par plan',
    r.status === 201 && db.collab_messages.filter((m) => m.plan_id === plan.id).length === 500);

  console.log('Progression partagée');
  r = await call('GET', '/api/collab/factories/' + factory.id, { cookie: A.cookie });
  const rev = r.data.factory.progressRevision;
  r = await call('PUT', '/api/collab/factories/' + factory.id + '/progress', {
    cookie: B.cookie, body: { progress: { tier: 7, altUnlocked: ['recette-a', 'recette-b', 'recette-c'] }, baseRevision: rev },
  });
  check('cocher une recette pour toute l’usine', r.status === 200 && !r.data.merged &&
    r.data.progress.altUnlocked.includes('recette-c'));
  r = await call('PUT', '/api/collab/factories/' + factory.id + '/progress', {
    cookie: C.cookie, body: { progress: { tier: 5, altUnlocked: ['recette-d'] }, baseRevision: rev },
  });
  check('écriture concurrente périmée : union sans perte',
    r.status === 200 && r.data.merged && r.data.progress.tier === 7 &&
    r.data.progress.altUnlocked.includes('recette-c') && r.data.progress.altUnlocked.includes('recette-d'));
  const rev2 = r.data.progressRevision;
  r = await call('PUT', '/api/collab/factories/' + factory.id + '/progress', {
    cookie: C.cookie, body: { progress: { tier: 7, altUnlocked: ['recette-a'] }, baseRevision: rev2 },
  });
  check('décocher seul (révision à jour) fait foi', r.status === 200 && !r.data.merged &&
    r.data.progress.altUnlocked.length === 1);
  r = await call('PUT', '/api/collab/factories/' + factory.id + '/progress', {
    cookie: F.cookie, body: { progress: { tier: 9, altUnlocked: [] }, baseRevision: 1 },
  });
  check('non-membre ne touche pas à la progression', r.status === 404);

  console.log('Admin : virer, régénérer, quitter, supprimer');
  r = await call('DELETE', '/api/collab/factories/' + factory.id + '/members/' + D.id, { cookie: A.cookie });
  check('admin vire un membre', r.status === 200);
  r = await call('GET', '/api/collab/factories/' + factory.id, { cookie: D.cookie });
  check('membre viré n’a plus accès', r.status === 404);
  r = await call('POST', '/api/collab/factories/' + factory.id + '/regenerate-code', { cookie: A.cookie, body: {} });
  check('admin régénère le code', r.status === 200 && r.data.inviteCode !== code);
  const newCode = r.data.inviteCode;
  r = await call('POST', '/api/collab/join', { cookie: E.cookie, body: { code } });
  check('ancien code ne marche plus', r.status === 404);
  r = await call('POST', '/api/collab/join', { cookie: E.cookie, body: { code: newCode } });
  check('nouveau code marche (place libérée)', r.status === 201);
  r = await call('POST', '/api/collab/factories/' + factory.id + '/leave', { cookie: E.cookie, body: {} });
  check('membre quitte l’usine', r.status === 200);
  r = await call('DELETE', '/api/collab/factories/' + pcFactory.id, { cookie: A.cookie });
  check('admin supprime son usine PC', r.status === 200 &&
    !db.collab_factories.some((f) => f.id === pcFactory.id));

  console.log('Migration pas encore jouée : dégradation propre');
  const dbNoCollab = createMockDb(false);
  const envNo = { DB: dbNoCollab };
  r = await call('POST', '/api/register', { body: { username: 'SansMigration', pin: '4815' }, envOverride: envNo });
  const noCookie = r.cookie;
  r = await call('GET', '/api/collab/factories', { cookie: noCookie, envOverride: envNo });
  check('liste avant migration : available=false, pas d’erreur', r.status === 200 && r.data.available === false);
  r = await call('POST', '/api/collab/factories', { cookie: noCookie, body: { name: 'Usine', platform: 'pc' }, envOverride: envNo });
  check('création avant migration : COLLAB_NOT_READY', r.status === 503 && r.data.error === 'COLLAB_NOT_READY');
  r = await call('GET', '/api/me', { cookie: noCookie, envOverride: envNo });
  check('le reste du site fonctionne sans la migration', r.status === 200);

  console.log('Suppression de compte : nettoyage collaboratif');
  r = await call('POST', '/api/delete-account', { cookie: A.cookie, body: { pin: '4815' } });
  check('suppression compte admin', r.status === 200);
  check('ses usines, plans et messages sont effacés',
    !db.collab_factories.some((f) => f.owner_id === A.id) &&
    !db.collab_members.some((m) => m.user_id === A.id) &&
    !db.collab_messages.some((m) => m.author_id === A.id));

  console.log('Vérifications statiques');
  const read = (p) => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
  const index = read('public/index.html');
  const app = read('public/js/app.js');
  const css = read('public/css/app.css');
  const guide = read('public/js/data-guide.js');
  const migration = read('migrations/0004_collab.sql');
  check('menu EN ÉQUIPE + entrée Espace collaboratif',
    index.includes('data-i18n="menuTeam"') && index.includes('data-view="collab"') &&
    index.indexOf('menuTeam') > index.indexOf('menuAdventure') &&
    index.indexOf('menuTeam') < index.indexOf('menuDiscover'));
  check('vue collab + bannière contexte usine', index.includes('id="view-collab"') &&
    index.includes('id="factory-banner"') && index.includes('id="collab-content"'));
  check('cache-busting incrémenté + sentinelle collab',
    index.includes('20261227h') && index.includes("i18n.t('collab')"));
  check('discussion : rafraîchissement 15 s, 50 derniers, charger plus',
    app.includes('15000') && app.includes('messages?limit=50') && app.includes('loadOlderMessages'));
  check('sauvegarde destination Mon compte / usine + conflit',
    app.includes('askSavePlan') && app.includes('destMyAccount') &&
    app.includes('destNewPlanInFactory') && app.includes('PLAN_CONFLICT') &&
    app.includes('viewTheirVersion') && app.includes('overwriteAnyway'));
  check('contexte usine : progression personnelle préservée',
    app.includes('personalProgress') && app.includes('personalSnapshot') &&
    app.includes('workingInFactory') && app.includes('scheduleFactoryProgressSync'));
  check('styles collab + mobile', css.includes('.collab-card') && css.includes('.collab-messages') &&
    css.includes('@media (max-width: 640px)'));
  check('migration 0004 idempotente, 4 tables',
    (migration.match(/CREATE TABLE IF NOT EXISTS collab_/g) || []).length === 4 &&
    migration.includes('invite_code TEXT NOT NULL UNIQUE'));
  check('guide FR/EN espace collaboratif', guide.includes('Espace collaboratif : concevoir à plusieurs') &&
    guide.includes('Collaborative space: design together'));
  const privacy = read('public/confidentialite.html');
  check('confidentialité : données d’usine et messages', privacy.includes('Espace collaboratif') &&
    privacy.includes('500 derniers messages'));
  globalThis.window = globalThis;
  await import('../public/js/i18n.js');
  const DICT = globalThis.I18N.DICT;
  const counts = Object.values(DICT).map((d) => Object.keys(d).length);
  check('i18n : parité 5 langues, clés collab présentes',
    new Set(counts).size === 1 && Object.values(DICT).every((d) => d.collab && d.menuTeam && d.discussion && d.conflictTitle),
    counts.join('/'));
  console.log(`\n${passed} tests réussis, 0 échec.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
