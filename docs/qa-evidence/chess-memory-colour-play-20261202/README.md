# Chess Explorers and Memory Match · 2 December 2026

Chess Explorers shows whose turn it is above the board, highlights legal targets and gives a clear cue when a selected piece is blocked. Memory Match shows a bold pair counter and tells the child when to flip a second card.

At each size the browser played a legal 33-move match through checkmate against Beginner, resumed the saved opening and reopened the saved final board. It also finished the first three Memory Match boards, for 22 pairs per size, including mismatches and saved continuation.

Hosted draft and public production both passed at 390, 820 and 1440 pixels with fresh synthetic saves. The public entry, stylesheets and worker matched the pinned backend. 779 source tests passed.

At 320 × 568, independent touch checks dragged the pawn from e2 to e4, confirmed the computer reply, and checked that a mismatched memory pair turned back over with the count at 0/4.

[Production results](production-summary.json)
