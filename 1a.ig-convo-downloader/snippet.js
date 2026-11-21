// Instagram DM conversation downloader.
//
// Paste into the DevTools console on instagram.com with the conversation open
// and scrolled to the bottom. Instagram only keeps the messages near the
// scroll position in the page, so this scrolls up for you, collects each
// message as it appears, and downloads the lot as ig-convo-<timestamp>.txt.
//
// Stop early (and still get the file):   window.__stop = true

(async () => {
  // Oldest day to keep, as 'YYYYMMDD'. Scrolling stops once it is passed.
  // '' = the whole conversation.
  const SINCE = '';

  if (SINCE && !/^\d{8}$/.test(SINCE)) return console.error('SINCE must be YYYYMMDD or empty');
  let cutoff = Number(SINCE) || 0;
  window.__stop = false;

  const sleep = ms => new Promise(r => setTimeout(r, ms));

  // --- dates -------------------------------------------------------------
  // Instagram's separators are relative: "5:47 PM" (today), "Yesterday 5:47 PM",
  // "Fri 11:25 AM" (past week), "Sep 22, 2026, 2:31 AM". Resolve each to a day
  // number (20260922) so it can be compared with the cutoff; null = no idea.
  const DOW = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const num = d => d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();
  const iso = n => `${String(n).slice(0, 4)}-${String(n).slice(4, 6)}-${String(n).slice(6)}`;
  const dayOf = label => {
    const timed = /\d{1,2}:\d{2}(\s*[ap]\.?m\.?)?\s*$/i;
    if (!timed.test(label)) return null;
    const rest = label.replace(timed, '').trim().replace(/,$/, '').trim();
    const d = new Date(today);
    if (!rest || /^today$/i.test(rest)) return num(d);
    if (/^yesterday$/i.test(rest)) { d.setDate(d.getDate() - 1); return num(d); }
    const wd = DOW.indexOf(rest.slice(0, 3).toLowerCase());
    if (wd >= 0 && /^[a-z]+\.?$/i.test(rest)) {
      d.setDate(d.getDate() - (((d.getDay() - wd + 7) % 7) || 7));
      return num(d);
    }
    const hasYear = /\d{4}/.test(rest);
    const p = new Date(hasYear ? rest : `${rest}, ${d.getFullYear()}`);
    if (isNaN(p)) return null;
    p.setHours(0, 0, 0, 0);
    if (!hasYear && p > d) p.setFullYear(p.getFullYear() - 1);
    return num(p);
  };
  // --- /dates ------------------------------------------------------------

  const first = document.querySelector('[role="article"][aria-roledescription="message"]');
  if (!first) return console.error('Open a conversation first');

  // The list is the first ancestor with lots of children; the scroller is the
  // first scrollable ancestor of that.
  let list = first;
  while (list.parentElement && list.children.length < 10) list = list.parentElement;
  let scroller = list;
  while (scroller && !(scroller.scrollHeight > scroller.clientHeight + 50 &&
         /auto|scroll/.test(getComputedStyle(scroller).overflowY))) scroller = scroller.parentElement;
  if (!scroller) return console.error('Could not find the scroll area');

  const seen = new Map();   // rows from the bottom -> message; stable while older rows load on top
  let oldest = 0;           // oldest separator day seen so far
  const grab = () => {
    const rows = [...list.children], n = rows.length;
    rows.forEach((row, i) => {
      const arts = row.querySelectorAll('[role="article"]');
      if (!arts.length) return;
      const time = [...row.querySelectorAll('span[dir="auto"]')]
        .filter(s => !s.closest('[role="group"]')).map(s => s.textContent.trim())[0] || '';
      const day = time ? dayOf(time) : null;
      if (day && (!oldest || day < oldest)) oldest = day;
      const who = (row.querySelector('[aria-label^="React to message from "]')
        ?.getAttribute('aria-label') || '').replace('React to message from ', '') || '?';
      const text = [...arts].map(art => {
        const c = art.cloneNode(true);
        c.querySelectorAll('img[alt]').forEach(img => img.replaceWith(img.alt));
        const t = [...c.querySelectorAll('div[dir="auto"]')].map(d => d.textContent).join('\n').trim();
        const links = [...art.querySelectorAll('a[href]')].map(a => a.href).join(' ');
        return t || `[attachment] ${links}`.trim();
      }).join('\n');
      seen.set(n - i, { time, day, who, text });
    });
  };

  const passed = () => cutoff && oldest && oldest < cutoff;
  let idle = 0;
  while (idle < 10 && !window.__stop && !passed()) {
    grab();
    const count = list.children.length, prev = scroller.scrollTop;
    scroller.scrollBy(0, -scroller.clientHeight * 0.8);
    await sleep(500);
    grab();
    if (Math.abs(scroller.scrollTop - prev) < 2) {      // at the top: wait for older messages
      await sleep(1500);
      idle = list.children.length === count ? idle + 1 : 0;
    } else idle = 0;
    console.log(`${seen.size} messages…` + (oldest ? ` back to ${iso(oldest)}` : ''));
  }

  if (cutoff && !oldest) {
    console.warn('No date separator could be read, so SINCE was ignored: keeping everything');
    cutoff = 0;
  }

  // Oldest first. A separator sits on the first message of its block, so the
  // day carries forward until the next one.
  const out = [];
  let day = 0, kept = 0;
  for (const [, m] of [...seen.entries()].sort((a, b) => b[0] - a[0])) {
    if (m.day) day = m.day;
    if (cutoff && day < cutoff) continue;
    if (m.time) out.push(`\n--- ${m.day ? iso(m.day) + ' · ' : ''}${m.time} ---`);
    out.push(`${m.who}: ${m.text}`);
    kept++;
  }

  const t = new Date(), p2 = v => String(v).padStart(2, '0');
  const stamp = `${num(t)}-${p2(t.getHours())}${p2(t.getMinutes())}${p2(t.getSeconds())}`;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([out.join('\n') + '\n'], { type: 'text/plain' }));
  a.download = `ig-convo-${stamp}.txt`;
  a.click();
  const why = window.__stop ? 'stopped by you' : passed() ? `reached ${iso(cutoff)}` : 'reached the top';
  console.log(`Done: ${kept} messages (${why}) → ig-convo-${stamp}.txt`);
})();
