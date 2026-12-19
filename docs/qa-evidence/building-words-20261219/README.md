# Building words · 19 December 2026 · v185

| Phone | Before | Live |
|---|---|---|
| [Spelling Studio](https://dinospace.netlify.app/#/play/words) | ![Before spelling](words-before.jpg) | ![Build a word](words-live.jpg) |
| [Dino Hangman](https://dinospace.netlify.app/#/play/hangman) | ![Before rescue](hangman-before.jpg) | ![Rescue a word](hangman-live.jpg) |

The [first preview](contrast-draft.jpg) passed functional checks but the text over the dark sky was hard to read. A light panel now protects the instructions. The second preview showed an ambiguous arrow for gap and a dark circle for tan. Two blocks and a light tan swatch now represent those clues. The revised version shares picture cells between spelling and rescue, tile dragging between spelling and launch, and Pause, automatic progression and bookmark storage across the literacy games.

Luna and Terra independently played 5 spelling words and 3 rescues on each layout on the revised preview and repeated the checks on production. Chromium emulation used 390×844 and 820×1180 touch, plus 1440×900 desktop with keyboard. Covered wrong choices, drag, Undo, six lost shields, first-letter assistance, Pause, next level, replay, reload, saved progress and Back. Extra 390×844 runs completed all six spelling stages (31 words), four rescue levels (16 words) and four Letter Launch chapters (27 questions) on each build. The last check covers the shared drag change. Independent fresh runs overlap. See [run results](results.txt).

One preview phone refresh in Hangman timed out after 14 seconds. The isolated phone rerun restored the partial round in 872 ms and the next level in 858 ms including a 500 ms settling period. No cause was established. The complete public rerun passed all twelve reloads in 789–950 ms including the settling period. Sound Safari also passed all 18 turns on the final public build. An early QA script also attributed a late network response to the wrong spelling turn. The final script matched the playing clip to the word instead.

888 automated tests passed. The public gateway matched the hosted preview and pinned backend on 12 files. Tests used isolated synthetic profiles, blocked provider requests and muted output. Playback events do not confirm pronunciation. All default spelling words and all 24 starter rescue words have packaged clips. Of 70 possible Hangman words, 32 later ones offer picture zoom without a recording. Some clues use symbols. No physical device testing.
