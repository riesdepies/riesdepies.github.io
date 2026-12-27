// ============================================================
// FILMCLUB — Persoonlijke webapp met geïntegreerde TV-sessie.
// Feed, favorieten en watchlist blijven volledig werken; de
// "Samen"-tab en groepssuggesties wegen live mee met alle
// deelnemers zodra je gejoined bent (QR: site.html?code=XXXX).
// ============================================================
import * as FC from './filmclub-core.js';
import { mountSprite, icon, emptyHTML, createToaster, vibe, debounce, sleep, clamp, initialsOf } from './filmclub-ui.js';
const $ = s => document.querySelector(s);
const $$ = s => Array.from(document.querySelectorAll(s));
const { esc, IMG } = FC;
const NONLATIN = /[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af\u0400-\u04FF\u0600-\u06FF\u0590-\u05FF\u0E00-\u0E7F]/;
const todayISO = () => new Date().toISOString().slice(0, 10);
const daysAgoISO = n => new Date(Date.now() - n * 864e5).toISOString().slice(0, 10);
const MIN_YEAR = 1920;
const MAX_YEAR = new Date().getFullYear();
const MAX_DEC = Math.floor(MAX_YEAR / 10) * 10;
const PAD = 11;
const SKEY = 'filmclub:v11';
mountSprite();
const toast = createToaster($('#toasts'));
/* ---------------- Meertaligheid (NL / EN) ---------------- */
const DICT = {
nl: {
home: 'Home', favs: 'Favorieten', watch: 'Watchlist', session: 'Samen',
searchPh: 'Zoek op titel, acteur, regisseur...', clear: 'Wissen', filters: 'Filters', settings: 'Instellingen',
loadingMore: 'Meer films laden...', feedEnd: 'Einde van de feed — pas je filters aan voor meer.', toTop: 'Terug omhoog',
errTitle: 'Kon films niet laden', errBody: 'Controleer je verbinding en probeer het opnieuw.', retry: 'Opnieuw proberen', offline: 'Geen internetverbinding',
credit: 'Gegevens & beelden',
fRating: 'Waardering (TMDB)', any: 'Alle', fEra: 'Tijdperk', eraAll: 'Alle jaren',
fObs: 'Obscuriteit', obsAll: 'Alles', obsBroad: 'Brede mix', obsLess: 'Minder bekend', obsCult: 'Cult & obscuur', obsDeep: 'Diep verborgen', obsHint: 'Maximaal circa {n} beoordelingen op TMDB',
reset: 'Resetten', apply: 'Toepassen', done: 'Klaar',
interfaceLang: 'Interfacetaal', motion: 'Animaties', motionHint: 'Beweging en overgangen',
resetData: 'Wis alle voorkeuren', resetDataHint: 'Favorieten, dislikes, verborgen en Watchlist', resetDone: 'Voorkeuren gewist',
prevDec: 'Eerdere decennia', nextDec: 'Latere decennia',
like: 'Favoriet', dislike: 'Niet leuk', hide: 'Verbergen', mylist: 'Watchlist', trailer: 'Trailer',
hideDone: 'Film verborgen', dislikeDone: 'Niet leuk — je feed past zich aan',
story: 'Verhaal', readMore: 'Meer lezen', readLess: 'Minder lezen', enNote: 'Engelse tekst — nog niet vertaald',
director: 'Regisseur', cast: 'Cast', genresSferen: 'Genres & sferen', similar: 'Soortgelijke films', seeAll: 'Bekijk alles',
interest: 'Vind je dit ook interessant?', iDirector: 'Regisseur', iActor: 'Acteur', iGenre: 'Genre', iEra: 'Periode',
back: 'Terug', filmsBy: 'Films van {name}', similarTo: 'Soortgelijk aan {title}',
roleDirector: 'Regisseur', roleActor: 'Acteur', roleCrew: 'Filmmaker', born: 'Geboren {d} · {p}',
why: 'Afgestemd op je smaak', whyLine: 'Op basis van: {items}',
segMovies: 'Films', segPeople: 'Mensen', segVibes: 'Sferen', segHidden: 'Verborgen', hiddenNote: 'Deze films zie je nergens meer terug in de app.',
emptyFavT: 'Nog geen favorieten', emptyFavB: 'Tik op het hartje bij een film — hij verschijnt hier en verfijnt direct je smaakprofiel.',
emptyPeopleT: 'Nog geen makers geliket', emptyPeopleB: 'Like een regisseur of acteur op een filmpagina om meer van hun werk te zien.',
emptyVibesT: 'Nog geen sferen geliket', emptyVibesB: 'Like genres, onderwerpen of tijdperken op een filmpagina.',
emptyHiddenT: 'Niets verborgen', emptyHiddenB: 'Tik op het oog-icoon bij een film om hem overal te verbergen.',
emptyWatchT: 'Je Watchlist is leeg', emptyWatchB: 'Tik op het bladwijzertje bij een film om hem te bewaren voor een filmavond.',
goDiscover: 'Ontdek films',
addedFav: 'Toegevoegd aan favorieten', removedFav: 'Verwijderd uit favorieten', addedWatch: 'Toegevoegd aan Watchlist', removedWatch: 'Verwijderd uit Watchlist',
unhidden: 'Weer zichtbaar', undo: 'Ongedaan maken',
entityLiked: '{name} toegevoegd aan je smaakprofiel', entityUnliked: '{name} verwijderd uit je smaakprofiel',
searching: 'Zoeken...', searchCount: 'Circa {n} resultaten',
noResultsT: 'Niets gevonden', noResultsB: 'Geen films voor "{q}" met deze filters. Probeer iets anders of wis je filters.',
endSmall: 'Dat was alles', genres: 'Genres', themes: 'Onderwerpen',
suggHead: 'Suggestie', suggNext: 'Nieuwe suggestie', fabAria: 'Willekeurige filmsuggestie op basis van je smaak',
banner: 'Samen kiezen', participants: 'deelnemers', fabAriaGroup: 'Groepssuggestie op basis van iedereen',
joinTitle: 'Deelnemen aan TV-sessie',
joinSub: 'Scan de QR-code op de TV of vul de 6-tekens sessiecode in. Je krijgt direct groepssuggesties en kunt gewoon blijven browsen; jouw smaakprofiel en watchlist wegen mee in de groepskeuze.',
joinDivider: 'of synchroniseer tussen apparaten',
codePh: 'SESSIECODE', namePh: 'Jouw naam', joinBtn: 'Deelnemen', connecting: 'Verbinden...', google: 'Inloggen met Google',
leave: 'Verlaten', left: 'Sessie verlaten', sessEnded: 'De TV-sessie is beëindigd. Open de TV-app opnieuw voor een nieuwe sessie.',
legendVote: 'Jouw stem', legendDislike: 'Verwijder voor iedereen', tabSamen: 'Samen', tabJij: 'Voor jou',
gsCta: 'Groepssuggestie', gsEmptyT: 'Nog geen groepssuggesties', gsEmptyB: 'Voeg films toe aan je watchlist of zoek hieronder een titel — de groepssuggesties verschijnen vanzelf.',
gsWhy: 'Waarom deze?', gsOwners: 'Op de watchlist van {names}', gsFromGroup: 'Afgestemd op ieders smaakprofiel', gsShared: 'Geliefd bij de groep: {items}',
gsHint: 'Zodra iedereen op dezelfde film stemt, verschijnt hij groot op de TV.',
gsVote: 'Stem op deze film', gsVoted: 'Jij hebt gestemd', gsNext: 'Nieuwe groepssuggestie', gsTally: '{n}/{t} stemmen', voteThis: 'Deze',
watchlistOf: 'Watchlist van', noCandT: 'Nog geen kandidaten',
noCandB: 'Voeg films toe via de zoekbalk hierboven of bewaar films op je persoonlijke watchlist. Ze verschijnen direct bij iedereen in de sessie.',
noResultsSess: 'Geen films gevonden voor deze zoekterm.', searchSessPh: 'Film zoeken en aan je watchlist toevoegen...',
lockedToast: 'Iedereen is akkoord — {title} gekozen!', newRound: 'Nieuwe ronde', newRoundStarted: 'Nieuwe ronde gestart',
resetFail: 'Nieuwe ronde starten mislukt', roundDone: 'Deze ronde is afgerond — start een nieuwe ronde',
syncLine: 'Smaakprofiel actief op TV:', chosenKicker: 'Iedereen is akkoord', enjoy: 'Veel kijkplezier',
lockedHint: 'Nieuwe ronde starten? Druk op BACK op de TV-afstandsbediening.', tmdbLink: 'Bekijk op TMDB',
step1: 'Scan de QR-code op de TV', step2: 'Ontvang direct groepssuggesties', step3: 'Iedereen akkoord = film op TV',
joinedToast: 'Verbonden met TV-sessie {code}', voteGiven: 'Jouw stem is doorgegeven', voteWithdrawn: 'Stem ingetrokken', voteFail: 'Stem mislukt: {msg}',
watchOf: 'op watchlist', favsWord: 'favorieten', prefsWord: 'voorkeuren'
},
en: {
home: 'Home', favs: 'Favorites', watch: 'Watchlist', session: 'Together',
searchPh: 'Search by title, actor, director...', clear: 'Clear', filters: 'Filters', settings: 'Settings',
loadingMore: 'Loading more films...', feedEnd: 'End of the feed — adjust your filters for more.', toTop: 'Back to top',
errTitle: 'Could not load films', errBody: 'Check your connection and try again.', retry: 'Try again', offline: 'No internet connection',
credit: 'Data & images',
fRating: 'Rating (TMDB)', any: 'Any', fEra: 'Era', eraAll: 'All years',
fObs: 'Obscurity', obsAll: 'Everything', obsBroad: 'Broad mix', obsLess: 'Less known', obsCult: 'Cult & obscure', obsDeep: 'Deeply hidden', obsHint: 'Up to circa {n} ratings on TMDB',
reset: 'Reset', apply: 'Apply', done: 'Done',
interfaceLang: 'Interface Language', motion: 'Animations', motionHint: 'Motion and transitions',
resetData: 'Clear all preferences', resetDataHint: 'Favorites, dislikes, hidden and Watchlist', resetDone: 'Preferences cleared',
prevDec: 'Earlier decades', nextDec: 'Later decades',
like: 'Favorite', dislike: 'Not for me', hide: 'Hide', mylist: 'Watchlist', trailer: 'Trailer',
hideDone: 'Film hidden', dislikeDone: 'Noted — your feed adapts',
story: 'Story', readMore: 'Read more', readLess: 'Show less', enNote: 'English text — not yet translated',
director: 'Director', cast: 'Cast', genresSferen: 'Genres & Vibes', similar: 'Similar films', seeAll: 'See all',
interest: 'Interested in more like this?', iDirector: 'Director', iActor: 'Actor', iGenre: 'Genre', iEra: 'Era',
back: 'Back', filmsBy: 'Films by {name}', similarTo: 'Similar to {title}',
roleDirector: 'Director', roleActor: 'Actor', roleCrew: 'Filmmaker', born: 'Born {d} · {p}',
why: 'Tuned to your taste', whyLine: 'Based on: {items}',
segMovies: 'Films', segPeople: 'People', segVibes: 'Vibes', segHidden: 'Hidden', hiddenNote: 'These films no longer appear anywhere in the app.',
emptyFavT: 'No favorites yet', emptyFavB: 'Tap the heart on a film — it lands here and shapes your taste profile.',
emptyPeopleT: 'No creators liked yet', emptyPeopleB: 'Like a director or actor on a film page to see more of their work.',
emptyVibesT: 'No vibes liked yet', emptyVibesB: 'Like genres, themes or eras on a film page.',
emptyHiddenT: 'Nothing hidden', emptyHiddenB: 'Tap the eye icon on a film to hide it everywhere.',
emptyWatchT: 'Your Watchlist is empty', emptyWatchB: 'Tap the bookmark on a film to save it for movie night.',
goDiscover: 'Discover films',
addedFav: 'Added to favorites', removedFav: 'Removed from favorites', addedWatch: 'Added to Watchlist', removedWatch: 'Removed from Watchlist',
unhidden: 'Visible again', undo: 'Undo',
entityLiked: 'Added {name} to your taste profile', entityUnliked: 'Removed {name} from your taste profile',
searching: 'Searching...', searchCount: 'Circa {n} results',
noResultsT: 'Nothing found', noResultsB: 'No films for "{q}" with these filters. Try something else or reset filters.',
endSmall: 'That is everything', genres: 'Genres', themes: 'Themes',
suggHead: 'Suggestion', suggNext: 'New suggestion', fabAria: 'Random film suggestion based on your taste',
banner: 'Choosing together', participants: 'participants', fabAriaGroup: 'Group suggestion based on everyone',
joinTitle: 'Join the TV session',
joinSub: 'Scan the QR code on the TV or enter the 6-character session code. You get group suggestions instantly and can keep browsing; your taste profile and watchlist weigh into the group pick.',
joinDivider: 'or sync across devices',
codePh: 'SESSION CODE', namePh: 'Your name', joinBtn: 'Join', connecting: 'Connecting...', google: 'Sign in with Google',
leave: 'Leave', left: 'Left the session', sessEnded: 'The TV session ended. Reopen the TV app for a new session.',
legendVote: 'Your vote', legendDislike: 'Remove for everyone', tabSamen: 'Together', tabJij: 'For you',
gsCta: 'Group suggestion', gsEmptyT: 'No group suggestions yet', gsEmptyB: 'Add films to your watchlist or search a title below — group suggestions will appear automatically.',
gsWhy: 'Why this one?', gsOwners: 'On the watchlist of {names}', gsFromGroup: 'Tuned to everyone\u2019s taste profile', gsShared: 'Loved by the group: {items}',
gsHint: 'As soon as everyone votes for the same film, it appears big on the TV.',
gsVote: 'Vote for this film', gsVoted: 'You voted', gsNext: 'New group suggestion', gsTally: '{n}/{t} votes', voteThis: 'This one',
watchlistOf: 'Watchlist of', noCandT: 'No candidates yet',
noCandB: 'Add films via the search bar above or save films to your personal watchlist. They appear for everyone in the session instantly.',
noResultsSess: 'No films found for this query.', searchSessPh: 'Search a film and add it to your watchlist...',
lockedToast: 'Everyone agrees — {title} it is!', newRound: 'New round', newRoundStarted: 'New round started',
resetFail: 'Could not start a new round', roundDone: 'This round is finished — start a new one',
syncLine: 'Taste profile live on TV:', chosenKicker: 'Everyone agrees', enjoy: 'Enjoy the movie',
lockedHint: 'New round? Press BACK on the TV remote.', tmdbLink: 'View on TMDB',
step1: 'Scan the QR code on the TV', step2: 'Get group suggestions instantly', step3: 'Everyone agrees = film on TV',
joinedToast: 'Connected to TV session {code}', voteGiven: 'Your vote was sent', voteWithdrawn: 'Vote withdrawn', voteFail: 'Vote failed: {msg}',
watchOf: 'on watchlist', favsWord: 'favorites', prefsWord: 'preferences'
}
};
let LANG = ((navigator.language || 'nl').toLowerCase().startsWith('nl')) ? 'nl' : 'en';
const t = (k, v) => {
let s = (DICT[LANG] && DICT[LANG][k]) || DICT.en[k] || k;
if (v) for (const key in v) s = s.replace('{' + key + '}', v[key]);
return s;
};
const tmdbLang = () => (LANG === 'nl' ? 'nl-NL' : 'en-US');
const decadeLabel = d => (LANG === 'nl' ? "Jaren '" + String(d).slice(2) : d + 's');
const decShort = d => String(d).slice(2) + 's';
const fmtCompact = n => {
try { return new Intl.NumberFormat(LANG, { notation: 'compact' }).format(n); }
catch (_) { return String(n); }
};
const runtimeFmt = m => {
if (!m) return '—';
const h = Math.floor(m / 60), r = m % 60;
return LANG === 'nl' ? `${h}u ${r}m` : `${h}h ${r}m`;
};
const obsLabel = v => {
if (v <= 0) return t('obsAll');
if (v <= 30) return t('obsBroad');
if (v <= 60) return t('obsLess');
if (v <= 85) return t('obsCult');
return t('obsDeep');
};
const obsCap = v => Math.round(15000 * Math.pow(80 / 15000, v / 100));
/* ---------------- Lokale opslag & migratie ---------------- */
const defFilters = () => ({ rating: 0, from: '', to: '', obscurity: 0 });
const defStore = () => ({
likes: { movies: {}, people: {}, genres: {}, keywords: {}, decades: {} },
dislikes: {},
hidden: {},
watchlist: {},
settings: { lang: null, motion: true, filters: defFilters() }
});
let S = defStore();
try {
const legacyKeys = ['filmclub:v11', 'filmclub:v10', 'filmclub:v9', 'filmclub:v8', 'filmclub:v7', 'filmclub:v6', 'filmclub:v5', 'filmclub:v4', 'filmclub:v3', 'filmclub:v2', 'filmclub:v1'];
const raw = legacyKeys.map(k => localStorage.getItem(k)).find(Boolean);
if (raw) {
const p = JSON.parse(raw);
const d = defStore();
S = {
...d,
...p,
likes: { ...d.likes, ...(p.likes || {}) },
settings: {
...d.settings,
...(p.settings || {}),
filters: { ...d.filters, ...((p.settings || {}).filters || {}) }
}
};
if (!S.hidden) S.hidden = {};
delete S.settings.filters.sort;
delete S.settings.filters.era;
const F = S.settings.filters;
if (F.from && +F.from < MIN_YEAR) F.from = String(MIN_YEAR);
if (F.to && +F.to > MAX_YEAR) F.to = String(MAX_YEAR);
}
} catch (_) {}
if (!S.hidden) S.hidden = {};
if (S.settings.lang === 'nl' || S.settings.lang === 'en') LANG = S.settings.lang;
if (S.settings.motion === undefined) S.settings.motion = true;
const save = () => {
try { localStorage.setItem(SKEY, JSON.stringify(S)); } catch (_) {}
};
const snapMovie = m => ({
id: m.id,
title: m.title,
original_title: m.original_title,
original_language: m.original_language,
poster_path: m.poster_path,
release_date: m.release_date,
vote_average: m.vote_average,
vote_count: m.vote_count,
genre_ids: m.genre_ids || [],
addedAt: Date.now(),
director: m.director || null,
cast: m.cast || null,
keywords: m.keywords || null
});
const movieIndex = new Map();
const indexMovie = m => { if (m && m.id) movieIndex.set(m.id, m); };
const getMovie = id => movieIndex.get(id) || S.likes.movies[id] || S.watchlist[id] || S.dislikes[id] || S.hidden[id] || { id };
const byAdded = obj => Object.values(obj).sort((a, b) => (b.addedAt || 0) - (a.addedAt || 0));
/* ---------------- Geïntegreerde TV-sessie (state) ---------------- */
const SESS = {
code: null, uid: null, session: null,
profs: {}, unsubs: [], unSession: null,
tab: 'samen', byId: {}, searchTimer: null, shown: new Set()
};
let sessFeedPrimed = false;
let sessUIBound = false;
const joined = () => !!(SESS.code && SESS.session);
const sessProfiles = () => Object.keys((SESS.session && SESS.session.participants) || {}).map(u => SESS.profs[u]).filter(Boolean);
const sessMyVote = () => {
const p = ((SESS.session && SESS.session.participants) || {})[SESS.uid];
return p ? p.vote : null;
};
const sessTally = id => {
const ps = Object.values((SESS.session && SESS.session.participants) || {});
const count = ps.filter(p => String(p.vote) === String(id)).length;
return { count, total: ps.length, text: count + '/' + ps.length };
};
const sessToApp = m => ({
id: +m.id, title: m.t, poster_path: m.p, genre_ids: m.g || [],
release_date: m.y ? (m.y + '-01-01') : '', vote_average: m.v || 0, vote_count: 1
});
/* ---------------- TMDB-wrapper & genres ---------------- */
let genreMap = {};
async function loadGenres() {
try {
const d = await FC.tmdb('genre/movie/list', {}, { lang: tmdbLang() });
genreMap = {};
(d.genres || []).forEach(g => { genreMap[g.id] = g.name; });
} catch (_) {
genreMap = LANG === 'nl' ? { ...FC.GENRES } : {};
}
}
const pickTrailer = vids => FC.findTrailer(0, vids);
async function fetchTrailer(id, localVids) {
return FC.findTrailer(id, localVids);
}
/* ---------------- Smaakprofiel (lokaal) ---------------- */
let _profile = null;
let feedDirty = false;
function computeProfile() {
const p = { people: {}, genres: {}, keywords: {}, decades: {}, empty: true };
const add = (map, id, w, name) => {
if (!id && id !== 0) return;
p.empty = false;
const k = String(id);
if (!map[k]) map[k] = { w: 0, name: name || '' };
map[k].w += w;
if (name) map[k].name = name;
};
for (const id in S.likes.people) add(p.people, id, 6, S.likes.people[id].name);
for (const id in S.likes.genres) add(p.genres, id, 5, S.likes.genres[id].name || genreMap[id]);
for (const id in S.likes.keywords) add(p.keywords, id, 4, S.likes.keywords[id].name);
for (const id in S.likes.decades) add(p.decades, id, 3, decadeLabel(+id));
for (const id in S.likes.movies) {
const m = S.likes.movies[id];
(m.genre_ids || []).forEach(g => add(p.genres, g, 1.2, genreMap[g]));
if (m.director) add(p.people, m.director.id, 2.5, m.director.name);
(m.cast || []).slice(0, 3).forEach(c => add(p.people, c.id, 1.2, c.name));
(m.keywords || []).slice(0, 8).forEach(k => add(p.keywords, k.id, 0.6, k.name));
const y = +(m.release_date || '').slice(0, 4);
if (y) add(p.decades, Math.floor(y / 10) * 10, 0.8);
}
for (const id in S.dislikes) {
const m = S.dislikes[id];
(m.genre_ids || []).forEach(g => add(p.genres, g, -1.0, genreMap[g]));
if (m.director) add(p.people, m.director.id, -2.0, m.director.name);
(m.cast || []).slice(0, 3).forEach(c => add(p.people, c.id, -0.8, c.name));
(m.keywords || []).slice(0, 8).forEach(k => add(p.keywords, k.id, -0.5, k.name));
const y = +(m.release_date || '').slice(0, 4);
if (y) add(p.decades, Math.floor(y / 10) * 10, -0.6);
}
return p;
}
const profile = () => _profile || (_profile = computeProfile());
const topOf = (map, n) => Object.entries(map).sort((a, b) => b[1].w - a[1].w).slice(0, n);
const decOf = m => {
const y = +(m.release_date || '').slice(0, 4);
return y ? Math.floor(y / 10) * 10 : null;
};
const scoreItem = m => {
const p = profile();
let s = 0;
(m.genre_ids || []).forEach(g => { if (p.genres[g]) s += p.genres[g].w; });
const d = decOf(m);
if (d && p.decades[d]) s += p.decades[d].w * 0.6;
if (joined()) {
const ps = sessProfiles();
if (ps.length) {
const gm = { id: m.id, g: m.genre_ids || [], v: m.vote_average || 0, y: +(m.release_date || '').slice(0, 4) || 0 };
const ss = ps.map(x => FC.scoreFor(x, gm));
s += Math.min(...ss) * 1.1 + (ss.reduce((a, b) => a + b, 0) / ss.length) * 0.5;
}
}
return s;
};
/* ---------------- Componenten ---------------- */
function displayTitle(m) {
if (!m) return '';
if (m.original_language === 'nl' && (m.original_title || m.title)) return m.original_title || m.title;
let tt = m.title || m.original_title || '';
if (NONLATIN.test(tt) && m.original_title && !NONLATIN.test(m.original_title)) tt = m.original_title;
return tt || m.title || m.original_title || '—';
}
function movieCard(m) {
indexMovie(m);
const id = m.id;
const liked = !!S.likes.movies[id];
const dis = !!S.dislikes[id];
const hid = !!S.hidden[id];
const wl = !!S.watchlist[id];
const y = (m.release_date || '').slice(0, 4);
const rate = (m.vote_average && m.vote_count > 0) ? m.vote_average.toFixed(1) : null;
const g = (m.genre_ids && m.genre_ids[0] && genreMap[m.genre_ids[0]]) || '';
const title = esc(displayTitle(m));
const src = m.poster_path ? IMG(m.poster_path, 'w342') : null;
return `<article class="card${dis ? ' disliked' : ''}" data-action="open-movie" data-id="${id}" tabindex="0" role="button" aria-label="${title}">
<div class="pwrap">
<div class="poster">
<div class="ph">${icon('film')}<span>${title}</span></div>
${src ? `<img src="${src}" alt="${title}" loading="lazy" decoding="async" onload="this.classList.add('ld')" onerror="this.remove()">` : ''}
${rate ? `<span class="rate">${icon('star', 'icf')}${rate}</span>` : ''}
${y ? `<span class="cyear">${y}</span>` : ''}
</div>
<div class="edge-actions">
<button type="button" class="ebtn watch${wl ? ' on' : ''}" data-action="watch-movie" data-movie-btn="watch" data-id="${id}" aria-pressed="${wl}" aria-label="${esc(t('mylist'))}">${icon('bookmark')}</button>
<button type="button" class="ebtn dislike${dis ? ' on' : ''}" data-action="dislike-movie" data-movie-btn="dislike" data-id="${id}" aria-pressed="${dis}" aria-label="${esc(t('dislike'))}">${icon('thumbDown')}</button>
<button type="button" class="ebtn hide${hid ? ' on' : ''}" data-action="hide-movie" data-movie-btn="hide" data-id="${id}" aria-pressed="${hid}" aria-label="${esc(t('hide'))}">${icon('eyeOff')}</button>
<button type="button" class="ebtn like${liked ? ' on' : ''}" data-action="like-movie" data-movie-btn="like" data-id="${id}" aria-pressed="${liked}" aria-label="${esc(t('like'))}">${icon('heart')}</button>
</div>
</div>
<h3 class="ct">${title}</h3>
${g ? `<div class="cm">${esc(g)}</div>` : ''}
</article>`;
}
function actionRow(id) {
const liked = !!S.likes.movies[id];
const dis = !!S.dislikes[id];
const hid = !!S.hidden[id];
const wl = !!S.watchlist[id];
return `<div class="dactions">
<div class="dact"><button type="button" class="ebtn watch${wl ? ' on' : ''}" data-action="watch-movie" data-movie-btn="watch" data-id="${id}" aria-pressed="${wl}" aria-label="${esc(t('mylist'))}">${icon('bookmark')}</button><span>${esc(t('mylist'))}</span></div>
<div class="dact"><button type="button" class="ebtn dislike${dis ? ' on' : ''}" data-action="dislike-movie" data-movie-btn="dislike" data-id="${id}" aria-pressed="${dis}" aria-label="${esc(t('dislike'))}">${icon('thumbDown')}</button><span>${esc(t('dislike'))}</span></div>
<div class="dact"><button type="button" class="ebtn hide${hid ? ' on' : ''}" data-action="hide-movie" data-movie-btn="hide" data-id="${id}" aria-pressed="${hid}" aria-label="${esc(t('hide'))}">${icon('eyeOff')}</button><span>${esc(t('hide'))}</span></div>
<div class="dact"><button type="button" class="ebtn like${liked ? ' on' : ''}" data-action="like-movie" data-movie-btn="like" data-id="${id}" aria-pressed="${liked}" aria-label="${esc(t('like'))}">${icon('heart')}</button><span>${esc(t('like'))}</span></div>
</div>`;
}
function avatarHTML(path, name) {
const initials = esc((name || '?').split(/\s+/).map(w => w[0]).slice(0, 2).join('').toUpperCase());
return `<div class="pava">${initials}${path ? `<img src="${IMG(path, 'w185')}" alt="${esc(name)}" loading="lazy" onload="this.style.opacity=1" onerror="this.remove()" style="opacity:0;transition:opacity .25s">` : ''}</div>`;
}
function chipHTML(kind, id, name, on) {
return `<div class="chip${on ? ' on' : ''}">
<button type="button" class="chip-open" data-action="open-${kind}" data-id="${id}" data-name="${esc(name)}">${esc(name)}</button>
<button type="button" class="chip-heart${on ? ' on' : ''}" data-action="like-entity" data-kind="${kind}" data-id="${id}" data-name="${esc(name)}" aria-pressed="${!!on}" aria-label="${esc(t('like'))} ${esc(name)}">${icon('heart')}</button>
</div>`;
}
const skGrid = n => Array.from({ length: n }, () => '<div><div class="sk sk-poster"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>').join('');
/* ---------------- Filters ---------------- */
function userFilterParams() {
const F = S.settings.filters, p = {};
if (F.rating > 0) p['vote_average.gte'] = F.rating;
if (F.from) p['primary_release_date.gte'] = F.from + '-01-01';
if (F.to) p['primary_release_date.lte'] = F.to + '-12-31';
if (F.obscurity > 0) p['vote_count.lte'] = obsCap(F.obscurity);
if (p['vote_count.lte'] && +p['vote_count.lte'] < 20) {
p['vote_count.gte'] = Math.max(1, Math.floor(+p['vote_count.lte'] / 3));
}
return p;
}
function clientFilter(m) {
const F = S.settings.filters;
if (F.rating > 0 && !(m.vote_average >= F.rating)) return false;
const y = +(m.release_date || '').slice(0, 4);
if (F.from && (!y || y < +F.from)) return false;
if (F.to && (!y || y > +F.to)) return false;
if (F.obscurity > 0 && (m.vote_count || 0) > obsCap(F.obscurity)) return false;
return true;
}
const filterCount = () => {
const F = S.settings.filters;
return (F.rating > 0 ? 1 : 0) + ((F.from || F.to) ? 1 : 0) + (F.obscurity > 0 ? 1 : 0);
};
function renderActiveFilters() {
const F = S.settings.filters, box = $('#active-filters'), chips = [];
if (F.rating > 0) chips.push({ k: 'rating', label: t('fRating') + ' >= ' + F.rating.toFixed(1), isRating: true });
if (F.from || F.to) chips.push({ k: 'era', label: (F.from || MIN_YEAR) + ' – ' + (F.to || MAX_YEAR) });
if (F.obscurity > 0) chips.push({ k: 'obscurity', label: obsLabel(F.obscurity) + ' · ' + F.obscurity + '%' });
if (!chips.length) {
box.classList.add('hidden');
box.innerHTML = '';
return;
}
box.classList.remove('hidden');
box.innerHTML = chips.map(c =>
`<span class="afchip">${c.isRating ? icon('star', 'icf') : ''}${esc(c.label)}<button type="button" data-action="af-remove" data-key="${c.k}" aria-label="${esc(t('clear'))}">${icon('x')}</button></span>`
).join('') + `<button type="button" class="af-clear" data-action="af-clear">${esc(t('reset'))}</button>`;
}
/* ---------------- Feed & oneindig scrollen ---------------- */
const sentinelSessions = new Map();
const io = new IntersectionObserver(es => {
es.forEach(en => {
if (en.isIntersecting) {
const s = sentinelSessions.get(en.target);
if (s) s.load();
}
});
}, { rootMargin: '900px 0px' });
const HOME_BASE = () => ({
include_adult: false,
include_video: false,
'vote_count.gte': 20,
sort_by: 'popularity.desc',
'primary_release_date.lte': todayISO()
});
function buildSources() {
const uf = userFilterParams(), P = profile();
const mk = (extra, bonus) => ({ params: { ...HOME_BASE(), ...extra, ...uf }, bonus: bonus || 0, page: 1, total: 1, done: false });
const sources = [];
if (P.empty) {
sources.push(mk({}, 0));
sources.push(mk({ 'vote_average.gte': 7.2, 'vote_count.gte': 1200, sort_by: 'vote_average.desc' }, 0));
sources.push(mk({ 'primary_release_date.gte': daysAgoISO(720) }, 0));
} else {
topOf(P.people, 3).forEach(([id]) => sources.push(mk({ with_people: id }, 8)));
topOf(P.genres, 2).forEach(([id]) => sources.push(mk({ with_genres: id, 'vote_average.gte': 6.2 }, 5)));
topOf(P.keywords, 2).forEach(([id]) => sources.push(mk({ with_keywords: id }, 4)));
const dec = topOf(P.decades, 1)[0], gen = topOf(P.genres, 1)[0];
if (dec) {
sources.push(mk({
'primary_release_date.gte': dec[0] + '-01-01',
'primary_release_date.lte': (+dec[0] + 9) + '-12-31',
...(gen ? { with_genres: gen[0] } : {})
}, 3));
}
sources.push(mk({ 'vote_count.gte': 150, 'vote_average.gte': 6.2 }, 0));
}
if (joined()) {
const ps = sessProfiles();
const gCount = {}, pCount = {};
ps.forEach(x => {
const e = x.entities || {};
for (const g in (e.genres || {})) gCount[g] = (gCount[g] || 0) + 1;
for (const pp in (e.people || {})) pCount[pp] = (pCount[pp] || 0) + 1;
});
const topG = Object.entries(gCount).sort((a, b) => b[1] - a[1])[0];
const topP = Object.entries(pCount).sort((a, b) => b[1] - a[1])[0];
if (topG) sources.unshift(mk({ with_genres: topG[0], 'vote_average.gte': 6.0 }, 7));
if (topP) sources.unshift(mk({ with_people: topP[0] }, 7));
}
return sources;
}
const eligible = m => m.id && !S.likes.movies[m.id] && !S.dislikes[m.id] && !S.hidden[m.id] && !S.watchlist[m.id];
const visibleElsewhere = m => m.id && !S.hidden[m.id];
let feedSession = null;
let rebuildPending = false;
function makeHomeSession() {
const sess = { sources: buildSources(), idx: 0, seen: new Set(), busy: false, done: false, cancelled: false };
sess.load = async () => {
if (sess.busy || sess.done || sess.cancelled) return;
sess.busy = true;
$('#feed-loading').classList.remove('hidden');
$('#feed-error').classList.add('hidden');
const grid = $('#feed-grid');
try {
let added = 0, loops = 0;
const active = () => sess.sources.filter(s => !s.done);
while (added < 16 && loops < 4 && active().length) {
const pool = active();
const s = pool[sess.idx % pool.length];
sess.idx++;
loops++;
const d = await FC.tmdb('discover/movie', { ...s.params, page: s.page }, { lang: tmdbLang() });
if (sess.cancelled) return;
s.total = Math.min(d.total_pages || 1, 80);
s.page++;
if (s.page > s.total) s.done = true;
const items = (d.results || []).filter(m => eligible(m) && !sess.seen.has(m.id));
items.forEach(m => { sess.seen.add(m.id); m._score = scoreItem(m) + s.bonus; });
items.sort((a, b) => b._score - a._score);
if (items.length) {
grid.insertAdjacentHTML('beforeend', items.map(m => movieCard(m)).join(''));
added += items.length;
}
}
if (!active().length) {
sess.done = true;
if (grid.children.length) $('#feed-end').classList.remove('hidden');
}
} catch (_) {
if (!sess.cancelled) $('#feed-error').classList.remove('hidden');
} finally {
sess.busy = false;
$('#feed-loading').classList.add('hidden');
if (rebuildPending && !sess.cancelled) {
rebuildPending = false;
runRebuild();
}
}
};
return sess;
}
function resetFeed() {
if (feedSession) feedSession.cancelled = true;
feedDirty = false;
const grid = $('#feed-grid');
grid.innerHTML = skGrid(6);
$('#feed-end').classList.add('hidden');
$('#feed-error').classList.add('hidden');
feedSession = makeHomeSession();
sentinelSessions.set($('#sentinel'), { load: () => { if (searchActive) searchLoad(); else feedSession.load(); } });
grid.innerHTML = '';
feedSession.load();
}
let rebuildTimer = null;
function scheduleRebuild() {
feedDirty = true;
clearTimeout(rebuildTimer);
rebuildTimer = setTimeout(runRebuild, 550);
}
function runRebuild() {
if (!feedSession) return;
if (feedSession.busy) { rebuildPending = true; return; }
const grid = $('#feed-grid');
const visible = grid.offsetParent !== null;
if (visible) {
const boundary = window.scrollY + window.innerHeight + 240;
const kept = [];
Array.from(grid.children).forEach(c => {
const top = c.getBoundingClientRect().top + window.scrollY;
if (top > boundary) c.remove();
else kept.push(+c.dataset.id);
});
feedSession.seen = new Set(kept);
feedDirty = false;
}
feedSession.sources = buildSources();
feedSession.idx = 0;
feedSession.done = false;
$('#feed-end').classList.add('hidden');
if (visible) feedSession.load();
}
function makeGridSession(overlayEl, gridEl, sentinelEl, statusEl, fetchFn) {
const sess = { page: 0, total: 1, busy: false, done: false, cancelled: false, seen: new Set() };
sess.load = async () => {
if (sess.busy || sess.done || sess.cancelled || !overlayEl.isConnected) return;
sess.busy = true;
statusEl.innerHTML = `<div class="load"><span class="ring"></span><span>${esc(t('loadingMore'))}</span></div>`;
try {
sess.page++;
const d = await fetchFn(sess.page);
if (sess.cancelled || !overlayEl.isConnected) return;
sess.total = Math.min(d.total_pages || 1, 60);
const items = (d.results || []).filter(m => visibleElsewhere(m) && !sess.seen.has(m.id));
items.forEach(m => sess.seen.add(m.id));
if (items.length) gridEl.insertAdjacentHTML('beforeend', items.map(m => movieCard(m)).join(''));
if (sess.page >= sess.total) sess.done = true;
statusEl.innerHTML = sess.done ? (gridEl.children.length ? `<div class="oend">${esc(t('endSmall'))}</div>` : '') : '';
} catch (_) {
if (!sess.cancelled && overlayEl.isConnected) {
sess.page = Math.max(0, sess.page - 1);
statusEl.innerHTML = `<div class="err">${icon('info')}<h4>${esc(t('errTitle'))}</h4><p>${esc(t('errBody'))}</p><button type="button" class="btn btn-ind osessretry">${esc(t('retry'))}</button></div>`;
const b = statusEl.querySelector('.osessretry');
if (b) b.addEventListener('click', () => sess.load());
}
} finally {
sess.busy = false;
}
};
sentinelSessions.set(sentinelEl, sess);
io.observe(sentinelEl);
return sess;
}
function cleanupOverlaySessions(el) {
Array.from(sentinelSessions.keys()).forEach(k => {
if (el.contains(k)) {
const s = sentinelSessions.get(k);
s.cancelled = true;
io.unobserve(k);
sentinelSessions.delete(k);
}
});
}
/* ---------------- Zoeken ---------------- */
let searchActive = false;
const searchState = { q: '', page: 0, total: 1, busy: false, done: false, token: 0, found: 0, seen: new Set(), controller: null };
function enterSearch(q) {
if (searchState.controller) searchState.controller.abort();
searchState.controller = new AbortController();
searchActive = true;
Object.assign(searchState, { q, page: 0, total: 1, done: false, found: 0 });
searchState.token++;
searchState.seen = new Set();
$('#search-wrap').classList.remove('hidden');
$('#feed-wrap').classList.add('hidden');
$('#search-grid').innerHTML = skGrid(4);
$('#search-people').innerHTML = '';
$('#search-empty').classList.add('hidden');
$('#search-count').textContent = t('searching');
window.scrollTo({ top: 0 });
searchLoad();
}
function exitSearch() {
if (searchState.controller) searchState.controller.abort();
searchActive = false;
searchState.token++;
$('#search-wrap').classList.add('hidden');
$('#feed-wrap').classList.remove('hidden');
$('#search-clear').classList.add('hidden');
$('#search-input').value = '';
}
async function searchLoad() {
const st = searchState;
if (!searchActive || st.busy || st.done) return;
st.busy = true;
const token = st.token;
const signal = st.controller ? st.controller.signal : null;
try {
st.page++;
const d = await FC.tmdb('search/multi', { query: st.q, page: st.page, include_adult: false }, { lang: tmdbLang(), signal });
if (token !== st.token || !searchActive) return;
st.total = d.total_pages || 1;
if (st.page === 1) {
$('#search-count').textContent = t('searchCount', { n: fmtCompact(d.total_results || 0) });
const people = (d.results || []).filter(r => r.media_type === 'person').slice(0, 8);
$('#search-people').innerHTML = people.length ? `<div class="people-row">${people.map(p => {
const role = p.known_for_department === 'Directing' ? t('roleDirector') : p.known_for_department === 'Acting' ? t('roleActor') : t('roleCrew');
return `<button type="button" class="pchip" data-action="open-person" data-id="${p.id}" data-name="${esc(p.name)}">${avatarHTML(p.profile_path, p.name)}<b>${esc(p.name)}</b><span>${esc(role)}</span></button>`;
}).join('')}</div>` : '';
$('#search-grid').innerHTML = '';
}
const movies = (d.results || []).filter(r => r.media_type === 'movie' && r.id && !st.seen.has(r.id) && !S.hidden[r.id] && clientFilter(r));
movies.forEach(m => st.seen.add(m.id));
if (movies.length) {
$('#search-grid').insertAdjacentHTML('beforeend', movies.map(m => movieCard(m)).join(''));
st.found += movies.length;
}
if (st.page >= st.total) st.done = true;
if (st.found === 0 && st.done) {
$('#search-empty').classList.remove('hidden');
$('#search-empty').innerHTML = emptyHTML('reel', t('noResultsT'), t('noResultsB', { q: st.q }));
} else {
$('#search-empty').classList.add('hidden');
}
} catch (e) {
if (token !== st.token || (e && e.name === 'AbortError')) return;
st.page = Math.max(0, st.page - 1);
$('#search-grid').innerHTML = '';
$('#search-empty').classList.remove('hidden');
$('#search-empty').innerHTML = `<div class="err">${icon('info')}<h4>${esc(t('errTitle'))}</h4><p>${esc(t('errBody'))}</p><button type="button" class="btn btn-ind" data-action="search-retry">${esc(t('retry'))}</button></div>`;
} finally {
if (token === st.token) st.busy = false;
}
}
/* ---------------- Favorieten-pager & Watchlist ---------------- */
const FAV_SEGS = [['movies', 'segMovies'], ['people', 'segPeople'], ['vibes', 'segVibes'], ['hidden', 'segHidden']];
let favSeg = 'movies';
let suppressClick = false;
const favIdx = () => FAV_SEGS.findIndex(s => s[0] === favSeg);
function placeInd(tabsId, indId, btn) {
const ind = document.getElementById(indId);
if (!ind || !btn) return;
ind.style.left = btn.offsetLeft + 'px';
ind.style.width = btn.offsetWidth + 'px';
}
function favPanelHTML(k) {
if (k === 'movies') {
const arr = byAdded(S.likes.movies);
return arr.length ? `<div class="grid">${arr.map(m => movieCard(m)).join('')}</div>` : emptyHTML('popcorn', t('emptyFavT'), t('emptyFavB'), t('goDiscover'));
}
if (k === 'people') {
const arr = Object.entries(S.likes.people).sort((a, b) => (b[1].addedAt || 0) - (a[1].addedAt || 0));
return arr.length ? arr.map(([id, p]) => `<div class="prow" data-action="open-person" data-id="${id}" data-name="${esc(p.name)}" tabindex="0" role="button">
${avatarHTML(p.profile_path, p.name)}
<div class="pinfo"><b>${esc(p.name)}</b><span>${esc(p.role === 'director' ? t('roleDirector') : p.role === 'actor' ? t('roleActor') : t('roleCrew'))}</span></div>
<button type="button" class="heartbtn on" data-action="like-entity" data-kind="person" data-id="${id}" data-name="${esc(p.name)}" data-role="${esc(p.role || '')}" aria-pressed="true" aria-label="${esc(t('like'))}">${icon('heart')}</button>
<span style="color:var(--faint);display:grid">${icon('chevRight')}</span>
</div>`).join('') : emptyHTML('person', t('emptyPeopleT'), t('emptyPeopleB'), t('goDiscover'));
}
if (k === 'vibes') {
const gs = Object.entries(S.likes.genres), ks = Object.entries(S.likes.keywords), ds = Object.entries(S.likes.decades);
if (!gs.length && !ks.length && !ds.length) return emptyHTML('spark', t('emptyVibesT'), t('emptyVibesB'), t('goDiscover'));
let html = '';
if (gs.length) html += `<div class="vgroup"><h4>${esc(t('genres'))}</h4><div class="chipwrap">${gs.map(([id, g]) => chipHTML('genre', id, g.name || genreMap[id] || id, true)).join('')}</div></div>`;
if (ks.length) html += `<div class="vgroup"><h4>${esc(t('themes'))}</h4><div class="chipwrap">${ks.map(([id, k2]) => chipHTML('keyword', id, k2.name, true)).join('')}</div></div>`;
if (ds.length) html += `<div class="vgroup"><h4>${esc(t('iEra'))}</h4><div class="chipwrap">${ds.map(([id]) => chipHTML('decade', id, decadeLabel(+id), true)).join('')}</div></div>`;
return html;
}
const arr = byAdded(S.hidden);
return arr.length
? `<div class="note">${icon('info')}${esc(t('hiddenNote'))}</div><div class="grid">${arr.map(m => movieCard(m)).join('')}</div>`
: emptyHTML('eyeOff', t('emptyHiddenT'), t('emptyHiddenB'), null);
}
function renderFavs() {
const counts = {
movies: Object.keys(S.likes.movies).length,
people: Object.keys(S.likes.people).length,
vibes: Object.keys(S.likes.genres).length + Object.keys(S.likes.keywords).length + Object.keys(S.likes.decades).length,
hidden: Object.keys(S.hidden).length
};
$('#fav-tabs').innerHTML = FAV_SEGS.map(([k, l]) =>
`<button type="button" role="tab" aria-selected="${favSeg === k}" class="mtab${favSeg === k ? ' on' : ''}" data-action="fav-seg" data-seg="${k}"><span class="lbl">${esc(t(l))}</span><span class="n">${counts[k]}</span></button>`
).join('') + '<span class="mind" id="fav-ind"></span>';
$('#fav-track').innerHTML = FAV_SEGS.map(([k]) => `<div class="fpanel" data-seg="${k}">${favPanelHTML(k)}</div>`).join('');
requestAnimationFrame(() => applyPager(false));
}
function applyPager(animate) {
const vp = $('#fav-content'), track = $('#fav-track');
if (!vp || !track) return;
vp.classList.remove('dragging');
$('#fav-tabs').classList.remove('dragging');
const W = vp.clientWidth || window.innerWidth;
const i = favIdx();
track.classList.toggle('anim', !!animate);
track.style.transform = `translate3d(${-i * W}px,0,0)`;
const panel = track.children[i];
vp.style.height = (panel ? panel.offsetHeight : 0) + 'px';
const tabs = $$('#fav-tabs .mtab');
tabs.forEach((b, j) => {
b.classList.toggle('on', j === i);
b.setAttribute('aria-selected', String(j === i));
});
placeInd('fav-tabs', 'fav-ind', tabs[i]);
}
function setFavSeg(seg) {
if (seg === favSeg) return;
favSeg = seg;
applyPager(true);
vibe(6);
}
function paintDrag(dx) {
const vp = $('#fav-content'), track = $('#fav-track'), tabsWrap = $('#fav-tabs');
const W = vp.clientWidth || window.innerWidth, i = favIdx();
const ni = clamp(i + (dx < 0 ? 1 : -1), 0, FAV_SEGS.length - 1);
let eff = dx;
if ((i === 0 && dx > 0) || (i === FAV_SEGS.length - 1 && dx < 0)) eff = dx * 0.32;
vp.classList.add('dragging');
tabsWrap.classList.add('dragging');
track.classList.remove('anim');
track.style.transform = `translate3d(${-i * W + eff}px,0,0)`;
const f = clamp(Math.abs(eff) / W, 0, 1);
const panels = track.children;
const hCur = panels[i] ? panels[i].offsetHeight : 0;
const hNext = panels[ni] ? panels[ni].offsetHeight : hCur;
vp.style.height = (hCur + (hNext - hCur) * f) + 'px';
const tabs = $$('#fav-tabs .mtab'), a = tabs[i], b = tabs[ni], ind = $('#fav-ind');
if (a && b && ind) {
ind.style.left = (a.offsetLeft + (b.offsetLeft - a.offsetLeft) * f) + 'px';
ind.style.width = (a.offsetWidth + (b.offsetWidth - a.offsetWidth) * f) + 'px';
const active = f > 0.5 ? ni : i;
tabs.forEach((el, j) => el.classList.toggle('on', j === active));
}
}
function renderWatch() {
const arr = byAdded(S.watchlist);
const grid = $('#watch-grid'), empty = $('#watch-empty');
if (!arr.length) {
grid.innerHTML = '';
empty.innerHTML = emptyHTML('ticket', t('emptyWatchT'), t('emptyWatchB'), t('goDiscover'));
return;
}
empty.innerHTML = '';
grid.innerHTML = arr.map(m => movieCard(m)).join('');
}
const scheduleListRender = debounce(() => {
if (activeTab === 'favs') renderFavs();
if (activeTab === 'watch') renderWatch();
if (activeTab === 'session') renderSessionLive();
}, 320);
/* ---------------- Balk auto-hide bij scrollen ---------------- */
function setTabbar(show) {
$('#tabbar').classList.toggle('away', !show);
document.body.classList.toggle('bar-away', !show);
}
function setSearch(show) {
$('#searchrow').classList.toggle('away', !show);
}
let lastWinScroll = 0;
function windowScroll() {
$('#topbar').classList.toggle('scrolled', window.scrollY > 8);
if (overlayStack.length) { lastWinScroll = window.scrollY; return; }
const d = window.scrollY - lastWinScroll;
lastWinScroll = window.scrollY;
if (window.scrollY < 90) { setTabbar(true); setSearch(true); }
else if (d > 6) { setTabbar(false); setSearch(false); }
else if (d < -6) { setTabbar(true); setSearch(true); }
}
function overlayScroll(el) {
const mb = el.querySelector('.ominibar');
if (mb) mb.classList.toggle('solid', el.scrollTop > 150);
const last = el._lastScroll || 0, d = el.scrollTop - last;
el._lastScroll = el.scrollTop;
if (d > 4 && el.scrollTop > 40) { el._armed = true; setTabbar(false); }
else if (d < -4 && el._armed) setTabbar(true);
}
/* ---------------- Willekeurige persoonlijke suggestie ---------------- */
const suggShown = new Set();
function suggestionSources() {
const P = profile(), uf = userFilterParams(), base = { ...HOME_BASE(), ...uf };
const list = [];
topOf(P.people, 3).forEach(([id, v]) => list.push({ w: v.w + 2, params: { ...base, with_people: id }, name: v.name }));
topOf(P.genres, 3).forEach(([id, v]) => list.push({ w: v.w + 1, params: { ...base, with_genres: id }, name: v.name }));
topOf(P.keywords, 2).forEach(([id, v]) => list.push({ w: v.w, params: { ...base, with_keywords: id }, name: v.name }));
const dec = topOf(P.decades, 1)[0];
if (dec) {
list.push({
w: dec[1].w,
params: { ...base, 'primary_release_date.gte': dec[0] + '-01-01', 'primary_release_date.lte': (+dec[0] + 9) + '-12-31' },
name: dec[1].name
});
}
list.push({ w: 3, params: { ...base, 'vote_average.gte': 6.4 }, name: null });
return list;
}
async function pickSuggestion() {
const srcs = suggestionSources();
const totalW = srcs.reduce((a, s) => a + s.w, 0);
for (let attempt = 0; attempt < 5; attempt++) {
let r = Math.random() * totalW, src = srcs[srcs.length - 1];
for (const s of srcs) { r -= s.w; if (r <= 0) { src = s; break; } }
const page = 1 + Math.floor(Math.random() * 4);
let d = null;
try { d = await FC.tmdb('discover/movie', { ...src.params, page }, { lang: tmdbLang() }); } catch (_) { continue; }
let cands = (d.results || []).filter(m => eligible(m) && !suggShown.has(m.id));
if (!cands.length && page > 1) {
try {
d = await FC.tmdb('discover/movie', { ...src.params, page: 1 }, { lang: tmdbLang() });
cands = (d.results || []).filter(m => eligible(m) && !suggShown.has(m.id));
} catch (_) {}
}
if (cands.length) {
const m = cands[Math.floor(Math.random() * cands.length)];
suggShown.add(m.id);
if (suggShown.size > 90) suggShown.clear();
return { m, srcName: src.name };
}
}
return null;
}
function suggReasons(m, srcName) {
const P = profile(), out = [];
if (srcName && topOf(P.people, 6).some(([, v]) => v.name === srcName)) out.push(srcName);
(m.genre_ids || []).forEach(g => { if (S.likes.genres[g] && genreMap[g]) out.push(genreMap[g]); });
const d = decOf(m);
if (d && S.likes.decades[d]) out.push(decadeLabel(d));
if (!out.length && srcName) out.push(srcName);
return [...new Set(out)].slice(0, 3);
}
/* ---------------- Groepssuggestie (beïnvloed door alle joiners) ---------------- */
function groupify(tm, ps) {
const m = {
id: tm.id, t: tm.title || tm.t || '', p: tm.poster_path || tm.p || '',
g: tm.genre_ids || tm.g || [], y: +(tm.release_date || '').slice(0, 4) || tm.y || 0,
v: tm.vote_average != null ? tm.vote_average : (tm.v || 0), owners: []
};
const ss = ps.length ? ps.map(p => FC.scoreFor(p, m)) : [0];
m.consensus = Math.min(...ss);
m.total = ss.reduce((a, b) => a + b, 0);
ps.forEach(p => { const e = (p.movies || {})[m.id]; if (e && e.w) m.owners.push(p.name || 'Gast'); });
return m;
}
function mergedTaste(ps) {
const t = {};
ps.forEach(p => { for (const g in (p.taste || {})) t[g] = (t[g] || 0) + p.taste[g]; });
return t;
}
async function pickGroupSuggestion(forceId) {
const parts = (SESS.session && SESS.session.participants) || {};
for (let i = 0; i < 12; i++) {
if (!Object.keys(parts).length || Object.keys(parts).every(u => SESS.profs[u])) break;
await sleep(100);
}
const ps = sessProfiles();
let pool = FC.rankAll(ps).filter(m => !S.dislikes[m.id] && !S.hidden[m.id]);
if (forceId) {
let m = pool.find(x => String(x.id) === String(forceId));
if (!m) {
try {
const d = await FC.tmdb('movie/' + forceId, {}, { lang: tmdbLang() });
m = groupify(d, ps);
} catch (_) { return null; }
}
return { m, src: 'group' };
}
let cands = pool.filter(m => !SESS.shown.has(m.id)).slice(0, 10);
if (!cands.length) { SESS.shown.clear(); cands = pool.slice(0, 10); }
if (!cands.length) {
const merged = mergedTaste(ps);
const topG = Object.entries(merged).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([g]) => g);
const params = {
include_adult: false, 'vote_count.gte': 80, 'vote_average.gte': 6.2,
sort_by: 'popularity.desc', 'primary_release_date.lte': todayISO()
};
if (topG.length) params.with_genres = topG[Math.floor(Math.random() * topG.length)];
const page = 1 + Math.floor(Math.random() * 3);
try {
const d = await FC.tmdb('discover/movie', { ...params, page }, { lang: tmdbLang() });
const ms = (d.results || [])
.filter(m => !S.dislikes[m.id] && !S.hidden[m.id] && !SESS.shown.has(m.id))
.map(m => groupify(m, ps));
ms.sort((a, b) => b.consensus - a.consensus);
cands = ms.slice(0, 8);
} catch (_) { return null; }
}
if (!cands.length) return null;
const weights = cands.map(m => Math.pow(FC.pct(m.consensus) + 8, 2));
let r = Math.random() * weights.reduce((a, b) => a + b, 0), pick = cands[0];
for (let i = 0; i < cands.length; i++) { r -= weights[i]; if (r <= 0) { pick = cands[i]; break; } }
SESS.shown.add(pick.id);
if (SESS.shown.size > 60) SESS.shown.clear();
return { m: pick, src: 'group' };
}
function votersHTML(id) {
const parts = Object.values((SESS.session && SESS.session.participants) || {});
return parts.map(p =>
`<span class="gs-voter${String(p.vote) === String(id) ? ' voted' : ''}" title="${esc(p.name)}">${esc(initialsOf(p.name))}</span>`
).join('') + `<span class="gs-tally" data-gs-tally>${esc(t('gsTally', { n: sessTally(id).count, t: sessTally(id).total }))}</span>`;
}
function groupWhy(m, ps) {
const out = [];
if (m.owners && m.owners.length) out.push(t('gsOwners', { names: m.owners.join(', ') }));
const gCount = {};
ps.forEach(p => { for (const g in ((p.entities || {}).genres || {})) gCount[g] = (gCount[g] || 0) + 1; });
const shared = (m.g || [])
.filter(g => (gCount[g] || 0) >= Math.max(1, Math.ceil(ps.length / 2)))
.map(g => genreMap[g] || FC.GENRES[g])
.filter(Boolean).slice(0, 2);
if (shared.length) out.push(t('gsShared', { items: shared.join(' · ') }));
if (!out.length) out.push(t('gsFromGroup'));
return out.join(' — ');
}
async function renderGroup(el, desc, swap, pre) {
if (!swap) el.innerHTML = miniBar('') + `<div class="dsk"><div class="sk sk-hero"></div><div class="sk sk-line" style="width:70%"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>`;
try {
if (SESS.session && SESS.session.state === 'locked' && SESS.session.lockedMovie) {
renderGroupLocked(el, SESS.session.lockedMovie);
return;
}
const pick = pre || await pickGroupSuggestion(desc.id);
if (!el.isConnected) return;
if (!pick) {
el.innerHTML = miniBar('') + emptyHTML('ticket', t('gsEmptyT'), t('gsEmptyB'), null) +
`<button type="button" class="backwide" data-action="back">${icon('back')}${esc(t('back'))}</button>`;
return;
}
const m = pick.m;
desc.id = m.id;
SESS.byId[m.id] = m;
if (!movieIndex.has(m.id)) indexMovie(sessToApp(m));
history.replaceState({ overlays: curDescs(), tab: activeTab }, '');
const d = await FC.tmdb('movie/' + m.id, { append_to_response: 'videos,release_dates' }, { lang: tmdbLang() });
if (!el.isConnected) return;
const { overview, enNote } = await localizedOverview(d);
const trailer = await fetchTrailer(m.id, (d.videos && d.videos.results) || []);
if (!el.isConnected) return;
const ps = sessProfiles();
const title = displayTitle(d), y = (d.release_date || '').slice(0, 4), cert = certOf(d);
const voted = String(sessMyVote()) === String(m.id);
const tl = sessTally(m.id);
el.innerHTML = miniBar(title) + `
<div class="hero">
<div class="hero-bg">${d.backdrop_path ? `<img src="${IMG(d.backdrop_path, 'w780')}" alt="" onload="this.style.opacity=1" onerror="this.remove()" style="opacity:0;transition:opacity .5s">` : ''}</div>
<div class="hero-in">
<h1>${esc(title)}</h1>
${d.original_title && d.original_title !== title ? `<div class="orig">${esc(d.original_title)}</div>` : ''}
<div class="meta-row">
<span class="mpill group">${icon('users')}${esc(t('tabSamen'))}</span>
${y ? `<span style="color:#fff">${y}</span><span class="sep">·</span>` : ''}
${d.runtime ? `<span>${runtimeFmt(d.runtime)}</span><span class="sep">·</span>` : ''}
${d.vote_count > 0 ? `<span class="mstar">${icon('star', 'icf')}${d.vote_average.toFixed(1)}</span>` : ''}
${cert ? `<span class="mpill">${esc(cert)}</span>` : ''}
${trailer ? `<button type="button" class="mpill trailer" data-action="trailer" data-key="${esc(trailer.key)}">${icon('play', 'icf')}${esc(t('trailer'))}</button>` : ''}
</div>
</div>
</div>
<div class="gs-strip">
<div class="gs-consensus"><b>${FC.pct(m.consensus)}%</b><span>${LANG === 'nl' ? 'match voor iedereen' : 'match for everyone'}</span></div>
<div class="gs-voters" data-gs-voters>${votersHTML(m.id)}</div>
</div>
${actionRow(m.id)}
<div class="why">${icon('users')}<p><b>${esc(t('gsWhy'))}</b> — ${esc(groupWhy(m, ps))}</p></div>
${overviewBlock(overview, enNote)}
<button type="button" class="vote-big${voted ? ' on' : ''}" data-action="session-vote" data-id="${m.id}" data-gs-vote>${icon('thumbUp')}<span>${esc(voted ? t('gsVoted') : t('gsVote'))}</span><em data-gs-tally>${esc(t('gsTally', { n: tl.count, t: tl.total }))}</em></button>
<p class="gs-hint">${esc(t('gsHint'))}</p>
<button type="button" class="backwide solid" data-action="suggest">${icon('dice')}${esc(t('gsNext'))}</button>
<button type="button" class="backwide" data-action="back">${icon('back')}${esc(t('back'))}</button>
<div class="ovl-foot">${esc(t('credit'))}: TMDB</div>`;
if (swap) {
el.scrollTop = 0;
el._lastScroll = 0;
el._armed = false;
setTabbar(false);
el.classList.remove('rswap');
void el.offsetWidth;
el.classList.add('rswap');
const mb = el.querySelector('.ominibar');
if (mb) mb.classList.remove('solid');
}
syncUI();
} catch (_) {
if (!el.isConnected) return;
el.innerHTML = miniBar('') + `<div class="err" style="margin-top:30px">${icon('info')}<h4>${esc(t('errTitle'))}</h4><p>${esc(t('errBody'))}</p><button type="button" class="btn btn-ind ogretry">${esc(t('retry'))}</button></div>`;
const b = el.querySelector('.ogretry');
if (b) b.addEventListener('click', () => renderGroup(el, desc, false));
}
}
function renderGroupLocked(el, m) {
el.innerHTML = miniBar(m.t) + `
<div class="locked-panel sess-locked-big">
<div class="locked-kicker">${icon('checkCircle')}<span>${esc(t('chosenKicker'))}</span></div>
${m.p ? `<img src="${FC.IMG(m.p, 'w342')}" alt="${esc(m.t)}">` : ''}
<h2>${esc(m.t)}</h2>
<div class="locked-meta"><span>${m.y || ''}</span>${m.v ? `<span>·</span>${icon('star', 'icf')}<span>${m.v.toFixed(1)}</span>` : ''}<span>· ${esc(t('enjoy'))}</span></div>
<div><a class="locked-link" href="https://www.themoviedb.org/movie/${m.id}" target="_blank" rel="noopener">${esc(t('tmdbLink'))} ${icon('arrowRight')}</a></div>
</div>
<button type="button" class="backwide solid" data-action="session-reset">${icon('check')}${esc(t('newRound'))}</button>
<button type="button" class="backwide" data-action="back">${icon('back')}${esc(t('back'))}</button>`;
el.scrollTop = 0;
syncUI();
}
function updateGroupOverlay() {
const top = overlayStack[overlayStack.length - 1];
if (!top || top.desc.type !== 'group') return;
const el = top.el;
if (SESS.session && SESS.session.state === 'locked' && SESS.session.lockedMovie) {
renderGroupLocked(el, SESS.session.lockedMovie);
return;
}
const id = top.desc.id;
if (!id) return;
const tl = sessTally(id);
const voted = String(sessMyVote()) === String(id);
el.querySelectorAll('[data-gs-tally]').forEach(n => { n.textContent = t('gsTally', { n: tl.count, t: tl.total }); });
const vb = el.querySelector('[data-gs-vote]');
if (vb) {
vb.classList.toggle('on', voted);
const sp = vb.querySelector('span');
if (sp) sp.textContent = voted ? t('gsVoted') : t('gsVote');
}
const voters = el.querySelector('[data-gs-voters]');
if (voters) voters.innerHTML = votersHTML(id);
}
/* ---------------- Sessie: verbinden, sync & weergave ---------------- */
function sessMsg(msg) { $('#sess-msg').textContent = msg || ''; }
function sessAttach(c) {
SESS.code = c;
SESS.unSession = FC.watchSession(c, sessOnSnapshot, e => toast(t('voteFail', { msg: e.message }), { icon: 'info', color: 'var(--red)' }));
}
function sessCleanup() {
if (SESS.unSession) { SESS.unSession(); SESS.unSession = null; }
SESS.unsubs.forEach(un => un());
SESS.unsubs = [];
SESS.profs = {};
SESS.session = null;
SESS.code = null;
SESS.shown.clear();
sessFeedPrimed = false;
}
async function sessionJoin(c, n) {
c = (c || '').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
n = (n || '').trim() || 'Gast';
if (c.length !== 6) throw new Error(LANG === 'nl' ? 'Vul de 6-tekens sessiecode in.' : 'Enter the 6-character session code.');
localStorage.setItem('fc_name', n);
if (SESS.code && SESS.code !== c) {
const old = SESS.code;
sessCleanup();
FC.leaveSession(old).catch(() => {});
}
SESS.uid = await FC.joinSession(c, n);
sessMsg('');
sessAttach(c);
switchTab('session');
syncUI();
toast(t('joinedToast', { code: c }), { icon: 'tv', color: 'var(--ind)' });
pushOverlay({ type: 'group' });
}
async function sessionRestore() {
try {
const uid = await FC.ensureUser();
SESS.uid = uid;
const p = await FC.getProfile(uid);
const c = p && p.activeSession;
if (c && /^[A-Z0-9]{6}$/.test(c)) sessAttach(c);
} catch (_) {}
}
function sessOnSnapshot(s) {
if (!s) {
const had = !!SESS.session;
sessCleanup();
if (had) toast(t('sessEnded'), { icon: 'info', color: 'var(--amber)' });
renderSessionView();
syncUI();
scheduleRebuild();
return;
}
const prevLocked = SESS.session && SESS.session.state === 'locked';
SESS.session = s;
const ps = s.participants || {};
const have = {};
SESS.unsubs.forEach(u => { have[u.uid] = true; });
for (const u in ps) {
if (!have[u]) {
const un = FC.watchProfile(u, p => { SESS.profs[u] = p; renderSessionLive(); }, () => {});
un.uid = u;
SESS.unsubs.push(un);
}
}
SESS.unsubs = SESS.unsubs.filter(un => {
if (!ps[un.uid]) { un(); delete SESS.profs[un.uid]; return false; }
return true;
});
const nowLocked = s.state === 'locked' && s.lockedMovie;
if (nowLocked && !prevLocked) {
vibe([12, 40, 12]);
toast(t('lockedToast', { title: s.lockedMovie.t }), { icon: 'checkCircle', color: 'var(--green)' });
}
const top = overlayStack[overlayStack.length - 1];
if (top && top.desc.type === 'group') {
if (nowLocked) renderGroupLocked(top.el, s.lockedMovie);
else if (prevLocked) renderGroup(top.el, top.desc, true);
else updateGroupOverlay();
}
renderSessionView();
syncUI();
if (!sessFeedPrimed) { sessFeedPrimed = true; scheduleRebuild(); }
}
function renderSessionView() {
const live = joined();
$('#sess-auth').classList.toggle('hidden', live);
$('#sess-live').classList.toggle('hidden', !live);
if (live) renderSessionLive();
}
function sessCard(m, isResult) {
const mine = !!S.watchlist[m.id];
const dis = !!S.dislikes[m.id];
const voted = String(sessMyVote()) === String(m.id);
const genres = (m.g || []).slice(0, 3).map(g => genreMap[g] || FC.GENRES[g]).filter(Boolean).join(' · ');
const tl = sessTally(m.id);
const score = SESS.tab === 'samen' ? m.consensus : (m.personal != null ? m.personal : m.consensus);
return `<article class="pick-card" data-id="${m.id}">
<div class="pick-poster">${m.p ? `<img loading="lazy" src="${FC.IMG(m.p, 'w154')}" alt="${esc(m.t)}">` : icon('film')}</div>
<div class="pick-info">
<div class="pick-head"><b class="pick-title">${esc(m.t)}</b>${isResult ? '' : `<span class="match-badge">${FC.pct(score)}% match</span>`}</div>
<div class="pick-meta">
${m.y ? `<span>${m.y}</span>` : ''}
${m.v ? `<span class="mstar">${icon('star', 'icf')}${m.v.toFixed(1)}</span>` : ''}
${genres ? `<span>${esc(genres)}</span>` : ''}
</div>
${isResult ? '' : `<div class="pick-owners">${esc(t('watchlistOf'))} ${esc((m.owners || []).join(', '))}</div>`}
<div class="pick-actions">
${isResult ? '' : `<button type="button" class="cb vote${voted ? ' on' : ''}" data-action="session-vote" data-id="${m.id}">${icon('thumbUp')}<span>${esc(voted ? t('gsVoted') : t('voteThis'))}</span></button>`}
<button type="button" class="cb watch${mine ? ' on' : ''}" data-action="watch-movie" data-movie-btn="watch" data-id="${m.id}" aria-pressed="${mine}" aria-label="${esc(t('mylist'))}">${icon('bookmark')}</button>
<button type="button" class="cb dislike${dis ? ' on' : ''}" data-action="dislike-movie" data-movie-btn="dislike" data-id="${m.id}" aria-pressed="${dis}" aria-label="${esc(t('dislike'))}">${icon('thumbDown')}</button>
${isResult ? '' : `<span class="tally${tl.count ? '' : ' zero'}">${icon('thumbUp')}${tl.text}</span>`}
</div>
</div>
</article>`;
}
function renderSessionLive() {
if (!joined()) return;
const s = SESS.session, parts = s.participants || {};
$('#sess-hcode').textContent = SESS.code;
const clubBtn = $('#sess-club');
if (clubBtn) clubBtn.innerHTML = s.clubReady ? icon('scan') + '<span>' + (LANG === 'nl' ? 'Toon QR' : 'Show QR') + '</span>' : icon('check') + '<span>' + (LANG === 'nl' ? 'Club compleet' : 'Club complete') + '</span>';
$('#sess-chips').innerHTML = Object.entries(parts).map(([u, p]) => {
const isMe = u === SESS.uid;
return `<div class="p-badge${isMe ? ' me' : ''}">
<span class="p-badge-ava">${esc(initialsOf(p.name))}</span>
<span>${esc(p.name)}</span>
${p.vote ? `<span class="vote-state" aria-label="${esc(t('gsVoted'))}">${icon('check')}</span>` : `<span class="wait-state">${LANG === 'nl' ? 'Kiest...' : 'Choosing...'}</span>`}
</div>`;
}).join('');
const me = SESS.profs[SESS.uid];
const bar = $('#sess-sync');
if (me) {
const sum = FC.computeProfileSummary(me);
bar.classList.remove('hidden');
bar.innerHTML = `${icon('spark')}<span>${esc(t('syncLine'))} <strong>${sum.watchlist}</strong> ${esc(t('watchOf'))} · <strong>${sum.likes}</strong> ${esc(t('favsWord'))} · <strong>${sum.entities}</strong> ${esc(t('prefsWord'))}</span>`;
} else bar.classList.add('hidden');
if (s.state === 'locked' && s.lockedMovie) {
const m = s.lockedMovie;
$('#sess-pick').classList.add('hidden');
$('#sess-locked').innerHTML =
`<div class="locked-kicker">${icon('checkCircle')}<span>${esc(t('chosenKicker'))}</span></div>` +
(m.p ? `<img src="${FC.IMG(m.p, 'w342')}" alt="${esc(m.t)}">` : '') +
`<h2>${esc(m.t)}</h2>` +
`<div class="locked-meta"><span>${m.y || ''}</span>${m.v ? `<span>·</span>${icon('star', 'icf')}<span>${m.v.toFixed(1)}</span>` : ''}<span>· ${esc(t('enjoy'))}</span></div>` +
`<div><a class="locked-link" href="https://www.themoviedb.org/movie/${m.id}" target="_blank" rel="noopener">${esc(t('tmdbLink'))} ${icon('arrowRight')}</a></div>` +
`<p class="locked-hint">${esc(t('lockedHint'))}</p>`;
$('#sess-locked').classList.remove('hidden');
return;
}
$('#sess-locked').classList.add('hidden');
$('#sess-pick').classList.remove('hidden');
const ps = sessProfiles();
const list = (SESS.tab === 'samen' ? FC.rankAll(ps) : FC.rankFor(ps, SESS.uid))
.filter(m => !S.dislikes[m.id]).slice(0, 12);
list.forEach(m => {
SESS.byId[m.id] = m;
if (!movieIndex.has(m.id)) indexMovie(sessToApp(m));
});
$('#sess-list').innerHTML = list.length
? list.map(m => sessCard(m, false)).join('')
: emptyHTML('ticket', t('noCandT'), t('noCandB'), null);
updateGroupOverlay();
}
function sessLabels() {
const ic = $('#sess-auth-ic'); if (ic) ic.innerHTML = icon('tv');
const g = $('#sess-google'); if (g) g.innerHTML = icon('google') + `<span>${esc(t('google'))}</span>`;
const sg = $('#sess-suggest'); if (sg) sg.innerHTML = icon('dice') + `<span>${esc(t('gsCta'))}</span>`;
const ts = $('#sess-tab-samen'); if (ts) ts.innerHTML = icon('users') + `<span>${esc(t('tabSamen'))}</span>`;
const tj = $('#sess-tab-jij'); if (tj) tj.innerHTML = icon('spark') + `<span>${esc(t('tabJij'))}</span>`;
const si = $('#sess-search-ic'); if (si) si.innerHTML = icon('search');
const lg = $('#sess-legend');
if (lg) lg.innerHTML = `<span>${icon('thumbUp')}${esc(t('legendVote'))}</span><span>${icon('bookmark')}${esc(t('mylist'))}</span><span>${icon('thumbDown')}${esc(t('legendDislike'))}</span>`;
}
function initSessionUI() {
if (sessUIBound) return;
sessUIBound = true;
sessLabels();
$('#sess-name').value = localStorage.getItem('fc_name') || '';
$('#sess-code').addEventListener('input', e => {
e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
});
$('#sess-form').addEventListener('submit', async e => {
e.preventDefault();
const b = $('#sess-join');
b.disabled = true;
b.textContent = t('connecting');
try { await sessionJoin($('#sess-code').value, $('#sess-name').value); }
catch (err) { sessMsg(err.message); }
finally { b.disabled = false; b.textContent = t('joinBtn'); }
});
$('#sess-google').addEventListener('click', async () => {
sessionStorage.setItem('fc_pending', JSON.stringify({
code: $('#sess-code').value.trim().toUpperCase(),
name: $('#sess-name').value.trim() || 'Gast'
}));
try { await FC.googleLogin(); } catch (err) { sessMsg(err.message); }
});
$('#sess-tab-samen').addEventListener('click', () => {
SESS.tab = 'samen';
$('#sess-tab-samen').classList.add('on');
$('#sess-tab-samen').setAttribute('aria-selected', 'true');
$('#sess-tab-jij').classList.remove('on');
$('#sess-tab-jij').setAttribute('aria-selected', 'false');
renderSessionLive();
});
$('#sess-tab-jij').addEventListener('click', () => {
SESS.tab = 'jij';
$('#sess-tab-jij').classList.add('on');
$('#sess-tab-jij').setAttribute('aria-selected', 'true');
$('#sess-tab-samen').classList.remove('on');
$('#sess-tab-samen').setAttribute('aria-selected', 'false');
renderSessionLive();
});
$('#sess-search').addEventListener('input', () => {
clearTimeout(SESS.searchTimer);
const q = $('#sess-search').value.trim();
if (q.length < 2) { $('#sess-results').innerHTML = ''; return; }
SESS.searchTimer = setTimeout(async () => {
try {
const r = await FC.tmdb('search/movie', { query: q, include_adult: 'false' }, { lang: tmdbLang() });
const res = (r.results || []).slice(0, 5).map(x => {
const m = {
id: x.id, t: x.title, p: x.poster_path, g: x.genre_ids || [],
y: +(x.release_date || '').slice(0, 4) || 0, v: x.vote_average || 0, owners: []
};
SESS.byId[m.id] = m;
if (!movieIndex.has(m.id)) indexMovie(sessToApp(m));
return m;
});
$('#sess-results').innerHTML = res.length
? res.map(m => sessCard(m, true)).join('')
: `<div class="empty" style="padding:18px"><p>${esc(t('noResultsSess'))}</p></div>`;
} catch (_) {
toast(t('errTitle'), { icon: 'info', color: 'var(--red)' });
}
}, 420);
});
}
/* ---------------- Router & overlays ---------------- */
const overlayStack = [];
const okey = d => d.type + ':' + (d.kind || '') + ':' + (d.id || '');
const curDescs = () => overlayStack.map(o => o.desc);
function pushOverlay(desc) {
history.pushState({ overlays: [...curDescs(), desc], tab: activeTab }, '');
syncOverlays(curDescs().concat([desc]));
}
function syncOverlays(descs) {
descs = descs || [];
let common = 0;
while (common < overlayStack.length && common < descs.length && okey(overlayStack[common].desc) === okey(descs[common])) common++;
while (overlayStack.length > common) {
const o = overlayStack.pop();
cleanupOverlaySessions(o.el);
if (o.el._cleanup) { try { o.el._cleanup(); } catch (_) {} }
o.el.classList.add('out');
const el = o.el;
setTimeout(() => el.remove(), 240);
}
for (let i = common; i < descs.length; i++) {
const el = createOverlay(descs[i]);
overlayStack.push({ desc: descs[i], el });
}
document.documentElement.classList.toggle('locked', overlayStack.length > 0);
document.body.classList.toggle('ovl-mode', overlayStack.length > 0);
if (overlayStack.length) setTabbar(false);
else { setTabbar(true); setSearch(window.scrollY < 90); lastWinScroll = window.scrollY; }
syncUI();
}
function createOverlay(desc) {
const root = $('#overlay-root');
if (desc.type === 'sheet') {
const el = document.createElement('div');
el.className = 'sheetwrap';
root.appendChild(el);
renderSheet(el);
return el;
}
const el = document.createElement('div');
el.className = 'overlay' + ((desc.type === 'random' || desc.type === 'group') ? ' dice' : '');
root.appendChild(el);
el._lastScroll = 0;
el._armed = false;
el.addEventListener('scroll', () => overlayScroll(el), { passive: true });
if (desc.type === 'detail') renderDetail(el, desc);
else if (desc.type === 'random') renderRandom(el, desc, false);
else if (desc.type === 'group') renderGroup(el, desc, false);
else if (desc.type === 'person') renderPerson(el, desc);
else if (desc.type === 'browse') renderBrowse(el, desc);
else if (desc.type === 'scan') renderScanner(el, desc);
return el;
}
window.addEventListener('popstate', e => {
const st = e.state || { overlays: [], tab: activeTab };
if (st.tab && st.tab !== activeTab) switchTab(st.tab, true);
syncOverlays(st.overlays || []);
});
document.addEventListener('keydown', e => {
if (e.key === 'Escape' && overlayStack.length) history.back();
if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-action][tabindex]')) {
e.preventDefault();
e.target.click();
}
if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[data-ovw],[data-bio]')) {
e.preventDefault();
toggleClamp(e.target);
}
});
function miniBar(title) {
return `<div class="ominibar"><button type="button" class="oback" data-action="back" aria-label="${esc(t('back'))}">${icon('back')}</button><span class="ot">${esc(title)}</span></div>`;
}
function toggleClamp(p) {
if (!p) return;
const cl = p.classList.toggle('clamp');
p.setAttribute('aria-expanded', String(!cl));
const btn = p.parentElement.querySelector('.morebtn');
if (btn) {
btn.classList.toggle('open', !cl);
btn.innerHTML = `${esc(cl ? t('readMore') : t('readLess'))}${icon('chevDown')}`;
}
}
function certOf(d) {
const rds = (d.release_dates && d.release_dates.results) || [];
const crd = rds.find(r => r.iso_3166_1 === 'NL') || rds.find(r => r.iso_3166_1 === 'US') || rds[0];
if (crd) {
const rel = (crd.release_dates || []).find(x => x.certification);
if (rel) return rel.certification;
}
return '';
}
function peopleBlocks(d) {
const crew = (d.credits && d.credits.crew) || [], cast = (d.credits && d.credits.cast) || [];
const directors = crew.filter(c => c.job === 'Director');
let html = '';
if (directors.length) {
html += `<div class="osec"><h3>${esc(t('director'))}</h3>${directors.slice(0, 2).map(x => `<div class="dirrow" style="margin-bottom:10px">
<button type="button" class="diropen" data-action="open-person" data-id="${x.id}" data-name="${esc(x.name)}">${avatarHTML(x.profile_path, x.name)}<b>${esc(x.name)}</b></button>
<button type="button" class="heartbtn${S.likes.people[x.id] ? ' on' : ''}" data-action="like-entity" data-kind="person" data-id="${x.id}" data-name="${esc(x.name)}" data-role="director" aria-pressed="${!!S.likes.people[x.id]}" aria-label="${esc(t('like'))} ${esc(x.name)}">${icon('heart')}</button>
</div>`).join('')}</div>`;
}
if (cast.length) {
html += `<div class="osec"><h3>${esc(t('cast'))}</h3><div class="cast-scroll">${cast.slice(0, 14).map(c => `<div class="castcard">
<button type="button" class="castopen" data-action="open-person" data-id="${c.id}" data-name="${esc(c.name)}">${avatarHTML(c.profile_path, c.name)}<b>${esc(c.name)}</b><span>${esc(c.character || '')}</span></button>
<button type="button" class="chip-heart${S.likes.people[c.id] ? ' on' : ''}" data-action="like-entity" data-kind="person" data-id="${c.id}" data-name="${esc(c.name)}" data-role="actor" aria-pressed="${!!S.likes.people[c.id]}" aria-label="${esc(t('like'))} ${esc(c.name)}">${icon('heart')}</button>
</div>`).join('')}</div></div>`;
}
return html;
}
function vibeBlock(d) {
const keywords = ((d.keywords && d.keywords.keywords) || []).slice(0, 10);
const dec = decOf(d);
if (!(d.genres && d.genres.length) && !keywords.length && !dec) return '';
return `<div class="osec"><h3>${esc(t('genresSferen'))}</h3><div class="chipwrap">
${(d.genres || []).map(g => chipHTML('genre', g.id, g.name, !!S.likes.genres[g.id])).join('')}
${keywords.map(k => chipHTML('keyword', k.id, k.name, !!S.likes.keywords[k.id])).join('')}
${dec ? chipHTML('decade', dec, decadeLabel(dec), !!S.likes.decades[dec]) : ''}
</div></div>`;
}
function overviewBlock(overview, enNote) {
if (!overview) return '';
const clampText = overview.length > 480;
return `<div class="osec"><h3>${esc(t('story'))}</h3>
<p class="ovw${clampText ? ' clamp' : ''}" data-ovw tabindex="0" role="button" aria-expanded="${!clampText}">${esc(overview)}</p>
${clampText ? `<button type="button" class="morebtn" data-action="toggle-overview">${esc(t('readMore'))}${icon('chevDown')}</button>` : ''}
${enNote ? `<div class="en-note">${esc(t('enNote'))}</div>` : ''}
</div>`;
}
async function localizedOverview(d) {
let overview = d.overview || '', enNote = false;
if (!overview && LANG === 'nl') {
try {
const en = await FC.tmdb('movie/' + d.id, {}, { lang: 'en-US' });
if (en.overview) { overview = en.overview; enNote = true; }
} catch (_) {}
}
return { overview, enNote };
}
const detailData = new Map();
function normalizeMovie(d) {
const crew = (d.credits && d.credits.crew) || [];
const cast = (d.credits && d.credits.cast) || [];
const directors = crew.filter(c => c.job === 'Director');
const keywords = ((d.keywords && d.keywords.keywords) || []).slice(0, 10);
const norm = {
...d,
genre_ids: (d.genres || []).map(g => g.id),
director: directors[0] ? { id: directors[0].id, name: directors[0].name } : null,
cast: cast.slice(0, 5).map(c => ({ id: c.id, name: c.name })),
keywords: keywords.map(k => ({ id: k.id, name: k.name }))
};
indexMovie(norm);
detailData.set(d.id, norm);
return norm;
}
/* ---------------- Detail-overlay ---------------- */
async function renderDetail(el, desc) {
const id = desc.id;
el.innerHTML = miniBar('') + `<div class="dsk"><div class="sk sk-hero"></div><div class="sk sk-line" style="width:70%"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>`;
try {
const d = await FC.tmdb('movie/' + id, { append_to_response: 'credits,keywords,release_dates,videos,recommendations' }, { lang: tmdbLang() });
if (!el.isConnected) return;
const { overview, enNote } = await localizedOverview(d);
const trailer = await fetchTrailer(id, (d.videos && d.videos.results) || []);
if (!el.isConnected) return;
normalizeMovie(d);
const crew = (d.credits && d.credits.crew) || [], cast = (d.credits && d.credits.cast) || [];
const directors = crew.filter(c => c.job === 'Director');
const keywords = ((d.keywords && d.keywords.keywords) || []).slice(0, 10);
const title = displayTitle(d), y = (d.release_date || '').slice(0, 4), dec = decOf(d), cert = certOf(d);
const matches = [];
(d.genres || []).forEach(g => { if (S.likes.genres[g.id]) matches.push(g.name); });
directors.forEach(x => { if (S.likes.people[x.id]) matches.push(x.name); });
cast.slice(0, 10).forEach(x => { if (S.likes.people[x.id]) matches.push(x.name); });
keywords.forEach(k => { if (S.likes.keywords[k.id]) matches.push(k.name); });
if (dec && S.likes.decades[dec]) matches.push(decadeLabel(dec));
const uniq = [...new Set(matches)].slice(0, 4);
const similar = ((d.recommendations && d.recommendations.results) || []).slice(0, 10);
const interest = [];
if (directors[0]) interest.push({ label: t('iDirector'), action: 'open-person', id: directors[0].id, name: directors[0].name });
if (cast[0]) interest.push({ label: t('iActor'), action: 'open-person', id: cast[0].id, name: cast[0].name });
if (d.genres && d.genres[0]) interest.push({ label: t('iGenre'), action: 'open-genre', id: d.genres[0].id, name: d.genres[0].name });
if (dec) interest.push({ label: t('iEra'), action: 'open-decade', id: dec, name: decadeLabel(dec) });
el.innerHTML = miniBar(title) + `
<div class="hero">
<div class="hero-bg">${d.backdrop_path ? `<img src="${IMG(d.backdrop_path, 'w780')}" alt="" onload="this.style.opacity=1" onerror="this.remove()" style="opacity:0;transition:opacity .5s">` : ''}</div>
<div class="hero-in">
<h1>${esc(title)}</h1>
${d.original_title && d.original_title !== title ? `<div class="orig">${esc(d.original_title)}</div>` : ''}
<div class="meta-row">
${y ? `<span style="color:#fff">${y}</span><span class="sep">·</span>` : ''}
${d.runtime ? `<span>${runtimeFmt(d.runtime)}</span><span class="sep">·</span>` : ''}
${d.vote_count > 0 ? `<span class="mstar">${icon('star', 'icf')}${d.vote_average.toFixed(1)}</span>` : ''}
${cert ? `<span class="mpill">${esc(cert)}</span>` : ''}
${trailer ? `<button type="button" class="mpill trailer" data-action="trailer" data-key="${esc(trailer.key)}">${icon('play', 'icf')}${esc(t('trailer'))}</button>` : ''}
</div>
</div>
</div>
${actionRow(id)}
${uniq.length ? `<div class="why">${icon('spark', 'icf')}<p><b>${esc(t('why'))}</b> — ${esc(t('whyLine', { items: uniq.join(' · ') }))}</p></div>` : ''}
${overviewBlock(overview, enNote)}
${peopleBlocks(d)}
${vibeBlock(d)}
<div class="osec" data-similar-sec>
<h3>${esc(t('similar'))}<button type="button" class="seeall" data-action="open-similar" data-id="${id}" data-name="${esc(title)}">${esc(t('seeAll'))}${icon('chevRight')}</button></h3>
<div class="simgrid" data-similar>${Array.from({ length: 2 }, () => '<div><div class="sk sk-poster"></div><div class="sk sk-line"></div></div>').join('')}</div>
</div>
${interest.length ? `<div class="osec"><h3>${esc(t('interest'))}</h3><div class="interest">${interest.map(x => `<button type="button" class="ichip" data-action="${x.action}" data-id="${x.id}" data-name="${esc(x.name)}">${esc(x.label)}${icon('chevRight')}</button>`).join('')}</div></div>` : ''}
<button type="button" class="backwide" data-action="back">${icon('back')}${esc(t('back'))}</button>
<div class="ovl-foot">${esc(t('credit'))}: TMDB</div>`;
(async () => {
let pool = similar;
if (!pool.length) {
try {
const sm = await FC.tmdb('movie/' + id + '/similar', { page: 1 }, { lang: tmdbLang() });
pool = (sm.results || []).slice(0, 10);
} catch (_) { pool = []; }
}
if (!el.isConnected) return;
const sec = el.querySelector('[data-similar-sec]'), grid = el.querySelector('[data-similar]');
pool = pool.filter(m => visibleElsewhere(m) && !S.likes.movies[m.id]).slice(0, 4);
if (!pool.length) { sec.remove(); return; }
grid.innerHTML = pool.map(m => movieCard(m)).join('');
})();
} catch (_) {
if (!el.isConnected) return;
el.innerHTML = miniBar('') + `<div class="err" style="margin-top:30px">${icon('info')}<h4>${esc(t('errTitle'))}</h4><p>${esc(t('errBody'))}</p><button type="button" class="btn btn-ind odetailretry">${esc(t('retry'))}</button></div>`;
const b = el.querySelector('.odetailretry');
if (b) b.addEventListener('click', () => renderDetail(el, desc));
}
}
/* ---------------- Willekeurige suggestie-overlay ---------------- */
async function renderRandom(el, desc, swap) {
const id = desc.id;
if (!swap) el.innerHTML = miniBar('') + `<div class="dsk"><div class="sk sk-hero"></div><div class="sk sk-line" style="width:70%"></div><div class="sk sk-line"></div><div class="sk sk-line short"></div></div>`;
try {
const d = await FC.tmdb('movie/' + id, { append_to_response: 'credits,keywords,release_dates,videos' }, { lang: tmdbLang() });
if (!el.isConnected) return;
const { overview, enNote } = await localizedOverview(d);
const trailer = await fetchTrailer(id, (d.videos && d.videos.results) || []);
if (!el.isConnected) return;
const norm = normalizeMovie(d);
const title = displayTitle(d), y = (d.release_date || '').slice(0, 4), cert = certOf(d);
const reasons = suggReasons(norm, desc.src || '');
el.innerHTML = miniBar(title) + `
<div class="hero">
<div class="hero-bg">${d.backdrop_path ? `<img src="${IMG(d.backdrop_path, 'w780')}" alt="" onload="this.style.opacity=1" onerror="this.remove()" style="opacity:0;transition:opacity .5s">` : ''}</div>
<div class="hero-in">
<h1>${esc(title)}</h1>
${d.original_title && d.original_title !== title ? `<div class="orig">${esc(d.original_title)}</div>` : ''}
<div class="meta-row">
<span class="mpill sugg">${icon('dice')}${esc(t('suggHead'))}</span>
${y ? `<span style="color:#fff">${y}</span><span class="sep">·</span>` : ''}
${d.runtime ? `<span>${runtimeFmt(d.runtime)}</span><span class="sep">·</span>` : ''}
${d.vote_count > 0 ? `<span class="mstar">${icon('star', 'icf')}${d.vote_average.toFixed(1)}</span>` : ''}
${cert ? `<span class="mpill">${esc(cert)}</span>` : ''}
${trailer ? `<button type="button" class="mpill trailer" data-action="trailer" data-key="${esc(trailer.key)}">${icon('play', 'icf')}${esc(t('trailer'))}</button>` : ''}
</div>
</div>
</div>
${actionRow(id)}
${reasons.length ? `<div class="why">${icon('spark', 'icf')}<p><b>${esc(t('why'))}</b> — ${esc(t('whyLine', { items: reasons.join(' · ') }))}</p></div>` : ''}
${overviewBlock(overview, enNote)}
${peopleBlocks(d)}
${vibeBlock(d)}
<button type="button" class="backwide solid" data-action="suggest">${icon('dice')}${esc(t('suggNext'))}</button>
<button type="button" class="backwide" data-action="back">${icon('back')}${esc(t('back'))}</button>
<div class="ovl-foot">${esc(t('credit'))}: TMDB</div>`;
if (swap) {
el.scrollTop = 0;
el._lastScroll = 0;
el._armed = false;
setTabbar(false);
el.classList.remove('rswap');
void el.offsetWidth;
el.classList.add('rswap');
const mb = el.querySelector('.ominibar');
if (mb) mb.classList.remove('solid');
}
} catch (_) {
if (!el.isConnected) return;
el.innerHTML = miniBar('') + `<div class="err" style="margin-top:30px">${icon('info')}<h4>${esc(t('errTitle'))}</h4><p>${esc(t('errBody'))}</p><button type="button" class="btn btn-ind orandretry">${esc(t('retry'))}</button></div>`;
const b = el.querySelector('.orandretry');
if (b) b.addEventListener('click', () => renderRandom(el, desc, false));
}
}
/* ---------------- Persoon-overlay ---------------- */
async function renderPerson(el, desc) {
const id = desc.id;
el.innerHTML = miniBar(desc.name || '') + `<div class="dsk"><div class="sk sk-hero" style="height:110px"></div><div class="sk sk-line" style="width:60%"></div><div class="sk sk-line"></div></div>`;
try {
const p = await FC.tmdb('person/' + id, {}, { lang: tmdbLang() });
if (!el.isConnected) return;
let bio = p.biography || '', enNote = false;
if (!bio && LANG === 'nl') {
try {
const en = await FC.tmdb('person/' + id, {}, { lang: 'en-US' });
if (en.biography) { bio = en.biography; enNote = true; }
} catch (_) {}
}
if (!el.isConnected) return;
const role = p.known_for_department === 'Directing' ? t('roleDirector') : p.known_for_department === 'Acting' ? t('roleActor') : t('roleCrew');
const roleKey = p.known_for_department === 'Directing' ? 'director' : p.known_for_department === 'Acting' ? 'actor' : 'crew';
let bornLine = '';
if (p.birthday) {
try {
const dd = new Intl.DateTimeFormat(LANG, { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(p.birthday));
bornLine = t('born', { d: dd, p: p.place_of_birth || '—' });
} catch (_) {}
}
const bioClamp = bio.length > 400;
el.innerHTML = miniBar(p.name) + `
<div class="phero">
${avatarHTML(p.profile_path, p.name)}
<div class="phero-info">
<h1>${esc(p.name)}</h1>
<span class="role">${esc(role)}</span>
${bornLine ? `<div style="font-size:11px;color:var(--faint);margin-top:6px">${esc(bornLine)}</div>` : ''}
</div>
<button type="button" class="heartbtn${S.likes.people[id] ? ' on' : ''}" data-action="like-entity" data-kind="person" data-id="${id}" data-name="${esc(p.name)}" data-role="${roleKey}" data-profile="${esc(p.profile_path || '')}" aria-pressed="${!!S.likes.people[id]}" aria-label="${esc(t('like'))} ${esc(p.name)}">${icon('heart')}</button>
</div>
${bio ? `<p class="bio${bioClamp ? ' clamp' : ''}" data-bio tabindex="0" role="button" aria-expanded="${!bioClamp}">${esc(bio)}</p>
${bioClamp ? `<div style="padding:0 16px"><button type="button" class="morebtn" data-action="toggle-bio">${esc(t('readMore'))}${icon('chevDown')}</button></div>` : ''}
${enNote ? `<div class="en-note" style="padding:4px 16px 0">${esc(t('enNote'))}</div>` : ''}` : ''}
<div class="otitle">${esc(t('filmsBy', { name: p.name }))}</div>
<div class="grid" data-ogrid></div>
<div data-ostatus></div><div class="osentinel"></div>`;
const grid = el.querySelector('[data-ogrid]'), sent = el.querySelector('.osentinel'), status = el.querySelector('[data-ostatus]');
const sess = makeGridSession(el, grid, sent, status, page => FC.tmdb('discover/movie', { ...HOME_BASE(), with_people: id, page }, { lang: tmdbLang() }));
sess.load();
} catch (_) {
if (!el.isConnected) return;
el.innerHTML = miniBar(desc.name || '') + `<div class="err" style="margin-top:30px">${icon('info')}<h4>${esc(t('errTitle'))}</h4><p>${esc(t('errBody'))}</p><button type="button" class="btn btn-ind opretry">${esc(t('retry'))}</button></div>`;
const b = el.querySelector('.opretry');
if (b) b.addEventListener('click', () => renderPerson(el, desc));
}
}
/* ---------------- Blader-overlay ---------------- */
function renderBrowse(el, desc) {
const kind = desc.kind, id = +desc.id, name = desc.name || '';
const likedMap = kind === 'genre' ? S.likes.genres : kind === 'keyword' ? S.likes.keywords : S.likes.decades;
const title = kind === 'similar' ? t('similarTo', { title: name }) : name;
el.innerHTML = miniBar(title) + `
<div class="browsehead">
<div class="bh-t"><h1>${esc(title)}</h1></div>
${kind !== 'similar' ? `<button type="button" class="heartbtn${likedMap[id] ? ' on' : ''}" data-action="like-entity" data-kind="${kind}" data-id="${id}" data-name="${esc(name)}" aria-pressed="${!!likedMap[id]}" aria-label="${esc(t('like'))} ${esc(name)}">${icon('heart')}</button>` : ''}
</div>
<div class="grid" data-ogrid style="margin-top:8px"></div>
<div data-ostatus></div><div class="osentinel"></div>`;
const grid = el.querySelector('[data-ogrid]'), sent = el.querySelector('.osentinel'), status = el.querySelector('[data-ostatus]');
let fetchFn;
if (kind === 'similar') {
let useSimilar = false;
fetchFn = async page => {
let d = await FC.tmdb('movie/' + id + '/recommendations', { page }, { lang: tmdbLang() });
if (page === 1 && !(d.results || []).length) useSimilar = true;
if (useSimilar) d = await FC.tmdb('movie/' + id + '/similar', { page }, { lang: tmdbLang() });
return d;
};
} else {
fetchFn = page => {
const par = { ...HOME_BASE(), 'vote_count.gte': 10, page };
if (kind === 'genre') par.with_genres = id;
else if (kind === 'keyword') par.with_keywords = id;
else { par['primary_release_date.gte'] = id + '-01-01'; par['primary_release_date.lte'] = (id + 9) + '-12-31'; }
return FC.tmdb('discover/movie', par, { lang: tmdbLang() });
};
}
const sess = makeGridSession(el, grid, sent, status, fetchFn);
sess.load();
}
/* ---------------- Filter- & instellingen-sheet ---------------- */
let sheetPending = null;
let sheetTab = 'filters';
let decStart = 1970;
const clampPct = v => Math.max(0, Math.min(100, v));
function starRowHTML(rating) {
let out = '';
for (let i = 0; i < 10; i++) {
const pct = clampPct((rating - i) * 100);
out += `<span class="st">${icon('star', 'icf base')}<svg class="ic icf fill" style="clip-path:inset(0 ${100 - pct}% 0 0)" aria-hidden="true"><use href="#i-star"/></svg></span>`;
}
return out;
}
function renderSheet(el) {
const F = S.settings.filters;
sheetPending = { rating: F.rating, obscurity: F.obscurity, from: F.from ? +F.from : MIN_YEAR, to: F.to ? +F.to : MAX_YEAR };
el.innerHTML = `<div class="scrim" data-action="back"></div>
<div class="sheet">
<div class="shandle"><i></i></div>
<div class="mtabs" id="sheet-tabs" role="tablist">
<button type="button" role="tab" class="mtab${sheetTab === 'filters' ? ' on' : ''}" data-action="sheet-tab" data-tab="filters" aria-selected="${sheetTab === 'filters'}"><span class="lbl">${esc(t('filters'))}</span></button>
<button type="button" role="tab" class="mtab${sheetTab === 'settings' ? ' on' : ''}" data-action="sheet-tab" data-tab="settings" aria-selected="${sheetTab === 'settings'}"><span class="lbl">${esc(t('settings'))}</span></button>
<span class="mind" id="sheet-ind"></span>
</div>
<div class="sbody">
<div data-panel="filters"${sheetTab !== 'filters' ? ' class="hidden"' : ''}>
<div class="fgroup">
<div class="flabelrow">
<span class="flabel">${esc(t('fRating'))}</span>
<span class="fright"><span class="fval" id="f-rating-val"></span><button type="button" class="fclear hidden" id="f-rating-clear" data-action="rating-clear" aria-label="${esc(t('clear'))}">${icon('x')}</button></span>
</div>
<div class="starslider" id="rate-stars" role="slider" tabindex="0" aria-label="${esc(t('fRating'))}" aria-valuemin="0" aria-valuemax="10"></div>
</div>
<div class="fgroup">
<div class="flabelrow"><span class="flabel">${esc(t('fEra'))}</span><span class="fval" id="f-era-val"></span></div>
<div class="dual" id="era-dual">
<div class="dtrack"></div><div class="dfill" id="era-fill"></div>
<button type="button" class="dthumb" id="era-from" role="slider" aria-label="${esc(t('fEra'))}" aria-valuemin="${MIN_YEAR}" aria-valuemax="${MAX_YEAR}"></button>
<button type="button" class="dthumb" id="era-to" role="slider" aria-label="${esc(t('fEra'))}" aria-valuemin="${MIN_YEAR}" aria-valuemax="${MAX_YEAR}"></button>
</div>
<div class="decrow">
<button type="button" class="decnav" id="dec-prev" data-action="dec-shift" data-dir="-1" aria-label="${esc(t('prevDec'))}">${icon('chevLeft')}</button>
<div class="decbtns" id="dec-btns"></div>
<button type="button" class="decnav" id="dec-next" data-action="dec-shift" data-dir="1" aria-label="${esc(t('nextDec'))}">${icon('chevRight')}</button>
</div>
</div>
<div class="fgroup" style="margin-bottom:6px">
<div class="flabelrow"><span class="flabel">${esc(t('fObs'))}</span><span class="fval" id="f-obs-val"></span></div>
<input type="range" id="f-obs" data-input="f-obs" min="0" max="100" step="5" value="${F.obscurity}" aria-label="${esc(t('fObs'))}">
<div class="fhint" id="f-obs-hint"></div>
</div>
</div>
<div data-panel="settings"${sheetTab !== 'settings' ? ' class="hidden"' : ''}>
<div class="srow">
<div class="stxt"><b>${esc(t('interfaceLang'))}</b></div>
<div class="langseg">
<button type="button" class="${LANG === 'nl' ? 'on' : ''}" data-action="set-lang" data-lang="nl">NL</button>
<button type="button" class="${LANG === 'en' ? 'on' : ''}" data-action="set-lang" data-lang="en">EN</button>
</div>
</div>
<div class="srow">
<div class="stxt"><b>${esc(t('motion'))}</b><span>${esc(t('motionHint'))}</span></div>
<button type="button" class="switch${S.settings.motion ? ' on' : ''}" data-action="toggle-motion" role="switch" aria-checked="${!!S.settings.motion}" aria-label="${esc(t('motion'))}"><i></i></button>
</div>
<div class="srow">
<div class="stxt"><b>${esc(t('resetData'))}</b><span>${esc(t('resetDataHint'))}</span></div>
<button type="button" class="dbtn" data-action="reset-data">${esc(t('reset'))}</button>
</div>
</div>
</div>
<div class="sfoot" data-foot="filters"${sheetTab !== 'filters' ? ' style="display:none"' : ''}>
<button type="button" class="btn btn-ghost" data-action="sheet-reset">${esc(t('reset'))}</button>
<button type="button" class="btn btn-ind" data-action="sheet-apply">${esc(t('apply'))}</button>
</div>
<div class="sfoot" data-foot="settings"${sheetTab !== 'settings' ? ' style="display:none"' : ''}>
<button type="button" class="btn btn-ind" data-action="back">${esc(t('done'))}</button>
</div>
</div>`;
bindStars(el);
bindDual(el);
syncSheetUI(el);
const handle = el.querySelector('.shandle'), panel = el.querySelector('.sheet');
let sy = null, dy = 0;
handle.addEventListener('pointerdown', e => { sy = e.clientY; dy = 0; handle.setPointerCapture(e.pointerId); });
handle.addEventListener('pointermove', e => { if (sy == null) return; dy = Math.max(0, e.clientY - sy); panel.style.transform = `translateY(${dy}px)`; });
const end = () => { if (sy == null) return; panel.style.transform = ''; if (dy > 80) history.back(); sy = null; };
handle.addEventListener('pointerup', end);
handle.addEventListener('pointercancel', end);
requestAnimationFrame(() => placeInd('sheet-tabs', 'sheet-ind', el.querySelector('.mtab.on')));
}
function setSheetTab(tab) {
if (tab === sheetTab) return;
sheetTab = tab;
const ov = overlayStack[overlayStack.length - 1];
if (!ov || ov.desc.type !== 'sheet') return;
const root = ov.el;
root.querySelectorAll('.mtab').forEach(b => {
const on = b.dataset.tab === sheetTab;
b.classList.toggle('on', on);
b.setAttribute('aria-selected', String(on));
});
root.querySelectorAll('[data-panel]').forEach(p => p.classList.toggle('hidden', p.dataset.panel !== sheetTab));
root.querySelectorAll('[data-foot]').forEach(f => { f.style.display = f.dataset.foot === sheetTab ? '' : 'none'; });
placeInd('sheet-tabs', 'sheet-ind', root.querySelector('.mtab.on'));
const body = root.querySelector('.sbody');
if (body) body.scrollTop = 0;
if (sheetTab === 'filters') requestAnimationFrame(() => syncSheetUI(root));
vibe(6);
}
function bindStars(el) {
const box = el.querySelector('#rate-stars');
const set = x => {
const r = box.getBoundingClientRect();
sheetPending.rating = clamp(Math.round((x - r.left) / r.width * 20) / 2, 0, 10);
syncSheetUI(el);
};
box.addEventListener('pointerdown', e => { e.preventDefault(); box.setPointerCapture(e.pointerId); box._drag = true; set(e.clientX); vibe(4); });
box.addEventListener('pointermove', e => { if (box._drag) set(e.clientX); });
const up = () => { box._drag = false; };
box.addEventListener('pointerup', up);
box.addEventListener('pointercancel', up);
box.addEventListener('keydown', e => {
let d = 0;
if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') d = -0.5;
else if (e.key === 'ArrowRight' || e.key === 'ArrowUp') d = 0.5;
else if (e.key === 'Home') { e.preventDefault(); sheetPending.rating = 0; syncSheetUI(el); return; }
else if (e.key === 'End') { e.preventDefault(); sheetPending.rating = 10; syncSheetUI(el); return; }
if (!d) return;
e.preventDefault();
sheetPending.rating = clamp(sheetPending.rating + d, 0, 10);
syncSheetUI(el);
});
}
function bindDual(el) {
const dual = el.querySelector('#era-dual');
const span = MAX_YEAR - MIN_YEAR;
const setX = (which, clientX) => {
const r = dual.getBoundingClientRect();
const w = Math.max(1, r.width - 2 * PAD);
const year = MIN_YEAR + Math.round(clamp((clientX - r.left - PAD) / w, 0, 1) * span);
if (which === 'from') sheetPending.from = Math.min(year, sheetPending.to);
else sheetPending.to = Math.max(year, sheetPending.from);
syncSheetUI(el);
};
['from', 'to'].forEach(which => {
const th = el.querySelector('#era-' + which);
th.addEventListener('pointerdown', e => { e.preventDefault(); th.setPointerCapture(e.pointerId); th._drag = true; setX(which, e.clientX); vibe(4); });
th.addEventListener('pointermove', e => { if (th._drag) setX(which, e.clientX); });
const up = () => { th._drag = false; };
th.addEventListener('pointerup', up);
th.addEventListener('pointercancel', up);
th.addEventListener('keydown', e => {
let d = 0;
if (e.key === 'ArrowLeft') d = -1;
else if (e.key === 'ArrowRight') d = 1;
else if (e.key === 'PageDown') d = -10;
else if (e.key === 'PageUp') d = 10;
if (!d) return;
e.preventDefault();
if (which === 'from') sheetPending.from = clamp(sheetPending.from + d, MIN_YEAR, sheetPending.to);
else sheetPending.to = clamp(sheetPending.to + d, sheetPending.from, MAX_YEAR);
syncSheetUI(el);
});
});
}
function syncSheetUI(el) {
if (!el || !el.isConnected || !sheetPending) return;
const rv = el.querySelector('#f-rating-val'), rc = el.querySelector('#f-rating-clear'), stars = el.querySelector('#rate-stars');
if (rv) rv.textContent = sheetPending.rating > 0 ? ('>= ' + sheetPending.rating.toFixed(1)) : t('any');
if (rc) rc.classList.toggle('hidden', !(sheetPending.rating > 0));
if (stars) {
stars.innerHTML = starRowHTML(sheetPending.rating);
stars.setAttribute('aria-valuenow', String(sheetPending.rating));
stars.setAttribute('aria-valuetext', sheetPending.rating > 0 ? sheetPending.rating.toFixed(1) : t('any'));
}
const ov = el.querySelector('#f-obs-val'), oh = el.querySelector('#f-obs-hint'), o = el.querySelector('#f-obs');
if (ov) ov.textContent = obsLabel(sheetPending.obscurity) + (sheetPending.obscurity > 0 ? ' · ' + sheetPending.obscurity + '%' : '');
if (oh) oh.textContent = sheetPending.obscurity > 0 ? t('obsHint', { n: fmtCompact(obsCap(sheetPending.obscurity)) }) : '';
if (o) { o.value = sheetPending.obscurity; o.style.setProperty('--p', sheetPending.obscurity + '%'); }
const dual = el.querySelector('#era-dual');
if (dual) {
const w = dual.getBoundingClientRect().width || dual.offsetWidth || 300;
const inner = Math.max(1, w - 2 * PAD), span = MAX_YEAR - MIN_YEAR;
const fx = PAD + (sheetPending.from - MIN_YEAR) / span * inner;
const tx = PAD + (sheetPending.to - MIN_YEAR) / span * inner;
const fill = el.querySelector('#era-fill'), hf = el.querySelector('#era-from'), ht = el.querySelector('#era-to');
if (fill) { fill.style.left = fx + 'px'; fill.style.width = Math.max(0, tx - fx) + 'px'; }
if (hf) { hf.style.left = fx + 'px'; hf.setAttribute('aria-valuenow', String(sheetPending.from)); }
if (ht) { ht.style.left = tx + 'px'; ht.setAttribute('aria-valuenow', String(sheetPending.to)); }
}
const ev = el.querySelector('#f-era-val');
if (ev) ev.textContent = (sheetPending.from === MIN_YEAR && sheetPending.to === MAX_YEAR) ? t('eraAll') : (sheetPending.from + ' – ' + sheetPending.to);
const db = el.querySelector('#dec-btns');
if (db) {
const decs = [decStart, decStart + 10, decStart + 20];
db.innerHTML = decs.map(d => {
const on = sheetPending.from === d && sheetPending.to === Math.min(d + 9, MAX_YEAR);
return `<button type="button" class="decbtn${on ? ' on' : ''}" data-action="dec-pick" data-dec="${d}">${decShort(d)}</button>`;
}).join('');
const pv = el.querySelector('#dec-prev'), nx = el.querySelector('#dec-next');
if (pv) pv.disabled = decStart <= MIN_YEAR;
if (nx) nx.disabled = decStart + 20 >= MAX_DEC;
}
}
function applyFilters() {
const p = sheetPending;
const full = p.from === MIN_YEAR && p.to === MAX_YEAR;
S.settings.filters = { rating: p.rating, obscurity: p.obscurity, from: full ? '' : String(p.from), to: full ? '' : String(p.to) };
commit();
history.back();
if (activeTab === 'home') {
if (searchActive) enterSearch(searchState.q);
else resetFeed();
}
}
/* ---------------- UI-synchronisatie & tabbladen ---------------- */
let activeTab = 'home';
const scrollTops = { home: 0, favs: 0, watch: 0, session: 0 };
function updateBrand() {
const suffix = activeTab === 'home' ? '' : ' · ' + t(activeTab === 'favs' ? 'favs' : activeTab === 'watch' ? 'watch' : 'session');
$('#brand-tab').textContent = suffix;
$('#brand-btn').setAttribute('aria-label', 'Filmclub' + suffix);
}
function updateHeaderBtn() {
const home = activeTab === 'home';
$('#header-ic').setAttribute('href', home ? '#i-filter' : '#i-sliders');
$('#filter-btn').setAttribute('aria-label', home ? t('filters') : t('settings'));
}
function updateFab() {
const top = overlayStack[overlayStack.length - 1];
const groupTop = top && (top.desc.type === 'random' || top.desc.type === 'group');
const base = activeTab === 'home' || (activeTab === 'session' && joined());
const show = base && (!top || groupTop);
$('#fab-zone').classList.toggle('hidden', !show);
$('#fab').classList.toggle('group', joined());
$('#fab').setAttribute('aria-label', joined() ? t('fabAriaGroup') : t('fabAria'));
}
function syncUI() {
const nf = Object.keys(S.likes.movies).length, nw = Object.keys(S.watchlist).length;
const bf = $('#badge-fav'), bw = $('#badge-watch');
bf.textContent = nf;
bf.classList.toggle('hidden', !nf);
bw.textContent = nw;
bw.classList.toggle('hidden', !nw);
const bs = $('#badge-session');
const pc = Object.keys((SESS.session && SESS.session.participants) || {}).length;
bs.textContent = pc;
bs.classList.toggle('hidden', !joined());
bs.classList.toggle('live', joined());
const bn = $('#session-banner');
if (joined()) {
bn.classList.remove('hidden');
bn.innerHTML = `<span class="live-dot"></span>${icon('users')}<span><b>${esc(t('banner'))}</b> · ${esc(SESS.code)} · ${pc} ${esc(t('participants'))}</span>${icon('chevRight')}`;
} else bn.classList.add('hidden');
const fc = filterCount(), fb = $('#filter-badge');
fb.textContent = fc;
fb.classList.toggle('hidden', activeTab !== 'home' || !fc);
const top = overlayStack[overlayStack.length - 1];
document.body.classList.toggle('dice-mode', !!(top && (top.desc.type === 'random' || top.desc.type === 'group')));
$$('.tabbtn').forEach(b => b.classList.toggle('on', !overlayStack.length && b.dataset.tab === activeTab));
$$('[data-movie-btn]').forEach(b => {
const id = +b.dataset.id, k = b.dataset.movieBtn;
const on = k === 'like' ? !!S.likes.movies[id] : k === 'dislike' ? !!S.dislikes[id] : k === 'hide' ? !!S.hidden[id] : !!S.watchlist[id];
b.classList.toggle('on', on);
b.setAttribute('aria-pressed', String(on));
});
$$('[data-action="like-entity"]').forEach(b => {
const kind = b.dataset.kind, id = b.dataset.id;
const map = kind === 'person' ? S.likes.people : kind === 'genre' ? S.likes.genres : kind === 'keyword' ? S.likes.keywords : S.likes.decades;
const on = !!map[id];
b.classList.toggle('on', on);
b.setAttribute('aria-pressed', String(on));
const chip = b.closest('.chip');
if (chip) chip.classList.toggle('on', on);
});
renderActiveFilters();
updateHeaderBtn();
updateFab();
}
let cloudBridge = null;
function commit() {
save();
_profile = null;
syncUI();
scheduleListRender();
if (cloudBridge) cloudBridge.schedulePush(S);
}
function switchTab(tab, fromRoute) {
if (!fromRoute && overlayStack.length) {
syncOverlays([]);
history.replaceState({ overlays: [], tab: activeTab }, '');
}
if (tab === activeTab && !fromRoute) {
setTabbar(true);
setSearch(true);
window.scrollTo({ top: 0, behavior: 'smooth' });
return;
}
scrollTops[activeTab] = window.scrollY;
activeTab = tab;
document.body.dataset.tab = tab;
$$('.view').forEach(v => v.classList.add('hidden'));
$('#view-' + tab).classList.remove('hidden');
updateBrand();
if (tab === 'favs') renderFavs();
if (tab === 'watch') renderWatch();
if (tab === 'session') renderSessionView();
if (tab === 'home' && feedDirty) runRebuild();
if (!fromRoute) history.replaceState({ overlays: [], tab }, '');
window.scrollTo(0, scrollTops[tab] || 0);
lastWinScroll = window.scrollY;
setTabbar(true);
setSearch(true);
syncUI();
if (tab === 'favs') requestAnimationFrame(() => applyPager(false));
}
function applyStaticI18n() {
document.documentElement.lang = LANG;
$$('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
$('#search-input').placeholder = t('searchPh');
$('#search-clear').setAttribute('aria-label', t('clear'));
const sc = $('#sess-code'); if (sc) sc.placeholder = t('codePh');
const sn = $('#sess-name'); if (sn) sn.placeholder = t('namePh');
const ss = $('#sess-search'); if (ss) ss.placeholder = t('searchSessPh');
sessLabels();
document.body.classList.toggle('no-motion', !S.settings.motion);
updateBrand();
updateHeaderBtn();
}
async function setLang(l) {
if (l === LANG) return;
LANG = l;
S.settings.lang = l;
save();
FC.clearTmdbCache();
genreMap = {};
applyStaticI18n();
await Promise.race([loadGenres(), sleep(1500)]);
overlayStack.forEach(o => {
cleanupOverlaySessions(o.el);
if (o.desc.type === 'sheet') renderSheet(o.el);
else if (o.desc.type === 'detail') renderDetail(o.el, o.desc);
else if (o.desc.type === 'random') renderRandom(o.el, o.desc, false);
else if (o.desc.type === 'group') renderGroup(o.el, o.desc, false);
else if (o.desc.type === 'person') renderPerson(o.el, o.desc);
else if (o.desc.type === 'browse') renderBrowse(o.el, o.desc);
});
if (activeTab === 'favs') renderFavs();
if (activeTab === 'watch') renderWatch();
if (activeTab === 'session') renderSessionView();
if (activeTab === 'home') {
if (searchActive) enterSearch(searchState.q);
else resetFeed();
}
syncUI();
}
/* ---------------- Gebruikersacties ---------------- */
const inflightEnrich = new Set();
function enrichInto(id, map) {
const snap = map[id];
if (!snap || (snap.director !== null && snap.director !== undefined) || inflightEnrich.has(id)) return;
inflightEnrich.add(id);
FC.tmdb('movie/' + id, { append_to_response: 'credits,keywords' }, { lang: 'en-US' }).then(d => {
const s = map[id];
if (!s) return;
const dir = ((d.credits && d.credits.crew) || []).find(c => c.job === 'Director');
s.director = dir ? { id: dir.id, name: dir.name } : null;
s.cast = ((d.credits && d.credits.cast) || []).slice(0, 5).map(c => ({ id: c.id, name: c.name }));
s.keywords = ((d.keywords && d.keywords.keywords) || []).slice(0, 10).map(k => ({ id: k.id, name: k.name }));
if (!s.genre_ids || !s.genre_ids.length) s.genre_ids = (d.genres || []).map(g => g.id);
commit();
scheduleRebuild();
}).catch(() => {}).finally(() => inflightEnrich.delete(id));
}
function removeCards(id, onlyFeed) {
const removed = [];
const scope = onlyFeed ? '#feed-grid .card[data-id="' + id + '"]' : '.card[data-id="' + id + '"]';
$$(scope).forEach(c => {
if (c.closest('#view-favs')) return;
removed.push({ c, parent: c.parentNode, next: c.nextSibling });
c.classList.add('bye');
setTimeout(() => c.remove(), 250);
});
return removed;
}
function restoreCards(removed) {
removed.forEach(r => {
if (r.parent && r.parent.isConnected) {
r.c.classList.remove('bye');
r.parent.insertBefore(r.c, r.next && r.next.isConnected ? r.next : null);
}
});
}
const ACTIONS = {
tab: el => switchTab(el.dataset.tab),
'go-home': () => switchTab('home'),
'open-filters': () => {
if (overlayStack.length && overlayStack[overlayStack.length - 1].desc.type === 'sheet') return;
sheetTab = activeTab === 'home' ? 'filters' : 'settings';
pushOverlay({ type: 'sheet' });
},
back: () => { if (overlayStack.length) history.back(); },
'scan-qr': () => pushOverlay({ type: 'scan' }),
'scan-manual': () => {
if (overlayStack.length) history.back();
setTimeout(() => { switchTab('session'); setTimeout(() => { try { $('#sess-code').focus(); } catch (_) {} }, 320); }, 260);
},
'scan-torch': el => { if (el._torch) el._torch(); },
'session-club': async () => {
if (!joined()) return;
const v = !(SESS.session && SESS.session.clubReady);
try {
await FC.hostSet(SESS.code, { clubReady: v });
toast(v ? (LANG === 'nl' ? 'Club compleet — de TV gaat kiezen' : 'Club complete — TV starts picking') : (LANG === 'nl' ? 'QR weer zichtbaar op de TV' : 'QR visible on the TV again'), { icon: 'check', color: 'var(--green)' });
} catch (err) { toast(t('voteFail', { msg: err.message }), { icon: 'info', color: 'var(--red)' }); }
},
'af-remove': el => {
const k = el.dataset.key, F = S.settings.filters;
if (k === 'rating') F.rating = 0;
else if (k === 'era') { F.from = ''; F.to = ''; }
else if (k === 'obscurity') F.obscurity = 0;
commit();
if (activeTab === 'home') { if (searchActive) enterSearch(searchState.q); else resetFeed(); }
},
'af-clear': () => {
S.settings.filters = defFilters();
commit();
if (activeTab === 'home') { if (searchActive) enterSearch(searchState.q); else resetFeed(); }
},
'open-movie': el => pushOverlay({ type: 'detail', id: +el.dataset.id }),
'open-person': el => pushOverlay({ type: 'person', id: +el.dataset.id, name: el.dataset.name || '' }),
'open-genre': el => pushOverlay({ type: 'browse', kind: 'genre', id: +el.dataset.id, name: el.dataset.name || genreMap[el.dataset.id] || '' }),
'open-keyword': el => pushOverlay({ type: 'browse', kind: 'keyword', id: +el.dataset.id, name: el.dataset.name || '' }),
'open-decade': el => pushOverlay({ type: 'browse', kind: 'decade', id: +el.dataset.id, name: decadeLabel(+el.dataset.id) }),
'open-similar': el => pushOverlay({ type: 'browse', kind: 'similar', id: +el.dataset.id, name: el.dataset.name || '' }),
'like-movie': (el, e) => {
e.stopPropagation();
const id = +el.dataset.id;
if (S.likes.movies[id]) {
const prev = S.likes.movies[id];
delete S.likes.movies[id];
commit();
scheduleRebuild();
toast(t('removedFav'), { icon: 'heart', color: 'var(--red)', undoLabel: t('undo'), undo: () => { S.likes.movies[id] = prev; commit(); scheduleRebuild(); } });
} else {
const m = detailData.get(id) || getMovie(id);
delete S.dislikes[id];
delete S.hidden[id];
S.likes.movies[id] = snapMovie(m.id ? m : { id });
commit();
enrichInto(id, S.likes.movies);
scheduleRebuild();
vibe(15);
toast(t('addedFav'), { icon: 'heart', color: 'var(--red)' });
}
},
'dislike-movie': (el, e) => {
e.stopPropagation();
const id = +el.dataset.id;
if (S.dislikes[id]) {
delete S.dislikes[id];
commit();
scheduleRebuild();
toast(t('unhidden'), { icon: 'check', color: 'var(--green)' });
} else {
const m = getMovie(id);
const prevLike = S.likes.movies[id];
delete S.likes.movies[id];
S.dislikes[id] = snapMovie(m.id ? m : { id });
commit();
enrichInto(id, S.dislikes);
scheduleRebuild();
vibe([10, 40, 10]);
const removed = removeCards(id, false);
toast(t('dislikeDone'), {
icon: 'thumbDown', color: 'var(--dim)', undoLabel: t('undo'), undo: () => {
delete S.dislikes[id];
if (prevLike) S.likes.movies[id] = prevLike;
commit();
scheduleRebuild();
restoreCards(removed);
}
});
}
},
'hide-movie': (el, e) => {
e.stopPropagation();
const id = +el.dataset.id;
if (S.hidden[id]) {
const prev = S.hidden[id];
delete S.hidden[id];
commit();
scheduleRebuild();
toast(t('unhidden'), { icon: 'eyeOff', color: 'var(--dim)', undoLabel: t('undo'), undo: () => { S.hidden[id] = prev; commit(); scheduleRebuild(); } });
} else {
const m = getMovie(id);
S.hidden[id] = snapMovie(m.id ? m : { id });
commit();
scheduleRebuild();
vibe(10);
const removed = removeCards(id, false);
toast(t('hideDone'), {
icon: 'eyeOff', color: 'var(--dim)', undoLabel: t('undo'), undo: () => {
delete S.hidden[id];
commit();
scheduleRebuild();
restoreCards(removed);
}
});
const top = overlayStack[overlayStack.length - 1];
if (top && top.desc.type === 'random' && +top.desc.id === id) ACTIONS.suggest();
}
},
'watch-movie': (el, e) => {
e.stopPropagation();
const id = +el.dataset.id;
if (S.watchlist[id]) {
const prev = S.watchlist[id];
delete S.watchlist[id];
commit();
scheduleRebuild();
toast(t('removedWatch'), { icon: 'bookmark', color: 'var(--ind)', undoLabel: t('undo'), undo: () => { S.watchlist[id] = prev; commit(); scheduleRebuild(); } });
} else {
const m = detailData.get(id) || getMovie(id);
S.watchlist[id] = snapMovie(m.id ? m : { id });
commit();
scheduleRebuild();
vibe(12);
const removed = removeCards(id, true);
toast(t('addedWatch'), {
icon: 'bookmark', color: 'var(--ind)', undoLabel: t('undo'), undo: () => {
delete S.watchlist[id];
commit();
scheduleRebuild();
restoreCards(removed);
}
});
}
},
'like-entity': (el, e) => {
e.stopPropagation();
const kind = el.dataset.kind, id = el.dataset.id, name = el.dataset.name || '';
const map = kind === 'person' ? S.likes.people : kind === 'genre' ? S.likes.genres : kind === 'keyword' ? S.likes.keywords : S.likes.decades;
if (map[id]) {
const prev = map[id];
delete map[id];
commit();
scheduleRebuild();
toast(t('entityUnliked', { name }), { icon: 'heart', color: 'var(--dim)', undoLabel: t('undo'), undo: () => { map[id] = prev; commit(); scheduleRebuild(); } });
} else {
if (kind === 'person') map[id] = { name, role: el.dataset.role || '', profile_path: el.dataset.profile || '', addedAt: Date.now() };
else map[id] = { name, addedAt: Date.now() };
commit();
scheduleRebuild();
vibe(12);
toast(t('entityLiked', { name }), { icon: 'spark', color: 'var(--ind)' });
}
},
'session-vote': async (el, e) => {
e.stopPropagation();
if (!joined()) return;
const id = el.dataset.id;
const nv = String(sessMyVote()) === String(id) ? null : id;
try {
await FC.setVote(SESS.code, nv);
vibe(12);
toast(nv ? t('voteGiven') : t('voteWithdrawn'), { icon: nv ? 'thumbUp' : 'check', color: 'var(--green)' });
} catch (err) {
toast(t('voteFail', { msg: err.message }), { icon: 'info', color: 'var(--red)' });
}
},
'session-leave': async () => {
const c = SESS.code;
if (!c) return;
if (overlayStack.length) {
syncOverlays([]);
history.replaceState({ overlays: [], tab: activeTab }, '');
}
sessCleanup();
await FC.leaveSession(c).catch(() => {});
toast(t('left'), { icon: 'check', color: 'var(--dim)' });
renderSessionView();
syncUI();
scheduleRebuild();
},
'session-reset': async () => {
if (!SESS.code) return;
try {
await FC.resetRound(SESS.code);
toast(t('newRoundStarted'), { icon: 'check', color: 'var(--green)' });
} catch (_) {
toast(t('resetFail'), { icon: 'info', color: 'var(--red)' });
}
},
'retry-feed': () => { if (feedSession) { feedSession.done = false; feedSession.load(); } },
'search-retry': () => searchLoad(),
'search-clear': () => exitSearch(),
'to-top': () => window.scrollTo({ top: 0, behavior: 'smooth' }),
'fav-seg': el => setFavSeg(el.dataset.seg),
suggest: async () => {
const fab = $('#fab');
if (fab._busy) return;
fab._busy = true;
fab.classList.add('spin');
try {
if (joined()) {
if (SESS.session.state === 'locked') { toast(t('roundDone'), { icon: 'info', color: 'var(--amber)' }); return; }
const top = overlayStack[overlayStack.length - 1];
if (top && top.desc.type === 'group') {
const pick = await pickGroupSuggestion();
if (!pick) { toast(t('gsEmptyT'), { icon: 'info', color: 'var(--amber)' }); return; }
top.desc.id = pick.m.id;
top.desc.src = 'group';
history.replaceState({ overlays: curDescs(), tab: activeTab }, '');
renderGroup(top.el, top.desc, true, pick);
} else {
pushOverlay({ type: 'group' });
}
vibe(12);
return;
}
const res = await pickSuggestion();
if (!res) { toast(t('errTitle'), { icon: 'info', color: 'var(--amber)' }); return; }
indexMovie(res.m);
const top = overlayStack[overlayStack.length - 1];
if (top && top.desc.type === 'random') {
top.desc.id = res.m.id;
top.desc.src = res.srcName || '';
history.replaceState({ overlays: curDescs(), tab: activeTab }, '');
renderRandom(top.el, top.desc, true);
} else {
pushOverlay({ type: 'random', id: res.m.id, src: res.srcName || '' });
}
vibe(12);
} finally {
fab._busy = false;
setTimeout(() => fab.classList.remove('spin'), 520);
}
},
'toggle-overview': el => toggleClamp(el.parentElement.querySelector('[data-ovw]')),
'toggle-bio': el => toggleClamp(el.closest('.overlay').querySelector('[data-bio]')),
trailer: el => { window.open('https://www.youtube.com/watch?v=' + encodeURIComponent(el.dataset.key), '_blank', 'noopener'); },
'sheet-tab': el => setSheetTab(el.dataset.tab),
'rating-clear': () => {
sheetPending.rating = 0;
const ov = overlayStack[overlayStack.length - 1];
if (ov) syncSheetUI(ov.el);
},
'dec-shift': el => {
const dir = +el.dataset.dir;
decStart = clamp(decStart + dir * 10, MIN_YEAR, MAX_DEC - 20);
const ov = overlayStack[overlayStack.length - 1];
if (ov) syncSheetUI(ov.el);
vibe(6);
},
'dec-pick': el => {
const d = +el.dataset.dec;
sheetPending.from = d;
sheetPending.to = Math.min(d + 9, MAX_YEAR);
const ov = overlayStack[overlayStack.length - 1];
if (ov) syncSheetUI(ov.el);
vibe(6);
},
'toggle-motion': el => {
S.settings.motion = !S.settings.motion;
save();
el.classList.toggle('on', S.settings.motion);
el.setAttribute('aria-checked', String(S.settings.motion));
document.body.classList.toggle('no-motion', !S.settings.motion);
},
'reset-data': () => {
const prev = {
likes: JSON.parse(JSON.stringify(S.likes)),
dislikes: { ...S.dislikes },
hidden: { ...S.hidden },
watchlist: { ...S.watchlist }
};
S.likes = { movies: {}, people: {}, genres: {}, keywords: {}, decades: {} };
S.dislikes = {};
S.hidden = {};
S.watchlist = {};
commit();
scheduleRebuild();
if (activeTab === 'favs') renderFavs();
if (activeTab === 'watch') renderWatch();
toast(t('resetDone'), {
icon: 'check', color: 'var(--amber)', undoLabel: t('undo'), undo: () => {
S.likes = prev.likes;
S.dislikes = prev.dislikes;
S.hidden = prev.hidden;
S.watchlist = prev.watchlist;
commit();
scheduleRebuild();
if (activeTab === 'favs') renderFavs();
if (activeTab === 'watch') renderWatch();
}
});
},
'sheet-reset': () => {
sheetPending = { rating: 0, obscurity: 0, from: MIN_YEAR, to: MAX_YEAR };
decStart = 1970;
const ov = overlayStack[overlayStack.length - 1];
if (ov && ov.desc.type === 'sheet') syncSheetUI(ov.el);
vibe(8);
},
'sheet-apply': () => applyFilters(),
'set-lang': el => setLang(el.dataset.lang)
};
document.addEventListener('click', e => {
if (suppressClick) {
e.stopPropagation();
e.preventDefault();
suppressClick = false;
return;
}
const ov = e.target.closest('[data-ovw],[data-bio]');
if (ov) { toggleClamp(ov); return; }
const el = e.target.closest('[data-action]');
if (!el) return;
const fn = ACTIONS[el.dataset.action];
if (fn) fn(el, e);
}, true);
document.addEventListener('input', e => {
const el = e.target.closest('[data-input]');
if (!el || !sheetPending) return;
if (el.dataset.input === 'f-obs') sheetPending.obscurity = +el.value;
const ov = overlayStack[overlayStack.length - 1];
if (ov && ov.desc.type === 'sheet') syncSheetUI(ov.el);
});
/* ---------------- Veeggebaren ---------------- */
(function initGestures() {
let sx = 0, sy = 0, st = 0, mode = null, lock = null, dx = 0;
document.addEventListener('touchstart', e => {
mode = null; lock = null; dx = 0;
if (e.touches.length !== 1) return;
const top = overlayStack[overlayStack.length - 1];
if (top && top.desc.type === 'sheet') {
if (e.target.closest('.starslider,.dual,input,.decrow,.langseg,.mtabs,.shandle,.switch')) return;
mode = 'sheet';
} else if (!overlayStack.length && activeTab === 'favs') {
if (e.target.closest('.mtabs,#fab-zone,#toasts')) return;
mode = 'favs';
} else return;
const t2 = e.touches[0];
sx = t2.clientX; sy = t2.clientY; st = Date.now();
}, { passive: true });
document.addEventListener('touchmove', e => {
if (!mode || e.touches.length !== 1) return;
const t2 = e.touches[0];
const mx = t2.clientX - sx, my = t2.clientY - sy;
if (!lock) {
if (Math.abs(mx) > 10 && Math.abs(mx) > Math.abs(my) * 1.2) lock = 'x';
else if (Math.abs(my) > 10) { mode = null; return; }
else return;
}
if (mode !== 'favs') return;
e.preventDefault();
dx = mx;
paintDrag(dx);
}, { passive: false });
const finish = e => {
if (!mode) return;
const m = mode, wasX = lock === 'x';
mode = null; lock = null;
const t2 = e.changedTouches ? e.changedTouches[0] : null;
const fdx = t2 ? t2.clientX - sx : dx, fdy = t2 ? t2.clientY - sy : 0;
if (m === 'favs') {
const vp = $('#fav-content'), W = vp.clientWidth || window.innerWidth;
const i = favIdx();
if (!wasX) { applyPager(false); return; }
const fast = Math.abs(dx) > 40 && Date.now() - st < 260;
let dir = 0;
const th = Math.max(46, W * 0.2);
if (dx < -th || (fast && dx < -24)) dir = 1;
else if (dx > th || (fast && dx > 24)) dir = -1;
const n = clamp(i + dir, 0, FAV_SEGS.length - 1);
if (n !== i) { favSeg = FAV_SEGS[n][0]; vibe(6); }
if (Math.abs(dx) > 12) { suppressClick = true; setTimeout(() => { suppressClick = false; }, 420); }
applyPager(true);
} else if (m === 'sheet') {
if (!wasX && !(Math.abs(fdx) > 55 && Math.abs(fdx) > Math.abs(fdy) * 1.6)) return;
if (Date.now() - st > 700) return;
if (Math.abs(fdx) > 55 && Math.abs(fdx) > Math.abs(fdy) * 1.6) setSheetTab(fdx < 0 ? 'settings' : 'filters');
}
};
document.addEventListener('touchend', finish, { passive: true });
document.addEventListener('touchcancel', () => { if (mode === 'favs') applyPager(true); mode = null; lock = null; }, { passive: true });
})();
/* ---------------- Zoekbalk ---------------- */
const searchInput = $('#search-input');
const runSearch = debounce(() => {
const q = searchInput.value.trim();
$('#search-clear').classList.toggle('hidden', !q);
if (q.length >= 2) {
if (q !== searchState.q || !searchActive) enterSearch(q);
} else if (searchActive) {
exitSearch();
}
}, 450);
searchInput.addEventListener('input', runSearch);
searchInput.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); searchInput.blur(); } });
searchInput.addEventListener('focus', () => setSearch(true));
/* ---------------- Initialisatie ---------------- */
window.addEventListener('scroll', windowScroll, { passive: true });
window.addEventListener('resize', () => {
if (activeTab === 'favs') applyPager(false);
const ov = overlayStack[overlayStack.length - 1];
if (ov && ov.desc.type === 'sheet') {
syncSheetUI(ov.el);
placeInd('sheet-tabs', 'sheet-ind', ov.el.querySelector('.mtab.on'));
}
});
window.addEventListener('offline', () => toast(t('offline'), { icon: 'info', color: 'var(--amber)' }));
window.addEventListener('online', () => { if (feedSession && !$('#feed-error').classList.contains('hidden')) feedSession.load(); });
window.addEventListener('pagehide', () => { if (cloudBridge) cloudBridge.flushPush(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && cloudBridge) cloudBridge.flushPush(); });
function initSilentCloud() {
import('./filmclub-cloud.js').then(cloud => {
cloudBridge = cloud;
cloud.init(p => {
cloud.applyToState(S, p);
save();
_profile = null;
syncUI();
scheduleListRender();
}).then(() => {
cloud.schedulePush(S, 120);
}).catch(e => console.warn('Filmclub cloud niet bereikbaar (lokaal actief):', e));
}).catch(e => console.warn('Filmclub cloud module overgeslagen:', e));
}
(async function boot() {
applyStaticI18n();
initSessionUI();
io.observe($('#sentinel'));
const urlCode = ((new URLSearchParams(location.search).get('code')) || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
if (urlCode) history.replaceState({ overlays: [], tab: 'home' }, '', location.pathname);
const st = history.state;
if (!st || !st.overlays) history.replaceState({ overlays: [], tab: 'home' }, '');
else if (st.tab && st.tab !== 'home') switchTab(st.tab, true);
try { await FC.handleRedirect(); } catch (_) {}
await Promise.race([loadGenres(), sleep(1600)]);
resetFeed();
if (history.state && history.state.overlays && history.state.overlays.length) syncOverlays(history.state.overlays);
syncUI();
if (document.fonts && document.fonts.ready) {
document.fonts.ready.then(() => { if (activeTab === 'favs') applyPager(false); });
}
initSilentCloud();
const pending = sessionStorage.getItem('fc_pending');
if (pending) {
sessionStorage.removeItem('fc_pending');
try {
const p = JSON.parse(pending);
if (p.code && p.code.length === 6) await sessionJoin(p.code, p.name);
} catch (e) {
switchTab('session');
sessMsg(e.message || String(e));
}
} else if (urlCode) {
$('#sess-code').value = urlCode;
const nm = (localStorage.getItem('fc_name') || '').trim();
if (nm) {
sessionJoin(urlCode, nm).catch(e => { switchTab('session'); sessMsg(e.message); });
} else {
switchTab('session');
setTimeout(() => { try { $('#sess-name').focus(); } catch (_) {} }, 380);
}
} else {
sessionRestore();
}
})();
// FC-PATCH v12 — QR-scanner op de hoofdsite
let scanLibPromise = null;
function loadJsQR() {
if (window.jsQR) return Promise.resolve(window.jsQR);
if (!scanLibPromise) scanLibPromise = new Promise((res, rej) => {
const s = document.createElement('script');
s.src = 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js';
s.onload = () => res(window.jsQR);
s.onerror = () => rej(new Error('jsQR'));
document.head.appendChild(s);
});
return scanLibPromise;
}
function codeFromText(txt) {
const m = String(txt || '').match(/[?&]code=([A-Za-z0-9]{6})/);
if (m) return m[1].toUpperCase();
const bare = String(txt || '').trim().toUpperCase();
return /^[A-Z0-9]{6}$/.test(bare) ? bare : null;
}
async function renderScanner(el, desc) {
/* FC-PATCH v13 — zoom-scanner: geen zaklamp, geen handmatig-knop */
const L = (nl, en) => LANG === 'nl' ? nl : en;
if (!document.getElementById('fc-zoom-style')) {
const st = document.createElement('style');
st.id = 'fc-zoom-style';
st.textContent = '.scanstage{touch-action:none}.scanvideo{transform-origin:50% 50%;transition:transform .18s ease}.zoomrow{display:flex;align-items:center;gap:10px;margin-top:14px;padding:10px 12px;border-radius:14px;background:var(--sur);border:1px solid var(--line2)}.zoombtn{flex:none;width:40px;height:40px;border-radius:12px;display:grid;place-items:center;color:var(--ind);background:var(--ind-soft);border:1px solid rgba(124,106,242,.45);font-size:20px;font-weight:700;transition:transform .15s}.zoombtn:active{transform:scale(.9)}.zoomtrack{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}.zoomlabel{display:flex;justify-content:space-between;font-size:11px;font-weight:700;color:var(--faint);letter-spacing:.6px;text-transform:uppercase}.zoomlabel b{color:var(--ind);font-size:12px}.zoomrow input[type=range]{height:22px}.scannote{margin:10px 2px 0;font-size:11.5px;color:var(--faint);text-align:center}';
document.head.appendChild(st);
}
el.innerHTML = miniBar(L('QR scannen', 'Scan QR')) + `
<div class="scanwrap">
<div class="scanstage" data-scanstage>
<video class="scanvideo" data-scanvideo playsinline muted autoplay></video>
<div class="scanframe"><i></i><i></i><i></i><i></i><b class="scanlaser"></b></div>
<div class="scanstatus" data-scanstatus>${esc(L('Camera starten...', 'Starting camera...'))}</div>
</div>
<div class="zoomrow" data-zoomrow>
<button type="button" class="zoombtn" data-zoommin aria-label="${esc(L('Uitzoomen', 'Zoom out'))}">−</button>
<div class="zoomtrack">
<div class="zoomlabel"><span>Zoom</span><b data-zoomval>1.0×</b></div>
<input type="range" data-zoomslider min="1" max="6" step="0.1" value="1" aria-label="Zoom">
</div>
<button type="button" class="zoombtn" data-zoomplus aria-label="${esc(L('Inzoomen', 'Zoom in'))}">+</button>
</div>
<p class="scanhint">${esc(L('Richt op de QR-code op de TV — knijp of gebruik de schuif om in te zoomen.', 'Point at the QR code on the TV — pinch or use the slider to zoom.'))}</p>
<p class="scannote">${esc(L('Terug? Tik op de pijl — het code-invoerveld staat weer klaar.', 'Back? Tap the arrow — the code field is ready again.'))}</p>
</div>`;
const stage = el.querySelector('[data-scanstage]');
const video = el.querySelector('[data-scanvideo]');
const status = el.querySelector('[data-scanstatus]');
const row = el.querySelector('[data-zoomrow]');
const slider = el.querySelector('[data-zoomslider]');
const zoomVal = el.querySelector('[data-zoomval]');
let stream = null, raf = 0, done = false, last = 0, busy = false, detector = null, track = null;
let zoom = 1, zMin = 1, zMax = 6, zStep = 0.1, hwZoom = false, pinch = null;
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const stop = () => {
done = true;
cancelAnimationFrame(raf);
if (stream) stream.getTracks().forEach(tr => { try { tr.stop(); } catch (_) {} });
stream = null;
};
el._cleanup = stop;
const fail = msg => {
if (!el.isConnected) return;
stop();
if (row) row.style.display = 'none';
stage.innerHTML = `<div style="position:absolute;inset:0;display:grid;place-content:center;text-align:center;padding:20px"><div class="err" style="margin:0;background:none;border:0">${icon('info')}<h4>${esc(L('Camera niet beschikbaar', 'Camera unavailable'))}</h4><p>${esc(msg)}</p><button type="button" class="btn btn-ind" data-action="back">${icon('back')}${esc(L('Terug naar invoer', 'Back to entry'))}</button></div></div>`;
};
const finish = raw => {
const code = codeFromText(raw);
if (!code || done) return;
done = true;
stage.classList.add('hit');
status.textContent = L('Code gevonden: ', 'Code found: ') + code;
vibe([12, 40, 12]);
stop();
setTimeout(() => {
const top = overlayStack[overlayStack.length - 1];
if (top && top.desc.type === 'scan') history.back();
setTimeout(async () => {
const sc = $('#sess-code'); if (sc) sc.value = code;
const nm = (localStorage.getItem('fc_name') || '').trim();
if (nm) {
try { await sessionJoin(code, nm); } catch (e) { switchTab('session'); sessMsg(e.message); }
} else {
switchTab('session');
setTimeout(() => { try { $('#sess-name').focus(); } catch (_) {} }, 380);
}
}, 280);
}, 420);
};
const setZoom = (z, silent) => {
zoom = Math.max(zMin, Math.min(zMax, Math.round(z / zStep) * zStep));
slider.value = String(zoom);
zoomVal.textContent = zoom.toFixed(1) + '×';
slider.style.setProperty('--p', ((zoom - zMin) / Math.max(0.001, zMax - zMin) * 100) + '%');
if (hwZoom && track) {
track.applyConstraints({ advanced: [{ zoom }] }).catch(() => {});
video.style.transform = '';
} else {
video.style.transform = 'scale(' + zoom + ')';
}
if (!silent) vibe(4);
};
slider.addEventListener('input', () => setZoom(+slider.value, true));
el.querySelector('[data-zoommin]').addEventListener('click', () => setZoom(zoom - Math.max(zStep, (zMax - zMin) / 10)));
el.querySelector('[data-zoomplus]').addEventListener('click', () => setZoom(zoom + Math.max(zStep, (zMax - zMin) / 10)));
stage.addEventListener('touchstart', e => {
if (e.touches.length === 2) pinch = { d: Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY), z: zoom };
}, { passive: true });
stage.addEventListener('touchmove', e => {
if (!pinch || e.touches.length !== 2) return;
e.preventDefault();
const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
setZoom(pinch.z * d / Math.max(1, pinch.d), true);
}, { passive: false });
stage.addEventListener('touchend', () => { pinch = null; }, { passive: true });
if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
fail(L('Deze browser ondersteunt geen cameratoegang.', 'This browser does not support camera access.'));
return;
}
try {
stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } }, audio: false });
} catch (e) {
fail(e && e.name === 'NotAllowedError' ? L('Geen cameratoegang. Sta de camera toe en probeer opnieuw.', 'Camera permission denied. Allow camera access and try again.') : L('Kon de camera niet starten. Ga terug en voer de code in.', 'Could not start the camera. Go back and enter the code.'));
return;
}
if (!el.isConnected || done) { stop(); return; }
video.srcObject = stream;
try { await video.play(); } catch (_) {}
track = stream.getVideoTracks()[0] || null;
try {
const caps = track && track.getCapabilities ? track.getCapabilities() : {};
if (caps.zoom && caps.zoom.max > (caps.zoom.min || 1)) {
hwZoom = true;
zMin = caps.zoom.min || 1;
zMax = Math.min(caps.zoom.max, zMin * 8);
zStep = caps.zoom.step || 0.1;
}
} catch (_) {}
slider.min = String(zMin); slider.max = String(zMax); slider.step = String(zStep);
setZoom(zMin, true);
if ('BarcodeDetector' in window) {
try { detector = new window.BarcodeDetector({ formats: ['qr_code'] }); } catch (_) { detector = null; }
}
let jsqr = null;
if (!detector) {
status.textContent = L('Scanner laden...', 'Loading scanner...');
try { jsqr = await loadJsQR(); } catch (_) {
fail(L('Kon de scanner niet laden. Ga terug en voer de code in.', 'Could not load the scanner. Go back and enter the code.'));
return;
}
}
if (!el.isConnected || done) { stop(); return; }
status.textContent = L('Zoeken naar QR-code...', 'Looking for a QR code...');
const tick = async ts => {
if (done || !el.isConnected) return;
raf = requestAnimationFrame(tick);
if (busy || ts - last < 160 || video.readyState < 2) return;
last = ts; busy = true;
try {
const vw = video.videoWidth || 0, vh = video.videoHeight || 0;
if (!vw || !vh) return;
const dz = hwZoom ? 1 : zoom;
const sw = vw / dz, sh = vh / dz, sx = (vw - sw) / 2, sy = (vh - sh) / 2;
const w = 420, h = Math.max(1, Math.round(w * sh / Math.max(1, sw)));
canvas.width = w; canvas.height = h;
ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
if (detector) {
const hits = await detector.detect(canvas);
if (hits && hits.length) finish(hits[0].rawValue);
} else if (jsqr) {
const img = ctx.getImageData(0, 0, w, h);
const r = jsqr(img.data, w, h, { inversionAttempts: 'dontInvert' });
if (r && r.data) finish(r.data);
}
} catch (_) {} finally { busy = false; }
};
raf = requestAnimationFrame(tick);
}