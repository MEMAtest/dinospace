# Subtraction Station and Number Line Jump · v180

[Compare the public games before and after](index.html) · [Results and deployment fingerprints](results.json)

## Changes

- Tap or sweep across the objects in Subtraction Station, then count what remains. A return sweep or Undo restores objects. In Compare Groups, tap the counters without partners. Story problems use the same take-away controls.
- Tap the gold number, swipe the frog or use either arrow key in Number Line Jump. The direction trail fills with actual landing numbers on tall screens. In Missing Numbers, try hops forwards or backwards and reset the exploration. In Compare, choose a pond or choose Same.
- A correct answer moves on automatically after a short pause. With sound enabled the game waits for the packaged explanation, with a timeout if playback stalls. Pause holds the model, Next moves on immediately and Last turn reopens the previous example. The sixth answer waits for Finish to save rewards. Continue to the next chapter or follow Arithmetic to the next game.
- Existing profile bookmarks now remember singles and exploratory hops. The app still validates stored positions, question IDs and results before resuming.

## Rehearsal

Luna and Terra each started both games from scratch on the hosted draft and on the live gateway. They completed the six opening rounds at 390×844, 820×1180 and 1440×900 in silent headless Chromium with software WebGL. Their checks included retries, gestures, keyboard input, hint and explanation controls, Refresh, Back, save and onward navigation. Terra measured visible controls and screen fit. Luna measured automatic progression against media playback events. All players were synthetic and provider calls were blocked.

A live 390×844 WebGL run covered all 36 rounds across both games. An additional run with WebGL disabled exercised all three chapters per game, six rounds per chapter, on each layout. It reloaded every last answer before saving, checked the three earned chapter records and restored exploratory hops. A separate Askia run checked one turn per game on each layout, reload, separate bookmarks and Back.

An additional live rehearsal simulated one rejected chapter save per game and layout. The first-chapter tests also passed in the fallback at 320×568 and 844×390. Each retry retained the previous record and the same final question, then saved the earned chapter.

The offline phone check installed the worker, disconnected, reloaded and solved the first round of both games. Five packaged pictures decoded. New voice clips that had never been cached could not load while disconnected. This was viewport emulation. The tests did not use physical devices or evaluate audible voice quality.

## Issues found and retested

- The second number-line chapter displayed controls behind a rule that suppressed taps. Limiting that rule to tick labels restored Hop and Reset.
- Both direction arrows appeared gold. Only the guided direction now uses gold. The other arrow stays available to try and recover from a mistake.
- Matched pairs could tell a child to find an extra counter even if none remained. The cue now reflects the remaining singles.
- One local audio request returned 404 during a rebuild. The stable preview served the packaged file with matching bytes. A repeated desktop run passed. The public clip also matched the packaged SHA-256. Parallel local software rendering also produced timeouts, so each tester ran one layout at a time for release.
