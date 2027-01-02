// Calendar — Andrew's card under Sabbatical '27: five weeks, Sunday to
// Saturday, this week always the middle row. A day opens a dialog of icon
// rows (chores, time with Abi, social, drinks, exercise, DRC); lit icons
// are what happened that day.
//
// PROTOTYPE: no backend yet. Entries live in this browser's localStorage
// (STORE) so the UI can be iterated on before the API is designed. The
// card mounts for READERS only; WRITER is the one who can change a day —
// anyone else gets the same dialog read-only. (Client-side only for now:
// the backend must enforce the same rule.)
(function () {
    'use strict';

    const ME = '/admin/api/me';
    const READERS = ['andrew', 'abi'];
    const WRITER = 'andrew';
    const STORE = 'status-calendar-prototype';
    const WEEKS_BEFORE = 2;
    const WEEKS_AFTER = 2;

    // ---- icons ------------------------------------------------------------
    // 24×24 line drawings. Off = grey outline; on = dark outline, and the
    // parts classed f1/f2/f3 fill with the icon's colors (s1/s2 = colored
    // strokes). ns = no stroke, k = a solid dot.

    const DAISY_PETALS = [0, 60, 120, 180, 240, 300]
        .map((a) => `<ellipse class="f1" cx="12" cy="5.6" rx="2.4" ry="3" transform="rotate(${a} 12 9.2)"/>`).join('');

    const BOTTLE = 'M10.2 2.2H13.8V6C13.8 7.6 17 8.6 17 11.8V20.5A1.5 1.5 0 0 1 15.5 22H8.5A1.5 1.5 0 0 1 7 20.5V11.8C7 8.6 10.2 7.6 10.2 6Z';

    const ICONS = {
        toothbrush: {
            fill: { f1: '#20b2a0', f2: '#e6fbf7' },
            body: '<g transform="rotate(-42 12 12)">' +
                '<rect class="f1" x="1.2" y="13" width="13.6" height="3.4" rx="1.7"/>' +
                '<rect class="f1" x="13.8" y="12.2" width="8.4" height="4.6" rx="1.4"/>' +
                '<path d="M15.2 12.2V9.6M17.2 12.2V9.6M19.2 12.2V9.6M21.2 12.2V9.6"/>' +
                '<path class="f2" d="M14.4 9.4c0-2.2 1.6-2.9 2.9-2.1c.9-1.4 2.7-1.5 3.7-.2c1.2-.3 1.8.9 1.6 2.3z"/></g>'
        },
        dishes: {
            fill: { f1: '#bfe2f6', f2: '#ffffff', f3: '#5cb85c', f4: '#f6d743' },
            body: '<circle class="f1" cx="10" cy="10.6" r="8.2"/><circle class="f2" cx="10" cy="10.6" r="5"/>' +
                '<path class="thin" d="M6.8 8.4a4 4 0 0 1 2.3-1.7"/>' +
                '<g transform="rotate(-18 17.6 18)"><rect class="f4" x="12.8" y="16.2" width="9.6" height="4.6" rx="1.1"/>' +
                '<rect class="f3" x="12.8" y="14" width="9.6" height="2.6" rx="1"/></g>' +
                '<circle class="f2" cx="20.4" cy="4.4" r="1.9"/><circle class="f2" cx="17.6" cy="2.2" r="1"/>'
        },
        toilet: {
            fill: { f1: '#eef5fa', f2: '#5bc0eb' },
            body: '<rect class="f1" x="14.5" y="2.5" width="6" height="9" rx="1.3"/>' +
                '<path class="f1" d="M4 13.6C4 17.4 7 19.4 10.6 19.4L11.2 21.6H17.2L16.6 18.6C18.8 17.4 20 15.8 20 13.6Z"/>' +
                '<rect class="f2" x="2.8" y="11.4" width="18.4" height="2.2" rx="1.1"/><path d="M16.3 4.9H18.7"/>'
        },
        vacuum: {
            fill: { f1: '#e76f51', f2: '#4a4a4a', f3: '#fde2d8' },
            // upright, tipped back as it's pushed; the floor head stays flat
            body: '<g transform="rotate(16 12 19)"><rect class="f2" x="9.4" y="1.2" width="5.2" height="2.4" rx="1.2"/><path d="M12 3.6V7.4M12 17.4V19"/>' +
                '<rect class="f1" x="8.2" y="7.2" width="7.6" height="10.2" rx="3"/><rect class="f3" x="10.2" y="9.6" width="3.6" height="4.6" rx="1"/></g>' +
                '<rect class="f2" x="4.6" y="18.8" width="15.6" height="3.2" rx="1.6"/>'
        },
        pan: {
            fill: { f1: '#4b4b4b', f2: '#ffffff', f3: '#ffc21a' },
            body: '<rect class="f1" x="16.5" y="11.6" width="7" height="2.8" rx="1.4" transform="rotate(-28 16.5 13)"/>' +
                '<circle class="f1" cx="10" cy="13.5" r="7.6"/>' +
                '<path class="f2" d="M6 13.4c-.2-2.5 1.8-4.2 4-3.9c2.3.2 4.2 1.7 4 3.9c-.2 2.3-2.2 3.7-4.3 3.5c-2.2-.1-3.5-1.4-3.7-3.5z"/>' +
                '<circle class="f3" cx="10.2" cy="13.2" r="1.9"/>'
        },
        litterRobot: {
            fill: { f1: '#dfe4ea', f2: '#39424c', f3: '#4fd1c5' },
            body: '<path class="f1" d="M4.5 21.5V11a7.5 7.5 0 0 1 15 0V21.5Z"/><ellipse class="f2" cx="12" cy="11.6" rx="4.2" ry="4.6"/>' +
                '<path d="M4.5 17.8H19.5M10.4 19.7H13.6"/><circle class="f3 ns" cx="12" cy="5.3" r="1"/>'
        },
        daisy: {
            fill: { f1: '#ffffff', f2: '#f7c948', f3: '#4aa3df' },
            body: DAISY_PETALS + '<circle class="f2" cx="12" cy="9.2" r="2.5"/>' +
                '<path class="f3" d="M12 16.4c1.5 2 2.3 3.1 2.3 4a2.3 2.3 0 0 1-4.6 0c0-.9.8-2 2.3-4z"/>'
        },
        cup: {
            fill: { f1: '#c98b5a', f2: '#8a5a3b' },
            body: '<path d="M8.6 6.6c-1-1 .9-1.9 0-3.4M12.4 6.6c-1-1 .9-1.9 0-3.4"/>' +
                '<path class="f1" d="M4.6 9H16.6V13.4a5 5 0 0 1-5 5H9.6a5 5 0 0 1-5-5Z"/>' +
                '<path d="M16.6 10.4h1.3a2.4 2.4 0 0 1 0 4.8h-1.5"/><rect class="f2" x="2.6" y="19.6" width="16" height="2" rx="1"/>'
        },
        tv: {
            fill: { f1: '#6c5ce7', f2: '#2b2850', f3: '#ffffff' },
            body: '<path d="M8.6 2.4L12 5.8L15.4 2.4M7 19.2L6 21.6M17 19.2L18 21.6"/>' +
                '<rect class="f1" x="2.4" y="5.8" width="19.2" height="13.4" rx="2.6"/><rect class="f2" x="4.8" y="8.2" width="14.4" height="8.6" rx="1.4"/>' +
                '<path class="f3 thin" d="M9 10.8h6a2.1 2.1 0 0 1 2 2.7l-.5 1.5a1.1 1.1 0 0 1-1.9.4l-1-1.1h-3.2l-1 1.1a1.1 1.1 0 0 1-1.9-.4l-.5-1.5a2.1 2.1 0 0 1 2-2.7z"/>'
        },
        skipping: {
            fill: { f1: '#5b8def', f2: '#ff6fa3' },
            body: '<path d="M8.2 9L12 11.2L15.8 9M5.2 9L2.6 6.6M6 13.2L4.8 17.2L3.2 21M7.6 13.2L9.8 16L8.6 18.8"/>' +
                '<circle class="f1" cx="6.6" cy="4.4" r="2.2"/><rect class="f1" x="5" y="7.4" width="3.4" height="6" rx="1.5"/>' +
                '<path d="M18.8 9L21.4 6.6M16.4 14.6L15.6 18.4L17 21M18.6 14.6L20 17.6L22 18.6"/>' +
                '<circle class="f2" cx="17.4" cy="4.4" r="2.2"/><path class="f2" d="M16.2 7.4H18.6L20.6 14.6H14.2Z"/>'
        },
        anger: {
            fill: { s1: '#e5484d' },
            body: '<path class="s1 bold" d="M9.6 3.6Q9.6 9.6 3.6 9.6M14.4 3.6Q14.4 9.6 20.4 9.6M9.6 20.4Q9.6 14.4 3.6 14.4M14.4 20.4Q14.4 14.4 20.4 14.4"/>'
        },
        storm: {
            fill: { f1: '#9aa5b4', f2: '#ffd23f' },
            body: '<path class="f1" d="M6.8 15H17.2a3.6 3.6 0 0 0 .4-7.2a5.2 5.2 0 0 0-10-1.2a4.2 4.2 0 0 0-.4 8.4z"/>' +
                '<path class="f2" d="M12.6 13.4L9.6 18.2H12.2L10.8 22.6L15.6 16.6H13L14.6 13.4Z"/>'
        },
        bomb: {
            fill: { f1: '#3b3b3b', f2: '#ff8c1a', s2: '#ffffff' },
            body: '<rect class="f1" x="13.6" y="5.6" width="4.4" height="3.2" rx=".7" transform="rotate(45 15.8 7.2)"/>' +
                '<circle class="f1" cx="10.4" cy="14.2" r="6.8"/><path d="M17.4 5.6q1.2-2.4 3.2-1.8"/>' +
                '<path class="f2" d="M21 .9l.5 1.6 1.6.5-1.6.5-.5 1.6-.5-1.6-1.6-.5 1.6-.5z"/><path class="s2" d="M6.6 12.2a4.4 4.4 0 0 1 2.6-2.8"/>'
        },
        volcano: {
            fill: { f1: '#8b5e3c', f2: '#ff5a1f' },
            body: '<path class="f1" d="M2.4 21.6L8.6 10.4H15.4L21.6 21.6Z"/>' +
                '<path class="f2 ns" d="M8.9 10.9H15.1L14.2 13.6L13 12.2L11.8 15.2L10.6 12.4L9.6 13.2Z"/>' +
                '<circle class="f2" cx="9.2" cy="6.4" r="1.5"/><circle class="f2" cx="12" cy="4" r="2"/><circle class="f2" cx="14.9" cy="6.6" r="1.3"/>'
        },
        group: {
            fill: { f1: '#f4a259', f2: '#f8cfa4' },
            body: '<circle class="f2" cx="5.5" cy="8.5" r="2.2"/><path class="f2" d="M1.5 19a4 4 0 0 1 8 0z"/>' +
                '<circle class="f2" cx="18.5" cy="8.5" r="2.2"/><path class="f2" d="M14.5 19a4 4 0 0 1 8 0z"/>' +
                '<circle class="f1" cx="12" cy="7.2" r="2.8"/><path class="f1" d="M6.6 21a5.4 5.4 0 0 1 10.8 0z"/>'
        },
        anxious: {
            fill: { f1: '#ffd966', f2: '#6ec6f0' },
            body: '<circle class="f1" cx="11" cy="13" r="8.4"/><circle class="k" cx="8.2" cy="12.2" r="1"/><circle class="k" cx="13.8" cy="12.2" r="1"/>' +
                '<path d="M6.6 9.6L9.2 8.4M15.4 9.6L12.8 8.4M7.2 16.8q.95-1 1.9 0t1.9 0t1.9 0t1.9 0"/>' +
                '<path class="f2" d="M19.6 2.6c1.4 1.9 2.1 3 2.1 3.8a2.1 2.1 0 0 1-4.2 0c0-.8.7-1.9 2.1-3.8z"/>'
        },
        bottle: {
            box: '5 1 14 22',
            fill: { f1: '#f3ead6', f2: '#e39b2d' },
            body: `<path class="f1 ns" d="${BOTTLE}"/>` +
                '<path class="f2 ns liq-full" d="M7.6 11C8 9.6 9.6 8.9 10.6 8.2H13.4C14.4 8.9 16 9.6 16.4 11V20.4A1.1 1.1 0 0 1 15.3 21.5H8.7A1.1 1.1 0 0 1 7.6 20.4Z"/>' +
                '<path class="f2 ns liq-half" d="M7.5 15.2H16.5V20.4A1.1 1.1 0 0 1 15.4 21.5H8.6A1.1 1.1 0 0 1 7.5 20.4Z"/>' +
                `<path d="${BOTTLE}"/><path d="M10.2 4H13.8"/>`
        },
        dumbbell: {
            fill: { f1: '#3d7be0' },
            body: '<g transform="rotate(-35 12 12)"><path class="bold" d="M7 12H17"/>' +
                '<rect class="f1" x="4" y="6.5" width="3.4" height="11" rx="1.1"/><rect class="f1" x="16.6" y="6.5" width="3.4" height="11" rx="1.1"/>' +
                '<rect class="f1" x="1.6" y="8.6" width="2.4" height="6.8" rx=".9"/><rect class="f1" x="20" y="8.6" width="2.4" height="6.8" rx=".9"/></g>'
        },
        jack: {
            fill: { f1: '#9fd65c' },
            body: '<path d="M12 8.4L5.6 3.6M12 8.4L18.4 3.6M11 14L7 21.4M13 14L17 21.4"/>' +
                '<circle class="f1" cx="12" cy="4.2" r="2.3"/><rect class="f1" x="10.3" y="7" width="3.4" height="7.4" rx="1.6"/>'
        }
    };

    function svg(name) {
        const ic = ICONS[name];
        const vars = Object.entries(ic.fill).map(([k, v]) => `--${k}:${v}`).join(';');
        return `<svg class="cal-svg" viewBox="${ic.box || '0 0 24 24'}" style="${vars}" aria-hidden="true">${ic.body}</svg>`;
    }

    // ---- what a day holds ---------------------------------------------------
    // kind: level (icons light up to the one clicked; n of them), bottles
    // (level in halves: the upper half of a bottle = a whole drink), pick
    // (one of several icons), words (one word), flag (one icon, needs
    // `when`), numbers (the DRC triple). `when` = only meaningful once one
    // of those keys is set.

    const QUALITY = ['bad', 'eh', 'okay', 'good', 'great', 'amazing'];

    const GROUPS = [
        [
            [{ key: 'brush', kind: 'level', icon: 'toothbrush', n: 2, name: 'Brush' }],
            [{ key: 'kitchen', kind: 'level', icon: 'dishes', n: 6, name: 'Kitchen' }],
            [{ key: 'bathroom', kind: 'level', icon: 'toilet', n: 3, name: 'Bathroom', names: ['Toilet', 'Quick', 'Complete'] }],
            [{ key: 'house', kind: 'level', icon: 'vacuum', n: 3, name: 'House' }],
            [{ key: 'cook', kind: 'level', icon: 'pan', n: 3, name: 'Cook' }],
            [{ key: 'litter', kind: 'level', icon: 'litterRobot', n: 1, name: 'Litter' },
             { key: 'fountain', kind: 'level', icon: 'daisy', n: 1, name: 'Fountain' }]
        ],
        [
            [{ key: 'cafe', kind: 'level', icon: 'cup', n: 1, name: 'Cafe' },
             { key: 'out', kind: 'level', icon: 'skipping', n: 3, name: 'Out', names: ['Out <3h', 'Out <6h', 'Out 6h+'] }],
            [{ key: 'play', kind: 'level', icon: 'tv', n: 6, name: 'Play', names: [0.5, 1, 1.5, 2, 2.5, 3].map((h) => `Play ${h}h`) }],
            [{ key: 'quality', kind: 'words', words: QUALITY, when: ['cafe', 'play', 'out'], name: 'Quality' }],
            [{ key: 'conf', kind: 'pick', icons: ['anger', 'storm', 'bomb', 'volcano'], values: [0.5, 1, 2, 3], names: ['Tiff', 'Fight', 'Big fight', 'Catastrophic'] }]
        ],
        [
            [{ key: 'soc', kind: 'level', icon: 'group', n: 3, name: 'Social', names: ['Social <3h', 'Social <6h', 'Social 6h+'] },
             { key: 'soc_taxing', kind: 'flag', icon: 'anxious', when: ['soc'], name: 'Taxing' }],
            [{ key: 'alc', kind: 'bottles', icon: 'bottle', n: 10, name: 'Drinks' }],
            [{ key: 'exe', kind: 'level', icon: 'dumbbell', n: 3, name: 'Exercise', names: ['1 set', '2 sets', '3 sets'] },
             { key: 'abi_exe', kind: 'level', icon: 'jack', n: 2, name: 'Abi exercise', names: ['Abi mini', 'Abi full'] }],
            [{ key: 'drc', kind: 'numbers', fields: ['triggers', 'resisted', 'indulged'] }]
        ]
    ];

    const ITEMS = GROUPS.flat(2);

    function iconName(item, i) {
        if (item.names) return item.names[i - 1];
        return item.n > 1 ? `${item.name} ${i}` : item.name;
    }

    // ---- storage (prototype) -------------------------------------------------

    let data = {};

    function loadData() {
        try {
            data = JSON.parse(localStorage.getItem(STORE) || '{}') || {};
        } catch (e) {
            data = {};
        }
    }

    function saveData() {
        try {
            localStorage.setItem(STORE, JSON.stringify(data));
        } catch (e) { /* private window: keep it in memory */ }
    }

    function entryOf(date) {
        return data[date] || {};
    }

    function setValue(date, key, value) {
        const entry = { ...entryOf(date) };
        const empty = value === 0 || value === false || value === null || value === undefined || value === '' ||
            (typeof value === 'object' && Object.keys(value).length === 0);
        if (empty) delete entry[key];
        else entry[key] = value;
        if (Object.keys(entry).length) data[date] = entry;
        else delete data[date];
        saveData();
    }

    function applies(item, entry) {
        return !item.when || item.when.some((k) => entry[k]);
    }

    // ---- dates ------------------------------------------------------------------

    const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const MONTHS_LONG = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

    function iso(d) {
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    function parse(s) {
        return new Date(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
    }

    function addDays(s, n) {
        const d = parse(s);
        d.setDate(d.getDate() + n);
        return iso(d);
    }

    function todayISO() {
        return iso(new Date());
    }

    function longDate(s) {
        const d = parse(s);
        return `${WEEKDAYS[d.getDay()]}, ${MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
    }

    // ---- the card ---------------------------------------------------------------

    let card = null;
    let shownToday = null;

    function mount() {
        card = document.createElement('section');
        card.className = 'chart-card calendar-card';
        card.innerHTML = '<header><h2>Calendar</h2></header>' +
            '<div class="cal-weekdays">' + ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<span>${d}</span>`).join('') + '</div>' +
            '<div class="cal-grid"></div>';
        const sabbatical = document.querySelector('.sabbatical-card');
        if (sabbatical) sabbatical.after(card);
        else document.querySelector('main').prepend(card);
        card.querySelector('.cal-grid').addEventListener('click', (e) => {
            const day = e.target.closest('.cal-day[data-date]:not(.is-future)');
            if (day) openDay(day.dataset.date);
        });
        renderGrid();
        // roll the weeks over at midnight
        setInterval(() => {
            if (todayISO() !== shownToday) renderGrid();
        }, 60 * 1000);
    }

    function mini(icon, extra) {
        return `<span class="cal-mini is-on${extra || ''}">${svg(icon)}</span>`;
    }

    function summaryHTML(entry) {
        let html = '';
        for (const item of ITEMS) {
            const v = entry[item.key];
            if (!v || !applies(item, entry)) continue;
            if (item.kind === 'level' || item.kind === 'flag') {
                const count = item.key === 'play' ? `${v / 2}h` : (item.n > 1 && v > 1 ? v : '');
                html += `<span class="cal-s" title="${iconName(item, v === true ? 1 : v)}">${mini(item.icon)}${count ? `<b>${count}</b>` : ''}</span>`;
            } else if (item.kind === 'bottles') {
                html += `<span class="cal-s" title="${v} drinks">${mini(item.icon)}<b>${v}</b></span>`;
            } else if (item.kind === 'pick') {
                const i = item.values.indexOf(v);
                if (i >= 0) html += `<span class="cal-s" title="${item.names[i]}">${mini(item.icons[i])}</span>`;
            } else if (item.kind === 'words') {
                html += `<span class="cal-s cal-q q-${v}">${v}</span>`;
            } else if (item.kind === 'numbers') {
                html += `<span class="cal-s cal-drc" title="DRC: triggers, resisted, indulged">` +
                    item.fields.map((f) => `<i class="d-${f}">${v[f] ?? '–'}</i>`).join('') + '</span>';
            }
        }
        return html;
    }

    function renderGrid() {
        const today = todayISO();
        shownToday = today;
        const start = addDays(today, -parse(today).getDay() - 7 * WEEKS_BEFORE);
        const total = 7 * (WEEKS_BEFORE + 1 + WEEKS_AFTER);
        let html = '';
        for (let i = 0; i < total; i++) {
            const date = addDays(start, i);
            const d = parse(date);
            const future = date > today;
            const label = i === 0 || d.getDate() === 1 ? `${MONTHS[d.getMonth()]} ${d.getDate()}` : String(d.getDate());
            const cls = 'cal-day' + (date === today ? ' is-today' : '') + (future ? ' is-future' : '');
            const tag = future ? 'div' : 'button type="button"';
            html += `<${tag} class="${cls}" data-date="${date}" title="${longDate(date)}">` +
                `<span class="cal-date">${label}</span><span class="cal-sum">${future ? '' : summaryHTML(entryOf(date))}</span>` +
                `</${future ? 'div' : 'button'}>`;
        }
        card.querySelector('.cal-grid').innerHTML = html;
    }

    function renderDay(date) {
        const cell = card && card.querySelector(`.cal-day[data-date="${date}"] .cal-sum`);
        if (cell) cell.innerHTML = summaryHTML(entryOf(date));
    }

    // ---- the day dialog -------------------------------------------------------------

    let dialog = null;
    let openDate = null;

    function controlsHTML(item) {
        const b = (i, icon, title) => `<button type="button" class="cal-ic" data-key="${item.key}" data-i="${i}" title="${title}" aria-label="${title}" aria-pressed="false">${svg(icon)}</button>`;
        let inner = '';
        if (item.kind === 'level' || item.kind === 'bottles' || item.kind === 'flag') {
            const n = item.n || 1;
            for (let i = 1; i <= n; i++) {
                inner += b(i, item.icon, item.kind === 'bottles' ? `${i} (lower half: ${i - 0.5})` : iconName(item, i));
            }
        } else if (item.kind === 'pick') {
            item.icons.forEach((icon, i) => { inner += b(i + 1, icon, item.names[i]); });
        } else if (item.kind === 'words') {
            inner = item.words.map((w) => `<button type="button" class="cal-word q-${w}" data-key="${item.key}" data-word="${w}" aria-pressed="false">${w}</button>`).join('');
        } else if (item.kind === 'numbers') {
            inner = item.fields.map((f) => `<input class="cal-num d-${f}" data-key="${item.key}" data-field="${f}" type="number" inputmode="decimal" min="0" step="0.5" placeholder="${f}" title="${f}">`).join('');
        }
        return `<div class="cal-set cal-${item.kind}" data-set="${item.key}">${inner}</div>`;
    }

    function buildDialog() {
        dialog = document.createElement('dialog');
        dialog.className = 'cal-dialog';
        dialog.innerHTML = '<div class="cal-dialog-head">' +
            '<button type="button" class="cal-nav cal-prev" title="Previous day">‹</button>' +
            '<h3 class="cal-dialog-title"></h3>' +
            '<button type="button" class="cal-nav cal-next" title="Next day">›</button>' +
            '<button type="button" class="cal-close" title="Close">✕</button></div>' +
            '<div class="cal-dialog-body">' +
            GROUPS.map((rows) => '<section class="cal-group">' +
                rows.map((row) => `<div class="cal-row">${row.map(controlsHTML).join('')}</div>`).join('') +
                '</section>').join('') +
            '</div>';
        dialog.querySelector('.cal-close').addEventListener('click', () => dialog.close());
        dialog.querySelector('.cal-prev').addEventListener('click', () => step(-1));
        dialog.querySelector('.cal-next').addEventListener('click', () => step(1));
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) return dialog.close(); // the backdrop
            const ic = e.target.closest('.cal-ic');
            if (ic) return press(ITEMS.find((x) => x.key === ic.dataset.key), +ic.dataset.i, e, ic);
            const word = e.target.closest('.cal-word[data-word]');
            if (word && editable) {
                const entry = entryOf(openDate);
                setValue(openDate, 'quality', entry.quality === word.dataset.word ? null : word.dataset.word);
                changed();
            }
        });
        dialog.addEventListener('input', (e) => {
            const input = e.target.closest('.cal-num');
            if (!input || !editable) return;
            const triple = { ...(entryOf(openDate).drc || {}) };
            const v = parseFloat(input.value);
            if (Number.isFinite(v) && v >= 0) triple[input.dataset.field] = v;
            else delete triple[input.dataset.field];
            setValue(openDate, 'drc', triple);
            renderDay(openDate);
        });
        dialog.addEventListener('keydown', (e) => {
            if (e.target.closest('input')) return;
            if (e.key === 'ArrowLeft') step(-1);
            if (e.key === 'ArrowRight') step(1);
        });
        document.body.append(dialog);
    }

    // Clicking the icon that is already the value turns the row off, so any
    // value — 0 included — is one click away.
    function press(item, i, event, button) {
        if (!editable) return;
        const entry = entryOf(openDate);
        const current = entry[item.key] || 0;
        let next;
        if (item.kind === 'bottles') {
            const r = button.getBoundingClientRect();
            const upper = event.clientY && r.height ? event.clientY - r.top < r.height / 2 : true;
            next = upper ? i : i - 0.5;
        } else if (item.kind === 'pick') {
            next = item.values[i - 1];
        } else if (item.kind === 'flag') {
            next = true;
        } else {
            next = i;
        }
        setValue(openDate, item.key, next === current ? 0 : next);
        changed();
    }

    function changed() {
        paint();
        renderDay(openDate);
    }

    function paint() {
        const entry = entryOf(openDate);
        for (const item of ITEMS) {
            const set = dialog.querySelector(`[data-set="${item.key}"]`);
            const v = entry[item.key];
            set.classList.toggle('is-disabled', !applies(item, entry));
            if (item.kind === 'words') {
                set.querySelectorAll('.cal-word').forEach((w) => {
                    const on = w.dataset.word === v;
                    w.classList.toggle('is-on', on);
                    w.setAttribute('aria-pressed', on);
                });
                continue;
            }
            if (item.kind === 'numbers') {
                set.querySelectorAll('.cal-num').forEach((input) => {
                    const x = v && v[input.dataset.field];
                    const shown = x === undefined ? '' : String(x);
                    if (document.activeElement !== input && input.value !== shown) input.value = shown;
                });
                continue;
            }
            set.querySelectorAll('.cal-ic').forEach((ic) => {
                const i = +ic.dataset.i;
                let on = false;
                let half = false;
                if (item.kind === 'bottles') {
                    on = (v || 0) >= i - 0.5;
                    half = on && (v || 0) < i;
                } else if (item.kind === 'pick') {
                    on = item.values[i - 1] === v;
                } else if (item.kind === 'flag') {
                    on = !!v;
                } else {
                    on = (v || 0) >= i;
                }
                ic.classList.toggle('is-on', on);
                ic.classList.toggle('is-half', half);
                ic.setAttribute('aria-pressed', on);
            });
        }
        dialog.querySelector('.cal-next').disabled = addDays(openDate, 1) > todayISO();
    }

    function openDay(date) {
        if (!dialog) buildDialog();
        openDate = date;
        dialog.querySelector('.cal-dialog-title').textContent = longDate(date);
        dialog.classList.toggle('is-readonly', !editable);
        dialog.querySelectorAll('.cal-num').forEach((input) => {
            input.value = '';
            input.readOnly = !editable;
        });
        paint();
        if (!dialog.open) dialog.showModal();
    }

    function step(n) {
        const next = addDays(openDate, n);
        if (next > todayISO()) return;
        openDay(next);
    }

    // ---- who sees it ---------------------------------------------------------------

    let editable = false;

    function begin(me) {
        if (card || !me || !READERS.includes(me.username)) return;
        editable = me.username === WRITER;
        loadData();
        mount();
    }

    (async function start() {
        try {
            const r = await fetch(ME);
            const body = await r.text(); // drain it, even a 401
            if (r.ok) begin(JSON.parse(body));
        } catch (e) { /* signed out or offline: no card */ }
    })();

    // The footer's sign-in dialog (netflix-roles.js) announces a login.
    document.addEventListener('status:signed-in', (e) => begin(e.detail));

    // Test hook
    window.__calendar = { GROUPS, ICONS, get data() { return data; }, openDay, todayISO };
})();
