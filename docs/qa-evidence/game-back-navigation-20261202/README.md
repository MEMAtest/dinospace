# Game Back navigation · 2 December 2026

The previous live release reproduced the reported problem at 390 × 740. Fire Truck Rescue, Letter Launch, Storybook Studio and Spelling Studio put their exit inside Options while the player was playing or reading.

All four now have a blue, word-labelled Back button at the top of the focused screen. Back leaves Options in one step. Fire Truck Rescue takes Askia home or Amari to Maths Missions and keeps the existing confirmation during an active game. Letter Launch takes a player back to chapters and then to Read & Write. Storybook Studio takes the reader back to the library and then to Read & Write or Askia’s home. Back is also available in the story creation form, in story questions and on the My stories shelf. Spelling Studio stages and active play return to Read & Write.

The compiled build, Netlify draft and production site each passed 11 Chromium rehearsals. They used 390 × 740 phone and 820 × 1180 tablet touch emulation and 1440 × 900 desktop keyboard input for Back. The checks exercised actual Back controls, target size, hit testing, sticky placement, Fire Truck Rescue spray and leave confirmation, Letter Launch wrong retries and held answers, and Storybook illustration loading and reading position after leaving and reloading. Story generation was not invoked. The browser runs used fresh synthetic saves with service workers blocked. The production worker was verified separately as a served asset.

All 776 repository tests passed. Ten live responses matched the immutable backend after decoding their HTTP content encoding. The published app remains available at the Netlify address, with the new Kidspace hostname still awaiting Namecheap DNS.

- Runtime source `a0e5e17ae5167302e1ff6a3c0a64b55766892ed5`
- Vercel deploy `dpl_7g6HZ8mCP5fDDvPnfvMvpYvg1RpL`
- Netlify draft `6b0ff6f68206854680297bb1`
- Netlify published deploy `6b0ff766a191b843e2c84992`
- Service worker `amari-discovery-v117`
- Previous Netlify deploy `6b0be543031aad82d74cecae`

The repository’s formal quality ledger remains at four games accepted and 22 in progress. These rehearsals cover the navigation regression and the related gameplay steps listed above.

[Structured production results](production-summary.json)
