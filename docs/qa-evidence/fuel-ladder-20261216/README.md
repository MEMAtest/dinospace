# Fuel Up and Ladder Rescue

16 December 2026 · [Before and after](index.html) · [Game results and asset hashes](results.json)

Worker v173. The six checked asset hashes on the public Netlify origin match the final hosted draft. The production build passed 848 automated tests.

## What changed in play

- **Fuel Up** lets a player rotate the rocket, drag a can onto the rocket or tank, or tap to fill. The tank and counter show how many cans are in. Levels 1 and 2 take off automatically. In later levels the player chooses when to launch. More fuel carries the rocket higher. These are game distances. A [custom rocket](custom-rocket.jpg) built with a purple body, green wings and a heart flew with its six saved choices intact.
- **Ladder Rescue** lets a player guide the ladder from the fire truck to the matching animal or numbered floor. Windows also accept taps and keyboard selection. The ladder extends and brings the animal down. A wrong attempt keeps the same challenge.
- **Both** hold the review for Next, keep Back visible and offer a link to the related game after saving a level.

## Failures found before publication

- A can dropped on [empty sky](empty-sky-before-fix.jpg) counted as fuel. The drop area now follows the rocket dimensions. Tests cover misses, cancellation and real drops at each size.
- The platform edge was clipped on wide screens. A short phone lost part of the result labels and landscape reviews put Next below the fold. We adjusted the camera, bounded the result artwork and put landscape reviews side by side. Checked the full first level and game links at 320 × 568, 375 × 667 and 844 × 390.
- The related game button [grew too tall](oversize-before-fix.jpg) on iPad. The [revised result](result-after-fix.jpg) uses a compact button and stars instead of boxed firework icons. These two images are from successive hosted drafts.

## Test coverage

Luna and Terra separately played from synthetic starts on the local build and the hosted drafts. On the final draft Luna played five rounds per game per size. Terra replayed the three-round first level of both games per size and followed the related links. On the public site we reran their two longer scripts. Luna's covered levels 3–5 on phone and level 3 on tablet and desktop, 50 rounds in total. Terra's covered five rounds per game per size with deliberate errors and recovery, 30 rounds. These are repeated plays, not 80 distinct missions.

Checks included too few and too many cans, Undo, empty drops, cancelled touch, wrong floor and wrong animal, a completed rescue, revisiting saved levels, Back to the correct world and muted audio playback. A separate public 375 × 667 run checked automatic launch, undo before takeoff and both links after level 1.

A separate phone run disabled WebGL, checked the fallback pictures, finished the three rounds of level 1 in each game and opened both related games. The 3D flight's decorative clouds can crop at the canvas edge during ascent.

Offline checks installed the worker, disconnected, reloaded and completed one round of each game at each size. All eight checked images decoded from the worker cache. The network update probe and previously unplayed voice clips need a connection. Audio was observed through media events with sound muted.

All tests used headless Chromium emulation with synthetic sessions and blocked provider routes. Phone 390 × 844 and iPad 820 × 1180 used touch. Desktop 1440 × 900 used mouse and keyboard. Reduced motion was exercised on the tablet layout. No physical hardware, Safari or listening assessment is claimed.
