# bap — bongo cat baps a table

Single-page toy at andrewcheong.com/bap/. Bongo cat (real art from
bongo.cat, black-on-white) baps a table; a blue cup rattles and drifts
right until it falls off the edge and shatters. An event will hook onto
the shatter later.

- Auth: the SHARED auth system (see `~/src/hobby-server/docs/SHARED_AUTH.md`).
  Login form POSTs to `/admin/api/login`; any logged-in user can play.
  `_invite/index.html` is the bap-skinned invite page (a skin over
  `/admin/assets/setpw.js`); password resets use the default
  `/admin/_reset/` page.
- Backend pair: hobby-server's `bap` project (`internal/bap/`,
  `liquibase/bap/`). `GET/PUT /bap/api/state` (Apache maps to
  `/api/bap/state`) persists per-user `{cup_x, baps, broken, shatters}`;
  `cup_x` is a fraction of the table span (0 home, 1 edge).
- Art: `img/*.png` are the original bongo.cat sprites (@StrayRogue /
  @DitzyFlama, credited in the footer). Each is an 800×900 frame; the
  1600-wide files hold the down/open frame at x offset −800
  (`.layer.down`). Table, cup, shards are inline SVG in the same marker
  style. The cat sits at the head of a very long table: the far edge
  (which it baps) runs right under its chin, and the front rim sweeps
  from the right corner down-left off screen. A `clip-path` on `#cat`
  hides the sprites' low-slung slam paws/beans, which were drawn for
  bongo.cat's tall instruments. The table is a side view in light birch:
  near-level front rim, thick slab with a visible right end face, two
  square 3D legs (front + side face). The cup starts in the cat's line
  of sight, rides a track parallel to the far edge, and tips off the rim
  at x~545 (under the cat's right paw). Left of the cup's home, in the
  foreground, stands an apology: a glass vase of red roses with a
  "sorry" card, duct-taped to the table (an X of torn strips over the
  foot). It buzzes in place on a bap and the stems whip on a spring,
  but it never drifts or falls. Right of the cup's track, toward the
  corner, a Dolfin "Poivre rose" chocolate bar lies flat on a birthday
  card — both drawn in the table plane (`PLANE` matrix: x along the far
  edge, y toward the viewer, foreshortened like the floor), the bar's
  top face being the underside raised 7px; one strip of duct tape
  (`chocTape`, sampled in the bar's frame and lifted over the top, long
  enough to stick to the table past the card at both ends) holds it
  down. Clicking the bar opens `#card`, a greeting-card modal
  (click/Esc closes; Space doesn't bap while it's open): the card
  (`.fold`, same 164:128 proportions as the card on the table)
  carries the same flat bar with a candle (`drawCardArt`), and behind
  its lower-right corner lies `.pack`, a large readable replica of the
  real sleeve (static SVG 300×550 + `drawPackSprig`; Great Vibes /
  Playfair Display / Cormorant Garamond / Montserrat from Google Fonts,
  large text real, fine text small but real, seal ring = dashes).
  To the right of the birch table stands a red-felt pool table
  (`drawPool`, its own `#poolSvg` layer): same height, parallel to the
  birch table, its far short rail in line with the far edge the cat
  baps (`FAR_EDGE_Y`). Both tables share ONE two-point perspective:
  a level horizon at `HORIZON_Y`; every edge running the way the far
  edge does (the pool table's short rails too) aims at the point where
  the far edge's line meets the horizon; every edge running the way
  the birch rim does (the long rails too) aims at `RIM_VP`, where the
  rim's line meets it; sizes grow with the distance below the horizon,
  heights stay plumb. The birch table's paths are untouched — they are
  the two lines the vanishing points come from. So on screen the rails
  are NOT parallel to the rim: rim, left rail and right rail fan out
  from `RIM_VP`, and the gap between the tables widens toward the
  viewer. The table is placed in table coordinates (u along the far
  rail, v along the long rails, h up) through `pq()`: a parallel
  drawing (`POOL_U`, `POOL_V`) pushed away from the far-left corner by
  `s = d / (d - y)` (d = the corner's distance below the horizon, y =
  how far below the corner the point sits in the parallel drawing);
  `poolScale` = px per unit at a point, used for the balls. A higher
  `HORIZON_Y` is a stronger perspective; at -5542 the near rail is 25%
  longer than the far one. `POOL.K` and `POOL.LEN` are solved so the
  table still measures like a pool table on screen (short rails
  average 1200px, long ones 1.81x that, playing surface 2:1) — re-solve
  them if `HORIZON_Y` or `POOL.X` moves, don't eyeball. History, all
  Andrew: (1) 2026-12-08 `PLANE`'s half depth read as square ("not the
  proportion of a pool table"); (2) a parallel drawing at full depth
  was "very nice" but "totally parallel looks a little weird ...
  closer to the bottom of the screen slightly larger"; (3) a mild
  perspective of the pool table's OWN (centre line parallel to the
  rim) — wrong: the gap between the tables narrowed toward the viewer;
  (4) 2026-12-11 "the parallel edges of the two tables and the flush
  edge of the cat's edge and far edge of the pool table don't look
  straight ... fix the pool table to have proper perspective" → the
  shared vanishing points above. Lesson: perspective is a property of
  the scene, not of one object.
  The bed lies `POOL.DROP` below the rail tops and everything below
  the rail tops is clipped to the opening between the cushions
  (`mouth`, cut back at 45 degrees at the six pockets). 15 balls
  racked on the foot spot at the far end, cue ball, a cue over the
  near rail, chalk. The gap between the tables (`POOL.X`) keeps the
  cup's fall and wreck in plain view; the pool layer sits above the
  cup layer (what falls off the birch table lands behind it) and does
  not shake on a bap. With it on, `fit()` fits `POOL_FIT` (out to the
  table's far right corner, down to its near end), so the cat scene
  shrinks to about two thirds on a desktop, more on a phone.
  `TABLE_OPTS` in index.html picks what stands in the scene (`vase`,
  `sorry`, `choc`, `bar`, `pool`); the sorry card has been off since
  2026-09-22, `choc` (on 2026-11-16) off again since 2026-12-08,
  `pool` has never been on. `bar` (on since 2026-12-11, tampopo's
  ask via Andrew: "the chocolate bar back, but not with the card") is
  the same bar in the same spot and turn with no card under it
  (`drawChocBar`): one strip of tape sticks it straight to the table,
  it opens nothing, and a click on it baps like a click on the cup.
  `choc` wins if both are on. `?test=flowers` forces the vase + sorry
  card, `?test=choc` the chocolate on its card, `?test=bar` the bare
  bar, `?test=pool` the pool table, without touching the flags; these
  dressing hooks still load cup state (the cup-owning hooks don't) and
  combine with commas, also with one cup-owning hook:
  `?test=pool,choc,broken`.
  Physics: near-real gravity
  (1px ~ 1mm), baps only move a grounded cup, but a bap can resonantly
  catch a cup that's just about to land. Scene space is 1800×1000,
  scaled to the viewport.
- Only the birch table baps (Andrew, 2026-12-08: "only clicking the
  table baps the table, not anywhere else like the pool table"): the
  pointerdown listener sits on `#tableG` (top, slab, leg; `pointer-events:
  visiblePainted` inside the click-through `#tableAndCup`), and every
  layer above it is `pointer-events: none`, so a click on the cup or the
  vase lands on the table under it. White space, the cat and the pool
  table do nothing. Space still baps.
- NO UI chrome (per Andrew: private site) — no title, counter, credit,
  or logout; just cat/table/cup plus the login overlay when logged out.
  A broken cup resets to home on refresh (shatters still counts).
- Visual test hooks: `?test=down`, `?test=mid`, `?test=broken`,
  `?test=hearts`, `?test=picks`, `?test=flowers`, `?test=choc`,
  `?test=bar`, `?test=pool`; `?cup=blue|green|pink` picks the cup.
  Sounds are WebAudio-synthesized; no audio assets.
