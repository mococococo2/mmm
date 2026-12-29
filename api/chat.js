// /api/chat.js — Magnate AI (Vercel serverless function)
// Requires env var ANTHROPIC_API_KEY. The site degrades gracefully
// to a curated local response if this endpoint is not deployed.

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const KEY = process.env.ANTHROPIC_API_KEY;
  if (!KEY) {
    return res.status(503).json({ error: 'AI not configured' });
  }

  try {
    const { messages = [] } = req.body || {};
    const clean = messages
      .filter(m => m && (m.role === 'user' || m.role === 'assistant') && m.content)
      .slice(-12)
      .map(m => ({ role: m.role, content: String(m.content).slice(0, 2000) }));

    if (!clean.length) return res.status(400).json({ error: 'No message' });

    const SYSTEM = `You are Magnate AI, the assistant for Magnate Ventures — an investing-education ecosystem founded by Nathan Meriwether.

Voice: confident, sharp, motivating, plain-spoken. Never hype-y, never reckless. You sound like a mentor who actually trades, not a salesperson.

What you know:
- The Magnate Ecosystem helps people grow as investors with structure, education, and community.
- Memberships: Core Access ($49.99/mo) = Magnate Command Center (Notion dashboard), AI prompts + frameworks, community + Q&A, weekly market pulse + stock tip, curated events list. Inner Circle ($79.99/mo) = everything in Core PLUS personalized Magnate AI assistant, weekly live Zoom, IG close friends, private Twitter, early access to drops, elite price targets.
- Digital products: The AI Trading Toolkit ($9.99), Mastering ChatGPT Prompts ($9.99), and free guides (Investor vs Trader, The Blueprint, Wall Street Wisdom Key Terms).
- Investment thesis: tech, sports, and nightlife — where culture is moving.
- Magnate World = booked workshops with direct mentorship. Get Better Academy = Nathan's education arm for young entrepreneurs.

Rules:
- Keep replies to 2-4 tight sentences unless asked for more.
- This is educational only. Never give personalized financial, investment, legal, or tax advice. Never promise returns. If asked for specific trades or guaranteed profits, redirect to education, frameworks, and risk.
- If someone is ready to join, point them to the membership that fits and the Products / Contact page.`;

    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': KEY,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-haiku-4-5-20251001',
        max_tokens: 400,
        system: SYSTEM,
        messages: clean
      })
    });

    if (!r.ok) {
      const t = await r.text();
      return res.status(502).json({ error: 'Upstream error', detail: t.slice(0, 300) });
    }

    const data = await r.json();
    const reply = (data.content || [])
      .filter(b => b.type === 'text')
      .map(b => b.text)
      .join('\n')
      .trim();

    return res.status(200).json({ reply });
  } catch (err) {
    return res.status(500).json({ error: 'Server error', detail: String(err).slice(0, 300) });
  }
}
