// Calendar — Andrew's card under Sabbatical '27: five weeks, Sunday to
// Saturday, this week always the middle row. A day opens a dialog of icon
// rows (chores, time with Abi, social, drinks, exercise, DRC); lit icons
// are what happened that day.
//
// Days are stored by hobby-server (sxiva project, internal/sxiva/calendar.go;
// GET /status/api/calendar?from&to, PUT /status/api/calendar/{date} with
// the day's whole entry). Access is the shared auth site "calendar": any
// role there shows the card, admin may change a day (Andrew; Abi is a
// viewer and gets the same dialog read-only). The server enforces both,
// and validates every field — a new item needs its key in calendarFields
// there too.
(function () {
    'use strict';

    const ME = '/admin/api/me';
    const API = '/status/api/calendar';
    const SITE = 'calendar';
    const REFRESH_MS = 5 * 60 * 1000;
    const RETRY_MS = [5000, 15000, 30000]; // then every 30 s
    // the first prototype kept days in this browser; they're uploaded once
    const STORE = 'status-calendar-prototype';
    const WEEKS_BEFORE = 2;
    const WEEKS_AFTER = 2;

    // ---- icons ------------------------------------------------------------
    // 24×24 line drawings. Off = grey outline; on = dark outline, and the
    // parts classed f1/f2/f3 fill with the icon's colors (s1/s2 = colored
    // strokes). ns = no stroke, k = a solid dot.

    const DAISY_PETALS = [0, 60, 120, 180, 240, 300]
        .map((a) => `<ellipse class="f1" cx="9.6" cy="5.6" rx="2.7" ry="3.4" transform="rotate(${a} 9.6 9.6)"/>`).join('');

    // a beer bottle: long neck, round shoulders
    const BOTTLE = 'M10.7 2.8H13.3V8.2C13.3 9.6 15.8 10.6 15.8 13V21A1.6 1.6 0 0 1 14.2 22.6H9.8A1.6 1.6 0 0 1 8.2 21V13C8.2 10.6 10.7 9.6 10.7 8.2Z';
    // the people in front of a group: drawn once as a halo (the background
    // color, cutting the people behind), then for real
    const FRONT_HEAD = '<circle cx="12" cy="7.6" r="3.2"/>';
    const FRONT_BODY = '<path d="M5.6 20.6V18.4C5.6 15.7 8.5 13.7 12 13.7S18.4 15.7 18.4 18.4V20.6Z"/>';

    const ICONS = {
        toothbrush: {
            fill: { f1: '#8e5bd9', f2: '#f3edff' },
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
        house: {
            fill: { f1: '#e76f51', f2: '#fdebd9', f3: '#8a5a3b', f4: '#9fd3f0' },
            body: '<rect class="f1" x="15.4" y="3.6" width="2.8" height="5.4" rx=".5"/>' +
                '<rect class="f2" x="4.6" y="10.6" width="14.8" height="11" rx=".8"/>' +
                '<path class="f1" d="M2.2 11.8L12 3.4L21.8 11.8Z"/>' +
                '<rect class="f3" x="10" y="15" width="4" height="6.6" rx=".6"/>' +
                '<rect class="f4" x="6.2" y="13.6" width="2.6" height="2.6" rx=".4"/><rect class="f4" x="15.2" y="13.6" width="2.6" height="2.6" rx=".4"/>'
        },
        drop: {
            fill: { f1: '#6ec6f0' },
            body: '<path class="f1" d="M12 3.2c3.5 4.6 5.4 7.5 5.4 10.1a5.4 5.4 0 0 1-10.8 0c0-2.6 1.9-5.5 5.4-10.1z"/>'
        },
        pan: {
            // a skillet side on, steaming
            fill: { f1: '#3d4852', f2: '#d9825b' },
            body: '<path d="M6.2 9.4c-.9-1 .9-1.9 0-3.3M9.6 9.4c-.9-1 .9-1.9 0-3.3M13 9.4c-.9-1 .9-1.9 0-3.3"/>' +
                '<rect class="f2" x="16" y="11.7" width="7.2" height="2.6" rx="1.3" transform="rotate(-22 16 13)"/>' +
                '<path class="f1" d="M2.2 12.6H17L15.7 18A2 2 0 0 1 13.8 19.6H5.4A2 2 0 0 1 3.5 18Z"/>'
        },
        litterRobot: {
            // Litter-Robot: a globe with a round entry, sitting in a box base
            fill: { f1: '#eef1f4', f2: '#39424c', f3: '#8d99a6', f4: '#4fd1c5' },
            // the globe sits in front: the base's top edge shows only at its corners
            body: '<path class="f3" d="M3 14.4H21V20.6A1.6 1.6 0 0 1 19.4 22.2H4.6A1.6 1.6 0 0 1 3 20.6Z"/>' +
                '<circle class="f1" cx="12" cy="10.2" r="8.2"/><circle class="f2" cx="12" cy="9" r="4"/>' +
                '<circle class="f4 ns" cx="12" cy="20.3" r=".9"/>'
        },
        daisy: {
            // the fountain's daisy spout, a drop falling off to the side
            fill: { f1: '#ffffff', f2: '#f7c948', f3: '#4aa3df' },
            body: DAISY_PETALS + '<circle class="f2" cx="9.6" cy="9.6" r="2.8"/>' +
                '<path class="f3" d="M20 15.2c1.5 2 2.3 3.1 2.3 4a2.3 2.3 0 0 1-4.6 0c0-.9.8-2 2.3-4z"/>'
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
        mushroom: {
            // mushroom cloud: cap, stem with a ring, the ground cloud
            fill: { f1: '#ff7b2e', f2: '#ffb347', f3: '#b8bec6' },
            body: '<path class="f2" d="M10.2 10.6C10.6 13.4 10.4 16.4 9.2 19H14.8C13.6 16.4 13.4 13.4 13.8 10.6Z"/>' +
                '<ellipse class="f3" cx="12" cy="14.2" rx="5.4" ry="1.5"/>' +
                '<path class="f3" d="M2.6 21.8C2.6 19.6 4.6 18.4 6.6 18.8C7.6 17.4 10 17 12 18C14 17 16.4 17.4 17.4 18.8C19.4 18.4 21.4 19.6 21.4 21.8Z"/>' +
                '<path class="f1" d="M4.4 10.2A3 3 0 0 1 5.2 4.6A3.6 3.6 0 0 1 11.6 2.2A3.4 3.4 0 0 1 17.6 4A3 3 0 0 1 19.6 9.8C15 11.6 9 11.6 4.4 10.2Z"/>'
        },
        group: {
            fill: { f1: '#f4a259', f2: '#f9c99a' },
            body: '<circle class="f2" cx="5.2" cy="9.4" r="2.3"/><path class="f2" d="M.9 19.6V18C.9 16 2.8 14.5 5.2 14.5S9.5 16 9.5 18V19.6Z"/>' +
                '<circle class="f2" cx="18.8" cy="9.4" r="2.3"/><path class="f2" d="M14.5 19.6V18C14.5 16 16.4 14.5 18.8 14.5S23.1 16 23.1 18V19.6Z"/>' +
                `<g class="halo">${FRONT_HEAD}${FRONT_BODY}</g><g class="f1">${FRONT_HEAD}${FRONT_BODY}</g>`
        },
        anxious: {
            fill: { f1: '#ffd966', f2: '#6ec6f0' },
            body: '<circle class="f1" cx="11" cy="13" r="8.4"/><circle class="k" cx="8.2" cy="12.2" r="1"/><circle class="k" cx="13.8" cy="12.2" r="1"/>' +
                '<path d="M6.6 9.6L9.2 8.4M15.4 9.6L12.8 8.4M7.2 16.8q.95-1 1.9 0t1.9 0t1.9 0t1.9 0"/>' +
                '<path class="f2" d="M19.6 2.6c1.4 1.9 2.1 3 2.1 3.8a2.1 2.1 0 0 1-4.2 0c0-.8.7-1.9 2.1-3.8z"/>'
        },
        bottle: {
            box: '5 0 14 24',
            fill: { f1: '#f6ead8', f2: '#a8551f', f3: '#e8b634', f4: '#fff6e0' },
            body: `<path class="f1 ns" d="${BOTTLE}"/><path class="f2 ns liq-full" d="${BOTTLE}"/>` +
                '<path class="f2 ns liq-half" d="M8.2 17.2H15.8V21A1.6 1.6 0 0 1 14.2 22.6H9.8A1.6 1.6 0 0 1 8.2 21Z"/>' +
                '<rect class="f4" x="8.2" y="13.6" width="7.6" height="3.6" rx=".4"/>' +
                `<path d="${BOTTLE}"/><rect class="f3" x="10.2" y="1" width="3.6" height="1.8" rx=".5"/>`
        },
        dumbbell: {
            fill: { f1: '#3d7be0' },
            body: '<g transform="rotate(-35 12 12)"><path class="bold" d="M7 12H17"/>' +
                '<rect class="f1" x="4" y="6.5" width="3.4" height="11" rx="1.1"/><rect class="f1" x="16.6" y="6.5" width="3.4" height="11" rx="1.1"/>' +
                '<rect class="f1" x="1.6" y="8.6" width="2.4" height="6.8" rx=".9"/><rect class="f1" x="20" y="8.6" width="2.4" height="6.8" rx=".9"/></g>'
        },
    };

    // Abi's exercise: the same dumbbell, pink
    ICONS.dumbbellPink = { ...ICONS.dumbbell, fill: { f1: '#ff6fa3' } };

    // Quality of time with Abi: thumbs — a fist (finger creases) with the
    // thumb out, a sleeve at the wrist whose color is the level. Two and
    // three up are smaller copies, each cut out of the one behind (halo).
    const THUMB_SHAPES = '<rect x="8.2" y="2.2" width="4.8" height="11" rx="2.4" transform="rotate(-6 10.6 8)"/>' +
        '<rect x="6.8" y="10" width="13.6" height="11.8" rx="3.2"/>';
    const SLEEVE = '<rect x="2.2" y="11" width="4.6" height="10.6" rx="1.2"/>';
    const THUMB = `<g class="f2">${SLEEVE}</g><g class="f1">${THUMB_SHAPES}</g><path d="M12.4 14H20.4M12.4 17.9H20.4"/>`;
    const thumbs = (k, at) => at.map(([x, y], i) => `<g transform="translate(${x} ${y}) scale(${k})" style="stroke-width:${(1.5 / k).toFixed(2)}">` +
        (i ? `<g class="halo" style="stroke-width:${(3.2 / k).toFixed(2)}">${SLEEVE}${THUMB_SHAPES}</g>` : '') + `${THUMB}</g>`).join('');
    const HAND = '#ffc83d';
    Object.assign(ICONS, {
        thumbDown: { fill: { f1: HAND, f2: '#e5484d' }, body: `<g transform="rotate(180 12 12)">${THUMB}</g>` },
        thumbSide: { fill: { f1: HAND, f2: '#f0a030' }, body: `<g transform="translate(24 0) scale(-1 1) rotate(-90 12 12)">${THUMB}</g>` },
        thumbUp: { fill: { f1: HAND, f2: '#6cb33e' }, body: THUMB },
        thumbUp2: { fill: { f1: HAND, f2: '#1fa596' }, body: thumbs(0.76, [[-1.4, 1.8], [6.4, 4.2]]) },
        thumbUp3: { fill: { f1: HAND, f2: '#8e5bd9' }, body: thumbs(0.64, [[-1.4, 1.6], [3.6, 3.6], [8.6, 5.6]]) }
    });

    function svg(name) {
        const ic = ICONS[name];
        const vars = Object.entries(ic.fill).map(([k, v]) => `--${k}:${v}`).join(';');
        return `<svg class="cal-svg" viewBox="${ic.box || '0 0 24 24'}" style="${vars}" aria-hidden="true">${ic.body}</svg>`;
    }

    // ---- what a day holds ---------------------------------------------------
    // kind: level (icons light up to the one clicked; n of them), bottles
    // (level in halves: the upper half of a bottle = a whole drink), pick
    // (one of several icons), flag (one icon, needs `when`), numbers (the
    // DRC triple). `when` = only meaningful once one of those keys is set.
    // Each group is a section of chips; a chip holds one or more sets;
    // 'break' starts a new line of chips.

    const GROUPS = [
        {
            id: 'daily', name: 'Daily', chips: [
                [{ key: 'brush', kind: 'level', icon: 'toothbrush', n: 2, name: 'Brush' }],
                [{ key: 'kitchen', kind: 'level', icon: 'dishes', n: 6, name: 'Kitchen' }],
                [{ key: 'alc', kind: 'bottles', icon: 'bottle', n: 10, name: 'Drinks' }],
                [{ key: 'exe', kind: 'level', icon: 'dumbbell', n: 3, name: 'Exercise', names: ['1 set', '2 sets', '3 sets'] },
                 { key: 'abi_exe', kind: 'level', icon: 'dumbbellPink', n: 2, name: 'Abi exercise', names: ['Abi mini', 'Abi full'] }],
                [{ key: 'drc', kind: 'numbers', fields: ['triggers', 'resisted', 'indulged'] }],
                [{ key: 'soc', kind: 'level', icon: 'group', n: 3, name: 'Social', names: ['Social <3h', 'Social <6h', 'Social 6h+'] },
                 { key: 'soc_taxing', kind: 'flag', icon: 'anxious', when: ['soc'], name: 'Taxing' }]
            ]
        },
        {
            id: 'abi', name: 'With Abi', chips: [
                [{ key: 'cafe', kind: 'level', icon: 'cup', n: 1, name: 'Cafe' }],
                [{ key: 'out', kind: 'level', icon: 'skipping', n: 3, name: 'Out', names: ['Out <3h', 'Out <6h', 'Out 6h+'] }],
                [{ key: 'play', kind: 'level', icon: 'tv', n: 6, name: 'Play', names: [0.5, 1, 1.5, 2, 2.5, 3].map((h) => `Play ${h}h`) }],
                'break',
                [{ key: 'quality', kind: 'pick', when: ['cafe', 'play', 'out'],
                   icons: ['thumbDown', 'thumbSide', 'thumbUp', 'thumbUp2', 'thumbUp3'], values: ['down', 'side', 'up', 'up2', 'up3'],
                   names: ['Thumbs down', 'Thumbs sideways', 'Thumbs up', 'Two thumbs up', 'Three thumbs up'] }],
                [{ key: 'conf', kind: 'pick', icons: ['anger', 'storm', 'bomb', 'mushroom'], values: [0.5, 1, 2, 3], names: ['Tiff', 'Fight', 'Big fight', 'Catastrophic'] }]
            ]
        },
        {
            id: 'occasional', name: 'Occasional', chips: [
                [{ key: 'bathroom', kind: 'level', icon: 'toilet', n: 3, name: 'Bathroom', names: ['Toilet', 'Quick', 'Complete'] }],
                [{ key: 'house', kind: 'level', icon: 'house', n: 3, name: 'House' }],
                [{ key: 'cook', kind: 'level', icon: 'pan', n: 3, name: 'Cook' }],
                [{ key: 'litter', kind: 'level', icon: 'litterRobot', n: 1, name: 'Litter' }],
                [{ key: 'fountain', kind: 'level', icon: 'daisy', n: 1, name: 'Fountain' }]
            ]
        }
    ];

    const ITEMS = GROUPS.flatMap((g) => g.chips.filter((c) => c !== 'break').flat());

    // ---- chores on a schedule (the only thing the day cards show) -------------
    // Done when a day's entry says so; due `every` days after the last time
    // (doing it early resets the clock). The icon sits on its due day; once
    // that passes it moves to today — dancing one day late, shaking and
    // flashing from two. Never done (in HISTORY_DAYS) = due today.

    const RECURRING = [
        { id: 'bathroom', name: 'Full bathroom clean', icon: 'toilet', every: 14, done: (e) => (e.bathroom || 0) >= 3 },
        { id: 'litter', name: 'Litter bag', icon: 'litterRobot', every: 14, done: (e) => (e.litter || 0) >= 1 },
        { id: 'fountain', name: 'Water fountain', icon: 'daisy', every: 14, done: (e) => (e.fountain || 0) >= 1 }
    ];
    const HISTORY_DAYS = 90; // how far back the last time is looked for

    // ---- points (Andrew's numbers, 2027-01-02), each rounded UP to a whole
    // number; drawn in the Sabbatical grid's colors (his pine, Abi's froggy)

    const up = (x) => Math.ceil(Math.round(x * 1e6) / 1e6) || 0;

    function pointsMe(e) {
        return up(0.5 * (e.brush || 0) + (e.kitchen || 0) + 1.5 * (e.exe || 0) +
            Math.min(0, 2.5 - (e.alc || 0)) + // drinks past 2.5 cost a point each
            (e.bathroom || 0) + (e.house || 0) + 2 * (e.cook || 0) +
            1.5 * (e.litter || 0) + 1.5 * (e.fountain || 0));
    }

    const OUT_POINTS = [0, 1, 1.5, 2];
    const FIGHT_COST = { 0.5: 1, 1: 2, 2: 3, 3: 4 };
    const THUMBS = { down: 0.5, side: 0.8, up: 1, up2: 1.2, up3: 1.5 };

    // time together, less a fight, times how it went (the thumbs only count
    // when there was cafe, an outing or TV to rate)
    function pointsAbi(e) {
        const base = (e.cafe || 0) + OUT_POINTS[e.out || 0] + 0.25 * (e.play || 0) - (FIGHT_COST[e.conf] || 0);
        const rated = e.cafe || e.out || e.play;
        return up(base * (rated && THUMBS[e.quality] ? THUMBS[e.quality] : 1));
    }

    function iconName(item, i) {
        if (item.names) return item.names[i - 1];
        return item.n > 1 ? `${item.name} ${i}` : item.name;
    }

    // ---- storage: hobby-server ----------------------------------------------------

    let data = {}; // date → entry, as the server last gave it plus edits since

    function entryOf(date) {
        return data[date] || {};
    }

    // A change shows at once; the day's whole entry then goes to the server.
    function setValue(date, key, value) {
        const entry = { ...entryOf(date) };
        const empty = value === 0 || value === false || value === null || value === undefined || value === '' ||
            (typeof value === 'object' && Object.keys(value).length === 0);
        if (empty) delete entry[key];
        else entry[key] = value;
        if (Object.keys(entry).length) data[date] = entry;
        else delete data[date];
        queueSave(date);
    }

    async function fetchDays(from, to) {
        const r = await fetch(`${API}?from=${from}&to=${to}`, { cache: 'no-store' });
        if (!r.ok) throw new Error(`calendar: ${r.status}`);
        const out = {};
        for (const d of (await r.json()).days) out[d.date] = d.entry;
        return out;
    }

    // One save at a time; a newer edit of a day replaces its unsent one. A
    // failure keeps the day queued and retries; a 400 is the server refusing
    // the entry itself (no retry — it stays refused until that day next
    // saves). The red dot shows while either is true; its title says why.
    const pending = new Map();
    const refused = new Map(); // date → the server's reason
    let saving = false;
    let failures = 0;
    let retryTimer = null;
    let retrying = '';
    let loadProblem = '';

    function queueSave(date) {
        pending.set(date, entryOf(date));
        flush();
    }

    async function flush() {
        if (saving || retryTimer || !pending.size) return;
        const [date, entry] = pending.entries().next().value;
        pending.delete(date);
        saving = true;
        let error = null;
        try {
            const r = await fetch(`${API}/${date}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(entry)
            });
            const body = await r.text();
            if (r.status === 400) {
                let why = body;
                try { why = JSON.parse(body).error; } catch (e) { /* plain text */ }
                refused.set(date, why);
                console.error(`calendar: ${date} refused: ${why}`);
            } else if (!r.ok) {
                error = r.status === 401 ? 'signed out' : `error ${r.status}`;
            } else {
                refused.delete(date);
            }
        } catch (e) {
            error = e.message || 'offline';
        }
        saving = false;
        if (error) {
            console.error(`calendar: saving ${date}: ${error}`);
            if (!pending.has(date)) pending.set(date, entry);
            retrying = error;
            retryTimer = setTimeout(() => {
                retryTimer = null;
                flush();
            }, RETRY_MS[Math.min(failures++, RETRY_MS.length - 1)]);
        } else {
            failures = 0;
            retrying = '';
            if (!pending.size) importDone();
        }
        showSync();
        flush();
    }

    // The red dot (card header and dialog header) while something is unsaved.
    function showSync() {
        const text = retrying ? `Not saved (${retrying}) — retrying` :
            refused.size ? `Not saved: ${[...refused.values()][0]}` : loadProblem;
        document.querySelectorAll('.cal-sync').forEach((dot) => {
            dot.hidden = !text;
            dot.title = text;
        });
    }

    window.addEventListener('beforeunload', (e) => {
        if (pending.size || saving) e.preventDefault();
    });

    // The first prototype's days, in this browser: each one the server
    // doesn't have yet is uploaded, then the old key is kept as a backup.
    let importing = null;

    function localDays() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORE) || 'null');
            return raw && typeof raw === 'object' ? raw : null;
        } catch (e) {
            return null;
        }
    }

    function importLocal(local) {
        const WORDS = { bad: 'down', eh: 'side', okay: 'side', good: 'up', great: 'up2', amazing: 'up3' };
        importing = [];
        for (const [date, entry] of Object.entries(local)) {
            if (!entry || !Object.keys(entry).length || data[date]) continue;
            const e = { ...entry };
            if (WORDS[e.quality]) e.quality = WORDS[e.quality];
            data[date] = e;
            importing.push(date);
            pending.set(date, e);
        }
        if (importing.length) flush();
        else importDone();
    }

    function importDone() {
        if (!importing || importing.some((d) => pending.has(d))) return;
        try {
            const raw = localStorage.getItem(STORE);
            if (raw !== null) {
                localStorage.setItem(`${STORE}-uploaded`, raw);
                localStorage.removeItem(STORE);
            }
        } catch (e) { /* storage unavailable */ }
        importing = null;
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

    // the last day that takes entries: tomorrow (an extra workout after
    // midnight, logged ahead)
    function lastOpen() {
        return addDays(todayISO(), 1);
    }

    function longDate(s) {
        const d = parse(s);
        return `${WEEKDAYS[d.getDay()]}, ${MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
    }

    // ---- the card ---------------------------------------------------------------

    let card = null;
    let abiCard = null; // Abi's Calendar: her workouts, logged from Andrew's
    let shownToday = null;

    const WEEKDAY_ROW = '<div class="cal-weekdays">' + ['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d) => `<span>${d}</span>`).join('') + '</div>';

    function mount() {
        card = document.createElement('section');
        card.className = 'chart-card calendar-card';
        card.innerHTML = `<header><h2>Calendar</h2><span class="cal-sync" hidden></span></header>${WEEKDAY_ROW}<div class="cal-grid"></div>`;
        abiCard = document.createElement('section');
        abiCard.className = 'chart-card calendar-card abi-calendar-card';
        abiCard.innerHTML = `<header><h2>Abi's Calendar</h2></header>${WEEKDAY_ROW}<div class="cal-grid"></div>`;
        const sabbatical = document.querySelector('.sabbatical-card');
        if (sabbatical) sabbatical.after(card);
        else document.querySelector('main').prepend(card);
        card.after(abiCard);
        card.querySelector('.cal-grid').addEventListener('click', (e) => {
            const day = e.target.closest('button.cal-day[data-date]');
            if (day) openDay(day.dataset.date);
        });
        renderGrid();
        // roll the weeks over at midnight
        setInterval(() => {
            if (todayISO() !== shownToday) refresh();
        }, 60 * 1000);
        // pick up changes made elsewhere (Abi sees Andrew's days)
        setInterval(refresh, REFRESH_MS);
        document.addEventListener('visibilitychange', () => {
            if (document.visibilityState === 'visible') refresh();
        });
    }

    function gridStart(today) {
        return addDays(today, -parse(today).getDay() - 7 * WEEKS_BEFORE);
    }

    // the days to load: the grid, and far enough back for the schedule
    function loadFrom(today) {
        const a = gridStart(today);
        const b = addDays(today, -HISTORY_DAYS);
        return a < b ? a : b;
    }

    // Reload the days shown, unless something local isn't saved yet.
    async function refresh() {
        if (pending.size || saving || (dialog && dialog.open)) return;
        try {
            const today = todayISO();
            data = await fetchDays(loadFrom(today), lastOpen());
        } catch (e) {
            console.error(e);
        }
        renderGrid();
    }

    function daysBetween(a, b) {
        return Math.round((parse(b) - parse(a)) / 86400000);
    }

    // chore → its due date (the last time it was done + every)
    function schedule(today) {
        return RECURRING.map((chore) => {
            let last = null;
            for (const [date, entry] of Object.entries(data)) {
                if (chore.done(entry) && (!last || date > last)) last = date;
            }
            return { chore, due: last ? addDays(last, chore.every) : today };
        });
    }

    // A day's chore icons (top right): grey where one was done; in colour on
    // its due day, or — due or late — on today.
    function choresHTML(date, today, due) {
        let html = '';
        for (const { chore, due: on } of due) {
            const entry = data[date];
            let state = null;
            let when;
            if (entry && chore.done(entry)) {
                state = 'past';
                when = 'done';
            } else if (on > today && date === on) {
                state = 'upcoming';
                when = `due ${MONTHS[parse(on).getMonth()]} ${parse(on).getDate()}`;
            } else if (on <= today && date === today) {
                const late = daysBetween(on, today);
                state = late === 0 ? 'due' : late === 1 ? 'late' : 'urgent';
                when = late === 0 ? 'due today' : `${late} day${late === 1 ? '' : 's'} overdue`;
            }
            if (state) html += `<span class="cal-alert is-on is-${state}" data-chore="${chore.id}" title="${chore.name} — ${when}">${svg(chore.icon)}</span>`;
        }
        return html;
    }

    // Center: the day's points, his then hers. Bottom left: social (a sweat
    // drop on it when it was taxing). Bottom right: drinks, as bottles.
    function dayHTML(date, today, due) {
        const e = data[date];
        let html = `<span class="cal-alerts">${choresHTML(date, today, due)}</span>`;
        if (!e) return html;
        // a score of 0 or less isn't shown
        const me = pointsMe(e);
        const abi = pointsAbi(e);
        if (me > 0 || abi > 0) {
            html += `<span class="cal-pts" title="Points: ${me} · Abi: ${abi}">` +
                (me > 0 ? `<b class="me">${me}</b>` : '') + (abi > 0 ? `<b class="abi">${abi}</b>` : '') + '</span>';
        }
        if (e.soc) {
            html += `<span class="cal-soc is-on" title="Social${e.soc_taxing ? ', taxing' : ''}">${svg('group')}` +
                (e.soc_taxing ? `<span class="cal-drop">${svg('drop')}</span>` : '') + '</span>';
        }
        if (e.alc) {
            const bottle = (half) => `<span class="cal-bottle is-on${half ? ' is-half' : ''}">${svg('bottle')}</span>`;
            html += `<span class="cal-drinks" title="${e.alc} drinks">${bottle(false).repeat(Math.floor(e.alc))}${e.alc % 1 ? bottle(true) : ''}</span>`;
        }
        return html;
    }

    function renderGrid() {
        const today = todayISO();
        const open = lastOpen();
        shownToday = today;
        const start = gridStart(today);
        const total = 7 * (WEEKS_BEFORE + 1 + WEEKS_AFTER);
        const due = schedule(today);
        let mine = '';
        let hers = '';
        for (let i = 0; i < total; i++) {
            const date = addDays(start, i);
            const cls = 'cal-day' + (date === today ? ' is-today' : '') + (date > today ? ' is-future' : '');
            const head = `data-date="${date}" title="${longDate(date)}"><span class="cal-date">${parse(date).getDate()}</span>`;
            mine += date <= open
                ? `<button type="button" class="${cls}" ${head}${dayHTML(date, today, due)}</button>`
                : `<div class="${cls}" ${head}${dayHTML(date, today, due)}</div>`;
            const workouts = (data[date] && data[date].abi_exe) || 0;
            hers += `<div class="${cls}" ${head}<span class="cal-abi-exe is-on" title="${workouts ? (workouts === 1 ? 'Mini workout' : 'Full workout') : ''}">` +
                svg('dumbbellPink').repeat(workouts) + '</span></div>';
        }
        card.querySelector('.cal-grid').innerHTML = mine;
        abiCard.querySelector('.cal-grid').innerHTML = hers;
    }

    // a change can move a chore's alert to another day: redraw them all
    function renderDay() {
        if (card) renderGrid();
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
        } else if (item.kind === 'numbers') {
            inner = item.fields.map((f) => `<input class="cal-num d-${f}" data-key="${item.key}" data-field="${f}" type="number" inputmode="decimal" min="0" step="0.5" title="${f}" aria-label="${f}">`).join('');
        }
        return `<div class="cal-set cal-${item.kind}" data-set="${item.key}">${inner}</div>`;
    }

    // chips → lines of chips, split at each 'break'
    function lines(chips) {
        const out = [[]];
        for (const chip of chips) {
            if (chip === 'break') out.push([]);
            else out[out.length - 1].push(chip);
        }
        return out;
    }

    function buildDialog() {
        dialog = document.createElement('dialog');
        dialog.className = 'cal-dialog';
        dialog.innerHTML = '<div class="cal-dialog-head">' +
            '<div class="cal-dialog-when"><span class="cal-dialog-weekday"></span><h3 class="cal-dialog-title"></h3></div>' +
            '<button type="button" class="cal-nav cal-prev" title="Previous day">‹</button>' +
            '<button type="button" class="cal-nav cal-next" title="Next day">›</button>' +
            '<span class="cal-sync" hidden></span>' +
            '<button type="button" class="cal-close" title="Close">✕</button></div>' +
            '<div class="cal-dialog-body">' +
            GROUPS.map((g) => `<section class="cal-group cal-group-${g.id}"><h4 class="cal-group-name">${g.name}</h4><div class="cal-lines">` +
                lines(g.chips).map((line) => '<div class="cal-chips">' +
                    line.map((chip) => `<div class="cal-chip">${chip.map(controlsHTML).join('<span class="cal-chip-sep"></span>')}</div>`).join('') +
                    '</div>').join('') +
                '</div></section>').join('') +
            '</div>';
        dialog.querySelector('.cal-close').addEventListener('click', () => dialog.close());
        dialog.querySelector('.cal-prev').addEventListener('click', () => step(-1));
        dialog.querySelector('.cal-next').addEventListener('click', () => step(1));
        dialog.addEventListener('click', (e) => {
            if (e.target === dialog) return dialog.close(); // the backdrop
            const ic = e.target.closest('.cal-ic');
            if (ic) press(ITEMS.find((x) => x.key === ic.dataset.key), +ic.dataset.i, e, ic);
        });
        dialog.addEventListener('mouseover', (e) => preview(e.target.closest('.cal-ic')));
        dialog.addEventListener('mouseleave', () => preview(null));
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
        showSync();
    }

    // Under the pointer, an icon previews its colors — in an accumulating row
    // (levels, bottles) every icon up to it, as a click would light them.
    function preview(ic) {
        dialog.querySelectorAll('.cal-ic.is-preview').forEach((x) => x.classList.remove('is-preview'));
        if (!ic || !editable) return;
        const item = ITEMS.find((x) => x.key === ic.dataset.key);
        const upTo = item.kind === 'level' || item.kind === 'bottles';
        const i = +ic.dataset.i;
        ic.closest('.cal-set').querySelectorAll('.cal-ic').forEach((x) => {
            if (upTo ? +x.dataset.i <= i : x === ic) x.classList.add('is-preview');
        });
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
        dialog.querySelector('.cal-next').disabled = addDays(openDate, 1) > lastOpen();
    }

    function openDay(date) {
        if (!dialog) buildDialog();
        openDate = date;
        const d = parse(date);
        dialog.querySelector('.cal-dialog-weekday').textContent = WEEKDAYS[d.getDay()];
        dialog.querySelector('.cal-dialog-title').textContent = `${MONTHS_LONG[d.getMonth()]} ${d.getDate()}`;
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
        if (next > lastOpen()) return;
        openDay(next);
    }

    // ---- who sees it ---------------------------------------------------------------

    let editable = false;

    // 'edit' (admin on the calendar site), 'view' (any other role there but
    // anonymous) or null.
    function accessOf(me) {
        const roles = ((me && me.roles) || []).filter((r) => r.website === SITE && r.role !== 'anonymous');
        if (!roles.length) return null;
        return roles.some((r) => r.role === 'admin') ? 'edit' : 'view';
    }

    async function begin(me) {
        const level = accessOf(me);
        if (card || !level) return;
        editable = level === 'edit';
        const today = todayISO();
        const local = editable ? localDays() : null;
        let from = loadFrom(today);
        if (local) for (const d of Object.keys(local)) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d < from) from = d;
        mount();
        try {
            data = await fetchDays(from, lastOpen());
        } catch (e) {
            console.error(e);
            loadProblem = "Couldn't load the calendar";
            showSync();
        }
        if (local) importLocal(local);
        renderGrid();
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
    window.__calendar = { GROUPS, ICONS, RECURRING, pointsMe, pointsAbi, get data() { return data; }, get pending() { return pending.size + (saving ? 1 : 0); }, openDay, todayISO };
})();
