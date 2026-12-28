# Night Route missions

## Story

A monsoon washed away the signs for Kurukkanmoola’s evening festival route. The player helps reconnect the town by checking visitor stops, taking a shop shift, driving a fare, and exploring the routes out to the hills, dam, temples, forest and backwaters.

The route uses the game’s existing open-world controls and systems. There is no combat or countdown: players can explore at their own pace, choose a vehicle, and use the map to set a waypoint. Missions work like optional jobs: accept one, complete it for a rupee bonus, then decide whether to take the next.

## Mission list

| # | Mission | Objectives | Bonus |
|---|---|---|---:|
| 1 | A Welcome in Town | Visit Kurukkanmoola Town Center, Hotel Aryaas, Padma Cafe and Calicut Chef Restaurant. | ₹120 |
| 2 | Keep the Market Moving | Serve one customer at any counter job. | ₹180 |
| 3 | The First Fare | Complete one taxi or bus fare from pickup to drop-off. | ₹250 |
| 4 | Tea Above Town | Visit Tea Plantations, Churuli Scenic Hill Station, Churuli View Point and Kannadikal Hills. | ₹320 |
| 5 | The Reservoir Loop | Visit Kannadikal Dam and Eco Park. | ₹220 |
| 6 | Campus and Courtyards | Visit N.S.S. Hindu College and the three temple landmarks. | ₹280 |
| 7 | A Stay by the Water | Visit Contour Backwaters and Greenview Mini Resort. | ₹200 |
| 8 | Last Light at the Shore | Reach Sunset View Point and Kurukkanmoola Backwaters. | ₹220 |
| 9 | The Forest Road | Find Forest Trail and reach Kurinji Falls. | ₹300 |
| 10 | The Harvest Route | Visit Paddy Fields. | ₹200 |

## How to play

- Walk to the Mission Board near the starting area and press **F** to accept the next contract. Press **F** at the board again to clock out; progress is saved so you can resume later.
- The active mission and its next step appear in the upper-left card. Only an accepted mission tracks objectives or pays its bonus.
- The gold waypoint follows the current objective. Press **M** to temporarily choose another landmark.
- Reach the marked landmark while its contract is active to check it off. Free exploration still records discoveries on the map, but does not complete a mission contract.
- At a counter job, walk up and press **F** to clock in. Wait for a customer, then press **F** again to serve them.
- At the taxi stand or bus depot, press **F** to clock in, enter a compatible vehicle with **E**, and drive to the pickup and drop-off rings.
- Mission bonuses are added to the existing rupee balance. Completed missions and accepted contract progress save in browser storage.

## Content and implementation

Mission copy and objectives are in `src/missions.js`. The game tracks landmark visits, customer service and completed fares in `src/game.js`, and displays the route in the existing mission HUD. The route uses current landmarks and job loops; it does not require new world assets.
