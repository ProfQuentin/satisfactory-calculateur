// ============================================================
// Actualités officielles Satisfactory — fil automatique Steam.
//
// Source : ISteamNews/GetNewsForApp (app 526870), endpoint public
// sans clé API. Le navigateur ne peut pas l'appeler directement
// (pas d'en-têtes CORS chez Steam), donc cette Pages Function
// fait l'appel côté serveur, nettoie le contenu et met en cache
// 1 heure (Cache API Cloudflare + en-têtes HTTP).
//
// IMPORTANT (honnêteté, à expliquer aux utilisateurs) : seule
// cette section « actualités » est automatique. Les DONNÉES du
// calculateur (recettes, machines, coûts) ne se mettent PAS à
// jour toutes seules : c'est volontaire, une donnée fausse ou
// mal formatée casserait les calculs en silence. Après un gros
// patch du jeu, il faut vérifier les données et pousser un patch
// du site comme d'habitude.
//
// Sécurité : le contenu Steam est du texte tiers. On ne renvoie
// que du texte nettoyé (balises BBCode/HTML retirées, entités
// décodées), jamais de HTML brut ; le frontend l'insère en
// textContent. Les liens sont limités à https://.
// ============================================================

export const STEAM_APP_ID = 526870;
export const NEWS_COUNT = 10;
export const NEWS_CACHE_SECONDS = 3600; // 1 heure
const STEAM_NEWS_URL =
  'https://api.steampowered.com/ISteamNews/GetNewsForApp/v2/' +
  `?appid=${STEAM_APP_ID}&count=${NEWS_COUNT}&maxlength=600&format=json`;

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
  eacute: 'é', egrave: 'è', agrave: 'à', ccedil: 'ç', ugrave: 'ù',
  ocirc: 'ô', icirc: 'î', ecirc: 'ê', acirc: 'â', iuml: 'ï', euml: 'ë',
  rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', hellip: '…',
  mdash: '—', ndash: '–',
};

export function decodeEntities(text) {
  return String(text == null ? '' : text)
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = parseInt(hex, 16);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = parseInt(dec, 10);
      return code > 0 && code < 0x110000 ? String.fromCodePoint(code) : '';
    })
    .replace(/&([a-zA-Z]+);/g, (m, name) =>
      Object.prototype.hasOwnProperty.call(NAMED_ENTITIES, name)
        ? NAMED_ENTITIES[name] : m);
}

/* Texte Steam (BBCode + parfois HTML) -> texte brut propre, court.
   [img]...[/img] et [url=...]texte[/url] sont réduits à leur texte,
   les autres balises disparaissent, les espaces sont normalisés. */
export function cleanNewsText(raw, maxLength = 320) {
  let text = String(raw == null ? '' : raw);
  text = text.replace(/\[img\][\s\S]*?\[\/img\]/gi, ' ');
  text = text.replace(/\[url=[^\]]*\]([\s\S]*?)\[\/url\]/gi, '$1');
  text = text.replace(/\[url\]([\s\S]*?)\[\/url\]/gi, ' ');
  text = text.replace(/\[\/?[a-zA-Z][^\]]*\]/g, ' '); // BBCode restant
  text = text.replace(/<[^>]*>/g, ' '); // HTML éventuel
  text = decodeEntities(text);
  /* Deuxième passe : une entité décodée (&lt;script&gt;) ne doit pas
     recréer de balise, même en texte. */
  text = text.replace(/<[^>]*>/g, ' ').replace(/[<>]/g, ' ');
  text = text.replace(/\s+/g, ' ').trim();
  if (text.length > maxLength) {
    text = text.slice(0, maxLength - 1).replace(/\s+\S*$/, '') + '…';
  }
  return text;
}

function safeHttpsUrl(value) {
  try {
    const url = new URL(String(value || ''));
    return url.protocol === 'https:' ? url.toString() : null;
  } catch {
    return null;
  }
}

/* Réponse Steam -> liste propre [{title, date, url, summary, author}].
   Entrées invalides ignorées, tri par date décroissante, max NEWS_COUNT. */
export function parseSteamNews(payload) {
  const items = payload && payload.appnews && Array.isArray(payload.appnews.newsitems)
    ? payload.appnews.newsitems : [];
  const out = [];
  for (const item of items) {
    if (!item || typeof item !== 'object') continue;
    const title = cleanNewsText(item.title, 200);
    const url = safeHttpsUrl(item.url);
    const date = Number(item.date);
    if (!title || !url || !Number.isFinite(date) || date <= 0) continue;
    out.push({
      id: item.gid != null ? String(item.gid) : '',
      title,
      date, // secondes Unix, le frontend formate dans sa langue
      url,
      summary: cleanNewsText(item.contents),
      author: cleanNewsText(item.author, 80),
    });
  }
  out.sort((a, b) => b.date - a.date);
  return out.slice(0, NEWS_COUNT);
}

function newsJson(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      // Cache navigateur/CDN 1 h, tolérance de revalidation en arrière-plan.
      'Cache-Control': `public, max-age=${NEWS_CACHE_SECONDS}, stale-while-revalidate=86400`,
    },
  });
}

/* GET /api/news — jamais d'erreur visible côté site : si Steam est
   injoignable, on renvoie une liste vide (200) et le frontend garde
   sa section statique Patch 1.2 + DLC. fetchFn/cache injectables
   pour les tests. */
export async function handleNews(request, env, ctx, fetchFn) {
  const doFetch = fetchFn || ((...args) => fetch(...args));
  const cache = typeof caches !== 'undefined' && caches.default ? caches.default : null;
  const cacheKey = new Request(new URL('/api/news', request.url).toString());

  if (cache) {
    try {
      const hit = await cache.match(cacheKey);
      if (hit) return hit;
    } catch { /* cache indisponible : on continue sans */ }
  }

  let news = [];
  try {
    const res = await doFetch(STEAM_NEWS_URL, {
      headers: { Accept: 'application/json', 'User-Agent': 'satisfactory-calculateur.pages.dev (fan site)' },
      // Cache Cloudflare de la sous-requête Steam elle-même (1 h).
      cf: { cacheTtl: NEWS_CACHE_SECONDS, cacheEverything: true },
    });
    if (res && res.ok) news = parseSteamNews(await res.json());
  } catch {
    news = []; // fallback propre, pas d'écran d'erreur
  }

  const response = newsJson({ source: 'Steam', appId: STEAM_APP_ID, news });
  if (cache && news.length) {
    const put = cache.put(cacheKey, response.clone()).catch(() => {});
    if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(put);
    else await put;
  }
  return response;
}
