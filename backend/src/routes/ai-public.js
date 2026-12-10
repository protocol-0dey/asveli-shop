'use strict';
// Public AI endpoints for the asveli.com storefront (theme snippets ai-search / support-chat). Logic + cost caps: services/ai-public.js.
const express = require('express');
const rateLimit = require('express-rate-limit');
const cfg = require('../config');
const ai = require('../services/ai-public');

const router = express.Router();
const burst = rateLimit({ windowMs: 60 * 1000, limit: Number(process.env.AI_PUBLIC_PER_MIN) || 12, standardHeaders: true, legacyHeaders: false, message: { error: 'too_many_requests' } });

// only the shop's own pages may call these from a browser (STORE_ORIGINS, e.g. https://asveli.com)
const allowed = o => !!o && cfg.storeOrigins.includes(o);
function cors(req, res, next) {
  const o = req.headers.origin;
  if (allowed(o)) { res.set('Access-Control-Allow-Origin', o); res.set('Vary', 'Origin'); }
  res.set('Access-Control-Allow-Methods', 'GET, POST, OPTIONS').set('Access-Control-Allow-Headers', 'Content-Type').set('Access-Control-Max-Age', '600').set('Cache-Control', 'no-store');
  if (req.method === 'OPTIONS') return res.status(204).end();
  next();
}
const originOnly = (req, res, next) => (allowed(req.headers.origin) ? next() : res.status(403).json({ error: 'forbidden_origin' }));
const wrap = fn => (req, res, next) => Promise.resolve(fn(req, res)).catch(next);

router.use('/api/ai', cors);
router.get('/api/ai/status', (_req, res) => res.json(ai.status()));
router.post('/api/ai/search', originOnly, burst, wrap(async (req, res) => {
  const b = req.body || {};
  if (typeof b.q !== 'string') return res.status(422).json({ error: 'invalid' });
  res.json(await ai.search({ q: b.q, lang: typeof b.lang === 'string' ? b.lang.slice(0, 2).toLowerCase() : '', ip: req.ip }));
}));
router.post('/api/ai/support', originOnly, burst, wrap(async (req, res) => {
  const r = await ai.chat({ messages: (req.body || {}).messages, ip: req.ip });
  if (r.error) return res.status(422).json(r);
  res.json(r);
}));

setInterval(() => { try { ai.prune(); } catch { /* next time */ } }, 12 * 36e5).unref();
module.exports = router;
