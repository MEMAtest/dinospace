# Code Cadets • 13 December 2026

[All 12 preview images](gallery.html) · [Per-mode checks and measurements](results.json)

Build 5847b8a0e95a8fff8abbe48210044b2f3e5eb1fe puts terrain, barriers, pickups, the rainbow lock, the goal, and Pip into the same perspective scene. The outer scenery is still illustrated. On systems without WebGL2 the accessible puzzle uses the illustrated piece and a simpler grid. With WebGL disabled, the Netlify draft reached mission 2.

## Before publication

Each agent started with empty test progress and used the controls. Their route searches used mission data. Isolated Chromium ran with touch at 390×844 and 820×1100 and clicks at 1440×900. These checks do not cover physical hardware or an existing service-worker cache. The agents blocked provider APIs and service workers. The app's worker was checked separately.

* Luna completed 12 Code Cadet missions per size, 36 total. She checked the screenshots of each world, changes to pixels at both ends of a move, reduced motion on tablet, the rock detour, hints, undo, reset, route visibility, resize, progress and Back.
* Terra completed all 12 missions in Little Explorer, Code Cadet and Master Coder on each size, 108 total. All nine profiles restored 12 stars. The renderer covered all 25 targets on each of 36 world checks. Every session returned to Creative Lab. Neither agent saw a seam on the reef.
* A first desktop reload returned HTTP 404 during a local rebuild to adjust the prompt icon. The final runs above were on a stable build and all reloads passed.
* Master Coder mission 6, 21 commands, took 8.548, 9.679 and 11.703 seconds respectively. These are headless playback times, including browser load. Previous v157 runs took about 7.4 seconds. No device frame rate is inferred.
* Independent phone check verified 500 projected hit positions. The 818 automated tests included 12 new tests for solid tile geometry, pickups, gates and resource disposal.

## Publication

Netlify draft 6b1ef9543bb82c9a9bd0295e and public release 6b1ef97e836c1d10ea69aaea served the same entry and worker v158. Local and hosted builds had different entry chunk names and worker precache lists. The worker logic, Three.js chunk name and the tested game files matched. The public game file SHA-256 values were

- CodeCadets-BttlKVhk.js `2377c0a6ffaadc66eaa8335ec294153da7b19ea867c827b0a54baa45136e4838`
- CodeCadets-CeyB1bPv.css `23e5edb733cae40274d394410dd5c962b6844aae49e3c5c7d04c905b2f314111`

[Public rehearsal](live.txt) · [Underwater mission on the live site](reef-live.jpg)

Little Explorer completed all 36 live runs. Centre and four off-centre hit positions per tile matched the intended cell across all four worlds on three screen sizes, 1,500 checks. Progress reopened and Back returned to Creative Lab at each size.
