# ig-convo-downloader

Saves an Instagram DM conversation to a text file. Instagram's web page only
keeps the messages near the scroll position in the DOM, so nothing can be
copied or scraped from saved HTML; `snippet.js` runs in the user's own tab,
scrolls up, collects each message as it renders, and downloads the result.

You cannot run it yourself: it has to be pasted into the browser's developer
console by the user. Your job is to hand it over and pick up the file.

## Running it for the user

1. **How far back?** Ask for the oldest day to include, or the whole
   conversation. Skip the question if they already said.
2. **Give them the snippet.** Read `snippet.js` and print all of it in one
   `js` code block, with the `SINCE` line set:
   - a cutoff: `const SINCE = '20260922';` (YYYYMMDD, that day is included)
   - everything: leave `const SINCE = '';`

   Do not edit `snippet.js` on disk for this; only the copy you print.
3. **Tell them what to do with it:**
   - open the conversation on instagram.com and scroll to the bottom
   - open the developer console (F12 → Console); in Firefox, type
     `allow pasting` and press Enter first
   - paste the snippet, press Enter, and leave the tab alone
4. **Tell them how to stop it.** Typing this in the same console stops the
   scrolling and still downloads what was collected:

   ```js
   window.__stop = true
   ```

   Reloading the tab instead throws the collected messages away.
5. **Wait for "Done".** The console prints `N messages… back to YYYY-MM-DD`
   as it goes and ends with `Done: N messages (...) → ig-convo-<stamp>.txt`.
   Without a cutoff it runs until it has sat at the top for about 20 seconds
   with nothing new loading.
6. **Collect the file.** The browser saves it to its download folder; a page
   cannot choose where. Move it straight away:

   ```sh
   ./collect.sh        # → /tmp/ig-convo/ig-convo-<stamp>.txt
   ```

   Work from the path it prints. `/tmp/ig-convo` is mode 700 and is cleared
   on reboot.

## Privacy

- The download is a private conversation. Keep it in `/tmp/ig-convo`: never
  copy it into a repo, never commit it, never send it to an outside service.
- This repo is public. No conversation text, usernames or dates from a real
  conversation go into any file here, including tests and examples.
- If the user wants to keep a copy, they choose where.

## What the output looks like

```
--- 2026-09-22 · Sep 22, 2026, 2:31 AM ---
someuser: message text
otheruser: reply text
```

Separators carry the resolved date first, because Instagram's own labels are
relative ("5:47 PM", "Fri 11:25 AM") and stop meaning anything a week later.

Limits: photos, reels and voice notes come out as `[attachment]` plus any
link; the quoted snippet on a reply is dropped; a message arriving mid-run
can misorder a few lines.

## When it breaks

It depends on Instagram's markup (`role="article"` messages, the
`React to message from <user>` label, `span[dir="auto"]` time separators), so
expect it to drift. Ask the user to right-click one message → Inspect → copy
the outer HTML of the few rows around it, and fix the selectors from that.
Do not ask for the whole page: it is huge and carries session tokens.
