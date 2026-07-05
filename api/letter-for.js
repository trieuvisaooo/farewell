const { KEYS, cleanText, getJson, json } = require('./_lib');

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
    if (req.method !== 'GET') {
      res.setHeader('Allow', 'GET');
      return json(res, 405, { ok: false });
    }

    const name = cleanText(req.query?.name, 160);
    const normName = normalizeName(name);
    const letters = await getJson(KEYS.personal, []);
    const found = letters.find(letter => normalizeName(letter.recipient_name) === normName);
    if (found) {
      return json(res, 200, { ok: true, letter: found });
    }

    const defaultLetter = await getJson(KEYS.defaultLetter, '');
    return json(res, 200, {
      ok: true,
      letter: defaultLetter ? {
        recipient_name: name,
        message: defaultLetter,
        is_default: true
      } : null
    });
  } catch (error) {
    return json(res, 500, { ok: false, error: error.message });
  }
};
