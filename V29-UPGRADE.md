# Kurukkanmoola X V29

## Playing

- The loading screen names the current stage. After 35 seconds without a new stage it offers a reload. Loading continues unless you choose to reload.
- Automatic graphics starts on Low. Eligible desktops can move to Balanced after six strong samples at full scale. Three slow samples switch back to Low. Touch and low-power devices stay on Low in automatic mode. Choosing a preset disables automatic tier changes. Manual presets, including Real World RAW, retain adaptive resolution.
- Low uses the sky reflection and skips the extra mirrored scene pass. The ground material now receives the wear values calculated for every terrain vertex.
- Open Pause and select **Unstick nearby** outdoors on foot or in a stopped road vehicle. The game searches up to 12 metres away for a clear landing at a similar elevation. A failed search leaves you in place. Use **Return to town entrance** for a full reset. Racing, passengers, planes, boats and interior travel have separate movement rules.
- Hover over the FPS readout for the 95th percentile frame time over the last 180 active frames, total frames of 100 ms or more, draw calls, triangles, geometry and texture counts, scale and skipped simulation time. With `?debug`, inspect `window.__PERUNNA__.frameStats()` in the console.
- A graphics context loss during play stops rendering and offers a reload. Reloading starts a new session and can lose unsaved progress.

## Implementation and verification

The simulation keeps its 60 Hz fixed step and 30 Hz actors. It runs at most six physics steps after a stall and drops excess time. Sustained rendering below 10 FPS can therefore slow simulated time. Nearby collision candidates refresh on demand. Distant passengers, external NPC animations and static vegetation visibility checks do less work while AI routes and wind keep updating.

The builders yield between small groups of rows. Terrain and water retain synchronous entry points for tools. Optional animal rigs load on first use, and optional character and vehicle replacements start after the initial render. East scenery downloads keep three segments in flight and copy into one output buffer. Multiplayer presence requests share one in-flight slot across normal driving and racing.

### Local CPU measurements

Median of three alternating runs of V28 and V29 using Node 24, the repository's Three.js build, a stub canvas, an empty terrain collider list and the actual world height and water functions. A 1 ms interval sampled event-loop gaps during each build, including the final interval to completion. The numbers report the median of each run's largest gap and its total build time.

| Builder | V28 longest gap | V29 longest gap | V28 total | V29 total |
| --- | ---: | ---: | ---: | ---: |
| Terrain | 4,132 ms | 38 ms | 4,132 ms | 3,476 ms |
| Water | 977 ms | 19 ms | 977 ms | 1,088 ms |

The runs produced 408 terrain meshes with 1,274,880 triangles and 211 water meshes with 333,746 triangles. Water took longer overall in the median run. These isolated measurements exclude network, full town construction, shader compilation and GPU rendering. Actual browser loading time, FPS, device memory and multiplayer latency still require a live session.

Run `npm run check` and `node --import ./tests/support/three-loader.mjs --test tests/v29.test.mjs`. For a browser check, enter town, visit the reservoir on Low, switch to RAW, drive and brake, test recovery near a wall, then pause, resume and rotate a touch device. Check the FPS readout and take separate measurements for each device.
