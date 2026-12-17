# Count the Stars and Addition Adventure · 17 December 2026

[Compare the live screens](index.html) · [Results and asset hashes](results.json) · [Count the Stars](https://dinospace.netlify.app/#/play/counting) · [Addition Adventure](https://dinospace.netlify.app/#/play/addition)

Choose a player first. A fresh browser may land on Home after profile selection. Both games are in Maths Missions.

## What to try

- In Count the Stars, tap or sweep across the objects. Watch the numbered rings and the trail. Revisit one and check that it only counts once. Finish the group and choose the total. A wrong answer leaves the group available for a recount.
- In Addition Adventure, drag the groups together, or tap to join and split them. In Number Bonds, split the whole and count the gold counters. The story chapter uses the same objects and gestures.
- Answer correctly to continue. Open the last example to study or hear it again. A chapter ending stays available to review the final example. Both games keep a separate bookmark per player and preserve the existing earned records and reward receipts.

## Checks

Luna and Terra independently played both first chapters from fresh synthetic sessions on the hosted draft and again on Netlify. Each used 390×844 and 820×1180 touch layouts and a 1440×900 desktop layout. They checked the actual controls, picture and canvas alignment, wrong attempts, clues, worked examples, keyboard, saved progress, reload, navigation and media events. The smaller player’s separate counting route was also exercised through its first Next round.

The extended runs used the object count or visible equation to select answers. Each ran three six-round chapters per game per main size with WebGL, then independently with WebGL disabled. They rotated the first scene and restored a partially played chapter and checked the saved records after starting another run. They simulated a storage failure on the first chapter’s last answer in each game, checked that no chapter was credited, then retried the save. Two additional layouts, 320×568 and 844×390, covered the first chapters with illustrated fallback. Short-screen checks caught a clipped landscape result and excess height on rotation. Both were fixed and rechecked.

The production build passed 866 tests. The first build exceeded the reviewed offline asset limit by one file. Sharing the counting stylesheet through the existing number stage restored the 171-file limit. The installed v178 worker controlled fresh sessions at the three main sizes. After disconnecting and reloading, both games opened from the world selector, displayed a ready 3D scene and advanced to a second question. Previously uncached recordings may be unavailable offline.

These are silent headless Chromium simulations with provider APIs blocked. Playback events establish that recordings started. They do not assess listening quality, real hardware, Safari or a child’s experience. The comparison records the public v177 and v178 screens. Random questions can differ. The launch page, worker, ten asset hashes, pinned gateway and legacy redirects were checked separately from gameplay.

## Release record

The public Netlify deployment is `6b23c95183db0c6b5c952995`, backed by `dpl_Gfsj4mfrsfBnT2tTqcXru6UrebAQ` at runtime `8604c8a3`. The preceding release remains recorded in `paradeSorting20261217` in the quality ledger. To inspect the previous gateway pin use `git show c798a6fd:netlify-gateway/_redirects`. No DNS changes were made. The custom Kidspace hostname still failed to resolve from this environment. The playable links above use the tested Netlify origin.
