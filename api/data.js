// Members + admin data API. POST {action, token, ...}
const L = require('./_lib');
const id = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const parse = (arr) => (arr || []).map((v) => { try { return JSON.parse(v); } catch (e) { return null; } }).filter(Boolean);
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!L.configured()) return res.status(503).json({ error: 'no_db' });
  const b = L.body(req), a = String(b.action || '');
  try {
    if (a === 'contact') { // public contact form
      const m = { id: id(), n: L.clean(b.n, 80), e: L.clean(b.e, 120), p: L.clean(b.p, 40), i: L.clean(b.i, 80), m: L.clean(b.m, 2000), t: Date.now(), r: 0 };
      if (!m.n || !m.e || !m.m) return res.status(400).json({ error: 'Missing fields.' });
      await L.redis('LPUSH', 'mv:msgs', JSON.stringify(m)); await L.redis('LTRIM', 'mv:msgs', 0, 499);
      return res.json({ ok: true });
    }
    const admin = L.verifyAdmin(b.token); let me = null;
    if (!admin) {
      const t = L.verifyMember(b.token); if (!t) return res.status(401).json({ error: 'auth' });
      me = await L.getMember(t.e); if (!me) return res.status(401).json({ error: 'auth' });
      if (me.status !== 'active') return res.status(403).json({ error: 'suspended' });
    }
    const who = admin ? { n: 'Nathan', e: 'admin', mod: 1 } : { n: me.name, e: me.email, mod: 0 };
    switch (a) {
      case 'boot': return res.json({ me: me ? L.pub(me) : { name: 'Admin', tier: 'Inner Circle' }, ann: await L.getJSON('mv:ann', []), ses: await L.getJSON('mv:ses', []) });
      case 'chat.list': {
        const items = parse(await L.redis('LRANGE', 'mv:chat', 0, 99)).reverse();
        const cut = Date.now() - 15 * 60e3; const online = new Set(items.filter((i) => i.t > cut).map((i) => i.e)); if (me) online.add(me.email);
        return res.json({ items, online: online.size });
      }
      case 'chat.send': {
        const m = L.clean(b.m, 500); if (!m) return res.status(400).json({ error: 'empty' });
        await L.redis('LPUSH', 'mv:chat', JSON.stringify({ id: id(), n: who.n, e: who.e, mod: who.mod, m, t: Date.now() }));
        await L.redis('LTRIM', 'mv:chat', 0, 199); return res.json({ ok: true });
      }
      case 'posts.list': return res.json({ items: parse(await L.redis('LRANGE', 'mv:posts', 0, 59)) });
      case 'posts.add': {
        const x = L.clean(b.x, 600); if (!x) return res.status(400).json({ error: 'empty' });
        await L.redis('LPUSH', 'mv:posts', JSON.stringify({ id: id(), n: who.n, e: who.e, mod: who.mod, x, t: Date.now() }));
        await L.redis('LTRIM', 'mv:posts', 0, 199); return res.json({ ok: true });
      }
    }
    if (!admin) return res.status(403).json({ error: 'forbidden' });
    switch (a) { // ---- admin only ----
      case 'members.list': {
        const f = await L.redis('HGETALL', 'mv:members'); const out = [];
        for (let i = 1; i < (f || []).length; i += 2) { try { const m = JSON.parse(f[i]); delete m.pw; out.push(m); } catch (e) {} }
        return res.json({ items: out.sort((x, y) => String(y.joined).localeCompare(String(x.joined))) });
      }
      case 'member.add': {
        const email = L.clean(b.email, 120).toLowerCase(), name = L.clean(b.name, 40), pw = String(b.password || '');
        if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || !name || pw.length < 8) return res.status(400).json({ error: 'Name, valid email and 8+ char password required.' });
        if (await L.getMember(email)) return res.status(409).json({ error: 'Exists.' });
        await L.putMember({ email, name, tier: b.tier === 'Inner Circle' ? 'Inner Circle' : 'Core Access', status: 'active', pw: L.hashPw(pw), joined: new Date().toISOString() });
        return res.json({ ok: true });
      }
      case 'member.update': {
        const m = await L.getMember(L.clean(b.email, 120)); if (!m) return res.status(404).json({ error: 'nf' });
        if (b.tier) m.tier = b.tier === 'Inner Circle' ? 'Inner Circle' : 'Core Access';
        if (b.status) m.status = b.status === 'suspended' ? 'suspended' : 'active';
        if (b.password) { if (String(b.password).length < 8) return res.status(400).json({ error: 'pw' }); m.pw = L.hashPw(String(b.password)); }
        await L.putMember(m); return res.json({ ok: true });
      }
      case 'member.delete': await L.redis('HDEL', 'mv:members', L.clean(b.email, 120).toLowerCase()); return res.json({ ok: true });
      case 'ann.add': { const v = await L.getJSON('mv:ann', []); v.unshift({ id: id(), h: L.clean(b.h, 120), b: L.clean(b.b, 1000), t: Date.now() }); await L.setJSON('mv:ann', v.slice(0, 30)); return res.json({ ok: true }); }
      case 'ann.del': { const v = (await L.getJSON('mv:ann', [])).filter((x) => x.id !== b.id); await L.setJSON('mv:ann', v); return res.json({ ok: true }); }
      case 'ses.add': { const v = await L.getJSON('mv:ses', []); v.push({ id: id(), t: L.clean(b.t, 120), d: L.clean(b.d, 40), l: /^https?:\/\//.test(b.l || '') ? L.clean(b.l, 300) : '' }); await L.setJSON('mv:ses', v.slice(-60)); return res.json({ ok: true }); }
      case 'ses.del': { const v = (await L.getJSON('mv:ses', [])).filter((x) => x.id !== b.id); await L.setJSON('mv:ses', v); return res.json({ ok: true }); }
      case 'chat.del': case 'posts.del': {
        const key = a === 'chat.del' ? 'mv:chat' : 'mv:posts';
        const raw = await L.redis('LRANGE', key, 0, 249); const hit = raw.find((v) => { try { return JSON.parse(v).id === b.id; } catch (e) { return false; } });
        if (hit) await L.redis('LREM', key, 1, hit); return res.json({ ok: true });
      }
      case 'msgs.list': return res.json({ items: parse(await L.redis('LRANGE', 'mv:msgs', 0, 199)) });
      case 'msgs.del': {
        const raw = await L.redis('LRANGE', 'mv:msgs', 0, 499); const hit = raw.find((v) => { try { return JSON.parse(v).id === b.id; } catch (e) { return false; } });
        if (hit) await L.redis('LREM', 'mv:msgs', 1, hit); return res.json({ ok: true });
      }
    }
    return res.status(400).json({ error: 'unknown' });
  } catch (e) { return res.status(500).json({ error: 'Server error.' }); }
};
