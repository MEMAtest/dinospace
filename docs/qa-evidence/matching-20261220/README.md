# Matching games · 20 December 2026 · v188

| Phone | Before | Live |
|---|---|---|
| [Memory Match](https://dinospace.netlify.app/#/play/memory) | ![Old grid](memory-before.jpg) | ![Forest board](memory-live.jpg) |
| [Shadow Match](https://dinospace.netlify.app/#/play/shadowmatch) | ![Old round](shadowmatch-before.jpg) | ![Dinosaur habitat](shadowmatch-live.jpg) |

[See the illustrated cards during Peek](peek.jpg). Turn two cards over, remember where the pictures are and find the matching pairs. The board keeps its order across reloads. Shadow Match opens in the habitat. Tap a shadow or drag the dinosaur onto it. A wrong choice stays on the same board. A match reveals the picture and advances unless paused. The last match waits for the player.

## Verification

Luna and Terra each played both games on the hosted draft and again on the public site at 390 × 844 and 820 × 1180 with touch and 1440 × 900 with desktop controls. Checks included wrong choices, hints, finishing the opening board, moving on, reload and Back. A separate offline phone check restored an open card and the next shadow board after the worker installed. All 894 automated tests passed. [Release checks and served file hashes](checks.txt).

These are Chromium emulations with synthetic progress. Audio playback events were checked muted. Physical devices, voice quality and cross-device saves were outside this run.
