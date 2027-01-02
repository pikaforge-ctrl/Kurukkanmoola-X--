# Walk-in dining

Restaurants and hotels use a rear kitchen with a tiled stove line, dosa griddle, curry pot, extractor, prep board, tap, sink and spice storage. Walk around the serving counter on the right. Single-bay cafes use a short counter with a side gap. The equipment is decorative. Aim at the order tray and use E to pick up food and R to pay. Standalone tea shops use the existing tea menu at the counter during opening hours. Hotel guest services remain at the central exterior entrance.

## Rebuild

Run the following from an empty output folder with Blender 4.3.2. The script creates dining.blend, two previews and dining-mesh.js in the working directory.

    blender -b --factory-startup --python-exit-code 1 -P /path/to/tools/dining/build.py

Copy the resulting dining-mesh.js to src/systems. Geometry is indexed in millimetres with per-face colours. The game shares geometries across units. Edit the Python generator to persist changes across rebuilds.

## Checks

32 synthetic tests covered eight layouts at four angles, including continuous paths from the street to the counter, kitchen entry and return, side walls, vehicle exclusion and shop activation. Used Three.js r180 with simulated terrain, textures, people, DOM and checkout. Verify actual payments, multiplayer, terrain transitions and performance in the running world.
