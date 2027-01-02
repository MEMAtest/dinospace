# Handover: two-player app, toddler games, navigation and progression

Branch: `claude/exciting-mendel-r3rgrz` → `main`. The branch is up to date with `main`, and its tests and lint pass. The job now is to review, verify on a device, and merge.

## v283: Lifts, conveyors, electricity, robots and dinosaurs (Build Lab, part 6)

- **Pulley** (`blockPulley.js`, pure): lifts what stands under it up to just below it, with everybody on it. What goes up as far as the pulley itself is the crane and stays. It is one more arm in `machineOf` (`kind: 'lift'`); a motor beside it works it up and down.
- **Conveyor** (`blockBelts.js`, pure): belts lead to the next one ahead, also one step up or down; what stands on them rides along, drops off the end and comes again at the beginning. A ring goes round for ever. `shiftOf(i)` is how far something has come: [dx, dy, dz, size].
- **Electric box** (`POWER_PIECES`): battery, wire, sensor, bulb, disco ball, bell. `blockCircuit.js` finds the circuits: power runs from a battery through wires, and through a button or sensor only while that is on. Whatever a live wire touches works. A button or sensor that is in no circuit still works the nearest thing by itself (`wires`), as before. `blockPower.js` holds everything that is switched on while it is alive.
- **Robots box** and new **dinosaur** pieces (`blockLimbParts.js`, motion in `blockLimbs.js`, all looking along +x): legs are `rolls`, so whatever stands on them drives, can be steered, ridden, test-driven and programmed; wings (`flaps`) make it hover. `m.stride` is how much it is walking, `m.roll` how far it has gone. One square of Code Cadets is two whole steps, so it always stops with its feet together.
- `also` in the catalogue is now a list of boxes.
- **Code Cadets**: every new machine and creature can be programmed; the machine on the board is another one each time (`MACHINES`); Robot and Dino are ready-made. The card at the end always stands beside him.
- My World: every ready-made build has a name.
- Tests: `test/blockPower.test.mjs`, `test/blockLimbs.test.mjs`.

## v282: Code Cadets works the moving parts

- **"Turn on" card** (`work`): in "Code my creation", when what he chose moves (`codable` in `cadetBuilds.js`: a drawbridge, a windmill, a crane on wheels), a gate shuts the way and a machine stands at the back. He drives beside it, turns it on, and the gate opens. A machine of his own stands on the board and Pip drives to it; a vehicle drives to a ready-made one. From anywhere else "Turn on" does nothing.
- Board fields `machine`, `gate`, `across`; state `open`; stops `machine` and `gate` (`cadetRun.js`). `holeIn` says which card the start is missing in front of. Every mission needs the machine (`onlyThrough` with `without`).
- **"Code it"** in My Creations (`BlockViewer.jsx`) opens Code Cadets with that creation (`cadetDoor.js`). Only for his own ones that can be programmed.
- The machine is run by the same `createMachine` as in the Block Builder (`drawBuild` in `cadetActor.js`).
- The card at the end stands beside the robot, never over the machine (`data-side`). A kept programme with a card that the mission has no button for is dropped.
- Tests: `test/codeMachines.test.mjs`.

## v281: Moving parts (Build Lab, part 5)

- **The Moving box** (`MACHINE_PIECES` in `blockKits.js`, shapes in `blockMachineParts.js`): hinge, motor, gear, axle, propeller, light; the button lies in it too (`also`).
- **Rules** in `blockMachine.js` (pure, `test/blockMachine.test.mjs`). `hinge` lifts everything in front of it that does not stand on the ground by itself, so the far tower of a drawbridge stays. Hinges side by side lift one deck. `motor` turns what is in front: gears pass it on the other way round, axles and propellers the same way, and ordinary blocks on the end go round as one (windmill). Where they would hit the ground they only rock. A motor that touches a hinge opens and closes it again and again.
- Two hinges that look at each other lift half the deck each (Tower Bridge). A tower that stands on the ground only rocks; a wall or a house stays still. What carries the gears from behind never moves. `lead(i)` is the one hinge or motor behind everything that moves together, so a button or a touch works all of it. `reach()` keeps what is lifted in the picture.
- An arrow on top of hinge and motor shows the front.
- With Go, hinges open and motors run, unless a button works them (`wires`). A touch on a hinge, a motor or anything it moves stops or starts it.
- `motion(i)` gives `arms` (what carries block i, the inner one first) and `cog` (how far round). `armMatrix` in `blockCrowd.js` draws it, `carriedBy` is the same sum for touches.
- New pictures: drawbridge, windmill, gears.

## v280: Code Cadets, a coding playground

Same game id `codecadets` and same shelf card. Four modes: plan a route, repeat, find and fix, code my creation. The child builds a programme first, then Run or Step. Two owner mock-ups are in `~/work/dinospace-tools/build-lab/code-cadets/`.

- **Logic** in `components/games/pip/cadet{Program,Run,Hint,Missions,Save,Play}.js`, drawing in `cadetWorld.js`, `cadetActor.js`, `cadetModels.js`; tests in `test/codeCadets.test.mjs`. Missions are generated in sets of four, always solvable, and get harder. Askia has small boards and absolute directions only.
- **Saves:** `<id>_code_cadets_v1` is new. `<id>_pip_islands_v1` still holds the islands, hats and maze.
- **Code my creation** reads the Block Builder's save and draws it with `blockCrowd` and `blockLook` (imported, not copied): changes there are seen here too.
- **What he sees is what he hears.** The goal is always a star ("Drive to the star!"); missions with something to fetch use Pip's battery and plug, because those lines are recorded.
- **Empty box:** always waits for the next arrow (`emptyBox`). **Forgotten lights:** no card is blamed; a hole (`before`) opens in front of the move and takes the next command. Lights and sensor pressed on a chosen move go in front of it. Tunnels cannot be driven round with the cards he has (`onlyThrough`).
- `cadetBubble.js` places the words so that they hide neither the robot nor the thing that stopped it. More than eight cards go into three columns.
- `scripts/animals/needs.mjs` has an override, so the builds' toy animals do not make the game fetch the sculpted ones. Only recorded lines that already existed are used.

## v279: Test drive and the Cars box (Build Lab, part 4)

- **Test drive** (`BlockDrive.jsx`, rules in `driveTrack.js`, picture in `driveScene.js`): anything he has built that drives or flies goes for a lap round a track with a bridge, cones, six crystals and a flag. It stands still until he presses Drive. Without a finger on an arrow it follows the road, so a small child gets round too; the crystals ask for steering. The button is in the close-up of a creation, on the board as soon as something on it can drive, and after copying a picture. His own houses stand beside the track (`besideOf`).
- **The Cars box** (`CAR_PIECES` in `blockKits.js`, shapes in `blockCarParts.js`): big wheel, tracks, cabin, nose, mudguard, seat, lights, siren, rescue box, bars, ladder, tank, digger, racing wing. `rolls` makes whatever stands on it drive. `front` has a front: a vehicle goes the way most of its fronts look, as long as that is along its longer side (`frontOf` in `blockLife.js`).
- Three new pictures to copy: rescue rover, digger, fire engine. Names fit (`dig`, `help` in `blockNames.js`).

## v278: My World (Build Lab, part 3)

- **My World** (`BlockMyWorld.jsx`, rules in `blockMyWorld.js`): one land of 24 by 24 on this tablet for both boys, kept under `dinospace_blocks_world_v1` (also in "Save a copy"). A tap in the tray puts a creation, a ready-made one or a single friend, car or tree there; he drags it, turns it, takes it out, or undoes that. It always slides to the nearest place where it can stand, so nothing is ever refused while dragging.
- The land is made of ordinary blocks (`landOf`: river, ring road, trees, stones), so "Explore" needs nothing new: a car on the road drives round, a boat sails, friends walk about, and he can ride in everything that goes. Builds of two boys never touch, or they would move as one.
- What he changes on his shelf changes in the land too (`refreshed`). What he throws away on his shelf stays in the land.
- **Where things go** (`spotFor`): a new one gets a place of its own with a path round it, and nothing is put between the parts of something else unless there is no other room. What he has moved stays exactly there, also a car on the grass. Four turns bring anything back. When there is no room, the card shakes and the cards that no longer fit are faint.
- `createBlockWorld(..., { open: true })` is the big land: painted ground (`blockGround.js`), bricks with painted holes (`farBrick`), one finger moves the land unless it is on a thing. At most 30 things and 620 blocks.

## v277: Build Lab, parts 1 and 2

The owner sent mock-ups for a whole "Build Lab" (kept, with the plan, in `~/work/dinospace-tools/build-lab/`). This is the first part. All in `components/little/games/blocks/`:

- **First screen** (`BlockHome.jsx`): Free Build, Build a challenge, My builds, and a row of worlds. Back from the board always comes here. Nothing opens by itself any more.
- **Bricks with holes** (`blockBrick.js`): the light and dark of the holes is in the shape itself, the colour is laid over it. Weak tablets get fewer corners. Softer colours (`COLOURS`), cream, purple and yellow first.
- **Bigger pieces** (`blockBundles.js`): Two, Beam, Square, Corner, Tall. They have `cells` in the catalogue and are never on the board themselves: they are ordinary blocks with the same `g`, which are moved, turned, painted, copied and taken off together, and drawn without a gap (`joined`, pieces `block.1` to `block.7`). `g` is the seventh number of a saved block.
- **Worlds** City and Blank are new. Worlds with `tile` have a small picture (`tile-`) and a soft backdrop (`place-`); the others one picture for both (`world-`). The pictures are cut from the owner's mock-up.
- **Six pictures to copy** in the same colours (`LAB` in `blockPlans.js`) come first.
- **Turning** (`turned` in `blockPick.js`) keeps the middle where it is; four turns bring everything back. A bigger piece takes along what stands on it.
- **My Creations** (`BlockCreations.jsx` with `BlockGallery.jsx` and `BlockViewer.jsx`): everything both boys have made, by kind, with hearts. Close up he turns it, plays with it, sees how it grew, takes its photo in any world, copies it, or goes on building. What his brother made he can only look at, play with and copy.
  - Kinds and names come from `blockNames.js` (the boys cannot type: a name is made up, the dice gives another). Name, heart and photo (`cover`: the side and the world) are kept with the build in `blockStore.js`.
  - "How it grew" needs no extra saving: blocks stand in the order in which he put them down, so the first third of the list is how it began.

## v276: surprises on the way

- **`components/games/surprises/`**: 15 toys that lie somewhere else on every ride: a beach ball, an egg (somebody hatches and follows him), singing stones, balloons, bubbles, a puddle, popcorn, a picnic, a present, dominoes, windmills, skittles, a rainbow ring, fireworks, and somebody who looks out of holes. `surpriseList.js` (pure) picks the kinds and the places; `rollers.js` and `poppers.js` build them; `makeSurprises.js` runs them. One toy is built per frame, and none starts before he comes near.
- **Where:** Dino Park (11 a ride, 8 on a weak tablet; when he has found everything, the arrow leads to the next toy), Wildlife Park (along the road), Space Explorer (5 on a planet), Big Railway (beside the lines, `railway/railToys.js`). No words: only sounds.
- **A new toy:** add it to `rollers` or `poppers` and its room to `ROOM`; `test/surprises.test.mjs` checks the rest.
- **Pattern Parade** has eight places instead of four, in a shuffled order; the new ones use the dinosaurs' weather.
- Butterflies and heaps of leaves in Dino Park are somewhere else every time.

## v275: every game opens faster

Measured as processor time from the tap to a quiet picture (a Fire tablet needs several times as long): chess 840 → 265 ms, World Map 706 → 173, Pattern Parade 643 → 263, Rescue Street 573 → 183, Dino Park 496 → 182.

- **Animals come one by one.** `worldquest/sculpted/<id>.data.js` has one sculpted animal each; before, 19 games fetched all 55 (4.2 MB). `data/animalNeeds.js` says which ones a game shows, and `lazyGame(load, animals)` fetches them next to the game. The list is made by `node scripts/animals/needs.mjs`, which reads the code of every game; `test/animalNeeds.test.mjs` fails when it is out of date. An animal that is not on the list throws at once.
- **`shared/snap.js`**: `snapThing` on its own, and `build` must be given.
- **`shared/melt.js`**: `bake` joins shapes in plain loops and keeps shared corners: 14 times faster, the same picture, 3.6 times fewer points to draw. Loose shapes: `joinShapes`.
- **`shared/sculpt.js`**: the clay animals are made 4.6 times faster, the same shapes.
- **Chess**: the wooden pieces are carved beforehand (`scripts/chess/bake.mjs` → `pieceShapes.data.js`; 410,000 → 100,000 triangles on a full board), and so are the pictures on the buttons (`scripts/chess/pictures.js` → `assets/chess`). Only the board that he sees is made at the start; `world.warm()` makes the map, the clouds and the toy board in small steps while he looks at the first page.
- **An animal that is not on a game's list** is shown as an egg, and the console says which one. It never stops the game. The scan also reads tables with `|` in them (Dino Rescue's words).

## What this branch does

1. **Two players.** The welcome screen says "Welcome Amari or Askia!".
   - Amari (5–6, Year 1) keeps the original worlds view and the original `amari_*` storage keys, so no progress is lost.
   - Askia (younger brother, age 3) gets a picture-only home and his own `askia_*` keys. His games are forced to the starter difficulty and his play is kept out of Amari's learning evidence.
2. **Navigation.**
   - Hash routes: `#/`, `#/home`, `#/world/<id>`, `#/play/<gameId>`, `#/stickers` and `#/grownups`, all using history state `{ depth }`.
   - Browser back and the Android hardware back button (via `@capacitor/app`) step back one screen.
   - "Leave the game?" appears only mid-game, and only after 10 seconds.
   - Grown-ups (progress, narrator and install settings) sits behind a 3-second press-and-hold gate.
3. **Six new little-explorer games:** Dino Jigsaw, Shadow Match, Rocket Builder, Fuel Up, Fire Truck Rescue and Ladder Rescue.
   - They share one shell: a start card, rounds shown on a star track, and a finish screen with 1–3 stars, level-ups, sticker reveals and Again / Next / Home.
   - Each game has 5 saved levels per child.
   - An animated "show me" hand appears on the first round, after 2 mistakes, or after 8 seconds idle.
4. **Older games.**
   - 21 of them are wrapped in short sessions (start card → progress bar → results screen). Solar, Astronaut, Curriculum Quest, Storybooks and Chess are left alone.
   - A round of bug fixes; see the commit messages.
   - Consistent back and sound buttons.
   - Star awards from the older games are scaled down (÷4) so stickers last.
5. **Drop-in artwork.** Any image saved as `src/assets/little/<name>.png|webp|jpg` replaces the SVG drawing with that name. The owner is producing the images; `docs/image-brief.md` has the list and `docs/image-templates/` has the layout guides.

## Where things live

| Area | Files |
|---|---|
| Routing | `src/navigation.js` (pure route parsing), `src/hooks/useHashRouter.js` (history, leave guard, `backToStart`), `src/main.jsx` (resets to `#/` on load) |
| Players | `src/data/players.js`; `PlayerSession` in `src/App.jsx` is keyed by player |
| Game catalogue | `src/gameCatalog.jsx` (every game with its component), `src/data/learningWorlds.js` (worlds and `LITTLE_EXPLORER_GAME_IDS`) |
| Homes | `src/components/home/ExplorerHome.jsx`, `LittleHome.jsx`, `WorldPage.jsx`, `LittleStickerAlbum.jsx` |
| Little games | `src/components/little/`: `LittleGameShell.jsx`, `DragItem.jsx`, `HandHint.jsx`, `useRoundHint.js`, `DinoArt.jsx`, `VehicleArt.jsx`, `littleArt.js` (drop-in images), `games/*.jsx` |
| Little content and levels | `src/data/littleGames.js` (`LITTLE_LEVELS`, voice lines), `src/data/littleProgress.js` (saved level per child and game) |
| Sessions for older games | `src/data/gameSessions.js`, `src/components/shared/GameSession.jsx` |
| Shared navigation UI | `src/components/shared/Navigation.jsx` (PageHeader, LeaveGameDialog, ParentGate, MiniIcon) |

## Checks before merging

```sh
npm ci
npm run lint          # must be clean
npm test              # 51 pass, 0 fail, 1 TODO (narration clips, see below)
npm run build
```

What I verified with Playwright at a 412×915 phone viewport, not on a real device:
- All 32 games open with no page errors, for both players.
- All six new games can be finished by dragging and by tapping, in both Askia's and Amari's modes.
- Mistakes bring up the hint, and a game full of mistakes gives 1 star and no level-up.
- Back navigation works from every screen, the leave guard and switching player behave correctly, and the session results screen appears for the older games.

**Not verified: a real Android device.** Please run `npm run android:debug` and check:
- The hardware back button steps back one screen and exits on the welcome screen.
- Drag and drop works with a finger.
- Colour emoji render (the Ladder Rescue animals use emoji until the artwork arrives).
- The Tic-Tac-Toe emoji marks are visible (they use `bg-clip-text` over emoji).

## Known gaps and follow-ups

1. **Narration clips.** The 80 previously missing little-explorer and shared prompts now have packaged Matilda clips. `test/offlineVoice.test.mjs` fails if any clip goes missing. New lines still need to be added to `LITTLE_VOICE_LINES` and generated with `npm run voice:offline` using `ELEVENLABS_API_KEY` or `VOICE_PROXY_URL`.
2. **Artwork.** Waiting on the owner's images (`docs/image-brief.md`). Once added, check that `dino-*` images have clean transparent edges, because Shadow Match silhouettes are made from them with `filter: brightness(0)`.
3. **Old sessions count only progress events.** Several older games don't report wrong answers, so their session stars depend on `firstAttempt` in the `answer_correct` payload. Where a game doesn't send it, every answer counts as a first try.
4. **Parent gate** is a 3-second hold. That's fine for a 3-year-old, but not strong security.
5. **Bundle size.** Solved in v201: games load when opened, so the app itself is about a third of its old size.
6. **Commit `9930279`** has a quoting error in `test/littleGames.test.mjs`, fixed in the next commit. The branch head is fine; only bisecting would hit it.

## Dino Park: seven lands and twelve treasures (v253, 29 December 2026)

The park was one green lawn, every dinosaur did the same, and after twelve wonders nothing was left. Now the land changes as he rides, and it matters who he rides.

- **Lands:** `dinopark/parkLands.js` (pure): wood, snow, crystals, red rocks, swamp, ashes, beach, the meadow in the middle, and the sandy ways between them. `parkGround.js` paints them in one picture without hard edges (`painted` in `shared/texture.js` gives it grass or grain), and makes the sea, the footprints of his dinosaur on soft ground (`makeSteps`) and what is in the air (`makeAir`). `landPlants.js` is what grows there; `plant(stage, list, tile, more)` takes plants of its own now.
- **Treasures:** `treasureList.js` (pure, tested): twelve chests, five things that only some dinosaurs can do (`GIFTS`: smash, reach, swim, small, fly). `maybe` are dinosaurs that nobody is sure about: they are never offered as a wrong answer. If the only one who can is the one that is lost today, he hears that, and the arrow leads elsewhere.
- **How it goes:** near a closed place he sees two (Askia) or three dinosaurs and chooses who can do it; then he taps the ring. Nothing happens without a tap, and he can ride away at any time. `useTreasures.js` (steps `who`, `do`, `chest`, `won`), `ParkTreasure.jsx` (what is on the screen), `parkTreasures.js` (the 3D side), `treasureModels.js` (the places and the chest).
- **Prizes:** each chest holds something for the camp at home (`campPrizes.js`); a tap makes it move. `STAND` says where each one stands.
- **Save:** `treasures` (ids) in `_dino_park_v1`; older saves simply have none.
- **To add a treasure:** a line in `TREASURES` and its look in `OF`, a prize in `MAKE` and `STAND`, then the voice. The tests check that there is room round it.

## Car Town (v249, 29 December 2026)

Star Racers opens with two painted cards: **Race** (the game as it was) and **Car Town** (`cartown/CarGames.jsx`; art `public/art/racer/card-*.webp`).

- **Driving** (`src/components/games/cartown/`): `streets.js` (map, lanes, turns, stops, routes) and `traffic.js` (nine other cars, lights, right of way) are pure and tested. `driver.js` has the rules for his own car (pure as well; the test drives for hours with it, and when he has waited 9 seconds behind others they make room). `townWorld.js` draws and films; `townLand.js`, `townPlaces.js`, `townCars.js`, `carModels.js` draw. `CarRide.jsx` is the screen, `CarTray.jsx` the choice of car, `TownMap.jsx` the map. The car only moves after a touch, and it waits at red lights and at the stripes until he presses the green button again.
- **Nine activities** (`cartown/jobs/`): engine, energy, wash, tyres, signs, digger, bus, ramp, parking. `jobPlan.js` is pure (three rounds each, by boy and level); one file draws each. Same shape as the jobs of the Big Railway.
- Saved as `<player>_car_town_v1` (`carPlan.js`). Ten gold stamps open the gold paint.
- `games/landKit.js`: grass, sea, trees and clouds, now shared by the Big Railway and Car Town.
- Tests: `test/carTown.test.mjs`.

## The Big Railway (v248, 29 December 2026)

Train Builder has a new first card: a whole island to drive over (`src/components/games/railway/`).

- `railMap.js` is the railway itself, without pictures: lines, points, ten stops, bridges, the tunnel, routes. `roads.js` has the roads, roundabouts and the crossing.
- `railLand.js`, `railPlaces.js` and `railLife.js` build the island: land, bridges, stations, shops, cars, boats. `railTrain.js` and `trainModels.js` make the trains, `trainKinds.js` says how long they are.
- `railWorld.js` puts it together and drives. It never moves before he presses Go, and it stops at the next stop by itself, or at the stop that he chose on the map.
- `RailRide.jsx` is the driving screen, `RailMap.jsx` the map, `TrainTray.jsx` where he builds his train, `BigRailway.jsx` changes between the ride and the job so that there is only one 3D picture at a time.
- `jobs/` has one thing to do at nine stops (steam, fuel, power, magnets, bridge, cog wheels, signals, harbour, town). `jobPlan.js` makes the rounds and can always be solved; `test/bigRailway.test.mjs` checks it.
- `railPlan.js` is what is kept: train, stamps, passengers, under `<player>_big_railway_v1`. Ten gold stamps open the gold paint.
- The magnet train only runs on the line in the sky; every other train stays on the ground.
- The card is `public/art/train/big-railway.webp`: painted, never a picture of the game.

## Polish: round, glossy, and never lost (v247, 28 December 2026)

The parent's bar for every game is the look of the old Rocket Builder: glossy paint, gold trim, rivets, a rich painted place around it. Polish comes before new features.

- **Game cards are painted pictures, never a picture of the game** (`public/art/catalog-v3/game-<id>.webp`, 640 x 427, see-through, the thing on a cloud with golden stars). A new card is put together from the painted things we have: `src/assets/memory-match`, and older cards in the git history (`git log --all -- public/art/catalog-v3`).
- **One paint and one room for all 3D games:** `shared/polish.js`. `glossy()` is the paint (a clear coat, but not on ground, dark things, skin or hair); `brightRoom(renderer, scene, air)` gives it something to reflect. A new 3D game uses both.
- **Round shapes:** `questKit({ low: true })` is now "soft" (rounder) on good devices and stays light on weak ones (`isLightDevice`). `makeKit({ low: true })` by itself is still the lightest, for the train board.
- **`shared/stagePad.js`:** the blue stage with rings of light under the rocket, the racing car and (flat, `floorPad`) in the German Garage.
- **Rocket yard:** `rocketBuild.js` has the trims (golden rings `hem`, painted bands `belt`, `porthole` with rivets). `launchSite.js` lays the painting `bg-fuelup.webp` so that its pad is always right under the rocket. `rocketFire.js` is fire and smoke, `spaceArt.js` the painted deep sky and sun.
- **Dino Park is a big land with twelve wonders** (`wonderList.js`, pure): `parkWonders.js` finds and wakes them, `wonderModels.js` builds them, `parkLife.js` adds butterflies, leaves, little runners and flying reptiles. The compass button at home lets him ride about; what he found is in the save (`wonders`), also when he passes one on a job.
- **The guide:** `parkGuide.js` is a golden arrow that lies on the ground in front of him. It never covers anybody: it goes away while somebody stands where it would be. `parkWay.js` (pure, tested) decides where it points in the footprint job: to where the trails part, along the trail he chose (right or wrong), and back when he is lost. It never gives the answer away. A light runs along the footprints.
- **Build Town:** empty places are building sites (`buildSite` in `townLand.js`).
- **Never out of sight:** the camera only looks from the front, so nobody can ride behind a tall wonder (`HIDES` and `roundWonder` in `wonderList.js`, tested).
- **He chooses his dinosaur:** the button at the top right, at home and while he looks about, opens all eleven (`Stable` in `DinoPark.jsx`).
- **Texture:** `shared/texture.js`. `ground(own, material)` lays grass or sand over a flat colour (it chooses by the colour; water stays smooth), and `material.userData.lay(colour)` chooses again when a place changes. `wild(own)` is the paint of trees and stones. The dinosaurs' scales are in the shader `SCALES` in `worldquest/animals.js`. New land in any game uses `ground`.
- **Chess, Sudoku and Tic-Tac-Toe are three games on the shelf** (`games/gamestable/`): one table world, `ChessTable`, `SudokuTable` and `RowTable` in `GamesTable.jsx`. `cloudTop.js` is the sky, `tableBoard.js` the board with its golden rim, `chessPieces.js` the turned pieces.
- **The shelf keeps the painted cards.** The parent wants them; do not put pictures of the games there.
- **To add a wonder:** a line in `wonderList.js`, with `HIDES` if it is tall (the tests check the room round it), a maker in `STANDS`, then the voice.

## German Garage has jobs for the town (v246, 28 December 2026)

It was always: build a car, race it, or find a picture. A lorry button now leads to one of four jobs, in the garage and at the finish of every race (afterwards he builds the next car).

- **Four jobs take turns** (`games/garage/jobs/`): `load.js` (which food, and how many, onto the lorry; it is counted aloud in German), `drive.js` (Links, Rechts, Geradeaus to the zoo, the school...; the town turns round his own car), `balloons.js` (which colour, and which animal gets it), `call.js` (the cars with these numbers may go; Amari remembers two to four in a row). Each has three rounds.
- **Code:** `jobPlan.js` decides (pure, tested) and picks mostly words he knows, with a new one now and then. `jobWords.js` has the English lines; the German words are always the recordings (`de(word)`), and a new word says what it means (`teach`). `jobWorld.js` is the yard, `townModels.js` and `foodModels.js` the models, `GarageJob.jsx` the screen on the shared `games/jobs/JobShow.jsx`.
- **The save** is the garage's own (`jobs`, `skill`, `run` are new; old saves stay good). What he gets right at once counts for the word, as in the races.
- `games/jobs/rounds.js` is shared by the word tricks and these jobs. `keep({ ... })` brings him back into the middle of a round when the screen is turned.
- **Fixed on the way:** the two buttons after the German race could not be seen (`.sr-next` is only shown with `data-calm`, since the calmer finish of Star Racers). Always look at a button in a picture; a script finds invisible ones too.
- `keep(more, true)` when `more` is right at every moment; a round that is won never comes back when the screen is turned. `recall` on `JobShow`: with the sound off, what is asked comes back after a short answer.
- **To add a job:** `JOBS` and `MAKE` in `jobPlan.js`, a maker in `MAKERS` in `jobWorld.js`, words and a picture in `jobWords.js`, then the voices.

## Magic Words has four tricks between the words (v245, 28 December 2026)

It was always the same: build a word, watch it appear. Now after every three words there is one trick on a little stage, and then the words go on.

- **Four tricks take turns** (`games/magicwords/tricks/`): `swap.js` (change one letter and the thing turns into another), `hop.js` (help a friend over the water, letter by letter, in the order of the word), `feed.js` (the monster eats what starts the same; for Amari, what rhymes), `card.js` ("big red bus": find it; Amari reads the card himself). Each has three rounds.
- **Code:** `trickPlan.js` decides (pure, tested), with the save `words_tricks_v1` (`n`, `level`, `streak`, `words`). `trickWords.js` has every line, `wordThings.js` the extra models, `trickWorld.js` the wooden stage, `WordTricks.jsx` the screen. `Turns` in `MagicWords.jsx` goes from words to trick and back.
- **One stage for all such tricks:** `games/jobs/showStage.js` (the 3D stage) and `games/jobs/JobShow.jsx` with `jobShow.css` (his fingers, the hint, the speaker button, the end). The memory show uses them as well. `faceOf(state)` puts a picture of what is asked for on the speaker button.
- `down()` of a trick says whether the touch did something. Three touches in a row that did nothing bring the hand.
- **Turning the screen** builds the stage again: `keep()` gives how far he is inside a round, `begin(round, n, had)` puts it back (`jobs/rounds.js`).
- `touched()` in `jobs/jobKit.js`: all of a thing can be touched up to its edges, not only its middle.
- **Feeding is fair for Askia:** he gets only things he can name at once (`FOOD.start`), and nothing that would be right by another name (`ALSO`). A mug and a cup never come together.
- **To add a trick:** `TRICKS` and its plan in `trickPlan.js`, a maker in `trickWorld.js`, words in `trickWords.js`, then the voices.

## Space Explorer: four missions with the aliens (v244)

Every other trip there is a landing pad with aliens beside the rocket instead of the job of the place. He walks to the
glowing beacon and plays one of four missions, dealt so that the same one never comes twice in a row:

- **make**: an alien needs so many eyes, legs and horns. One of three plates is just right. Amari's alien already has some,
  so he works out how many more; legs come in twos.
- **dots**: join the stars in the order of their numbers. Askia counts 1, 2, 3; Amari goes on from any number, backwards,
  or in twos, fives and tens. The stars become a picture.
- **light**: turn the mirrors until the light hits the crystal.
- **who**: Askia looks for a colour, a number of eyes, the biggest or the smallest; Amari reads made-up names.

The code is in `src/components/games/space/camp/`: `campPlan.js` (all the rules, pure), `campWords.js` (every line),
`alienModels.js`, `campKit.js`, one file for each mission and `alienCamp.js`, which joins them to the world. `missionOf(log)`
decides from the number of trips. The save has a new optional field `skill` (`level` 0 to 2); old saves stay good.
Tests: `test/spaceCamp.test.mjs`.

## Memory Match has a show between the boards (v243, 28 December 2026)

It was only ever the same board of cards. Now the arrow after a board leads to one trick on a little 3D stage, and then come the next cards.

- **Four tricks take turns** (`games/memory/show/`): `cups.js` (follow the friend under the cup; Amari later follows two), `gone.js` (the curtain shuts, somebody has gone: who?), `song.js` (sing it after them, one note longer every round), `doors.js` (who lives behind which door?). Each has three rounds, and a round only starts when he rings the bell.
- **Code:** `showPlan.js` decides (pure, tested): `trickOf`, `planTrick`, and the save `memory_show_v1` (`n`, `level`, `streak`, `turn`). `showWorld.js` is the theatre on the shared `games/jobs/jobStage.js`, `showBits.js` the bell and the rounds, `MemoryShow.jsx` his fingers, the hint and the end. It is a chunk of its own; without it, or without 3D, the cards simply go on.
- `turn: 'trick'` is set when a board is done, so he still gets his trick if he leaves in between. A board he has begun comes first. Two players get cards only.
- Two easy tricks in a row make the next ones harder, two hard ones easier.
- **Stars with a receipt:** a game that calls `onCelebrate` with a `rewardToken` must be in `DINO_GAMES` in `playerRewards.js`, and in `lessonOwnsRetry` in `App.jsx`. Without it nothing is saved and a warning appears.
- **To add a trick:** `TRICKS` and `MAKE` in `showPlan.js`, a maker in `MAKERS` in `showWorld.js`, words and a picture in `showWords.js`, then the voices.

## The Shop is a real place (v251, 29 December 2026)

- **Every shop has its own room.** `shopPlaces.js` builds the window, the cupboard, the glass counter with goods on plates and the shutters in front of what is not sold yet; `shopViews.js` paints what is seen through the window. Paint and light come from `shared/polish.js`. The window is built again when the screen changes its shape (`frameWindow` in `shopWorld.js`).
- **Customers are 3D.** `shopGuests.js` makes the twelve animals (from `games/critters`) and the two brothers (for the shop for two). They walk in, look at the child, wave their arms when they are happy and walk out. `PETS`, `petFor` and `hatFor` in `shopPlan.js` say who comes and with which hat.
- **Two new shops**: ice cream (`coldGoods.js`) and garden (`gardenGoods.js`). They are at the end of `GOODS`, so old saves stay valid and the shops come as treats.
- **A fifth job, `make`** (`jobs/make.js`): an ice cream, a cake, a rocket or a tower from layers. Askia copies one from the bottom up; Amari sees five layers of a pattern and adds three (`PATTERNS` in `jobPlan.js`).
- **To add a shop:** `GOODS` in `shopPlan.js`, six models, `FIT` for tall ones, `LOOKS`, `PLACE`, `VIEWS`, `LAYER`/`FOOT`/`TOP` in `make.js`, `NAMES` and `SHOP_NAMES`, `MAKE_PIC` in `TheShop.jsx`, then the voices.

## The Shop has other jobs (v242, 28 December 2026)

Askia only ever matched coins, and Amari only ever paid or gave change. From the second day on, every other visit is a job at the big table.

- **New jobs** (`little/games/shop/jobs/`): `scales.js` (make both sides the same; Askia puts fruit on or takes it off, Amari finds the two weights that are missing), `shelf.js` (the new things: Askia sorts them into baskets, Amari puts them in order from cheap to dear), `gift.js` (a present just like the one shown; Amari's goes under a cover when he starts, and a tap lifts it again), `bags.js` (party bags, the same for everybody; Amari then says how many each one gets).
- **Code:** `jobPlan.js` decides (pure, tested): `isJob`, `jobKind`, `planJob`. A job is worked out from the day and the visit, so the save is the same as before. `jobRoom.js` is the table inside the shop's own 3D world, on the shared `games/jobs/jobStage.js`. `useShopJob.js` has his fingers, the hint and the end.
- A job never changes how hard the customers' money is (`jobDone`).
- **Turning the screen:** `jobStage.js` builds a job again for the new shape, but only once nothing is in the air (`ctx.quiet()`, at most 3 s). Before, the last weight landed on scales that no longer existed and the job never ended.
- **To add a job:** `JOBS` and `MAKE` in `jobPlan.js`, a maker in `MAKERS` in `jobRoom.js`, words in `jobWords.js` (`JOB_SAY`, `JOB_NAMES`), a picture in `JOB_PIC` in `TheShop.jsx`, then the voices.

## Dino Park has four new jobs (v241, 28 December 2026)

Every day used to be find, feed, dig. Now seven kinds take turns. While somebody is still lost a day begins with the search, and the other two are never the ones of the day before.

- **New jobs:** `eggs` (each egg to its nest, then he knocks until they hatch; colours for Askia, number words and dots for Amari), `babies` (ride round and fetch them, they follow one behind the other to their mum; Amari takes the smallest number first), `bridge` (the log that is as long as the gap; for Amari the two make ten), `line` (from small to big, later also from big to small).
- **Code:** `dinopark/jobs/dinoPlan.js` decides (pure, tested): `kindsOf`, `MAKE`, `GOOD` (a saved job that makes no sense). `eggs.js`, `bridge.js` and `line.js` stand in the glade (`GLADE` in `parkWorld.js`) on the shared `games/jobs/jobStage.js`; `parkBabies.js` is out in the park. The turns come from `takeTurns` in `data/dice.js`, which the Wildlife Park uses too.
- **Half-way work is kept:** a job's `keep()` goes into the save as `part` after every step, and `KEPT` in `dinoPlan.js` says whether it makes sense. `usePark.js` shows `doing` (the job he set off for) until he is home again; the save may have gone on to the next one by then. Reading `save.jobs[save.at]` for the screen crashed the party after a dig.
- **To add a job:** `OTHERS`, `isScene`, `MAKE`, `GOOD` and `KEPT` in `dinoPlan.js`, a maker in `dinoJobs.js`, words in `JOB_SAY` (with `...Go`), a picture in `STEP_PIC`, then the voices. The save is the same as before.

## Wildlife Park has four new jobs (v240, 28 December 2026)

The park used to repeat feed, count and wash. Now seven kinds take turns, and never the same kind on two days running.

- **New jobs** (`wildpark/jobs/`): `hide.js` (listen to the clue, tap where the animal hides; Askia hears one word, Amari two, later only what it is not), `photo.js` (take a picture of the group of just so many; the real picture stays on the screen), `family.js` (each baby to its mum), `vet.js` (a plaster on every sore spot: shapes for Askia, small sums for Amari).
- **Code:** `wildPlan.js` decides (pure, tested): `KINDS`, `kindsOf(day, many)`, `fits`, `SCENES`. `parkJobs.js` lists the makers. The stage they run on, `src/components/games/jobs/` (`jobStage.js`, `jobKit.js`), is shared with Build the Town. `parkWorld.js` lost its ground, its spots and its picture fitting to `parkLand.js`, `parkSpots.js` and `parkFit.js`.
- **To add a job:** a plan in `wildPlan.js` (`KINDS`, `isScene`, `SCENES`), a maker in `parkJobs.js`, words in `JOB_SAY`, then the voices. The save is the same as before.

## Build the Town has six kinds of job (v240, 28 December 2026)

Every building used to be the same five steps. Choosing, the floors and the roof stay; the two jobs in the middle now change. In three buildings all six kinds come by, and never the same kind in two buildings running.

- **Old jobs:** floors off or the lift (`change`), and the windows at night (`lights`).
- **New jobs** (`town/jobs/`): `pipes.js` (tap to turn the pipes until the water runs to the house; blue shows how far it comes), `homes.js` (each animal to its own floor; Amari's floors are small sums), `wash.js` (rub off the mud and see who is behind it), `mirror.js` (make the right side like the left).
- **Code:** `jobs/jobPlan.js` decides (pure, tested), `games/jobs/jobStage.js` runs one job at a time inside the town's world, `games/jobs/jobKit.js` is choosing and dragging, `townJobs.js` lists the makers. They use the Carnival's `actTools.js`. Turning the screen lays a job out again and keeps what he has done (`keep()` in each job).
- **To add a job:** a plan in `jobPlan.js` (`JOBS`, `isScene`, `PLANS`), a maker in `townJobs.js`, words in `JOB_SAY`, a picture in `STEP_PIC`, then the voices. The save is the same as before.

## Star Racers: nothing stays behind (v239, 28 December 2026)

After "Again!" the trailer, the letters and the other cars of the last drive were still there. `race()` now calls `drop()` first. `state().things` counts what stands in the world; it must be the same for the same kind of drive. The Carnival no longer measures its screen after it has closed.

## Star Racers has more kinds of drive (v238, 28 December 2026)

Every second go used to be the same race. Now the green Go button plays the next kind in a round of six, shown by the picture beside it (tap the picture to choose another).

- **Amari:** race, delivery, jumps and blocks, word hunt, race, number trail. **Askia:** race, delivery, jumps and blocks, balloon hunt, race, number trail. The very first go is always the race.
- **Fetching drives:** the thing he needs is never in the lane he is already in, so he always has to steer. What he gets flies into the trailer. Two misses in a row: only the right one is left, with a green arrow. When there are no rows to spare, the other lanes are blocked. So he always gets there.
- **Jumps and blocks:** the car stops by itself before a block or a log and waits; a hand shows the button. A press on Jump a bit early is kept for the right moment. A small child who only taps knocks the block over after six knocks.
- **Nothing plays itself:** after nine seconds without a touch the car stops.
- **Never stuck, never lost:** any press (jump, arrows, the road) shakes the block he stands before; after six it falls, and what he needs rolls into his lane. At the finish the word or the numbers float over the car, and the two buttons wait until his finger has rested.
- **Code:** `racer/runPlan.js` (what is asked and what stands on the road; pure, tested), `runRoad.js` (the 3D things, stopping, jumping, trailer), `runGame.js` (what happens and what is said), `RunBoard.jsx` (the board at the top), `runModels.js`. The race itself, Build and Race and Draw and Drive use the same engine without a `job`.
- **To add a kind:** a `kind` in `makeRun`, its place in `DRIVES`, its word in `DRIVE_WORD` and its picture in `DRIVE`, then make the voices. The save is the same as before (`<player>_racer_v1`).

## Pattern Parade is a carnival (v237, 28 December 2026)

- **It is now one 3D game** (id still `pattern`; the picture quiz is gone). One carnival is a march past five stops to a fairground. At each stop he makes something, and it joins the parade as a wagon. Nothing marches by itself: each tap on the drum is one step and the next beat of a real tune.
- **Eight kinds of act**, never the same twice in one carnival: who comes next, copy the bear's drums, paint the wagon, build the next tower, dance the next move, mend the lights, hop the frog over the stones, and a pattern of his own. Askia gets shorter and simpler patterns; they grow every few carnivals. Four places take turns: town, sunset, night and snow.
- **Code:** `src/components/games/carnival/`. `carnivalPlan.js` decides what is asked (seeded by the number of the carnival) and holds the save (`<player>_carnival_v1`), `acts/` has one file for each act, `carnivalWorld.js` the one 3D scene, `floats.js` the wagons, `carnivalWords.js` every spoken line.
- **To add an act:** add its plan to `carnivalPlan.js`, a maker to `acts/index.js`, its words to `carnivalWords.js`, its wagon to `floats.js`, then make the voices.
- **Badges:** the three old parade badges come after the 1st, 3rd and 6th carnival. Badges won in the old quiz stay.
- **Turning the screen:** an act that looks different on an upright screen (`ctx.tall`) is built again when the screen is turned, unless it is already solved (`ctx.closing`).
- **Lights:** `repairs()` makes sure that the string can be mended in one way only.
- **Stars:** `DINO_GAMES` in `src/data/playerRewards.js` is now the one list of newer games that give stars. A game that is not on it shows "could not save your reward".

## Rescue Street has eight kinds of rescue (v236, 28 December 2026)

Every street used to be fire, ladder, fire, ladder, fire. Now five of eight kinds come up, never the same kind twice in one street, and every kind comes round again soon.

- **Fire** and **ladder** work as before.
- **Flood** (`flood.js`): push the pump handle down; the water falls and he counts down to zero. Amari's water falls in ones, twos or bigger steps.
- **Stuck car** (`stuck.js`): drag the hook to the car, then heave it out of the mud, counting the pulls.
- **Jump** (`jump.js`): slide the big net under an animal who floats down with an umbrella. A miss puts the animal back at the window, and the next try is calmer.
- **Torch** (`torch.js`): it gets dark; sweep the lamp about and find who is hiding.
- **Fallen tree** (`tree.js`): saw it at the number the guide says.
- **Broken bridge** (`bridge.js`): Amari finds two boards which together fill the gap (number bonds). Askia puts the shapes in their holes.

Where it lives: `src/components/little/games/rescueStreetPlan.js` (which kinds, how hard), `rescue/streetWorld.js` (the street, driving and camera), `rescue/streetLook.js` (light and sky), `rescue/streetBits.js` (drops and confetti), `rescue/jobs/` (one file for each new rescue, and `jobTools.js`, which is all a rescue may use from the street). A new kind of rescue is one new file in `jobs/`, one planner in the plan and its lines in `streetWords.js`.

Nothing moves on by itself: an animal only jumps after a tap. Saves keep their old shape and key.
- **One finger plays:** `src/components/shared/oneFinger.js`. A second finger never ends a drag, and a resting thumb never blocks the other hand. Taps on the sky do nothing: a tap only pumps, pulls or saws on the thing itself.
- **The falling friend** always lands beside the sheet the first time, so he has to slide it. After a miss it comes straight down.
- **Amari's hint:** where he has to work something out, he hears the question again after 6 seconds; the hand comes 14 seconds later.
- **Two taps on Back** never go past home: `switchPlayer` in `App.jsx` ignores the first 0.9 seconds of a new screen.

## Time Teller is a day to live (v235, 28 December 2026)

- Time Teller used to be a clock with cards and a quiz. It is a 3D street now, for both boys: six places of one day stand along a road, and **turning the hands of the clock walks both brothers along it**. The sun, the moon and the light follow the hour. At each place there are three things to tap (open the curtain, pour the milk, put out the candles), then a photo with its time on it. In the evening the hands move the whole day once more.
- **Six days**: school, beach, snow, birthday, farm, camping. Two are open at first, each new day opens one more. 25 things to do; the hours are different each time.
- **Five kinds of asking**, taking turns: turn the hands to the time; choose the clock that fits; stop the running clock at the right moment; what do we do at this time?; so many hours later. Five levels: o'clock, half past, quarters, digital time, "3 hours later". Askia has the short hand only. A level goes up after four good moments and down after two poor ones.
- Nothing starts by itself: the clock runs only after the green button, and he goes on himself.
- Code: `src/components/games/time/` — `dayPlan.js` (days, hours, questions, save `<id>_time_days_v1`; no pictures, tested in `test/timeDays.test.mjs`), `dayWords.js`, `dayKids.js` (the brothers and their clothes), `daySets.js` (19 places), `dayScenes.js` (what can be done there), `dayStreet.js` (road, hills, sky by the hour), `dayWorld.js`, `dayGame.js` (what happens next), `useDay.js`, `TimeTeller.jsx`, `DayAsk.jsx`, `DayPicker.jsx`, `DayClock.jsx` + `Hands.jsx` + `dayMaths.js` (the clock itself), `time.css`. Postcards: `public/art/days/`.
- A clock stopped too late starts again from where it began, a second tap on Play within 0.7 s is not a stop, and a touch that turns no hand is not an answer. Photos are not saved: after a break small signs stand in for them at the party.
- The old progress sets the first level. Clock badges come after the first, third and sixth day; old ones stay.

## Eagle Eyes is a safari (v234, 28 December 2026)

- Eagle Eyes used to be a map with two flat games behind it (Spot the Difference, Odd One Out). It is one 3D game now, for both boys: an eagle with goggles flies to a place, there are five stops on each trip, and everybody who is found is photographed. The photos are real pictures of the scene.
- **Eight places** (savanna, farm, sea, dinosaurs, jungle, night woods, snow, Japan), 45 animals. Three are open at first and each trip opens one more. The album shows who has been found; the rest are shadows.
- **Seven kinds of looking**, taking turns so that no two trips are the same: hiding behind things, find by picture (and balloon colour), odd one out, baskets that change places, be quick with the camera, what changed, who has gone. Five levels each, which go up after four good stops and down after two poor ones.
- Fair to look at: `paintsFor` and `canDiffer` in the plan say which paint can really be seen on whom (measured) and who looks the same from behind; everybody is turned to the camera by the same amount; whoever hides always shows at least 0.85 beside the thing. A trip that he leaves for another place waits for him (`save.left`).
- Nothing starts by itself: whatever moves waits for the big eye button. After a long wait somebody wiggles, and only then does a hand point.
- Code: `src/components/games/eagle/` — `eaglePlan.js` (places, puzzles, save `<id>_eagle_eyes_v1`; no pictures, tested in `test/eagleEyes.test.mjs`), `eagleWords.js`, `eagleModels.js` (eagle, hiding places, baskets), `eagleLand.js`, `eagleActors.js`, `eagleWorld.js`, `eagleGame.js` (what happens next), `useEagle.js`, `EagleEyes.jsx`, `EagleAlbum.jsx`, `eagle.css`. Postcards: `public/art/eagle/`.
- `spot` and `oddoneout` lead to it (MERGED in `journeys.js`). Their screens are gone; their old progress is still read by the sticker album.

## v233: Story Movies lives in Storybook Studio

- One picture for stories (`storybooks`). `storymaker` and `writingdesk` lead to it. Storybook Studio looks as before; the first card on its shelf is "Make a film" ("Carry on" while a film is half made), and his finished films stand below the books.
- `src/components/games/story/StoryStudio.jsx` switches between the two and hands the cards to `StorybookStudio.jsx` (`makeCard`, `myFilms`). A film pressed on the shelf plays at once (`watch`). Back goes to the books first.
- Saves are unchanged (`<id>_story_movies_v1`).

## v232: Code Cadets is a new game, Pip's islands

The old Code Cadets (flat grid, long texts, only for Amari) is gone. Now eight islands lie in the sea, each with a sleeping machine. Pip brings a battery to its plug; after three batteries the machine wakes up and keeps running for good, and Pip gets a new hat. Both boys play it. The files are in `src/components/games/pip/`:

| File | What it does |
|---|---|
| `pipRules.js` | How Pip moves, what a card means, and the solver. No screen, no 3D. |
| `pipPlan.js` | The islands, the puzzles that are made for them, his own maze, and the save `<id>_pip_islands_v1`. |
| `pipGame.js` | What happens next: islands, cards, go, mistakes, winning. `usePip.js` joins it to React. |
| `pipWorld.js`, `pipBoard.js`, `pipMachines.js`, `pipModels.js` | The sea and islands, the board with the robots, the eight machines, the small models. |
| `CodeCadets.jsx`, `PipCards.jsx`, `codeCadets.css`, `pipWords.js` | The screen, the cards, and everything it says. |

- **Askia:** on the first four islands he turns arrow signs that lie on the ground. On the last four he puts down arrow cards, with exactly as many places as he needs.
- **Amari:** each island is another idea: arrows, fetch the battery first, find the wrong card, how many steps, jump over water, drive with left and right turns, cards that go round and round, two robots with one program.
- Puzzles are made fresh and are always solvable (a test makes and solves hundreds of them). `level` goes up when he does well. When he comes back to a machine, batteries and mistakes are mixed in and the sky changes.
- After a mistake the cards stay, the wrong one is red, and the next arrow replaces it. Nothing plays itself; a hand only points.
- The ninth island is for making a maze. It has to be possible, and once he has done it himself his brother can play it.
- `rover.js` and `codeProgress.js` stay for the badges that were already earned. Old saves are not touched.

## v231: Games Table

- One table with every board on it (`gamestable`) in place of Chess, Tic-Tac-Toe and Picture Sudoku. `chess`, `tictactoe` and `sudoku` lead to it (`MERGED` in `src/data/journeys.js`).
- Three in a row, a toy puzzle (sudoku with toys, 4 by 4 up to 6 by 6), Star path (one chess piece fetches the stars, which teaches how it moves) and, for Amari, real chess. He plays against a small dinosaur or his brother; the other side only moves after he has moved.
- `src/components/games/gamestable/`: rules without pictures in `threeRow.js`, `toyGrid.js`, `starChess.js`; order, levels and the save in `tablePlan.js`; what happens next in `rowGame.js`, `gridGame.js`, `starGame.js`, `chessGame.js` and `useTable.js`; 3D in `tableWorld.js`, `tableBoard.js`, `tablePieces.js`; every line said in `tableWords.js`.
- A toy puzzle can always be finished without guessing (`simple` in `toyGrid.js`), and every star can be fetched in any order (`reachesAll` in `starChess.js`). A toy goes to the square it is dropped on (`useLift` says where it was let go).
- Save: `<id>_games_table_v1`. A chess game that was not finished comes along the first time; the old saves are only read.
- The album shows the old chess and space badges only to a child who has already earned them.

## v230: Draw and Drive

- One tracing game (`bigtrace`, for both boys) in place of Letter Trace, Big Tracing and Sky Shapes (`trace` and `jet` lead to it through `MERGED`). The line he draws becomes a road, then he holds his finger down and drives along it; the picture the letter stands for waits at the end.
- Roads, shapes (rainbow roads in the sky), every letter big and small, 0 to 9, short words and his own name, and ✏️ a road of his own. What he has drawn least comes next, and he can pick anything from the picture book.
- `src/components/games/drawdrive/`: `drawShapes.js` (the lines), `drawPlan.js` (order, book, save), `drawPath.js` (following a line, the trip), `drawWords.js` (every line said), `useDraw.js` (what happens next), `drawWorld.js` + `drawRoad.js` + `drawLand.js` + `drawEnds.js` (3D), `DrawBook.jsx`, `DrawDrive.jsx`.
- Save: `<id>_draw_drive_v1`. What was traced in Big Tracing comes along the first time; the old saves are only read.
- `now` in the save is what he has begun and how many of its lines are drawn, so leaving in the middle loses nothing. His own road is kept with every third point.
- A hand that rests on the picture gives way to the finger that draws. After a few quiet seconds a hand shows where to start; it never draws by itself.

## v229: Build your rocket, then fly it

- Rocket Builder is part of Space Explorer now. `rocketbuilder` leads to `spaceexplorer` (`MERGED` in `src/data/journeys.js`).
- He builds a rocket on the pad (body, nose, wings, engine, colour, picture) and every trip is flown in that same rocket: on the map, in flight, landing and coming home.
- Each planet gives a present the first time: a new part. Presents that wait are marked on the rocket button, and come one after another.
- Files in `src/components/games/space/`: `rocketParts.js` (parts, presents, the save), `rocketBuild.js` (shapes), `rocketPictures.js` (tray pictures), `spaceYard.js` (the pad), `RocketYard.jsx` and `useYard.js` (the tray).
- Save: `<id>_space_rocket_v1`. The old `rocket_workshop_v1:<id>` is only read, the first time, also when that rocket was only half built.
- `dinos/useLift.js`: a part can be dropped anywhere over the picture, not only higher up. Dino Park uses it too.

## v228: Dino Park

- One 3D dinosaur park (`dinopark`) in place of Dino Detective, Dinosaur Discovery and Shadow Match. Their old addresses, stars and favourites lead to it (`MERGED` in `src/data/journeys.js`), and nothing a child has saved is deleted.
- He rides a dinosaur by holding a finger on the ground. A day has three jobs: follow the right footprints and pick the shadow, bring the right food and the right number, and put a skeleton together. Everybody he finds comes to live in the park, next to the dinosaurs he saved in Dino Rescue.
- `src/components/games/dinopark/`: `parkDays.js` (days, levels, the save, no pictures), `parkList.js` (feet and food), `parkSay.js` (every line), `usePark.js` (what happens next), `parkWorld.js` (the 3D park), `parkTrail.js` (footprints and shadows), `parkFeast.js` + `parkFood.js`, `parkDig.js` + `parkBones.js`, `DinoPark.jsx`. Buttons share `dinorescue/dinoRescue.css`.
- Save: `<id>_dino_park_v1`. `part` on a job is how far he had come in it, so leaving in the middle loses nothing.
- With the sound off, Dino Park and Dino Rescue write the line above the picture (`words` from `dinos/useTalk.js`).

## v227: Dino Rescue
- **Dino Rescue** (id `dinorescue`, `src/components/games/dinorescue/`) is the one reading game, for both boys. It replaces Sound Safari, Letter Launch, Spelling Studio, Dino Hangman, First Sounds and Word Rescue; their addresses, stars and favourites lead to it (`MERGED` in `journeys.js`) and their old saves are never touched.
- He holds a finger on the road to drive a jeep through a 3D jungle: choose the way (first sounds, rhymes or words on signs), build a word to mend the bridge, choose the way again, then read the lock and free the dinosaur. It runs home beside him and lives in his camp. After all eleven, eggs hatch into babies.
- Askia has single sounds and two choices; Amari goes from three-letter words to whole sentences (`level` 0 to 3, up after two easy rescues, down after two hard ones).
- `rescueList.js` = every word and how it splits into sounds; `rescuePlan.js` = what each rescue asks and the save `<id>_dino_rescue_v1` (pure, `test/dinoRescue.test.mjs`); `useRescue.js` = what happens when; `rescueWorld.js`, `rescueStops.js`, `rescueCamp.js` = the 3D world.
- **`src/components/games/dinos/`** is shared by every dinosaur world: `dinoData.js` (made by `npm run animals dinos`, never by hand), `dinoActor.js` (walk, roar, eat, jump), `jungle.js`, `stage.js` (camera, light, sparks) and `useTalk.js` (says one thing after another; a `{ run }` in the line always happens, even when something else is said first).
- Letter Trace: round letters are true curves, and a small wobble of the finger is allowed. Storybooks keeps its books and any stories already made; making new ones is Story Movies.

## v226: the storyteller waits
- Found in a live rehearsal: in Story Movies each recorded piece began just before the last one ended (up to 0.3 s), and the end of his own typed sentence, read by the device voice, was guessed. `useNarrator.js` now goes on only when a piece has really ended, with time limits so a film can never stick.
- `speakOut(line, { onStart, onAt, onEnd })` reports on the device voice.

## v225: Story Movies
- **Story Movies** (id `storymaker`, `src/components/games/story/`) is the story writing game, for both boys. He writes a story one sentence at a time, every word he picks happens on a 3D film set, the full stop is the "Action!" button, and at the end the whole story plays as a film and goes on his shelf (30 films, `<id>_story_movies_v1`).
- Amari spells one key word on each page (pale letters until he has written that word twice) and has a page of his own to type anything; words the set knows (`knows` in `storyPlan.js`) come alive. Askia only picks pictures and has fewer of them.
- `storyPlan.js` = words, pages, saves (pure, tested in `test/storyMovies.test.mjs`); `useStory.js` = what happens when; `storyWorld.js` directs, `storyActor.js` moves one star, `storySets.js` the places, `storyModels.js` the extra characters; `useNarrator.js` joins recorded pieces and lights up each word.
- To add a word: put it in the list in `storyPlan.js`, add its picture `public/art/story/<slot>-<id>.webp` (heroes also need one per colour), a model or set, then run the voice script. Offline art lists are in `public/sw.js` and its test.
- **Releasing:** the app now has over 15,000 files, so `vercel deploy` needs `--archive=tgz` or it is refused.
- The old Writing Desk is behind the shelf (Amari only) with all its saved work; `#/play/writingdesk` opens Story Movies.

## v224: Music Party and the German word hunt
- **Music Party** (id `tunes`, `src/components/games/tunes/`) is The Band and Piano Party in one. Four tabs: Play, Learn (ten public-domain tunes), Copy (listen, then play it back) and Make (a 16-step loop he records himself). Twelve instruments, six beats. `studioPlan.js` holds the pure rules (songs, beats, copy rounds, saves), `useStudio.js` the loop and recording, `useLesson.js` and `useCopy.js` the other two modes, `instruments.js`/`drumVoices.js`/`synth.js` make every sound, so there are no music files.
- Songs save to `<id>_music_v1`. The old `<id>_band_v1` is read once and never changed. `#/play/band` opens Music Party.
- Recording starts on the next strong beat after a count of four. Pressing red again, or Stop, keeps what he has played.
- **German Garage** has a word hunt (`WordHunt.jsx`): he hears a German word and finds its picture; animals, things that go, food and places. A new word is always shown to him first.
- `trapTab` keeps the Tab key inside an open sheet. Never make every child of a stage `position:relative`: it drags the hand pointer into the layout.

## v223: chess lessons
- Tapping a chess lesson stopped with "C is not defined", only in the built app: esbuild loses a name when a chained `?.()` is a parameter's default value. Keep such code in the function body. `test/builtNames.test.mjs` rewrites every file the way the build does and looks for lost names.
- Piece Lessons opens on the pieces (`chessPieces.css`): tap one to hear how it moves, then Move it!, Puzzles, More or Back to Chess.

## Rules the next agent should keep

- Children should not have to read to play. Say an instruction (add it to `GUIDE_LINES` or `src/data/spokenLines.js`, then run `VOICE_PROXY_URL=https://dinospace.netlify.app/api/voice npm run voice:offline`) and wrap its on-screen copy in `className="said"`. Tool buttons use `Cue`, progress uses `Steps`.
- **Nothing ever plays itself.** When nobody touches the screen a hand may point and the voice may ask again, but the game never presses a button, drives or answers. A few games have no forward button; they bring the next question once he has answered this one. Mark the forward button on a cover, round or chapter end with `data-keep-going`: it glows so a child can find it without reading.

- Overlapping games share one shelf picture and one map: see `src/data/journeys.js` (pure, tested in `test/journeys.test.mjs`) and `src/components/journey/`. Each stop keeps its own id, address, saves and rewards. A game joins a journey by being listed there; it must report `onPhaseChange('play')` and then a round-over phase so the map can walk on. `tileFor(id)` gives the picture a game lives behind. A game that claims stars must be in every list in `playerRewards.js`; the journeys test checks this.
- Marble Run lives in `src/components/little/games/marble/`: `board.js`, `motion.js` (the whole roll is worked out before it is drawn), `walls.js` and `marbleStore.js` are pure and tested in `test/marbleRun.test.mjs`; `marbleModels.js` and `marbleWorld.js` draw it. Words and spoken lines are in `marbleWords.js`.
- Marble Run since v250: two walls. The puzzles (`makeWall`, ten kinds of goal for Amari, six for Askia) and his own wall (`ownWall`, more room, no goal, the machine on top can be moved, the wand builds a `surprise`); `other` in the save is the one he does not see. New parts are in `newParts.js`, the six places in `marbleLand.js` (behind the wall) and `marbleProps.js` (beside it), the marbles he can win in `marbleSkinList.js` and `marbleSkins.js`. Saves from before keep the number of the wall but not what stood on it, because the walls were made again. A new part needs: `KINDS` (at the end), a way to roll in `motion.js`, a shape, a word, a line, a sound, and a place in the `likes` of a goal.
- The Shop lives in `src/components/little/games/shop/`: `money.js` (whole pence only), `shopPlan.js` (shops, levels, customers, hints) and `shopStore.js` are pure and tested in `test/shop.test.mjs`; `shopGoods.js`, `shopModels.js` and `shopWorld.js` draw it. Words and spoken lines are in `shopWords.js`; prices are never read out whole, so no new recordings are needed for new prices. Money is real British coins and £5 and £10 notes; change is taught by counting up from the price.
- Train Builder lives in `src/components/little/games/train/`: `track.js` (grid, routing, the line), `trips.js` (passengers) and `trainStore.js` (save) are pure and tested; `trainModels.js` and `trainWorld.js` draw it; `TrainBuilder.jsx` is the screen. New lands go in `LANDS` plus `LOOKS`; new parts go in `trainStore.js` plus `trainModels.js`. `network.js` holds branches, points, routing and which station each way leads to (pure, tested in `test/trainNetwork.test.mjs`). A new land also needs a name in `LAND_NAMES`, a picture in `public/art/train/` and both offline lists. Every button needs an entry in `trainWords.js` (one-word label, plus one spoken line saying what it does and why) and a `data-tell`, so the question-mark tour can explain it.
- Train Builder opens on a chooser. "My own" is free building: `freeTrack.js` (drawing, things, ready-made pieces), `freeSim.js` (trains) and `freeStore.js` (one save per land and child) are pure and tested in `test/trainFree.test.mjs`; `freeWorld.js` draws it and `FreeRailway.jsx` is the screen. A new thing goes in `THINGS` and `freeThings.js`.
- Jigsaws lives in `src/components/little/games/jigsaw/` and replaced Dino Jigsaw and Puzzle Pop. The old ids `dinojigsaw` and `puzzle` still open it (`MERGED` in `journeys.js`), and their old stars still count. `jigsawShape.js` (cutting, layout, snapping) and `jigsawStore.js` are pure and tested. A new picture is one line in `pictures.js`.
- Art Studio is `src/components/games/ArtStudio.jsx` with `StudioBits.jsx`, `studioPaper.js` and `DrawingPaper.jsx`. It opens on the paper. It is a `direct` journey: no map, and paint mixing and the jet open from buttons inside it.
- Every game is fetched when it is opened (`src/lazyGame.js`): register it in `gameCatalog.jsx` with `lazyGame`, and add its stylesheet to `src/gameStyles.js`, which keeps all the styles in one fixed order. Without that, a screen's look would depend on which game was opened first.
- 3D scenes take their sharpness and shadow size from `src/components/shared/graphics.js`, which goes easier on Fire tablets.
- Adding a line to a game requires adding it to `LITTLE_VOICE_LINES` (little games) or the corpus. Otherwise it's silent offline.
- Don't put randomness in render. Use `useState` initialisers or `seededShuffle` (`src/components/little/littleKit.js`); the React hooks lint (v7) is strict about this.
- New little games go through `LittleGameShell` and `LITTLE_LEVELS`, and get an entry in `LITTLE_EXPLORER_GAME_IDS` and `gameCatalog.jsx`.
- Don't change Amari's `amari_*` storage keys. They hold real progress.
- Block Builder lives in `src/components/little/games/blocks/`: see the v222 section below.
- In "My own" railway, `freeRiders.js` is the passengers, `freeCross.js` bridges, tunnels and level crossings, `freeCamera.js` the driver's seat. Pure parts are tested in `test/trainFreeLife.test.mjs`, which also loads real v201 saves.
- Grown-ups is `src/components/grownups/`. "Save a copy" (`familySave.js`, `familyFile.js`) picks up every localStorage key by itself; only keys listed in `STAYS_HERE` are left out. A save that holds several creations goes in `HOLDS_MANY`. The weekly page reads `playLog.js`, filled by `PlayTimer.jsx`, which also runs rest time (`playTime.js`). There is no online copy and no code to type: the owner asked for it to stay that simple.

## v203 (24 December 2026)

- **Askia: First Sounds and Big Tracing** (`src/components/little/games/letters/`). Only s, a, t, p, i, n have recorded pure sounds; the other letters use a second word with the same start. The vehicle in Big Tracing is picked up by landing on it or sliding onto it.
- **Pattern Parade, Memory Match, Time Teller, German Garage** rebuilt to open straight into play (`src/components/games/{parade,memory,time,german,older}`). Old saves still load.
- **Finger drags:** `DragItem` sets `touch-action: none` inline, because a game's own button rule once beat the class and the browser cancelled every finger drag while the mouse still worked. Test drags with real touch events.

## v204 (24 December 2026)

- **The Shop for two** (`games/shop/TogetherShop.jsx`, `togetherPlan.js`): one boy is the customer, the other the shopkeeper, and they swap. Only the lit side answers. It reads both boys' shops to suit each of them and writes nothing back; whoever is logged in gets 2 stars after 3 customers. `src/components/little/together/TurnSides.jsx` is the shared "whose turn" bar for any two-player game.

## v205 (24 December 2026)

- **The train for two** (`games/train/TogetherTrain.jsx`, `PairPanels.jsx`, `pairPlan.js`): Together button in "My own". One loads passengers, the other drives; three deliveries, then swap. It plays on a copy in memory of the boys' own line (needs a train and two stations) or a ready-made loop, and saves nothing. A trip only counts once the train has really travelled (`arriving`).
- `together/TogetherButton.jsx` and `together/Party.jsx` are shared by the Shop and the train.

## v222: Block Builder opened up

Everything is in `src/components/little/games/blocks/`. Files with no pictures in them are pure and tested in `test/blockBuilder.test.mjs` and `test/blockTrains.test.mjs`.

- **Pieces:** 57, on five shelves, in `blockCatalog.js`. The flags there (`flat`, `rides`, `bed`, `loose`, `works`...) decide how a piece behaves, so a new one needs a line there and its shapes in `blockParts.js`, `blockVehicles.js` or `blockFriends.js`.
- **Track, road and water** (`blockTracks.js`): flat pieces have a layer of their own, so a train stands in the same square as its track. `l` on a block says which sides it is joined on; the bend, junction or slope is worked out from that, never stored.
- **Trains, cars and boats** (`blockRides.js`): each follows a trail of squares and stops only in the middle of one. Parked wagons are picked up. Loads go along.
- **Fingers** (`blockFingers.js`, then `blockHand.js`): what a finger does with each tool. The first piece of a line is put down on the first move or on lifting, so two fingers never leave a stray one.
- **Picking** (`blockPick.js`), **buttons** (`blockSwitch.js`), **what happens on Go** (`blockLive.js`), **the driver's seat** (`seat()` there, camera in `blockCamera.js`).
- **Saves** (`blockStore.js`): `<id>_blocks_v2`, a shelf of up to 24 builds. The older `<id>_blocks_v1` is read once and never changed. Boards grew by two squares; old builds are moved to the middle.
- Test handle: `canvas.blockStats()`.
- **A car with no road** drives about on the board (`roam()` in `blockLive.js`); there is no ring road any more.
- **Main was overwritten again** (`0c0bd42b`, an old v220 without the newer games) and joined with `merge -s ours`. Always fetch and look before a release.

## v221: two versions of v220 combined, and a ladder that reaches

- **Two chats released at once.** Another chat's "Release v220" (`d0364f0e`, branch `feat/block-builder`) was built on v206 and removed every game made since. It was joined with `merge -s ours`: its history is kept, our games stay, and its new ones were added by hand. Its garage redesign is not in use: the owner chose "Build it, then race it".
- **New from it:** Picture Sudoku (`SudokuStudio.jsx`, `sudokuEngine.js`), Chess and Tic-Tac-Toe that open straight into a game (`QuickChess.jsx`, `QuickTicTacToe.jsx`). Askia gets the picture puzzles only. The piece lessons and tactics puzzles are one button away.
- **Before any release:** `git fetch`, then look at `git log HEAD..origin/main`. New work must start from `main`, never from an older branch.

- **Rescue Street ladder:** four lengths slide out of one another, sharing the distance equally, so there is no gap at any floor. It lifts and swings round (`lift()` in `streetWorld.js`), which keeps the rungs level. If a tower ever gets a fifth floor, add a length to `slides`.

## v219: German Garage

One game (`src/components/games/garage/`), id still `german`, now open to Askia too. It replaces the old quiz.

- **How it plays:** a muddy car rolls in. Rub it clean, then listen: "Blau!" and spray the right paint, put on four wheels, stick on the number and shape, choose the animal who rides along. Then race that car: the same German words come back as gates. Eight cars are kept.
- **A word he has never met is shown, not tested:** the right card glows and its meaning is said once. Words he knows come back without help.
- **Code:** `garagePlan.js` rules and save (`<id>_german_cars_v1`), `garageWords.js` lines, `useGarageVoice.js` mixes our recordings with the reviewed German ones in `public/audio/de/` (never a device voice), `Workshop.jsx` and `garageWorld.js` the building, `GarageRace.jsx` the race. Test handles: `canvas.garage`, `canvas.race`.
- **The race engine is shared with Star Racers** (`racer/raceWorld.js`, `raceRoad.js`). Pass `make` and `face` to race other cars or show other signs.
- **Small hands, everywhere:** `useSecondFinger.js` (used once, in `App`) sends the click browsers leave out when another finger is resting on the screen. `useWholeTaps.js` is for taps on a 3D picture: small slides and a resting thumb are fine. `useHashRouter` ignores clicks for 450 ms after a change of screen.
- **A car never picks a gate by itself.** If nobody has touched the game since the last gate, it stops before the next one, asks again and points. This covers Star Racers too.

## v218: Space Explorer

One 3D game (`src/components/games/space/`), id `spaceexplorer`, in place of Solar System and Astronaut Academy. The old addresses `solar` and `astronaut` open it.

- **How it plays:** touch a planet, hold to steer the rocket through stars, hold to land softly, walk about, do one job (gather, mend, place lamps or drill), find three things that each say a fact, press the rocket to fly home. Nine places. After every place has been visited once, Amari gets a riddle ("Fly to the red planet!"); Askia always chooses freely.
- **Code:** `spacePlan.js` rules and save (`<id>_space_explorer_v1`), `spaceWords.js` every line, `spaceWorld.js` joins sky, map, flight, ground, walker and camera (shared changing state is the object `S`), `SpaceExplorer.jsx` the screen. The canvas test handle is `canvas.space`.
- **Code size:** `test/codeSize.test.mjs` fails a code file over 1,000 lines, or one with many statements crammed on a line. Its `TO_TIDY` list may only get shorter.
- **Wildlife Park** opens homes on a whole tap and uses `useSteadyTaps`.

## v217: Build the Town

One crane game for both boys (`src/components/games/town/`), id `buildtown`. It replaces Number Town and its seven games (Count the Stars, Addition Adventure, Subtraction Station, Number Line Jump, Make 10, Monster Math, Fuel Up); every old address opens it (`MERGED` in `journeys.js`). The old games' code, art and styles are gone, but `arithmeticProgress.js`, `timeLineProgress.js`, the collections and the reward ids stay, because old badges and stars are read from them.

- A building is five steps: choose a shop, put floors on, change it (take floors off, or take its animal up in the lift), light the windows at night, give it a roof. Eight buildings fill a town, then a new town with another look starts and the old ones can still be visited.
- The tower is a number line: floors carry their numbers, five windows a floor, so two floors make ten. Amari has four levels (within 6, within 10, bonds of ten and take away, within 15 and counting in fives); two clean buildings go up a level, two hard ones go down. Askia gets no sums: glowing gaps show how many floors go on, four at most.
- `townPlan.js` sums and save (`<id>_build_town_v1`), `townWords.js` every spoken line, `townModels.js` models, `townWorld.js` the 3D world, `BuildTown.jsx` the screen. A drag or a tap both work the crane; a drag let go near the pallet puts the floor back. It borrows the park's buttons (`wildPark.css`).
- On wide screens the choices stand down the right side so the tower can be tall; `under(bottom, top, right)` tells the camera which parts of the screen the buttons need.
- A finished step is saved at once. The canvas test handle is `canvas.town`.
- **No accidental presses:** `src/components/shared/useSteadyTaps.js`. A press counts only if the button was there when the finger came down, and not in the first 600 ms of a new screen. Use it in every new game; pictures that open something should answer a whole tap, not finger-down.
- **Saves mend:** `mendTown` keeps every good building when one part of a save is damaged.

## v216: nothing plays itself

The owner saw a game acting on its own. Several things did, and all are gone:

- `KeepGoing.jsx` used to press the forward button after 2 to 5 seconds, in most games. Now that button only glows.
- `MissionFlow.jsx` moved ten games to the next question two seconds after a right answer. It is deleted; every one of them already had a Next button. World Map's own four-second timer and the little games' three-second one went too.
- The park's truck, World Quest's ride, Rescue Street's engine and ladder, the shop's till, the marble, the train's passengers and the free railway's example track all took a turn when nobody touched the screen. Now a hand points and the voice asks again.
- To check: open a game, touch nothing for 20 seconds, and nothing but pointing, talking and scenery may change. `test/spokenLines.test.mjs` guards the main ones.

## v215: the Wildlife Park

A new game for both boys (`src/components/games/wildpark/`), id `wildpark`. It takes over from Fact Finder, whose old address opens the park.

- Go drives the truck round one 3D park to an animal. Three jobs make a day: build a home (right ground, then the missing fence pieces out of ten), feed, count, or wash. Twelve animals move in one by one; the ones he helped in World Quest come first.
- Amari gets sums as he does well (ten minus the fence, sharing food equally). Askia never gets a sum and counts to four at most.
- On the map, touching a home tells a fact, and the round hut opens sixteen nature pages, which use Fact Finder's pictures (`src/data/factFinder.js` stays for these).
- `parkPlan.js` jobs and save (`<id>_wild_park_v1`), `parkWords.js` every spoken line, `parkModels.js` models, `parkWorld.js` the 3D world, `WildPark.jsx` the screen. The map and home cameras are fitted to the screen shape, so every target stays on screen.
- A finished job is saved at once (`bank`), before the cheering. The test handle on the canvas (`canvas.park`, also `canvas.quest`, `canvas.street`) must be deleted when the game closes, or the whole world stays in memory.

## v214: one smooth Rescue Street, and a clearer Time Teller

**Rescue Street** (`src/components/little/games/RescueStreet.jsx`, `little/games/rescue/`) is now one 3D street. The engine, its two drivers, the houses, the towers and the station are all built at once in `streetWorld.js`; stopping only eases the camera closer, so nothing is swapped and nothing shakes (the camera is held relative to the engine). `streetModels.js` holds the models, `streetWords.js` the new spoken lines. The plan and the save (`rescueStreetPlan.js`, `<id>_rescue_street_v1`) are unchanged. `FireRescue.jsx` and `LadderRescue.jsx` stay for their own addresses.
- Drive: hold anywhere. Fire: touch or drag, the water finds the nearest fire. Ladder: touch a window; Askia is asked for an animal, Amari for a floor number. When Askia stops, the right window shines and a hand points.

**Time Teller**: numbers sit outside the hands; the short hand is red and stops well inside, the long hand is blue and reaches the numbers (`time/Hands.jsx`). A five-question quiz follows each day and has its own button (`time/ClockQuiz.jsx`, `time/clockQuiz.js`).

Agreed next, one release each: Build the Town (done, v217), Space Explorer "fly, land, explore", German Garage "build it, then race it".

## v213 (26 December 2026)

World Quest for Askia. The same world, rides and animals as Amari's, with his own small missions.

- 21 missions, three in each of the seven places, two or three steps each. Nothing to read, one choice at a time, and he counts to three at most. Words, plans and saves: `littleWords.js`, `littlePlan.js`, `littleStore.js` (`askia_little_quest_v1`).
- `questKinds.js` holds the two ways to play, `BIG` (Amari) and `SMALL` (Askia). `WorldQuest.jsx` and `Mission.jsx` take a `kind` and never import missions directly. `littleMode` picks it, and he never sees the quiz.
- Helped driving in `questWorld.js`: `gentle(1)` bends his steering towards the goal, `gentle(2)` (after 12 seconds on a step) makes any touch drive the right way, and `tow(true)` drives for him when he stops. In other steps Pip does the next small bit. A mission always finishes, even with no touches at all.
- `tap` step: animals line up, he taps each one, and a big number stays on it.
- `LittleBook.jsx`: his sticker book. A shadow starts that mission; a sticker tells him a fact.
- World Quest is now first in his Dino World.
- 182 new recorded lines.

## v212 (25 December 2026)

World Quest goes to the UK and Japan: seven places, 35 missions.

- **UK** (Big Red Bus): hedgehog, clock tower, sheep, castle, lighthouse. **Japan** (Blossom Bullet): snow monkey, crane, bullet train, dog, fish kites. Models are in `ukModels.js` and `japanModels.js`; missions, words and scenery sit with the others in `questPlan.js`, `questWords.js` and `questScenery.js`.
- New sculpted animals in `scripts/animals/islands.mjs`: hedgehog, puffin, squirrel, sheep, lamb, shorn sheep, monkey (walking and sitting), crane and deer. The red fox and the dog are options on the fox in `land.mjs`.
- A step may have `becomes`: what the thing turns into when the step is done (a broken castle is mended, a sheep is shorn). A `count` step may have `bath`: the animals climb into the water to be counted.
- Things to be counted must never be hidden by the ride. Lambs stand further along because the bus is tall, and the counting pool has no steam.
- A test checks that everything a mission names has a model.
- The passport and museum fit seven places from small phones on their side to big tablets.

## v211 (25 December 2026)

World Quest's animals look real: one smooth skin each, true proportions, markings, and knees that bend.

- **Sculptures** are in `scripts/animals/` (`land`, `sea`, `ice`, `forest`), listed in `species.mjs`. `npm run animals` makes all of them and `npm run animals zebra lion` only those. It writes `animalData.js`: never edit that by hand.
- **How one is made:** `egg` and `tube` shapes melt together (`k` is how softly), `bone` adds a moving part, `paint` gives the colour at each point, `ripple` adds wrinkles and tufts, `eye` and `line` (mouths) find the skin by themselves. Shading in the folds is painted in.
- **In the game,** `animals.js` opens them. Bones are the same swinging parts as before, so `leg`, `arm` and `swing` work as they did; `knee` is new.
- **Several animals in one model** (`hermit`, `huddle`, `slothhome`, `tadpole`) use `join()` in `questModels.js`.
- **`test/worldQuestAnimals.test.mjs`** fails if an animal is missing, too heavy, or does not stand on the ground.

## v210 (25 December 2026)

World Quest has two new places: **Antarctica** (Snow Cruiser) and the **rainforest** (Jungle Hopper). That makes 5 places and 25 missions.

- **Old saves** are filled in by `grown()` in `questStore.js`, so no stamps are lost. A new place needs nothing more there.
- **New kinds of step:** `rub` also takes `snow`, `ice`, `lid`, `vine` and `leaf`; `pump` also takes `wind` and `rain` (see `PUMPS` in `Mission.jsx`; `grow` turns seeds into trees); `order` with `first: true` asks "which comes first?" instead of "which is oldest?"; `count` takes any animal (`who`) and place (`near`).
- **The dinosaur** (`dino`) is one model with a bit for each bone (`bones0` to `bones15`); `skeleton(missing)` in `questPlan.js` names the right one.
- **Models** are in `iceModels.js` and `jungleModels.js`. Colours for each place are one line each: `GROUND` in `questScenery.js`, `DUST`, `PRINT` and `PARTY` in `questWorld.js`, `--c` in `worldQuest.css`.
- **Counting** stands the herd in two rows, so all of them fit on a phone.
- **Voices:** `aloud()` in `scripts/generate-offline-voices.mjs` respells words the voice reads wrongly ("tapir"). World Quest now keeps its voices for offline play.
- World Quest is on Amari's side only, as before.

## v209 (25 December 2026)

Two releases had split: the live one (v206, v208) and a different "v207" on `main` (last commit `6220ea33`). v209 brings them together. It was not a file merge: the good ideas from `main` were rebuilt simply, and `main` was then joined with `git merge -s ours`, so its history is kept but its files are not. To see an old screen, use `git show 6220ea33:<path>`.

- **Star Racers** (`src/components/games/racer/`): a 3D kart race. Drive through the gate with the right answer. Questions cover counting, adding, shapes and words, by level and by child. `racePlan.js` is pure and tested.
- **Music Party** (`src/components/games/tunes/`): see v224.
- **Magic Words** (`src/components/games/magicwords/`): spell a word and it appears; spells such as "big", "blue", "fly" and "snow" change it. Amari can also type any word he likes.
- **Block Builder**: arch, dome and spinner pieces, four new pictures to copy, tap to drive, helicopters hover, and Askia's "Build" where any tap adds the next block.
- **Solar System**: meteor shower and calmer turning. It no longer counts as finished when it opens; only a finished mission moves on to the next stop.
- **Shared models**: `src/components/games/critters/` (animals and things). Pictures in `public/art/things/`.
- **`src/data/keepVoices.js`** fetches a game's spoken lines on first visit so it talks offline. New games should use it.
- **Left out on purpose:** Number Galaxy, Brain Arcade, Dino Expedition and Rescue HQ were extra menus in front of games already here. Jigsaws already goes to 100 pieces. Fact cards and speed buttons in Solar System were too much reading for the screen.
- **Base new work on `main`.** `feat/block-builder` is the old line; bring it up to `main` before using it.

## v208 (24 December 2026)

World Quest is now a full 3D game; the old quiz is a button inside it.

**Branches:** settled in v209, see below.

- **How it plays:** a globe with an alarm. Amari flies to the ocean (Bubble Sub), the savanna (Rumbler truck) or Egypt (Sand Skipper buggy), helps somebody in about a minute, hears three facts, and gets a stamp. 15 missions, 5 a place. Crew and vehicles are our own designs: do not copy a TV show's.
- **Code:** `src/components/games/worldquest/`. `questPlan.js` holds the missions as data, `questWords.js` every spoken line, `questStore.js` the save (`<player>_world_quest_v1`), `questWorld.js` the one 3D renderer (globe, place, party), `Mission.jsx` the steps, `WorldQuest.jsx` the screens.
- **To add a place:** add it to `PLACES` and `MISSIONS`, its words to `questWords.js`, its scenery to `questScenery.js`, its models to a `*Models.js`, and a ride to `crewModels.js`. Adding a place changes the save's `level` and `streak` keys, so `readQuest` must fill in the missing ones first or every child loses their stamps.
- **Levels:** each place has its own level 0 to 2. Two easy missions move it up, two hard ones move it down. A missed question comes back in a later mission.
- **Quiz:** links to `#/play/worldmap/<topic>` still open the quiz directly. The long questions were rewritten in short words; ids and answers are unchanged.

## v206 (24 December 2026)

- **Amari's home** is one screen (`ExplorerHome.jsx`, `explorerHome.css`; it shares Askia's top bar and tiles from `littleHome.css`). Five islands from `LEARNING_WORLDS` (`short` is the label, `say` is spoken); the rocket flies to the chosen one. `#/world/<id>` opens the same screen on that island. The "Today" row is the three practice games plus the daily challenge; `todayGames.js` ticks a picture after 45 seconds of real play today, from the play diary. The search box and favourite stars are gone; saved `*_favourite_games` lists are left untouched.
- **Options in every older game** is `FocusMenu.jsx`: big one-tap buttons, no drop-down. An entry's `button` text is only used to choose its picture.
- **World Quest** (was Curriculum Quest, id still `worldmap`): the three topics are picture buttons at the top, answers have large pictures.
- **Spot the Difference** opens on the pictures; chapters are in Options.

## The chess kingdom (v252, 29 December 2026)

Chess has left the games table and is a game of its own in `src/components/games/chess/`. The games table keeps Sudoku and Tic-Tac-Toe.

- **The map.** One floating island for each piece, `check` as well for Amari, and the castle at the end. Every island is open from the start; the next one shines. Five missions make a crown, and after that the missions go on and get harder.
- **The missions** (`questBoard.js`, `quest.js`): fetch the stars, take the blue pieces, sneak past the guards to the golden gate, save the king, and a small battle against the dinosaur (`miniWar.js`, `battle.js`). `check` has check, getting out of check, and mate in one (`puzzle.js`, positions in `matePuzzles.js`, each one with exactly one answer).
- **The castle.** Amari plays real chess here (`chessGame.js`, chess.js), against the dinosaur or his brother. Askia plays the small battles, and there the dinosaur mostly strolls about.
- **Touch** (`useBoardTouch.js`): touch a piece and then a dot, or drag the piece. One finger at a time. A wrong place brings the piece back.
- **The save** is `<player>_chess_land_v1`. The first time, the stars and an unfinished chess game come over from `<player>_games_table_v1` or `<player>_chess_game_v1`; those two are only read.
- **The hand** comes after a pause and shows a good move. It never plays it.
- `test/chessLand.test.mjs` plays every kind of mission with many seeds and checks every puzzle.

## v272: Block Builder made simple, and fewer games in a fixed order

- **Block Builder** had 51 buttons on one screen; now about 18, and six while he follows a picture. `blockTray.js` decides the six pieces in front of him (half of them belong to the place he is in; one from the box takes the place of the one left alone longest). Every other piece is in the box (`BlockBox`). One menu (`BlockPickers.jsx`) holds things to build, missions, places and his own builds. Paint is with the colours, Clear all appears while he rubs out.
- **Building** : tap, or pull a piece from the tray (`world.carry`). One finger on the sky turns the board. The camera stays close to what he builds (`blockCamera.js` `OWN`, `GUIDED`, `WHOLE`).
- **Following a picture** is the same for both boys: the next block glows, a tap puts it there. In a mission the big one sees one way to do it and may choose another (`idea`).
- **Surprises** (`blockSurprise.js`): seven kinds, each made from a number, so `s-car-9x2k1` is always the same car. Only the last three finished ones are kept (`made-` in `blockStore.js`), they never fill his shelf.
- **Bricks** have studs, round edges and shine; `createShade` draws soft patches under them, also where tablets draw no shadows.
- **Order** (`src/data/soon.js` `oneSoon`): one of the next few instead of always the first. World Map, Space Explorer, Art Studio, Time Teller and music use it; jigsaws, the ladder and Draw & Drive mix in their own way; a marble wall keeps its `luck` in the save, and the three middle missions of a chess island are mixed by `luckOf`.
- **Grown-ups** have "Last two weeks": loved most, opened but soon left, and the whole list as words to send. The diary lives on each tablet only, since 24 Dec 2026.

## v271: the brothers, the streets and the cars are sculpted

The shapes that were put together from balls, boxes and tubes are now sculpted offline, the same way as the heads of Funny Faces, and packed as small data files. At run time nothing is calculated; only colours are chosen.

- **The tools** (`scripts/face-heads/clay.mjs` and `bakery.mjs`): signed distance fields, then a mesh with its zones. `shared/sculpted.js` opens the data: `shelf(shapes)` gives `(name, colours, snow)`. A zone with the colour `null` is left out (a hat instead of hair), `snow` whitens what looks up.
- **The boys** (`scripts/kids/bake.mjs` → `worldquest/kidShapes.data.js`): heads like the two on the first screen, rounded clothes, hands that hold. `crewModels.js` (`buildKid`) and `time/dayKids.js` dress them; every game with the boys uses one of these two. A new outfit is colours plus `addPart`, not new shapes.
- **Rescue Street** (`scripts/street/bake.mjs` → `rescue/streetShapes.data.js`): fire engine, houses, trees, hills.
- **The garage** (`scripts/garage/bake.mjs` → `garage/carShapes.data.js`): four cars in six panels each, so that every panel can still be built and painted. Car Town's garage, Dino Rescue's jeep and the race use the same ones.
  Every panel is the same smooth body, cut along clean lines (`trims` in `clay.mjs`), never carved one by one: that leaves torn edges. Stickers are small nets that lie on the body (`stickers` in `scripts/garage/cars.mjs`).
- **To change a shape**: edit it, run its `bake.mjs <name>`, look at it in the game. Never edit a `*.data.js` by hand.

## v270: Funny Faces made anew

What v269 says about privacy, the camera, two people and measuring a face still holds. Masks, face paint and the maker are gone; old saves open, and `mine` stays in them untouched.

- **25 to be** (`EVERYONE` in `facesPlan.js`, in the order of the row): whole heads (`head`), characters with his own face in them (`face`), and funny shapes of his own face (`silly`, in `cameraPicture.js`). Only our own designs, no characters from films; Tutankhamun is history.
- **Heads are sculpted offline**: `node scripts/face-heads/bake.mjs [names]` makes `public/face/heads1/<id>.bin` from signed distance fields (`clay.mjs`, `beast.mjs`, `cats`, `dogs`, `wild`, `scaly`, `hats`, `doll`). Look at them at `/scripts/face-heads/` on the dev server. **Tablets keep `/face/` for good: once live, a changed head needs a new folder (`heads2`) in `bake.mjs`, `headFile.js` and the test.** At run time `furCoat.js` draws the fur in skins (fewer on a slow tablet), `heads.js` moves jaw, lids, ears, trunk, visor.
- **Small pictures**: `node scripts/face-pictures/take.mjs <dev server> <playwright> <chrome> [ids]`.
- **Light** (`roomLight.js`, pure and tested): how dark, from which side, what colour. A dark picture is lifted in the shader, the tracker gets a brighter copy, the camera is asked for more light, the masks take the light of the room, and in a very dark room the edge of the screen is a white lamp.
- **Quiet**: words only at the door, once at the start of a game, and when the camera does not work. A test counts them.
- **Photos and films**: three, two, one, then the photo comes big and flies into the album. A film (`reel.js`) is 4 seconds without sound, in the same store with a `still`.
- **To add somebody**: a function that gives `{ parts, words }`, a line in `EVERYONE`, a name in `NAMES`, bake, take the picture.

## v269: Funny Faces, the magic mirror

Both boys, on Thinking & Play (`src/components/games/faces/`). The camera is a mirror; they turn into an animal, mix their own creature, play "do what I do" and snack time, and take photos.

- **Nothing leaves the tablet.** Faces are followed by our own copy of Google's MediaPipe **0.10.21** in `public/face` (14 MB, fetched the first time the mirror opens, kept by the service worker in `dinospace-face-tracker-0.10.21`). **Do not update it without reading it:** from the 1.x versions on it reports its use to Google. `test/funnyFaces.test.mjs` fails if such an address appears. A new version needs a new folder or cache name, or tablets keep the old files.
- **The camera** is opened only by the green button (`useMirror.start`) and shut when he leaves or the app is hidden; then the button is there again. No sound is recorded.
- **Photos** are in the browser's IndexedDB (`photoStore.js`, 60 for each boy, then the oldest goes). They are not in "Save a copy".
- **Without a camera** (`shut`): try again, use one photo, or a toy head that follows his finger. Every game but "do what I do" works with the toy head.
- **How it draws** (`mirrorWorld.js`): the camera's picture, the paint on the 468 points of his face (`facePaint.js`, keeps the light of his own skin), then the 3D ears and nose (`maskParts.js`, `masks.js`), then food and sparks. The mask is drawn on the very picture in which the face was found, so it never swims. The canvas is turned round by CSS: inside, left is as the camera sees it.
- **The picture goes slowly with him** (`follow` in `mirrorWorld.js`), so that his face stays above the buttons.
- **Two in the mirror:** `chosen` is who changes, with a golden badge above that head; touching a face chooses it. Alone, it is always the one who is there.
- **A face is measured against itself** (`faceMood.js`), because every face is different at rest.
- **To add an animal:** a line in `ANIMALS`, its parts in `TOPS` / `NOSES` / `PAINTS` / `SKIN`, words in `faceWords.js`, then the pictures (`scripts/face-pictures/take.mjs`, with the dev server running) and the voices.
- **The tablet app** is version 2.1: it may ask for the camera. Boys with the old app get the grown-up note until it is installed again from `/app/`; their stars stay.
- Tested with films of computer-made faces (`--use-file-for-fake-video-capture`), not yet with the boys' own.

## v268: luck, and memory boards that are never the same

- **Why it felt the same:** nearly every game makes its round from dice with the number of the round, so everybody began at the same place in the same line. `src/data/luck.js`: `luckOf(player, game, begun)` gives each player his own place in the line of each game, drawn once and kept in `<id>_luck_v1`. The plan functions take it as a last argument `luck = 0`; only the *what* moves with it, the *level* still comes from what he has really done. A round he had begun before (`begun`) stays as it was. Short jobs that are not kept half done use `newSeed()`: new dice every time.
- **A new game** should do the same: `luckOf` when a round can be left half done, `newSeed` when not.
- **Memory Match** (`memory/memoryMix.js`, pure): other pictures from a wider pool, another number of cards, any open theme but the last three, and four kinds of board: `plain`, `shadow` (a picture and its shadow), `look` (all open until he touches the eye) and `swap` (Amari only: after each pair two others change places). Never the same kind twice running. The bookmark has `twist` and keeps the pairs in the order found, because the swaps are played again from it; one without `twist` is dealt as before.
- Dino Rescue finds its dinosaurs in any order, the garage never gives the same shape twice running, and the next race is on any other road.

## v267: a games room for the grown-ups, Solitaire and Crossword

- **Games room:** the small ivory door on the first page. It is a third player, `GROWN` (`family`) in `data/players.js`: not one of the children, with saves of its own (`family_*`), and without stars, stickers, bedtime or the owl's voice. `room/GamesRoom.jsx` is the lobby and opens the five games; `room/roomPlan.js` (pure) knows the game of the day: a crossword one day, cards the next, kept apart from the game he has begun.
- **Photographs** of the lobby and the court cards are our own, taken of our own 3D models: `scripts/room-photos/take.mjs`, then `cwebp` into `src/assets/room` and `src/assets/cards`.
- **Solitaire** (`games/solitaire/`): `cardRules.js` the rules, `cardSolve.js` finds a way to the end (in `workers/cardSolver.worker.js`), `cardBank.js` deals that can be won (`scripts/make-card-bank.mjs`), `solitairePlan.js` saves and hints, `cardLayout.js` where cards lie, `CardTable.jsx` the table and his finger. Junior has four columns and cards from one to six.
- **Crossword** (`games/crossword/`): `clueBook.js` all clues, written for this game (British). `gridBank.js` 60 of each size (`scripts/make-crosswords.mjs`; run it again after a word changes). Junior makes its grid from the painted things (`juniorGrid.js`), says the word and gives a few letters.
- **Shared look:** `components/shared/fine/`: `FineTop` (the bar), `DoneCard` (a puzzle is solved), `fineTop.css` (page, side panel, buttons).
- Both games are on Amari's Think shelf. Askia's shelf has not got them.

## v266: board games of stone, brass and ivory

- **The fine look** is in `src/components/shared/fine/`: `carve.js` (turned and carved shapes), `stuff.js` (colours, stone, the photographer's room, materials, `ROOM` light), `slabs.js` (brass frame, letters on a board, plaster table), `fine.css` (everything inside `data-fine` wears ivory and brass) and the letters `assets/fonts/fine-serif-600.woff2` (Source Serif 4, open licence).
- **One card beside the board** for Chess and Tic-Tac-Toe: `SideCard.jsx` (title, both players, whatever the game puts below) and `EndCard.jsx`. Beside the toys the same cards are white and blue (the `:not([data-fine] ...)` part of `sideCard.css`).
- **Chess**: `finePieces.js` (ivory and walnut), `fineBoard.js` (stone in a brass frame, a to h and 1 to 8). `ui.said` is the list of moves in the card. The room uses a long lens (21 degrees); the toys keep 30. `classicSet.js` is gone.
- **Tic-Tac-Toe** has two looks (`mode.look`): `classic` is slate with brass crosses and ivory rings (`fineRow.js`), `toy` is the land with the toys. Little ones begin with the toys. The rules of the lands stay the same in both.
- **Grown-ups' Sudoku**: stone tiles with lines of brass (`sudokuBig.css`); hints are said on a quiet card, without the owl. `SudokuPeek.jsx` is the board behind the first page.

## v265: leaving a chess game at once

- Going straight out of a chess game (the tablet's own back button, or another address) showed the "Oops" page: `chessGame.leave()` used a board that was already gone. Every `leave()` must work without a world. `test/chessCoach.test.mjs` checks it.

## v264: board games that shine, with the owl

- **Sharp again on Fire tablets.** `createStage(..., { calm: true })` (board games) and the shop keep shadows, gloss and full sharpness on light tablets (`calmSharpness`, `glossy(more, true)`). Other games try a sharper picture when there is time for it and remember it on the device (`dinospace_device_sharp`).
- **Animals are sculpted.** `src/components/shared/sculpt.js` melts eggs and limbs into one smooth skin with soft colours; `critters.js` has all of them, plus the `owl` and the round `dino`. `bake()` keeps their colours (`geometry.userData.painted`).
- **The same first page for Chess, Tic-Tac-Toe and Sudoku**: `gamestable/PlayMenu.jsx`. What he chose is kept in `<id>_board_modes_v1` (`playModes.js`). A game half way can be carried on.
- **The owl** (`shared/OwlTalk.jsx`) shows a move and says why, and asks "Do you want that move again?" after a slip. The game waits for the answer. Without her there is a light bulb in chess.
- **Chess**: `data/chessEngine.js` (own engine, five levels, runs in `workers/chessEngine.worker.js` through `chess/thinker.js`), reasons in `chess/coach.js`, wooden board and pieces in `chess/classicSet.js`, everything around the board in `ChessTable.jsx`. Toy pieces can still be chosen. The kingdom is behind "Learn".
- **Tic-Tac-Toe**: levels easy, medium, hard (hard plays as well as it can: `bestRow` in `rowRules.js`).
- **Sudoku**: Junior is the toy puzzle, now with the owl. Grown-ups is the 9×9 in `src/components/games/sudoku/`: 240 puzzles (`sudokuBank.js`, made by `scripts/make-sudoku-bank.mjs`), graded by the steps they need and shuffled every time; `sudokuSolve.js` explains each step; saves in `<id>_sudoku_big_v1`, one game per level.

## v263: an app for the tablets

- **The page:** `/app/` (`public/app/index.html`) explains it for Fire (download) and Android (Chrome's own install). Grown-ups links to it.
- **The app:** `android/` is a 3 MB shell that opens https://dinospace.netlify.app full screen, so releases reach it by themselves. The service worker keeps it working offline; `android-shell/offline.html` shows if it is first opened without internet. It keeps its own saves, separate from the browser's.
- **Rebuild only when `android/`, `android-shell/` or `capacitor.config.json` changes:** raise `versionCode`, then `JAVA_HOME=/opt/homebrew/opt/openjdk@21/libexec/openjdk.jdk/Contents/Home ANDROID_HOME=~/Library/Android/sdk npm run android:app`. It is signed with this Mac's `~/.android/debug.keystore`; with another key it will not install over the old one. Never change the appId or the web address: both would leave the boys' saves behind.
- **Save a copy** in the app goes through `KeepCopyPlugin.java`, into Downloads.

## v262: the first screen fits

"Who is playing today?" sized its cards by width alone, so on a sideways tablet the names were off the bottom. `introScreen.css` now shares the height between the logo and both cards on wide screens, and fits both boys on an upright phone. When copying a release trial (`upd.mjs`), change its version numbers: with old ones it passes without testing the update.

## v261: nothing looks stretched

- **Home (both boys):** `src/components/home/cardFit.js` (pure, tested) picks the number of columns that gives the biggest pictures and keeps every card between 0.82 and 1.3 wide for its height. `useCardFit.js` measures the room and sets `--card-w` / `--card-h`. Do not give `.lh-games button` a fixed `vh` height again: that made thin strips on upright tablets and big screens.
- **World Quest globe:** ten places sit beside the globe on a wide screen (3, 4, 3) and in two rows of five on an upright tablet. `setInset(bottom, right)` moves the globe out of the way.
- **Train Builder chooser:** wide screens show Big Railway beside Missions / My own, with the eight lands as near-square pictures.
- **World Quest quiz map** keeps 900:440. Its picture has `preserveAspectRatio="none"`, so the box must hold the shape; the place buttons are placed in per cent of it.
- **World Quest rides** stand out of their cards by `--up`; the rows leave that much room, and a ride never takes a tap meant for the card above.
- **Top bar:** `.game-back-bar` reaches both edges on every screen.

## v260: World Quest goes to Australia, China and the North Pole

Ten places now, five missions each for Amari (50) and three each for Askia (30). Files in `src/components/games/worldquest/`:

- `farPlan.js` (missions, quiz questions, what he finds), `farWords.js` (every word, for both boys), `farScenery.js` (ground, sky, what stands there), `farLooks.js` (sizes, dust, footprints, party colours), `farRides.js` (rover, dragon car, snow scooter). They are joined to the old places in `questPlan.js`, `littlePlan.js`, `questKinds.js`, `questWords.js`, `littleWords.js`, `questWorld.js` and `questScenery.js`.
- Models: `australiaModels.js`, `chinaModels.js`, `arcticModels.js`. Furry animals: `scripts/animals/wilds.mjs`, written into `animalData.js` by the animal script.
- A mission can have its own hour: `time: 'night'` (the northern lights). A step with `becomes` takes the led actor away, so nothing after it may use that actor.
- A ride without wheels (the scooter) is fine.

## v259: five lands for Sudoku and Tic-Tac-Toe

Both games are now a journey through five lands: clouds, jungle, beach, snow and Moon. Each has its own ground, sky, board, toys and friend. Three stars open the next land. The picture with the stars at the top opens the map, where he can go back to any land that is open. Nothing moves on by itself.

- **Tic-Tac-Toe.** Clouds: Baby Rex, the classic game. Jungle: Monkey, frogs against bananas. Beach: Crab, 4×4 and three in a row (he always begins, because there the first one has the upper hand). Snow: Penguin, everybody has only three pieces and the oldest one (blue ring) melts when a new one comes. Moon: Alien, 5×5 and four in a row. A star for a win, a draw, or any game with his brother. Rules in `rowRules.js` (`size`, `need`, `keep`).
- **Sudoku.** Every land has six toys; on the Moon they are the numbers 1 to 6. The missions take turns: fill the gaps; find the toys that hide (tap the bushes); find the ones that stand wrong, take them away and put the right one there. A wrong one always has two or more twins in its lines, so it can be told without guessing (`makeWrong` in `toyGrid.js`).
- **Files** in `src/components/games/gamestable/`: `tableLands.js` (what is in each land), `landPlan.js` (stars, open lands, the half-played board; save `<id>_table_lands_v1`), `landTop.js` (ground, sky, scenery), `tableToys.js` (own glossy toys and numbers), `LandMap.jsx`. The old save `<id>_games_table_v1` still keeps his level and who he plays with.
- **`softToys.js`**: the round friends (parrot, elephant, monkey, crab, fish, fox) and what hides a toy (`hid-…`, always with a question mark). `short` in `createPieces` keeps a toy from hiding the row behind it.
- **The map never stops the game.** Closing it leaves a finished round as it is; a new round only comes from the arrow or from choosing a land. A half-played board waits in its own land (`kept` in `landPlan.js`).
- **Furry animals on a board** lose their bones (`stiff` in `tablePieces.js`): copies of a bending animal all share one skeleton and would stand on one spot.
- **To add a land:** one entry in `LANDS`, one in `PLACES` (`landTop.js`), one in `SKINS` (`tableWorld.js`), and its two lines in `tableWords.js`; then record the voices. `test/tableLands.test.mjs` checks that everything is there.

## v258: pop-up stories (Storybook Studio)

Six short stories that stand up out of a book, next to the seven film books, which stay as they were. He hears a page, does one little thing in it (tap, rub, find, count), and twice in every book he chooses what happens next. Three endings each; Dot the mouse hides on some pages.

- `src/components/games/popup/tales/*.js`: the stories, as data only (who stands where, the words, the job, the choices). The page format is explained by `test/popUps.test.mjs`, which also checks that every page can be reached and finished.
- `popPlan.js`: rules and the save (`dinospace-popups-<player>`: endings, mice, the page he was on). No pictures, no React.
- `popWorld.js` (the 3D book) with `popBook.js` (table, cover, turning page), `popThings.js` (one thing that can stand, jump, fly), `popSets.js` (13 places), `popPaint.js`, `popModels.js`.
- `usePopUp.js`: the order of a page: words, job, what happened, next or choose. Anything said in between (the mouse, "hear it again", help) never loses what comes next: see `due`.
- `PopUps.jsx` the screen, `PopUpCards.jsx` the covers on the shelf.
- A new story: a file in `tales/`, add it to `TALES`, then make its voices.
- `storybookReader.css`: the seven older books are now read as an open book that fills the tablet.
- While the help is open the story stands still (`wait`/`wake` in `usePopUp.js`). Tapping the same spot again and again never makes a choice (`useCalmTaps.js`).

## v257: worlds instead of green fields

Six games stood on a plain green field. Each has a place of its own now, made from one shared box, `components/shared/scenery/`:

- `landPaint.js`: `paintLand` paints the ground (patches, ponds, fields, sandy ways) on a canvas, `layLand` lays it, `river` is a ribbon of water. `landmarks.js`: 26 landmarks (lighthouse, windmill, castle, temple, waterfall, lodge ...), all made of our own shapes. `test/scenery.test.mjs` builds every one and checks that nothing stands in the way.
- **Build the Town** (`town/townPlaces.js`): river valley, island, snowy mountains, blossom garden. `marks` is what stands there, `free` where no tree grows.
- **Wildlife Park** (`wildpark/parkWild.js`): savanna on one side, jungle on the other, a river and a waterfall.
- **Draw and Drive** (`drawdrive/drawGround.js`): ponds, fields, lava, ice, chocolate and craters, never under a road (`placesFor`).
- **Magic Words** (`magicwords/magicWood.js`): an enchanted wood with a castle; fireflies, more of them at night.
- **Pattern Parade** (`carnival/carnivalStreet.js`): a street of houses, a beach, a street at night, a street of snowy lodges, with stalls, lamps and balloons.
- **Dino Rescue** (`dinorescue/rescueJungle.js`): deep jungle with temples, crystals and coloured trees.

## v256: the Art Studio's pictures come alive

Paint a picture, tap the golden wand, and it wakes up as a puffed-up toy in a world of its own. `components/games/art/`:

- `artLands.js` (pure): which of five worlds each picture lives in, how it moves, which parts stay on the paper. A new picture needs a line here; `test/artWorld.test.mjs` checks it.
- `artPicture.js` cuts the painted sheet out; `puffShape.js` (pure) makes the hills; `puffMesh.js` the two skins and the bending; `artFriend.js` how one friend moves; `artScenery.js` the worlds; `artWorld.js` the toys (ball, food, music, night) and taps; `LivingArt.jsx` the screen.
- On white paper every painted sticker wakes up by itself. His other painted pictures from the same world come along.
- `artWishes.js`: 12 wishes each. A wish has a sheet of its own; it is copied to his picture only if that was still empty. `paintMixer.js`: two paints make a third, up to six are kept.
- Saves: pictures as before in `<player>_mixing_canvas_v1`; own paints, wishes and woken friends in `<player>_art_studio_v1`.
- The old flat 3D view (`ColouringRelief.jsx`) is gone.
- The boys use 11 inch Android and Fire tablets. Fire tablets get no shadows and a coarser shape.
- In a wish, scribbling in a part paints that part (`fills`), and a wish he has begun waits for him (`begun` in the save). Up to 24 loose stickers wake up.
- Everything in the mixing bowl is a `Tap`: with plain clicks, the finger that opened it pressed what appeared underneath.

Also: the helping hand no longer flashes in the corner in five games, and World Quest's names stay readable.

## v255: Block Builder's boxes of bricks, and missions

- **Boxes** (`blockKits.js`, looks in `blockKitParts.js` and `blockKitParts2.js`, moves in `blockKitMoves.js`): castle, globe, space, pirates, snow, dinosaurs. Each belongs with a place, whose box comes first there (`shelvesIn`), but every brick can be used everywhere. A new brick needs a line in the catalogue and a list of shapes; `loose` never glues, `perch: false` is no seat, `wild` cannot open doors, `roams` drives without a road.
- **`works: 'pop'`** (cannon, treasure, egg, volcano): pressed, it does something for `POP` seconds. A red button works it as well.
- **Turner** (`spin`): whatever stands on it goes round (`act: 'turn'` in `groups`). Friends can ride it when it is low enough.
- **Four new places** (castle, sky, sea, snow). Their pictures are drawn, not photographed or generated.
- **Ready-made places** for each box are in `blockKitPlans.js`, and open in their own place.
- **Missions** (`blockMissions.js`): a place with something missing, one way to do it (`plan`) and a goal (`blockGoals.js`). Anything that meets the goal counts, not only the plan. `eager` sends the one it is about there first. The little one gets the plan block by block, as in Build; the big one builds freely and has the bulb. What the mission is about (`scene`) cannot be taken away, and Clear goes back to it. Nothing plays by itself: he presses Go.
- **The bulb** glows yellow through everything, stays in view, and a tap near it lands exactly there. It points out what is in the way, and after a Go that did not work also whatever else he added. In a hole to mend, blocks go into the hole and never through it (`meant` in `blockHand.js`).
- The little one can only add what belongs, so he can never get stuck; when all is there, a tap says to press Go. A won board is locked.
- A finished mission joins his builds, like a copied picture. The shelf now holds 40.
- Tests: `test/blockMissions.test.mjs` plays every mission on both boards.

## v254: Block Builder's friends use what he builds, and Clear

- **Clear** (beside Off): two taps, the second within 4.5 seconds, and Undo brings it all back. Anything else he does in between cancels it, and two quick taps are only one. What he cleared also waits in Mine (`withCleared`, the last three, outside the 24).
- **Friends** (`blockFolk.js`, pure): once it is alive, everyone standing on the ground picks something to do, walks there and does it: rides, a swing, a slide, a bed, a button, or saying hello. Each one tries new things first, and only half of them ride at once. He can tap a friend and then tap where to go (`pick`, `send`).
- **Where they can walk** is `blockWays.js`: round walls and water, through doors, over a road only if they must.
- **What they can use** is the table `USES` in `blockThings.js`. A new thing needs a line there and nothing else.
- **What they can ride** is `blockTaxis.js`: anything that goes, bought or built. A ride is asked to come (`ask`), waits (`here`) and is let go (`leave`). Trains, cars and boats on a line are called along it by `call` and `release` in `blockRides.js`. Nobody gets on or off while the child is inside or has just sent it somewhere (`mine`).
- **Anything can be built on water now, and it floats**: a group whose lowest blocks all stand on water sails (`sail`). With one block on land it is a pier. Only the duck and the penguin can be put in the water themselves.
- **New pieces:** bike (waits for a rider), sail, swing, bounce. Whatever stands on a moving thing rides along, trees too.
- **Long things mind their whole outline** as they turn (`blockOutline.js`), and back up if they can't get round. Only after five tries in the same corner may one slip through. A walking build and his friends keep off each other's squares (`move.under`).
- Cars and people mind each other: a car stops for anyone in front of it, and people wait for a car to pass.
- Tests: `test/blockFolk.test.mjs` runs whole boards for minutes with a steady dice.

## v274: new days in the dino games, and a rounder look for the older games

(v273 was never released by itself; it went out as part of v274.)

**Less of the same**
- Weather for the dino worlds: `games/dinos/weatherPlan.js` (which weather, mixed per player) and `weather.js` (drawing it).
- Dino Rescue has two new forks on the road, `track` and `shade`. Rules in `dinorescue/rescuePlan.js`, pictures in `rescuePictures.js`.
- Dino Park mixes its days (`parkDays.js`), and the story films have five page orders and three lights (`story/storyPlan.js`).
- The shop has sixteen guests, mixed jobs and treats (`shopPlan.js`). Rescue Street mixes its looks (`lookOf` in `rescueStreetPlan.js`).

**Paint Shop** (`games/paint/`, game id still `colormix`, opened from the Art Studio) replaces the Colour Mixing Lab.
- `paintPlan.js` rules and save (`<player>_paint_shop_v1`), `paintGame.js` what happens, `paintWorld.js` the 3D room, `paintToys.js` the white toys
  that take paint per vertex, `paintProps.js` furniture. Only lines that were already recorded are spoken.
- Colours and stars collected in the old lab are kept (`colourLabProgress.js`).

**Rounder older games**
- Block Builder: the land seen from a driver's seat is now `blocks/blockLand.js`: sky, two rings of hills and plants per world. Plants are made the
  first time he rides in a world. About 190k to 215k triangles in a ride.
- Rescue Street: houses and towers have bricks, flower boxes, striped roofs and a garden on top; flames have eight tongues.
- Marble Run: the sculpted trees of Rescue Street, round mountains and smooth rocks.
