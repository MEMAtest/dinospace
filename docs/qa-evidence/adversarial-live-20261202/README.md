# Independent live adversarial rehearsal · 2 December 2026

Three independent agents exercised public builds using disposable Chromium contexts. The release owner checked published assets, malformed links, and reward retries. Phone, tablet and desktop sizes were emulated. The browser runs used synthetic saves and guarded provider routes.

## Reproductions and final public results

| Public v129 failure | Verified public v131 result |
| --- | --- |
| One worker fetch received an injected 503, then the installed arcade served that 503 again offline. | The known-good arcade shell served the player chooser through the injected fault and subsequent offline reload. |
| Visiting the real Digital Skills Studio page replaced the cached arcade shell. | An offline arcade launch opened the arcade chooser after visiting Studio. |
| A malformed game link threw a URI error before rendering the player chooser. | Cold links recovered to the chooser and bad links during an active session returned to Home. Both checks passed at all three sizes. |
| An uncached bundled story page lost its picture and primary read-aloud after going offline. Reconnecting left the picture on its fallback and Hear page did not respond. | Page 2's picture decoded after reconnecting, and tapping Hear page played its packaged MP3. The reader stayed on page 2. |

A synthetic browser held offline across the actual rollout had a damaged v129 cache and a Sound Safari chapter plus two earned points. After reconnecting and updating to v131, its earlier save and reward records matched byte for byte. A subsequent offline reload worked. A separate fresh run completed Sound Safari offline and verified packaged audio and the stored chapter and reward.

## Other adversarial checks

- Catalogue navigation passed 156 entry exits. The independent navigation agent also checked Fire Truck Rescue with shared Back, browser Back and cancelling the leave dialog at three sizes, completed a phone level and reloaded into the next level, and confirmed Time Teller returned to Time Detectives.
- Puzzle Pop kept the same scene after a wrong edge placement and retained the saved queue after leaving. Letter Trace kept keyboard progress through an Escape/Options round trip and across letters. Keyboard practice did not award handwriting mastery.
- Addition Adventure recovered from rejected chapter and reward writes and from an unconfirmed reward readback. A double retry and two tabs completing the same chapter each produced a single award in the tested runs.

These are bounded functional checks. Uncached pictures and audio need a connection, and the Fire Truck check verified completed levels while an unfinished round restarted on reload.

The Netlify draft and final public bytes matched the pinned Vercel backend. All 779 repository tests passed. [Structured results](production-summary.json)
