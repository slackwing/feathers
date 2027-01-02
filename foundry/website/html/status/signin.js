// Sign in / out at the top right of the status page — the shared login
// (one session for every site). Signed out: "Sign in" opens a small dialog
// (/admin/ without script). Signed in: the person's initial and "Sign out".
// A sign-in announces `status:signed-in` (detail = the me payload) so the
// cards that need a role (Netflix Roles, the calendars) appear in place.
(function () {
    'use strict';

    const ME = '/admin/api/me';
    const LOGIN = '/admin/api/login';
    const LOGOUT = '/admin/api/logout';

    const bar = document.querySelector('.st-auth');
    if (!bar) return;

    function el(tag, cls, text) {
        const e = document.createElement(tag);
        if (cls) e.className = cls;
        if (text !== undefined) e.textContent = text;
        return e;
    }

    function showOut() {
        bar.replaceChildren();
        const link = el('a', 'st-signin', 'Sign in');
        link.href = '/admin/';
        link.addEventListener('click', (e) => {
            e.preventDefault();
            dialog().showModal();
        });
        bar.append(link);
    }

    function showIn(me) {
        bar.replaceChildren();
        const who = el('span', 'st-who', me.initial || (me.display_name || me.username || '?').slice(0, 1).toUpperCase());
        who.title = me.display_name || me.username;
        if (me.color) who.style.background = me.color;
        const out = el('button', 'st-signout', 'Sign out');
        out.type = 'button';
        out.addEventListener('click', async () => {
            out.disabled = true;
            try {
                await fetch(LOGOUT, { method: 'POST' });
            } finally {
                location.reload();
            }
        });
        bar.append(who, out);
    }

    function dialog() {
        let d = document.querySelector('.st-signin-dialog');
        if (d) return d;
        d = el('dialog', 'st-signin-dialog');
        d.innerHTML = '<form><input name="username" autocomplete="username" placeholder="name or email" required>' +
            '<input name="password" type="password" autocomplete="current-password" placeholder="password" required>' +
            '<p class="st-signin-error" hidden></p><button type="submit">Sign in</button></form>';
        const form = d.querySelector('form');
        const error = form.querySelector('.st-signin-error');
        const fail = (text) => {
            error.textContent = text;
            error.hidden = false;
        };
        form.addEventListener('submit', async (e) => {
            e.preventDefault();
            error.hidden = true;
            const go = form.querySelector('button');
            go.disabled = true;
            try {
                const r = await fetch(LOGIN, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ username: form.username.value.trim(), password: form.password.value })
                });
                const body = await r.text();
                if (!r.ok) return fail(r.status === 401 ? 'Wrong name or password' : (body.trim() || `Error ${r.status}`));
                const me = JSON.parse(body);
                d.close();
                form.reset();
                showIn(me);
                document.dispatchEvent(new CustomEvent('status:signed-in', { detail: me }));
            } catch (err) {
                fail('Try again');
            } finally {
                go.disabled = false;
            }
        });
        d.addEventListener('click', (e) => {
            if (e.target === d) d.close(); // the backdrop
        });
        document.body.append(d);
        return d;
    }

    (async function start() {
        try {
            const r = await fetch(ME);
            const body = await r.text(); // drain it, even a 401
            if (r.ok) return showIn(JSON.parse(body));
        } catch (e) { /* offline: offer sign-in anyway */ }
        showOut();
    })();
})();
