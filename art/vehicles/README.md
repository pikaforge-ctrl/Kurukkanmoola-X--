# Kurukkanmoola X vehicle library

![Six redesigned vehicles](preview.jpg)

[Runtime assets](../../assets/vehicles/fleet/) · [20-slot catalog](../../assets/vehicles/fleet/fleet.json)

The catalog lists detailed models first, then lighter variants. Paths are relative to the catalog. Load only the models needed for a scene. The game still uses its existing vehicle selection and spawning rules.

## Editing

Fleet-base.blend preserves the assembled 20-vehicle scene, including the passenger auto and the 13 vehicles awaiting redesign. For slots 02, 03 and 04 the standalone files supersede the versions in that scene. Save future edits to the corresponding slot and update the catalog when changing filenames.

| Slot | Source | Notes |
| --- | --- | --- |
| 01 | [Swift](Swift.blend) | Detailed and traffic exports |
| 02 | [City](City.blend) | KM 07 CT 3398 |
| 03 | [Creta](CretaX.blend) | Sculpted bonnet, [integration](Creta.md) |
| 04 | [Innova](InnovaX.blend) | Curved profile, seven seats, [integration](Innova.md) |
| 07 | [KSRTC](KSRTC.blend) | Fast Passenger |
| 08 | [Malabar](Malabar.blend) | Green private bus |
| 16 | [Fleet base](Fleet-base.blend) | Passenger auto |

The base notes describe the original scene. The Creta and Innova folders contain validation snapshots for the newer models. The loader modules require Three.js. Use the collision assets only for physics. Models face +X and the game expects -Z, so rotate the parent by +90 degrees around Y when adding these GLBs to traffic.
