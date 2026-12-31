# Kurukkanmoola X | Innova Crysta-inspired seven-seat MPV
The Blender file contains the high-detail model, hidden wireframe proxies and a studio. The three visual GLBs contain only the vehicle. Each file carries its own material data and KM 01 DG 8152 registration. The separate collision file has four box proxies for a compound chassis and four wheel cylinders. Blender uses metres, +X forward and Z up. GLB uses +X forward, +Y up, +Z right. The root is on the road under the centre of the body. Axle positions are +1.375 and −1.375 m. Wheel radius is 0.344 m.

## Three.js
Serve this directory over HTTP with three and three/addons/ resolved by a bundler or import map. Use a studio environment or sky reflection map for clearcoat and glass. Keep the files beside InnovaX.mjs.

```js
import {loadInnova} from './InnovaX.mjs'
const car = await loadInnova({mobile:false, collision:true})
scene.add(car.group)
car.setState({distance:3.2,steer:0.15,brake:0.45,lights:true,doors:{Front_R:0.7}})
// On removal
// car.dispose()
```

Pass the full state each frame. Distance is signed cumulative travel in metres. Steer is the road wheel angle in radians, positive right, clamped to ±0.46. Door keys are Front_R, Front_L, Rear_R, Rear_L. Door, brake and throttle inputs are fractions from zero to one. Boolean left and right are the instantaneous blink states. The indicators, headlights and brake lights use emissive materials. Add world illumination separately. The instrument faces are static maps.

Desktop loads LOD0, LOD1 and LOD2 with nominal changes at 12 and 32 m. Mobile skips LOD0 and switches at 16 m. Hysteresis is 12%. Tune the ranges to camera FOV and device. LOD2 uses opaque tinted glass, simplified trim, baked vertex colours and a simplified static cabin. For crowds, share resources between cars and instance distant traffic.

The controller exposes car.colliders as an unrendered scene when requested. Build physics shapes from the named COL_ meshes in their local transforms. Use COL_Base, COL_Cabin, COL_Screen and COL_Rear for the body. Use the wheel centres for the suspension or raycast wheels. Drive the group transform from the game. Collision response, suspension, network sync and vehicle dynamics belong to the game engine.

## Verification scope
[Innova/Validation.json](Innova/Validation.json) records glTF validation and headless Chrome software-WebGL tests. Desktop and Mobile are LOD policies at camera positions near 6, 21 and 48 m. Counts are per vehicle, with no shadow passes. These are not device frame rates. The audit files list non-manifold edges and zero-area faces per Blender mesh before export. Mesh islands form assembled components. Mounts, seals, axle joints and trim have intentional contact or overlap. The checks do not guarantee interference-free motion in every pose. Fit and dimensions are modelled estimates from Toyota India reference images. The supplied front and rear Crysta views informed the revised exterior. The earlier Innova side photograph informed the stance. Interior previews show the retained cabin from the previous build. Studio lighting uses Poly Haven Studio Small 08.
