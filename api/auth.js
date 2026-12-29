// Member signup / login.  POST {action:'signup'|'login', email, password, name?, code?}
const L = require('./_lib');
const delay = (ms) => new Promise((r) => setTimeout(r, ms));
module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  if (!L.configured()) return res.status(503).json({ error: 'no_db' });
  const b = L.body(req); const email = L.clean(b.email, 120).toLowerCase();
  const pw = String(b.password || '');
  try {
    if (b.action === 'ping') return res.json({ ok: true, code: !!process.env.MEMBER_CODE });
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || pw.length < 8 || pw.length > 200) { await delay(400); return res.status(400).json({ error: 'Enter a valid email and a password of 8+ characters.' }); }
    if (b.action === 'signup') {
      if (process.env.MEMBER_CODE && String(b.code || '') !== process.env.MEMBER_CODE) { await delay(600); return res.status(403).json({ error: 'Invalid access code.' }); }
      const name = L.clean(b.name, 40); if (!name) return res.status(400).json({ error: 'Add your name.' });
      if (await L.getMember(email)) return res.status(409).json({ error: 'That email already has an account. Sign in.' });
      const m = { email, name, tier: 'Core Access', status: 'active', pw: L.hashPw(pw), joined: new Date().toISOString() };
      await L.putMember(m);
      return res.json({ token: L.memberToken(email), me: L.pub(m) });
    }
    const m = await L.getMember(email);
    if (!m || !L.checkPw(pw, m.pw)) { await delay(700); return res.status(401).json({ error: 'Wrong email or password.' }); }
    if (m.status !== 'active') return res.status(403).json({ error: 'This account is suspended. Contact Magnate Ventures.' });
    return res.json({ token: L.memberToken(email), me: L.pub(m) });
  } catch (e) { return res.status(500).json({ error: 'Server error.' }); }
};
