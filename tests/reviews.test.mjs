// Tests de la page Avis (API) avec une base D1 simulée en mémoire.
// Lancer :  node tests/reviews.test.mjs

import { handleRequest } from '../functions/api/_lib.js';

function createMockDb({ withReviews = true } = {}) {
  const db = { users: [], sessions: [], reviews: [], review_reports: [] };
  function execute(sqlRaw, args) {
    const sql = sqlRaw.replace(/\s+/g, ' ').trim();
    const done = (changes = 1) => ({ meta: { changes }, success: true });
    if (!withReviews && /(reviews|review_reports)/.test(sql)) {
      throw new Error('no such table: reviews');
    }
    if (sql.startsWith('INSERT INTO users')) {
      const withHandle = sql.includes('discord_handle');
      const [id, username, username_lower, pin_hash, pin_salt, pin_iterations, failed_attempts, locked_until, created_at,
        discord_id, discord_username, discord_avatar] = args;
      db.users.push({ id, username, username_lower, pin_hash, pin_salt, pin_iterations, failed_attempts, locked_until, created_at,
        discord_id: discord_id ?? null, discord_username: discord_username ?? null,
        discord_avatar: discord_avatar ?? null,
        discord_handle: withHandle ? args[12] : null,
        pin_set: (withHandle ? args[13] : args[12]) ?? 1 });
      return done();
    }
    if (sql.startsWith('SELECT discord_id, discord_username, discord_avatar')) {
      const u = db.users.find((x) => x.id === args[0]);
      return u ? { discord_id: u.discord_id, discord_username: u.discord_username, discord_avatar: u.discord_avatar, discord_handle: u.discord_handle ?? null, pin_set: u.pin_set ?? 1 } : null;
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
    if (sql.startsWith('INSERT INTO sessions')) {
      db.sessions.push({ token_hash: args[0], user_id: args[1], expires_at: args[2] });
      return done();
    }
    if (sql.includes('FROM sessions s JOIN users u')) {
      const s = db.sessions.find((x) => x.token_hash === args[0]);
      if (!s) return null;
      const u = db.users.find((x) => x.id === s.user_id);
      return u ? { ...u, expires_at: s.expires_at } : null;
    }
    if (sql.startsWith('DELETE FROM sessions')) {
      const before = db.sessions.length;
      db.sessions = db.sessions.filter((x) => x.user_id !== args[0] && x.token_hash !== args[0]);
      return done(before - db.sessions.length);
    }
    // ----- Avis -----
    if (sql.startsWith('SELECT rating, COUNT(*) AS c, SUM(rating) AS total FROM reviews')) {
      const groups = {};
      for (const r of db.reviews.filter((x) => !x.hidden)) {
        groups[r.rating] = groups[r.rating] || { rating: r.rating, c: 0, total: 0 };
        groups[r.rating].c++; groups[r.rating].total += r.rating;
      }
      return Object.values(groups);
    }
    if (sql.startsWith('SELECT r.id, r.user_id')) {
      let rows = db.reviews.map((r) => {
        const u = db.users.find((x) => x.id === r.user_id) || {};
        return { ...r, username: u.username, discord_id: u.discord_id ?? null, discord_avatar: u.discord_avatar ?? null,
          reports: db.review_reports.filter((x) => x.review_id === r.id).length };
      });
      if (sql.includes('WHERE r.hidden = 0')) rows = rows.filter((r) => !r.hidden);
      if (sql.includes('WHERE r.user_id = ?')) rows = rows.filter((r) => r.user_id === args[0]);
      rows.sort((a, b) => b.updated_at - a.updated_at);
      if (sql.includes('LIMIT ? OFFSET ?')) rows = rows.slice(args[1], args[1] + args[0]);
      return rows;
    }
    if (sql.startsWith('SELECT id, created_at FROM reviews WHERE user_id')) {
      const r = db.reviews.find((x) => x.user_id === args[0]);
      return r ? { id: r.id, created_at: r.created_at } : null;
    }
    if (sql.startsWith('SELECT id, user_id FROM reviews WHERE id')) {
      const r = db.reviews.find((x) => x.id === args[0]);
      return r ? { id: r.id, user_id: r.user_id } : null;
    }
    if (sql.startsWith('SELECT id, user_id FROM reviews WHERE user_id')) {
      const r = db.reviews.find((x) => x.user_id === args[0]);
      return r ? { id: r.id, user_id: r.user_id } : null;
    }
    if (sql.startsWith('SELECT id, user_id, hidden FROM reviews WHERE id')) {
      const r = db.reviews.find((x) => x.id === args[0]);
      return r ? { id: r.id, user_id: r.user_id, hidden: r.hidden } : null;
    }
    if (sql.startsWith('SELECT id FROM reviews WHERE id')) {
      const r = db.reviews.find((x) => x.id === args[0]);
      return r ? { id: r.id } : null;
    }
    if (sql.startsWith('INSERT INTO reviews')) {
      if (db.reviews.some((x) => x.user_id === args[1])) throw new Error('UNIQUE constraint failed: reviews.user_id');
      db.reviews.push({ id: args[0], user_id: args[1], rating: args[2], comment: args[3], hidden: 0, created_at: args[4], updated_at: args[5] });
      return done();
    }
    if (sql.startsWith('UPDATE reviews SET rating')) {
      const r = db.reviews.find((x) => x.id === args[3]);
      if (r) { r.rating = args[0]; r.comment = args[1]; r.updated_at = args[2]; }
      return done(r ? 1 : 0);
    }
    if (sql.startsWith('UPDATE reviews SET hidden = 1')) {
      const r = db.reviews.find((x) => x.id === args[0]);
      if (r) r.hidden = 1;
      return done(r ? 1 : 0);
    }
    if (sql.startsWith('UPDATE reviews SET hidden = 0')) {
      const r = db.reviews.find((x) => x.id === args[0]);
      if (r) r.hidden = 0;
      return done(r ? 1 : 0);
    }
    if (sql.startsWith('DELETE FROM reviews WHERE id')) {
      const before = db.reviews.length;
      db.reviews = db.reviews.filter((x) => x.id !== args[0]);
      return done(before - db.reviews.length);
    }
    if (sql.startsWith('DELETE FROM reviews WHERE user_id')) {
      const before = db.reviews.length;
      db.reviews = db.reviews.filter((x) => x.user_id !== args[0]);
      return done(before - db.reviews.length);
    }
    if (sql.startsWith('INSERT INTO review_reports')) {
      if (db.review_reports.some((x) => x.review_id === args[0] && x.reporter_id === args[1])) {
        throw new Error('UNIQUE constraint failed: review_reports.review_id, review_reports.reporter_id');
      }
      db.review_reports.push({ review_id: args[0], reporter_id: args[1], created_at: args[2] });
      return done();
    }
    if (sql.startsWith('SELECT COUNT(*) AS c FROM review_reports')) {
      return { c: db.review_reports.filter((x) => x.review_id === args[0]).length };
    }
    if (sql.startsWith('DELETE FROM review_reports WHERE review_id')) {
      const before = db.review_reports.length;
      db.review_reports = db.review_reports.filter((x) => x.review_id !== args[0]);
      return done(before - db.review_reports.length);
    }
    if (sql.startsWith('DELETE FROM review_reports WHERE reporter_id')) {
      const before = db.review_reports.length;
      db.review_reports = db.review_reports.filter((x) => x.reporter_id !== args[0]);
      return done(before - db.review_reports.length);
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

let passed = 0, failed = 0;
function check(label, condition, extra = '') {
  if (condition) { passed++; console.log('  ok  ' + label); }
  else { failed++; console.log('FAIL  ' + label + (extra ? ' — ' + extra : '')); }
}

async function main() {
  const db = createMockDb();
  const env = { DB: db };
  async function call(method, path, { body, cookie } = {}, useEnv = env) {
    const headers = {};
    if (cookie) headers.Cookie = cookie;
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const res = await handleRequest(
      new Request('https://exemple.pages.dev' + path, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined }),
      useEnv,
    );
    const data = await res.json().catch(() => null);
    const setCookie = res.headers.get('set-cookie') || '';
    return { status: res.status, data, cookie: setCookie.split(';')[0] || null };
  }
  async function register(name) {
    const r = await call('POST', '/api/register', { body: { username: name, pin: '4815' } });
    return { cookie: r.cookie, id: r.data.user.id };
  }

  console.log('Avant migration 0003');
  const dbOld = createMockDb({ withReviews: false });
  let r = await call('GET', '/api/reviews', {}, { DB: dbOld });
  check('GET avant migration = liste vide propre', r.status === 200 && r.data.available === false && r.data.count === 0);
  const oldUser = await call('POST', '/api/register', { body: { username: 'Ancien', pin: '4815' } }, { DB: dbOld });
  r = await call('POST', '/api/reviews', { body: { rating: 5, comment: 'top' }, cookie: oldUser.cookie }, { DB: dbOld });
  check('POST avant migration = REVIEWS_NOT_READY', r.status === 503 && r.data.error === 'REVIEWS_NOT_READY');

  console.log('Création / modification');
  const alice = await register('Alice');
  const bob = await register('Bob');
  r = await call('GET', '/api/reviews');
  check('liste publique vide au départ', r.status === 200 && r.data.available && r.data.count === 0 && r.data.average === null);
  r = await call('POST', '/api/reviews', { body: { rating: 5, comment: 'Super site !' } });
  check('avis sans compte refusé', r.status === 401);
  r = await call('POST', '/api/reviews', { body: { rating: 6, comment: '' }, cookie: alice.cookie });
  check('note 6 refusée', r.status === 400 && r.data.error === 'INVALID_RATING');
  r = await call('POST', '/api/reviews', { body: { rating: 5, comment: 'Va voir https://spam.example' }, cookie: alice.cookie });
  check('lien dans le commentaire refusé', r.status === 400 && r.data.error === 'REVIEW_LINK');
  r = await call('POST', '/api/reviews', { body: { rating: 5, comment: 'x'.repeat(501) }, cookie: alice.cookie });
  check('commentaire trop long refusé', r.status === 400 && r.data.error === 'REVIEW_TOO_LONG');
  r = await call('POST', '/api/reviews', { body: { rating: 5, comment: 'genial '.repeat(12) }, cookie: alice.cookie });
  check('spam répétitif refusé', r.status === 400 && r.data.error === 'REVIEW_SPAM');
  r = await call('POST', '/api/reviews', { body: { rating: 5, comment: 'Super site, merci !' }, cookie: alice.cookie });
  check('avis créé (201)', r.status === 201 && r.data.review.rating === 5);
  const aliceReviewId = r.data.review.id;
  r = await call('PUT', '/api/reviews', { body: { rating: 4, comment: 'Très bien, un peu chargé.' }, cookie: alice.cookie });
  check('modification du sien (même id)', r.status === 200 && r.data.review.id === aliceReviewId && db.reviews.length === 1);
  r = await call('POST', '/api/reviews', { body: { rating: 2, comment: 'Moyen.' }, cookie: bob.cookie });
  check('deuxième avis créé', r.status === 201);

  console.log('Moyenne / répartition / mine');
  r = await call('GET', '/api/reviews', { cookie: alice.cookie });
  check('moyenne 3,0 sur 2 avis', r.data.count === 2 && r.data.average === 3);
  check('répartition 4★=1, 2★=1', r.data.distribution[4] === 1 && r.data.distribution[2] === 1 && r.data.distribution[5] === 0);
  check('mine = avis d’Alice', r.data.mine && r.data.mine.id === aliceReviewId && r.data.mine.mine === true);
  check('pas admin pour Alice', r.data.isAdmin === false);

  console.log('Suppression : pas celle des autres');
  r = await call('DELETE', '/api/reviews/' + aliceReviewId, { cookie: bob.cookie });
  check('Bob ne peut pas supprimer l’avis d’Alice', r.status === 403 && db.reviews.length === 2);

  console.log('Signalements x3 = masqué');
  const carol = await register('Carol');
  const dave = await register('Dave');
  const bobReview = db.reviews.find((x) => x.user_id === bob.id);
  r = await call('POST', '/api/reviews/' + bobReview.id + '/report', { cookie: bob.cookie });
  check('signaler son propre avis refusé', r.status === 400);
  r = await call('POST', '/api/reviews/' + bobReview.id + '/report', { cookie: alice.cookie });
  check('1er signalement', r.status === 200 && r.data.reports === 1 && r.data.hidden === false);
  r = await call('POST', '/api/reviews/' + bobReview.id + '/report', { cookie: alice.cookie });
  check('double signalement même compte ignoré', r.data.reports === 1 && r.data.alreadyReported === true);
  await call('POST', '/api/reviews/' + bobReview.id + '/report', { cookie: carol.cookie });
  r = await call('POST', '/api/reviews/' + bobReview.id + '/report', { cookie: dave.cookie });
  check('3e signalement = masqué', r.data.reports === 3 && r.data.hidden === true);
  r = await call('GET', '/api/reviews');
  check('avis masqué absent de la liste publique et de la moyenne', r.data.count === 1 && r.data.average === 4 && r.data.reviews.length === 1);

  console.log('Admin tintin_001');
  const admin = await register('Quentin');
  const adminRow = db.users.find((x) => x.id === admin.id);
  adminRow.discord_id = '999'; adminRow.discord_username = 'ProfQuentin'; adminRow.discord_handle = 'tintin_001';
  r = await call('GET', '/api/reviews', { cookie: admin.cookie });
  check('admin reconnu via discord_handle', r.data.isAdmin === true);
  check('admin voit l’avis masqué', r.data.reviews.some((x) => x.id === bobReview.id && x.hidden === true));
  const impostor = await register('Imposteur');
  const impRow = db.users.find((x) => x.id === impostor.id);
  impRow.discord_id = '111'; impRow.discord_username = 'ProfQuentin'; impRow.discord_handle = 'pas_quentin';
  r = await call('GET', '/api/reviews', { cookie: impostor.cookie });
  check('nom d’affichage ProfQuentin seul ≠ admin', r.data.isAdmin === false);
  r = await call('POST', '/api/reviews/' + bobReview.id + '/restore', { cookie: impostor.cookie });
  check('restauration refusée aux non-admins', r.status === 403);
  r = await call('POST', '/api/reviews/' + bobReview.id + '/restore', { cookie: admin.cookie });
  check('admin restaure l’avis masqué', r.status === 200 && db.reviews.find((x) => x.id === bobReview.id).hidden === 0 && db.review_reports.length === 0);
  r = await call('DELETE', '/api/reviews/' + bobReview.id, { cookie: admin.cookie });
  check('admin supprime l’avis d’un autre', r.status === 200 && !db.reviews.some((x) => x.id === bobReview.id));

  console.log('Suppression du sien');
  r = await call('DELETE', '/api/reviews', { body: {}, cookie: alice.cookie });
  check('Alice supprime son avis', r.status === 200 && db.reviews.length === 0);

  console.log(`\n${passed} tests réussis, ${failed} échec(s).`);
  process.exit(failed ? 1 : 0);
}
main();
