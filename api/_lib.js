// Shared helpers. Storage = Upstash Redis REST (Vercel KV / Upstash integration).
// Env: ADMIN_PASSWORD, ADMIN_SECRET, KV_REST_API_URL + KV_REST_API_TOKEN (or UPSTASH_REDIS_REST_URL/TOKEN),
// optional MEMBER_CODE (if set, signup requires this access code).
const crypto = require('crypto');
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK_ = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;
const SECRET = process.env.ADMIN_SECRET || '';
const hmac = (s) => crypto.createHmac('sha256', SECRET).update(s).digest('hex');
const eq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
exports.configured = () => !!(URL_ && TOK_ && SECRET);
exports.body = (req) => { try { return typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {}); } catch (e) { return {}; } };
exports.redis = async (...cmd) => {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK_, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json(); if (j.error) throw new Error(j.error); return j.result;
};
exports.getJSON = async (k, d) => { const v = await exports.redis('GET', k); try { return v ? JSON.parse(v) : d; } catch (e) { return d; } };
exports.setJSON = (k, v) => exports.redis('SET', k, JSON.stringify(v));
// member tokens (30 days)
exports.memberToken = (email) => { const p = Buffer.from(JSON.stringify({ e: email, x: Date.now() + 30 * 864e5 })).toString('base64url'); return p + '.' + hmac('m.' + p); };
exports.verifyMember = (t) => { const [p, s] = String(t || '').split('.'); if (!p || !s || !eq(s, hmac('m.' + p))) return null; try { const o = JSON.parse(Buffer.from(p, 'base64url')); return o.x > Date.now() ? o : null; } catch (e) { return null; } };
// admin tokens (8h) — issued by /api/admin
exports.verifyAdmin = (t) => { const [exp, s] = String(t || '').split('.'); return !!(exp && s && Number(exp) > Date.now() && eq(s, hmac(exp))); };
exports.hashPw = (pw) => { const salt = crypto.randomBytes(16).toString('hex'); return salt + ':' + crypto.scryptSync(pw, salt, 32).toString('hex'); };
exports.checkPw = (pw, h) => { const [salt, hash] = String(h || '').split(':'); if (!salt || !hash) return false; return eq(crypto.scryptSync(String(pw), salt, 32).toString('hex'), hash); };
exports.getMember = async (email) => { const v = await exports.redis('HGET', 'mv:members', String(email).toLowerCase()); try { return v ? JSON.parse(v) : null; } catch (e) { return null; } };
exports.putMember = (m) => exports.redis('HSET', 'mv:members', m.email, JSON.stringify(m));
exports.pub = (m) => ({ name: m.name, email: m.email, tier: m.tier, status: m.status });
exports.clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '').trim().slice(0, n);
