const { KEYS, cleanText, getJson, json, readBody, requireAdmin, setJson } = require('./_lib');

module.exports = async function handler(req, res) {
  try {
    if (req.method === 'GET') {
      if (!requireAdmin(req, res)) return;
      return json(res, 200, { ok: true, guests: await getJson(KEYS.guests, []) });
    }

    if (req.method === 'POST') {
      const body = readBody(req);
      const name = cleanText(body.name, 120);
      const message = cleanText(body.message, 2000);
      if (!name || !message) {
        return json(res, 400, { ok: false, error: 'Name and message are required' });
      }

      const guests = await getJson(KEYS.guests, []);
      const guest = {
        id: Date.now(),
        name,
        message,
        created_at: new Date().toISOString()
      };
      guests.unshift(guest);
      await setJson(KEYS.guests, guests);
      return json(res, 200, { ok: true, guest });
    }

    if (req.method === 'DELETE') {
      if (!requireAdmin(req, res)) return;
      const { id } = readBody(req);
      const guests = await getJson(KEYS.guests, []);
      const next = guests.filter(guest => String(guest.id) !== String(id));
      await setJson(KEYS.guests, next);
      return json(res, 200, { ok: true, guests: next });
    }

    res.setHeader('Allow', 'GET, POST, DELETE');
    return json(res, 405, { ok: false });
  } catch (error) {
    return json(res, 500, { ok: false, error: error.message });
  }
};
