import {
  LIMITS,
  hashIp,
  json,
  publicError,
  validateContact,
  escapeHtml,
} from './contact.mjs';

const ALLOWED_HOSTS = new Set([
  'newittmedia.co.uk',
  'www.newittmedia.co.uk',
  'localhost',
  '127.0.0.1',
]);

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === '/api/contact/start' && request.method === 'GET') {
      return startForm(env);
    }

    if (url.pathname === '/api/contact' && request.method === 'POST') {
      return submitForm(request, env);
    }

    if (url.pathname.startsWith('/api/')) {
      return publicError('That path is not available.', 404);
    }

    return env.ASSETS.fetch(request);
  },
};

async function startForm(env) {
  const token = crypto.randomUUID();
  const issuedAt = Date.now();
  await env.DB.prepare(
    'INSERT INTO contact_form_starts (token, issued_at, used_at) VALUES (?, ?, NULL)',
  ).bind(token, issuedAt).run();

  await env.DB.prepare(
    'DELETE FROM contact_form_starts WHERE issued_at < ?',
  ).bind(issuedAt - LIMITS.maxFillMs).run();

  return json({
    ok: true,
    token,
    turnstileSiteKey: env.TURNSTILE_SECRET ? env.TURNSTILE_SITE_KEY || null : null,
  });
}

async function submitForm(request, env) {
  let payload;
  try {
    payload = await request.json();
  } catch {
    return publicError('Please send the form again.');
  }

  const checked = validateContact(payload || {});
  if (checked.honeypot) {
    return json({ ok: true, thanks: true });
  }
  if (!checked.ok) {
    return publicError('Please check the highlighted fields.', 400, { fields: checked.errors });
  }

  const ip = request.headers.get('CF-Connecting-IP') || '';
  const ipHash = await hashIp(ip);
  const limited = await hitRateLimit(env, ipHash);
  if (limited) {
    return publicError('Please wait a little while before sending another message.', 429);
  }

  const token = String(payload.token || '');
  const timing = await consumeStartToken(env, token);
  if (!timing.ok) {
    return publicError(timing.error, 400);
  }

  if (env.TURNSTILE_SECRET) {
    const turnstileOk = await verifyTurnstile(request, env, payload.turnstileToken);
    if (!turnstileOk) {
      return publicError('Please complete the check that you are a person, then try again.', 400);
    }
  }

  const id = crypto.randomUUID();
  const createdAt = new Date().toISOString();
  const userAgent = (request.headers.get('User-Agent') || '').slice(0, 240);

  try {
    await env.DB.prepare(
      `INSERT INTO contact_messages
        (id, created_at, name, email, area, message, email_status, email_error, ip_hash, user_agent)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', NULL, ?, ?)`,
    ).bind(
      id,
      createdAt,
      checked.value.name,
      checked.value.email,
      checked.value.area,
      checked.value.message,
      ipHash,
      userAgent,
    ).run();
  } catch (error) {
    console.error(JSON.stringify({ event: 'contact_store_failed', error: String(error) }));
    return publicError('The message could not be saved just now. Please try again, or write to ian.newitt@gmail.com.', 500);
  }

  const emailResult = await sendContactEmail(env, checked.value, id);
  try {
    await env.DB.prepare(
      'UPDATE contact_messages SET email_status = ?, email_error = ? WHERE id = ?',
    ).bind(emailResult.status, emailResult.error, id).run();
  } catch (error) {
    console.error(JSON.stringify({ event: 'contact_email_status_failed', id, error: String(error) }));
  }

  if (emailResult.status !== 'sent') {
    console.error(JSON.stringify({
      event: 'contact_email_failed',
      id,
      error: emailResult.error,
    }));
  } else {
    console.log(JSON.stringify({
      event: 'contact_email_sent',
      id,
      messageId: emailResult.messageId || null,
    }));
  }

  return json({
    ok: true,
    thanks: true,
  });
}

async function consumeStartToken(env, token) {
  if (!/^[0-9a-f-]{36}$/i.test(token)) {
    return { ok: false, error: 'Please refresh the page and try again.' };
  }

  const row = await env.DB.prepare(
    'SELECT token, issued_at, used_at FROM contact_form_starts WHERE token = ?',
  ).bind(token).first();

  if (!row || row.used_at) {
    return { ok: false, error: 'Please refresh the page and try again.' };
  }

  const age = Date.now() - Number(row.issued_at);
  if (age < LIMITS.minFillMs) {
    return { ok: false, error: 'Please take a moment before sending, then try again.' };
  }
  if (age > LIMITS.maxFillMs) {
    return { ok: false, error: 'This form has expired. Please refresh the page and try again.' };
  }

  await env.DB.prepare(
    'UPDATE contact_form_starts SET used_at = ? WHERE token = ? AND used_at IS NULL',
  ).bind(Date.now(), token).run();

  return { ok: true };
}

async function hitRateLimit(env, ipHash) {
  const now = Date.now();
  const row = await env.DB.prepare(
    'SELECT window_start, count FROM contact_rate_limits WHERE ip_hash = ?',
  ).bind(ipHash).first();

  if (!row || now - Number(row.window_start) > LIMITS.rateWindowMs) {
    await env.DB.prepare(
      `INSERT INTO contact_rate_limits (ip_hash, window_start, count)
       VALUES (?, ?, 1)
       ON CONFLICT(ip_hash) DO UPDATE SET window_start = excluded.window_start, count = 1`,
    ).bind(ipHash, now).run();
    return false;
  }

  if (Number(row.count) >= LIMITS.rateMax) return true;

  await env.DB.prepare(
    'UPDATE contact_rate_limits SET count = count + 1 WHERE ip_hash = ?',
  ).bind(ipHash).run();
  return false;
}

async function verifyTurnstile(request, env, token) {
  if (typeof token !== 'string' || token.length === 0 || token.length > 2048) return false;

  const body = new URLSearchParams({
    secret: env.TURNSTILE_SECRET,
    response: token,
  });
  const ip = request.headers.get('CF-Connecting-IP');
  if (ip) body.set('remoteip', ip);

  let result;
  try {
    const response = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body,
    });
    if (!response.ok) return false;
    result = await response.json();
  } catch (error) {
    console.error(JSON.stringify({ event: 'turnstile_verify_failed', error: String(error) }));
    return false;
  }

  const hostname = String(result.hostname || '');
  const hostOk = ALLOWED_HOSTS.has(hostname) || hostname.endsWith('.ian-newitt.workers.dev') || hostname.endsWith('.workers.dev');
  return result.success === true && hostOk;
}

async function sendContactEmail(env, value, id) {
  if (!env.EMAIL) {
    return { status: 'failed', error: 'Email binding is not configured.' };
  }

  const subject = `Website enquiry: ${value.area} from ${value.name}`.replace(/[\r\n]+/g, ' ');
  const text = [
    `A new message arrived from the NEWITT Media website.`,
    ``,
    `Name: ${value.name}`,
    `Email: ${value.email}`,
    `Area: ${value.area}`,
    `Reference: ${id}`,
    ``,
    value.message,
  ].join('\n');
  const html = `
    <p>A new message arrived from the NEWITT Media website.</p>
    <p><strong>Name:</strong> ${escapeHtml(value.name)}<br>
    <strong>Email:</strong> ${escapeHtml(value.email)}<br>
    <strong>Area:</strong> ${escapeHtml(value.area)}<br>
    <strong>Reference:</strong> ${escapeHtml(id)}</p>
    <p>${escapeHtml(value.message).replaceAll('\n', '<br>')}</p>
  `;

  try {
    const response = await env.EMAIL.send({
      to: env.CONTACT_TO || 'ian.newitt@gmail.com',
      from: { email: env.CONTACT_FROM || 'hello@newittmedia.co.uk', name: 'NEWITT Media' },
      replyTo: { email: value.email, name: value.name },
      subject,
      text,
      html,
    });
    return { status: 'sent', error: null, messageId: response?.messageId || null };
  } catch (error) {
    return { status: 'failed', error: String(error?.message || error) };
  }
}
