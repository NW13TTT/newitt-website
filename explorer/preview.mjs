import { createHandler } from './worker.mjs';
import page from './public/index.html';
import admin from './public/admin.html';
import styles from './public/explorer.css';
import showcaseStyles from './public/flight-showcase.css';
import explorer from './public/explorer.js';
import collectionPlayer from './public/collection-player.js';
import moderation from './public/admin.js';
import skylineLinks from './public/skyline-links.html';
import greenAcres from './public/media/green-acres.webp';
import brockworth from './public/media/brockworth.webp';
import ancientRamInn from './public/media/ancient-ram-inn.webp';

import { collectionThumbnails } from './collection-thumbnails.mjs';

const files = new Map([
  ...collectionThumbnails,
  ['collection-player.js', [collectionPlayer, 'text/javascript; charset=utf-8']],
  ['index.html', [page, 'text/html; charset=utf-8']],
  ['admin.html', [admin, 'text/html; charset=utf-8']],
  ['explorer.css', [styles, 'text/css; charset=utf-8']],
  ['flight-showcase.css', [showcaseStyles, 'text/css; charset=utf-8']],
  ['explorer.js', [explorer, 'text/javascript; charset=utf-8']],
  ['admin.js', [moderation, 'text/javascript; charset=utf-8']],
  ['media/green-acres.webp', [greenAcres, 'image/webp']],
  ['media/brockworth.webp', [brockworth, 'image/webp']],
  ['media/ancient-ram-inn.webp', [ancientRamInn, 'image/webp']]
]);
const headers = {
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'strict-origin-when-cross-origin',
  'content-security-policy': "default-src 'self'; script-src 'self' https://unpkg.com https://static.cloudflareinsights.com; connect-src 'self' https://cloudflareinsights.com; style-src 'self' https://unpkg.com 'unsafe-inline'; img-src 'self' https: data:; media-src 'self' https:; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'"
};

function serve(file, privatePage, request, production) {
  const asset = files.get(file);
  if (!asset || (file === 'admin.html' && !privatePage)) return new Response('Not found', { status: 404, headers });
  const [content, type] = asset;
  const robots = !production || privatePage ? { 'x-robots-tag': 'noindex, nofollow' } : {};
  const body = production && file === 'index.html'
    ? content.replace('<meta name="robots" content="noindex,nofollow">\n', '') : content;
  return new Response(request?.method === 'HEAD' ? null : body, {
    headers: { ...headers, ...robots, 'content-type': type, 'cache-control': privatePage ? 'no-store' : 'public, max-age=300' }
  });
}

async function approvedSite(request, env, production) {
  if (!['GET', 'HEAD'].includes(request.method)) return new Response('Method not allowed', { status: 405 });
  const url = new URL(request.url);
  const origin = new URL('https://www.newittmedia.co.uk');
  origin.pathname = url.pathname;
  origin.search = url.search;
  const outgoing = new Headers();
  if (request.headers.get('Range')) outgoing.set('Range', request.headers.get('Range'));
  const upstream = new Request(origin, { method: request.method, headers: outgoing, redirect: 'manual' });
  const live = production ? await env.SITE.fetch(upstream) : await fetch(upstream);
  const result = new Response(live.body, live);
  if (!production) result.headers.set('x-robots-tag', 'noindex, nofollow');
  if (!/^\/skyline(?:\.html|\/)?$/.test(url.pathname) || !live.ok || request.method !== 'GET') return result;
  result.headers.delete('content-length');
  result.headers.delete('etag');
  let replaced = false;
  const stylesheet = production ? '<link rel="stylesheet" href="/skyline-explorer/flight-showcase.css">' : '';
  return new HTMLRewriter()
    .on('head', {
      element(head) { head.append(stylesheet + '<script defer src="/skyline-explorer/collection-player.js"></script>', { html: true }); }
    })
    .on('#explore-flights, section[aria-label="Skyline Explorer"]', {
      element(section) {
        replaced = true;
        section.replace(skylineLinks.trimEnd(), { html: true });
      }
    })
    .on('#skyline-films', {
      element(section) {
        if (production && !replaced) section.before(skylineLinks.trimEnd(), { html: true });
      }
    })
    .transform(result);
}

export function siteEntry(production) {
  const handle = createHandler(
    (file, privatePage, request) => serve(file, privatePage, request, production),
    (request, env) => approvedSite(request, env, production)
  );
  return {
    fetch(request, env, ctx) {
      const url = new URL(request.url);
      if (production && url.hostname === 'newittmedia.co.uk' &&
          /^\/skyline(?:\.html|\/)?$|^\/skyline-explorer(?:\/|$)/.test(url.pathname)) {
        url.hostname = 'www.newittmedia.co.uk';
        return Response.redirect(url, 308);
      }
      return handle(request, env, ctx);
    }
  };
}

export default siteEntry(false);
