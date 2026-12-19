# German Garage and Fact Finder · 19 December 2026 · v186

| Phone | Before | Live |
|---|---|---|
| [German Garage](https://dinospace.netlify.app/#/play/german) | ![Garage menu](german-before.jpg) | ![Paint the car](german-live.jpg) |
| [Fact Finder](https://dinospace.netlify.app/#/play/factfinder) | ![Topic index](factfinder-before.jpg) | ![First picture clue](factfinder-live.jpg) |

## What changed

- Tap a colour or drag it to paint the car, park it, match vehicles and parts, then drive seven routes. The previous translation stays in view during the next word. Options still opens practice and chapter selection.
- Find a named picture, see a discovery and move through six stops per trail. Explore topics keeps the full searchable library. Sixteen voiced subjects rotate. Hear name plays a name only, while Hear fact plays a recorded sentence. No new recordings.
- A wrong choice leaves the same challenge available. Pause holds feedback. Advance early or let the next clue appear. Chapter and trail boundaries wait for the child. Refresh restores the player's place.

## Evidence

The initial [German review](overflow.jpg) pushed Options below the phone screen. Review now takes the place of the action row. The first desktop fact exceeded the screen by 7 px. Smaller picture bounds and stacked portrait targets resolved the fit checks. A first offline run also exposed missing dinosaur pictures. Four local illustrations now cache with the optional art. A local preview was briefly unavailable during a rebuild. Only complete runs on the stable candidate count.

Luna and Terra each started isolated Chromium sessions on the hosted draft and again on production. Each played the opening chapter and trail through the transition at 390 × 844 and 820 × 1180 with touch and 1440 × 900 with mouse and keyboard. Checks included wrong choices, missed drops, retries, pause, automatic advance, manual advance, pictures, playback paths, mute, reload, next level and Back. The additional phone run played 11 German matches and 14 driving commands with a mid-route reload, then reloaded offline and completed 16 picture stops with image decoding before reopening German Garage offline.

These are emulated layouts. Silent playback events and file checks cannot judge pronunciation or physical speakers. The offline check used an installed worker and does not promise unheard recordings offline. No child profiles or paid services were used. The directory was sampled, not exhaustively tested.

Production build and 889 Node tests passed. [Run summary](checks.txt) includes release identifiers and the 14 served asset hashes.
