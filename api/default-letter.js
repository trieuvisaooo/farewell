const { KEYS, cleanText, getJson, json, readBody, requireAdmin, setJson } = require('./_lib');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      if (!requireAdmin(req, res)) return;
      return json(res, 200, { ok: true, message: await getJson(KEYS.defaultLetter, '') });
    }

    if (req.method === 'POST') {
      if (!requireAdmin(req, res)) return;
      const message = cleanText(readBody(req).message, 5000);
      if (!message) {
        return json(res, 400, { ok: false, error: 'Default letter is required' });
      }
      await setJson(KEYS.defaultLetter, message);
      return json(res, 200, { ok: true, message });
    }

    res.setHeader('Allow', 'GET, POST');
    return json(res, 405, { ok: false });
  } catch (error) {
    return json(res, 500, { ok: false, error: error.message });
  }
};
