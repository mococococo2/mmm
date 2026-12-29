// Vercel serverless: admin login + token verify.
// Env vars: ADMIN_PASSWORD (required), ADMIN_SECRET (required, long random string)
const crypto = require('crypto');
const sign = (p, s) => crypto.createHmac('sha256', s).update(p).digest('hex');
const safeEq = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
module.exports = (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const { ADMIN_PASSWORD, ADMIN_SECRET } = process.env;
  if (!ADMIN_PASSWORD || !ADMIN_SECRET) return res.status(500).json({ error: 'not_configured' });
  if (req.method !== 'POST') return res.status(405).json({ error: 'method' });
  const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : (req.body || {});
  if (b.action === 'verify') {
    const [exp, sig] = String(b.token || '').split('.');
    const ok = exp && sig && Number(exp) > Date.now() && safeEq(sig, sign(exp, ADMIN_SECRET));
    return res.status(ok ? 200 : 401).json({ ok: !!ok });
  }
  if (!safeEq(sign(String(b.password || ''), 'x'), sign(ADMIN_PASSWORD, 'x')))
    return setTimeout(() => res.status(401).json({ error: 'invalid' }), 600);
  const exp = String(Date.now() + 8 * 3600e3);
  res.status(200).json({ token: exp + '.' + sign(exp, ADMIN_SECRET) });
};
