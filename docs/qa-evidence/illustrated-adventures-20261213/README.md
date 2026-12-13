# Code Cadets live rehearsal · 13 December 2026

[Watch two missions](pip-live.mp4) on the public Netlify build, including the rock and a detour. The gallery shows [space](pip-phone.jpg), [dinosaurs](mission-4.jpg), [the reef](mission-7.jpg) and [rainbow](mission-10.jpg). Pip is a Three.js model on illustrated terrain with a fixed camera. On the reef there is a visible straight edge above the board.

## How we checked play

Runtime 9cfefb405ad69b970a9f1a5442491ab15d253782, worker v157, Netlify 6b1eeaed44018de9f08b069d. Chromium sessions at 390×844 and 820×1100 used touch emulation. Desktop at 1440×900 used clicks. Fresh synthetic sessions entered through Amari → Creative Lab. Provider APIs and service workers were blocked during gameplay tests. The served worker and module were checked separately. Physical devices, existing browser caches and human listening were outside this run.

* Terra used an independent path search over the mission definitions and entered the routes through the game controls. Checks included illegal moves, hints, mute, reset, undo, command playback, completing each mission, reopening earned progress and returning to Creative Lab. See [measurements](live-results.json) for the nine sessions. Positions are measured in CSS pixels from the target tile centre after the first move.
* An initial parallel run hit timeouts including Master Coder mission 6. In separate sessions its 21 commands completed in 7.460, 7.436 and 7.366 seconds respectively. The initial timeout cause was not proven.
* Luna independently compared the rendered robot before and after turning, checked movement and reduced motion, tested a detour and checked the way back. A separate run disabled WebGL and reached mission 2 with the illustrated fallback.
* The independent recovery test in test/pip-recovery.test.mjs checks hints and routes from 1,372 reachable combinations of position, direction and pickup state. This is logic coverage, separate from live play.

## Related checks

Rocket Workshop saved the design across reload and completed engine testing, launch and landing on all three sizes. Story Studio in My Writing Desk saved and reopened a three-page story across five viewport sizes. Browser speech started for each of three sentences in a solo run. These checks do not cover paid Storybook Studio generation.

Earlier builds restored illustrated world menus and checked the first board in each picture puzzle at four sizes (v155). Odd One Out completed 18 rounds per size on three layouts (v156). [Odd One Out example](odd-phone.jpg). No catalogue rating was assigned.
