# V25 — Night lighting: Kerala electric posts, yellow street lights, lit houses and buildings

Everything is generated at load time like the rest of the world (no new art files). The whole town now lights itself at dusk and switches off at dawn, driven by the
existing day/night clock - there is nothing to toggle.

## What you see at night
- **Kerala electric posts (KSEB style)** carry the street lights: tapered concrete pole, cross-arm with three insulators, pole-mounted transformer, and a steel bracket that
  reaches out over the road with a **yellow sodium-vapour cobra-head luminaire**. Poles in town get a light (every pole in the core, ~3 of 4 elsewhere, none where a steel lamp post
  already stands within 13 m). The steel lamp posts and the median double-arm lamps use the same yellow fixture.
- **Automatic switch-on, one lamp after another.** Each fixture has its own threshold on the dusk ramp, so lamps come on in a ragged, natural order from about **17:00** and
  are all on by about **18:00**; at dawn they go off between about **06:10 and 07:00**. Windows, shop signs and hoardings ramp up with the same clock.
- **Realistic light, three layers**
  1. *Real per-pixel light* from the 3-8 street lamps nearest the camera (quality low/medium/high = 3/6/8). Roads, pavements, walls, trees, cars and people are lit with warm
     yellow inverse-square light, so a wall next to a lamp is bright and the next one down the street is not. In rain the wet road picks up specular lamp reflections for free.
  2. *Ground light pools + glow halos* for every other lamp (one draw call per 320 m cell, night only). Pools and the real light cross-fade between 13 m and 21 m, so there is no seam
     and no double brightness. Far lamps show as warm points with a soft glow, like real night streets.
  3. *Emissive yellow lenses* on every fixture.
- **In front of houses:** porch bulb under the balcony / veranda (villas, traditional Kerala houses), hooded wall bulb beside the door (huts), a lantern on **each compound-gate
  pillar**, each with a warm pool on the ground in front.
- **In front of buildings:** a tube light under every shop awning (or above the shutter) - about 1 shop in 5 is shut and dark -, floodlights on hotels and colleges, tubes under the
  supermarket canopy plus four car-park masts, bright white canopy lights at petrol stations, a bulb in each tea shop and stall, tube lights in bus shelters and three masts at the bus stand,
  saffron lamps at temple gates and in front of the shrine, white post lamps at churches and mosques (green lights on the minarets).
- **Inside:** lit windows are now far more common (houses ~55%, shops ~40%, hotels ~65%; they were 30%) and the room glows from a warm centre. About half of them also get a soft
  glow sprite so they look like light, not paint. By day a "lit" window is just glass with a faint curtain tint - no more yellow windows in the afternoon sun.
  The **tea-shop interior** has its own tube lights and a bulb over the counter, always on.

## Where the code is
- `src/systems/night-lights.js` - registry (`LightRegistry`), global shader patch (`patchLampChunks`), glow sprites, `LightField` (selects the nearest lamps each frame, runs the dusk ramp).
- `src/systems/lamp-fixtures.js` - fixture geometry (cobra head, tube bar, wall bulb, hanging bulb, lantern, floodlight, mast, lamp post).
- `src/systems/building-lights.js` - wraps the building builders so every building lights itself when it is placed; per-type lit-window percentages (`LIT_CHANCE`).
- `src/systems/roadside.js` - Kerala pole + bracket + luminaire, steel and median lamps. `src/systems/town.js` - gate-pillar lanterns.
- `src/kit/assets.js` - new `lamp` / `lampOn` materials. `src/kit/tex-facade.js` - lit-window tile. `src/systems/atmosphere.js` - the four old point lights are gone; it drives the field.
- Tests: `tests/night-lights.test.mjs` (36 tests in total pass: `npm test`).

## Tuning (all in one place each)
| What | Where |
|---|---|
| Lamp colour (golden yellow) | `SODIUM` in `night-lights.js` (`[1, .70, .24]`); warmer/whiter: raise the 2nd/3rd value |
| Street lamp strength, reach, pool size, halo | defaults of `LightRegistry.street()`: `I` 420 cd, `R` 26 m, `pool` 10.5 m, `poolA` .8, `halo` 1.15 m |
| How many real lights near you | `quality` mapping in `LightField.update()` (3 / 6 / 8, max `MAX_DYN` = 8) |
| Hand-over distance between real light and pools | `HAND0` / `HAND1` (13 m / 21 m) |
| Share of poles with a light | `roadside.js`: `L.rnd() < (coreAt(x, z) ? 1 : .75)` |
| Lit-window percentage per building type | `LIT_CHANCE` in `building-lights.js` |

## Performance
- Daytime: the shader loop is skipped (one uniform test), no sprite meshes are drawn - same cost as V24.1.
- Night: the 4 permanent `PointLight`s are removed (they cost every material even when dark); the nearest-lamp loop replaces them. Glow sprites and pools are batched per 320 m cell
  and only drawn within 560 m (window glows 190 m). About 6,300 lights + 5,500 window glows in the whole town.
