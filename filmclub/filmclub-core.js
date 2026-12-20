// ============================================================
// FILMCLUB CORE — gedeelde logica voor tv.html, join.html en de
// cloud-brug: Firebase, profielen, sessies en het matching-algoritme.
// ============================================================
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, onAuthStateChanged, signInAnonymously, GoogleAuthProvider,
         signInWithRedirect, linkWithRedirect, getRedirectResult }
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, updateDoc, deleteDoc, deleteField,
         onSnapshot, serverTimestamp, collection, query, where, getDocs }
  from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
import { FC_CONFIG } from './firebase-config.js';

export const cfg = FC_CONFIG;
let app = null, auth = null, db = null;
const profCache = {};

function fb(){
  if(!app){ app = initializeApp(cfg.firebase); auth = getAuth(app); db = getFirestore(app); }
  return { auth, db };
}
export function authReady(){
  fb();
  return new Promise(res => { const un = onAuthStateChanged(auth, u => { un(); res(u); }); });
}
// Verwerkt de terugkeer van een Google-redirect (ook link-flow).
export async function handleRedirect(){
  fb();
  try { return await getRedirectResult(auth); }
  catch(e){
    if(e && e.code === 'auth/credential-already-in-use'){
      await signInWithRedirect(auth, new GoogleAuthProvider());
    }
    return null;
  }
}
export async function ensureUser(){
  fb(); await authReady();
  if(!auth.currentUser) await signInAnonymously(auth);
  const uid = auth.currentUser.uid;
  const ref = doc(db, 'users', uid);
  const s = await getDoc(ref);
  if(!s.exists()){
    await setDoc(ref, { name:'Gast', movies:{}, entities:{genres:{},people:{},keywords:{},decades:{}},
                        taste:{}, activeSession:null, updatedAt:serverTimestamp() });
  }
  return uid;
}
// Anonieme sessie upgraden naar Google zodat uid (en profiel) gelijk blijft.
export async function googleLogin(){
  fb(); await authReady();
  const p = new GoogleAuthProvider();
  const u = auth.currentUser;
  if(u && u.isAnonymous){
    try { await linkWithRedirect(u, p); } catch(e){ await signInWithRedirect(auth, p); }
  } else { await signInWithRedirect(auth, p); }
}
export function myUid(){ fb(); return auth.currentUser ? auth.currentUser.uid : null; }

// ---------- profielen ----------
export function cachedProfile(uid){ return profCache[uid] || null; }
export async function getProfile(uid){
  fb();
  const s = await getDoc(doc(db, 'users', uid));
  return s.exists() ? Object.assign({ uid }, s.data()) : null;
}
export function watchProfile(uid, cb, err){
  fb();
  return onSnapshot(doc(db, 'users', uid),
    s => { if(s.exists()){ profCache[uid] = Object.assign({ uid }, s.data()); cb(profCache[uid]); } },
    e => { if(err) err(e); });
}
// Normaliseer een film (TMDB-object of bestaande app-snapshot) naar cloud-formaat.
export function snap(m){
  const kw = m.kw || (m.keywords || []).map(k => Array.isArray(k) ? k : [k.id, k.name]);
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
export function mergeMovies(a, b){
  const out = Object.assign({}, a || {});
  for(const id in (b || {})){
    const x = out[id], y = b[id];
    if(!x || (y.at || 0) >= (x.at || 0)) out[id] = Object.assign({}, x || {}, y);
  }
  return out;
}
export function mergeEntities(a, b){
  const out = {};
  ['genres','people','keywords','decades'].forEach(k => {
    out[k] = Object.assign({}, (a || {})[k] || {});
    const src = (b || {})[k] || {};
    for(const id in src){
      const cur = out[k][id];
      if(!cur || (src[id].addedAt || 0) >= (cur.addedAt || 0)) out[k][id] = src[id];
    }
  });
  return out;
}
export async function saveMovies(uid, movies, entities){
  fb();
  const cur = profCache[uid] || await getProfile(uid) || { movies:{}, entities:{} };
  const merged = mergeMovies(cur.movies, movies);
  const ents = mergeEntities(cur.entities, entities);
  await setDoc(doc(db, 'users', uid),
    { movies: merged, entities: ents, taste: computeTaste(merged), updatedAt: serverTimestamp() },
    { merge: true });
}
// Eén vlag zetten vanuit join.html: 'w' (watchlist), 'l' (like), 'd' (dislike).
export async function setFlag(movie, flag, on){
  const uid = myUid();
  const cur = profCache[uid] || await getProfile(uid) || { movies:{} };
  const id = String(movie.id);
  const old = (cur.movies || {})[id] || {};
  const m = Object.assign({ w:0, l:0, d:0, h:0 }, old, snap(movie), { at: Date.now() });
  m[flag] = on ? 1 : 0;
  if(flag === 'd' && on) m.l = 0;
  if(flag === 'l' && on) m.d = 0;
  await saveMovies(uid, { [id]: m });
}

// ---------- sessies ----------
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function genCode(){
  let c = '';
  for(let i = 0; i < 6; i++) c += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  return c;
}
export async function createSession(){
  const uid = await ensureUser();
  let code;
  do { code = genCode(); } while((await getDoc(doc(db, 'sessions', code))).exists());
  await setDoc(doc(db, 'sessions', code), {
    code, hostUid: uid, state: 'picking', participants: {}, proposals: [],
    lockedMovie: null, createdAt: serverTimestamp()
  });
  cleanupOld(uid);
  return code;
}
async function cleanupOld(uid){
  try {
    const snapQ = await getDocs(query(collection(db, 'sessions'), where('hostUid', '==', uid)));
    const cut = Date.now() - 12 * 3600 * 1000;
    snapQ.forEach(d => {
      const c = d.data().createdAt;
      if(c && c.toMillis && c.toMillis() < cut) deleteDoc(d.ref);
    });
  } catch(e){}
}
export function watchSession(code, cb, err){
  fb();
  return onSnapshot(doc(db, 'sessions', code), s => cb(s.exists() ? s.data() : null), e => { if(err) err(e); });
}
export async function joinSession(code, name){
  const uid = await ensureUser();
  const sr = doc(db, 'sessions', code);
  const s = await getDoc(sr);
  if(!s.exists()) throw new Error('Sessie niet gevonden. Controleer de code of open de TV-app opnieuw.');
  await setDoc(doc(db, 'users', uid), { name, activeSession: code, updatedAt: serverTimestamp() }, { merge: true });
  await updateDoc(sr, { ['participants.' + uid]: { name, vote: null, joinedAt: Date.now() } });
  return uid;
}
export async function leaveSession(code){
  const uid = myUid(); if(!uid) return;
  await updateDoc(doc(db, 'sessions', code), { ['participants.' + uid]: deleteField() }).catch(() => {});
  await setDoc(doc(db, 'users', uid), { activeSession: null }, { merge: true }).catch(() => {});
}
export async function setVote(code, id){
  await updateDoc(doc(db, 'sessions', code), { ['participants.' + myUid() + '.vote']: id });
}
export async function hostSet(code, fields){ await updateDoc(doc(db, 'sessions', code), fields); }
export async function resetRound(code){
  const s = await getDoc(doc(db, 'sessions', code));
  const ps = s.data().participants || {};
  for(const k in ps) ps[k].vote = null;
  await updateDoc(doc(db, 'sessions', code), { state: 'picking', lockedMovie: null, participants: ps });
}

// ---------- smaakprofiel & matching ----------
// Genre-affiniteit: like +1, watchlist +0.35, dislike −1.2 per genre, genormaliseerd.
export function computeTaste(movies){
  const t = {};
  for(const id in (movies || {})){
    const m = movies[id];
    const w = (m.l ? 1 : 0) + (m.w ? 0.35 : 0) - (m.d ? 1.2 : 0);
    if(!w) continue;
    for(const g of (m.g || [])) t[g] = (t[g] || 0) + w;
  }
  const mx = Math.max(1, ...Object.values(t).map(Math.abs));
  for(const k in t) t[k] = +(t[k] / mx).toFixed(3);
  return t;
}
// Kandidatenpool: unión van watchlists, minus élke dislike van een deelnemer.
export function buildPool(profiles){
  const pool = {};
  for(const p of profiles) for(const id in (p.movies || {})){
    const m = p.movies[id];
    if(m.w){
      if(!pool[id]) pool[id] = Object.assign({ id: +id, owners: [] }, m);
      pool[id].owners.push(p.name || '?');
    }
  }
  for(const p of profiles) for(const id in (p.movies || {}))
    if(p.movies[id].d) delete pool[id];
  return Object.values(pool);
}
// Persoonlijke score: genre-affiniteit + kwaliteit + eigen watchlist/like +
// expliciete voorkeuren (gelikete genres, decennia, regisseur, keywords).
export function scoreFor(p, m){
  const t = p.taste || {}, g = m.g || [];
  const aff = g.length ? g.reduce((s, x) => s + (t[x] || 0), 0) / g.length : 0;
  const q = Math.max(0, Math.min(1, ((m.v || 6) - 6) / 4)) * 0.35;
  const own = (p.movies || {})[m.id] || {};
  const boost = Math.max(own.l ? 0.8 : 0, own.w ? 0.5 : 0);
  const e = p.entities || {};
  let ent = 0;
  if(g.some(x => (e.genres || {})[x])) ent += 0.45;
  if(m.y && (e.decades || {})[Math.floor(m.y / 10) * 10]) ent += 0.2;
  if(m.dir && (e.people || {})[m.dir[0]]) ent += 0.35;
  const kwHit = (m.kw || []).filter(k => (e.keywords || {})[k[0]]).length;
  ent += Math.min(0.45, kwHit * 0.15);
  return aff + q + boost + ent;
}
// Consensus = laagste score van alle deelnemers (maximin): iedereen moet 'm willen.
export function rankAll(profiles){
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
// "Voor jou": eigen smaak gewogen met de groepsconsensus (de doorsnede).
export function rankFor(profiles, uid){
  const me = profiles.find(p => p.uid === uid) || profiles[0];
  if(!me) return [];
  return rankAll(profiles)
    .map(m => Object.assign({}, m, { personal: 0.55 * scoreFor(me, m) + 0.45 * m.consensus }))
    .sort((a, b) => b.personal - a.personal);
}
export const pct = c => Math.round(Math.max(0, Math.min(1, (c + 1) / 3.2)) * 100);

// ---------- TMDB & hulpjes ----------
// Net als in filmclub.html: meerdere TMDB-keys met automatische fallback.
// Bij 401/403 (ongeldige/uitgeputte key) wisselt hij naar de volgende key,
// bij 429 (rate limit) wacht hij even en probeert dezelfde aanroep opnieuw.
let tmdbKeyIdx = 0;
export async function tmdb(path, params){
  const keys = (cfg.tmdbKeys && cfg.tmdbKeys.length ? cfg.tmdbKeys : [cfg.tmdbKey]).filter(Boolean);
  let lastErr = null;
  for(let attempt = 0; attempt < 4; attempt++){
    const u = new URL('https://api.themoviedb.org/3/' + path);
    u.searchParams.set('api_key', keys[tmdbKeyIdx % keys.length]);
    u.searchParams.set('language', 'nl-NL');
    for(const k in (params || {})) u.searchParams.set(k, params[k]);
    let resp;
    try{
      resp = await fetch(u);
    }catch(e){
      throw e; // netwerkfout: key-wissel helpt niet
    }
    if(resp.ok) return resp.json();
    if(resp.status === 401 || resp.status === 403){
      lastErr = new Error('TMDB-fout ' + resp.status);
      if(keys.length < 2) break;           // geen fallback-key aanwezig
      tmdbKeyIdx = (tmdbKeyIdx + 1) % keys.length; // wissel van key en probeer opnieuw
      continue;
    }
    if(resp.status === 429){
      lastErr = new Error('TMDB-fout 429');
      await new Promise(res => setTimeout(res, 1000)); // rate limit: even wachten
      continue;
    }
    throw new Error('TMDB-fout ' + resp.status);
  }
  throw lastErr || new Error('TMDB-fout');
}
export const IMG = (p, s) => p ? ('https://image.tmdb.org/t/p/' + (s || 'w342') + p) : '';
export const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g,
  c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
export const GENRES = {28:'Actie',12:'Avontuur',16:'Animatie',35:'Komedie',80:'Misdaad',99:'Documentaire',
  18:'Drama',10751:'Familie',14:'Fantasy',36:'Historisch',27:'Horror',10402:'Muziek',9648:'Mystery',
  10749:'Romantiek',878:'Sciencefiction',10770:'TV-film',53:'Thriller',10752:'Oorlog',37:'Western'};
