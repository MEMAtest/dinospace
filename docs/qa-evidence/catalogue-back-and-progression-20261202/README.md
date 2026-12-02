# Catalogue Back and gameplay verification · 2 December 2026

The shared blue Back button returns from an Amari game to its world, or from an Askia game to Home. Local Back controls remain in activities with their own steps, such as the Storybook reader. The final production build passed 156 catalogue-entry exit checks across 36 Amari and 16 Askia entries. These are navigation checks; gameplay coverage for the remaining 22 roadmap games is recorded below.

Each pair was deployed and verified live from fresh synthetic saves before the next cutover. The 66 gameplay runs and the navigation sweep used Chromium at 390 × 740, 820 × 1180 and 1440 × 900. The devices are emulated. Each pair's report gives the rounds checked, including bounded samples where appropriate. The functional results leave the existing editorial scores intact.

In three additional isolated Chromium simulations, the previous v117 app and worker served from one localhost origin. The rehearsal played a Sound Safari chapter before switching that origin's backend to the final production bytes. The old tab offered the Refresh games button. After that explicit refresh the new v129 worker took control, the completed chapter stayed saved and Back worked from inside Sound Safari Options. The stable release displayed no refresh notice. The simulated tab never used real child data.

The legacy Vercel root and index returned 307 redirects to the live Netlify site. The final public entry, styles and worker matched the pinned immutable backend. No new worktree or dependencies were created.

## Live pair reports

- [Sound Safari and Colour Mixing Lab](../catalogue-pair-01-20261202/README.md)
- [Puzzle Pop and Spot the Difference](../catalogue-pair-02-20261202/README.md)
- [Sky Shapes and Monster Math](../catalogue-pair-03-20261202/README.md)
- [Count the Stars and Letter Trace](../catalogue-pair-04-20261202/README.md)
- [Cosmic Tic-Tac-Toe and Dino Detective](../catalogue-pair-05-20261202/README.md)
- [Addition Adventure and Number Line Jump](../catalogue-pair-06-20261202/README.md)
- [Subtraction Station and Time Teller](../catalogue-pair-07-20261202/README.md)
- [Odd One Out and Pattern Parade](../catalogue-pair-08-20261202/README.md)
- [Dino Hangman and Chess Explorers](../catalogue-pair-09-20261202/README.md)
- [Astronaut Academy and Memory Match](../catalogue-pair-10-20261202/README.md)
- [Solar System Explorer and Spelling Studio](../catalogue-pair-11-20261202/README.md)

[Production results](production-summary.json)
