# Kurukkanmoola X V28 — Graphics, Physics & Performance

Version: `28.0.0`. This upgrade preserves the existing world, missions, vehicles, NPCs, hospital, metro, and multiplayer protocols.

## Changes

- **60 Hz simulation:** player, road vehicles, aircraft, swimming, and boats move on a fixed timestep; NPC/traffic/economy actors tick at 30 Hz. Rendering, camera interpolation and the UI run independently. Delays above 250 ms are deliberately dropped instead of forcing unbounded catch-up after a stall or tab switch.
- **Road handling:** ordinary vehicles now sample four oriented wheel contacts using existing pavement, bridge and terrain heights; spring-damped chassis pitch/roll, acceleration weight transfer, road/wet/loose-surface grip, glancing-impact response and actual distance-driven wheel animation. Motorsport keeps its dedicated vehicle dynamics.
- **Water:** boat hull overlap uses oriented footprints, searches for clear moorings, rejects further overlap with remote boats and rebounds on contact. Buoyancy samples the same water clock as swimming and the surface shader. Wakes are bounded and tyre spray/dust is pooled.
- **Camera:** analytic swept-volume approximation against oriented collision boxes detects thin walls that the old marching ray could miss. Chase camera also checks the interpolated boom and nearby tree trunks.
- **Monsoon:** dielectric asphalt film, gradually appearing and drying world-space puddle masks with animated roughness ripples, wet/dry traction, and rain/dust tyre effects. Previous terrain, road, and material shader hooks are preserved.
- **Performance:** one sustained-FPS render-scale controller across presets, static architecture culling refreshes only when needed, local collision candidates are filtered once per movement tick, and nearest-road checks are deferred until water is relevant. The FPS HUD tooltip includes renderer draw calls, triangles, and current scale.
- **Graphics:** higher default anisotropy for PBR maps and temporal-history reset on camera jumps. Existing quality presets, the newer Real World RAW natural-lighting preset and time-of-day slider, and Three.js r180/WebGL 2 are retained.

## Validation

Run `npm test` and `npm run check` on a complete checkout. The V28 tests in `tests/v28.test.mjs` verify clock rates, suspension, traction, contact speed, exact collision rays, boat hull separation, render budgets, shader hooks, and integration paths. The earlier physics, aquatics, high-range, startup, racing fleet, camera, V27.1 and RAW lighting regression tests were selected for this change. The merged code passed **104 selected automated tests** under Node 24 with the repository's vendored Three.js build. The changed JavaScript modules passed syntax checks. The WebGL browser smoke check could not run because the local Chromium binary was unavailable.

## Limits

This is an incremental custom-physics overhaul, not a Rapier/rigid-body engine migration. Suspension uses four height samples rather than full rigid-body wheel joints; boat collisions are conservative hull contacts rather than multi-body momentum transfer. Ragdolls, destructible structures, actual hardware ray tracing, WebGPU migration and full asset streaming are not included. GPU shader compilation, full browser playtesting, and real-world hardware FPS measurements still require a complete runtime with WebGL. The prior assets are unchanged.
