# Games and story choices · 14 December 2026

Open [the visual review](index.html) to switch between phone, tablet and desktop screenshots from the public Netlify site. [The results](checks.json) identify the tested source, Netlify release and asset hashes. The preview and public assets were compared to one another. Vercel embeds a deployment-specific story URL, so local and deployed entry bundles can differ.

## What the checks covered

Luna and Terra used fresh synthetic browser sessions with provider routes blocked and service workers disabled. Chromium touch layouts were 390 × 844 and 820 × 1100 or 1180 with reduced motion on tablet. Desktop used a mouse at 1440 × 900. No physical iPhone, iPad or Safari tests. The offline build passed the separate 171-asset and 40 MiB limits. Existing installed caches were not inspected.

- Storybook Studio now includes the picture editor from My Writing Desk. Each reader has one editable picture project on the device. The My stories shortcut and count reflect it. There is no migration or cross-device sync. Terra changed the sentence, added a second page, reloaded and reopened it through My stories. Rex's packaged audio advanced. New paid generation, personal stories and spoken pronunciation were outside this test.
- Letter Launch offers three choice counts and four activities. Practice before unlocking does not award the chapter badge. Luna completed all 27 rounds and a six-round replay on each screen size. Terra tested Pilot difficulty for the opening six rounds at all sizes. A separate test checked answer availability and stable retries across 1,200 generated rounds. The public rehearsal repeated the first chapter and checked the other activities could start.
- Dinosaur Discovery added four rotatable models. Movement, food and picture play were checked with wrong answers and retry. The 24 creatures share the movement activity. The tests sampled land, sea and sky, without claiming all 24 were individually played. The second sea animal bleeding into the illustration and the Spinosaurus colour mismatch were corrected.
- Code Cadets retained the four existing worlds. The first mission, arrow controls, the aligned 25-cell board, saved star and exit were tested. This release did not replay all twelve missions.
- Rocket Builder kept the existing 3D hangar. The wide wings obscured the characters at 390 px. Two framing passes cleared both faces. One concurrent countdown check missed the first brief state and found the rocket already landed. Both independent repeats observed successful landings. Terra verified all countdown stages, customisation, turning, engine retest, saving and Back. Make 10 retained its number model and received new contrast and selection styling. Wrong answers included 6 + 6 and 8 + 8. All six rounds, rewards and replay were tested.
- The first phone capture at 180 ms showed placeholders while art was loading. The gallery uses captures after the library covers and selector images decoded. The mobile library scrolls to show the remaining books. Some game layouts reported a one-pixel document height excess without hiding controls.

## Catalogue

The picture editor has two entrances and one shared project per reader. Puzzle Pop and Dino Jigsaw are the strongest remaining candidates for a shared selector. They both assemble picture pieces, but their difficulty ranges, boards and rewards differ. Keep both save keys and direct links. Dinosaur Discovery teaches identification and movement, while Dino Detective asks a child to search a scene. They were kept distinct.
