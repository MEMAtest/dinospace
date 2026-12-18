# Quick turns · 18 December 2026 · v182

[Monster Math](https://dinospace.netlify.app/#/play/math) · [Make 10](https://dinospace.netlify.app/#/play/make10) · [Recorded checks and file digests](results.json)

[Previous layout](../planets-and-monsters-20261218/after-390-math.jpg) · Previously the Last turn control could open an old answer over the next question. The shared review button and dialog have been removed from both games, Number Line Jump and Subtraction Station.

| Next question | First question of a newly unlocked level |
| --- | --- |
| <img src="next-question.jpg" width="260" alt="Unobstructed second question in Monster Math"> | <img src="new-level.jpg" width="260" alt="Small new level message with the next activity ready to play"> |

A correct answer in Monster Math and Make 10 advances automatically after feedback. Next can speed this up and Pause holds the explanation. An incorrect answer stays on the same problem. Monster Math saves the sixth answer and moves straight to the next activity. Only a new unlock gets the gold message. The final activity still has an end screen.

## Scope

Silent, headless Chromium with separate synthetic profiles on the hosted preview and public gateway. Phone and iPad used emulated touch at 390 × 844 and 820 × 1180. Desktop used 1440 × 900. No physical devices, audible listening or paid provider calls.

- Luna and Terra each played both games at all three sizes. Checks included the first six questions per game, touch and keyboard interaction, wrong attempts, automatic advancement, pauses, layout, save, reload, Back and packaged media events.
- The separate full run completed 18 Monster Math questions and six Make 10 rounds at each size using the fallback renderer. It also checked both new levels and replay. The phone run repeated all 24 with WebGL. The two other games sharing the removed dialog had first-chapter regression checks only.
- Simulated write failures covered draft recovery, profile switches and retrying the final save. Additional compact layout checks used 320 × 568 and 844 × 390.
- A warmed phone session reloaded offline under the v182 worker, decoded five cached assets and played the first round of both games. The worker supplied the shell when the network failed. Uncached narration may be unavailable offline.
- Production build, lint and 883 tests passed. The immutable backend and both gateways were checked against the same twelve file hashes. The old entry links were checked for redirects only.

On the public site each independent tester completed 36 rounds across the six game and viewport combinations. Luna measured 960–974 ms from the end of muted playback to the next question on the six first turns. Terra recorded 83 playback events. Neither observed the previous dialog or an unexpected interruption.
