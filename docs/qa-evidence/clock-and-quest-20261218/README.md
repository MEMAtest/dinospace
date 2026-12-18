# Time Teller and Curriculum Quest · v183 · 18 December 2026

[Play Time Teller](https://dinospace.netlify.app/#/play/timeteller) · [Play Curriculum Quest](https://dinospace.netlify.app/#/play/worldmap) · [Run summaries, release IDs and SHA-256 digests](results.json)

| Game | Before · v182 | Live · v183 |
| --- | --- | --- |
| Time Teller | <img src="before-time.jpg" width="245" alt="Previous clock reading exercise"> | <img src="after-time.jpg" width="245" alt="Turn the red and blue hands to match the target"> |
| Curriculum Quest | <img src="before-quest.jpg" width="245" alt="Previous geography lesson"> | <img src="after-quest.jpg" width="245" alt="Choose a destination or drag the plane on the world map"> |

The Time Teller images show the old reading task and the new second turn, where the player sets the hands. Use the red and blue tips, the step buttons or keyboard arrows. The sky changes with the hands. A short fact follows each correct turn. Listen plays the longer explanation. A partly set clock is saved with the current question.

Curriculum Quest starts on a playable stop. Tap a destination or drag the plane there, put objects in order and make predictions. Five completed stops lead into the next band. Both games let the player pause or skip the feedback and move on. Previous progress, replays and badges stay accessible.

## What we exercised

| Check | Hosted preview and public site, each |
| --- | --- |
| Luna and Terra | Each played 6 clock turns and 5 geography stops at each of 390 × 844, 820 × 1180 and 1440 × 900. Included touch, keyboard, mistakes, recovery, pause, automatic changes, replay, saved progress, reload, Back and muted playback events. |
| Time Teller | Full 18 turns per layout. Set by keyboard with the fallback clock, reload after changing the hands, simulate a failed result write, retry and verify three saved chapters. |
| Curriculum Quest | 45 stops per layout across geography, history and science, from starter through challenge. Checked the visible question and solved state for clipping. |
| Extra layouts | Both extended runs included 320 × 568 and 844 × 390 alongside the three standard layouts. The extended runs use source-assisted answers and the actual controls. These sample the generated queues, not every random variant. |
| Save recovery | Interrupted the Quest session write and used Retry save. Switched synthetic players and reopened the same saved stop at all three standard sizes. |
| Return trip | Time Detectives to Time Teller, Refresh and Back to the same history clue on all three standard layouts. |
| Offline | Warmed v183 worker in a phone session. Reloaded offline, advanced two clock questions and a geography stop. No claim for first use offline or every voice clip. |

All checks used isolated synthetic Chromium sessions. Screen sizes and touch were emulated. Speech output was disabled and playback muted. These tests confirm playback events, not pronunciation or physical device behaviour. Provider requests were blocked.

## Findings

- A long spoken explanation held up the next clock for up to nine seconds. A correct answer now advances after about two seconds unless the player pauses or requests narration.
- The plane could block a map marker after landing. Its flight no longer takes taps away from the map.
- Restored the level announcement in landscape and kept the controls accessible after long science observations on compact phones.
- The desktop test initially targeted a text label. It now opens the game card and uses keyboard input during play. The audio check waits for playback before submitting a competing answer.

- Luna’s live desktop Quest check initially expected a different question ID at the level change. The last labelled starter destination and the first unlabelled growing destination were both North America. The app had advanced. The check now uses the level and stop, and the desktop journey was repeated. The counts above exclude the extra attempt.

The production build and all 885 tests passed in both parallel and serial runs, including the emitted service-worker budget. Changed JavaScript files passed ESLint. Repository-wide lint still reports seven findings in four unchanged files, covering two historical QA scripts, StudioStart.jsx and vite.config.js. The public checks used the same immutable backend as the hosted preview. The hosted build embeds its deployment URL, so the twelve recorded file hashes compare the hosted preview, immutable backend and public site. The parallel suite logged a Vite port conflict which did not recur in the serial run.
