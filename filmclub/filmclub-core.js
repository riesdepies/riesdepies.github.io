// ============================================================
// FILMCLUB CORE — Gedeelde logica voor site.html, join.html,
// tv.html en de stille cloud-brug: Firebase, profielen,
// groepsessies, smaakprofiel-matching en TMDB-client.
// ============================================================
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import {
  getAuth, onAuthStateChanged, signInAnonymously, GoogleAuthProvider,
  signInWithRedirect, linkWithRedirect, getRedirectResult
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField,
  onSnapshot, serverTimestamp, collection, query, where, getDocs
} from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { FC_CONFIG } from './firebase-config.js';

export const cfg = FC_CONFIG;
export const TMDB_IMG = 'https://image.tmdb.org/t/p/';
export const IMG = (p, size) => (p ? TMDB_IMG + (size || 'w342') + p : '');
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export const GENRES = {
  28: 'Actie', 12: 'Avontuur', 16: 'Animatie', 35: 'Komedie', 80: 'Misdaad',
  99: 'Documentaire', 18: 'Drama', 10751: 'Familie', 14: 'Fantasy', 36: 'Historisch',
  27: 'Horror', 10402: 'Muziek', 9648: 'Mystery', 10749: 'Romantiek',
  878: 'Sciencefiction', 10770: 'TV-film', 53: 'Thriller', 10752: 'Oorlog', 37: 'Western'
};

let app = null, auth = null, db = null;
const profCache = {};

function fb() {
  if (!app) {
    app = initializeApp(cfg.firebase);
    auth = getAuth(app);
    db = getFirestore(app);
  }
  return { auth, db };
}

export function authReady() {
  fb();
  return new Promise(res => {
    const un = onAuthStateChanged(auth, u => { un(); res(u); });
  });
}

// Verwerkt de terugkeer van een Google-redirect (ook link-flow).
export async function handleRedirect() {
  fb();
  try {
    return await getRedirectResult(auth);
  } catch (e) {
    if (e && e.code === 'auth/credential-already-in-use') {
      await signInWithRedirect(auth, new GoogleAuthProvider());
    }
    return null;
  }
}

export async function ensureUser() {
  fb();
  await authReady();
  if (!auth.currentUser) await signInAnonymously(auth);
  const uid = auth.currentUser.uid;
  const ref = doc(db, 'users', uid);
  const s = await getDoc(ref);
  if (!s.exists()) {
    await setDoc(ref, {
      name: 'Gast',
      movies: {},
      entities: { genres: {}, people: {}, keywords: {}, decades: {} },
      taste: {},
      activeSession: null,
      updatedAt: serverTimestamp()
    });
  }
  return uid;
}

// Anonieme sessie upgraden naar Google zodat uid en profiel behouden blijven.
export async function googleLogin() {
  fb();
  await authReady();
  const p = new GoogleAuthProvider();
  const u = auth.currentUser;
  if (u && u.isAnonymous) {
    try { await linkWithRedirect(u, p); } catch (e) { await signInWithRedirect(auth, p); }
  } else {
    await signInWithRedirect(auth, p);
  }
}

export function myUid() {
  fb();
  return auth.currentUser ? auth.currentUser.uid : null;
}

// ---------- Profielen ----------
export function cachedProfile(uid) { return profCache[uid] || null; }

export async function getProfile(uid) {
  fb();
  const s = await getDoc(doc(db, 'users', uid));
  return s.exists() ? Object.assign({ uid }, s.data()) : null;
}

export function watchProfile(uid, cb, err) {
  fb();
  return onSnapshot(
    doc(db, 'users', uid),
    s => {
      if (s.exists()) {
        profCache[uid] = Object.assign({ uid }, s.data());
        cb(profCache[uid]);
      }
    },
    e => { if (err) err(e); }
  );
}

// Normaliseer een film (TMDB-object of lokale snapshot) naar het compacte cloud-formaat.
export function snap(m) {
  const kw = m.kw || (m.keywords || []).map(k => (Array.isArray(k) ? k : [k.id, k.name]));
  return {
    t: m.title || m.t || m.name || '',
    p: m.poster_path || m.p || '',
    g: m.genre_ids || m.g || (Array.isArray(m.genres) ? m.genres.map(x => x.id) : []),
    y: parseInt(String(m.release_date || m.y || '').slice(0, 4), 10) || 0,
    v: +(m.vote_average != null ? m.vote_average : (m.v || 0)),
    kw: kw.slice(0, 8),
    dir: m.dir || (m.director ? [m.director.id, m.director.name] : null)
  };
}

export function mergeMovies(a, b) {
  const out = Object.assign({}, a || {});
  for (const id in (b || {})) {
    const x = out[id], y = b[id];
    if (!x || (y.at || 0) >= (x.at || 0)) out[id] = Object.assign({}, x || {}, y);
  }
  return out;
}

export function mergeEntities(a, b, replace = false) {
  const out = {};
  ['genres', 'people', 'keywords', 'decades'].forEach(k => {
    out[k] = replace ? {} : Object.assign({}, (a || {})[k] || {});
    const src = (b || {})[k] || {};
    for (const id in src) {
      const cur = out[k][id];
      if (replace || !cur || (src[id].addedAt || 0) >= (cur.addedAt || 0)) {
        out[k][id] = src[id];
      }
    }
  });
  return out;
}

export async function saveMovies(uid, movies, entities, opts = {}) {
  fb();
  const cur = profCache[uid] || await getProfile(uid) || { movies: {}, entities: {} };
  const merged = mergeMovies(cur.movies, movies);
  const ents = mergeEntities(cur.entities, entities, !!opts.replaceEntities);
  await setDoc(
    doc(db, 'users', uid),
    {
      movies: merged,
      entities: ents,
      taste: computeTaste(merged),
      updatedAt: serverTimestamp()
    },
    { merge: true }
  );
}

// Eén vlag zetten vanuit join.html: 'w' (watchlist), 'l' (like), 'd' (dislike).
export async function setFlag(movie, flag, on) {
  const uid = myUid();
  const cur = profCache[uid] || await getProfile(uid) || { movies: {} };
  const id = String(movie.id);
  const old = (cur.movies || {})[id] || {};
  const m = Object.assign({ w: 0, l: 0, d: 0, h: 0 }, old, snap(movie), { at: Date.now() });
  m[flag] = on ? 1 : 0;
  if (flag === 'd' && on) m.l = 0;
  if (flag === 'l' && on) m.d = 0;
  await saveMovies(uid, { [id]: m });
}

export function computeProfileSummary(profile) {
  const mv = (profile && profile.movies) || {};
  const ent = (profile && profile.entities) || {};
  let watchlist = 0, likes = 0, dislikes = 0;
  for (const id in mv) {
    if (mv[id].w) watchlist++;
    if (mv[id].l) likes++;
    if (mv[id].d) dislikes++;
  }
  const entities =
    Object.keys(ent.genres || {}).length +
    Object.keys(ent.people || {}).length +
    Object.keys(ent.keywords || {}).length +
    Object.keys(ent.decades || {}).length;
  return { watchlist, likes, dislikes, entities };
}

// ---------- Sessies ----------
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

function genCode() {
  let c = '';
  for (let i = 0; i < 6; i++) c += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return c;
}

export async function createSession() {
  const uid = await ensureUser();
  let code;
  do {
    code = genCode();
  } while ((await getDoc(doc(db, 'sessions', code))).exists());
  await setDoc(doc(db, 'sessions', code), {
    code,
    hostUid: uid,
    state: 'picking',
    participants: {},
    proposals: [],
    lockedMovie: null,
    createdAt: serverTimestamp()
  });
  cleanupOld(uid);
  return code;
}

async function cleanupOld(uid) {
  try {
    const snapQ = await getDocs(query(collection(db, 'sessions'), where('hostUid', '==', uid)));
    const cut = Date.now() - 12 * 3600 * 1000;
    snapQ.forEach(d => {
      const c = d.data().createdAt;
      if (c && c.toMillis && c.toMillis() < cut) deleteDoc(d.ref);
    });
  } catch (_) {}
}

export function watchSession(code, cb, err) {
  fb();
  return onSnapshot(
    doc(db, 'sessions', code),
    s => cb(s.exists() ? s.data() : null),
    e => { if (err) err(e); }
  );
}

export async function joinSession(code, name) {
  const uid = await ensureUser();
  const sr = doc(db, 'sessions', code);
  const s = await getDoc(sr);
  if (!s.exists()) {
    throw new Error('Sessie niet gevonden. Controleer de code of open de TV-app opnieuw.');
  }
  await setDoc(
    doc(db, 'users', uid),
    { name, activeSession: code, updatedAt: serverTimestamp() },
    { merge: true }
  );
  await updateDoc(sr, {
    ['participants.' + uid]: { name, vote: null, joinedAt: Date.now() }
  });
  return uid;
}

export async function leaveSession(code) {
  const uid = myUid();
  if (!uid) return;
  await updateDoc(doc(db, 'sessions', code), { ['participants.' + uid]: deleteField() }).catch(() => {});
  await setDoc(doc(db, 'users', uid), { activeSession: null }, { merge: true }).catch(() => {});
}

export async function setVote(code, id) {
  await updateDoc(doc(db, 'sessions', code), { ['participants.' + myUid() + '.vote']: id });
}

export async function hostSet(code, fields) {
  await updateDoc(doc(db, 'sessions', code), fields);
}

export async function resetRound(code) {
  const s = await getDoc(doc(db, 'sessions', code));
  const ps = (s.data() && s.data().participants) || {};
  for (const k in ps) ps[k].vote = null;
  await updateDoc(doc(db, 'sessions', code), {
    state: 'picking',
    lockedMovie: null,
    participants: ps
  });
}

// ---------- Smaakprofiel & groeps-matching ----------
// Genre-affiniteit: like +1, watchlist +0.35, dislike -1.2 per genre, genormaliseerd.
export function computeTaste(movies) {
  const t = {};
  for (const id in (movies || {})) {
    const m = movies[id];
    const w = (m.l ? 1 : 0) + (m.w ? 0.35 : 0) - (m.d ? 1.2 : 0);
    if (!w) continue;
    for (const g of (m.g || [])) t[g] = (t[g] || 0) + w;
  }
  const mx = Math.max(1, ...Object.values(t).map(Math.abs));
  for (const k in t) t[k] = +(t[k] / mx).toFixed(3);
  return t;
}

// Kandidatenpool: vereniging van watchlists, minus elke dislike van een deelnemer.
export function buildPool(profiles) {
  const pool = {};
  for (const p of profiles) {
    for (const id in (p.movies || {})) {
      const m = p.movies[id];
      if (m.w) {
        if (!pool[id]) pool[id] = Object.assign({ id: +id, owners: [] }, m);
        pool[id].owners.push(p.name || 'Gast');
      }
    }
  }
  for (const p of profiles) {
    for (const id in (p.movies || {})) {
      if (p.movies[id].d) delete pool[id];
    }
  }
  return Object.values(pool);
}

// Persoonlijke score: genre-affiniteit + kwaliteit + eigen watchlist/like +
// expliciete voorkeuren (gelikete genres, decennia, regisseur/acteurs, keywords).
export function scoreFor(p, m) {
  const t = p.taste || {};
  const g = m.g || [];
  const aff = g.length ? g.reduce((s, x) => s + (t[x] || 0), 0) / g.length : 0;
  const q = Math.max(0, Math.min(1, ((m.v || 6) - 6) / 4)) * 0.35;
  const own = (p.movies || {})[m.id] || (p.movies || {})[String(m.id)] || {};
  const boost = Math.max(own.l ? 0.8 : 0, own.w ? 0.5 : 0);
  const e = p.entities || {};
  let ent = 0;
  if (g.some(x => (e.genres || {})[x])) ent += 0.45;
  if (m.y && (e.decades || {})[Math.floor(m.y / 10) * 10]) ent += 0.2;
  if (m.dir && (e.people || {})[m.dir[0]]) ent += 0.35;
  const kwHit = (m.kw || []).filter(k => (e.keywords || {})[k[0]]).length;
  ent += Math.min(0.45, kwHit * 0.15);
  return aff + q + boost + ent;
}

// Consensus = laagste score van alle deelnemers (maximin): iedereen moet hem willen zien.
export function rankAll(profiles) {
  const list = buildPool(profiles).map(m => {
    const ss = profiles.length ? profiles.map(p => scoreFor(p, m)) : [0];
    return Object.assign({}, m, {
      consensus: Math.min(...ss),
      total: ss.reduce((a, b) => a + b, 0)
    });
  });
  list.sort((a, b) => b.consensus - a.consensus || b.total - a.total);
  return list;
}

// "Voor jou": eigen smaak gewogen met de groepsconsensus.
export function rankFor(profiles, uid) {
  const me = profiles.find(p => p.uid === uid) || profiles[0];
  if (!me) return [];
  return rankAll(profiles)
    .map(m => Object.assign({}, m, { personal: 0.55 * scoreFor(me, m) + 0.45 * m.consensus }))
    .sort((a, b) => b.personal - a.personal);
}

export const pct = c => Math.round(Math.max(0, Math.min(1, (c + 1) / 3.2)) * 100);

// ---------- TMDB-client (met key-fallback, rate-limit backoff, cache & concurrency-gate) ----------
const apiCache = new Map();
const keyList = (cfg.tmdbKeys && cfg.tmdbKeys.length ? cfg.tmdbKeys : [cfg.tmdbKey]).filter(Boolean);
let keyIdx = 0;

const gate = (() => {
  let active = 0;
  const queue = [];
  const pump = () => {
    while (active < 6 && queue.length) {
      const job = queue.shift();
      active++;
      job.fn().then(job.res, job.rej).finally(() => { active--; pump(); });
    }
  };
  return fn => new Promise((res, rej) => { queue.push({ fn, res, rej }); pump(); });
})();

async function rawTmdb(path, params, opts = {}) {
  const cleanPath = String(path).replace(/^\/+/, '');
  const lang = opts.lang !== undefined ? opts.lang : 'nl-NL';
  let lastErr = null;

  for (let attempt = 0; attempt < 4; attempt++) {
    const u = new URL('https://api.themoviedb.org/3/' + cleanPath);
    u.searchParams.set('api_key', keyList[keyIdx % keyList.length]);
    if (lang) u.searchParams.set('language', lang);
    for (const [k, v] of Object.entries(params || {})) {
      if (v !== undefined && v !== null && v !== '') u.searchParams.set(k, String(v));
    }

    let resp;
    try {
      resp = await fetch(u.toString(), { signal: opts.signal });
    } catch (e) {
      if (opts.signal && opts.signal.aborted) throw e;
      lastErr = e;
      keyIdx = (keyIdx + 1) % keyList.length;
      await new Promise(r => setTimeout(r, 150));
      continue;
    }

    if (resp.ok) return resp.json();

    if (resp.status === 401 || resp.status === 403) {
      lastErr = new Error('TMDB-fout ' + resp.status);
      if (keyList.length < 2) break;
      keyIdx = (keyIdx + 1) % keyList.length;
      continue;
    }

    if (resp.status === 429) {
      lastErr = new Error('TMDB-fout 429');
      const ra = parseFloat(resp.headers.get('Retry-After') || '1');
      const waitSec = Math.max(0.5, Math.min(5, isNaN(ra) ? 1 : ra));
      await new Promise(r => setTimeout(r, waitSec * 1000));
      continue;
    }

    throw new Error('TMDB-fout ' + resp.status);
  }
  throw lastErr || new Error('TMDB-fout');
}

export function tmdb(path, params = {}, opts = {}) {
  const cleanPath = String(path).replace(/^\/+/, '');
  const lang = opts.lang !== undefined ? opts.lang : 'nl-NL';
  const cacheKey = cleanPath + '|' + JSON.stringify(params || {}) + '|' + lang;
  if (opts.cache !== false && apiCache.has(cacheKey)) {
    return Promise.resolve(apiCache.get(cacheKey));
  }
  return gate(() => rawTmdb(cleanPath, params, opts)).then(data => {
    if (opts.cache !== false) {
      apiCache.set(cacheKey, data);
      if (apiCache.size > 360) apiCache.delete(apiCache.keys().next().value);
    }
    return data;
  });
}

export function clearTmdbCache() {
  apiCache.clear();
}

export function pickTrailer(videos) {
  const list = videos || [];
  return list.find(v => v.site === 'YouTube' && v.type === 'Trailer' && v.official)
    || list.find(v => v.site === 'YouTube' && v.type === 'Trailer')
    || list.find(v => v.site === 'YouTube' && v.type === 'Teaser')
    || list.find(v => v.site === 'YouTube')
    || null;
}

export async function findTrailer(id, localVideos) {
  let tr = pickTrailer(localVideos || []);
  if (tr) return tr;
  try {
    const d = await tmdb('movie/' + id + '/videos', {}, { lang: 'en-US' });
    tr = pickTrailer(d.results || []);
    if (tr) return tr;
  } catch (_) {}
  try {
    const d = await tmdb('movie/' + id + '/videos', {}, { lang: '' });
    tr = pickTrailer(d.results || []);
  } catch (_) {}
  return tr || null;
}
