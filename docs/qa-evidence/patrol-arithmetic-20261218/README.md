# Fire patrol and Arithmetic · v179 · 18 December 2026

[Before and after](index.html) · [Run details and file hashes](results.json)

## Changes

- Fire Truck Rescue starts on a street. Hold a flame to spray, then rescue the kittens in the windows. The street advances automatically when everyone is safe. Each block of five street numbers cycles through one to five cats. Level rewards use the existing profile ledger.
- Maths Missions groups six existing activities into Arithmetic. Choose a stage directly or use the gold Start or Continue button. Finishing a set offers the next activity in the top bar. Individual activities retain their own chapters, badges, replay controls, links and favourites. A tick means at least one whole set completed there. Askia keeps the younger maths selection.
- A bookmark saves the current question and the visible work in Subtraction Station, Number Line Jump and Monster Math. Stored question IDs must match the run reconstructed from its seed and prior question history. The app never restores ready-made reward values from the bookmark. Number Line Jump now shows direction and hops remaining. Make 10 remembers a number selected before checking it.
- Refresh checks for an app update and reloads in place on home, world pages and supported games. This does not erase local data. Saves are specific to the player, browser and site. There is no new device sync. The fire checkpoint records extinguished fires and rescued cats, not a fraction of a second of hose use.
- Both Rocket Builder profiles use the existing illustrated rocket tile and full-height workshop layout. The earlier Make 10 tile only had a flat vector. The new transparent artwork was generated for this release and exported as a 510 × 340 WebP.

## Evidence and limits

The production build passed 873 tests. Luna and Terra used isolated Chromium sessions at 390 × 844 and 820 × 1180 with touch, and 1440 × 900 with desktop controls on the hosted draft and public gateway. Each tested five streets including the transition to street six, a partial save, reload and Back. Luna also played six frog missions at each size. Terra checked wrong aim, interrupted sprays, partial hops, Make 10 retry and solved-state refresh, and building a rocket across reload for both players through engine testing. The integrator completed the first set in all six activities in order at each size and checked the six earned ticks. The additional 320 × 568 run checked that a tapped monster counter survived Refresh.

The rehearsal exposed two input failures. Releasing the final spray could also count as a kitten tap, and refreshing a monster question lost the selected counters. Both were corrected and retested. A test selector for hop direction also needed updating after the label changed.

These are browser simulations. The runs did not measure physical iPad performance, judge voices by ear or certify every later chapter. Provider requests were blocked. A separate phone-sized offline check decoded five images including the kitten and the new 10, then moved through a counting and addition question. Uncached speech clips can still need a connection.

The initial hosted draft ran the full suite. A subsequent change confined to the Fire Truck Rescue header kept Refresh at 44 × 44 and hid the level subtitle at widths up to 375 pixels. Before publication the second hosted draft repeated the fire and hop checks at all three main widths and Askia’s rescue on 320 × 568 and 640 × 320. The live results refer to that second build. The first draft and final build are identified separately in the results.
