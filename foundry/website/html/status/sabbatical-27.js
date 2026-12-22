// Sabbatical '27 — a temporary card at the top of the status page: one
// column of squares per day. Squares are counted by hobby-server
// (GET /status/api/sabbatical, keyed by type; its scales — minutes per
// square, the health formula — are dated there, in sabbatical.go); the
// grid is tuft's grid-of-squares (vendor/, re-vendor with
// scripts/vendor-tuft.sh). The key icon in the header lists the types.
//
// To remove after the sabbatical: delete this file and, in index.html, its
// <script> plus the vendor/grid-of-squares <link> and <script>.
(function () {
    'use strict';

    // Hide the card after this date ('YYYY-MM-DD'); null = keep showing.
    const SHOW_UNTIL = null;

    // 2026-12-17: the second scale. Columns grow to 36 (48 at first, too high), every cap comes
    // off (they balanced limited days; the days aren't limited now), and
    // the server's abi and health scales change the same day.
    const SCALE2 = '2026-12-17';

    const SETTINGS = {
        // Squares before the sabbatical don't count.
        start: '2026-10-22',
        // Higher rank sits lower in a day's column; max caps what a day
        // earns, before bulldozing — until its maxChanges lift it.
        schema: [
            { type: 'writing', color: '#3e7b3a', rank: 8, bulldoze: true, max: 8, maxChanges: [{ from: SCALE2, max: null }] },
            { type: 'netflix', color: 'red', rank: 7, bulldoze: true, label: 'study' },
            { type: 'crucial-conversations', color: 'orange', rank: 6, bulldoze: true, label: 'self-improvement' },
            { type: 'staff-engineer', color: 'white', rank: 5, bulldoze: true, label: 'staff-level study' },
            { type: 'abi', color: '#9fd65c', rank: 4, bulldoze: true, max: 3, maxChanges: [{ from: SCALE2, max: null }],
              dance: { squares: 14, days: 7 } },
            { type: 'petcare', block: 'kitty', rank: 3, bulldoze: true, dance: { squares: 5, days: 14 } },
            { type: 'health', color: 'yellow', rank: 2, bulldoze: true },
            { type: 'editing', color: 'brown', rank: 1, bulldoze: true },
            { type: 'reading', color: 'purple', rank: 0, bulldoze: true }
        ],
        height: 20,
        heightChanges: [{ from: SCALE2, height: 36 }],
        // Weekends are short days: 12 from the same date (overflow
        // bulldozes into Monday as usual).
        weekendHeightChanges: [{ from: SCALE2, height: 12 }],
        // Days off: unearned squares up to fill × height show as darker
        // grey squares on top of the real ones (they never bulldoze); on a
        // full day off the real squares are drawn as rainbows — a bonus.
        holidays: [
            { date: '2026-10-31', fill: 1 },
            { date: '2026-11-01', fill: 0.5 },
            { date: '2026-11-02', fill: 0.5 },
            { from: '2026-11-03', to: '2026-11-08', fill: 1 }
        ],
        bulldozeMode: 'proportional',
        lookahead: 0.2,
        legend: false,
        tooltip: 'counts',
        todayMarker: true
    };

    const API = '/status/api/sabbatical';
    const REFRESH_MS = 5 * 60 * 1000;

    function localToday() {
        const d = new Date();
        const pad = (n) => String(n).padStart(2, '0');
        return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
    }

    if (SHOW_UNTIL && localToday() > SHOW_UNTIL) return;
    if (!window.Tuft || !window.Tuft.GridOfSquares) return;
    const GOS = window.Tuft.GridOfSquares;

    const card = document.createElement('section');
    card.className = 'chart-card sabbatical-card';
    card.innerHTML = `<header><h2>Sabbatical '27</h2>${GOS.renderKeyHTML(SETTINGS)}</header><div class="sabbatical-grid"></div>`;
    document.querySelector('main').prepend(card);

    const grid = GOS.mount(card.querySelector('.sabbatical-grid'), SETTINGS);
    const types = SETTINGS.schema.map((t) => t.type);

    async function load() {
        try {
            const response = await fetch(API);
            if (!response.ok) throw new Error(`API error: ${response.status}`);
            const data = await response.json();
            grid.clear();
            for (const day of data.days) {
                for (const type of types) {
                    if (day[type] > 0) grid.add(day.date, type, day[type]);
                }
            }
            grid.render();
        } catch (error) {
            console.error('Sabbatical grid:', error);
        }
    }

    load();
    setInterval(load, REFRESH_MS);
})();
