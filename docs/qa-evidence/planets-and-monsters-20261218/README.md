# Make 10 and Monster Math · 18 December 2026

[Before and after](index.html) · [Test results](results.json) · [Make 10](https://dinospace.netlify.app/#/play/make10) · [Monster Math](https://dinospace.netlify.app/#/play/math)

## What changed

- In Make 10, touch an empty ring to add a blue planet, slide across several or tap a blue planet to remove it. The total changes as you go. Filling ten directly completes the turn. A number choice lets you check a guess and see extra planets. Undo removes the most recent planet. The game remembers individual rings and can still read older number guesses.
- In Monster Math, tap a toy or drag it to the monster. Its eyes follow the toy. Numbered spots show the order and the counter shows how many it has received. Undo returns a toy. Later episodes let you bring counters in, take them away and move the monster one jump at a time in a story.
- The first five answers move on automatically. Pause holds the result, Next skips the wait and Last turn reopens the previous example. The sixth answer waits for the child to finish. Existing Back, Refresh, profile boundaries and the six-stop Arithmetic path remain in place.

## Checks

Runtime `24cd27e7`, worker v181. Production build, targeted lint and 883 automated tests passed. The release used the existing pinned Netlify gateway and the same immutable Vercel build on draft and public. Results include the deployment IDs and digests of 12 served files verified against the immutable backend.

Luna and Terra each started fresh on both the hosted draft and live site. Each completed the first six rounds in both games on a touch phone layout (390×844), touch iPad layout (820×1180) and desktop (1440×900). They used silent headless Chromium with software WebGL, including reduced motion at tablet size. They tested touch, mouse, keyboard, mistakes, hints, Undo, pause, review, automatic advance, refresh, progress, Back, onward navigation and replay. Terra checked screen bounds, hit targets and media playing events. Luna compared the first transition with clip end events. The runs used synthetic profiles and blocked provider requests. These are emulations. Sound was muted, so voice quality and physical hardware remain unverified.

The separate fallback runs completed six Make 10 rounds and all eighteen Monster Math rounds per size, including reload, new episodes, story jumps and replay. Additional draft and live phone runs used WebGL through all 24 rounds. A rejected save was simulated before the last Make 10 answer and at the end of the first Monster Math episode. The prior record stayed intact and retry saved the result. Separate interrupted draft and profile-switch checks also covered 320×568 and 844×390. The younger player's existing menu excludes these two games. Returning to the older profile restored its own work.

After service worker installation the offline phone session reloaded, decoded five cached pictures and solved both first rounds. The network request for the page failed offline as expected and the worker supplied the cached shell. Voice clips that have not been cached can be unavailable offline.

## Findings and retests

- Terra reproduced a missing drop target reference on the first Monster Math pointer release. The fix connects the target to the visible monster. Tap, drag, cancelled gesture, Undo and reload passed on retest.
- Make 10 now accepts the full cell including its corners. Direct touch and keyboard use the same positions. An interrupted save stays visible until progress can be written again.
- The fallback initially left the two ten-frames small at the top. They now stack and scale to the available space. The fallback monster moves with the jump position.
- One earlier local preview was rebuilt mid-test, causing stale asset requests. The stable preview and hosted tests used a fixed build. In one draft drag, the test used the toy width to locate the monster and dropped outside it. The count correctly stayed unchanged. Luna corrected the destination and retested.

The six measured first turns on the live site advanced 2.011–2.027 seconds after the final observed clip ended. The test also checked each pointer release against the intended drop centre. The original missed drop stayed out of the count.
