# 臺中夜行 3D

Original browser-based open-world game that starts in Taichung and covers a reduced Taiwan, single-player with optional shared play. Buildless ES modules with vendored Three.js 0.170.0. The site is served from `dist/`.

## Version 9.9 — Everything reaches the sky, two in a private room, a bank

- Aim: `dist/street/AirLock.mjs` `follow()` is the only place that decides what a gun follows: the ray of the sight first, then a clear line from the real muzzle. Numbers of every weapon in `dist/data/arms.mjs`, handling in `dist/street/Cannon.mjs`, the shoulder launcher in `AirLock.Shoulder`, flares and dodging in `Chopper.mjs` with `COUNTER`.
- Private room: `dist/net/Duo.mjs`, `dist/ui/DuoUI.mjs`, rooms in `server/server.mjs` (`duo` messages, `/live?duo=1`, `DUO_CODE_SECONDS`, `DUO_HOLD_SECONDS`). `node start-duo.mjs` serves both players from one machine.
- Bank: account in `dist/street/Bank.mjs`, places and limits in `dist/data/bank.mjs`, page in `dist/ui/BankUI.mjs`. Every order is checked again, changed, written, and taken back whole if it cannot be written.
- On foot among vehicles: `dist/street/Wedge.mjs`; getting out picks a side one can walk away from (`openings` in `dist/core.mjs`).
- Phone layout: every sign has its own place; `tools/ui-check/layout.mjs` and `flight.mjs` look for anything that covers anything (Playwright).
- New tests: `air-arsenal air-cases air-fights air-assist air-camera duo-server duo-game bank wedge viaduct-cases`. Changes in Chinese: [CHANGES-V9.9.zh-Hant.md](CHANGES-V9.9.zh-Hant.md).

## Version 9.8.1 | Vehicle anti-air update

- Press K (yellow weapon switch on touch) in the tank or cutter to select the high-angle gun. The armoured car already starts on the Gatling. The fighter starts on missiles and can switch to its cannon.
- The tank roof gun retains the old coax heat key. See `dist/data/arms.mjs` for tunable values, `dist/street/Cannon.mjs` for aiming and `tests/vehicle-aa.mjs` and `tests/aa-camera.mjs` for regression coverage.
- Launch local practice with `node start-local.mjs --aa` or `python tools/aa/serve.py` and go to http://127.0.0.1:8099/aa. The six starting saves are bundled outside dist. Run `node tools/aa/make.mjs` to rebuild them after editing range.html.
- 中文操作說明請見 [QUICKSTART.zh-Hant.md](QUICKSTART.zh-Hant.md)。

## Version 9.8 — Roads, air, halls

- Contact: `Systems.wall/along/swing` in `dist/street/Systems.mjs` slide a vehicle along what it touches and count one blow per contact (`v.touch`). `dist/data/decks.mjs` closes the wedges outside bends; `dist/world/Decks.mjs` keeps the piers of an upper road out of the lanes of a lower one.
- `dist/street/Gauge.mjs`: durability of the vehicle and its top speed. `dist/data/ground.mjs`: what each vehicle keeps of its speed off the road, `roadTest` in `dist/data/regions.mjs` answers for every kind of road.
- `dist/street/Extras.mjs`: ramps are one solid with a slope, shown and felt the same from every side (`FLOORS` strips with `ramp:true` for people on foot).
- `dist/street/Seat.mjs`: the vehicle, deck, height and speed someone saved in. `dist/street/Cannon.mjs` `pack/unpack`: rounds and heat of every built-in weapon.
- `dist/player/CameraController.mjs` looks up to 85°, `dist/data/hulls.mjs` holds the parts of an aircraft a shot can meet, `Combat.trace(...,{seen})` corrects for hills that exist only in the picture.
- `dist/street/Flight.mjs`: assisted controls (`game.flight` is `assist` or `classic`), instruments and warnings.
- `dist/data/workshops.mjs`, `dist/street/Garage.mjs`, `dist/ui/GarageUI.mjs`: sixteen workshops, one press opens the counter.
- `dist/data/venues.mjs`, `dist/street/VenueRoom.mjs`, `VenueView.mjs`, `dist/world/Venues.mjs`, `dist/art/Paintings.mjs`: five public halls one walks into. A hall is a few lines of numbers; walls, stairs, captions and lamps come from them. Works are painted in code.
- `dist/street/Unstuck.mjs`: hold Y. `CAMP_STARS`, `CAMP_ALARM` in `Systems.mjs`, `CRUSH` in `Arsenal.mjs`, `display` on a lot in `dist/data/depots.mjs`.
- `node tests/raised-roads.mjs`, `wall-touch`, `ramps`, `gauge`, `seat`, `takeoff`, `racks`, `flight`, `skyward`, `ground`, `workshops`, `venues`, `unstuck`, `controls`, `clipping`.

## Version 9.7 — Pictures only

- `dist/art/Rain.mjs` holds what every wet surface shares: `wetGround()` (where water stands), and in `LOOK` how wet the paving is, how many drops sit on paint, and whether a screen pass reads the kind of ground from alpha (1 road, .8 paving, .5 a floor under a roof, .3 earth).
- `dist/art/Surfaces.mjs`: grain, film and puddles on asphalt; `pave` for stone slabs (only faces that look up get wet, water stands in the joints), `floor` for tiles under a roof. Paving has no `lane` attribute.
- `dist/art/Post.mjs`: the reflection is smeared towards the eye by one half-size pass and mixed back only where depth and height say it is the same ground. The 9.4 light keeps its old mixing. `dist/art/Streaks.mjs`: strips start under the lamp and break up towards the eye; the only reflections on the low setting besides those in the material.
- `dist/art/City.mjs`: the made-up street that paint, glass and asphalt mirror at night and in rain, drawn in code, rebuilt only when the time or weather has moved on. On a clear day those materials keep the light of the scene.
- `dist/world/StreetDress.mjs`: cables, dadoes, side doors, hoods, bars, meters. Above head height or flat on a wall, nothing at all far away, no collision and no new texture.
- `dist/world/Decks.mjs`: the box under a raised road was wound inside out, so it could not be seen from below.
- `node tools/art-check/serve.mjs` opens four fixed views with a save in memory only; `shoot.mjs` takes pictures and timings. `node tests/wet-street.mjs`.

## Version 9.6 — Armed vehicles

- `dist/data/arms.mjs`: which vehicle carries which weapon, with every number (reload, range, spread of the lock, where the barrel sits). Add a line there to arm another vehicle.
- `dist/street/Cannon.mjs`: choosing, aiming and firing them. `dist/street/Arsenal.mjs`: shells, rockets and missiles in flight, water, and cars flattened by tracks.
- Five new vehicles in `dist/street/Models.mjs`, built in code by `dist/art/WarKit.mjs` (geometry and the printed camouflage) and put together each frame by `dist/player/WarView.mjs`. All are original designs without real markings.
- `dist/data/depots.mjs`: six garrisons, seven fighters and five cutters. They were appended; everything older kept its place. A new run of `tools/gen_depots.mjs` moves a few old vehicles by some metres.
- `node tests/arsenal.mjs` uses keys, mouse and touch.

## Version 9.5 — Rain

- Rain at night: `dist/art/Rain.mjs` (shared puddles, rings and the `LOOK` switch), `Surfaces.mjs` (worn tracks, patches and seams; road pieces carry a `lane` attribute), `Post.mjs` (rings in the wet pass, haze by depth on high), `Atmosphere.mjs` (colour of the sky, distance, glass and paint) and `Streaks.mjs` (light on wet ground without a screen pass, used alone on the low setting). The button 雨夜光影 returns the light of 9.4.
- `dist/street/Sight.mjs`: police need a line of sight; when they lose it they search around the last place they saw you.
- `dist/street/Fares.mjs`: taxi fares on a kerb of the same island and county, with a road between. `dist/street/Wake.mjs`: waking up on small islands. `dist/street/LastBus.mjs`: a late passenger.
- Traffic coming down the ramp on 臺灣大道 no longer freezes at its foot (`TrafficManager.mjs`, `Driver.mjs`, `shoulder()` in `core.mjs`).
- Chapter two can be tried again from the moment the red car is taken (`keep` on a step in `story.mjs`, `note`, `still` and `reseat` in `Missions.mjs`). Nothing is given back and nothing is written to the save.
- Markers of cars carry their height, so the way shown follows them over raised roads.
- `server/server.mjs` saves shortly after a change and on every kind of shutdown.
- `node tests/run-all.mjs` runs every test on Windows, macOS and Linux and fails when a file reports nothing. `--quick` plays the story with one seed.

## Version 9.4 — Mechanics

- Shooting from vehicles: in a vehicle the trigger goes to `dist/street/Mounted.mjs` alone. Range grows with height, line of sight is checked in three dimensions, and the camera helps the aim up and down.
- `CityGame.ensureSafe()` keeps the height and goes back along the recent path; a craft in the air is never put on the ground.
- `dist/data/havens.mjs`, `dist/world/Havens.mjs`, `dist/street/Wake.mjs`: 53 clinics and 52 police posts. Whoever goes down or is arrested wakes up at the nearest one on the same island, in front of its door.
- `dist/world/Floors.mjs`: one answer to "what is underfoot at this height" for people, pursuers, bullets and the camera. Used by raised roads, `dist/transit/Halls.mjs` (stairs and concourses of 16 elevated metro stations), the upper floor of the hotels in `Stores.mjs` and `dist/street/Airstair.mjs` (boarding stairs, with a new airliner).
- `dist/street/Cannon.mjs`, `dist/ui/NoseSight.mjs`: a gun in the nose of the helicopter and the jet, with heat instead of ammunition.
- `node tests/air-fire.mjs`, `havens.mjs`, `stairs.mjs`, `cannon.mjs`. They drive the real input code (`tests/fixtures/pad.mjs`) through `game.step`.

## Version 9.3 — Everything drives

- `dist/street/Kerb.mjs`: reach is measured to the hull, not the middle. Parked scooters and cars that were scenery become real vehicles when F is pressed next to them.
- `dist/street/Mounted.mjs`: every gun and thrown item works from every vehicle, bats from the open ones. A closed vehicle takes all damage until it is finished; on an open one a hit counts against the person only when it meets the body.
- `dist/street/Depots.mjs`, `dist/data/depots.mjs` (made by `tools/gen_depots.mjs`): 68 aircraft and boats and 223 ready vehicles at airfields, harbours and stations.
- `dist/data/docks.mjs`, `dist/world/Harbours.mjs`: ten quays with jetties. Aprons at five airfields, a runway at Kaohsiung.
- New models: jet, trawler, yacht, forklift, baggage tug, container lorry, boarding stairs (`blender/tw_ports.py`).
- `node tests/ride-all.mjs`, `node tests/on-board.mjs`.

## Version 9.2 — Open doors

- `dist/street/Boarding.mjs`: getting in and out as keyed moves of feet, pelvis and hands, measured from the vehicle: round the bumper, handle, door, seat, door shut. `DOORS` holds one line per vehicle; bikes, lorries, open vehicles, the helicopter and the small plane each have their own way up. Getting out is the same move reversed.
- `dist/street/Stores.mjs`, `StoreView.mjs`, `dist/data/stores.mjs`, `bays.mjs`, `dist/ui/StoreUI.mjs`: every shopfront opens onto a room inside its own building. 16 trades with their own plan, goods, clerk and guests. The city is not drawn while indoors.
- Clothes, haircuts and glasses are kept in the save; meals are eaten at a table; the till can be held up from inside.
- `node tests/stores.mjs`.
- 9.2.1: the install button is always on the title screen. The browser's announcement is kept by a line in `index.html`, because it can arrive before `app.mjs` has loaded.

## Version 9.1 — On board

- `street/Systems.mjs` `hitDriver`, `cover`: shots, fire, a searchlight crew and people beside a stopped car now reach the driver, more often on a scooter or an open jeep than behind a lorry door. Crashes hurt from about 35 km/h.
- `core/Combat.mjs`: long vehicles stop bullets along their whole length.
- `player/EntityView.mjs` `SIT`, `seatOf`: one place for every driver's position; getting in and out uses it too, also on raised roads.
- `node tests/on-board.mjs`.

## Version 9.0 — Solid streets, raised roads, backpack, 22 counties

- Collision: `dist/data/footprints.mjs` (outlines of every model, written by a script), `colliders.mjs`, `props.mjs`, `dist/world/Solid.mjs`. Whatever is drawn at body height is solid. `dist/street/Debris.mjs`: small street furniture is knocked over by vehicles and put back later. `core.mjs` `blocked`, `fits` and `sweepMove` take the height of the road a body stands on.
- Raised roads: `ROUTES` carry a height per point (`heights.mjs`, `y`); `dist/data/decks.mjs` answers floor, above, under; `dist/world/Decks.mjs` draws decks, railings and piers. 53 raised roads with ramps: freeways, expressways, the ring road round Taichung and flyovers in Taichung, Taipei and Kaohsiung. Traffic, patrol cars, directions and saves know the level.
- Motion: inertia on foot, vaulting, swimming, free fall and parachute poses, steered and rolling wheels, body roll (`simulation.mjs` `stroll`, `vault`; `art/People.mjs`; `player/EntityView.mjs`).
- `dist/core/Bag.mjs`, `dist/data/goods.mjs`: room in the bag, three sizes, lockers in shops, 40 new items of which 22 are local specialities. New weapons in `Combat.mjs` and `Gadgets.mjs`: stun gun, double barrel, burst rifle, belt-fed gun, flare gun, firework launcher, grenades, fire bottles, flash, four clubs.
- `dist/ui/QuickMenu.mjs` (M), a second page on the wheel, `RidesUI.mjs`.
- `dist/street/Rides.mjs`: 18 vehicles for sale, a garage of 12, delivery to the kerb, insurance. `dist/art/RideKit.mjs`: nine new vehicles modelled in code; a hot-air balloon that can be flown.
- `dist/data/counties.mjs`, `dist/street/Counties.mjs`, `CountyView.mjs`, `dist/ui/PlayUI.mjs`: one activity in each of 22 counties.
- `node tests/flyovers.mjs`, `node tests/backpack.mjs`. The two scene tests need `node --experimental-vm-modules`.

## Version 8.0 — Round the island (previous)

- Map: `dist/data/geo.mjs` (coastline, 34 towns, roads, railways as longitude and latitude, reduced), `routes.mjs`, `sights.mjs`. The main island is about 14 km by 25 km in game metres, roughly one fifteenth of the real one. Taichung keeps its own streets and its old coordinates.
- Land: `dist/art/landData.mjs` holds a 24 m height grid with rivers, lakes and ground cover. `dist/data/land.mjs` reads it in JS and in the vertex shaders, so the picture, camera and labels agree. The simulation itself is still a flat plane.
- `dist/world/TownLayout.mjs` lays out a town when the player comes near; `Island.mjs` streams roads, bridges, tunnels, woods and sights; `Terrain.mjs` draws the ground and the sea.
- `dist/transit/`: `Rail.mjs` is one timetable for all trains, `RailView.mjs` draws tracks, stations and trains, `MetroSystem.mjs` moves the passenger along the real track. Three views: window, carriage, outside. The old separate carriage scene is gone.
- `dist/art/Taiwan.mjs`, `taiwanData.mjs`: landmarks, stations, rolling stock and vehicles modelled in Blender (`blender/tw_*.py`). Loaded after the game has started.
- `dist/street/Journey.mjs`: a stamp for each of 22 counties, long-haul deliveries, sky lanterns, hot springs. `story.mjs`: chapters 21 to 25.
- New vehicles: city bus, refuse truck, small pickup, electric scooter, bicycle, and more boats and aircraft round the island.
- Places, station names and lines follow public information from 2026; distances, streets, buildings and timetables are reduced for play. Trains and vehicles carry no real operator marks.
- `node tests/island.mjs`. Story test: `node tests/street-missions.mjs` plays all 25 chapters.

## Version 7.0 — Over the hill to the coast (previous)

- Map: `dist/data/west.mjs`, `dist/world/WestLayout.mjs`, `WestRoads.mjs`, `WestPlaces.mjs`. From x -1690 to -5350: Tunghai, Dadu hill, an airfield, Shalu, the harbour, Wuqi fishing harbour and Gaomei. 13 straight and 12 curved roads. The game was about 1.7 km wide; it is now about 5.4 km.
- Height: the simulation stays on a flat plane. `lift(x,z)` raises only the picture (`dist/world/Lift.mjs` patches the vertex shaders; the same formula exists in JS for the camera, lights and labels). Slopes change speed.
- `dist/street/Craft.mjs`: helicopters, a light plane, speedboats, swimming, parachute, standing on roofs, cars that sink. `dist/street/Chopper.mjs`: police helicopter from three stars. `Pursuit.mjs`: roadblocks.
- `dist/street/Business.mjs`: seven properties with income and a bed, shop hold-ups. `dist/street/Garage.mjs`, `dist/ui/GarageUI.mjs`: paint, engine, tyres, armour, nitro.
- `dist/street/story.mjs`: chapters 15 to 20, hill races, a course of rings in the air.
- `dist/world/FarCity.mjs`: the city seen from the hill and the air.
- Map screen: drag and zoom.
- `node tests/open-sky.mjs`. Story test: `node tests/street-missions.mjs` plays all 20 chapters.

## Version 6.0 — Street life, chase camera, second story part and shared play (previous)

- `dist/player/CameraController.mjs`: low chase and over-the-shoulder camera; distance and lens open up with speed; reverse looks back; portrait screens stand further off.
- `dist/street/Impact.mjs`, `Systems.mjs`: people are thrown by cars and blasts, land, lie and get up; riders come off bikes above about 40 km/h. `CityGame.boarding` rests the controls while `EntityView.boarding` plays the walk, the door and the seat (only when `game.animate` is set, as `main.mjs` does).
- `dist/street/Parked.mjs`: real parked cars that follow the player, with alarms. `StationLayout.mjs` adds kerb rows of scooters. Population: 8/18/26 vehicles in traffic, 16/38/58 people, 4/9/14 parked. Traffic thins during a pursuit.
- `dist/world/Backstreets.mjs`: about 4,200 houses fill the inside of every block; windows, stains and lit rooms are computed in one shader, so a block is one draw. Shopfront houses gained rear walls, cladding, painted advertisements, roof boards and coloured sheds.
- `dist/street/Extras.mjs`, `ExtrasView.mjs`: ten ramps, eight speed cameras, 30 sun-cake boxes, drift and near-miss pay.
- `dist/street/story.mjs`: chapters 9 to 14 with new step types (`follow`, `rivals`, `wreck`, `jump`, `time`), street races and a car list (`bring`).
- `dist/ui/Radar.mjs`, `Wheel.mjs`, `dist/night.css`: heading-up radar with police sight cones, weapon, radio and greeting wheels in slow motion, one-at-a-time hints, corner layout.
- `dist/data/characters.mjs`: heroine, six outfits, two new contacts.
- `dist/net/`: shared play. `ClaudeLink.mjs` uses a Claude artifact's room and database; `ServerLink.mjs` uses `server/server.mjs`; otherwise the game stays single-player. Other players are visible but not solid. All received fields are checked; names are only set as text.
- `server/server.mjs`: dependency-free Node server for files, WebSocket rooms of 24, rankings and saves, with rate limits. Settings: `PORT`, `HOST`, `DATA_DIR`, `MAX_PLAYERS`, `TRUST_PROXY=1` behind a proxy, `ALLOW_ORIGIN` for a page hosted elsewhere.
- Scores come from each player's own device, so rankings are for fun, not proof.
- `node tests/street-life.mjs`, `node tests/online.mjs`.

## Version 5.1 — Motion (previous)

- `dist/art/Gait.mjs`: walk, jog and sprint are three sets of foot keys blended by speed. On the ground a foot travels back exactly as fast as the body moves on, so it does not skate. A sprint has a flight phase and a high knee; elbows close and hands make fists from a jog up.
- `dist/player/Locomotion.mjs` `momentum`: springs for leaning into a start, rocking back at a stop, banking through a running turn, giving at the knees on landing, and small steps when turning on the spot. Drawing only: speeds, collision and hit timing are unchanged.
- `dist/art/People.mjs`: standing weight moves between the legs; people check the time, scratch their head or look back; older people take shorter swings; frightened people glance behind them. Hits push the body away from the player. A fall buckles at the knees before the body goes down, over .86 s instead of .46 s.
- `dist/art/Held.mjs`: strikes load on the back foot and step in. Contact stays at .16 s.
- Riders lean, look into the turn, tuck in with speed and put a foot down when stopped. Drivers turn the wheel.
- `node tests/motion.mjs` checks foot slip, smooth steps, flight, springs at 15 to 144 frames a second, landings and strike timing.

## Version 5.0 — People, vehicles, trees and landmarks in Blender

- People: five faces, 13 hair styles, 14 tops for two builds, lower garments, bags, vests, hats, shoes, hands and limb profiles are sculpted as signed-distance shapes in numpy (`blender/people/`), then thinned out, shaded and exported by Blender (`blender/people.py`). Every part has a near and a far version. `blender/people/faces.py` paints brows, lips, lashes, pores and creases into `dist/art/faces.webp`, laid on from the front by the skin shader in `dist/art/Body.mjs`.
- Vehicles: scooter, motorcycle, sports car and van join the saloon car (`blender/models3.py`). Riders now sit at the real saddle height and hold the grips.
- Street: three kinds of tree with a light version each, lamps, banners, hanging signals, cabinets, bins, hydrants, planters, bus stop, benches (`blender/models2.py`). Each area of about 96 m keeps to one kind of tree.
- Landmarks: station front, lakeside pavilions, concert-hall front, night-market gate, stalls (`blender/models4.py`). The station porch is slightly deeper; its column colliders moved 20 cm. Low quality keeps the earlier landmarks.
- `dist/art/Unpack.mjs`: models are delta-coded and compressed; the game unpacks only what it shows.
- Sky: two cloud decks lit from the sun's side, finer stars. Ponds have moving ripples. Soft shade under vehicles and people on Medium and High.
- Style reference: public launch pictures and written reports of a current open-world game, for proportions, light and variety only. No image, model, name or code was taken from it.
- Rebuild: `python3 blender/pack.py <street npz> <people npz>`, `python3 blender/people/faces.py dist/art/faces.webp`, then `node scripts/build-app.mjs`.
- Measured with software rendering at the starting point: 7 to 9% more time per frame than V4.7 on Low and Medium; about 20% more triangles on High at a street corner. Not measured on a real GPU or phone.

## Version 4.7 — Shop fronts and street effects (previous)

- Blender set 1: six shop bays (shutter, glass front, food counter, grocer, garage, boutique), column fittings, sign box, awning, folding table with stools, and a planted balcony. What a shop sells follows its sign (`tradeOf` in `dist/world/TaiwaneseBuildingKit.mjs`). Shown in nearby blocks on Medium and High; Low keeps the earlier shop fronts. Stalls and tables have no collision.
- `dist/art/Post.mjs`: wet ground mirrors what is on the screen (falls back to the sky colour outside the picture), sun shafts, and haze lit by the sun. Medium and High only.
- `dist/art/Effects.mjs`: one particle buffer for smoke, fire, sparks, dust, tyre smoke, road spray, steam and lamp insects; rain streaks and splashes; tyre marks; light cones; a light that follows fire. Fixed-size buffers.
- `dist/art/Atmosphere.mjs`: cloud gathers before rain, the ground gets wet, then dries over about 75 seconds; lightning, then thunder.
- The effects follow published written descriptions of a current open-world game's lighting and weather. No images, models, names or code were taken from it. There is no ray tracing here.
- Measured with software rendering: about 3% more time per frame on Low and 3 to 7% on Medium than V4.6. Not measured on a real GPU or phone; thunder was not listened to.

## Version 4.6 — Blender models, first set (previous)

- `blender/kit.py`, `models.py`, `run.py`: build a saloon car, wheel, four windows (sliding, iron cage, balcony, louvred), an air conditioner and a roof tank in Blender 5.1, bake contact shading into vertex colours and render previews. `blender/pack.py` turns the result into `dist/art/modelData.mjs`; then run `node scripts/build-app.mjs`.
- `dist/art/Models.mjs` loads them. Buildings use them only in nearby blocks (46 m on Medium, 68 m on High). Low keeps the earlier buildings and shows the new car within 26 m.
- Vans, sports cars, scooters, trees, people, shop fronts, landmarks and roads are still the earlier models.
- Measured with software rendering at two street corners: draw calls unchanged; triangles about 1.5 to 2 times V4.5 on Medium and High, about the same on Low. The download grows by about 0.8 MB compressed. Not measured on a real GPU or phone.

## Version 4.5 — Installable app (previous)

- `tests/shop-bugfixes.mjs` passes again. One check boarded 繼光, a stop on the invented line that V3.10 removed. It now rides the current Green Line on the shipped map, after first proving that the same shop does sell when no trip is active. The game code it tests did not need a change.
- `dist/app.mjs`: install button on the start screen. It appears only where installing is possible. iPhone and iPad get a short instruction instead.
- `dist/sw.js`: keeps the whole game (about 2.8 MB) for offline play when the site is served over HTTPS. Generated by `node scripts/build-app.mjs`; **run that after any change in `dist/`**, or players keep the old version.
- Checked in Chromium: no install errors reported, and the game starts and runs with the server switched off. Not installed on a real phone.

## Version 4.4 — People (previous)

- `dist/art/Body.mjs`: every head, hair style, hat, garment, bag, hand and shoe is sculpted in code. Limbs are single tubes bent through shoulder, elbow and wrist (or hip, knee and ankle) in the vertex shader. Three levels of detail.
- `dist/art/PeoplePool.mjs`, `People.mjs`, `Gait.mjs`: instanced drawing with three colours per part, walking and running poses by speed, idle hands, cowering, filming, driving, falling.
- `dist/data/characters.mjs`: twelve kinds of townspeople (all adults), the story cast, seven opponents of the 夜行九局隊 and three police tiers, each with health, speed, damage, wind-up, armour, balance and a weakness.
- Sources. Adult height and weight by sex and age come from Taiwan's nutrition and health survey as reported at https://www.mirrormedia.mg/external/setn_1955753. Walking speed by sex and age comes from the table at https://pmc.ncbi.nlm.nih.gov/articles/PMC7340824/table/t1. Everything else is our own game setting: spread around the averages, running speed, courage, health, jobs and all combat numbers.
- `dist/street/Growth.mjs`: 體能, 力量, 槍法 and 駕駛 grow by use, ten levels each. Level 1 equals V4.3.
- `dist/ui/PeopleUI.mjs`, `dist/people.css`, `dist/art/people.webp`: the 人物 page and speaking portraits, rendered from the same models.
- Cars gain roof posts, seats, a dashboard and see-through windows so drivers are visible. The van gets a windscreen.
- Chapter seven holds the police at level three. Without this, the new police and townspeople made it noticeably harder than in V4.3 for the scripted player.
- Old saves load unchanged; skills start at level 1.
- `node tests/characters.mjs` checks the averages, every body part, opponents, reactions, growth and saves.
- Checked in Chromium with software rendering. With a crowd in view there are fewer draw calls than V4.3 but about 25% more triangles. Not measured on a real GPU or phone; the two new sounds were not listened to.

## Version 4.3 — Weapons and carried items (previous)

- `dist/art/Gear.mjs`: 32 original items modelled in code. Each part of an item is one merged mesh with vertex colours; all share one material. `dist/art/gear.webp` holds their pictures, rendered from the same models.
- `dist/art/Held.mjs`: hand poses for aiming, lowered carry, magazine / shell / cylinder reloads, pump and bolt action, three-strike melee, throwing, eating, drinking and calling. Arms are solved to the item.
- `dist/data/armory.mjs`: spread, recoil, zoom, sound and notes per weapon; strike tables; shop prices. Damage, magazine size and rate of fire are unchanged in `dist/simulation.mjs`.
- `dist/street/Gadgets.mjs`: smoke, firecrackers and the scooter delivered by phone. Fixed-size collections.
- Seven new items: 珍珠奶茶, 鹹酥雞, 手電筒, 雨傘, 手機, 鞭炮, 煙霧罐. Older saves receive them; nothing else in the save changes.
- `node tests/gear.mjs`: models, poses, strikes, reloads, smoke, noise, phone, shop and saves. `tests/inventory-police.mjs` now expects 32 items instead of 25.
- Checked in Chromium with software rendering. Sound was not listened to, and nothing was measured on a real GPU or phone. `tests/shop-bugfixes.mjs` still fails, as it has since V3.10.

## Version 4.2 — Phone play and a larger Taichung (previous)

- `dist/data/greater.mjs`, `dist/world/CityLandmarks.mjs`: the central map grows to about 1,820 x 810 game metres (about 4.3 times the V4.1 area) with 臺中公園, 一中街, 草悟道, 秋紅谷, 國家歌劇院, 七期 and 逢甲夜市. Street names follow the city; distances, layouts and buildings are our own. `DISTRICT_CONFIG` is kept for older tests; the game uses `GREATER_CONFIG`.
- Map menu: near / whole-city view, tap to set a destination, names placed without overlapping. Eight city stamps.
- `dist/street/Mobile.mjs`, `dist/touch.css`: floating stick, context buttons, separate walking and driving pads, aim assist, adaptive resolution, landscape menu, touch wording, home-screen manifest and icons.
- Road furniture is split into 200 m tiles, and route finding checks only nearby streets. With five-star pursuit running, one simulation step averaged 0.5 ms here (V4.0: 0.7 ms).
- `tests/city-scene.mjs` and `tests/regional-transit.mjs`: two expectations about the old single-landmark centre were updated.
- Checked in Chromium with software rendering and simulated multi-touch at 844x390 and 390x844. Not tested on a physical phone.
- `tests/shop-bugfixes.mjs` still fails, as it has since V3.10.

## Version 4.1 — Art direction (previous)

Original visual direction built around the 1917 brick station and stiff card railway tickets. No assets, code, layout or text were taken from any other game.

- `dist/art/Textures.mjs`, `Surfaces.mjs`: procedural tile, brick, plaster, paving, metal, asphalt, foliage and shop interiors, sampled in metres so detail stays the same size on every wall.
- `dist/art/Shapes.mjs`, `People.mjs`: modelled bodies, heads, hair and clothing; trees; parked scooters.
- `dist/art/Atmosphere.mjs`: time-of-day colour script, clouds and image-based reflections. New games start at 18:00.
- `dist/art/Post.mjs`: contact shading, bloom and grading on Medium and High. Low skips all three and is the phone default.
- `dist/art.css`: interface. Title face is a subset of Noto Serif CJK TC (SIL OFL 1.1, see `dist/fonts/`).
- Checked in Chromium with software rendering. Real GPU and phone frame rates have not been measured.

## Version 4.0 — Story, pursuit and street work (previous)

Adds `dist/street/`: vehicle models and handling, AI driving, five-level pursuit, an eight-chapter original story, courier / taxi / circuit work, vehicle fire and explosions, drive-by fire, three synthesised radio stations, and a new night layer and HUD. `dist/data/street.mjs` enables it through `street: true`; older configurations are unchanged. Saves keep the V3.10 storage key.

- `node tests/street-missions.mjs`: a scripted player finishes all eight chapters with three random seeds, reloads the save, then completes each repeatable job. Add `--quick` for one seed and `-v` for a log.
- Checked in Chromium with software rendering at 1280x720, 390x844 and 844x390. Frame rate on a real GPU or phone has not been measured.
- `tests/shop-bugfixes.mjs` already failed in V3.10 because it boards the removed fictional metro line. It is unchanged.

## Version 3.10 — Real Taichung transit connections (previous)

The fictional four-stop **中區線** and its central-city entrances have been removed. **臺中車站 now provides TRA access only.** Green Line station names, station codes, north-to-south order and interchange relationships follow the current official network, checked on 2026-10-16 and reconfirmed on 2026-10-17.

- **Green Line:** all 18 stations, from **103a 北屯總站** to **119 高鐵臺中站**. Trains stop at each intermediate station. The 16 intermediate stations have elevated station kits; the two terminals use ground-level presentation. The old fictional underground scenery is no longer used.
- **TRA:** six selected mountain-line stops in geographic order: **豐原 → 松竹 → 臺中 → 大慶 → 新烏日 → 彰化**. This is an intentionally selected game service, not the complete TRA stop list or a real timetable.
- **Transfers:** **臺鐵松竹 ↔ 捷運松竹**, **臺鐵大慶 ↔ 捷運大慶**, and **臺鐵新烏日 ↔ 捷運高鐵臺中站**. Separate entrances have marked, collision-safe walking paths and local navigation. 捷運烏日 is a distinct stop and has no in-station TRA connection. High-speed rail remains unavailable; Blue Line is described as under construction and is not playable.
- **Scope:** 17 modest station forecourts were added, each approximately 190 × 175 game metres, with a shared station kit, short street, 12 modular shopfronts, trees, lighting and ground collision. 高鐵臺中站 reuses the existing 新烏日 district. Existing Taichung, Fengyuan, Xinwuri and Changhua streets are retained. These are disconnected stylized game spaces, not a surveyed reconstruction or complete new city districts. Existing character/vehicle pools are recycled; no new missions or large population system was added.
- **Travel:** both game services are free so a player with no cash can return. UI explicitly distinguishes this from real fares. Choose a destination in **T / 捷運與火車**, follow local navigation and use **E / 互動** at an entrance. From central Taichung, a Green Line destination first boards TRA to an interchange. After exiting, walk to the metro entrance and choose **繼續前往…**. The intended destination persists through saves. Destinations on the current line remain a direct itinerary without unnecessary transfers.
- **Scenes:** finite route banks cover 18 metro platforms/17 different stretches and six TRA platforms/five stretches. Window/carriage views, drag look, pause, skip, reverse direction and fades remain. Green trains pause at intermediate stations; **E / 在本站下車** is available while doors are open. Terminal exits and intermediate exits both search safe landing positions.
- **Saves:** existing money, inventory, weather and vehicles persist. A V3.9 fictional-metro ride is cancelled at its original street position and refunds its NT$20 once. Old TRA ride progress maps to the new route duration; new rides resume the exact station, stop or moving position. Save identity and browser storage key remain unchanged.

### V3.10 validation

- `node tests/real-transit-network.mjs`: exact official names/order/codes, no operating metro at central Taichung, all 552 ordered pairs among 24 stations, 216 actual walked transfers, both directions of the 16 intermediate stops, safe exits, all-station saved rides, multi-leg save/continue, old-save migration, zero-cash return travel, and 300 mixed arrivals with stable actor/vehicle/effect pools.
- `node tests/transit-scenes.mjs`: all 336 directed same-line journeys with real Three.js geometry, monotonic finite scenery, smooth camera motion, window clearance, correct-side doors, pause/restore/skip behavior, and 300 rides without additional scene objects, materials, geometries or lights; owned resources are disposed.
- `node tests/metro-collision.mjs`: all 18 entrance clearances, canopies, collision-safe exits, save recovery and 500 repeated trips.
- `node tests/regional-transit.mjs`: existing four regional areas, inventories, unlimited sprint, 300 transfers and a 30-minute simulated population run.
- `node --experimental-vm-modules tests/city-scene.mjs`: actual application handlers with real Three.js and mock DOM/renderer, desktop/mobile transfers and intermediate exits, existing shops/combat/input, pause, view toggles, all forecourt streaming at every quality level, resource disposal, fixed event counts and one animation loop.

Browser WebGL rendering, screenshots, physical-device usability and measured GPU FPS are **not verified** in this environment. No FPS guarantee is inferred from simulation tests. New stations use shared modular styling; their street dimensions and station interiors are not measured replicas.

Official references: [TMRT route map](https://www.tmrt.com.tw/metro-life/map), [TMRT transfer guidance](https://www.tmrt.com.tw/announcement/draft-news/detail?id=11af8698-35ed-46b1-86b5-366059ff61cd), [TMRT station types](https://www.tmrt.com.tw/our-services/faq), [Green Line station codes](https://www.tmrt.com.tw/static/files/TMRT%20Green%20Line%20Fares.pdf), and [Taichung rail-network construction status](https://tcrt.taichung.gov.tw/content/index?Parser=1,6,44).

Export: `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.10.zip v3.10`. Serve the ZIP's `dist/` through a static HTTP server, or use it as the publishing directory on GitHub Pages. No npm install or build step is required.

## Version 3.9 — Continuous transit scenery and scene transitions (historical)

Metro and regional-rail rides now progress through **departure platform → changing route scenery → destination approach → stopped platform**. The previous tunnel translation wrapped every 6 m and rail scenery every 10 m; both loops have been removed. Each line has a finite presentation corridor with four distinct station platforms and three authored stretches. The corridor advances once in the selected direction, with smooth acceleration and braking. Intermediate platforms pass by on longer direct journeys. Doors open only after the train stops, on the side matching the travel direction.

- **Metro:** warm old-street shopfronts, an underground section with maintenance alcoves, and an avenue with trees. Each station has its own facade/roof rhythm and color palette.
- **Rail:** northern housing/fields, Wuri-inspired viaduct and commercial scenery, and a Changhua-inspired river/railway stretch. These remain stylized game transitions, not accurately surveyed transit routes or newly explorable districts.
- **View:** boarding settles automatically beside a transparent window. **看窗外 / 看車廂** switches the view smoothly; drag to look around on desktop or touch. The controls also work after arrival. The transit card sits below the main window view and identifies the current stage. Brief fades cover entering the ride, skipping and exiting; no repeating transition animation or additional animation loop is used.
- **Continuity:** all travel positions come from the existing trip's source, destination and elapsed time. Pause freezes motion and transitions. Refresh resumes the correct place in the journey; skip lands at the actual destination platform. Existing fares, stop IDs, save format, outdoor maps and controls are retained.
- **Resources:** both route banks, platforms and segments are built once with the shared instanced geometry/material palette. Distant segments are hidden; trips and view switches create no new meshes, lights, materials, textures, renderers or event handlers. The existing two transit lights are retained.

### V3.9 verification

- `node tests/transit-scenes.mjs`: all 24 directed metro/rail routes, continuous forward progress, distinct route stages, reverse journeys, window direction/clearance, correct-side doors, view changes including after arrival, pause/refresh/skip continuity, 300 repeated rides/view switches, stable scene/material/geometry identity, and complete owned-resource disposal.
- `node --experimental-vm-modules tests/city-scene.mjs`: actual app handlers with real Three.js scenes and a mock DOM/renderer; desktop/touch controls, live view buttons, pause, skip/exit fades, prior metro/rail journeys and stores, fixed listeners, one RAF and streaming disposal.
- Existing `tests/metro-collision.mjs` and `tests/regional-transit.mjs` cover fares, safe dismounts, saved trips, cross-region return travel and bounded NPC/vehicle populations.

These are simulation and scene-structure tests. Browser/WebGL screenshots and physical-device FPS remain unverified because browser QA is unavailable in this environment.

Implementation references consulted 2026-10-16: [Three.js InstancedMesh documentation](https://threejs.org/docs/pages/InstancedMesh.html) for shared geometry and instance disposal, and [Object3D documentation](https://threejs.org/docs/pages/Object3D.html) for transforms and visibility. The project retains its vendored Three.js 0.170.0; no dependency upgrade was made.

Export: `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.9.zip v3.9`. Serve the ZIP's `dist/` through a static HTTP server.

## Version 3.8 — Regional rail and unlimited foot sprint

Open **T / 捷運與火車**, choose a rail destination to navigate to the **current district's rail entrance**, then dismount and press **E / 互動** there to board. In the carriage, drag to look around, wait or use **略過車程**, then press **E / 出站**. The same entrance provides return travel. Rail is currently a **free exploration service**, so players cannot become stranded with no money. The original fictional four-stop **中區線** remains NT$20 per trip; it has its own entrances beside the Taichung rail transfer.

| District | Playable area and visual identity |
| --- | --- |
| 臺中 / 中區 | Existing red-brick landmark, downtown roads, shops and original metro retained |
| 豐原 | Compact station district, layered canopy, temple-inspired food court, narrow shopfronts |
| 新烏日 / 烏日 | White station canopy, broad forecourt, modern commercial modules and transfer-plaza exhibit |
| 彰化 / 彰化縣 | Pale station frontage, green roof, railway streets and a fenced twelve-track roundhouse-inspired exhibit |

These are original, disconnected **440 × 360 m station-area game districts**, not full recreations of the cities. Coordinates, placement, travel times and fares are game settings. Real stations informed the destination names; this does not simulate actual railway timetables or provide a playable high-speed-rail network. The food-court / railway / plaza exhibit parcels are exterior landmarks; the surrounding roads, sidewalks, arcades and forecourts are explorable. Each new district has 134 modular buildings, a local ammunition shop and a parked usable scooter and car. The first home screen and existing settings/control/save structure remain in place.

- **Unlimited sprint:** hold **Shift** while moving, or hold the mobile **衝刺 ∞** button. Foot sprint stays at the existing 8.4 m/s and never drains stamina; aiming retains its slower speed. NPCs keep their normal walking/patrol behavior. Energy drinks remain compatible with old inventories and do not consume when stamina is full.
- **One transit system:** cross-line boarding is rejected; the departure station, destination and travel phase persist under the existing save key. Old V3.7 saves migrate without losing money, inventory or vehicles. Out-of-town reloads keep the current district. The same reusable carriage now has bounded outdoor scenery for rail journeys. No additional renderer, animation loop or per-trip event listeners are constructed.
- **Bounded world and population:** nearby chunks stream at the existing quality limits; only the current district's roads, ground and skyline render. Each local station stays available on Low. Fixed civilian/special/traffic pools relocate to the destination; six added owned vehicles have stable IDs and saved positions. Far-away inactive streets do not accumulate new NPCs.
- **Travel safeguards:** district boundaries prevent entering the void; exits avoid walls, cars and living people. Arrival clears old navigation, input and camera recoil, resets the camera and loads nearby chunks. Navigation is limited to the current district, avoiding expensive searches across thousands of metres of disconnected space. The base entity cleanup no longer replaces an unchanged pedestrian pool on every tick.

### V3.8 verification

`node tests/regional-transit.mjs` checks all eight transit stops, safe exits, four district bounds, local shops/parked vehicles, old-save migration, cross-line rejection, refresh through every rail phase, exact ammunition/currency retention, empty-wallet return travel, ten-minute uninterrupted sprint, 300 transfers, and a thirty-minute regional NPC/vehicle soak.

`node --experimental-vm-modules tests/city-scene.mjs` loads the actual application modules and actual Three.js models with a mocked DOM/renderer. It exercises desktop/mobile inputs, current shops, 40 metro journeys, 12 cross-district journeys, rail-window scenery, local maps, streamed landmarks, one animation loop, listener counts and repeated streaming/disposal at all quality levels. Existing combat, camera, inventory, vehicle direction/handling, shop and metro regressions are retained.

These checks verify simulation, scene structure and resource ownership. **They are not a physical-phone test or a real browser WebGL/FPS benchmark.** Browser screenshots, actual touch/haptic support and GPU frame rate remain unverified in this environment.

### References consulted 2026-10-15

- [Official Taichung MRT route map](https://www.tmrt.com.tw/metro-life/map): distinguishes the actual Green Line from the original fictional 中區線.
- [TRA station list](https://www.railway.gov.tw/tra-tip-web/tip/tip00D/tipD11/goBikeStation) and [TRA 新烏日 station](https://www.railway.gov.tw/tra-tip-web/tip/tip00H/tipH41/viewStaInfo/3340): real destination/transfer names.
- [Taichung tourism — high-speed-rail transfers](https://travel.taichung.gov.tw/zh-tw/Traffic/THSR): 新烏日 / 高鐵臺中 / 捷運 transfer context.
- [Taichung tourism — 廟東](https://travel.taichung.gov.tw/zh-tw/Attractions/Intro/947/): Fengyuan food-street inspiration.
- [Changhua tourism — roundhouse](https://tourism.chcg.gov.tw/AttractionsContent.aspx?chk=e51a4fad-7be7-43fd-9a61-56939757426f&id=29): twelve radial tracks and turntable inspiration. All game models are original procedural geometry; no reference-site code or assets were copied.

Export the current release after source synchronization: `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.8.zip v3.8`. Serve the ZIP's `dist/` using a static HTTP server (ES modules cannot be launched with `file://`).

## Version 3.7 — Ammo shops and gameplay repairs

Two existing street shops, **站前補給行** and **中城補給行**, now sell ammunition for all 12 firearms. Open **城市選單 → 商店補給** for navigation, or walk to a shop's yellow doorway marker and press **E / 互動**. Dismount before buying. The map marks the stores with a yellow **$**. The storefronts use the existing building kit, sign atlas and instanced materials; no new district, mission, dynamic light or animation loop is added.

- Each firearm has **購買一包** and **補滿備彈** choices. Reserve capacity remains **120 rounds per firearm**. Near capacity, price is calculated from the number of rounds actually delivered. Full reserves, insufficient funds, invalid items, remote/through-wall purchases, death, jumping and transit cannot deduct money. Prices are original game-balance values.
- Purchases update the selected-gun cache and inventory atomically, retain the loaded magazine and any paused reload, and emit the existing save event. Buying for an unequipped firearm does not require changing slots. Press **R / 換彈** after closing the store to load an empty magazine. Stored cash and all ammunition survive refresh under the unchanged browser save key. A failed browser write is reported inside the shop dialog.
- Vehicle exits now consider nearby living people as well as walls and vehicles; a fully blocked exit stays in the vehicle. Rescue candidates also avoid people. Inactive vehicles no longer create invisible player collisions.
- Destroyed/inactive traffic releases its intersection reservation and stops its velocity, so it cannot retain a hidden reservation indefinitely.
- Pointer cancellation following lost mouse capture now clears held aim/fire. Death blocks inventory reassignment before a slot and selected weapon can diverge. Civilian spawns consider special actors, and patrol spawns avoid the player after a refresh.
- The current city scope, homepage, weather, day/night controls, inventory/save format and desktop/mobile controls are retained.

### v3.7 verification

- `node tests/shop-bugfixes.mjs`: 13 focused regression groups, including every firearm, partial/full transactions, rejection paths, active reloads, cross-weapon purchases, refresh, 200 repeated purchases, obstructed dismounts, traffic reservations, inactive collisions, death and patrol spawn clearance.
- `node --experimental-vm-modules tests/city-scene.mjs`: actual application handlers and Three.js models with a mocked DOM/renderer; desktop/mobile shop interactions, navigation, save errors, sign-atlas coverage, pointer cancellation, 40 transit round trips, material/geometry identity, streaming disposal, stable listeners and one RAF loop.
- Current combat, camera, six-slot inventory, movement directions, vehicle handling, metro, station world and prior core regression suites are retained. A legacy stamina test now uses the current configured walking speed (3.4 m/s) instead of the pre-v3.4 threshold.
- Sustained checks include **30 minutes of expanded-world simulation**, **one hour of populated station simulation**, **19 minutes of walking/riding/driving** and **20 minutes of firing effects**. These verify bounded objects and finite, collision-safe simulation state; they do **not** certify real GPU FPS, rendered pixels, browser console behavior or physical phone input. Browser/WebGL QA was unavailable in the editing environment.

References checked 2026-10-14: [Rockstar's in-game ammunition vendor](https://www.rockstargames.com/newswire/article/5123a952928o99/discover-the-new-gun-van-and-bolster-your-arsenal-at-unregulated-price?mobile-app=true) informed the shop interaction, not the prices or assets. [MDN PointerEvent](https://developer.mozilla.org/en-US/docs/Web/API/PointerEvent) and [pointercancel](https://developer.mozilla.org/en-US/docs/Web/API/Element/pointercancel_event) informed the cancellation regression. All gameplay/model code remains original.

Export after source synchronization: `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.7.zip v3.7`. The ZIP contains the complete static game, vendored Three.js and license, modules, tests and instructions. Serve `dist/` through a static HTTP server; do not launch this ES-module app through `file://`.

## Version 3.6 — Collision, aiming and the Central Line (previous)

This release retains the existing V3 city, homepage, city menus, weather/day-night settings, six inventory slots, driving controls and browser save key. It adds no new outdoor districts. The active world is still `dist/data/centralDistrict.mjs`.

- **Body and model fixes:** body width/depth now affect the swept foot envelope, spawn clearance and crowd/vehicle spacing. Civilians, special actors and the player share small-step avoidance. Render interpolation checks the current colliders so it cannot blend through a corner. Arcade floor tiles and the shared ground-height query now agree, and metro entrances leave the through sidewalk clear. Jump headroom stops the character below low canopies. Fallen bodies choose a clear orientation and use body-scaled ground clearance; tight spaces use a compact collapsed pose. Seated drivers sit below the car roof, riders sit above the seat with hands at the handlebars, and blocked gun muzzles lower the visible weapon. Automatic rescue remains an intentional safe relocation and is excluded from the walking collision pass.
- **Aiming/camera fixes:** right-button looking continues through mouse capture loss and two-button chords, and releases on actual button-up, pause, blur or cancellation. Shoulder distance and aiming zoom ease between states. Camera anchors overlapping a padded wall move to a nearby free face instead of pinning the camera at zero distance; a swept padded boom prevents wall penetration and recovers after leaving cover. At very short distances the player's body is hidden so it does not fill the camera. Small non-camera props retain their prior filtering.
- **Four-station metro:** the fictional **中區線 / CENTRAL LINE** links **C01 臺中車站 → C02 繼光街 → C03 民族路 → C04 三民路** within the existing outdoor map. Street entrances have canopies, glass, signs, lighting, tactile markers and simple colliders. This is an original compressed game line, not the currently operating Taichung MRT network and not an accurate future Blue Line simulation.
- **How to ride:** press **T**, tap **捷運路線**, or open the new city-menu tab. Away from an entrance, selecting a station sets navigation. Walk to an entrance, dismount and press **E / 互動**; choose a destination and pay **NT$20 once**. A reusable 3D platform/carriage scene shows boarding through an open door, closing doors, a tunnel ride and arrival. Drag to look inside; **略過車程** jumps to the arrival state. Press **E / 出站** to return to a safe sidewalk position. The ride is a scripted transit sequence, not a walkable underground district or player-controlled train.
- **Save and lifecycle:** paid trips save their origin, destination and elapsed time under the existing save key. Refreshing resumes the paid journey without another fare; completed rides save the safe destination. Pause/blur freezes the ride. Street simulation is suspended during transit, so the player cannot shoot or be attacked at the hidden origin. Exit candidates avoid buildings, vehicles and living actors. Rescue cancels the journey safely. One renderer and one animation loop are retained; all carriage/platform/door geometry and materials are constructed once and reused.

### v3.6 verification

- `node tests/metro-collision.mjs`: entrance clearance, invalid boarding, exactly-once fares, five travel phases, refresh in every phase, obstructed exits, malformed saved trips, rescue, large-body walls/crowds/parked cars, camera anchor recovery, and **500 trips with bounded collections**.
- `node --experimental-vm-modules tests/city-scene.mjs`: real Three.js scene/math and live handlers against a mocked DOM/renderer, including mouse capture loss/chords, route menu/navigation, keyboard and mobile boarding, carriage touch look, paused rides, **40 scene round trips**, stable materials/geometry/listeners, one RAF loop, streaming disposal and retained controls.
- `node tests/central-combat.mjs`: the expanded-city **30-minute simulated run** retains 22 actor and 7 vehicle objects with finite collision-safe poses and ongoing movement. Head/body hits, police response, alert saves and bounded blood effects remain covered.
- Combat, recoil/locomotion, station core, directions, vehicle handling, inventory and station world checks are also retained. These are simulation/scene tests, **not real WebGL pixel, device input or sustained GPU FPS certification**. Actual browser presentation and physical mobile performance remain to be checked.

References consulted 2026-10-14: [Taipei Rush](https://www.taipei-rush.app/) and its public client entry describe station navigation and entrance-based fast travel. Only the interaction pattern was used; no reference-game code or assets were copied. [Official Taichung MRT route map](https://www.tmrt.com.tw/metro-life/map) and [city Blue Line planning page](https://tcrt.taichung.gov.tw/content/index?Parser=1%2C6%2C46) distinguish the real routes from this fictional game line. Public source reading did not constitute playing the reference in a browser.

Export after source synchronization: `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.6.zip v3.6`. The ZIP includes the static app, vendored Three.js and license, source modules, tests and these instructions. Serve `dist/` with a static HTTP server; ES module games should not be opened through `file://`.

## Version 3.5 — Hit regions, special actors and expanded central streets (previous)

The active configuration is now `dist/data/centralDistrict.mjs`. The original station, homepage/menu layout, controls, six slots and browser-save key remain. This expansion was explicitly requested after the station quality pass; older station-only configurations remain in source for regression checks.

- **Hits and blood:** separate body boxes and rotated head ellipsoids match the character proportions. Any firearm pellet that hits the head immediately defeats that NPC. Body hits use the gun's ordinary damage; melee does not gain a headshot shortcut. Camera aiming and muzzle obstruction still resolve the closest wall, ground, vehicle or person first. Hits create short stylized red blood droplets using the existing fixed 40-slot effect pool, including player injury on foot. No dismemberment, downloaded character assets, new dynamic lights or extra animation loops are added.
- **NPC weight:** spawned civilians and special actors have deterministic weights. Maximum NPC health is `round(weight * 1.5)`; width and depth also vary. This is a game-balance rule, not a claim about real injuries. In tests the 55 kg / 83 HP character took three pistol body shots, while the 140 kg / 210 HP character took six. Both died from one headshot. Aim at a visible actor within 75 metres to see role, weight and HP. Player health and existing healing inventory retain their prior rules.
- **Special actors:** a fixed six-actor pool contains two foot-patrol officers, three fictional **夜行九局隊** members and one night-shift security guard. Police investigate reported gunfire and escalate to foot pursuit/aimed pistol attacks after further violence; they do not attack unprovoked and do not ram the player with a vehicle. The fictional team wears caps/striped jerseys, carries bats, appears at night and attacks nearby players after a wind-up. Guards report violence and retreat when hurt. Special actors have recognizable outfits and colored map dots. This is a bounded foot-response system, not a complete GTA police/vehicle pursuit simulation.
- **Alert and saves:** alerts decay after leaving police sight. Police and team attacks recheck range, visibility, health and stun before applying damage. Walls and vehicles block bullets. Saving retains the expanded player position, inventory/ammunition, alert level and special-actor health. Invalid saved alert coordinates fall back to the safe player position. Defeated actors do not revive in view.
- **Map:** approximately 780 metres of the main boulevard, eight connected roads, 267 modular buildings and 1,244 street props. The playable bounds grow from 96,720 to 333,000 square metres, about 3.44 times the original bounding area. New streets extend west/north through a compressed central-city layout inspired by 民族路、三民路、自由路、公園路. It is an original gameplay layout, not a surveyed map. The station stays at its prior coordinates. Asphalt, road paint, sidewalks, props, collision, walking/traffic routes, map display and saves use the same road configuration. No additional missions or remote districts are activated.
- **Bounded resources:** civilian pool 16, special pool 6, ambient vehicle pool 5, plus two original usable vehicles. Low/Medium/High civilian targets are 7/12/16 and traffic targets 2/3/5; Low normally uses four special actors. Actors already in view may remain during density/day changes until they can leave without popping out. Spatial queries now restrict sight, foot-path, camera and bullet checks to nearby colliders. Existing instancing, chunk/detail limits and four dynamic street lights remain.

### v3.5 verification

`node tests/central-combat.mjs` checks expanded road clearance and markings, safe spawns, crossing the old map boundary, weight/health differences, every firearm's headshots at three body sizes, near-head misses, wall/vehicle obstruction, police escalation, melee wind-up/range, day/night actor activation, alert/save restoration and fixed blood-effect identities. It compares spatial visibility/path results with full collision scans and compares camera positions across 250 samples. Its 30-minute simulation retained exactly 22 character objects and 7 vehicle objects, with finite collision-safe poses and continuing movement. Add `--quick` to omit the long simulation.

`node --experimental-vm-modules tests/city-scene.mjs` exercises the real Three.js models and expanded-world streaming, desktop/mobile input, settings, pause/resume, fixed event listeners, one animation loop, cached textures/materials and disposed detached meshes. Existing combat (including 20 minutes of automatic fire), locomotion, direction, inventory, core collision/save and station driving checks also pass. Tests use a mocked renderer/DOM; actual WebGL appearance, physical mobile controls/haptics and sustained GPU FPS are still unverified. A larger map does not mean all of its buildings are loaded at once.

Export after source synchronization: `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.5.zip v3.5`.

## Version 3.4 — Shot feedback, street population and locomotion (previous)

This update keeps the existing station slice, menus, saves and input structure. It adds no districts or missions.

- **Shooting:** short, weapon-specific camera recoil with smooth recovery, brighter moving bullet traces, muzzle and impact flashes, and ejected casings. Camera recoil does not move the collision boom. Hits still resolve against the existing obstructed 3D ray; traces are visual feedback. The existing ammo counter and reload progress remain visible. Camera recoil and mobile vibration have separate settings; reduced-motion preference disables recoil initially.
- **Phone vibration:** supported mobile browsers receive short, rate-limited `navigator.vibrate` pulses after a shot. Missing/blocked vibration APIs are handled safely, and menus/blur cancel feedback. This browser API is not universally supported; a visible setting cannot guarantee physical vibration on every phone.
- **People:** Low/Medium/High start with 5/8/10 pedestrians, including at least three nearby station-forecourt walkers. A safe, directed forecourt loop and sidestepping prevent the observed head-on waiting deadlock. Existing actors move toward the player's area by recycling distant, out-of-view actors; pool limits remain ten people and three ambient vehicles.
- **Drivers:** moving ambient scooters now display a helmeted rider, and moving cars display a seated driver behind genuinely transparent windows. Parked, unoccupied vehicles stay empty.
- **Movement:** walking is 3.4 m/s, sprinting 8.4 m/s and aimed movement 2.6 m/s. Normalized diagonal movement, swept collision and existing stamina remain. Connected hip/knee/ankle and shoulder/elbow/hand poses replace disconnected swinging body parts. Gait follows actual distance travelled, eases to rest, and accumulates movement correctly when rendering faster than the simulation tick.
- **Allocation:** recoil/haptics add no timer or animation loop. Combat continues to use the fixed 40-slot effect pool; vehicle windows and effects use cached instanced materials. Rendered actor motion state is pruned when an actor leaves the view.

### v3.4 verification

`node tests/feedback-locomotion.mjs` checks population at three qualities and three seeds, safe forecourt routes, relocation without creating actor objects, movement speed/diagonals/thin walls, connected legs, stopped/high-refresh gait, haptic cancellation/unsupported APIs and bounded camera recoil. `node --experimental-vm-modules tests/city-scene.mjs` checks driver/rider counts, transparent vehicle windows, visible nearby people, feedback settings, shot/casing integration and bounded rendering resources alongside retained desktop/mobile input checks. Combat, handling, directions, inventory, collision, station geometry and one-hour populated simulation suites also pass. The populated simulation retains ten pedestrian objects and three traffic objects, with continued movement.

These checks use real Three.js scene/math with a mocked DOM/renderer. Actual browser WebGL appearance, physical touch/vibration/audio and sustained hardware GPU FPS remain unverified in this environment.

Reference consulted 2026-10-14: [MDN — Navigator.vibrate](https://developer.mozilla.org/en-US/docs/Web/API/Navigator/vibrate), covering browser support, prior user activation and cancelling vibration. Weapon strengths and movement speeds are original game-balance choices.

Export after source synchronization: `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.4.zip v3.4`.

## Version 3.3 — Playable third-person combat (previous)

The existing station block now supports actual attacks. The homepage, city menu, journey structure, districts, weather, save key and driving controls are retained. There are no new areas or missions. This is an original, compact GTA-inspired combat implementation; full police pursuit, cover traversal, ragdolls and multiplayer are not part of this release.

- **Desktop:** F to dismount a stopped vehicle; 1–6 to select a configured item; hold right mouse to aim; left mouse or J to attack; R to reload; B to assign any of the 25 existing inventory items. C still toggles pointer lock. Dragging with the middle mouse button lets you look without attacking. Move while reloading or selecting another weapon; changing weapons cancels the current reload without creating ammunition.
- **Mobile:** left stick moves, Aim toggles shoulder aiming, Attack fires while held and can be dragged to adjust the view, Reload reloads. The six quick slots remain visible in mobile mode. Independent pointer IDs support moving and firing at once; cancellation, blur, menus, vehicle changes and control-mode changes release held inputs.
- **Actual hits:** a 3D camera-centre ray chooses the aim point and a second ray from the muzzle resolves impact. Walls, columns, vehicle hulls and ground block shots; a clear camera view cannot bypass a blocked muzzle. Hits damage the nearest actor or vehicle. Guns use independent magazines, different cadence/range/damage, and shotguns use six pellets with distance falloff. Empty magazines auto-reload if reserve ammunition remains.
- **Melee:** fists, bat, knife, machete, crowbar and hammer use a wind-up, facing cone, reach and obstruction check. Melee damages only the closest reachable actor. Existing vehicles require dismounting before weapon use.
- **Feedback:** visible held weapons, arm poses, melee swings, reload poses, muzzle flashes, traces, impact flashes, hit/down markers, ammo counter and reload progress. Optional short synthesized action sounds reuse the existing sound setting. No new dynamic lights or downloaded weapon models are used.
- **Population and allocation:** civilians stagger, flee on their existing sidewalk graph and fall when health reaches zero. Downed actors never regenerate in front of the player; actors are recycled only after time and distance conditions. The existing ten-person/three-traffic pools remain bounded. A fixed 40-slot effect pool and cached instanced batches serve combat; effects do not cast shadows. Audio voices are capped at eight and disconnect on completion.

### v3.3 verification

`node tests/combat.mjs` checks 3D aiming, misses, nearest hits, thin-wall/low-cover occlusion, blocked muzzles, vehicle obstruction, melee timing/reach/facing, cadence at three time steps, automatic reload, moving reload, slot cancellation, all guns, saved ammunition, supplies, downed-actor recycling, aim camera collision and a 20-minute automatic-fire soak. `node --experimental-vm-modules tests/city-scene.mjs` additionally exercises mouse chords, simultaneous touch move/fire/drag, touch cancellation, mobile reload, pause release, every weapon model, 200 effect renders without batch/material growth, unchanged listeners and one animation loop. Retained handling, direction, inventory, collision, station geometry, one-hour stationary and one-hour populated simulations also pass.

These are real Three.js scene/math and simulation checks with a mocked DOM/renderer. Browser WebGL appearance, actual desktop/phone input and sound, and sustained hardware GPU FPS have not been measured in this environment. The managed Sites workflow does not provide the required browser QA capability here.

### Research references

Consulted 2026-10-14: [Rockstar GTA IV PC manual, controls on pages 6–7](https://media.rockstargames.com/rockstargames-newsite/img/manuals/en_us/GTAIV_PC_Manual_M01.pdf) for mouse aiming, attack, reload and weapon-selection conventions; [Rockstar GTAV PC settings guide](https://www.rockstargames.com/newswire/article/51974aa3a724o2/rockstar-game-tips-tailoring-your-settings-and-controls-in) for the official controls/settings reference; [Grand Theft Auto V game help](https://dlassets-ssl.xboxlive.com/public/content/4f0a3089-ba2c-4f3d-9e38-102a41cbd885/GameManual/bffef18e-3f19-4190-a9b1-75402359b13b/en-US/index.html) for third-person combat and camera conventions. Game balance, geometry, code and effects in this project are original.

Export this version after source synchronization: `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.3.zip v3.3`.

## Version 3.2 — Station quality pass (previous)

This release keeps the current homepage, menu layout, city-journey code, weather/day-night controls, save identity and input architecture. It concentrates on Taichung Station, the forecourt and approximately 360 metres of the first central-city street. No greenway, district-seven, Yizhong or Fengjia expansion is active.

- **A/D corrected in camera space:** this engine faces +Z, so screen-right from the chase camera is -X. Vehicle steering and camera-relative walking now use the correct handedness. `tests/screen-directions.mjs` projects movement through a real Three.js camera for left/right input, all three movement modes and four headings. Keyboard mapping and touch input share the corrected calculation.
- **Station:** red-brick facing panels, pale bands, arched fanlights, mullions, a portico with detailed columns and doors, contrasting curved clock gable, layered roofs, forecourt benches, platform edging, canopy, rails and sleepers. It remains resident at every quality setting, including from the far end of the street.
- **Roads:** one union-mesh asphalt surface avoids coplanar intersection overlap. Shared surface coordinates attach markings to the pavement. White lane dashes stop before the waiting area; stop bars, scooter boxes and crossings have explicit offsets and tests. Sidewalks are cut out around asphalt. Subtle normal/roughness maps, curb drains and reflective studs supplement the markings. Lane geometry uses right-hand traffic.
- **Building kit:** 6 apartment/body families, 4 commercial bodies, 5 arcade modules, varied windows, grilles, balconies, roof fittings, AC units, pipes, shopfronts and awnings. Twenty-eight fictional Chinese shop names are shared in one atlas. The slice currently composes 58 street houses and 284 street props; repeated geometry/materials remain instanced and cached.
- **Depth and lighting:** restrained warm signs, shops and selected apartment windows; no more than 4 dynamic street lights plus the existing vehicle spotlight. Lightweight background silhouettes and lighter fog extend the view without adding playable districts. Entities and props follow the sidewalk/pavement surface height.
- **Test population:** reusable pools of 10 pedestrians and 3 road vehicles. Targets are Low 5/1, Medium 8/2, High 10/3; the two original usable vehicles remain. Ambient traffic stays on the connected junction loop so it cannot strand itself at closed road ends. Pedestrian crossing nodes align with painted crossings and wait for signals.
- **Debug:** F3 or the existing settings panel's Debug button toggles a default-off overlay. It shows live FPS, draw calls, triangles, active actors/vehicles, loaded zones/chunks, position, current zone, camera state and GPU resource counts. Five reusable overlays show colliders, road nodes, traffic/NPC waypoints and chunk bounds. No production overlay appears unless explicitly enabled.

### v3.2 checks

Run `node tests/screen-directions.mjs`, `node tests/station-quality.mjs`, `node tests/station-world.mjs`, `node tests/station-core.mjs` and `node --experimental-vm-modules tests/city-scene.mjs`. Retained handling, inventory and collision suites are also relevant.

The populated one-hour simulation retained exactly 10 pedestrian objects and 3 traffic objects, plus 2 original vehicles. It sampled finite, collision-safe active poses and verified continuing pedestrian/vehicle movement. A separate approximately 19-minute moving control simulation covers walking, bike and car movement. Scene tests exercise hidden-page/BFCache return, fixed listener counts, 30 control-mode switches, 40 debug cycles, all quality settings, retained landmark visibility and texture/material reuse. Detached instances, sign/landmark geometries and debug overlays are released. Test console reports contain no application errors.

These checks use real geometry/math with a mocked DOM/renderer. Browser WebGL composition, physical mobile touch, actual browser console behavior and sustained GPU FPS on a desktop or phone have **not** been measured here. Visual quality scores and hardware FPS are not certified by these tests. Default Medium and Low's reduced shadows, pixel ratio, actor density, detail range and effects remain available for real-device tuning.

### Downloadable releases

Every completed edit must include a downloadable ZIP, as requested by the user. After source synchronization, run `python3 scripts/export-release.py /absolute/output/taichung-night-drive-v3.2.zip v3.2`. It exports tracked source, `dist/`, tests, local launchers and instructions, omitting Git internals, native hosting identity and runtime state. See `QUICKSTART.zh-Hant.md` for local use. Do not start preview infrastructure in a managed editing environment without the required browser capability.

## Version 3.1 — STATION BLOCK (previous)

This phase is limited to core stability and a station-area vertical slice. `main.mjs` uses `stationSlice.mjs`: one Taichung Station landmark, 40 modular street houses, four short streets including the first section of Taiwan Boulevard, and two initial usable vehicles. Other districts, traffic, pedestrians, combat and additional missions are inactive. Existing six-slot inventory, desktop and mobile modes, walking, sprinting, driving, weather and save controls remain available. Geography is compressed and is not a surveyed street reconstruction.

### Core changes

- Continuous wall checks and full vehicle footprints for safe exits; physical edge barriers; no routine teleport caused by the former inconsistent boundary margin.
- Camera obstruction includes thin walls and overhead arcade floors. It follows the interpolated player pose, retracts before geometry, extends smoothly and preserves the view during vehicle changes. Pointer spikes and invalid inputs are rejected or bounded.
- Vehicle steering keeps its speed-dependent limit and smoothing. Collisions with parked vehicles restore the immediately preceding pose rather than allowing hull overlap. Invalid velocity stops locally; invalid positions recover to the last valid pose.
- Loading resolves overlapping owned cars around the player without duplicating IDs. The new `taichung3d-station-v1` save key preserves the original city save and inventory. Invalid out-of-area positions migrate to the station; valid station saves restore position, vehicle, vehicle health and items.
- The animation loop is idempotent and cancellable. Hidden pages stop it, returning pages expose Resume, held inputs clear on interruption, and resuming resets the frame clock. Physical keyboard codes work with alternate keyboard layouts.

### Street and landmark work

The road layer has textured asphalt, double-yellow and white lines, direction arrows, stop lines, crosswalks, scooter waiting boxes, curb parking bays, tiled sidewalks, curbs, grates, signals and street signs. Sidewalk modules include lamps, trees, bins, utility boxes and parked scooters.

Six building families combine recessed shop fronts and walkable arcades with tile/brick/plaster/stone surfaces, balconies, grilles, roof parapets, tanks, metal rooftop additions, air conditioners and fictional Chinese signs. Details share geometries, texture maps and instanced material batches. The station has its own red-brick facade, pale horizontal bands, arched windows, portico, curved gable, clock, layered copper-colored roofs and rear canopy. Night lighting uses a restrained warm palette and emissive windows/signs with no more than four dynamic street lights.

Architectural reference: [Taichung Cultural Heritage Office — Taichung Station](https://www.tchac.taichung.gov.tw/building?pid=1&uid=33). The original procedural model interprets the reference; it is not an exact scan.

### Verification and limits

Run `node tests/station-core.mjs`, `node tests/station-world.mjs` and `node --experimental-vm-modules tests/city-scene.mjs`. Retained core and city suites also continue to pass.

- Eight core checks cover bounds, thin-wall exits, camera corners/ceilings, invalid-state recovery, isolated save migration, overlapping saved vehicles, one animation loop and a one-hour simulated stationary run.
- Active-world checks cover road clearance, initial spawns, station navigation, walkable arcades and outward-facing textured roof geometry. The walking/bike/car moving soak simulates 389 seconds each (about 19 minutes combined), covers more than 1.5 km per mode, and verifies finite states, collision clearance, bounded populations and no unintended recovery events. The scripted driving path limits speed for its turns; the separate handling suite covers vehicle speed caps.
- Real Three.js scene/DOM-contract integration covers menus, inventory, 30 desktop/mobile mode changes, blur, six hidden-page/back-cache cycles, fixed listener counts and a single pending animation frame. Repeated streaming across three quality settings disposes detached instance buffers and owned geometry. A mock console records no application errors during these tests.

These are logic and scene-construction tests with a mocked renderer/DOM. No browser/WebGL or physical-device QA is available in this environment. Rendered composition, real console behavior, GPU FPS over long sessions, audio, pointer lock and physical touch remain unverified. Passing simulations does not certify all eight visual/performance acceptance criteria. The ground is flat, collisions use simplified envelopes and interiors are closed. Stop expansion at this slice; traffic, NPCs, more of Taiwan Boulevard and other areas belong to a later phase.

## Version 3 — CITY REBUILD (previous, inactive city scope)

Version 3 introduced an exploration and driving update. The swept collision, walking, vehicle handling and inventory controllers remain in `simulation.mjs`; `CityGame` adapts them to the road network. Combat, gangs and police chases were suspended in this edition. Existing money, items, six slots and old city stamps were retained. Legacy saves remain untouched under their old key, while v3 progress used `taichung3d-v3`. This wider city configuration is retained in source for compatibility, but is not the active v3.1 world.

- Ten zone profiles, fifteen named roads, 52 graph segments and 104 directed traffic lanes. Eight original landmark models/areas: station, park, Yizhong, greenway, district seven, theater, maple garden and Fengjia. Geography is intentionally compressed.
- Modular street frontages, arcades, balconies, roof fittings, shop atlas, parked scooter props, trees, road markings, crossings, bus shelters and independently phased intersection signals. Buildings, vehicles and street details share geometry and instanced palettes.
- Low/medium/high quality settings control bounded chunk streaming, three detail tiers, population, pixel ratio, rain and shadows. Removed chunk instances and owned landmark geometry/materials are explicitly disposed.
- Bounded pools of 40 traffic agents and 76 pedestrian agents, with lower active targets per quality. Lane turns reserve junctions, cars yield at lights and to crossing people, pedestrians wait/walk/cross/idle/look at shops, distant agents update less often. Owned vehicles are preserved without duplicating traffic identities.
- Eight one-time exploration/story journeys with a simple route map, short landmark stories and city impression points. A city impression is a saved exploration stamp, not an exported screenshot. Synthesized zone ambience is opt-in; weather is clear, cloudy or light rain.
- Minimal gameplay HUD, pause menu, six-slot backpack and explicit desktop/mobile modes. Blur clears inputs and pauses safely; both the resume button and pause shortcut restore play. Mobile mode defaults to low quality.

### Source layout

| Directory | Responsibility |
| --- | --- |
| `dist/core/` | City state, fixed loop, input, versioned saves, synthesized audio |
| `dist/data/` | Zones, roads, landmarks, missions, shops, population settings |
| `dist/world/` | Layout, collision index, road graph, geometry/palette atlas, chunk and landmark streaming |
| `dist/player/` | Camera collision/smoothing and pooled entity rendering |
| `dist/vehicles/`, `dist/npc/` | Traffic and sidewalk state machines |
| `dist/environment/` | Bounded lights, day/night and weather |
| `dist/ui/` | HUD, menus and maps |

### v3 verification

Run `node tests/city-regression.mjs` and `node --experimental-vm-modules tests/city-scene.mjs`.

The new tests check lane clearance, traversable navigation to all eight landmarks, migration and corrupted-save fallback, repeated vehicle save/reload, one-time mission rewards, safe recovery, stationary exit, red-light stopping, a 12-minute simulated district tour, actual input/HUD handlers against the real HTML ID contract, repeated desktop/mobile switching, blur/pause/resume, a single animation loop, stable listener counts and repeated scene streaming/disposal. Scene tests use the real Three.js geometry/math implementation with a mocked renderer and DOM. They do not draw WebGL pixels. After two tours through all three quality settings, detached instances and owned landmark resources are released; the shared road, geometry and atlas remain live intentionally.

Legacy controller suites also remain available: `regression.mjs`, `bugfixes.mjs`, `inventory-police.mjs`, `handling-mobile.mjs` and `scene-smoke.mjs`. The last one uses the archived v2 HTML fixture and validates the retained legacy renderer; it is not a v3 browser test.

Browser QA is unavailable in this managed environment, so real GPU FPS, rendered composition, hardware touch, audio output, pointer lock and device-specific turning jitter remain unverified. The game uses a flat ground plane, simplified static collision envelopes and procedural low-poly models. There are no enterable interiors, detailed facial animation, recorded crowd voices or realtime planar/screen-space reflections. Wet pavement and water use roughness/specular lighting approximations. These limits must not be described as GTA-scale fidelity or a guarantee that every bug is eliminated.

## Version 2.1

- Independent fixed-step simulation, swept and oriented vehicle collision, line-of-sight and road routing.
- Motorcycle and automobile entry/exit, occupant visibility, stationary exit checks, repairable vehicle health.
- Traffic signals, vehicle yielding, pedestrian reactions and explicit distinction between causing a collision and being hit.
- Enemy field of view, last-known-position search, attack windup, one-target directional melee, firearm ammo/reloading.
- Five custom ground-response wanted tiers. No helicopter/SWAT simulation is claimed.
- Pickup/dropoff deliveries, deadlines, one-time rewards, failed-job recovery, map route guidance.
- Browser-local versioned saves with position, owned vehicles, health, weapons, wanted state, death sequence and jobs. Old landmark/money saves migrate forward.
- Mouse drag and optional pointer lock, mobile controls, shoulder aiming, camera wall clamp, sprint/jump, optional synthesized audio, quality settings.

## Validation

Run `node tests/regression.mjs` for 20 targeted regression cases.
Run `node --experimental-vm-modules tests/scene-smoke.mjs` for real Three.js scene construction and model integration with a mocked renderer/DOM.

The smoke test does **not** exercise browser WebGL drawing or validate rendered appearance, device touch behavior, pointer lock permissions, audio output, or real hardware performance. Browser QA was unavailable in the managed editing environment. Full GTA-scale assets, cinematic animation, realistic rigid-body deformation, interiors and multiplayer are outside this prototype.

## References

- Rockstar Games: https://www.youtube.com/watch?v=N-xHcvug3WI
- GTA V full gameplay walkthrough: https://www.youtube.com/watch?v=xv3wFGGeIsI
- Rockstar control guidance: https://www.rockstargames.com/newswire/article/51974aa3a724o2/rockstar-game-tips-tailoring-your-settings-and-controls-in
- Taichung specialties: https://travel.taichung.gov.tw/zh-tw/experience/souvenirs
- Taichung Theater architecture: https://www.npac-ntt.org/about/architecture/design

YouTube references were found via web search; video frames were not inspected. GTA references informed the feature brief, while fixes were based on inspection and regression tests of this project's own code. Models, gameplay rules and map are original procedural work. No Rockstar assets are included. Three.js license is in `dist/THREE-LICENSE.txt`.

## Version 2.2 — handling and mobile controls

City-scale gameplay limits: scooter 60 km/h, car 80 km/h, civilian cruise 32 km/h, gang bike 55 km/h, police pursuit 85 km/h. Separate acceleration, braking and reverse values; smoothed steering and bike lean. These are gameplay settings, not real-world vehicle specifications or legal speed limits.

Rendering interpolates the player pose between fixed simulation ticks. Camera obstruction ignores thin props, retracts safely near buildings and extends gradually. This addresses identified snapping sources; device-specific turning jitter still needs real browser confirmation.

Explicit phone/desktop selection on the welcome screen and in the header, persistent preference, analog touch joystick, independent pedals, multi-pointer ownership, reload button and portrait/landscape layouts. Mobile mode defaults to a lighter rendering preset. High-contrast opaque HUD surfaces have tested text ratios above 11:1 for the primary palette.

Run `node tests/handling-mobile.mjs` for speed, steering, joystick, camera damping and text-contrast checks. Scene smoke also checks mode selection persistence and joystick cancellation. Actual mobile touch, responsive rendering and GPU behavior remain unverified without a browser QA environment.

## Version 2.3 — inventory and police behavior

Adds a configurable six-slot hotbar operated by 1–6 or touch, plus a backpack containing 25 firearms, melee weapons, healing items, armor, stamina supplies and ammunition. Firearms keep separate magazine/reserve values; item stacks, armor, slots and selection persist in the browser save. Players can continue moving while reloading and may switch items to cancel a reload.

Walking, sprinting and aiming movement are faster. Police pursuit cars are limited to 65 km/h and must stop and dismount before an officer can pursue or attack on foot; police agents are not part of the collision-damage vehicle pool. Gang motorcycles are limited to 45 km/h.

Run `node tests/inventory-police.mjs` for item count, six-slot switching, independent magazines, moving reload, healing, persistence, police dismount and speed rules.

## Version 2.3.1 — bug fixes

Corrected keyboard and joystick horizontal direction, Shift+number hotkeys, stable hotbar DOM, backpack assignment during reload, modal pause/resume, held mobile firing and aim reset. Reselecting the current gun no longer cancels its reload. Empty supply slots and legacy selected weapons now survive save migration. Invalid item identifiers and null vehicle records are ignored. Broken vehicles retain zero health across reloads and remain visible, enterable and repairable. Death cancels pending combat actions; stamina exhaustion uses a recovery threshold to avoid frame-to-frame speed oscillation.

Police cars now brake for people, preserve their parked model after dismounting, and do not damage the player on contact. Officers spawn beside the parked car, route on foot and cannot complete an attack while stunned. Vehicle agents accelerate and turn progressively instead of instantly changing speed. Removed actor geometries are disposed to avoid accumulating GPU allocations.

Run `node tests/bugfixes.mjs` for the new targeted regressions. Scene smoke additionally exercises event handlers for keyboard direction, Shift hotkeys, backpack pause/resume, hotbar identity, touch fire cancellation and police model separation. Real browser/WebGL and physical-device QA remain unavailable; these checks do not establish pixel appearance or device performance.
