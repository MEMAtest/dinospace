# Earth to orbit and Pip’s routes

Open index.html to compare the v169 production build on local preview with the v170 public game at the same width. The new rocket image shows flight after launch. Pip’s image shows the second mission. The full-screen captures come from synthetic Chromium sessions with touch at 390×844 and 820×1180, mouse and keyboard at 1440×900. No physical hardware or iOS Safari check. Provider API calls blocked.

## What was played

- Luna and Terra played both games on all three layouts in preview. Luna checked destination taps, blocking rocks, the route around them, and the next screen. Terra finished all twelve Little Explorer missions per layout, across all four 3D worlds, and verified the saved totals. The solution for mission six needs the star to remain passable while the egg is still missing. The route planner now permits this. The agents repeated the affected layout checks after the last sizing change.
- Rocket Builder checks included partial and complete builds, a spin, launch, steering, all three stars, landing, the saved design after reload and Back. The rendered Earth model loaded on each layout. Unit tests cover flight parameter combinations. Only a sample of ship configurations was flown.
- After publishing, the draft and public asset hashes matched. Luna repeated the six gameplay sessions. Terra repeated the flight and all twelve Little Explorer missions per screen size. See results.json for the original runs and follow-up. The other coding modes were outside this full mission run.
- The new public worker also reopened the previous pair offline at phone width. A painted scarf survived the round trip. Land, sea and air encounters registered a first find. This covers local progress in the test browser. Audio quality and cross-device sync were outside these checks.

Terra’s first phone flight logged an AudioContext renderer error after all stars, landing, saving and Back. An isolated repeat against the same published build passed without changing assertions. The cause is unknown. The isolated log counts zero Pip missions because it only runs the flight.

Extra disconnected testing found missing background and parts images after a fresh install. The first offline check assumed a missing Earth attribute. The game explicitly marked the fallback as simple when the model request failed. The corrected run completed flight using the lightweight globe and completed Pip’s first two missions. Previously unused narration is available on demand. These limitations are separate from the online runs.

## Offline follow-up · v171

The service worker now keeps the 17 scene images and the Earth model with the game. A failed optional download will not prevent installation. Unit tests include an HTML response in place of an image. All 841 passed. Only the worker and its tests changed. The published entry matched v170 after accounting for the deployment hostname and five hashed import references. The stylesheet, Three.js, Code Cadets and SceneBook chunks matched byte for byte.

Luna completed six offline preview sessions including steering, landing, saved ship, two Pip missions and Back, with no image or model misses. Terra’s independent check ran on preview, the Netlify draft and the public site at all three sizes. In each freshly installed session, all 17 pictures decoded offline, the binary Earth model and its texture loaded, a rocket part was selected and Pip moved to tile 12. The app can display a simpler Earth when disconnected. The network update check and five previously unused voice clips were unavailable offline. Audio remains on demand.

The online flight and two opening Pip missions passed again at each public size. Full 12-mission results above refer to v170. See offline-repair.json for the v171 measurements.
