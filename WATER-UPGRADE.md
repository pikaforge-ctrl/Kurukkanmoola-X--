# Water upgrade: stage 1

## Works now
- Shared water model (level, depth, waves, current, type) used by the wave shader and by physics.
- Gerstner waves on lakes, backwaters, sea and rivers; stronger in cloud and rain.
- Wading, surface swimming, diving, underwater swimming, 30 s of air, drowning and recovery.
- Underwater view: colour absorption, fog, distortion, caustics, light rays, muffled ambience (Low quality: tint only).
- Riverbed plants, rocks and logs, fish schools that avoid the player, splashes, wakes and bubbles.
- The 8 existing boats: board (E), throttle and steering with inertia, four-point buoyancy, grounding, current drift, leave or jump out.
- Boat positions are shared between players (client-reported, not server-validated).

## Controls
W A S D move · Shift faster · Space up · X or C dive · E board/leave boat

## Files
New: src/systems/water-manager.js, swim.js, boat-physics.js, aquatics.js, underwater.js, tests/aquatics.test.mjs
Changed: src/game.js, src/systems/water.js, server.mjs
(The earlier waterfall work added src/systems/waterfall.js and changed realism.js, world.js, world-layout.js.)

## Measurements
- Tests: 110 pass, 0 fail (with @libsql/client installed).
- CPU: about 2.4 µs per water sample, 0.03 ms per driven-boat step.
- Frame rate on real hardware: not measured. Testing used a software renderer (about 2 to 5 FPS).

## Known limitations
- No swim animation: the walk/run animation is tilted forward.
- Other players see a swimmer's position but not a swimming pose.
- No touch controls for swimming or boats.
- Boats have no hull collision with each other, jetties or bridge pillars.
- Jetty decks have no floor or ladder; exit onto land.
- Every water body shares the same code, but only backwaters, the reservoir shore and Kurinji Falls were looked at.

## Remaining from the brief
Boat types and houseboat interiors, passengers and NPC aquatic behaviour, water jobs/missions/collectibles, caves and sunken boats,
rain ripples and flooding, spatial water sounds, Ultra preset, refraction and depth absorption from above, vehicle submersion, wet clothing.
