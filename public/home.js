// The home page: search, carousel of the latest photos, country and city filters, photo wall. The map itself is drawn in app.js.
const $ = (s, e = document) => e.querySelector(s), still = matchMedia('(prefers-reduced-motion:reduce)');
export const F = { cc: '', city: '' }; // what the visitor filters on
export const match = p => (!F.cc || p.cc === F.cc) && (!F.city || p.city === F.city);
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().trim();
const ARROW = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, PREV = ARROW('m15 5-7 7 7 7'), NEXT = ARROW('m9 5 7 7-7 7'), STOP = ARROW('M8 5v14M16 5v14'), PLAY = ARROW('M8 5v14l11-7z');

export function home(x) { // x: what app.js shares
  const { t, esc, map, who, open, toast } = x, WALL = 40; let sig = '', wallN = WALL, paused = still.matches, at = 0, over = false, timer;
  const land = cc => { try { return cc ? new Intl.DisplayNames([x.lang()], { type: 'region' }).of(cc) : ''; } catch { return cc; } }, spot = p => [p.city, land(p.cc)].filter(Boolean).join(', '), ratio = p => Math.min(2.2, Math.max(.6, p.w && p.h ? p.w / p.h : 1));
  const pic = (p, src, lazy = true) => `<img src="${esc(src)}" data-s="${esc(x.small(p))}" alt="${esc((p.title ? p.title + ', ' : '') + who(p).name)}" ${lazy ? 'loading="lazy"' : ''}>`;

  /* ---------- carousel of the latest photos ---------- */
  const slides = () => [...document.querySelectorAll('button.sl')];
  function reel() {
    const l = x.pins().slice(0, 10), r = $('#reel'); at = 0; r.hidden = !l.length; if (!l.length) return;
    r.setAttribute('aria-label', t('latest'));
    const ghost = p => l.length > 2 ? `<span class="sl" aria-hidden="true" style="--r:${ratio(p).toFixed(3)}">${pic(p, x.mid(p))}</span>` : ''; // the neighbours of the first and last photo
    r.innerHTML = `<div class="track" tabindex="-1">${ghost(l.at(-1))}${l.map((p, i) => `<button class="sl" data-p="${esc(p.id)}" style="--r:${ratio(p).toFixed(3)}">${pic(p, x.big(p), i > 2)}</button>`).join('')}${ghost(l[0])}</div>
<div class="cap"><div><h2>${t('latest')}</h2><p id="now"></p></div><div class="ctl"><button data-r="-1" aria-label="${t('prev')}">${PREV}</button><button data-r="0"></button><button data-r="1" aria-label="${t('next')}">${NEXT}</button></div></div>`;
    const k = $('.track', r); let f; k.onscroll = () => { cancelAnimationFrame(f); f = requestAnimationFrame(mark); };
    r.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const d = +b.dataset.r; if (d) { to(at + d); again(); } else { paused = !paused; button(); again(); } });
    r.onmouseenter = () => over = true; r.onmouseleave = () => over = false; edges(); to(0, true); button(); mark(); again();
  }
  const edges = () => { const k = $('.track'), s = slides(); if (!s.length || !k.clientWidth) return; k.style.paddingLeft = Math.max(12, (k.clientWidth - s[0].offsetWidth) / 2) + 'px'; k.style.paddingRight = Math.max(12, (k.clientWidth - s.at(-1).offsetWidth) / 2) + 'px'; };
  const button = () => { const b = $('[data-r="0"]'); b.innerHTML = paused ? PLAY : STOP; b.setAttribute('aria-label', t(paused ? 'play' : 'pause')); };
  function mark() {
    const k = $('.track'), s = slides(); if (!k?.clientWidth) return; const mid = k.scrollLeft + k.clientWidth / 2, d = s.map(e => Math.abs(e.offsetLeft + e.offsetWidth / 2 - mid)); at = d.indexOf(Math.min(...d)); s.forEach((e, i) => e.classList.toggle('on', i === at));
    const p = x.pins()[at]; if (p) $('#now').innerHTML = `<b>${esc(p.title || t('by', { n: who(p).name }))}</b><span>${esc([spot(p), p.title && t('by', { n: who(p).name })].filter(Boolean).join(', '))}</span>`;
  }
  const to = (i, now) => { const k = $('.track'), s = slides(), e = s[(i + s.length) % s.length]; k.scrollTo({ left: e.offsetLeft + e.offsetWidth / 2 - k.clientWidth / 2, behavior: now || still.matches ? 'instant' : 'smooth' }); };
  const again = () => { clearInterval(timer); timer = setInterval(() => { if (!paused && !over && !document.hidden && !x.busy() && $('#home').scrollTop < innerHeight * .6 && !$('#reel').contains(document.activeElement?.closest?.('.sl'))) to(at + 1); }, 5000); };
  addEventListener('resize', () => { if ($('.track')) { const i = at; edges(); to(i, true); mark(); } });

  /* ---------- country and city ---------- */
  function filters() {
    const all = x.pins(), n = (l, k) => l.reduce((m, p) => p[k] ? m.set(p[k], (m.get(p[k]) || 0) + 1) : m, new Map()), name = new Intl.Collator(x.lang()), cs = [...n(all, 'cc')].sort((a, b) => name.compare(land(a[0]), land(b[0]))), ts = [...n(all.filter(p => !F.cc || p.cc === F.cc), 'city')].sort((a, b) => name.compare(a[0], b[0])), seen = all.filter(match).length;
    const opt = (v, s, on) => `<option value="${esc(v)}" ${on ? 'selected' : ''}>${esc(s)}</option>`;
    $('#filters').innerHTML = `<label>${t('country')}<select name="cc">${opt('', t('allC'), !F.cc)}${cs.map(([c, k]) => opt(c, `${land(c)} (${k})`, c === F.cc)).join('')}</select></label><label>${t('city')}<select name="city">${opt('', t('allT'), !F.city)}${ts.map(([c, k]) => opt(c, `${c} (${k})`, c === F.city)).join('')}</select></label><p role="status">${x.count(seen)}</p>${F.cc || F.city ? `<button class="lk" data-clear>${t('clear')}</button>` : ''}`;
    $('[name=cc]').onchange = e => set({ cc: e.target.value, city: '' }, 'cc'); $('[name=city]').onchange = e => { const c = e.target.value; set({ cc: F.cc || (c && all.find(p => p.city === c).cc) || '', city: c }, 'city'); }; if ($('[data-clear]')) $('[data-clear]').onclick = () => set({ cc: '', city: '' }, 'cc');
  }
  function set(o, focus) { Object.assign(F, o); wallN = WALL; x.draw(); fit(); if (focus) $('#find input').value = ''; if (focus) $(`#filters [name=${focus}]`)?.focus({ preventScroll: true }); }
  const fit = () => { const l = x.pins().filter(match); if (l.length) map.fitBounds(L.latLngBounds(l.map(p => [p.lat, p.lng])).pad(.15), { maxZoom: 15 }); };

  /* ---------- photo wall: rows of equal height, nothing cropped ---------- */
  function wall() {
    const l = x.pins().filter(match), w = $('#wall'); w.innerHTML = l.slice(0, wallN).map(p => `<button class="ti" data-p="${esc(p.id)}" style="--r:${ratio(p).toFixed(3)}">${pic(p, x.mid(p))}<span><b>${esc(p.title)}</b>${esc(who(p).name)}</span></button>`).join('') + '<i></i>' + (l.length > wallN ? `<button class="btn line more">${t('more')}</button>` : '');
    if ($('.more', w)) $('.more', w).onclick = () => { wallN += WALL; wall(); };
  }

  /* ---------- search ---------- */
  function search() {
    const f = $('#find'), i = $('input', f), ul = $('ul', f); let hits = [], on = -1, turn = 0, wait;
    const close = () => { ul.hidden = true; on = -1; i.setAttribute('aria-expanded', 'false'); i.removeAttribute('aria-activedescendant'); };
    const paint = () => { ul.innerHTML = hits.length ? hits.map((h, n) => `<li role="option" id="h${n}" aria-selected="${n === on}" data-h="${n}"><b>${esc(h.name)}</b><span>${esc(h.sub)}</span></li>`).join('') : `<li class="no">${t('noHit')}</li>`; ul.hidden = false; i.setAttribute('aria-expanded', 'true'); on < 0 ? i.removeAttribute('aria-activedescendant') : i.setAttribute('aria-activedescendant', 'h' + on); };
    async function look() {
      const q = i.value.trim(), k = ++turn; if (q.length < 2) { hits = []; return close(); } const fq = fold(q), all = x.pins();
      const mine = all.filter(p => fold(p.title).includes(fq) || fold(who(p).name).includes(fq)).slice(0, 4).map(p => ({ name: p.title || who(p).name, sub: t('by', { n: who(p).name }), pin: p }));
      let places = []; try { places = (await (await fetch('/api/places?q=' + encodeURIComponent(q))).json()).places || []; } catch {} if (k !== turn) return;
      hits = [...places.map(p => { const n = all.filter(a => a.cc === p.cc && a.city === p.name).length; return { name: p.name, sub: land(p.cc) + (n ? `, ${x.count(n)}` : ''), place: p, n }; }), ...mine]; on = -1; paint();
    }
    function pick(h) {
      if (!h) return; close(); i.blur(); if (h.pin) return open({ v: 'photo', id: h.pin.id }); i.value = h.name;
      if (h.n) set({ cc: h.place.cc, city: h.place.name }); else { set({ cc: '', city: '' }); map.setView([h.place.lat, h.place.lng], 12); toast(t('nobody', { n: h.name })); }
      if (x.last()) open(x.full() ? { v: 'map' } : null); if (!x.full()) $('#split').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
    }
    i.oninput = () => { clearTimeout(wait); wait = setTimeout(look, 160); }; i.onfocus = () => hits.length && i.value && paint(); i.onblur = () => setTimeout(close, 150);
    i.onkeydown = e => { if (e.key === 'Escape') { e.stopPropagation(); return close(); } if (!/^Arrow(Up|Down)$/.test(e.key) || ul.hidden || !hits.length) return; e.preventDefault(); on = (on + (e.key === 'ArrowDown' ? 1 : -1) + hits.length) % hits.length; paint(); };
    ul.onpointerdown = e => e.preventDefault(); ul.onclick = e => { const l = e.target.closest('[data-h]'); if (l) pick(hits[l.dataset.h]); };
    f.onsubmit = async e => { e.preventDefault(); const n = on; clearTimeout(wait); if (n < 0) await look(); pick(hits[Math.max(0, n)]); };
  }

  // drawn again only when something changed, so the carousel does not jump back
  function render() {
    const s = [x.lang(), x.me()?.id, x.state()].join('#'), k = s + F.cc + '#' + F.city + '#' + wallN; if (k === sig) return; const fresh = !sig.startsWith(s); sig = k;
    if (F.city && !x.pins().some(match)) Object.assign(F, { cc: '', city: '' });
    if (fresh) { $('#hello').innerHTML = `<h1>${t('slog')}</h1><button class="btn red cam2">${t('cam')}</button>`; $('#foot').innerHTML = `<p>${t('geo')}</p>`; reel(); } filters(); wall();
  }
  document.addEventListener('error', e => { const i = e.target; if (i.dataset?.s && i.getAttribute('src') !== i.dataset.s) i.src = i.dataset.s; }, true);
  return { render, search };
}
