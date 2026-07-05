const { adminToken, cookieHeader, json, readBody } = require('./_lib');

module.exports = async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return json(res, 405, { ok: false });
  }

  const adminPin = process.env.ADMIN_PIN;
  if (!adminPin) {
    return json(res, 500, { ok: false, error: 'ADMIN_PIN is not configured' });
  }

  const body = readBody(req);
  const ok = body?.pin === adminPin;
  if (ok) {
    res.setHeader('Set-Cookie', cookieHeader(adminToken()));
  }

  return json(res, ok ? 200 : 401, { ok });
};
