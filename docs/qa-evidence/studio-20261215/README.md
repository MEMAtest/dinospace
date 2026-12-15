# Studio releases · 15 December 2026

The public site is [DinoSpace](https://dinospace.netlify.app). The comparisons show the original and published screens captured for each pair. Choose Phone, iPad or Desktop in either gallery.

| Release | Before and after | Changes checked |
| --- | --- | --- |
| 166 | [Spot the Difference and Pattern Parade](../spot-pattern-20261215/index.html) | Compare the two pictures together, see the changed sun, retry a choice, practise without credit and advance to the next level. |
| 167 | [Sky Shapes and Colour Mixing Lab](../sky-paint-20261215/index.html) | Start a lesson or open a canvas directly, lift a finger during a trace, see the complete outline and flag, mix paint, recover from the wrong recipe and reopen saved chapters. |
| 168 | [Final public checks](checks.json) | Restored first-use cover art offline. Kept the same game screens as release 167. |

## How the games were tested

Luna and Terra each tested both pairs on the release previews. The live checks used isolated Chromium sessions, touch input at 390 × 844 and 820 × 1180 and mouse or keyboard at 1440 × 900. These are browser simulations. No child's profile was used. The sessions blocked provider API requests.

The full online runs started with fresh synthetic progress and bypassed service workers to exercise the network release. Spot used authored coordinates to check every change in all 12 scenes. The pattern run solved the visible sequences. Sky followed the rendered paths without hints across 12 flights. The colour run checked the authored recipes across 18 mixes. Additional runs tried misses, repeated input, hints, lift and resume, wrong answers, saved progress, free painting and returning to Creative Lab. These tests check whether the games can be completed. They cannot establish whether a child would notice every difference unaided.

## Offline recovery

An extra fresh installation on release 167 lost a previously unvisited cover after disconnecting. Release 168 caches the 13 shared selector illustrations, rejects HTML fallbacks and allows the compiled files to load when the request's Origin header differs from the installation request. The browser checks enabled the service worker, disconnected the network, decoded all covers, reloaded, visited Colour Mixing Lab, Pattern Parade and Spot the Difference, then registered the first difference. This check covers the illustrated menus and opening a board. Other media, including narration, can still require an initial online play.
