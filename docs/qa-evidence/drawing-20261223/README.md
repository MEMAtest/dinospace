# Drawing Studio and 3D colouring · v194

[Colour Mixing Lab](https://dinospace.netlify.app/#/play/colormix) → Draw & colour → Pictures → Tiger → 3D. [Sky Shapes](https://dinospace.netlify.app/#/play/jet) → Flights → Free draw. The two activities share a studio. Each entry preserves its own existing sheets.

| Previous paper | Live paper | Live 3D relief | Painted result |
|---|---|---|---|
| ![Before](before.jpg) | ![Paper](paper.jpg) | ![Tiger](relief.jpg) | ![Blue muzzle](painted.jpg) |

Luna and Terra each played both activities on the local production build. Their scripts were repeated on the hosted preview and public site. Both started at the home screen with synthetic data. Luna followed Sky Shapes. Terra followed Colour Mixing Lab. Touch emulation at 390 × 844 and 820 × 1180 plus mouse and keyboard at 1440 × 900. Silent headless Chromium throughout. Physical devices, Safari and audible quality remain untested.

- Drawing, stamp, erase, undo, reload, switch sheets, return to the game menu and reopen. The eraser originally shifted the canvas. Fixed by reserving a consistent instruction height.
- Fill a tiger face, apply fur and rotate. Back originally took 396 pixels on the phone layout. Its 48 pixel control now leaves a 576 pixel 3D viewport. Drag changed the view and reset returned to the original image within pixel tolerance. Painting the muzzle blue left the measured red area unchanged. Confirmed retained colours and texture after reload. These are raised 3D pictures, not fully sculpted animals.
- Separate public phone test switched between synthetic Amari and Askia profiles through the app. Askia entered via Stories and Play. Amari's red dot was absent there. Askia painted blue and switching back restored Amari's red dot.
- Installed the worker in a fresh session, went offline, drew red, reloaded, painted and turned a 3D rocket, reloaded and returned to the original red sheet.
- Production build, 924 automated tests including the emitted worker, no skips. [Test measurements and served hashes](checks.txt).
