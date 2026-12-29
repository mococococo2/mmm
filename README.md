# Magnate Ventures — Website

Custom multi-page static site replacing the Squarespace build. Zero build step, near-zero dependencies (Google Fonts only).

## Pages
| File | Page |
|---|---|
| `index.html` | Home — hero, vision, ecosystem, thesis, membership preview, testimonials |
| `products.html` | Memberships (Core / Inner Circle) + digital toolkits |
| `magnate-ai.html` | Magnate AI — interactive assistant |
| `meet-nathan.html` | Founder story |
| `preview.html` | **Public sales preview** — WebGL throughout, all modules, plus working tools: an accurate **options payoff visualizer** (long call/put, covered call, CSP, bull spread), **LEAP-vs-shares** capital model, position sizer, live ticker, journal & live-chat showcases, value stack, pricing, CTAs. |
| `magnate-world.html` | **Member platform** — Dashboard (with daily quote), Learn, **Mindset** (daily quote, cognitive-bias edge of the day, pre-trade check-in, reading list), Markets, Practice, Options & LEAPS, Resources, **Fitness** (meal log, written workouts, progress tracker), options-aware Journal, Community, Live Chat, Magnate AI, Live Sessions. WebGL throughout, real live crypto ticker, localStorage state. Self-contained. |
| `contact.html` | Contact |
| `styles.css` / `script.js` | Shared system |
| `api/chat.js` | Optional Magnate AI serverless function |

## Deploy

**Static only (GitHub Pages / Netlify / any host)**
Upload the folder. The Magnate AI chat works immediately using a built-in curated fallback — no key needed.

**With live Magnate AI (Vercel)**
1. Push the folder to a repo, import into Vercel (no framework / "Other").
2. Add environment variable `ANTHROPIC_API_KEY`.
3. Deploy. `api/chat.js` runs as a serverless function and the chat goes fully live (Claude Haiku). If it's ever unavailable the site auto-falls back to the curated responses.

## Notes
- **Identity:** black + red (`#E11D2A`), Anton display / Archivo body / DM Mono labels. Change once in `:root` (top of `styles.css`, mirrored in each page's inlined `<style>`).
- **Imagery:** the real logo and Nathan / Wall Street photo are embedded directly in the pages (data URIs) and also stored full-res in `/img`. Fully self-contained — real imagery shows everywhere, including offline. No Squarespace dependency.
- **Live tickers:** real crypto prices stream client-side from Coinbase's public API (no key, CORS-safe) on the homepage, the preview page, and inside the platform. Session % is measured from when the page opens; if the API is unreachable the bar falls back gracefully. Equity names in the platform are a labeled educational simulation.
- Forms are front-end demos — wire to Formspree, your email, or a CRM endpoint when ready.
- All copy, pricing, testimonials, and social links carried over from magnatevc.com.
- Educational disclaimer included site-wide in the footer.

## Backend (Magnate World + Admin)
Serverless on Vercel: `api/auth.js` (member signup/login), `api/data.js` (chat, community, announcements, sessions, members, contact inbox), `api/admin.js` (admin login), `api/chat.js` (Magnate AI).
Storage: Upstash Redis (Vercel Marketplace → Upstash Redis, adds `KV_REST_API_URL` / `KV_REST_API_TOKEN`).

Env vars: `ADMIN_PASSWORD`, `ADMIN_SECRET` (long random), `KV_REST_API_URL`, `KV_REST_API_TOKEN`, optional `MEMBER_CODE` (signup requires it), `ANTHROPIC_API_KEY`.
Without the DB the portal falls back to a local demo mode. Admin: `/admin.html` (noindex).
Tiers: Core Access / Inner Circle (Inner Circle unlocks Magnate AI). Billing is not automated — set tier/suspend in admin until Stripe is wired.
