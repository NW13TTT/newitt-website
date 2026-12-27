import { readFileSync, existsSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';

const read = path => readFileSync(new URL('../public/' + path, import.meta.url), 'utf8');
const pages = ['index.html', 'services.html', 'skyline.html', 'photography.html', 'paranormal.html', 'contact.html', 'privacy.html'];

test('public pages use clean internal links and the hire navigation', () => {
    for (const page of pages) {
        const html = read(page);
        assert.doesNotMatch(html, /href="[^"]+\.html/);
        assert.match(html, /href="\/services"/);
        assert.match(html, /favicon\.ico/);
        assert.match(html, /bundle-[a-z]+\.css/);
    }
});

test('business contact email is consistent and only the approved addresses remain', () => {
    const allowed = new Set(['ian.newitt@gmail.com', 'n.skyline.media@gmail.com', 'nw13ttt@gmail.com']);
    const found = new Set();
    for (const page of [...pages, 'quote.js', '.well-known/security.txt']) {
        const text = read(page);
        for (const match of text.matchAll(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g)) found.add(match[0].toLowerCase());
        assert.match(text, /ian\.newitt@gmail\.com/);
    }
    assert.deepEqual([...found].sort(), [...allowed].sort());
    const contact = read('contact.html');
    assert.match(contact, /mailto:n\.skyline\.media@gmail\.com/);
    assert.match(contact, /mailto:nw13ttt@gmail\.com/);
    assert.match(contact, /data-quote-form/);
    assert.match(read('quote.js'), /ian\.newitt@gmail\.com/);
});

test('homepage, skyline and services offer a quote request', () => {
    for (const page of ['index.html', 'skyline.html', 'services.html', 'contact.html']) {
        assert.match(read(page), /Request a quote/);
    }
    assert.match(read('index.html'), /Gloucestershire and surrounding areas/);
    assert.match(read('index.html'), /View work/);
    assert.match(read('index.html'), /data-embed-load="youtube"/);
    assert.match(read('index.html'), /id="how-it-works"/);
    assert.match(read('index.html'), /id="portfolio"/);
    assert.match(read('services.html'), /Property and estate/);
    assert.match(read('services.html'), /FPV/);
    assert.doesNotMatch(read('index.html'), /youtube-nocookie\.com\/embed/);
});

test('unfinished photography copy and invented trust claims stay out of the visible page', () => {
    const photography = read('photography.html');
    assert.doesNotMatch(photography, /gallery is growing|being developed/i);
    for (const page of ['index.html', 'services.html', 'contact.html']) {
        const html = read(page);
        assert.match(html, /TODO: Ian to supply CAA Operator ID/);
        assert.match(html, /<section class="trust-panel" hidden/);
    }
});

test('sitemap and canonicals use the www clean URLs', () => {
    const sitemap = read('sitemap.xml');
    for (const path of ['/', '/services', '/skyline', '/photography', '/paranormal', '/contact', '/privacy', '/skyline-explorer', '/paranormal/case-files']) {
        assert.match(sitemap, new RegExp('https://www\\.newittmedia\\.co\\.uk' + path.replaceAll('/', '\\/') + '<'));
    }
    assert.doesNotMatch(sitemap, /\.html/);
    assert.match(read('index.html'), /rel="canonical"\s+href="https:\/\/www\.newittmedia\.co\.uk\/"/);
    assert.match(read('skyline.html'), /https:\/\/www\.newittmedia\.co\.uk\/skyline/);
});

test('third-party players wait for a click and the heavy social banner is gone', () => {
    const skyline = read('skyline.html');
    assert.doesNotMatch(skyline, /tiktok\.com\/embed\.js/);
    assert.match(skyline, /data-embed-load="tiktok"/);
    assert.match(skyline, /data-embed-load="soundcloud"/);
    assert.equal(existsSync(new URL('../public/NEWITT_ANIMATED_SOCIAL_SECTION_BANNER_BUTTONS.html', import.meta.url)), false);
    assert.doesNotMatch(read('index.html'), /social-master-animation/);
});

test('optimised brand images and cache headers are in place', () => {
    assert.equal(existsSync(new URL('../public/media/brand/newitt-media-logo.webp', import.meta.url)), true);
    assert.equal(existsSync(new URL('../public/og-image.jpg', import.meta.url)), true);
    assert.equal(existsSync(new URL('../public/_headers', import.meta.url)), true);
    assert.match(read('index.html'), /media\/brand\/newitt-media-logo\.webp/);
});
