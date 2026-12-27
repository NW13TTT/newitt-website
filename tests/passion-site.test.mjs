import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const pages = ['index.html', 'about.html', 'skyline.html', 'photography.html', 'paranormal.html', 'contact.html', 'privacy.html'];

test('public pages use clean internal links and the about navigation', () => {
    for (const page of pages) {
        const html = read(page);
        assert.doesNotMatch(html, /href="[^"]+\.html/);
        assert.match(html, /href="\/about"/);
        assert.match(html, /favicon\.ico/);
        assert.match(html, /bundle-[a-z]+\.css/);
        assert.doesNotMatch(html, /href="\/services"/);
    }
});

test('contact emails stay within the approved addresses', () => {
    const allowed = new Set(['ian.newitt@gmail.com', 'n.skyline.media@gmail.com', 'nw13ttt@gmail.com']);
    const found = new Set();
    for (const page of [...pages, '.well-known/security.txt']) {
        const text = read(page);
        for (const match of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) found.add(match[0].toLowerCase());
        assert.match(text, /ian\.newitt@gmail\.com/);
    }
    assert.deepEqual([...found].sort(), [...allowed].sort());
    const contact = read('contact.html');
    assert.match(contact, /mailto:n\.skyline\.media@gmail\.com/);
    assert.match(contact, /mailto:nw13ttt@gmail\.com/);
    assert.match(contact, /Get in touch/);
    assert.doesNotMatch(contact, /data-quote-form|quote\.js/);
});

test('the site is framed as a passion and not as a hire business', () => {
    const home = read('index.html');
    assert.match(home, /new perspectives/);
    assert.match(home, /new horizons/);
    assert.match(home, /Get in touch/);
    assert.match(home, /data-embed-load="youtube"/);
    assert.match(home, /id="how-it-works"/);
    assert.match(home, /id="portfolio"/);
    assert.match(read('about.html'), /Gloucestershire skies and beyond/);
    assert.match(read('_redirects'), /\/services \/about 301/);
    for (const page of pages) {
        const html = read(page);
        assert.doesNotMatch(html, /for hire|Request a quote|LocalBusiness|CAA Operator ID|Available to hire|commission/i);
        assert.doesNotMatch(html, /trust-panel/);
    }
    assert.equal(existsSync(new URL('../public/services.html', import.meta.url)), false);
    assert.equal(existsSync(new URL('../public/quote.js', import.meta.url)), false);
    assert.match(home, /"@type": "Person"/);
});

test('sitemap and canonicals use the www clean URLs', () => {
    const sitemap = read('sitemap.xml');
    for (const path of ['/', '/about', '/skyline', '/photography', '/paranormal', '/contact', '/privacy', '/skyline-explorer', '/paranormal/case-files']) {
        assert.match(sitemap, new RegExp('https://www\\.newittmedia\\.co\\.uk' + path.replaceAll('/', '\\/') + '<'));
    }
    assert.doesNotMatch(sitemap, /\.html|\/services/);
    assert.match(read('index.html'), /rel="canonical"\s+href="https:\/\/www\.newittmedia\.co\.uk\/"/);
    assert.match(read('about.html'), /https:\/\/www\.newittmedia\.co\.uk\/about/);
});

test('third-party players wait for a click and optimised assets remain', () => {
    const skyline = read('skyline.html');
    assert.doesNotMatch(skyline, /tiktok\.com\/embed\.js/);
    assert.match(skyline, /data-embed-load="tiktok"/);
    assert.match(skyline, /data-embed-load="soundcloud"/);
    assert.equal(existsSync(new URL('../public/NEWITT_ANIMATED_SOCIAL_SECTION_BANNER_BUTTONS.html', import.meta.url)), false);
    assert.equal(existsSync(new URL('../public/media/brand/newitt-media-logo.webp', import.meta.url)), true);
    assert.equal(existsSync(new URL('../public/og-image.jpg', import.meta.url)), true);
    assert.equal(existsSync(new URL('../public/_headers', import.meta.url)), true);
});

function jpegSize(buffer) {
    let offset = 2;
    while (offset < buffer.length) {
        if (buffer[offset] !== 0xff) break;
        const marker = buffer[offset + 1];
        const length = buffer.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xc3) {
            return { height: buffer.readUInt16BE(offset + 5), width: buffer.readUInt16BE(offset + 7) };
        }
        offset += 2 + length;
    }
    throw new Error('JPEG size not found');
}

test('the share image is a 1200x630 passion card and pages stay free of hire wording', () => {
    const image = readFileSync(new URL('../public/og-image.jpg', import.meta.url));
    assert.deepEqual(jpegSize(image), { width: 1200, height: 630 });
    const scanned = [
        ...pages, '404.html', 'humans.txt', 'manifest.json',
        'skyline-explorer/index.html', 'skyline-explorer/flights.html', 'skyline-explorer/next.html',
        'paranormal/case-files/index.html', 'paranormal/case-files/gloucester-prison/index.html'
    ];
    for (const page of scanned) {
        const text = read(page);
        assert.doesNotMatch(text, /for hire|Request a quote|Available to hire|hireable|LocalBusiness/i);
        assert.doesNotMatch(text, /https:\/\/newittmedia\.co\.uk\//);
    }
    for (const page of pages) {
        assert.match(read(page), /https:\/\/www\.newittmedia\.co\.uk\//);
        assert.match(read(page), /og-image\.jpg/);
    }
    assert.match(read('privacy.html'), /twitter:card/);
    assert.match(read('humans.txt'), /https:\/\/www\.newittmedia\.co\.uk\//);
});

test('the homepage no longer downloads the hidden skyline background, and unused files stay unused', () => {
    for (const file of ['bundle-home.css', 'editorial.css', 'style.css']) {
        const css = read(file);
        assert.doesNotMatch(css, /background\.png/);
        assert.doesNotMatch(css, /world-skyline::before \{[^}]*Gloucester-prison-aerial-03/);
    }
    assert.equal(existsSync(new URL('../public/language.js', import.meta.url)), false);
    const skyline = read('skyline.html');
    assert.equal([...skyline.matchAll(/collection-player\.js/g)].length, 1);
    assert.match(skyline, /skyline-gallery\.js/);
    assert.doesNotMatch(skyline, /<script>\s*\(function/);
    assert.equal(existsSync(new URL('../public/skyline-gallery.js', import.meta.url)), true);
});

test('security headers, 404 handling and cache rules are in place', () => {
    const headers = read('_headers');
    for (const name of ['Strict-Transport-Security', 'X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Content-Security-Policy']) {
        assert.match(headers, new RegExp(name));
    }
    assert.match(headers, /youtube-nocookie\.com/);
    assert.match(headers, /w\.soundcloud\.com/);
    assert.match(headers, /tile\.openstreetmap\.org|img-src 'self' data: https:/);
    assert.match(headers, /static\.cloudflareinsights\.com/);
    assert.match(headers, /cloudflareinsights\.com/);
    assert.match(headers, /\/og-image\.jpg[\s\S]*! Cache-Control/);
    assert.doesNotMatch(headers, /\/media\/\*/);
    assert.doesNotMatch(headers, /\/icons\/\*/);
    const missing = read('404.html');
    assert.match(missing, /href="\/"/);
    assert.match(missing, /href="\/skyline"/);
    assert.match(missing, /href="\/photography"/);
    assert.match(missing, /href="\/paranormal"/);
    assert.match(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'), /404-page/);
    assert.match(read('_redirects'), /\/about\.html \/about 301/);
    assert.match(read('_redirects'), /\/about\/ \/about 301/);
    assert.match(read('_redirects'), /\/Skyline \/skyline 301/);
    assert.match(read('_redirects'), /\/Photography \/photography 301/);
    assert.match(read('_redirects'), /\/Paranormal \/paranormal 301/);
});

test('homepage image fallbacks use the resized photography WebPs', () => {
    const home = read('index.html');
    assert.doesNotMatch(home, /src="media\/skyline\/Gloucester-prison-aerial-0[123]\.webp"/);
    assert.match(home, /src="media\/photography\/gloucester-01-960\.webp"/);
    assert.match(home, /src="media\/photography\/gloucester-02-960\.webp"/);
    assert.match(home, /src="media\/photography\/gloucester-03-960\.webp"/);
    assert.match(home, /srcset="media\/photography\/gloucester-01-480\.webp 480w, media\/photography\/gloucester-01-960\.webp 960w, media\/photography\/gloucester-01-1440\.webp 1440w"/);
});

test('explorer and case files expose distinct passion metadata', () => {
    assert.match(read('skyline-explorer/index.html'), /<title>Skyline Explorer \| NEWITT MEDIA<\/title>/);
    assert.match(read('skyline-explorer/flights.html'), /Flight archive \| Skyline Explorer/);
    assert.match(read('skyline-explorer/next.html'), /Where shall we fly next\?/);
    assert.match(read('skyline-explorer/index.html'), /twitter:card/);
    assert.match(read('paranormal/case-files/index.html'), /name="description"/);
    assert.match(read('paranormal/case-files/index.html'), /rel="canonical"/);
    assert.match(read('paranormal/case-files/index.html'), /og:title/);
    assert.match(read('paranormal/case-files/gloucester-prison/index.html'), /name="description"/);
    assert.match(read('paranormal/case-files/gloucester-prison/index.html'), /twitter:card/);
    const explorer = readFileSync(new URL('../explorer/preview.mjs', import.meta.url), 'utf8');
    assert.match(explorer, /collection-player\.js'\)/);
    assert.match(explorer, /flight\.name/);
    const cases = readFileSync(new URL('../case-files/render.mjs', import.meta.url), 'utf8');
    assert.match(cases, /name="description"/);
    assert.match(cases, /twitter:card/);
});
