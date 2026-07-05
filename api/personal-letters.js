const { KEYS, cleanText, getJson, json, readBody, requireAdmin, setJson } = require('./_lib');

function normalizeName(value) {
  return String(value || '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .replace(/\s+/g, ' ');
}

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      if (!requireAdmin(req, res)) return;
      return json(res, 200, { ok: true, letters: await getJson(KEYS.personal, []) });
    }

    if (req.method === 'POST') {
      if (!requireAdmin(req, res)) return;
      const body = readBody(req);
      const name = cleanText(body.recipient_name, 160);
      const message = cleanText(body.message, 5000);
      if (!name || !message) {
        return json(res, 400, { ok: false, error: 'Name and message are required' });
      }

      const letters = await getJson(KEYS.personal, []);
      let next;
      if (body.id) {
        next = letters.map(letter => String(letter.id) === String(body.id)
          ? { ...letter, recipient_name: name, message }
          : letter);
      } else {
        const norm = normalizeName(name);
        next = letters.filter(letter => normalizeName(letter.recipient_name) !== norm);
        next.unshift({
          id: Date.now(),
          recipient_name: name,
          message,
          created_at: new Date().toISOString()
        });
      }
      await setJson(KEYS.personal, next);
      return json(res, 200, { ok: true, letters: next });
    }

    if (req.method === 'PUT') {
      if (!requireAdmin(req, res)) return;
      const letters = Array.isArray(readBody(req).letters) ? readBody(req).letters : [];
      await setJson(KEYS.personal, letters);
      return json(res, 200, { ok: true, letters });
    }

    if (req.method === 'DELETE') {
      if (!requireAdmin(req, res)) return;
      const { id } = readBody(req);
      const letters = await getJson(KEYS.personal, []);
      const next = letters.filter(letter => String(letter.id) !== String(id));
      await setJson(KEYS.personal, next);
      return json(res, 200, { ok: true, letters: next });
    }

    res.setHeader('Allow', 'GET, POST, PUT, DELETE');
    return json(res, 405, { ok: false });
  } catch (error) {
    return json(res, 500, { ok: false, error: error.message });
  }
};
