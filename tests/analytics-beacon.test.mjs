import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';

const token = 'd74dfdbf4cbb4bcda38e72a5d5943a3e';
const snippet = `<script defer src='https://static.cloudflareinsights.com/beacon.min.js' data-cf-beacon='{"token": "${token}"}'></script>`;

function htmlFiles(dir) {
    const found = [];
    for (const name of readdirSync(dir)) {
        const path = join(dir, name);
        if (statSync(path).isDirectory()) found.push(...htmlFiles(path));
        else if (name.endsWith('.html') && name !== 'skyline-links.html') found.push(path);
    }
    return found;
}

test('every HTML page carries the Web Analytics beacon exactly once', () => {
    const pages = [
        ...htmlFiles(new URL('../public', import.meta.url).pathname),
        ...htmlFiles(new URL('../explorer/public', import.meta.url).pathname),
        new URL('../case-files/render.mjs', import.meta.url).pathname
    ];
    assert.ok(pages.length >= 10);
    for (const page of pages) {
        const html = readFileSync(page, 'utf8');
        const matches = html.split(snippet).length - 1;
        assert.equal(matches, 1, `${page} should include the beacon once`);
        assert.equal(html.split('static.cloudflareinsights.com/beacon.min.js').length - 1, 1, `${page} should not load a second beacon`);
    }
});

test('Worker CSPs allow the manual analytics beacon', () => {
    const explorer = readFileSync(new URL('../explorer/preview.mjs', import.meta.url), 'utf8');
    const caseFiles = readFileSync(new URL('../case-files/preview.mjs', import.meta.url), 'utf8');
    for (const source of [explorer, caseFiles]) {
        assert.match(source, /static\.cloudflareinsights\.com/);
        assert.match(source, /cloudflareinsights\.com/);
    }
});
