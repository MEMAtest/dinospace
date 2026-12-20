# Spot the Difference and Puzzle Studio · v189

| Phone | Before | Live |
|---|---|---|
| [Spot the Difference](https://dinospace.netlify.app/#/play/spot) | ![Compare](spot-opening-before.jpg) | ![Tap either picture](spot-opening-live.jpg) |
| [Dino Jigsaw](https://dinospace.netlify.app/#/play/dinojigsaw) | ![Previous board](puzzle-dino-before.jpg) | ![Dino board](puzzle-dino-live.jpg) |
| [Puzzle Pop](https://dinospace.netlify.app/#/play/puzzle) | ![Previous tray](puzzle-pop-before.jpg) | ![Larger starter pieces](puzzle-pop-live.jpg) |

Scenes vary between runs. Both pictures now accept taps and mark the same detail with a ring. Spot and Puzzle Pop show the picture fact for seven seconds with Pause and Next picture before moving on. Chapter endings and Dino Jigsaw wait for the player. Return to the same chapter and press Play or Start to resume a partially solved board in the same browser profile.

## Checks

Luna and Terra independently used synthetic Chromium sessions at 390 × 844 and 820 × 1180 with touch and 1440 × 900 with desktop controls. Each completed six checks on the hosted candidate and six on production, covering the opening Spot scene and both puzzle collections. They exercised misses, retries, hints, guide visibility, keyboard and drag controls, reload, advancement and Back. Playback events were checked muted. No physical device or audible quality assessment.

A separate offline phone run reopened all three partially completed activities after the worker installed. An additional phone run tapped the known target positions across all 12 Spot scenes, alternating pictures. This checks hit detection and progression, not how easy every change is to find. The production build and 897 automated tests passed. [Results and asset hashes](checks.txt).
