// @ts-check

/** @type {import('../src/types.js').RealmDef} */
export default {
  id: 'realm-intro',
  order: 1,
  title: 'Stonegate Outpost',
  subtitle: 'Realm 1 • Introduction',
  description:
    'Learn how to steer your hero around stone walls and floor spikes, battle ogres, and unlock iron gates using basic hero commands.',
  accentColor: '#f59e0b',
  accentSoft: 'rgba(245, 158, 11, 0.18)',
  badgeIcon: '🛡',
  units: {
    'intro-move': {
      title: 'Unit 1: Moving, Walls & Spikes',
      lesson: {
        heading: 'Steering Your Hero',
        summary:
          'Welcome to Stonegate Outpost! Tell your hero how many steps to walk using `hero.move_right()`, `hero.move_left()`, `hero.move_up()`, and `hero.move_down()`. Watch out for solid stone walls and sharp floor spikes!',
        cheatSheet: {
          title: 'Basic Movement Commands',
          items: [
            '`hero.move_right(3)` walks 3 steps right.',
            '`hero.move_down(2)` walks 2 steps down (and `move_up` / `move_left` go up and left!).',
            'Floor spikes (`^`) defeat you instantly! Go around them to stay safe.',
          ],
        },
        exampleCode:
          'hero.move_right(3)\nhero.move_down(2)\nhero.move_right(4)',
      },
    },
    'intro-combat': {
      title: 'Unit 2: Battling Ogres',
      lesson: {
        heading: 'Battling Ogres',
        summary:
          'Some hallways are guarded by grumpy ogres! Walk right next to an ogre and call `hero.attack()` to swing your sword.',
        cheatSheet: {
          title: 'Combat Commands',
          items: [
            '`hero.attack()` swings at an ogre standing right next to you (`+1` bonus coin!).',
            'If an ogre has 2 HP, call `hero.attack()` twice to defeat it.',
            'Don’t walk directly onto a living ogre—attack it first!',
          ],
        },
        exampleCode:
          'hero.move_down(1)\nhero.move_right(3)\nhero.attack()',
      },
    },
    'intro-gates': {
      title: 'Unit 3: Opening Iron Gates',
      lesson: {
        heading: 'How to Open Iron Gates (Doors)',
        summary:
          'Locked iron gates block hallways until you open them! Walk right next to the locked door, read the clue number shown on it, and call `hero.unlock(number)`.',
        cheatSheet: {
          title: 'Opening Locked Gates',
          items: [
            'Stand directly next to the locked gate before unlocking it.',
            'Call `hero.unlock(8)` to open a door showing the number `8`.',
            'Once the door opens, your hero can walk right through—and don’t forget a 2-HP ogre needs 2 attacks!',
          ],
        },
        exampleCode:
          'hero.move_right(3)\nhero.unlock(8)\nhero.move_right(2)\nhero.attack()\nhero.attack()',
      },
    },
  },
  levels: [
    {
      id: 'intro-1',
      order: 1,
      unitId: 'intro-move',
      isUnitIntro: true,
      nodeLabel: 'Move 1',
      title: 'Dungeon 1: Around the Wall',
      concept: 'Basic Movement',
      objectiveText: 'Walk around the stone wall, grab both coins, and reach the exit!',
      map: [
        '###########',
        '#H..C.....#',
        '#....#....#',
        '#....#....#',
        '#....#..C.#',
        '#........E#',
        '###########',
      ],
      hints: [
        'Move right `8` steps to collect the top coin and pass the wall.',
        'Move down `4` steps to reach the bottom-right corner.',
        'Watch out—grab the bottom coin at `(8, 4)` by moving down `3`, left `1`, down `1`, right `1`—or walk right `7`, down `3`, right `1`, down `1`!',
      ],
      snippetHelper: {
        title: 'How to Move Your Hero',
        code: 'hero.move_right(4)',
        tip: 'Tip: Put the number of steps inside the parentheses ()!',
      },
      starterCode: '# Walk around the stone wall to grab both coins and exit!\n',
      solutionCode:
        'hero.move_right(7)\n' +
        'hero.move_down(3)\n' +
        'hero.move_right(1)\n' +
        'hero.move_down(1)\n',
      winConditions: { reachExit: true, collectAllCoins: true },
      availableCommands: [
        'hero.move_right(steps)',
        'hero.move_left(steps)',
        'hero.move_up(steps)',
        'hero.move_down(steps)',
      ],
    },
    {
      id: 'intro-2',
      order: 2,
      unitId: 'intro-move',
      isUnitIntro: false,
      nodeLabel: 'Move 2',
      title: 'Dungeon 2: Spike Maze',
      concept: 'Walls & Spikes',
      objectiveText: 'Weave around the stone walls and floor spikes (`^`), collect all 3 coins, and reach the exit without taking damage!',
      map: [
        '###########',
        '#H.C.^....#',
        '#....#..C.#',
        '#..^.#.^..#',
        '#....C....#',
        '#........E#',
        '###########',
      ],
      hints: [
        'Start by moving right `3` to grab the first coin without stepping onto the spikes at `(5, 1)`.',
        'Go down `3` to `(4, 4)` and right `1` to grab the second coin at `(5, 4)`, then right `3` to `(8, 4)`.',
        'Go up `2` to grab the third coin at `(8, 2)`, then right `1` and down `3` to the exit!',
      ],
      snippetHelper: {
        title: 'Moving Around Spikes & Walls',
        code: 'hero.move_up(2)',
        tip: 'Tip: Use move_right, move_left, move_up, and move_down to weave safely around spikes (^)!',
      },
      starterCode: '# Weave past the spikes and walls to collect all 3 coins and exit!\n',
      solutionCode:
        'hero.move_right(3)\n' +
        'hero.move_down(3)\n' +
        'hero.move_right(4)\n' +
        'hero.move_up(2)\n' +
        'hero.move_right(1)\n' +
        'hero.move_down(3)\n',
      winConditions: { reachExit: true, collectAllCoins: true },
      availableCommands: [
        'hero.move_right(steps)',
        'hero.move_left(steps)',
        'hero.move_up(steps)',
        'hero.move_down(steps)',
      ],
    },
    {
      id: 'intro-3',
      order: 3,
      unitId: 'intro-combat',
      isUnitIntro: true,
      nodeLabel: 'Combat',
      title: 'Dungeon 3: First Clash',
      concept: 'Attacking Ogres',
      objectiveText: 'Dodge the spikes, defeat the ogre blocking the bridge, grab every coin, and reach the exit!',
      map: [
        '###########',
        '#H..^.....#',
        '#..C.O..C.#',
        '#...#.....#',
        '#...#.....#',
        '#........E#',
        '###########',
      ],
      ogres: [{ x: 5, y: 2, hp: 1, name: 'Outpost Ogre' }],
      hints: [
        'Move down `1` and right `3` to grab the first coin and stand right next to the ogre at `(5, 2)`.',
        'Call `hero.attack()` to defeat the ogre (this drops `+1` coin!).',
        'Move right `4` to grab the coin at `(8, 2)` and reach `(8, 2)` -> `(8, 5)` -> `(9, 5)`!',
      ],
      snippetHelper: {
        title: 'How to Attack an Ogre',
        code: 'hero.attack()',
        tip: 'Tip: Stand next to the ogre and call hero.attack() before walking onto its tile!',
      },
      starterCode: '# Go around the top spikes, beat the ogre, grab all coins, and exit!\n',
      solutionCode:
        'hero.move_down(1)\n' +
        'hero.move_right(3)\n' +
        'hero.attack()\n' +
        'hero.move_right(4)\n' +
        'hero.move_down(3)\n' +
        'hero.move_right(1)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      availableCommands: [
        'hero.move_right(steps)',
        'hero.move_left(steps)',
        'hero.move_up(steps)',
        'hero.move_down(steps)',
        'hero.attack()',
      ],
    },
    {
      id: 'intro-4',
      order: 4,
      unitId: 'intro-gates',
      isUnitIntro: true,
      nodeLabel: 'Gatekeeper',
      title: 'Dungeon 4: Stonegate Lock',
      concept: 'Unlocking Gates',
      objectiveText: 'Dodge the spikes, unlock the iron gate (`8`), defeat the 2-HP Gate Captain, grab all coins, and escape Stonegate Outpost!',
      map: [
        '###########',
        '#....#....#',
        '#H.^.G.O.E#',
        '#..C.#..C.#',
        '#....#....#',
        '#....#....#',
        '###########',
      ],
      ogres: [{ x: 7, y: 2, hp: 2, name: 'Gate Captain' }],
      gates: [{ x: 5, y: 2, code: 8, clue: '8' }],
      hints: [
        'Dip down `1` (`(1,3)`), move right `3` (`(4,3)`, grabs coin!), and move up `1` (`(4,2)`) so you stand next to gate `8`.',
        'Call `hero.unlock(8)` to open the iron gate, then move right `2` (`(6,2)`) next to the 2-HP Gate Captain.',
        'Call `hero.attack()` twice, step right `2` (`(8,2)`), dip down `1` and up `1` for the coin at `(8,3)`, then step right `1` to exit!',
      ],
      snippetHelper: {
        title: 'How to Unlock an Iron Gate',
        code: 'hero.unlock(8)',
        tip: 'Tip: Stand right next to the gate before calling hero.unlock(8). A 2-HP ogre takes 2 attacks!',
      },
      starterCode: '# Dodge the spikes, unlock gate 8, beat the 2-HP Captain, grab both coins, and exit!\n',
      solutionCode:
        'hero.move_down(1)\n' +
        'hero.move_right(3)\n' +
        'hero.move_up(1)\n' +
        'hero.unlock(8)\n' +
        'hero.move_right(2)\n' +
        'hero.attack()\n' +
        'hero.attack()\n' +
        'hero.move_right(2)\n' +
        'hero.move_down(1)\n' +
        'hero.move_up(1)\n' +
        'hero.move_right(1)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      availableCommands: [
        'hero.move_right(steps)',
        'hero.move_left(steps)',
        'hero.move_up(steps)',
        'hero.move_down(steps)',
        'hero.unlock(code)',
        'hero.attack()',
      ],
    },
  ],
};
