// Streets of Life: a map of street photos. The photos stay in each photographer's own Google Drive;
// this server keeps the place, the author, the link and a tiny "stamp" of each one. No dependencies.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const HERE = import.meta.dirname, PUB = path.join(HERE, 'public'), DATA = process.env.DATA_DIR || path.join(HERE, 'data');
const PORT = +process.env.PORT || 4410, HOST = process.env.HOST || '127.0.0.1', SITE = (process.env.SITE_URL || `http://localhost:${PORT}`).replace(/\/$/, '');
fs.mkdirSync(DATA, { recursive: true, mode: 0o700 });
// GOOGLE_FAKE is only for the tests: one local address that plays Google.
const F = process.env.GOOGLE_FAKE, G = { auth: F ? F + '/auth' : 'https://accounts.google.com/o/oauth2/v2/auth', token: F ? F + '/token' : 'https://oauth2.googleapis.com/token', revoke: F ? F + '/revoke' : 'https://oauth2.googleapis.com/revoke', api: F || 'https://www.googleapis.com', photo: F ? F + '/photo/' : 'https://lh3.googleusercontent.com/d/' };
const DRIVE = 'https://www.googleapis.com/auth/drive.file'; // only the files this app creates, nothing else in the Drive

/* ---------- login of the organiser: echo 'password' | node server.mjs set-admin <username> ---------- */
const ADM = path.join(DATA, 'admin.json'), scrypt = (pw, salt) => crypto.scryptSync(pw, salt, 32);
if (process.argv[2] === 'set-admin') {
  const user = String(process.argv[3] || '').trim(), pw = fs.readFileSync(0, 'utf8').replace(/\r?\n$/, ''); if (!user || !pw) { console.error("Usage: echo 'password' | node server.mjs set-admin <username>"); process.exit(1); }
  const salt = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(ADM, JSON.stringify({ user, salt, hash: scrypt(pw, salt).toString('hex') }), { mode: 0o600 }); console.log('Admin login saved for ' + user + '.'); process.exit(0);
}
if (!fs.existsSync(ADM)) { const pw = crypto.randomBytes(9).toString('base64url'), salt = crypto.randomBytes(16).toString('hex'); fs.writeFileSync(path.join(DATA, 'admin-password.txt'), pw + '\n', { mode: 0o600 }); fs.writeFileSync(ADM, JSON.stringify({ user: 'admin', salt, hash: scrypt(pw, salt).toString('hex') }), { mode: 0o600 }); }
const goodLogin = (u, p) => { const a = JSON.parse(fs.readFileSync(ADM, 'utf8')); const ok = crypto.timingSafeEqual(scrypt(String(p || ''), a.salt), Buffer.from(a.hash, 'hex')); return ok && String(u || '').trim().toLowerCase() === a.user.toLowerCase(); };

/* ---------- data ---------- */
const KEYF = path.join(DATA, 'key'); if (!fs.existsSync(KEYF)) fs.writeFileSync(KEYF, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
const KEY = Buffer.from(fs.readFileSync(KEYF, 'utf8'), 'hex');
const db = new DatabaseSync(path.join(DATA, 'streeteye.db')); // two copies of the server share it during a new version
db.exec(`PRAGMA journal_mode=WAL; PRAGMA busy_timeout=4000; PRAGMA foreign_keys=ON;
CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY, sub TEXT UNIQUE NOT NULL, name TEXT NOT NULL, insta TEXT NOT NULL DEFAULT '', refresh TEXT NOT NULL DEFAULT '', folder TEXT NOT NULL DEFAULT '', at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS pins(id TEXT PRIMARY KEY, user TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, file TEXT NOT NULL UNIQUE, lat REAL NOT NULL, lng REAL NOT NULL, area INTEGER NOT NULL, title TEXT NOT NULL, taken TEXT NOT NULL, w INTEGER NOT NULL, h INTEGER NOT NULL, stamp BLOB NOT NULL, hidden INTEGER NOT NULL DEFAULT 0, at TEXT NOT NULL);
CREATE INDEX IF NOT EXISTS pins_user ON pins(user);
CREATE TABLE IF NOT EXISTS reports(pin TEXT NOT NULL REFERENCES pins(id) ON DELETE CASCADE, who TEXT NOT NULL, why TEXT NOT NULL, at TEXT NOT NULL, PRIMARY KEY(pin, who));
CREATE TABLE IF NOT EXISTS profiles(user TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, bio TEXT NOT NULL DEFAULT '', city TEXT NOT NULL DEFAULT '', path INTEGER NOT NULL DEFAULT 0, pic BLOB, at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS times(pin TEXT PRIMARY KEY REFERENCES pins(id) ON DELETE CASCADE, ts INTEGER NOT NULL);
CREATE TABLE IF NOT EXISTS logins(user TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, login TEXT UNIQUE NOT NULL, salt TEXT NOT NULL, hash TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY, v TEXT NOT NULL);`);
fs.chmodSync(path.join(DATA, 'streeteye.db'), 0o600);
const one = (q, ...a) => db.prepare(q).get(...a), all = (q, ...a) => db.prepare(q).all(...a), run = (q, ...a) => db.prepare(q).run(...a);
const setting = k => one('SELECT v FROM settings WHERE k=?', k)?.v || '', set = (k, v) => run('INSERT INTO settings VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, v);
// what Google gives us is kept encrypted, so a copy of the database alone opens nothing
const lock = t => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', KEY, iv), b = Buffer.concat([c.update(t, 'utf8'), c.final()]); return Buffer.concat([iv, c.getAuthTag(), b]).toString('base64'); };
const unlock = t => { if (!t) return ''; const b = Buffer.from(t, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', KEY, b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return d.update(b.subarray(28), undefined, 'utf8') + d.final('utf8'); };
const google = () => ({ id: setting('gid'), secret: unlock(setting('gsecret')) }), DEMO = JSON.parse(fs.readFileSync(path.join(PUB, 'demo/demo.json'), 'utf8'));

/* ---------- small tools ---------- */
class Bad extends Error { constructor(m, s = 400) { super(m); this.status = s; } }
const id = (n = 8) => crypto.randomBytes(n).toString('hex'), now = () => new Date().toISOString();
const text = (v, max) => String(v ?? '').replace(/[\u0000-\u001f\u007f]+/g, ' ').trim().slice(0, max);
const num = (v, a, b, n) => { if (typeof v !== 'number' || !(v >= a && v <= b)) throw new Bad('invalid:' + n); return v; };
const insta = v => { const s = text(v, 100).replace(/^https?:\/\/(www\.)?instagram\.com\//i, '').replace(/^@/, '').replace(/[/?].*$/, ''); if (s && !/^[\w.]{1,30}$/.test(s)) throw new Bad('invalid:insta'); return s; };
const hits = new Map(); function slow(key, max, ms) { const t = Date.now(), a = (hits.get(key) || []).filter(x => t - x < ms); a.push(t); if (hits.size > 5000) hits.clear(); hits.set(key, a); if (a.length > max) throw new Bad('slow-down', 429); }
const sign = s => crypto.createHmac('sha256', KEY).update(s).digest('base64url');
const cookies = req => Object.fromEntries((req.headers.cookie || '').split(/; */).filter(Boolean).map(c => { const i = c.indexOf('='); return [c.slice(0, i), c.slice(i + 1)]; }));
const cookie = (n, v, days) => `${n}=${v}; HttpOnly; SameSite=Lax; Path=/; Max-Age=${Math.round(days * 86400)}${SITE.startsWith('https') ? '; Secure' : ''}`;
const badge = (kind, who, days) => { const s = `${kind}.${who}.${Date.now() + days * 864e5}`; return `${s}.${sign(s)}`; };
function holder(kind, v) { const p = String(v || '').split('.'); if (p.length !== 4 || p[0] !== kind) return null; const s = p.slice(0, 3).join('.'), a = Buffer.from(sign(s)), b = Buffer.from(p[3]); return a.length === b.length && crypto.timingSafeEqual(a, b) && +p[2] > Date.now() ? p[1] : null; }
const me = req => { const u = holder('u', cookies(req).se); return u ? one('SELECT * FROM users WHERE id=?', u) : null; };
const need = req => { const u = me(req); if (!u) throw new Bad('login', 401); return u; };
// the admin's badge stops working when the password changes
const admKey = () => crypto.createHash('sha256').update(fs.readFileSync(ADM)).digest('hex').slice(0, 24), isAdmin = req => holder('a', cookies(req).sa) === admKey();
const needAdmin = req => { if (!isAdmin(req)) throw new Bad('login', 401); };
async function body(req, max = 2e5) { if (!/^application\/json/.test(req.headers['content-type'] || '')) throw new Bad('json-only', 415); const b = []; let n = 0; for await (const c of req) { n += c.length; if (n > max) throw new Bad('too-big', 413); b.push(c); } try { const o = JSON.parse(Buffer.concat(b)); if (o && typeof o === 'object') return o; } catch {} throw new Bad('json'); }

/* ---------- cities: GeoNames (CC BY 4.0), biggest first: name, country, lat, lng, people, other names ---------- */
const fold = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase().replace(/[^\p{L}\p{N} ]+/gu, ' ').trim();
const CITIES = fs.readFileSync(path.join(PUB, 'places.txt'), 'utf8').trim().split('\n').map(l => { const [name, cc, lat, lng, pop, alt] = l.split('\t'); return { name, cc, lat: +lat, lng: +lng, pop: +pop, key: fold(name), alt: alt ? alt.split('|') : [] }; });
const BANDS = new Map(); for (const c of CITIES) { const b = Math.floor(c.lat); BANDS.has(b) ? BANDS.get(b).push(c) : BANDS.set(b, [c]); }
const seenAt = new Map();
function whereIs(lat, lng) { // the city a photo belongs to: big and near wins, in the country of the nearest one
  const k = lat.toFixed(3) + ',' + lng.toFixed(3); if (seenAt.has(k)) return seenAt.get(k); const near = [], cos = Math.cos(lat * Math.PI / 180);
  for (let b = Math.floor(lat) - 1; b <= Math.floor(lat) + 1; b++) for (const c of BANDS.get(b) || []) { let x = Math.abs(c.lng - lng); if (x > 180) x = 360 - x; const d = Math.hypot(c.lat - lat, x * cos) * 111; if (d < 110) near.push([d, c]); }
  near.sort((a, b) => a[0] - b[0]); const cc = near[0]?.[1].cc || ''; let best = null, top = 0; for (const [d, c] of near) { const s = (c.pop + 1000) / (d * d + 25); if (d <= 60 && c.cc === cc && s > top) { top = s; best = c; } }
  const r = { cc, city: best?.name || '' }; if (seenAt.size > 20000) seenAt.clear(); seenAt.set(k, r); return r;
}
function findCity(q) {
  const f = fold(q); if (f.length < 2) return []; const b = [[], [], [], []];
  for (const c of CITIES) { const i = c.key === f || c.alt.includes(f) ? 0 : c.key.startsWith(f) ? 1 : c.alt.some(a => a.startsWith(f)) ? 2 : c.key.includes(' ' + f) ? 3 : -1; if (i >= 0 && b[i].length < 8) b[i].push(c); }
  const got = new Set(); return b.flat().filter(c => { const k = c.cc + c.name; return !got.has(k) && got.add(k); }).slice(0, 7).map(({ name, cc, lat, lng }) => ({ name, cc, lat, lng }));
}

/* ---------- Google ---------- */
async function ask(url, o = {}) { let r; try { r = await fetch(url, { ...o, signal: AbortSignal.timeout(15000) }); } catch { throw new Bad('google-down', 502); } const j = await r.json().catch(() => ({})); return { ok: r.ok, status: r.status, j }; }
const form = o => ({ method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o) });
async function access(u) { // a one-hour pass that opens only the photos made with this app
  const g = google(), r = await ask(G.token, form({ client_id: g.id, client_secret: g.secret, refresh_token: unlock(u.refresh), grant_type: 'refresh_token' }));
  if (r.ok) return r.j.access_token; if (r.j.error === 'invalid_grant') throw new Bad('google-again', 401); console.error('google token', r.status, r.j.error); throw new Bad('google-down', 502);
}
const drive = (tok, p, o = {}) => ask(G.api + '/drive/v3/' + p, { ...o, headers: { authorization: 'Bearer ' + tok, ...(o.body ? { 'content-type': 'application/json' } : {}) } });
async function folder(u, tok) {
  if (u.folder) { const r = await drive(tok, `files/${u.folder}?fields=id,trashed`); if (r.ok && !r.j.trashed) return u.folder; }
  const r = await drive(tok, 'files?fields=id', { method: 'POST', body: JSON.stringify({ name: 'Streets of Life', mimeType: 'application/vnd.google-apps.folder' }) }); if (!r.ok) throw new Bad('google-down', 502);
  run('UPDATE users SET folder=? WHERE id=?', r.j.id, u.id); return r.j.id;
}
async function unshare(tok, file) { const r = await drive(tok, `files/${file}/permissions/anyoneWithLink`, { method: 'DELETE' }); return r.ok || r.status === 404; }

const pinRow = p => ({ id: p.id, user: p.user, file: p.file, lat: p.lat, lng: p.lng, area: !!p.area, title: p.title, taken: p.taken, w: p.w, h: p.h, ...whereIs(p.lat, p.lng) });
const COLS = 'id,user,file,lat,lng,area,title,taken,w,h';
const PEOPLE = "SELECT u.id, u.name, u.insta, coalesce(p.bio,'') bio, coalesce(p.city,'') city, coalesce(p.path,0) path, CASE WHEN p.pic IS NULL THEN '' ELSE p.at END pic, p.user IS NOT NULL made FROM users u LEFT JOIN profiles p ON p.user=u.id";
const face = u => ({ name: u.name, insta: u.insta, bio: u.bio, city: u.city, path: !!u.path, pic: u.pic }), meView = u => { const r = u && one(PEOPLE + ' WHERE u.id=?', u.id); return r ? { id: r.id, ...face(r), drive: !!u.refresh, free: freeTill(u.at) } : null; };
// membership: free at first; nothing is charged yet, no payment company is connected
const OFFER = { months: 3, usd: 9 }, freeTill = at => { const d = new Date(at); d.setUTCMonth(d.getUTCMonth() + OFFER.months); return d.toISOString().slice(0, 10); };
const same = (pw, r) => crypto.timingSafeEqual(scrypt(pw, r.salt), Buffer.from(r.hash, 'hex')), hashed = pw => { const salt = crypto.randomBytes(16).toString('hex'); return [salt, scrypt(pw, salt).toString('hex')]; };
// the hour of a photo is public only when its author shares the walking path, and never for "area only" photos
const times = () => new Map(all('SELECT t.pin, t.ts FROM times t JOIN pins p ON p.id=t.pin JOIN profiles f ON f.user=p.user WHERE f.path=1 AND p.area=0').map(t => [t.pin, t.ts]));

const api = {
  'GET /api/health': () => ({ ok: true }),
  'GET /api/map': req => {
    const pins = all(`SELECT ${COLS} FROM pins WHERE hidden=0 ORDER BY at DESC LIMIT 5000`).map(pinRow), ts = times(), demo = setting('demo') !== 'off', ids = new Set(pins.map(p => p.user));
    for (const p of pins) if (ts.has(p.id)) p.ts = ts.get(p.id);
    return { me: meView(me(req)), offer: OFFER, ready: !!google().id, photo: G.photo, upload: G.api + '/upload/drive/v3/files?uploadType=multipart&fields=id', pins, users: Object.fromEntries(all(PEOPLE).filter(u => ids.has(u.id) || u.made).map(u => [u.id, face(u)])), demo: demo ? DEMO.map(d => ({ ...d, ...whereIs(d.lat, d.lng) })) : [] };
  },
  'GET /api/places': (req, ip) => { slow('s' + ip, 120, 6e4); return { places: findCity(text(new URL(req.url, 'http://x').searchParams.get('q'), 60)) }; },
  // the phone sends the photo straight to the person's Drive with this pass; it never comes here
  'POST /api/pass': async req => { const u = need(req); await body(req); slow('p' + u.id, 60, 36e5); const tok = await access(u); return { token: tok, folder: await folder(u, tok) }; },
  'POST /api/pins': async req => {
    const u = need(req), b = await body(req); slow('n' + u.id, 60, 36e5);
    if (b.agree !== true) throw new Bad('missing:agree'); const file = String(b.file || ''); if (!/^[\w-]{10,100}$/.test(file)) throw new Bad('invalid:file');
    let lat = num(b.lat, -90, 90, 'lat'), lng = num(b.lng, -180, 180, 'lng'); const area = b.area === true; if (area) { lat = Math.round(lat / .005) * .005; lng = Math.round(lng / .005) * .005; } // about 500 m; the exact place is never stored
    const stamp = Buffer.from(String(b.stamp || ''), 'base64'); if (stamp.length < 100 || stamp.length > 6e4 || stamp[0] !== 0xff || stamp[1] !== 0xd8) throw new Bad('invalid:stamp');
    const taken = /^\d{4}-\d\d-\d\d$/.test(b.taken) && !isNaN(Date.parse(b.taken)) ? b.taken : now().slice(0, 10), w = Math.round(num(b.w, 1, 30000, 'w')), h = Math.round(num(b.h, 1, 30000, 'h'));
    const tok = await access(u), f = await drive(tok, `files/${file}?fields=id,mimeType,ownedByMe`); if (!f.ok || !f.j.ownedByMe || !/^image\//.test(f.j.mimeType)) throw new Bad('invalid:file');
    const s = await drive(tok, `files/${file}/permissions?fields=id`, { method: 'POST', body: JSON.stringify({ role: 'reader', type: 'anyone' }) }); if (!s.ok) { console.error('share', s.status, s.j.error?.message); throw new Bad('google-share', 502); }
    const p = id(); try { run('INSERT INTO pins VALUES(?,?,?,?,?,?,?,?,?,?,?,0,?)', p, u.id, file, lat, lng, +area, text(b.title, 80), taken, w, h, stamp, now()); } catch { throw new Bad('invalid:file'); }
    run('INSERT INTO times VALUES(?,?)', p, Math.round(typeof b.ts === 'number' && b.ts > 9e11 && b.ts < Date.now() + 864e5 ? b.ts : Date.now()));
    const ts = times().get(p); return { ok: true, pin: { ...pinRow(one(`SELECT ${COLS} FROM pins WHERE id=?`, p)), ...(ts ? { ts } : {}) } };
  },
  'POST /api/pins/delete': async req => {
    const u = need(req), b = await body(req), p = one('SELECT id,file FROM pins WHERE id=? AND user=?', String(b.id), u.id); if (!p) throw new Bad('not-found', 404);
    let closed = false; try { closed = await unshare(await access(u), p.file); } catch {} run('DELETE FROM pins WHERE id=?', p.id); return { ok: true, closed };
  },
  'POST /api/me': async req => {
    const u = need(req), b = await body(req), name = text(b.name, 60), ig = insta(b.insta); if (!name) throw new Bad('missing:name'); slow('m' + u.id, 60, 36e5);
    let pic; if (b.pic) { pic = Buffer.from(String(b.pic), 'base64'); if (pic.length < 100 || pic.length > 6e4 || pic[0] !== 0xff || pic[1] !== 0xd8) throw new Bad('invalid:pic'); }
    run('UPDATE users SET name=?, insta=? WHERE id=?', name, ig, u.id);
    run('INSERT INTO profiles(user,bio,city,path,at) VALUES(?,?,?,?,?) ON CONFLICT(user) DO UPDATE SET bio=excluded.bio, city=excluded.city, path=excluded.path', u.id, text(b.bio, 300), text(b.city, 60), b.path === true ? 1 : 0, now()); if (pic) run('UPDATE profiles SET pic=?, at=? WHERE user=?', pic, now(), u.id);
    return { me: meView(u) };
  },
  'POST /api/me/delete': async req => {
    const u = need(req); await body(req); let closed = true;
    if (u.refresh) try { const tok = await access(u); for (const p of all('SELECT file FROM pins WHERE user=?', u.id)) closed = await unshare(tok, p.file) && closed; await ask(G.revoke, form({ token: unlock(u.refresh) })); } catch { closed = false; }
    run('DELETE FROM users WHERE id=?', u.id); return { ok: true, closed, _cookie: cookie('se', '', 0) };
  },
  // one window for both: a known account logs in, a new one is created
  'POST /api/enter': async (req, ip) => {
    const b = await body(req), l = text(b.login, 120).toLowerCase(), pw = String(b.password || '').slice(0, 200); slow('e' + ip, 20, 9e5); slow('e' + l, 10, 9e5);
    if (!/^([^\s@]+@[^\s@]+\.[^\s@]+|[a-z0-9._-]{3,30})$/.test(l)) throw new Bad('bad-login');
    const r = one('SELECT * FROM logins WHERE login=?', l); let u = r?.user; if (r && !same(pw, r)) throw new Bad('wrong-password', 401);
    if (!r) { if (pw.length < 8) throw new Bad('short'); if (b.agree !== true) throw new Bad('agree'); u = id(); run('INSERT INTO users(id,sub,name,at) VALUES(?,?,?,?)', u, 'pw:' + u, '', now()); run('INSERT INTO logins VALUES(?,?,?,?)', u, l, ...hashed(pw)); }
    hits.delete('e' + l); return { ok: true, created: !r, _cookie: cookie('se', badge('u', u, 180), 180) };
  },
  'POST /api/reset': async (req, ip) => { // the link the organiser sends works once, for two days
    const b = await body(req), pw = String(b.password || '').slice(0, 200); slow('w' + ip, 20, 9e5); const [u, h] = (holder('r', b.token) || '').split('-'), r = u && one('SELECT * FROM logins WHERE user=?', u); if (!r || r.hash.slice(0, 8) !== h) throw new Bad('old-link'); if (pw.length < 8) throw new Bad('short');
    run('UPDATE logins SET salt=?, hash=? WHERE user=?', ...hashed(pw), u); return { ok: true, _cookie: cookie('se', badge('u', u, 180), 180) };
  },
  'POST /api/logout': async req => { await body(req); return { ok: true, _cookie: cookie('se', '', 0) }; },
  'POST /api/report': async (req, ip) => {
    const b = await body(req); slow('r' + ip, 10, 36e5); const p = one('SELECT id FROM pins WHERE id=? AND hidden=0', String(b.id)); if (!p) throw new Bad('not-found', 404);
    run('INSERT OR IGNORE INTO reports VALUES(?,?,?,?)', p.id, sign('who' + ip).slice(0, 16), text(b.why, 300), now());
    if (one('SELECT count(*) n FROM reports WHERE pin=?', p.id).n >= 3) run('UPDATE pins SET hidden=1 WHERE id=?', p.id); return { ok: true }; // three different people: hidden until the organiser looks
  },
  /* organiser */
  'POST /api/admin/login': async (req, ip) => { const b = await body(req); slow('l' + ip, 8, 9e5); if (!goodLogin(b.user, b.password)) throw new Bad('wrong-password', 401); hits.delete('l' + ip); return { ok: true, _cookie: cookie('sa', badge('a', admKey(), 30), 30) }; },
  'GET /api/admin': req => {
    needAdmin(req); const n = q => one(q).n;
    return { google: { id: setting('gid'), on: !!google().secret, back: SITE + '/auth/back', site: SITE }, demo: setting('demo') !== 'off', people: n('SELECT count(*) n FROM users'), size: fs.statSync(path.join(DATA, 'streeteye.db')).size,
      pins: all(`SELECT p.id, p.title, p.file, p.hidden, p.at, u.name, u.insta, (SELECT count(*) FROM reports r WHERE r.pin=p.id) n, (SELECT group_concat(why, ' | ') FROM reports r WHERE r.pin=p.id AND why<>'') why FROM pins p JOIN users u ON u.id=p.user ORDER BY n DESC, p.at DESC LIMIT 500`), total: n('SELECT count(*) n FROM pins') };
  },
  'POST /api/admin/google': async req => {
    needAdmin(req); const b = await body(req), g = text(b.id, 200), s = text(b.secret, 200); if (!/^[\w.-]+\.apps\.googleusercontent\.com$/.test(g)) throw new Bad('invalid:id'); if (!s && !(g === setting('gid') && setting('gsecret'))) throw new Bad('missing:secret');
    set('gid', g); if (s) set('gsecret', lock(s)); return { ok: true };
  },
  'POST /api/admin/reset': async req => { needAdmin(req); const b = await body(req), r = one('SELECT * FROM logins WHERE login=?', text(b.login, 120).toLowerCase()); if (!r) throw new Bad('not-found', 404); return { link: `${SITE}/?reset=${badge('r', r.user + '-' + r.hash.slice(0, 8), 2)}` }; },
  'POST /api/admin/demo': async req => { needAdmin(req); const b = await body(req); set('demo', b.on === false ? 'off' : 'on'); return { ok: true }; },
  'POST /api/admin/pin': async req => { needAdmin(req); const b = await body(req); if (!one('SELECT id FROM pins WHERE id=?', String(b.id))) throw new Bad('not-found', 404); run('UPDATE pins SET hidden=? WHERE id=?', b.hidden ? 1 : 0, String(b.id)); if (!b.hidden) run('DELETE FROM reports WHERE pin=?', String(b.id)); return { ok: true }; },
};

/* ---------- pages ---------- */
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const CSP = `default-src 'self'; img-src 'self' data: blob: https://tile.openstreetmap.org https://*.googleusercontent.com https://drive.google.com${F ? ' ' + F : ''}; style-src 'self' 'unsafe-inline'; connect-src 'self' ${F || 'https://www.googleapis.com'}; frame-ancestors 'self'; base-uri 'none'; form-action 'self'`;
const HEAD = { 'x-content-type-options': 'nosniff', 'referrer-policy': 'strict-origin-when-cross-origin', 'content-security-policy': CSP };
const go = (res, to, c = []) => { res.writeHead(302, { location: to, 'set-cookie': c, 'cache-control': 'no-store' }); res.end(); };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

async function signIn(req, res, u, ip) {
  const g = google(); if (!g.id) return go(res, '/?e=off');
  if (u.pathname === '/auth/google') {
    const s = id(16); return go(res, G.auth + '?' + new URLSearchParams({ client_id: g.id, redirect_uri: SITE + '/auth/back', response_type: 'code', scope: 'openid profile ' + DRIVE, access_type: 'offline', prompt: 'consent', state: s }), [cookie('st', s, .02)]);
  }
  slow('g' + ip, 30, 36e5); const c = cookies(req).st, q = u.searchParams, clear = cookie('st', '', 0); if (q.get('error')) return go(res, '/?e=no', [clear]); if (!c || c !== q.get('state') || !q.get('code')) return go(res, '/?e=again', [clear]);
  const r = await ask(G.token, form({ code: q.get('code'), client_id: g.id, client_secret: g.secret, redirect_uri: SITE + '/auth/back', grant_type: 'authorization_code' })); if (!r.ok) { console.error('google sign-in', r.status, r.j.error); return go(res, '/?e=again', [clear]); }
  if (!String(r.j.scope || '').split(' ').includes(DRIVE)) return go(res, '/?e=drive', [clear]); // they unticked the box that lets us save the photo
  const t = JSON.parse(Buffer.from(String(r.j.id_token).split('.')[1] || '', 'base64url') + ''); if (t.aud !== g.id || !t.sub) return go(res, '/?e=again', [clear]); // came straight from Google over TLS
  let user = one('SELECT * FROM users WHERE sub=?', t.sub); const cur = me(req), gn = text(t.name, 60) || 'Photographer';
  if (!user && cur?.sub.startsWith('pw:')) { run("UPDATE users SET sub=?, name=CASE WHEN name='' THEN ? ELSE name END WHERE id=?", t.sub, gn, cur.id); user = one('SELECT * FROM users WHERE id=?', cur.id); } // an email account connects its Google Drive
  const fresh = !user; if (fresh) { run('INSERT INTO users(id,sub,name,at) VALUES(?,?,?,?)', id(), t.sub, gn, now()); user = one('SELECT * FROM users WHERE sub=?', t.sub); }
  if (r.j.refresh_token) run('UPDATE users SET refresh=? WHERE id=?', lock(r.j.refresh_token), user.id);
  go(res, fresh ? '/?hello=1' : '/', [clear, cookie('se', badge('u', user.id, 180), 180)]);
}

http.createServer(async (req, res) => {
  const send = (s, o, h = {}) => { res.writeHead(s, { 'content-type': 'application/json', 'cache-control': 'no-store', ...HEAD, ...h }); res.end(JSON.stringify(o)); };
  try {
    const u = new URL(req.url, 'http://x'), ip = req.headers['x-real-ip'] || req.socket.remoteAddress; let p; try { p = decodeURIComponent(u.pathname); } catch { throw new Bad('address'); }
    if (p.startsWith('/api/')) { const f = api[req.method + ' ' + p]; if (!f) throw new Bad('not-found', 404); const { _cookie, ...o } = await f(req, ip); return send(200, o, _cookie ? { 'set-cookie': _cookie } : {}); }
    if (!['GET', 'HEAD'].includes(req.method)) throw new Bad('method', 405);
    if (p === '/auth/google' || p === '/auth/back') return await signIn(req, res, u, ip);
    let m = p.match(/^\/s\/([0-9a-f]{16})\.jpg$/);
    if (m) { const s = one('SELECT stamp FROM pins WHERE id=? AND (hidden=0 OR ?)', m[1], +isAdmin(req)); if (!s) throw new Bad('not-found', 404); res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400', ...HEAD }); return res.end(s.stamp); }
    m = p.match(/^\/a\/([0-9a-f]{16})\.jpg$/);
    if (m) { const s = one('SELECT pic FROM profiles WHERE user=? AND pic IS NOT NULL', m[1]); if (!s) throw new Bad('not-found', 404); res.writeHead(200, { 'content-type': 'image/jpeg', 'cache-control': 'public, max-age=86400', ...HEAD }); return res.end(s.pic); }
    if (p === '/' || p === '/map' || (m = p.match(/^\/(p|u)\/([\w-]{1,40})$/))) { // a shared link shows the stamp in chats
      let h = fs.readFileSync(path.join(PUB, 'index.html'), 'utf8'); const x = m?.[1] === 'p' && one('SELECT p.id,p.title,u.name FROM pins p JOIN users u ON u.id=p.user WHERE p.id=? AND hidden=0', m[2]);
      if (x) h = h.replace(/<title>.*?<\/title>/, () => `<title>${esc(x.title || 'Streets of Life')}, ${esc(x.name)}</title>`).replace(/(og:title" content=")[^"]*/, (_, a) => a + esc(`${x.title || 'Street photo'}, ${x.name}`)).replace(/(og:image" content=")[^"]*/, (_, a) => `${a}${SITE}/s/${x.id}.jpg`); else h = h.replace(/(og:image" content=")/, (_, a) => a + SITE);
      res.writeHead(200, { 'content-type': MIME['.html'], 'cache-control': 'no-cache', ...HEAD }); return res.end(h);
    }
    const f = path.normalize(path.join(PUB, p === '/admin' ? 'admin.html' : p === '/terms' ? 'terms.html' : p)); if (!f.startsWith(PUB + path.sep)) throw new Bad('address', 403);
    let b; try { b = fs.readFileSync(f); } catch { throw new Bad('not-found', 404); }
    res.writeHead(200, { 'content-type': MIME[path.extname(f)] || 'application/octet-stream', 'cache-control': /^\/(fonts|vendor|demo)\//.test(p) ? 'public, max-age=604800' : 'no-cache', ...HEAD }); res.end(b);
  } catch (e) { if (!(e instanceof Bad)) console.error(e); if (res.headersSent) return res.end(); send(e.status || 500, { error: e instanceof Bad ? e.message : 'server' }); }
}).listen(PORT, HOST, () => console.log(`http://${HOST}:${PORT}`));
