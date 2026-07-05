const crypto = require('crypto');

const COOKIE_NAME = 'farewell_admin';
const KEYS = {
  guests: 'farewell:guests',
  personal: 'farewell:personal',
  defaultLetter: 'farewell:default-letter'
};

function json(res, status, payload) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(status).json(payload);
}

function readBody(req) {
  if (!req.body) return {};
  if (typeof req.body === 'object') return req.body;
  try {
    return JSON.parse(req.body);
  } catch {
    return {};
  }
}

function adminToken() {
  const pin = process.env.ADMIN_PIN;
  if (!pin) return '';
  return crypto.createHmac('sha256', pin).update('farewell-admin').digest('hex');
}

function cookieHeader(token) {
  const secure = process.env.NODE_ENV === 'production' ? '; Secure' : '';
  return `${COOKIE_NAME}=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=86400${secure}`;
}

function hasAdmin(req) {
  const cookie = req.headers.cookie || '';
  return cookie.split(';').some(part => {
    const [name, value] = part.trim().split('=');
    return name === COOKIE_NAME && value === adminToken();
  });
}

function requireAdmin(req, res) {
  if (hasAdmin(req)) return true;
  json(res, 401, { ok: false, error: 'Unauthorized' });
  return false;
}

async function kvCommand(command) {
  const url = process.env.KV_REST_API_URL;
  const token = process.env.KV_REST_API_TOKEN;
  if (!url || !token) {
    throw new Error('KV_REST_API_URL and KV_REST_API_TOKEN are required');
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(command)
  });

  const payload = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(payload.error || `KV request failed with ${response.status}`);
  }
  return payload.result;
}

async function getJson(key, fallback) {
  const raw = await kvCommand(['GET', key]);
  if (!raw) return fallback;
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

async function setJson(key, value) {
  await kvCommand(['SET', key, JSON.stringify(value)]);
  return value;
}

function cleanText(value, max = 2000) {
  return String(value || '').trim().slice(0, max);
}

module.exports = {
  KEYS,
  adminToken,
  cleanText,
  cookieHeader,
  getJson,
  hasAdmin,
  json,
  readBody,
  requireAdmin,
  setJson
};
