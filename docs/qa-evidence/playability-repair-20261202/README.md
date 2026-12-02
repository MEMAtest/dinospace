# Playability repair · 2 December 2026

The hosted draft and public release passed viewport and interaction checks at 390 × 740, 850 × 660 and 1440 × 900. The story timeout scenarios used 390, 850 and 1280 pixel widths. Phone tests used synthetic touch, including an actual Jigsaw drag. Desktop interaction included keyboard writing and controls.

- Memory Match at 850 × 660 grew from 560 × 278 to 815 × 357. The eight-card opening at 390px uses three columns and a centred last row. All cards and Options were reachable in the first view. An incorrect pair flipped back, and play continued.
- Monster Math at 850 × 660 grew the model from 134px to 310px high. The answer controls were visible with the models. Tap-to-count and wrong-answer recovery passed.
- Dino Jigsaw shows the original scene under the blank spaces. All eight initial pieces and the picture guide were visible together. Changing the guide kept the board in place. Wrong placement, correct placement and dragging passed.
- Code Cadets showed the planned steps and facing before Run, including inside Edit code. Stop held Pip still, a wrong route stopped at a wall, and the corrected detour saved after reload.
- My Writing Desk accepted the first keystroke in the single inline heading. The full postcard rehearsal saved the heading, message, formatting and picture, exported a Word file and completed the project.
- Storybook Studio displayed illustrated starter ideas and kept the typed dinosaur spelling brief. Simulated timeouts before and after saving produced different recovery steps. After reloading, Finish making this story reused the saved cover and outline. The recovered book opened with the illustration and played the fixture narration.

The production web build sends story requests directly to the matching Vercel deployment. All four preflight checks and a real session request succeeded for the public Netlify origin. Provider requests in the browser rehearsals were intercepted. This verifies the timeout recovery and transport, with actual story generation still unverified against the providers.

Future UI checks should inspect the first playable viewport before scrolling, play through a wrong action and recovery, and verify save or resume when the game offers it. Compare against the public release after publishing. Use screenshots for visual defects and confirmed recoveries.

[Measured results](results.json) · [Jigsaw at 850 × 660](dino-jigsaw-live-850.jpg)
