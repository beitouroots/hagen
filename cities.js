/* CITIES: everything that makes one map different from another. To add a city, add a block here.
   edge: true means no guardrails, so swiping past the outside lane makes him fall off.
   Each city has 4 zones plus a boss zone. "stops" are famous places partway through a zone.
   micro.type: ramp (backflips), fall (catch things), catch (pass the ball), goal (field goals). */
const CITIES = {
  sf: {
    name: 'San Francisco',
    boss: { name: 'Captain Clawbot', short: 'Clawbot', body: 'crab', arms: ['clawL', 'clawR'], at: [3.5, 3.1, .8] },
    what: { cablecar: 'A cable car', foodtruck: 'A food truck', boatT: 'A runaway boat' },
    zones: [
      { name: 'Victorian Hills', tip: 'Swipe to steer. Tap Shoot!', sky: ['#2f9df2', '#c9ecff'], seg: 'seg0', side: ['house0', 'house1', 'house2', 'house3', 'house4', 'house5'], extra: ['lamp'], far: 'city', tall: 'cablecar', drive: 5, hill: .0011, low: ['barricade', 'crates'], micro: { type: 'ramp', name: 'Backflip bonanza', tip: 'Hit every ramp!', goal: ['flip', 'flips'] } },
      { name: 'Mission District', tip: 'Grab every coin!', sky: ['#29a8e0', '#ffe9bd'], seg: 'seg1', side: ['shop0', 'shop1', 'shop2', 'shop3'], extra: ['palm'], far: 'warmcity', tall: 'foodtruck', hill: .0005, low: ['crates', 'barricade'], micro: { type: 'fall', model: 'coin', name: 'Coin rain', tip: 'Catch coins, dodge broccoli!', goal: ['coin', 'coins'] } },
      { name: "Fisherman's Wharf", tip: 'No guardrails. Don\'t fall off!', edge: true, sky: ['#3a8fe0', '#d5f3fb'], seg: 'seg2', side: ['wharfA', 'boatA', 'float', 'wharfB', 'boatB', 'float'], extra: ['gull'], far: 'city', tall: 'boatT', low: ['barrels', 'crates'], micro: { type: 'catch', model: 'sealion', name: 'Sea lion catch', tip: 'Line up and pass the ball!', goal: ['catch', 'catches'] } },
      { name: 'Golden Gate Bridge', tip: 'Swipe down to turbo smash', sky: ['#5fa6d8', '#f4e6d8'], seg: 'seg3', side: ['sailb', null, null], extra: ['gull', null], far: 'headlands', tall: 'cablecar', drive: 5, straight: true, arch: 'tower', low: ['barricade', 'barrels'], micro: { type: 'goal', name: 'Field goal frenzy', tip: 'Kick it through the posts!', goal: ['goal', 'goals'] } },
      { sky: ['#5b3fa0', '#ff9d6e'], seg: 'seg4', side: ['sailb', null, null], extra: ['gull', null], far: 'headlands', straight: true, arch: 'tower' }
    ],
    stops: [
      { name: 'Lombard Street', tip: 'Hang on, it is crooked!', seg: 'seg5', side: ['house0', 'house3', 'house1', 'house5'], extra: [null], crooked: true },
      { name: 'Chinatown', tip: 'Drive through the Dragon Gate', seg: 'seg6', side: ['china0', 'china1', 'china2'], extra: ['lamp', null], over: 'lanterns', first: 'gate' },
      { name: 'Alcatraz Island', edge: true, tip: 'Look across the bay!', seg: 'seg2', side: ['boatA', 'float', 'boatB', null], extra: ['gull'] }
    ],
    lands: [{ k: 'alcatraz', x: 36, y: -6, z: -215, s: 1.15, from: 79, to: 105 }, { k: 'alcatraz', x: -44, y: -6, z: -215, s: 1.15, from: 105, to: 999 }],
    cards: [
      ['Cable cars', 'San Francisco\'s cable cars are a moving National Historic Landmark.'],
      ['Lombard Street', 'This famous crooked block has eight sharp turns.'],
      ['The Mission', 'The giant Mission burrito got its name from this neighborhood.'],
      ['Chinatown', 'San Francisco has the oldest Chinatown in North America.'],
      ['Pier 39', 'Wild sea lions started moving onto the docks here around 1989.'],
      ['Alcatraz', 'This island had the first lighthouse on the West Coast.'],
      ['Golden Gate Bridge', 'Its famous paint color is called International Orange.'],
      ['The fog', 'The city is so foggy that people gave the fog a name: Karl.']
    ]
  },
  austin: {
    name: 'Austin',
    boss: { name: 'Sheriff Dillo', short: 'Sheriff Dillo', body: 'dillo', arms: ['pawL', 'pawR'], at: [2.5, 2.7, 1.2] },
    what: { foodtruck: 'A food truck', longhorn: 'A giant longhorn', hauler: 'A race truck' },
    zones: [
      { name: 'South Congress', tip: 'Swipe to steer. Tap Shoot!', sky: ['#249be8', '#d6f0ff'], seg: 'aseg0', side: ['soco0', 'soco1', 'soco2', 'soco3', 'soco4'], extra: ['agave', 'lamp'], far: 'austin', tall: 'foodtruck', hill: .0007, low: ['barricade', 'crates'], micro: { type: 'ramp', name: 'Bat bridge backflips', tip: 'Flip with the bats!', goal: ['flip', 'flips'] } },
      { name: 'Downtown Austin', tip: 'Grab every coin!', sky: ['#2f9df2', '#dff2ff'], seg: 'aseg2', side: ['atow0', 'atow1', 'atow2', 'atow3'], extra: ['lamp'], far: null, tall: 'foodtruck', low: ['crates', 'barricade'], micro: { type: 'fall', model: 'guitar', name: 'Guitar rain', tip: 'Catch guitars, dodge broccoli!', goal: ['guitar', 'guitars'] } },
      { name: 'Zilker Park', tip: 'Watch out for longhorns!', sky: ['#2b9bea', '#dcf5e6'], seg: 'aseg4', side: ['oak', 'oak2', 'blooms', 'kiteA', 'oak', 'kiteB'], extra: ['blooms', null], far: 'austin', tall: 'longhorn', hill: .0008, low: ['hay', 'crates'], micro: { type: 'catch', model: 'pup', name: 'Dog park catch', tip: 'Line up and pass the ball!', goal: ['catch', 'catches'] } },
      { name: 'Circuit of the Americas', tip: 'Race the F1 track!', sky: ['#3f93dc', '#ffe6c9'], seg: 'aseg6', side: ['stand', 'flags', 'pit', 'stand'], extra: [null], far: 'hillc', tall: 'hauler', drive: 5, hill: .0013, arch: 'gantry', low: ['tires', 'barricade'], micro: { type: 'goal', name: 'Texas field goals', tip: 'Kick it through the posts!', goal: ['goal', 'goals'] } },
      { sky: ['#1f2f7a', '#ff9a5e'], seg: 'aseg7', side: ['stand', 'flags', 'stand'], extra: [null], far: 'hillc', straight: true, arch: 'gantry' }
    ],
    stops: [
      { name: 'Congress Avenue Bridge', tip: 'Bats! And no guardrails!', edge: true, sky: ['#5a4bb0', '#ffb27a'], seg: 'aseg1', side: ['cypress', 'kayak', null], extra: [null], bats: true },
      { name: 'Texas State Capitol', tip: 'It is straight ahead!', seg: 'aseg3', side: ['oak', 'flagpole', 'oak2'], extra: ['flagpole', null], straight: true },
      { name: 'Barton Springs', tip: 'Don\'t fall in the pool!', edge: true, seg: 'aseg5', side: ['swim', 'board', 'swim', null], extra: [null] }
    ],
    lands: [{ k: 'capitol', x: 0, y: -4, z: -205, s: 1, from: 45, to: 70 }, { k: 'cota', x: 40, y: -6, z: -225, s: .95, from: 104, to: 999 }],
    cards: [
      ['South Congress', 'Locals call this street SoCo. It is packed with shops and food.'],
      ['Congress Avenue Bridge', 'Up to 1.5 million bats live under this bridge.'],
      ['Downtown Austin', 'Austin calls itself the Live Music Capital of the World.'],
      ['Texas State Capitol', 'It is taller than the U.S. Capitol in Washington, D.C.'],
      ['Zilker Park', 'People fly giant kites at a festival here every spring.'],
      ['Barton Springs', 'Underground springs keep this pool about 68 degrees all year.'],
      ['Circuit of the Americas', 'This race track has 20 turns and a 133-foot hill.'],
      ['The armadillo', 'It is the official state small mammal of Texas.']
    ]
  },
  twin: {
    name: 'Twin Falls',
    boss: { name: 'King Tater', short: 'King Tater', body: 'tater', arms: ['fistL', 'fistR'], at: [3.5, 3.2, .4] },
    what: { spudtruck: 'A giant potato truck', boulder: 'A giant boulder', moose: 'A giant moose' },
    zones: [
      { name: 'Downtown Twin Falls', tip: 'Swipe to steer. Tap Shoot!', sky: ['#2c97ea', '#d9eefb'], seg: 'tseg0', side: ['main0', 'main1', 'main2', 'main3', 'main4'], extra: ['lamp'], far: 'mountains', tall: 'spudtruck', hill: .0006, low: ['barricade', 'sacks'], micro: { type: 'ramp', name: 'Barnyard backflips', tip: 'Hit every ramp!', goal: ['flip', 'flips'] } },
      { name: 'Snake River Canyon', tip: 'No guardrails. Don\'t fall off!', sky: ['#2f9be6', '#ffe7c4'], seg: 'tseg2', side: [null], extra: [null], far: 'mountains', tall: 'boulder', edge: true, low: ['logs', 'barricade'], micro: { type: 'fall', model: 'fries', name: 'French fry rain', tip: 'Catch fries, dodge broccoli!', goal: ['box of fries', 'boxes of fries'] } },
      { name: 'Snake River Road', tip: 'Watch out for moose!', sky: ['#3a9fe4', '#e3f4ea'], seg: 'tseg4', side: ['pine', 'basalt', 'pine', 'basalt'], extra: ['blooms', null], far: 'mountains', tall: 'moose', hill: .0009, low: ['logs', 'hay'], micro: { type: 'catch', model: 'marmot', name: 'Marmot catch', tip: 'Line up and pass the ball!', goal: ['catch', 'catches'] } },
      { name: 'The Rocket Jump', tip: 'Daredevils only. Don\'t fall off!', sky: ['#3d7fd0', '#ffd9a6'], seg: 'tseg6', side: [null], extra: [null], far: 'mountains', tall: 'spudtruck', edge: true, hill: .0008, arch: 'jumparch', low: ['tires', 'barricade'], micro: { type: 'goal', name: 'Canyon field goals', tip: 'Kick it through the posts!', goal: ['goal', 'goals'] } },
      { sky: ['#40246e', '#ff8f5a'], seg: 'tseg7', side: ['fieldN', 'barn', 'fieldN', 'fieldN'], extra: [null], far: 'mountains', straight: true }
    ],
    stops: [
      { name: 'Potato Farms', tip: 'Welcome to spud country!', seg: 'tseg1', side: ['field', 'barn', 'field', 'tractor', 'field'], extra: [null] },
      { name: 'Perrine Bridge', tip: 'Look at the parachutes!', seg: 'tseg3', side: ['chuteA', null, 'chuteB', 'chuteC', null], extra: [null] },
      { name: 'Shoshone Falls', tip: 'It is straight ahead!', seg: 'tseg5', side: ['pine', 'basalt', null], extra: [null], straight: true }
    ],
    lands: [{ k: 'shoshone', x: 0, y: -6, z: -210, s: 1.05, from: 80, to: 105 }, { k: 'rainbow', x: 14, y: 0, z: -190, s: 1, from: 80, to: 105 }],
    cards: [
      ['Twin Falls', 'This Idaho city sits right beside a giant canyon.'],
      ['Potato Farms', 'Idaho grows almost a third of all U.S. potatoes.'],
      ['Snake River Canyon', 'The Snake River runs along the bottom, far below the road.'],
      ['Perrine Bridge', 'It stands 486 feet above the river. Parachute jumpers love it.'],
      ['The Snake River', 'This river flows out of Wyoming, near Yellowstone.'],
      ['Shoshone Falls', 'At 212 feet, it is taller than Niagara Falls.'],
      ['The Rocket Jump', 'In 1974, a daredevil tried to cross this canyon in a rocket.'],
      ['The potato', 'It is the official state vegetable of Idaho.']
    ]
  },
  chicago: {
    name: 'Chicago',
    boss: { name: 'The Big Cheese', short: 'The Big Cheese', body: 'pizzaboss', arms: ['sliceL', 'sliceR'], at: [3.6, 3.2, .2] },
    what: { citybus: 'A city bus', icecream: 'An ice cream truck' },
    zones: [
      { name: 'Michigan Avenue', tip: 'Swipe to steer. Tap Shoot!', sky: ['#2c93e6', '#d3ecfb'], seg: 'cseg0', side: ['ctow0', 'ctow1', 'ctow2', 'ctow3', 'ctow4'], extra: ['lamp'], far: 'chicago', tall: 'citybus', low: ['barricade', 'hydrants'], micro: { type: 'ramp', name: 'River backflips', tip: 'Hit every ramp!', goal: ['flip', 'flips'] } },
      { name: 'The Loop', tip: 'Drive under the L train!', sky: ['#3a8fd6', '#e6ecf2'], seg: 'cseg2', side: ['brick0', 'brick1', 'ctow0', 'ctow4'], extra: [null], over: 'el', arch: 'train', straight: true, far: null, tall: 'citybus', low: ['hydrants', 'crates'], micro: { type: 'fall', model: 'hotdog', name: 'Hot dog rain', tip: 'Catch hot dogs, dodge broccoli!', goal: ['hot dog', 'hot dogs'] } },
      { name: 'Lake Shore Drive', tip: 'Swipe up to jump', sky: ['#2b9bea', '#d8f2fb'], seg: 'cseg4', side: ['beach'], extra: [null], far: 'chicago', tall: 'icecream', hill: .0006, low: ['crates', 'barricade'], micro: { type: 'catch', model: 'penguin', name: 'Penguin catch', tip: 'Line up and pass the ball!', goal: ['catch', 'catches'] } },
      { name: 'Navy Pier', tip: 'No guardrails. Don\'t fall off!', sky: ['#3f7fd0', '#ffe0bd'], seg: 'cseg6', side: ['boatA', 'boatB', null, 'sailb'], extra: ['gull', null], far: 'chicago', tall: 'icecream', edge: true, arch: 'lightarch', low: ['barrels', 'barricade'], micro: { type: 'goal', name: 'Windy City field goals', tip: 'Kick it through the posts!', goal: ['goal', 'goals'] } },
      { sky: ['#12123a', '#7a4a9c'], seg: 'cseg7', side: ['nite0', 'nite1', 'nite2'], extra: ['lamp', null], far: 'nightline', straight: true }
    ],
    stops: [
      { name: 'Chicago River', tip: 'It is green! And no guardrails!', seg: 'cseg1', side: ['boatA', null, 'boatB', null], extra: [null], edge: true },
      { name: 'Willis Tower', tip: 'It is straight ahead!', seg: 'cseg3', side: ['brick0', 'ctow3', 'ctow0'], extra: ['lamp', null], straight: true },
      { name: 'Dinosaur Museum', tip: 'Drive past the T. rex!', seg: 'cseg5', side: ['trex', 'trex', 'ctree'], extra: [null], straight: true }
    ],
    lands: [{ k: 'willis', x: 0, y: -4, z: -210, s: 1, from: 45, to: 70 }, { k: 'museum', x: 0, y: -2, z: -205, s: 1, from: 80, to: 105 }, { k: 'ferris', x: 34, y: -4, z: -215, s: .95, from: 104, to: 140 }, { k: 'fireworks', x: 0, y: 4, z: -230, s: 1, from: 141, to: 999 }],
    cards: [
      ['Michigan Avenue', 'Part of this street is nicknamed the Magnificent Mile.'],
      ['Chicago River', 'The city dyes this river green for St. Patrick\'s Day.'],
      ['The Loop', 'Chicago\'s elevated train, the L, started running in 1892.'],
      ['Willis Tower', 'It has 110 floors and was once the tallest building in the world.'],
      ['Lake Michigan', 'Penguins live right by the lake at the Shedd Aquarium.'],
      ['Field Museum', 'SUE the T. rex lives here. The skeleton is about 90 percent complete.'],
      ['Navy Pier', 'The very first Ferris wheel was built in Chicago in 1893.'],
      ['Deep-dish pizza', 'Chicago has been famous for it since 1943.']
    ]
  }
};
