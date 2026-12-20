// ============================================================
// FILMCLUB CLOUD-BRUG — koppelt het bestaande S-object uit
// filmclub.html aan Firestore. Wordt aangeroepen door het
// integratie-snippet (plakken IN filmclub.html).
//
// S-vorm (uit de bestaande app):
//   S.watchlist / S.likes.movies / S.dislikes / S.hidden  = map id → snapshot
//   S.likes.genres / people / keywords / decades          = map id → {name, addedAt}
// Cloud-vorm: users/{uid}.movies[id] = {t,p,g,y,v,kw,dir, w,l,d,h, at}
// ============================================================
import { ensureUser, watchProfile, saveMovies, myUid, snap, cachedProfile } from './filmclub-core.js';

let applying = false;      // bezig cloud → lokaal toe te passen
let lastPush = 0;          // tijdstip van laatste lokale push (echo-onderdrukking)
let lastJson = '';         // laatste toegepaste cloud-snapshot

export async function init(onRemote){
  const uid = await ensureUser();
  watchProfile(uid, p => {
    if(Date.now() - lastPush < 800) return;          // eigen echo negeren
    const j = JSON.stringify([p.movies || {}, p.entities || {}]);
    if(j === lastJson) return;                        // niets nieuws → geen lus
    lastJson = j;
    applying = true;
    try { onRemote(p); } finally { applying = false; }
  });
  return uid;
}

// Lokale state → cloud. Onveranderde films behouden hun oude tijdstip,
// verwijderde films krijgen tombstones (alle vlaggen 0).
export function pushProfile(S){
  if(applying) return;
  lastPush = Date.now();
  const uid = myUid();
  const cur = cachedProfile(uid) || { movies:{} };
  const movies = {};
  const add = (map, flag) => {
    for(const id in (map || {})){
      const e = movies[id] || (movies[id] = Object.assign({ w:0, l:0, d:0, h:0, at:0 }, snap(map[id])));
      e[flag] = 1;
    }
  };
  add(S.watchlist, 'w'); add(S.likes.movies, 'l'); add(S.dislikes, 'd'); add(S.hidden, 'h');
  for(const id in movies){
    const old = (cur.movies || {})[id];
    const same = old && old.w === movies[id].w && old.l === movies[id].l &&
                 old.d === movies[id].d && old.h === movies[id].h;
    movies[id].at = same ? (old.at || 0) : Date.now();
  }
  for(const id in (cur.movies || {})){
    const o = cur.movies[id];
    if(!movies[id] && (o.w || o.l || o.d || o.h))
      movies[id] = Object.assign({}, o, { w:0, l:0, d:0, h:0, at: Date.now() });
  }
  const entities = {
    genres: S.likes.genres || {}, people: S.likes.people || {},
    keywords: S.likes.keywords || {}, decades: S.likes.decades || {}
  };
  saveMovies(uid, movies, entities).catch(e => console.warn('Filmclub cloud push:', e));
}

// Cloud → lokale state. Bestaande (rijkere) lokale snapshots blijven intact;
// alleen het lidmaatschap van watchlist/likes/dislikes/hidden wordt bijgewerkt.
export function applyToState(S, p){
  const mv = p.movies || {};
  const ensure = (map, id, m) => {
    if(!map[id]) map[id] = {
      id: +id, title: m.t, poster_path: m.p, genre_ids: m.g || [],
      release_date: m.y ? (m.y + '-01-01') : '', vote_average: m.v || 0,
      addedAt: m.at || Date.now(),
      director: m.dir ? { id: m.dir[0], name: m.dir[1] } : null,
      keywords: (m.kw || []).map(k => ({ id: k[0], name: k[1] }))
    };
  };
  for(const id in mv){
    const m = mv[id];
    if(m.w) ensure(S.watchlist, id, m); else delete S.watchlist[id];
    if(m.l) ensure(S.likes.movies, id, m); else delete S.likes.movies[id];
    if(m.d) ensure(S.dislikes, id, m); else delete S.dislikes[id];
    if(m.h) ensure(S.hidden, id, m); else delete S.hidden[id];
  }
  const ent = p.entities || {};
  ['genres','people','keywords','decades'].forEach(k => Object.assign(S.likes[k], ent[k] || {}));
}

// 📺-knop in de topbar van de bestaande webapp → samen-kies-modus.
export function addTvButton(){
  const bar = document.querySelector('.bar');
  if(!bar || document.getElementById('fc-tv-btn')) return;
  const b = document.createElement('button');
  b.id = 'fc-tv-btn'; b.className = 'hbtn';
  b.title = 'TV-sessie'; b.setAttribute('aria-label', 'TV-sessie');
  b.textContent = '📺'; b.style.fontSize = '17px';
  b.addEventListener('click', () => { location.href = 'join.html'; });
  bar.appendChild(b);
}
