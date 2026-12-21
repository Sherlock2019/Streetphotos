// A pretend Google for the tests: sign-in, Drive files, sharing and pictures, all in memory.
import http from 'node:http';
export function fakeGoogle(port, clientId = 'test.apps.googleusercontent.com') {
  const st = { files: new Map(), codes: new Map(), refresh: new Map(), tokens: new Map(), next: { sub: '1', name: 'Mai Trần' }, scope: 'openid profile https://www.googleapis.com/auth/drive.file', n: 0, revoked: [] };
  const read = async q => { const b = []; for await (const c of q) b.push(c); return Buffer.concat(b); };
  const srv = http.createServer(async (q, r) => {
    const u = new URL(q.url, 'http://x'), cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization,content-type', 'access-control-allow-methods': '*' }, out = (s, o) => { r.writeHead(s, { 'content-type': 'application/json', ...cors }); r.end(o === undefined ? '' : JSON.stringify(o)); };
    if (q.method === 'OPTIONS') return out(204); const who = () => st.tokens.get((q.headers.authorization || '').slice(7));
    if (u.pathname === '/auth') { const c = 'c' + ++st.n; st.codes.set(c, st.next); r.writeHead(302, { location: `${u.searchParams.get('redirect_uri')}?code=${c}&state=${u.searchParams.get('state')}` }); return r.end(); }
    if (u.pathname === '/token') {
      const p = new URLSearchParams(await read(q) + ''), tok = 'a' + ++st.n; if (p.get('client_secret') !== 'sec') return out(401, { error: 'invalid_client' });
      if (p.get('grant_type') === 'refresh_token') { const w = st.refresh.get(p.get('refresh_token')); if (!w) return out(400, { error: 'invalid_grant' }); st.tokens.set(tok, w); return out(200, { access_token: tok }); }
      const w = st.codes.get(p.get('code')); if (!w) return out(400, { error: 'invalid_grant' }); st.codes.delete(p.get('code')); const f = 'r' + ++st.n; st.refresh.set(f, w); st.tokens.set(tok, w);
      return out(200, { access_token: tok, refresh_token: f, scope: st.scope, id_token: 'x.' + Buffer.from(JSON.stringify({ aud: clientId, ...w })).toString('base64url') + '.y' });
    }
    if (u.pathname === '/revoke') { const p = new URLSearchParams(await read(q) + ''); st.revoked.push(p.get('token')); return out(200, {}); }
    let m; if ((m = u.pathname.match(/^\/photo\/([\w-]+)=w\d+$/))) { const f = st.files.get(m[1]); if (!f?.shared) return out(403, {}); r.writeHead(200, { 'content-type': 'image/jpeg' }); return r.end(f.data); }
    if (!who()) return out(401, { error: {} });
    if (u.pathname === '/upload/drive/v3/files') { const b = await read(q), i = b.indexOf('image/jpeg\r\n\r\n') + 14, e = b.lastIndexOf('\r\n--'), id = 'file_' + String(++st.n).padStart(12, '0'), meta = JSON.parse(b.subarray(b.indexOf('\r\n\r\n') + 4, b.indexOf('\r\n--', 10)) + ''); st.files.set(id, { owner: who().sub, type: 'image/jpeg', data: b.subarray(i, e), ...meta }); return out(200, { id }); }
    if (u.pathname === '/drive/v3/files') { const id = 'folder_' + String(++st.n).padStart(12, '0'); st.files.set(id, { owner: who().sub, type: 'folder' }); return out(200, { id }); }
    if ((m = u.pathname.match(/^\/drive\/v3\/files\/([\w-]+)(\/permissions(\/anyoneWithLink)?)?$/))) {
      const f = st.files.get(m[1]); if (!f || f.owner !== who().sub) return out(404, {}); if (m[3] && q.method === 'DELETE') { f.shared = false; return out(204); } if (m[2]) { f.shared = JSON.parse(await read(q) + '').type === 'anyone'; return out(200, { id: 'anyoneWithLink' }); } return out(200, { id: m[1], mimeType: f.type, ownedByMe: true, trashed: false });
    }
    out(404, {});
  }).listen(port, '127.0.0.1');
  return { st, close: () => srv.close() };
}
