// A story route built from locations and actions the game already supports.
// Landmark objectives reuse saved discovery progress; work objectives track
// only actions completed after that mission becomes active.
export const missions = [
  {
    id: 'town-welcome',
    title: 'A Welcome in Town',
    brief: 'A monsoon washed away the signs for Kurukkanmoola’s evening festival route. Check the town’s welcome stops.',
    reward: 120,
    objectives: [
      { kind: 'landmark', target: 'Kurukkanmoola Town Center', label: 'Visit the central roundabout' },
      { kind: 'landmark', target: 'Hotel Aryaas', label: 'Check Hotel Aryaas' },
      { kind: 'landmark', target: 'Padma Cafe Kurukkanmoola', label: 'Find Padma Cafe' },
      { kind: 'landmark', target: 'Calicut Chef Restaurant', label: 'Check the town restaurant' }
    ]
  },
  {
    id: 'market-shift',
    title: 'Keep the Market Moving',
    brief: 'The market is busy before the festival. Take a counter shift and help one customer.',
    reward: 180,
    objectives: [
      { kind: 'event', event: 'served', count: 1, label: 'Serve one customer at a counter job' }
    ]
  },
  {
    id: 'first-fare',
    title: 'The First Fare',
    brief: 'The evening route needs a driver. Pick up a passenger and finish a taxi or bus fare.',
    reward: 250,
    objectives: [
      { kind: 'event', event: 'fare', count: 1, label: 'Complete one taxi or bus fare' }
    ]
  },
  {
    id: 'tea-country',
    title: 'Tea Above Town',
    brief: 'Check that visitors can follow the mountain road through the tea country and its viewpoints.',
    reward: 320,
    objectives: [
      { kind: 'landmark', target: 'Tea Plantations', label: 'Reach the tea plantations' },
      { kind: 'landmark', target: 'Churuli Scenic Hill Station', label: 'Visit Churuli hill station' },
      { kind: 'landmark', target: 'Churuli View Point', label: 'Check the Churuli viewpoint' },
      { kind: 'landmark', target: 'Kannadikal Hills', label: 'Reach Kannadikal Hills' }
    ]
  },
  {
    id: 'reservoir-loop',
    title: 'The Reservoir Loop',
    brief: 'The eastern road is ready for visitors. Check the dam approach and the nearby park.',
    reward: 220,
    objectives: [
      { kind: 'landmark', target: 'Kannadikal Dam', label: 'Visit Kannadikal Dam' },
      { kind: 'landmark', target: 'Eco Park', label: 'Check the Eco Park' }
    ]
  },
  {
    id: 'campus-courtyards',
    title: 'Campus and Courtyards',
    brief: 'Reconnect the campus and the town’s cultural stops for the festival visitors.',
    reward: 280,
    objectives: [
      { kind: 'landmark', target: 'N.S.S. Hindu College', label: 'Visit the college campus' },
      { kind: 'landmark', target: 'Sree Subrahmanya Swami Temple', label: 'Visit Sree Subrahmanya Swami Temple' },
      { kind: 'landmark', target: 'Vellat Bhagavathy Temple', label: 'Visit Vellat Bhagavathy Temple' },
      { kind: 'landmark', target: 'Sree Valsantha Santhimangalam', label: 'Visit Sree Valsantha Santhimangalam' }
    ]
  },
  {
    id: 'riverside-stays',
    title: 'A Stay by the Water',
    brief: 'Two riverside stays want their route signs checked before guests arrive.',
    reward: 200,
    objectives: [
      { kind: 'landmark', target: 'Contour Backwaters', label: 'Visit Contour Backwaters' },
      { kind: 'landmark', target: 'Greenview Mini Resort', label: 'Check Greenview Mini Resort' }
    ]
  },
  {
    id: 'last-light',
    title: 'Last Light at the Shore',
    brief: 'Test the southern evening route from the sunset lookout to the backwater islands.',
    reward: 220,
    objectives: [
      { kind: 'landmark', target: 'Sunset View Point', label: 'Reach Sunset View Point' },
      { kind: 'landmark', target: 'Kurukkanmoola Backwaters', label: 'Visit Kurukkanmoola Backwaters' }
    ]
  },
  {
    id: 'forest-road',
    title: 'The Forest Road',
    brief: 'Check the western trail and the waterfall stop beyond the forest.',
    reward: 300,
    objectives: [
      { kind: 'landmark', target: 'Forest Trail', label: 'Find the Forest Trail' },
      { kind: 'landmark', target: 'Kurinji Falls', label: 'Reach Kurinji Falls' }
    ]
  },
  {
    id: 'harvest-route',
    title: 'The Harvest Route',
    brief: 'One last stop links the festival route to the farms. Check the paddy fields and the town route is ready.',
    reward: 200,
    objectives: [
      { kind: 'landmark', target: 'Paddy Fields', label: 'Visit the paddy fields' }
    ]
  }
];
