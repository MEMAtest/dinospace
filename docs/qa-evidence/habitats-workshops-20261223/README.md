# Dinosaur Discovery and Rocket Builder · v193

[Explore a habitat](https://dinospace.netlify.app/#/play/dinodiscovery) · [Build a rocket](https://dinospace.netlify.app/#/play/rocketbuilder)

| Phone play | Before (v192) | After (v193 production build preview) |
|---|---|---|
| Dinosaur Discovery | [Food found](v192-dinodiscovery.jpg) | [Following the trail](trail.jpg) |
| Rocket Builder | [Return to Earth](v192-rocketbuilder.jpg) | [New workshop](moon.jpg) |

Movement now turns towards the destination before accelerating. Strides depend on distance travelled. Wildlife responds to approach. After the fifth discovery the next uncollected creature is one tap away. The profile remembers the creature and discoveries.

Four parts enable flight. Stars are optional. Engines change the climb and wings change steering. The ship lands automatically after a short chance to collect stars. Moon, Mars and Europa unlock a hull and paint each. Earth starts the circuit again. Launches retain the current design, the last five flown designs and unlocked parts for that browser profile. A reload during a flight starts in the departure workshop.

## Scope

Luna and Terra used fresh synthetic Chromium sessions with touch at 390 × 844 and 820 × 1180 and keyboard at 1440 × 900. They checked wrong food, mute, replay, eating, all five T-Rex finds, reload, the next creature, partial rocket saves, steering, landing without mandatory stars, new parts, re-entry and Back. Terra additionally fed Triceratops and resumed at 1/5. Luna flew to Mars after reloading the lunar design. The first Terra script used an out-of-scope assertion after returning. The corrected script passed all three sizes. Media events were checked silently. These are emulations, with no physical device, listening or child usability assessment. The playthrough sampled two species.

The local production build passed 921 tests with the built worker included. Both v192 and v193 have 173 compiled paths with the same names after removing hashes. The two shared Cue files ship in v192 and total 4,710 bytes locally. They now have a separate 5 KiB cap, with the existing limit of 171 other files and 40 MiB overall retained.

[Hosted preview and live results, layout measurements and hashes](checks.txt). The two independent scripts were rerun against both hosts. A separate phone session installed the service worker, disconnected, flew Earth → Moon → Mars → Europa → Earth, reloaded after every landing, then fed T-Rex and reopened the trail offline.
