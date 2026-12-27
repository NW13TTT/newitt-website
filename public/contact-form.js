(() => {
    const form = document.getElementById('contact-form');
    if (!form) return;

    const thanks = document.getElementById('contact-thanks');
    const failure = document.getElementById('contact-error');
    const status = document.getElementById('contact-form-status');
    const submit = form.querySelector('button[type="submit"]');
    const turnstileHost = document.getElementById('contact-turnstile');
    let startToken = '';
    let turnstileWidgetId = null;

    const fields = {
        name: form.elements.namedItem('name'),
        email: form.elements.namedItem('email'),
        area: form.elements.namedItem('area'),
        message: form.elements.namedItem('message'),
    };

    function setFieldError(name, message) {
        const node = document.getElementById(`error-${name}`);
        if (node) node.textContent = message || '';
        const field = fields[name];
        if (field) field.setAttribute('aria-invalid', message ? 'true' : 'false');
    }

    function clearErrors() {
        Object.keys(fields).forEach((name) => setFieldError(name, ''));
        if (status) status.textContent = '';
    }

    function clientValidate() {
        const errors = {};
        const name = String(fields.name.value || '').trim();
        const email = String(fields.email.value || '').trim();
        const area = String(fields.area.value || '').trim();
        const message = String(fields.message.value || '').trim();

        if (!name) errors.name = 'Please add your name.';
        else if (name.length > 80) errors.name = 'Please keep your name to 80 characters.';

        if (!email) errors.email = 'Please add your email.';
        else if (email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            errors.email = 'Please use a valid email address.';
        }

        if (!['Skyline', 'Paranormal', 'Photography', 'Other'].includes(area)) {
            errors.area = 'Please choose an area.';
        }

        if (message.length < 10) errors.message = 'Please write a little more — at least 10 characters.';
        else if (message.length > 4000) errors.message = 'Please keep your message to 4000 characters.';

        Object.entries(errors).forEach(([name, messageText]) => setFieldError(name, messageText));
        return Object.keys(errors).length === 0;
    }

    async function loadStart() {
        const response = await fetch('/api/contact/start', { headers: { accept: 'application/json' } });
        const data = await response.json();
        if (!response.ok || !data.token) throw new Error('start failed');
        startToken = data.token;
        if (data.turnstileSiteKey) await renderTurnstile(data.turnstileSiteKey);
    }

    function loadTurnstileScript() {
        if (window.turnstile) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
            script.async = true;
            script.defer = true;
            script.onload = resolve;
            script.onerror = reject;
            document.head.appendChild(script);
        });
    }

    async function renderTurnstile(siteKey) {
        if (!turnstileHost) return;
        await loadTurnstileScript();
        turnstileHost.hidden = false;
        turnstileWidgetId = window.turnstile.render(turnstileHost, {
            sitekey: siteKey,
            action: 'contact',
            theme: 'light',
        });
    }

    function showThanks() {
        form.hidden = true;
        form.style.display = 'none';
        if (failure) failure.hidden = true;
        if (thanks) {
            thanks.hidden = false;
            thanks.focus();
            thanks.scrollIntoView({ block: 'center' });
        }
    }

    function showFailure(message) {
        if (failure) {
            failure.hidden = false;
            const copy = failure.querySelector('[data-error-copy]');
            if (copy) copy.textContent = message;
        }
        if (status) status.textContent = message;
    }

    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        clearErrors();
        if (failure) failure.hidden = true;
        if (!clientValidate()) {
            if (status) status.textContent = 'Please check the highlighted fields.';
            return;
        }

        submit.disabled = true;
        try {
            if (!startToken) await loadStart();
            const turnstileToken = turnstileWidgetId != null && window.turnstile
                ? window.turnstile.getResponse(turnstileWidgetId)
                : '';
            const response = await fetch('/api/contact', {
                method: 'POST',
                headers: { 'content-type': 'application/json', accept: 'application/json' },
                body: JSON.stringify({
                    name: fields.name.value,
                    email: fields.email.value,
                    area: fields.area.value,
                    message: fields.message.value,
                    company: form.elements.namedItem('company').value,
                    token: startToken,
                    turnstileToken,
                }),
            });
            const data = await response.json().catch(() => ({}));
            if (data.fields) {
                Object.entries(data.fields).forEach(([name, messageText]) => setFieldError(name, messageText));
            }
            if (!response.ok || !data.ok) {
                showFailure(data.error || 'The message could not be sent just now. Please try again, or write to ian.newitt@gmail.com.');
                if (turnstileWidgetId != null && window.turnstile) window.turnstile.reset(turnstileWidgetId);
                startToken = '';
                await loadStart();
                return;
            }
            showThanks();
        } catch {
            showFailure('The message could not be sent just now. Please try again, or write to ian.newitt@gmail.com.');
        } finally {
            submit.disabled = false;
        }
    });

    loadStart().catch(() => {
        showFailure('The form could not start just now. Please refresh the page, or write to ian.newitt@gmail.com.');
    });
})();
