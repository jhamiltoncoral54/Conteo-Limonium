// Base central de conteos (Vercel + Upstash Redis / Vercel KV).
// Variables de entorno: KV_REST_API_URL y KV_REST_API_TOKEN (o UPSTASH_REDIS_REST_URL / _TOKEN).
const KEY = 'conteos';
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOK = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

async function cmd(c) {
  const r = await fetch(URL_, { method: 'POST', headers: { Authorization: 'Bearer ' + TOK }, body: JSON.stringify(c) });
  const j = await r.json();
  if (j.error) throw new Error(j.error);
  return j.result;
}
const num = (v) => (typeof v === 'number' && isFinite(v) ? v : undefined);
const str = (v, n = 40) => (typeof v === 'string' ? v.slice(0, n) : undefined);
function clean(r) {
  if (!r || typeof r !== 'object') return null;
  const o = {
    id: str(r.id), ts: num(r.ts), bl: str(r.bl), nv: str(r.nv), cm: str(r.cm), vr: str(r.vr), v: str(r.v),
    f: str(r.f, 10), p: num(r.p), t: num(r.t), b: str(r.b, 1), ms: num(r.ms), np: num(r.np), pl: num(r.pl),
    fac: num(r.fac), gc: num(r.gc), ld: str(r.ld, 2),
  };
  if (!o.id || !o.bl || !/^\d{4}-\d{2}-\d{2}$/.test(o.f || '') || !(o.p >= 0 && o.p <= 5) || !(o.t > 0)) return null;
  return o;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  if (!URL_ || !TOK) return res.status(503).json({ error: 'Base de datos no configurada en Vercel' });
  try {
    if (req.method === 'GET') {
      const a = (await cmd(['HVALS', KEY])) || [];
      const rows = a.map((s) => { try { return JSON.parse(s); } catch (e) { return null; } }).filter(Boolean);
      return res.status(200).json({ rows });
    }
    if (req.method === 'POST') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      const rows = (Array.isArray(body.rows) ? body.rows : []).slice(0, 50).map(clean).filter(Boolean);
      if (!rows.length) return res.status(400).json({ error: 'Sin registros válidos' });
      const c = ['HSET', KEY];
      rows.forEach((r) => c.push(r.id, JSON.stringify(r)));
      await cmd(c);
      return res.status(200).json({ ok: rows.length });
    }
    if (req.method === 'DELETE') {
      const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
      let ids = Array.isArray(body.ids) ? body.ids : [];
      if (req.query && req.query.id) ids.push(req.query.id);
      ids = ids.map((x) => String(x).slice(0, 40)).filter(Boolean).slice(0, 5000);
      if (!ids.length) return res.status(400).json({ error: 'Falta id' });
      for (let i = 0; i < ids.length; i += 500) await cmd(['HDEL', KEY, ...ids.slice(i, i + 500)]);
      return res.status(200).json({ ok: ids.length });
    }
    res.setHeader('Allow', 'GET, POST, DELETE');
    return res.status(405).json({ error: 'Método no permitido' });
  } catch (e) {
    return res.status(500).json({ error: String(e.message || e) });
  }
};
