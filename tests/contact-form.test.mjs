import { readFileSync } from 'node:fs';
import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, LIMITS, validateContact } from '../worker/contact.mjs';

const read = (path) => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

test('contact form fields, limits and passion wording are present', () => {
    const html = read('public/contact.html');
    assert.match(html, /href="#hello">Get in contact/);
    assert.match(html, /name="name"/);
    assert.match(html, /name="email"/);
    assert.match(html, /name="area"/);
    assert.match(html, /name="message"/);
    assert.match(html, /maxlength="80"/);
    assert.match(html, /maxlength="254"/);
    assert.match(html, /maxlength="4000"/);
    for (const area of AREAS) assert.match(html, new RegExp(`value="${area}"`));
    assert.match(html, /Thank you/);
    assert.match(html, /contact-form\.js/);
    assert.match(read('public/contact-form.css'), /contact-form\[hidden\]/);
    assert.match(read('public/contact-form.css'), /\.contact-thanks p/);
    assert.doesNotMatch(html, /for hire|Request a quote|client enquiry/i);
});

test('server validation accepts a complete message and rejects bad input', () => {
    const good = validateContact({
        name: 'HORIZON test',
        email: 'Visitor@Example.com',
        area: 'Other',
        message: 'A short hello from the preview.',
        company: '',
    });
    assert.equal(good.ok, true);
    assert.equal(good.value.email, 'visitor@example.com');

    const bad = validateContact({
        name: '',
        email: 'not-an-email',
        area: 'Hire',
        message: 'short',
        company: '',
    });
    assert.equal(bad.ok, false);
    assert.ok(bad.errors.name);
    assert.ok(bad.errors.email);
    assert.ok(bad.errors.area);
    assert.ok(bad.errors.message);

    const spam = validateContact({
        name: 'Bot',
        email: 'bot@example.com',
        area: 'Other',
        message: 'This looks like a real message.',
        company: 'Acme Ltd',
    });
    assert.equal(spam.honeypot, true);
    assert.equal(LIMITS.messageMax, 4000);
});

test('worker stores a D1 copy and emails Ian with the Gmail filter subject', () => {
    const worker = read('worker/index.mjs');
    const wrangler = read('wrangler.jsonc');
    assert.match(worker, /INSERT INTO contact_messages/);
    assert.match(worker, /Website enquiry: \$\{value\.area\} from \$\{value\.name\}/);
    assert.match(worker, /replyTo:/);
    assert.match(worker, /contact_email_failed/);
    assert.match(wrangler, /newitt-website-contact/);
    assert.match(wrangler, /destination_address": "ian\.newitt@gmail\.com"/);
    assert.match(read('migrations/0001_contact.sql'), /CREATE TABLE IF NOT EXISTS contact_messages/);
});
