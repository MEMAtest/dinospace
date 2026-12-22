# Chess Explorers and Cosmic Tic-Tac-Toe · 22 December 2026 · v190

| Phone | Before | Live |
|---|---|---|
| Enter Chess | ![Original](entry-before.jpg) | ![Illustrated](entry-live.jpg) |
| [Chess Explorers](https://dinospace.netlify.app/#/play/chess) | ![Computer reply](chess-reply-before.jpg) | ![Move and coordinates](chess-reply-live.jpg) |
| [Cosmic Tic-Tac-Toe](https://dinospace.netlify.app/#/play/tictactoe) | ![Previous marks](cosmic-reply-before.jpg) | ![Coloured teams](cosmic-reply-live.jpg) |

Pieces glide to their new squares with a short delay before the computer answers. The last move shows the piece, starting square and destination. Cosmic marks land on team colours and the winning line draws across the board. Reduced motion skips these animations. Choose the same opponent again to continue a free board in the same browser and profile. Reset board starts over.

## Checks

Luna and Terra independently played both games from synthetic starts on the hosted candidate and again on production. Each passed six checks per stage in Chromium at 390 × 844 and 820 × 1180 with touch and 1440 × 900 with desktop controls. Checks included illegal chess moves, computer replies, reload and Undo, checkmate, new game, five movement puzzles, Cosmic wrong retries, three Make a Line boards, saved badges, Nova Bot reload and replay, saved scores, pictures and Back.

The original chess page exceeded the viewport by a header height. The first revision still repeated the checkmate result and exceeded the iPad height by 27 pixels. The duplicate was removed and the final board fit. A separate phone session checked both games offline after worker installation, including a computer reply and restoring positions. The production build and 900 automated tests passed. [Layout measurements, results and served hashes](checks.txt).

These are emulated devices. Playback was checked silently. No physical-device or audible quality assessment was made.
