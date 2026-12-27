// ============================================================
// FILMCLUB — Gedeelde SVG-iconen, illustraties en UI-helpers
// Bevat uitsluitend strakke SVG-iconen (geen emojis).
// ============================================================

export const ICON_PATHS = {
  reel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="7.6" r="1.5"/><circle cx="16.2" cy="10.7" r="1.5"/><circle cx="14.6" cy="15.6" r="1.5"/><circle cx="9.4" cy="15.6" r="1.5"/><circle cx="7.8" cy="10.7" r="1.5"/><path d="M12 21h8"/>',
  home: '<path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  thumbUp: '<path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/>',
  thumbDown: '<path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>',
  eyeOff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><path d="m2 2 20 20"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/>',
scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>', // FC-PATCH v12
  sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
  filter: '<path d="M3 4.5h18l-7 8.2V19l-4 2v-8.3Z"/>',
  back: '<path d="m15 18-6-6 6-6"/>',
  chevRight: '<path d="m9 18 6-6-6-6"/>',
  chevLeft: '<path d="m15 18-6-6 6-6"/>',
  chevDown: '<path d="m6 9 6 6 6-6"/>',
  star: '<path d="M12 2.5l2.95 6.1 6.55.9-4.8 4.6 1.2 6.5L12 17.5l-5.9 3.1 1.2-6.5-4.8-4.6 6.55-.9Z"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  checkCircle: '<circle cx="12" cy="12" r="9"/><path d="m8.5 12.2 2.4 2.4 4.8-5.1"/>',
  play: '<path d="M7 4.5v15l13-7.5Z"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  film: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M7 3v18M17 3v18M3 7h4M3 12h18M3 17h4M17 7h4M17 17h4"/>',
  person: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0 1 14 0"/>',
  spark: '<path d="M12 2c.6 4.8 2.4 7.4 10 10-7.6 2.6-9.4 5.2-10 10-.6-4.8-2.4-7.4-10-10 7.6-2.6 9.4-5.2 10-10Z"/>',
  dice: '<rect x="3" y="3" width="18" height="18" rx="4.5"/><circle cx="8.3" cy="8.3" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.7" cy="8.3" r="1.4" fill="currentColor" stroke="none"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/><circle cx="8.3" cy="15.7" r="1.4" fill="currentColor" stroke="none"/><circle cx="15.7" cy="15.7" r="1.4" fill="currentColor" stroke="none"/>',
  users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17.5 14a5 5 0 0 1 4.5 5"/>',
  tv: '<rect x="2.5" y="4.5" width="19" height="12.5" rx="2"/><path d="M8 20.5h8M12 17v3.5"/>',
  arrowRight: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  google: '<path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.9h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.4Z"/><path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 .9-3.4.9-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22Z"/><path d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9l3.3-2.6Z"/><path d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A9.9 9.9 0 0 0 12 2a10 10 0 0 0-8.9 5.5l3.3 2.6C7.2 7.8 9.4 6 12 6Z"/>'
};

export const SPRITE_HTML = Object.entries(ICON_PATHS)
  .map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`)
  .join('');

export function mountSprite() {
  if (typeof document === 'undefined' || document.getElementById('fc-sprite')) return;
  const wrap = document.createElement('div');
  wrap.id = 'fc-sprite';
  wrap.setAttribute('aria-hidden', 'true');
  wrap.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none';
  wrap.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg"><defs>${SPRITE_HTML}</defs></svg>`;
  document.body.prepend(wrap);
}

export function icon(name, cls = '') {
  return `<svg class="ic${cls ? ' ' + cls : ''}" aria-hidden="true"><use href="#i-${name}"/></svg>`;
}

export const ILLUSTRATIONS = {
  popcorn: `<svg class="illus" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="106" rx="34" ry="6" fill="#000" opacity=".3"/><path d="M32 56 40 106h40l8-50Z" fill="#5B4AD8"/><path d="M43 58 47 104h7L52 58Z" fill="#F5F6FA" opacity=".8"/><path d="M60 58v46h7l1-46Z" fill="#F5F6FA" opacity=".8"/><path d="M76 58 73 104h-6l3-46Z" fill="#F5F6FA" opacity=".8"/><rect x="27" y="50" width="66" height="10" rx="4" fill="#7C6AF2"/><circle cx="42" cy="44" r="9" fill="#EFE3C0"/><circle cx="56" cy="37" r="10" fill="#F0C419"/><circle cx="71" cy="41" r="9" fill="#EFE3C0"/><circle cx="82" cy="48" r="8" fill="#F0C419"/><circle cx="49" cy="49" r="8" fill="#F0C419"/><circle cx="64" cy="49" r="9" fill="#EFE3C0"/><path d="M96 26c.3 2.4 1.2 3.7 5 5-3.8 1.3-4.7 2.6-5 5-.3-2.4-1.2-3.7-5-5 3.8-1.3 4.7-2.6 5-5Z" fill="#7C6AF2"/></svg>`,
  ticket: `<svg class="illus" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="60" cy="98" rx="36" ry="6" fill="#000" opacity=".3"/><g transform="rotate(-8 60 62)"><rect x="18" y="42" width="84" height="40" rx="9" fill="#7C6AF2"/><circle cx="76" cy="42" r="5.5" fill="#0E1017"/><circle cx="76" cy="82" r="5.5" fill="#0E1017"/><path d="M76 50v24" stroke="#0E1017" stroke-width="2" stroke-dasharray="3 4" stroke-linecap="round"/><path d="M44 54l3 6.2 6.8.9-5 4.7 1.3 6.7-6.1-3.3-6.1 3.3 1.3-6.7-5-4.7 6.8-.9Z" fill="#0E1017"/><path d="M87 58h8M87 66h8" stroke="#0E1017" stroke-width="2.5" stroke-linecap="round"/></g><path d="M96 24c.3 2.4 1.2 3.7 5 5-3.8 1.3-4.7 2.6-5 5-.3-2.4-1.2-3.7-5-5 3.8-1.3 4.7-2.6 5-5Z" fill="#F0C419"/></svg>`,
  reel: `<svg class="illus" viewBox="0 0 120 120" aria-hidden="true"><ellipse cx="58" cy="102" rx="36" ry="6" fill="#000" opacity=".3"/><circle cx="56" cy="58" r="36" fill="#1A1D29" stroke="#7C6AF2" stroke-width="5"/><circle cx="56" cy="58" r="7" fill="#F0C419"/><circle cx="56" cy="36" r="7.5" fill="#0E1017"/><circle cx="77" cy="51" r="7.5" fill="#0E1017"/><circle cx="69" cy="76" r="7.5" fill="#0E1017"/><circle cx="43" cy="76" r="7.5" fill="#0E1017"/><circle cx="35" cy="51" r="7.5" fill="#0E1017"/><path d="M92 58c8 0 14 6 14 14v18" stroke="#7C6AF2" stroke-width="5" fill="none" stroke-linecap="round"/></svg>`
};

export function emptyHTML(kind, title, body, ctaLabel, ctaAction = 'go-home') {
  const art = ILLUSTRATIONS[kind] || `<div class="eic">${icon(kind)}</div>`;
  const btn = ctaLabel
    ? `<button type="button" class="btn btn-ind" data-action="${ctaAction}">${icon('film')}${ctaLabel}</button>`
    : '';
  const escFn = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  return `<div class="empty">${art}<h3>${escFn(title)}</h3><p>${escFn(body)}</p>${btn}</div>`;
}

export function createToaster(rootEl) {
  return function toast(msg, opts = {}) {
    if (!rootEl) return;
    while (rootEl.children.length >= 3) rootEl.firstChild.remove();
    const el = document.createElement('div');
    el.className = 'toast';
    const escFn = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    el.innerHTML = `${icon(opts.icon || 'check')}<span>${escFn(msg)}</span>${opts.undo ? `<button type="button" class="undo">${escFn(opts.undoLabel || 'Ongedaan maken')}</button>` : ''}`;
    const ic = el.querySelector('.ic');
    if (ic) ic.style.color = opts.color || 'var(--green)';
    const kill = () => {
      if (!el.isConnected) return;
      el.classList.add('out');
      setTimeout(() => el.remove(), 250);
    };
    if (opts.undo) {
      el.querySelector('.undo').addEventListener('click', () => {
        opts.undo();
        kill();
      });
    }
    rootEl.appendChild(el);
    setTimeout(kill, opts.undo ? 5200 : 3200);
  };
}

export function vibe(pattern) {
  try {
    if (typeof navigator !== 'undefined' && navigator.vibrate) navigator.vibrate(pattern);
  } catch (_) {}
}

export function initialsOf(name) {
  return String(name || '?')
    .trim()
    .split(/\s+/)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || '?';
}

export const debounce = (fn, ms) => {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  };
};

export const sleep = ms => new Promise(r => setTimeout(r, ms));
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
