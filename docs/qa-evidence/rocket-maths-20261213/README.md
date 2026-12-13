# Rocket Builder and Maths Missions · 13 December 2026

[Preview gallery](gallery.html) · [Live rocket clip](rocket-live.mp4) · [Luna](luna.txt) · [Terra](terra.txt) · [Live test log](live.txt)

Build 26280a56ba4082da9e652ebfc75ce0c488ca1606. The 3D workshop is in Creative Lab → Rocket Builder. The original Lessons remain available. Maths Missions → Make 10 adds six number-bond rounds to the existing maths menu. Stars and the best result belong to Make 10 and are stored per player in that browser. Scenery behind the playable models is illustrated.

## Before release

Luna and Terra each used six fresh synthetic sessions. Chromium touch viewports were 390×844 and 820×1100, with reduced motion on tablet. Desktop used a mouse at 1440×900. Terra also resized to 360×640, 740×390, 768×1024 and 1024×660. Both agents checked the final build after fixes. Each completed all six rounds per size, checked retry and hints, held solutions, saved progress and replay, and tested rocket assembly, drag, keyboard rotation, engine retest after changing colour, countdown, landing, lessons and return navigation.

An earlier build omitted counters above ten. The final build places extras beside the frame with gold rims. Both agents checked 6 + 6 and 8 + 8 across all viewports. An early test also incorrectly expected a question mark after a solved-round reload. The corrected check verifies the completed sum. The first build exceeded the offline request budget by two files. Including Make 10 in the existing game bundle brought it back within budget. All 826 automated tests passed.

Browser checks blocked provider APIs and service workers. They do not establish physical device performance, previously installed cache refresh or a human audio review. On the hosted draft, Chromium without WebGL reached round two and the rocket launch control using fallback graphics.

## Public rehearsal

Netlify release 6b1efeafad6e351409371714, worker v159. [Hosted asset hashes](hashes.json) match the Netlify draft for the app bundle, stylesheet, Three.js and menu illustration. The hosted entry filename differs from the local build. The video is an excerpt of the phone-sized public run including engine testing, countdown, flight and landing.

All six public sessions passed with 18 completed number bonds, three landings and save/reload and Back checks on all three sizes.
