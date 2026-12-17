# Pattern Parade and Odd One Out · 17 December 2026

[Before and after](index.html) · [Checks and deployment fingerprints](results.json) · [Pattern Parade](https://dinospace.netlify.app/#/play/pattern) · [Odd One Out](https://dinospace.netlify.app/#/play/oddoneout)

Both games open in play. In Pattern Parade, fill the missing wagon by tapping or dragging. Row markers show where the sequence continues. The previous rule stays below the next train. Odd One Out groups the three related pictures beside the chosen one. Give a reason, then start on the next group or reopen the previous comparison. Bookmarks are per player and earned chapter records still govern unlocking.

## Rehearsal

Luna and Terra independently started fresh sessions on the pinned gateway draft, then repeated on public Netlify. Each played the first six rounds of both games at 390×844, 820×1180 and 1440×900. Checks included touch and keyboard interaction, wrong answers and retry, clues, cancelled or off-target drops, chapter completion, persistence, Back and browser errors. The phone preview exposed star groups extending past wagon boundaries. The final checks included bounds for shapes inside wagons.

Additional automated runs completed all three six-round chapters of each game at those sizes plus 320×568 and 844×390 on each deployment. These runs used authored answers, checked that choices stayed in order on reload, replayed after completion and checked retained records. Separate runs rotated the viewport, simulated storage failure and successfully retried the save in both games on the three main layouts. The Odd One Out retry also passed at both extra sizes. Pattern Parade originally placed Next below the screen in short landscape. All three chapter endings were rechecked after reducing the heading and placing those actions side by side.

The v177 worker controlled a fresh page at each main size before disconnecting. A reload, first sorting task, Back and first train worked offline. The worker served the saved shell when the network fetch for index.html failed. Audio that has never been cached can be unavailable offline.

All devices were emulated in silent headless Chromium with synthetic data and provider calls blocked. Online media events confirm playback started. Listening quality, physical devices, Safari, usability with children and full offline audio were outside this rehearsal. The production build passed 861 tests. Nine deployed asset hashes were compared between the draft and public gateway. The old Vercel entry links were checked for redirects.

The direct play links were verified with an active synthetic profile. On a first visit the profile chooser opens Home. Pick Thinking & Play and tap either game, or reopen its link.
