# Postcards and story ideas · 19 December 2026 · v187

| Phone | Before | Live |
|---|---|---|
| [My Writing Desk](https://dinospace.netlify.app/#/play/writingdesk) | ![Picture studio](writingdesk-before.jpg) | ![Write on a postcard](writingdesk-live.jpg) |
| [Storybook Studio](https://dinospace.netlify.app/#/play/storybooks) | ![Library](storybooks-before.jpg) | ![Creator opened from the same library](storybooks-live.jpg) |

## What changed

Write a four-word note, choose Earth, Mars or Saturn, stamp the card and go straight to the next one. See the [stamped card](stamped.jpg). Return to earlier cards to edit them. More writing keeps the picture studio and original writing projects available. Postcards use their own local album per player.

The story library stays in place. Pick a starter, type or dictate an idea in a compatible browser, edit it and choose an illustrated style. The illustrations are examples. Dictation starts only on request and never submits a story. Browsers may process speech remotely. The idea and style are saved locally per reader and starting series, separate from book records.

## What was tested

Luna and Terra each played both activities in isolated Chromium sessions at 390 × 844 and 820 × 1180 with touch, and 1440 × 900 with keyboard and mouse. Each ran six checks on the hosted draft and six on production. They tested short messages, stamp and edit, card navigation, reload, Back, choosing and restoring story ideas, pictures and the included Rex story through ten pages and three shuffled questions. Terra also simulated recognition and denial with typed text preserved. The [first phone layout](footer.jpg) overran the screen by 15 px. Removing inherited footer styling fixed it. An early quiz script assumed fixed question order. The rerun followed the actual questions.

The initial offline script missed the timed leave confirmation. After handling it, a separate phone session verified the installed worker, round trip to the picture studio, offline reload of the warmed creator and its pictures, and offline postcard edits across a second reload. The build and 892 automated tests passed. [Release checks and served hashes](checks.txt).

No physical devices, real microphones, audible listening, paid generation, cross-device syncing or private books were used. Playback checks were silent. Offline checks cover previously loaded content. A saved idea is not a generated book.
