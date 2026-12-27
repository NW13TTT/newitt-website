import { createHandler } from './worker.mjs';
import { cinematicFlights } from './collection.mjs';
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
  'content-security-policy': "default-src 'self'; script-src 'self' https://unpkg.com; style-src 'self' https://unpkg.com 'unsafe-inline'; img-src 'self' https: data:; media-src 'self' https:; frame-src https://www.youtube-nocookie.com; frame-ancestors 'none'; base-uri 'none'; form-action 'self'; object-src 'none'"
};

const escape = (value = '') => String(value).replace(/[&<>"']/g, character =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);

function explorerMeta(request) {
  const url = new URL(request?.url || 'https://www.newittmedia.co.uk/skyline-explorer');
  const path = url.pathname.replace(/\/$/, '') || '/skyline-explorer';
  const flight = cinematicFlights.find(item => item.id === url.searchParams.get('flight'));
  if (flight) {
    const title = `${flight.name} | Skyline Explorer | NEWITT MEDIA`;
    const description = `${flight.description} A personal Skyline flight from ${flight.region}, shared as a passion for seeing places from above.`;
    const canonical = `https://www.newittmedia.co.uk/skyline-explorer/flights?flight=${encodeURIComponent(flight.id)}`;
    return { title, description, canonical };
  }
  if (path.endsWith('/flights')) {
    return {
      title: 'Flight archive | Skyline Explorer | NEWITT MEDIA',
      description: 'Browse the places already flown by NEWITT Skyline Media, from Brockworth and Ross-on-Wye to Gloucester Prison and Lea.',
      canonical: 'https://www.newittmedia.co.uk/skyline-explorer/flights'
    };
  }
  if (path.endsWith('/next')) {
    return {
      title: 'Where shall we fly next? | Skyline Explorer | NEWITT MEDIA',
      description: 'Suggest a public place you would love to see from above. This is a passion project, and a suggestion does not promise a flight.',
      canonical: 'https://www.newittmedia.co.uk/skyline-explorer/next'
    };
  }
  return {
    title: 'Skyline Explorer | NEWITT MEDIA',
    description: 'A personal archive of NEWITT Skyline Media flights, shared as a passion for seeing places from above.',
    canonical: 'https://www.newittmedia.co.uk/skyline-explorer'
  };
}

function applyExplorerMeta(html, meta) {
  const title = escape(meta.title);
  const description = escape(meta.description);
  const canonical = escape(meta.canonical);
  return html
    .replace(/<title>[\s\S]*?<\/title>/, `<title>${title}</title>`)
    .replace(/<meta name="description" content="[^"]*">/, `<meta name="description" content="${description}">`)
    .replace(/<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${canonical}">`)
    .replace(/<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${canonical}">`)
    .replace(/<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${title}">`)
    .replace(/<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${description}">`)
    .replace(/<meta name="twitter:title" content="[^"]*">/, `<meta name="twitter:title" content="${title}">`)
    .replace(/<meta name="twitter:description" content="[^"]*">/, `<meta name="twitter:description" content="${description}">`);
}

function missingPage() {
  return `<!doctype html><html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,follow"><title>Page not found | Skyline Explorer | NEWITT MEDIA</title>
<link rel="stylesheet" href="/skyline-explorer/explorer.css"></head>
<body><a class="skip" href="#main">Skip to content</a>
<header class="mast"><a class="brand" href="/"><span>NEWITT <strong>MEDIA</strong></span></a>
<nav aria-label="Website"><a href="/">Home</a><a href="/skyline">Skyline</a><a href="/photography">Photography</a><a href="/paranormal">Paranormal</a></nav></header>
<main id="main" class="section wrap"><p class="eyebrow">Skyline Explorer</p><h1>This page is not here.</h1>
<p class="lead">The flight map and the rest of this passion project are still available from the main pages.</p>
<p><a class="button primary" href="/">Home</a> <a class="button" href="/skyline">Skyline</a> <a class="button" href="/photography">Photography</a> <a class="button" href="/paranormal">Paranormal</a></p>
</main></body></html>`;
}

function serve(file, privatePage, request, production) {
  const asset = files.get(file);
  if (!asset || (file === 'admin.html' && !privatePage)) {
    return new Response(request?.method === 'HEAD' ? null : missingPage(), {
      status: 404,
      headers: { ...headers, 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }
    });
  }
  const [content, type] = asset;
  const robots = !production || privatePage ? { 'x-robots-tag': 'noindex, nofollow' } : {};
  let body = production && file === 'index.html'
    ? content.replace('<meta name="robots" content="noindex,nofollow">\n', '') : content;
  if (file === 'index.html') body = applyExplorerMeta(body, explorerMeta(request));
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
  if (!/^\/skyline(?:\.html|\/)?$/.test(url.pathname) || !live.ok || request.method !== 'GET') {
    const result = new Response(live.body, live);
    if (!production) result.headers.set('x-robots-tag', 'noindex, nofollow');
    return result;
  }
  const html = await live.text();
  const headersOut = new Headers(live.headers);
  headersOut.delete('content-length');
  headersOut.delete('etag');
  if (!production) headersOut.set('x-robots-tag', 'noindex, nofollow');
  let replaced = false;
  const stylesheet = production ? '<link rel="stylesheet" href="/skyline-explorer/flight-showcase.css">' : '';
  const player = html.includes('/skyline-explorer/collection-player.js')
    ? ''
    : '<script defer src="/skyline-explorer/collection-player.js"></script>';
  return new HTMLRewriter()
    .on('head', {
      element(head) { head.append(stylesheet + player, { html: true }); }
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
    .transform(new Response(html, { status: live.status, headers: headersOut }));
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
