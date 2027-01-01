# Wildlife

Use M to select Forest Trail. Look on both sides of the road near the waypoint. Spotted deer start running at 18 metres, goats at 11 metres and wild boar at 9 metres. Animals resume walking or grazing after you back off. Approach on foot for the clearest view.

At Kurukkanmoola Backwaters, follow the island shore or take a boat along it. Crocodiles swim offshore around the islands. They are passive and do not damage the player.

## Models and motion

The game simulates wildlife locally for each player. The 22 animals in assets/models/fauna.glb have weighted skeletons, vertex pigment, UVs and paired color and normal maps. The browser uses shared meshes and textures with independent skeletons. The game drives the bones in src/systems/animal-models.js from movement, terrain slope and behavior. The GLB contains the bind poses. It has no standalone animation clips.

Open /wildlife.html on the game server for a motion viewer. Drag to rotate, scroll to zoom, and pick a behavior in the lower menu. Each animal is framed independently.

## Blender 4.3

Open art/wildlife/Kerala.blend. Press Space to play. Select the armature by species in the Outliner. In the Dope Sheet, switch to Action Editor and choose an action with that species prefix. There are 55 editable actions across 22 armatures, sampled at 24 fps. For example, the elephant has walk, graze, drink and bathe actions.

Material Preview shows the packed surface maps. In Cycles, the Render strands modifier adds tapered hairs to 15 mammals. Its viewport switch is off to keep animation editing responsive. Switch it on for a selected coat to inspect the strands. The game uses directionally textured fur instead of the dense Blender curves. The models use procedural patterns and simplified anatomy. Some paws may slide or clip on uneven ground.

The camera is set up for the tiger. Isolate it before rendering a portrait if another animal enters the frame. The separate Tiger-brush-study.blend is an unfinished sculpt study. It is not loaded by the game.

## More places to look

- Visit the paddy fields for buffalo, cattle and chickens. Visit the estate for goats, cattle and chickens.
- Look around the Churuli hills for tahr, sambar, gaur, elephant and leopard. The mountain leopard avoids the player.
- Watch for lion-tailed macaques and Malabar giant squirrels on the forest floor near the trail.
- Look for swimming otters and flying kingfishers offshore around the backwater islands.
- Dogs roam near bus stops. Egrets, kites and crows follow the existing flock routes.

## Forest predators and elephant watching

Tigers notice players on foot within 19 m and bears within 13 m. Move away when the warning appears. Strikes require close range and have a short wind-up. A tiger takes 24 HP and a bear 30 HP. Enter a vehicle or get beyond pursuit range to escape. Zero health triggers the existing town recovery.

Press M and scroll to Elephants · Western River or Elephants · Kurinji River. These waypoints lead to grazing areas. Wait by the bank to see an elephant walk into the shallows. Each animal alternates between drinking and bathing and spends 55–125 seconds grazing between visits. Elephants are peaceful.
