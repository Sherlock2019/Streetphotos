import { home, F, match } from '/home.js';
const $ = (s, e = document) => e.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mem = { get: k => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const Q = new URLSearchParams(location.search); let L10 = Q.get('lang') || mem.get('lang') || (navigator.language.startsWith('vi') ? 'vi' : 'en'); if (L10 !== 'vi') L10 = 'en';
const T = {
  slog: ['Take a picture. Pin it where you took it. Sign it with your name.', 'Chụp một bức ảnh. Ghim đúng nơi bạn chụp. Ký tên của bạn.'], goog: ['Continue with Google', 'Tiếp tục với Google'], look: ['Just look at the map', 'Chỉ xem bản đồ'],
  drv: ['Your photos stay in your own Google Drive, in a folder named StreetEye. We can only see the photos you take here.', 'Ảnh của bạn nằm trong Google Drive của chính bạn, ở thư mục StreetEye. Chúng tôi chỉ thấy những ảnh bạn chụp tại đây.'],
  e_off: ['Google sign-in is not switched on yet. You can already look at the map.', 'Chưa bật đăng nhập Google. Bạn vẫn có thể xem bản đồ.'], e_no: ['You did not finish signing in. Try again when you are ready.', 'Bạn chưa hoàn tất đăng nhập. Hãy thử lại khi sẵn sàng.'], e_again: ['Signing in did not work. Please try again.', 'Đăng nhập không thành công. Hãy thử lại.'], e_drive: ['Tick the Google Drive box when you sign in: that is where your photos are saved.', 'Hãy đánh dấu ô Google Drive khi đăng nhập: đó là nơi lưu ảnh của bạn.'],
  map: ['Map', 'Bản đồ'], me: ['Me', 'Tôi'], cam: ['Take a picture', 'Chụp ảnh'], gal: ['Choose from my photos', 'Chọn từ ảnh của tôi'], near: ['Where I am', 'Vị trí của tôi'], close: ['Close', 'Đóng'], noGeo: ['Your phone did not give its position. Allow location for this site.', 'Điện thoại không cho biết vị trí. Hãy cho phép định vị cho trang này.'],
  here: ['Taken here', 'Chụp tại đây'], n1: ['1 photo', '1 ảnh'], nn: ['{n} photos', '{n} ảnh'], all: ['Everyone', 'Tất cả'], demo: ['Demo', 'Demo'], by: ['By {n}', 'Của {n}'], allOf: ['All the stamps of {n}', 'Tất cả tem của {n}'], approx: ['approximate place', 'vị trí gần đúng'], way: ['Directions', 'Chỉ đường'], orig: ['Open in Google Drive', 'Mở trong Google Drive'], src: ['Source and licence: {l}', 'Nguồn và giấy phép: {l}'], share: ['Share', 'Chia sẻ'], copied: ['Link copied', 'Đã sao chép liên kết'], report: ['Report this photo', 'Báo cáo ảnh này'], repQ: ['What is wrong with this photo?', 'Ảnh này có vấn đề gì?'], repOk: ['Thank you. The organiser will look at it.', 'Cảm ơn bạn. Ban tổ chức sẽ xem xét.'], gone: ['This photo is no longer here.', 'Ảnh này không còn ở đây.'], noImg: ['The full photo cannot be opened: its author may have moved it or stopped sharing it.', 'Không mở được ảnh đầy đủ: tác giả có thể đã chuyển hoặc ngừng chia sẻ.'],
  newP: ['New stamp', 'Tem mới'], place: ['Move the map until the pin is where you took the picture', 'Di chuyển bản đồ để ghim đúng nơi bạn chụp'], title: ['Title', 'Tiêu đề'], opt: ['optional', 'không bắt buộc'], area: ['Show only the area (about 500 m), not the exact place', 'Chỉ hiện khu vực (khoảng 500 m), không hiện vị trí chính xác'], agree: ['I took this picture and the people in it agree. Anyone can see it through its link in my Google Drive.', 'Tôi chụp ảnh này và những người trong ảnh đồng ý. Ai cũng có thể xem ảnh qua liên kết trong Google Drive của tôi.'], put: ['Put it on the map', 'Ghim lên bản đồ'], home: ['Taken at a home? Show only the area.', 'Chụp tại nhà riêng? Chỉ nên hiện khu vực.'], up: ['Saving in your Google Drive…', 'Đang lưu vào Google Drive của bạn…'], pinned: ['Your stamp is on the map', 'Tem của bạn đã có trên bản đồ'], bad: ['This file could not be opened as a photo.', 'Không mở được tệp này như một bức ảnh.'],
  hello: ['Sign your photos', 'Ký tên ảnh của bạn'], helloP: ['This name and your Instagram appear on every photo you pin.', 'Tên này và Instagram của bạn hiện trên mỗi ảnh bạn ghim.'], name: ['Name', 'Tên'], save: ['Save', 'Lưu'], saved: ['Saved', 'Đã lưu'], mine: ['My stamps', 'Tem của tôi'], none: ['No stamp yet. Tap the red button to take your first picture.', 'Chưa có tem nào. Nhấn nút đỏ để chụp bức ảnh đầu tiên.'], del: ['Remove from the map and stop sharing', 'Gỡ khỏi bản đồ và ngừng chia sẻ'], delQ: ['Remove this photo from the map? It stays in your Google Drive.', 'Gỡ ảnh này khỏi bản đồ? Ảnh vẫn còn trong Google Drive của bạn.'], delOk: ['Removed. The photo is private again in your Drive.', 'Đã gỡ. Ảnh đã trở lại riêng tư trong Drive của bạn.'], delNo: ['Removed from the map, but Google did not answer: check the sharing of this photo in your Drive.', 'Đã gỡ khỏi bản đồ nhưng Google không phản hồi: hãy kiểm tra chia sẻ của ảnh này trong Drive.'], out: ['Sign out', 'Đăng xuất'], bye: ['Delete my account', 'Xóa tài khoản'], byeQ: ['Delete your account and remove all your photos from the map? They stay in your Google Drive.', 'Xóa tài khoản và gỡ tất cả ảnh của bạn khỏi bản đồ? Ảnh vẫn còn trong Google Drive.'], inst: ['Install the app', 'Cài ứng dụng'], instI: ['On iPhone: tap Share in Safari, then Add to Home Screen. On Android: browser menu, then Install app.', 'Trên iPhone: nhấn Chia sẻ trong Safari, rồi Thêm vào MH chính. Trên Android: menu trình duyệt, rồi Cài đặt ứng dụng.'],
  net: ['No answer. Check your connection and try again.', 'Không có phản hồi. Hãy kiểm tra kết nối và thử lại.'], slow: ['Too many tries. Wait a little.', 'Quá nhiều lần thử. Hãy đợi một chút.'], again: ['Google asks you to sign in again.', 'Google yêu cầu bạn đăng nhập lại.'], einsta: ['Check the Instagram name.', 'Kiểm tra tên Instagram.'], eup: ['Google Drive did not accept the photo. Check that your Drive is not full.', 'Google Drive không nhận ảnh. Hãy kiểm tra dung lượng Drive.'],
  login: ['Log in', 'Đăng nhập'], homeB: ['Home', 'Trang chủ'], find: ['Search a city or a photo', 'Tìm thành phố hoặc ảnh'], go: ['Search', 'Tìm'], noHit: ['Nothing found. Try the name of a city.', 'Không tìm thấy. Hãy thử tên một thành phố.'], nobody: ['No photo in {n} yet. Be the first to pin one.', 'Chưa có ảnh nào ở {n}. Hãy là người đầu tiên ghim ảnh.'],
  latest: ['Latest photos', 'Ảnh mới nhất'], prev: ['Previous photo', 'Ảnh trước'], next: ['Next photo', 'Ảnh tiếp theo'], pause: ['Pause', 'Tạm dừng'], play: ['Play', 'Phát'], country: ['Country', 'Quốc gia'], city: ['City', 'Thành phố'], allC: ['All countries', 'Tất cả quốc gia'], allT: ['All cities', 'Tất cả thành phố'], clear: ['Clear filters', 'Xóa bộ lọc'], more: ['More photos', 'Xem thêm ảnh'], bigM: ['Open the map', 'Mở bản đồ'],
  geo: ['City names from <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> (CC BY 4.0). Every demo photo names its author and licence.', 'Tên thành phố từ <a href="https://www.geonames.org/" target="_blank" rel="noopener">GeoNames</a> (CC BY 4.0). Mỗi ảnh demo đều ghi tác giả và giấy phép.'],
};
const t = (k, o = {}) => T[k][L10 === 'vi' ? 1 : 0].replace(/\{(\w)\}/g, (_, x) => o[x]), touch = matchMedia('(pointer:coarse)').matches, full = () => document.body.classList.contains('full');
const I = { map: '<svg viewBox="0 0 24 24"><path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15"/></svg>', me: '<svg viewBox="0 0 24 24"><path d="M4 21c0-4.500 3.500-7 8-7s8 2.500 8 7M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8"/></svg>', cam: '<svg viewBox="0 0 24 24"><path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.500"/></svg>', home: '<svg viewBox="0 0 24 24"><path d="m3 11 9-8 9 8v10h-6v-6H9v6H3z"/></svg>', find: '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m16 16 5 5"/></svg>', near: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/><path d="M12 2v4m0 12v4M2 12h4m12 0h4"/></svg>', eye: '<svg viewBox="0 0 34 20"><path d="M1 10C7 2 12 1 17 1s10 1 16 9c-6 8-11 9-16 9S7 18 1 10Z" fill="#fff"/><circle cx="17" cy="10" r="7" fill="#1c56a8"/><path d="m17 3 3 5h6M24 10l-3 5 2 1M17 17l-3-5H8M10 10l3-5" stroke="#fff" fill="none"/><circle cx="17" cy="10" r="2.600" fill="#d42b3c"/></svg>',
  g: '<svg viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.500c3.500 0 6.700 1.200 9.200 3.600l6.900-6.900C35.900 2.400 30.500 0 24 0 14.600 0 6.500 5.400 2.600 13.200l8 6.200C12.400 13.700 17.700 9.500 24 9.500z"/><path fill="#4285F4" d="M47 24.600c0-1.600-.2-3.100-.4-4.600H24v9h12.900c-.6 3-2.200 5.500-4.800 7.200l7.700 6C44.400 38 47 31.800 47 24.600z"/><path fill="#FBBC05" d="M10.500 28.600A14.500 14.500 0 0 1 9.800 24c0-1.600.3-3.100.8-4.600l-8-6.200A24 24 0 0 0 0 24c0 3.900.9 7.500 2.600 10.800z"/><path fill="#34A853" d="M24 48c6.500 0 11.900-2.100 15.900-5.800l-7.700-6c-2.200 1.500-4.900 2.300-8.200 2.300-6.300 0-11.600-4.200-13.500-9.900l-8 6.200C6.500 42.600 14.600 48 24 48z"/></svg>' };
let D = { pins: [], users: {}, demo: [], me: null }, toastT;
const toast = m => { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => e.classList.remove('on'), 4200); };
async function post(u, o = {}) {
  let r; try { r = await fetch(u, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(o) }); } catch { throw new Error(t('net')); }
  const j = await r.json().catch(() => ({})); if (r.ok) return j; const e = new Error(t({ 'google-again': 'again', login: 'again', 'invalid:insta': 'einsta', 'slow-down': 'slow' }[j.error] || 'net')); e.code = j.error; throw e;
}
const pins = () => [...D.pins, ...D.demo], who = p => p.demo ? { name: p.by, insta: '' } : D.users[p.user] || { name: '?', insta: '' }, key = p => p.demo ? 'demo:' + p.by : p.user, small = p => p.demo ? `/demo/${p.id}-s.jpg` : `/s/${p.id}.jpg`, mid = p => p.demo ? `/demo/${p.id}-m.jpg` : D.photo + p.file + '=w900', big = p => p.demo ? `/demo/${p.id}.jpg` : D.photo + p.file + '=w1600';
const count = n => n === 1 ? t('n1') : t('nn', { n }), day = d => new Date(d + 'T12:00').toLocaleDateString(L10 === 'vi' ? 'vi-VN' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
const stamp = (p, extra = '') => `<button class="st" data-p="${esc(p.id)}" aria-label="${esc((p.title || t('n1')) + ', ' + who(p).name)}" ${extra}><span><img src="${esc(small(p))}" alt="" loading="lazy"></span></button>`;

/* ---------- map ---------- */
const [y0, x0, z0] = (mem.get('at') || '10.7785,106.695,14').split(',').map(Number);
const map = L.map('map', { zoomControl: false, attributionControl: true, scrollWheelZoom: false, dragging: !touch }).setView([y0, x0], z0), tiles = () => L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>' });
tiles().addTo(map); const layer = L.layerGroup().addTo(map); let groups = []; if (!touch) L.control.zoom({ position: 'bottomright' }).addTo(map);
const H = home({ t: (k, o) => t(k, o), esc, map, toast: m => toast(m), open: s => open(s), draw: () => draw(), pins: () => pins(), who: p => who(p), small: p => small(p), mid: p => mid(p), big: p => big(p), count: n => count(n), lang: () => L10, me: () => D.me, last: () => last, full, busy: () => !!last, state: () => pins().map(p => p.id).join() + JSON.stringify(D.users) });
// photos closer than one stamp on the screen become one pile
function draw() {
  const z = map.getZoom(), b = map.getBounds().pad(.3), cells = []; groups = [];
  H.render();
  for (const p of pins()) { if (!match(p) || !b.contains([p.lat, p.lng])) continue; const q = map.project([p.lat, p.lng], z), c = cells.find(c => Math.abs(c.q.x - q.x) < 62 && Math.abs(c.q.y - q.y) < 66); c ? c.pins.push(p) : cells.push({ q, pins: [p] }); }
  layer.clearLayers();
  cells.forEach((c, i) => { const p = c.pins[0], n = c.pins.length; groups.push(c.pins); L.marker([p.lat, p.lng], { icon: L.divIcon({ className: 'sti', iconSize: [64, 72], iconAnchor: [32, 72], html: `<div class="st map ${n > 1 ? 'pile' : ''}"><span><img src="${esc(small(p))}" alt=""></span>${n > 1 ? `<b>${n}</b>` : ''}</div>` }), title: `${p.title || ''} ${who(p).name}`, alt: count(n) }).on('click', () => tap(groups[i])).addTo(layer); });
}
map.on('moveend', () => { const c = map.getCenter(); mem.set('at', [c.lat.toFixed(5), c.lng.toFixed(5), map.getZoom()].join()); draw(); });
function tap(g) { // far apart: come closer first; same place: show who took what
  const b = L.latLngBounds(g.map(p => [p.lat, p.lng])); if (g.length > 1 && map.getZoom() < 17 && b.getNorthEast().distanceTo(b.getSouthWest()) > 350) return map.fitBounds(b.pad(.25), { maxZoom: 17 });
  open({ v: 'place', ids: g.map(p => p.id) });
}

/* ---------- screens: each one is a step the phone's back button undoes ---------- */
const byId = i => pins().find(p => p.id === i), url = s => s?.v === 'photo' ? '/p/' + s.id : s?.v === 'person' && !s.who.startsWith('demo:') ? '/u/' + s.who : s?.v === 'map' || s?.m ? '/map' : '/';
function open(s, replace) { if (s && s.v !== 'map' && full()) s.m = 1; history[replace ? 'replaceState' : 'pushState'](s, '', url(s)); show(s); }
const back = () => history.state?.root === false || history.length > 1 && history.state ? history.back() : open(null, true);
addEventListener('popstate', e => show(e.state));
let last = null, wasAt = 0;
function mode(on) { // the map alone on the screen, or the home page
  if (on === full()) return; const h = $('#home'); if (on) wasAt = h.scrollTop; document.body.classList.toggle('full', on); h.scrollTop = on ? 0 : wasAt; map.scrollWheelZoom[on ? 'enable' : 'disable'](); if (touch) map.dragging[on ? 'enable' : 'disable'](); map.invalidateSize({ animate: false }); draw(); foot();
}
function show(s) {
  const sh = $('#sheet'), pg = $('#page'), full = ['photo', 'in', 'new', 'me', 'hello'].includes(s?.v); if (s?.v === 'new' && !draft) s = null; last = s; mode(s?.v === 'map' || !!s?.m); $('.login').textContent = D.me ? D.me.name : t('login');
  if (!full) { pg.hidden = true; pg.innerHTML = ''; } sh.hidden = !['place', 'person', 'shoot'].includes(s?.v); $('#bar').querySelectorAll('[data-go]').forEach(b => b.toggleAttribute('aria-current', b.dataset.go === s?.v));
  if (!V[s?.v]) return; const page = h => { pg.innerHTML = h; pg.hidden = false; pg.scrollTop = 0; }; V[s.v](s, sh, page); (full ? pg : sh).querySelector('.x')?.focus({ preventScroll: true });
}
const head = (h, sub = '') => `<div class="sh"><div><h2>${h}</h2>${sub}</div><button class="x" data-x aria-label="${t('close')}">×</button></div>`, instaLink = n => n ? `<a class="btn line" href="https://www.instagram.com/${esc(n)}/" target="_blank" rel="noopener">@${esc(n)}</a>` : '';
const grid = l => `<div class="grid">${l.map(p => `<div>${stamp(p)}<small>${esc(p.title || (p.taken ? day(p.taken) : ''))}</small></div>`).join('')}</div>`;
const V = {
  place(s, sh) {
    const l = s.ids.map(byId).filter(Boolean), people = [...new Map(l.map(p => [key(p), who(p).name]))], on = s.who, seen = on ? l.filter(p => key(p) === on) : l, w = on && who(seen[0]), more = on ? pins().filter(p => key(p) === on).length : 0;
    sh.innerHTML = head(t('here'), `<small>${count(l.length)}</small>`) + `<div class="names"><button data-n="" aria-pressed="${!on}">${t('all')}</button>${people.map(([k, n]) => `<button data-n="${esc(k)}" aria-pressed="${on === k}">${esc(n)} ${l.filter(p => key(p) === k).length}</button>`).join('')}</div>${on ? `<div class="names">${more > seen.length ? `<button data-u="${esc(on)}">${esc(t('allOf', { n: w.name }))} (${more})</button>` : ''}${w.insta ? instaLink(w.insta) : ''}</div>` : ''}` + grid(seen);
    sh.querySelectorAll('[data-n]').forEach(b => b.onclick = () => open({ ...s, who: b.dataset.n || undefined }, true));
  },
  person(s, sh) { const l = pins().filter(p => key(p) === s.who); if (!l.length) { sh.innerHTML = head(t('gone')); return; } const w = who(l[0]); sh.innerHTML = head(esc(w.name), `<small>${count(l.length)}</small>`) + (w.insta ? `<div class="names">${instaLink(w.insta)}</div>` : '') + grid(l); map.fitBounds(L.latLngBounds(l.map(p => [p.lat, p.lng])).pad(.3), { maxZoom: 16, paddingBottomRight: [0, full() && innerWidth < 820 ? innerHeight * .55 : 0] }); },
  photo(s, sh, page) {
    const p = byId(s.id); if (!p) return page(`<div class="pg">${head(t('gone'))}</div>`); const w = who(p), mine = D.me && p.user === D.me.id;
    page(`<article class="ph"><button class="x" data-x aria-label="${t('close')}">×</button><div class="im"><img class="low" src="${esc(small(p))}" alt=""><img class="hi" src="${esc(big(p))}" alt="${esc(p.title || t('by', { n: w.name }))}" ${p.w ? `width="${p.w}" height="${p.h}" style="width:auto;height:auto"` : ''}></div><div class="bd">${p.title ? `<h2>${esc(p.title)}</h2>` : ''}<p>${[p.taken && day(p.taken), p.area && t('approx')].filter(Boolean).join(', ')} ${p.demo ? `<span class="demo">${t('demo')}</span>` : ''}</p><div class="who"><button class="btn" data-u="${esc(key(p))}">${esc(w.name)}</button>${instaLink(w.insta)}</div><p class="err" role="alert"></p>
<div class="acts"><a href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}" target="_blank" rel="noopener">${t('way')}</a>${p.demo ? `<a href="${esc(p.page)}" target="_blank" rel="noopener">${t('src', { l: esc(p.lic) })}</a>` : `<a href="https://drive.google.com/file/d/${esc(p.file)}/view" target="_blank" rel="noopener">${t('orig')}</a><button class="lk" data-share>${t('share')}</button>${mine ? `<button class="lk" data-del>${t('del')}</button>` : `<button class="lk" data-rep>${t('report')}</button>`}`}</div></div></article>`);
    const pg = $('#page'), im = $('.hi', pg); im.onerror = () => { im.onerror = null; im.src = small(p); $('.err', pg).textContent = t('noImg'); };
    if (!p.demo) $('[data-share]', pg).onclick = async () => { const u = location.origin + '/p/' + p.id; try { if (navigator.share) await navigator.share({ title: 'StreetEye', url: u }); else { await navigator.clipboard.writeText(u); toast(t('copied')); } } catch {} };
    const rep = $('[data-rep]', pg); if (rep) rep.onclick = async () => { const why = prompt(t('repQ')); if (why === null) return; try { await post('/api/report', { id: p.id, why }); toast(t('repOk')); } catch (e) { $('.err', pg).textContent = e.message; } };
    const del = $('[data-del]', pg); if (del) del.onclick = async () => { if (!confirm(t('delQ'))) return; del.disabled = true; try { const r = await post('/api/pins/delete', { id: p.id }); D.pins = D.pins.filter(x => x !== p); draw(); open(null, true); toast(t(r.closed ? 'delOk' : 'delNo')); } catch (e) { $('.err', pg).textContent = e.message; del.disabled = false; } };
  },
  in(s, sh, page) {
    const l = D.demo.length ? [...D.pins, ...D.demo].slice(0, 13) : D.pins.slice(0, 13), at = [[4, 5, -8], [36, -4, 5], [68, 6, -4], [16, 36, 6], [50, 33, -6], [82, 38, 7], [-4, 62, 4], [32, 66, -5], [64, 63, 6], [90, 70, -7]];
    page(`<div class="in"><div class="wall" aria-hidden="true">${l.slice(0, 10).map((p, i) => `<div class="st" style="left:${at[i][0]}%;top:${at[i][1]}%;transform:rotate(${at[i][2]}deg)"><span><img src="${esc(small(p))}" alt=""></span></div>`).join('')}</div><div class="strip"></div><div class="bd"><h1>StreetEye</h1><p>${t('slog')}</p><p class="err" role="alert">${s.e ? t('e_' + s.e) : D.ready ? '' : t('e_off')}</p>${D.ready ? `<a class="btn g" href="/auth/google">${I.g}${t('goog')}</a><small>${t('drv')}</small>` : `<button class="btn g" disabled>${I.g}${t('goog')}</button>`}<button class="lk" data-look>${t('look')}</button></div></div>`);
    $('[data-look]').onclick = () => { open(null, true); };
  },
  shoot(s, sh) { sh.innerHTML = head(t('newP')) + `<div class="pg"><button class="btn red" data-f="cam">${I.cam.replace('<svg', '<svg width="26" fill="none" stroke="#fff" stroke-width="2"')}${t('cam')}</button><button class="btn line" data-f="gal">${t('gal')}</button></div>`; sh.querySelectorAll('[data-f]').forEach(b => b.onclick = () => file(b.dataset.f === 'cam')); },
  new(s, sh, page) { compose(page); },
  hello(s, sh, page) { page(`<div class="pg">${head(t('hello'))}<p>${t('helloP')}</p>${who1()}</div>`); whoInit(() => open(null, true)); },
  me(s, sh, page) {
    if (!D.me) return V.in({}, sh, page); const l = D.pins.filter(p => p.user === D.me.id);
    page(`<div class="pg">${head(esc(D.me.name), D.me.insta ? `<small>@${esc(D.me.insta)}</small>` : '')}<h3>${t('mine')}</h3>${l.length ? grid(l) : `<p>${t('none')}</p>`}<h3>${t('hello')}</h3>${who1()}<div class="two">${standalone() ? '' : `<button class="btn line" data-inst>${t('inst')}</button>`}<button class="btn line" data-out>${t('out')}</button><button class="lk" data-bye>${t('bye')}</button></div></div>`);
    whoInit(() => show(last)); const pg = $('#page'); if ($('[data-inst]', pg)) $('[data-inst]', pg).onclick = install; $('[data-out]', pg).onclick = async () => { await post('/api/logout').catch(() => {}); D.me = null; open(null, true); };
    $('[data-bye]', pg).onclick = async () => { if (!confirm(t('byeQ'))) return; try { const r = await post('/api/me/delete'); D.pins = D.pins.filter(p => p.user !== D.me.id); D.me = null; draw(); open(null, true); toast(t(r.closed ? 'delOk' : 'delNo')); } catch (e) { toast(e.message); } };
  },
};
const who1 = () => `<form id="wf" class="two"><label>${t('name')}<input name="name" maxlength="60" autocomplete="name" value="${esc(D.me.name)}" required></label><label>Instagram <small>${t('opt')}</small><input name="insta" maxlength="100" autocapitalize="none" spellcheck="false" placeholder="@" value="${esc(D.me.insta)}"></label><p class="err" role="alert"></p><button class="btn">${t('save')}</button></form>`;
const whoInit = then => { const f = $('#wf'); f.onsubmit = async e => { e.preventDefault(); try { D.me = (await post('/api/me', Object.fromEntries(new FormData(f)))).me; D.users[D.me.id] = { name: D.me.name, insta: D.me.insta }; draw(); then(); toast(t('saved')); } catch (x) { $('.err', f).textContent = x.message; } }; };
const standalone = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone; let offer; addEventListener('beforeinstallprompt', e => { e.preventDefault(); offer = e; }); const install = () => offer ? offer.prompt() : alert(t('instI'));

/* ---------- a new photo ---------- */
let draft = null; const near = () => new Promise(ok => navigator.geolocation ? navigator.geolocation.getCurrentPosition(p => ok([p.coords.latitude, p.coords.longitude]), () => ok(null), { enableHighAccuracy: true, timeout: 9000, maximumAge: 30000 }) : ok(null));
function file(camera) { const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (camera) i.capture = 'environment'; i.id = 'file'; i.hidden = true; $('#file')?.remove(); document.body.append(i); i.onchange = () => i.files[0] && begin(i.files[0], camera); i.click(); }
// place and date written by the phone inside a JPEG
export function exif(buf) {
  const v = new DataView(buf); if (v.byteLength < 20 || v.getUint16(0) !== 0xffd8) return {}; let o = 2;
  while (o + 10 < v.byteLength) { const m = v.getUint16(o), n = v.getUint16(o + 2); if (m === 0xffe1 && v.getUint32(o + 4) === 0x45786966) break; if ((m & 0xff00) !== 0xff00 || m === 0xffda) return {}; o += 2 + n; } if (o + 18 >= v.byteLength) return {};
  try {
    const b = o + 10, le = v.getUint16(b) === 0x4949, u2 = p => v.getUint16(b + p, le), u4 = p => v.getUint32(b + p, le), r = p => u4(p) / u4(p + 4), str = (p, n) => String.fromCharCode(...new Uint8Array(buf, b + p, n)), dir = p => { const m = {}; for (let i = 0, n = u2(p); i < n; i++) { const e = p + 2 + i * 12; m[u2(e)] = e + 8; } return m; };
    const a = dir(u4(4)), out = {}; if (a[0x8769]) { const x = dir(u4(a[0x8769])); if (x[0x9003]) out.taken = str(u4(x[0x9003]), 10).replaceAll(':', '-'); }
    if (a[0x8825]) { const g = dir(u4(a[0x8825])), deg = p => r(p) + r(p + 8) / 60 + r(p + 16) / 3600; if (g[2] && g[4]) { const lat = deg(u4(g[2])) * (str(g[1], 1) === 'S' ? -1 : 1), lng = deg(u4(g[4])) * (str(g[3], 1) === 'W' ? -1 : 1); if (isFinite(lat) && isFinite(lng) && (lat || lng)) out.at = [lat, lng]; } } return out;
  } catch { return {}; }
}
const jpg = (img, w, h, sx, sy, sw, sh, q) => new Promise((ok, no) => { const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, w, h); c.toBlob(b => b ? ok(b) : no(new Error('blob')), 'image/jpeg', q); });
async function begin(f, camera) {
  const x = exif(await f.slice(0, 262144).arrayBuffer().catch(() => new ArrayBuffer(0))); let img; try { img = await createImageBitmap(f, { imageOrientation: 'from-image' }); } catch { return toast(t('bad')); }
  // redrawn once: hidden data such as the exact GPS place does not leave the phone
  const k = Math.min(1, 4096 / Math.max(img.width, img.height)), W = Math.round(img.width * k), H = Math.round(img.height * k), s = Math.min(img.width / 6, img.height / 7);
  let photo, st; try { photo = await jpg(img, W, H, 0, 0, img.width, img.height, .92); st = await jpg(img, 240, 280, (img.width - s * 6) / 2, (img.height - s * 7) / 2, s * 6, s * 7, .72); } catch { return toast(t('bad')); } img.close();
  const c = map.getCenter(); if (draft) URL.revokeObjectURL(draft.src); draft = { photo, stamp: st, src: URL.createObjectURL(st), w: W, h: H, taken: x.taken || new Date((camera ? Date.now() : f.lastModified || Date.now()) - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10), at: x.at || [c.lat, c.lng], known: !!x.at, camera };
  open({ v: 'new' }, true);
}
function compose(page) {
  const d = draft; page(`<form class="pg" id="nf">${head(t('newP'))}<div class="pre"><div class="st"><span><img src="${d.src}" alt=""></span></div><p>${day(d.taken)}<br><b>${esc(D.me?.name)}</b>${D.me?.insta ? '<br>@' + esc(D.me.insta) : ''}</p></div><div><p><b>${t('place')}</b></p></div><div class="pick"><div id="pm"></div><svg class="cross" viewBox="0 0 34 44"><path d="M17 43C9 30 2 25 2 16a15 15 0 0 1 30 0c0 9-7 14-15 27Z"/><circle cx="17" cy="16" r="5" fill="#fff"/></svg></div><label class="ck"><input type="checkbox" name="area"><span>${t('area')}<br><small>${t('home')}</small></span></label><label>${t('title')} <small>${t('opt')}</small><input name="title" maxlength="80"></label><label class="ck"><input type="checkbox" name="agree" required><span>${t('agree')}</span></label><p class="err" role="alert"></p><progress max="1" value="0" hidden></progress><button class="btn red">${t('put')}</button></form>`);
  const m = L.map('pm', { zoomControl: true, attributionControl: true }).setView(d.at, 17); tiles().addTo(m); let moved = false; m.on('dragstart', () => moved = true); m.on('move', () => { const c = m.getCenter(); d.at = [c.lat, c.lng]; });
  if (!d.known && d.camera) near().then(p => { if (p && !moved && draft === d && $('#pm')) { m.setView(p, 18); d.known = true; } else if (!p) toast(t('noGeo')); });
  const f = $('#nf'), b = $('button.btn', f), er = $('.err', f), pr = $('progress', f);
  f.onsubmit = async e => {
    e.preventDefault(); b.disabled = true; er.textContent = ''; const o = { title: f.elements.title.value, area: f.elements.area.checked, agree: f.elements.agree.checked };
    try {
      if (!d.file) { b.textContent = t('up'); pr.hidden = false; const p = await post('/api/pass'); d.file = await send(d, p, x => pr.value = x); } // kept if the next step has to be tried again
      const bytes = new Uint8Array(await d.stamp.arrayBuffer()); let s = ''; for (const c of bytes) s += String.fromCharCode(c);
      const r = await post('/api/pins', { ...o, file: d.file, lat: d.at[0], lng: d.at[1], taken: d.taken, w: d.w, h: d.h, stamp: btoa(s) });
      D.pins.unshift(r.pin); D.users[D.me.id] = { name: D.me.name, insta: D.me.insta }; URL.revokeObjectURL(d.src); draft = null; F.cc = F.city = ''; open({ v: 'map' }, true); map.setView([r.pin.lat, r.pin.lng], Math.max(map.getZoom(), 17)); draw(); toast(t('pinned'));
    } catch (x) { er.textContent = x.message; b.textContent = t('put'); b.disabled = false; pr.hidden = true; if (x.code === 'google-again' || x.code === 'login') er.innerHTML = `${esc(x.message)} <a href="/auth/google">${t('goog')}</a>`; }
  };
}
function send(d, p, tick) { // straight from the phone to the person's own Drive
  return new Promise((ok, no) => {
    const cut = 'streeteye' + Math.random().toString(36).slice(2), x = new XMLHttpRequest(); x.open('POST', D.upload); x.setRequestHeader('authorization', 'Bearer ' + p.token); x.setRequestHeader('content-type', 'multipart/related; boundary=' + cut); x.upload.onprogress = e => e.lengthComputable && tick(e.loaded / e.total);
    x.onload = () => { let j; try { j = JSON.parse(x.responseText); } catch {} x.status < 300 && j?.id ? ok(j.id) : no(new Error(t('eup'))); }; x.onerror = () => no(new Error(t('net')));
    x.send(new Blob([`--${cut}\r\ncontent-type: application/json; charset=UTF-8\r\n\r\n${JSON.stringify({ name: `StreetEye ${d.taken} ${Date.now()}.jpg`, parents: [p.folder] })}\r\n--${cut}\r\ncontent-type: image/jpeg\r\n\r\n`, d.photo, `\r\n--${cut}--`]));
  });
}

/* ---------- start ---------- */
function chrome() {
  document.documentElement.lang = L10; $('#top').innerHTML = `<button class="logo" data-go="home">${I.eye}StreetEye</button><form id="find" role="search"><input type="search" role="combobox" aria-autocomplete="list" aria-controls="hits" aria-expanded="false" autocomplete="off" enterkeyhint="search" maxlength="60" placeholder="${t('find')}" aria-label="${t('find')}"><button aria-label="${t('go')}">${I.find}</button><ul id="hits" role="listbox" aria-label="${t('go')}" hidden></ul></form><button class="rnd" data-lang aria-label="${L10 === 'vi' ? 'English' : 'Tiếng Việt'}">${L10 === 'vi' ? 'EN' : 'VI'}</button><button class="login" data-go="me">${esc(D.me ? D.me.name : t('login'))}</button>`; H.search();
  $('#mapbox').querySelectorAll('.on').forEach(e => e.remove()); $('#mapbox').insertAdjacentHTML('beforeend', `<button class="rnd on near" data-near aria-label="${t('near')}">${I.near}</button><button class="btn on bigm" data-go="map">${t('bigM')}</button>`); foot();
}
function foot() {
  $('#bar').innerHTML = `${full() ? `<button data-go="home">${I.home}${t('homeB')}</button>` : `<button data-go="map">${I.map}${t('map')}</button>`}<button class="cam" aria-label="${t('cam')}">${I.cam}</button><button data-go="me" ${last?.v === 'me' ? 'aria-current' : ''}>${I.me}${t('me')}</button>`;
}
document.addEventListener('click', async e => {
  const c = s => e.target.closest(s); let x;
  if (c('[data-x]')) back(); else if ((x = c('button[data-p]'))) open({ v: 'photo', id: x.dataset.p }); else if ((x = c('[data-u]'))) open({ v: 'person', who: x.dataset.u });
  else if (c('[data-lang]')) { L10 = L10 === 'vi' ? 'en' : 'vi'; mem.set('lang', L10); chrome(); draw(); show(last); }
  else if (c('[data-near]')) { const p = await near(); p ? map.setView(p, 16) : toast(t('noGeo')); }
  else if (c('.cam,.cam2')) open({ v: D.me ? 'shoot' : 'in' }); else if ((x = c('[data-go]'))) open(x.dataset.go === 'me' ? { v: D.me ? 'me' : 'in' } : x.dataset.go === 'map' ? { v: 'map' } : null);
});
addEventListener('keydown', e => { if (e.key === 'Escape' && last) back(); });
async function load() { const r = await fetch('/api/map'); if (!r.ok) throw 0; D = await r.json(); draw(); $('.login').textContent = D.me ? D.me.name : t('login'); }
chrome();
try { await load(); } catch { toast(t('net')); }
{ const m = location.pathname.match(/^\/(p|u)\/(.+)$/), e = Q.get('e'); const s = m ? (m[1] === 'p' ? { v: 'photo', id: m[2] } : { v: 'person', who: m[2] }) : Q.get('hello') && D.me ? { v: 'hello' } : e && T['e_' + e] ? { v: 'in', e } : location.pathname === '/map' ? { v: 'map' } : null; history.replaceState(null, '', '/'); if (s) open(s); }
addEventListener('focus', () => { if (!last) load().catch(() => {}); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/sw.js').catch(() => {});
