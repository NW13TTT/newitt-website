export const AREAS = ['Skyline', 'Paranormal', 'Photography', 'Other'];

export const LIMITS = {
  nameMin: 1,
  nameMax: 80,
  emailMax: 254,
  messageMin: 10,
  messageMax: 4000,
  minFillMs: 3000,
  maxFillMs: 2 * 60 * 60 * 1000,
  rateWindowMs: 15 * 60 * 1000,
  rateMax: 5,
};

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
    },
  });
}

export function cleanText(value) {
  return String(value ?? '')
    .replace(/\u0000/g, '')
    .replace(/\r\n/g, '\n')
    .trim();
}

export function validateContact(input) {
  const name = cleanText(input.name).replace(/\s+/g, ' ');
  const email = cleanText(input.email).toLowerCase();
  const area = cleanText(input.area);
  const message = cleanText(input.message);
  const honeypot = cleanText(input.company);
  const errors = {};

  if (honeypot) errors.form = 'Please try sending that again.';
  if (name.length < LIMITS.nameMin) errors.name = 'Please add your name.';
  else if (name.length > LIMITS.nameMax) errors.name = `Please keep your name to ${LIMITS.nameMax} characters.`;

  if (!email) errors.email = 'Please add your email.';
  else if (email.length > LIMITS.emailMax || !EMAIL_PATTERN.test(email)) {
    errors.email = 'Please use a valid email address.';
  }

  if (!AREAS.includes(area)) errors.area = 'Please choose Skyline, Paranormal, Photography or Other.';

  if (message.length < LIMITS.messageMin) {
    errors.message = `Please write a little more — at least ${LIMITS.messageMin} characters.`;
  } else if (message.length > LIMITS.messageMax) {
    errors.message = `Please keep your message to ${LIMITS.messageMax} characters.`;
  }

  return {
    ok: Object.keys(errors).length === 0,
    honeypot: Boolean(honeypot),
    errors,
    value: { name, email, area, message },
  };
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

export async function hashIp(ip) {
  const data = new TextEncoder().encode(`newitt-contact:${ip || 'unknown'}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, '0')).join('');
}

export function publicError(message, status = 400, extra = {}) {
  return json({ ok: false, error: message, ...extra }, status);
}
