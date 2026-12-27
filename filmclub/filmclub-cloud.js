// ============================================================
// FILMCLUB CLOUD-BRUG — Stille achtergrondsynchronisatie tussen
// het lokale smaakprofiel in site.html en Firestore (users/{uid}).
// Werkt volledig onafhankelijk: geen UI-knoppen, geen TV-knop.
// ============================================================
import {
  ensureUser, watchProfile, saveMovies, myUid, snap, cachedProfile
} from './filmclub-core.js';

let applying = false;
let lastPush = 0;
let lastJson = '';
let pushTimer = null;
let pendingState = null;

export async function init(onRemote) {
  const uid = await ensureUser();
  watchProfile(
    uid,
    profile => {
      if (Date.now() - lastPush < 800) return;
      const snapshotJson = JSON.stringify([profile.movies || {}, profile.entities || {}]);
      if (snapshotJson === lastJson) return;
      lastJson = snapshotJson;
      applying = true;
      try {
        if (onRemote) onRemote(profile);
      } finally {
        applying = false;
      }
    },
    err => console.warn('Filmclub cloud luisterfout:', err)
  );
  return uid;
}

// Lokale state naar Firestore pushen. Onveranderde films behouden hun tijdstip;
// verwijderde films krijgen een tombstone (alle vlaggen 0) zodat TV-sessies synchroon blijven.
export function pushProfile(S) {
  if (applying || !S) return;
  const uid = myUid();
  if (!uid) return;
  lastPush = Date.now();

  const cur = cachedProfile(uid) || { movies: {} };
  const movies = {};

  const add = (map, flag) => {
    for (const id in (map || {})) {
      const entry = movies[id] || (movies[id] = Object.assign({ w: 0, l: 0, d: 0, h: 0, at: 0 }, snap(map[id])));
      entry[flag] = 1;
    }
  };

  add(S.watchlist, 'w');
  add(S.likes && S.likes.movies, 'l');
  add(S.dislikes, 'd');
  add(S.hidden, 'h');

  // Zorg dat like en dislike elkaar uitsluiten (dislike wint indien ooit dubbel aanwezig)
  for (const id in movies) {
    if (movies[id].d) movies[id].l = 0;
    const old = (cur.movies || {})[id];
    const same = old &&
      old.w === movies[id].w &&
      old.l === movies[id].l &&
      old.d === movies[id].d &&
      old.h === movies[id].h;
    movies[id].at = same ? (old.at || 0) : Date.now();
  }

  for (const id in (cur.movies || {})) {
    const o = cur.movies[id];
    if (!movies[id] && (o.w || o.l || o.d || o.h)) {
      movies[id] = Object.assign({}, o, { w: 0, l: 0, d: 0, h: 0, at: Date.now() });
    }
  }

  const likes = S.likes || {};
  const entities = {
    genres: likes.genres || {},
    people: likes.people || {},
    keywords: likes.keywords || {},
    decades: likes.decades || {}
  };

  lastJson = JSON.stringify([movies, entities]);
  saveMovies(uid, movies, entities, { replaceEntities: true }).catch(e => {
    console.warn('Filmclub cloud push overgeslagen:', e);
  });
}

// Gebundelde push voor snelle reeksen tikken op de persoonlijke website.
export function schedulePush(S, delayMs = 350) {
  pendingState = S;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => {
    const target = pendingState;
    pendingState = null;
    if (target) pushProfile(target);
  }, delayMs);
}

export function flushPush() {
  if (pushTimer && pendingState) {
    clearTimeout(pushTimer);
    pushTimer = null;
    const target = pendingState;
    pendingState = null;
    pushProfile(target);
  }
}

// Cloud-profiel toepassen op lokale state S, met behoud van rijkere lokale snapshots.
export function applyToState(S, profile) {
  if (!S || !profile) return;
  const mv = profile.movies || {};

  const ensure = (map, id, m) => {
    if (!map[id]) {
      map[id] = {
        id: +id,
        title: m.t,
        poster_path: m.p,
        genre_ids: m.g || [],
        release_date: m.y ? (m.y + '-01-01') : '',
        vote_average: m.v || 0,
        vote_count: 1,
        addedAt: m.at || Date.now(),
        director: m.dir ? { id: m.dir[0], name: m.dir[1] } : null,
        keywords: (m.kw || []).map(k => ({ id: k[0], name: k[1] }))
      };
    }
  };

  for (const id in mv) {
    const m = mv[id];
    if (m.w) ensure(S.watchlist, id, m); else delete S.watchlist[id];
    if (m.l && !m.d) ensure(S.likes.movies, id, m); else delete S.likes.movies[id];
    if (m.d) {
      delete S.likes.movies[id];
      ensure(S.dislikes, id, m);
    } else {
      delete S.dislikes[id];
    }
    if (m.h) ensure(S.hidden, id, m); else delete S.hidden[id];
  }

  const ent = profile.entities || {};
  if (!S.likes) S.likes = { movies: {}, people: {}, genres: {}, keywords: {}, decades: {} };
  ['genres', 'people', 'keywords', 'decades'].forEach(k => {
    if (ent[k]) S.likes[k] = Object.assign({}, ent[k]);
  });
}
