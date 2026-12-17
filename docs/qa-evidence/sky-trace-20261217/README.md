# Sky Shapes and Letter Trace · 17 December 2026

[Compare the public screens before and after](index.html) · [Release hashes and test results](results.json)

| Drawing surface in CSS pixels | Phone 390 × 844 | Tablet 820 × 1180 | Desktop 1440 × 900 |
|---|---|---|---|
| Sky Shapes | 364 × 371 → 390 × 608 | 777 × 590 → 820 × 912 | 1222 × 480 → 1440 × 618 |
| Letter Trace | 367 × 471 → 390 × 693 | 793 × 508 → 820 × 1013 | 853 × 502 → 1440 × 747 |

The boards use the viewport inside the app with room for Back and the active cue. In short landscape windows Sky Shapes moves the tools to the right. Shapes keep their proportions. Screen comparisons use fresh sessions, so the randomly selected first item may differ.

## What changed after testing

- A phone flight could stall at 97% when feedback wrapped. The board now stays in place and accepts release near the end after the preceding path has been traced.
- The shared Back bar covered the Letter Trace title and Options. After fixing its stacking order we found and corrected a second collision on tablet. Tests check the actual hit targets and the gap.
- Four neighbouring covers failed on the first offline visit to Read & Write. Added those covers to the optional cache and verified image decoding and gameplay after disconnecting on all three layouts.
- Large uppercase P and R and several lowercase stems now start at the top. The stored bookmark contains no handwriting. The letter task resumes at the next whole stroke and Sky Shapes resumes on the path.

## Test scope

Luna and Terra each played the first chapter of both games from scratch on the final draft and again on the public site. Their checks covered retry, interrupted input, auto-advance, saved progress, controls and exits. The extended tests followed the rendered SVG paths and authored letter coordinates through all three chapters of both games. They used browser touch input on phone and tablet, mouse on desktop, plus keyboard practice checks. We checked the separate word step, an incorrect word and retry, replay, reload, rotation and returning to the correct world. The local suite passed 857 tests.

These were muted headless Chromium runs with synthetic data. No physical devices, child playtest or listening assessment. Hint audio produced playback events online. Media is cached on demand. A clip that has never played may be unavailable offline. The offline check covers the visual routes and first automatic transitions. No provider generation was used.
