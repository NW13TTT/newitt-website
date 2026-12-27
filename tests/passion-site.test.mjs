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
    assert.match(contact, /Get in contact/);
    assert.match(contact, /id="contact-form"/);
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
