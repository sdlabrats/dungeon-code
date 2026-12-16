// @ts-check

/** @type {import('../src/types.js').RealmDef} */
export default {
  id: 'realm-loops',
  order: 5,
  title: 'Clockwork Deep',
  subtitle: 'Realm 5 • Loops',
  description:
    'Start easy by repeating movement with for loops, fight ogres in a loop, then master while loops with sees_ogre() and at_exit()!',
  accentColor: '#ef4444',
  accentSoft: 'rgba(239, 68, 68, 0.18)',
  badgeIcon: '🔁',
  units: {
    'loop-for': {
      title: 'Unit 1: Counting Repeats with for Loops',
      lesson: {
        heading: 'Repeat Actions with for Loops',
        summary:
          'Why type the exact same lines over and over when Python can hit "replay" for you? A `for` loop repeats its Tab-indented lines as many times as you put in `range(...)`!',
        cheatSheet: {
          title: 'How for i in range(4): Works',
          items: [
            '`range(4)` repeats `4` times (change `4` to `3` to repeat `3` times!).',
            'Every line indented with Tab under `for` runs once per loop.',
            'Lines NOT indented run after the loop finishes!',
          ],
        },
        exampleCode: 'for i in range(4):\n\thero.move_right(2)',
      },
    },
    'loop-while': {
      title: 'Unit 2: Attacking with while Loops',
      lesson: {
        heading: 'Keep Attacking with while hero.sees_ogre()',
        summary:
          'Sometimes you don’t know how many hits an ogre will take! A `while` loop keeps repeating its indented lines as long as a condition stays `True`—so you keep swinging until the ogre falls.',
        cheatSheet: {
          title: 'How while hero.sees_ogre(): Works',
          items: [
            '`hero.sees_ogre()` stays `True` while an ogre is still standing next to you.',
            '`while hero.sees_ogre():` keeps calling `hero.attack()` until the ogre’s HP hits `0`.',
            'Once the ogre is defeated, Python moves on to the lines below the loop!',
          ],
        },
        exampleCode: 'hero.move_right(1)\n\nwhile hero.sees_ogre():\n\thero.attack()',
      },
    },
    'loop-exit': {
      title: 'Unit 3: Looping Until the Exit (at_exit)',
      lesson: {
        heading: 'Walk Until You Arrive (hero.at_exit)',
        summary:
          '`hero.at_exit()` returns `True` once your hero reaches the glowing exit tile! Combine it with `not` (`while not hero.at_exit():`) to keep walking step-by-step until you arrive.',
        cheatSheet: {
          title: 'How while not hero.at_exit(): Works',
          items: [
            '`hero.at_exit()` is `False` while walking and becomes `True` on the exit tile.',
            '`while not hero.at_exit():` repeats its body until you reach the exit.',
            'You can even put a `while` loop INSIDE a `for` loop on the next dungeon!',
          ],
        },
        exampleCode: 'while not hero.at_exit():\n\thero.move_right(1)',
      },
    },
  },
  levels: [
    {
      id: 'loop-1',
      order: 20,
      unitId: 'loop-for',
      isUnitIntro: true,
      nodeLabel: 'For Loops 1',
      title: 'Dungeon 20: Stepping Stones',
      concept: 'Simple for Loop',
      objectiveText:
        'Use a `for` loop with `range(4)` to repeat `hero.move_right(2)` and grab all 3 coins on your way to the exit!',
      map: [
        '###########',
        '#.........#',
        '#H.C.C.C.E#',
        '#.........#',
        '###########',
      ],
      hints: [
        'Start with `for i in range(4):` (don’t forget the colon `:`).',
        'Indent `hero.move_right(2)` with a Tab right underneath it.',
        '2 steps × 4 repeats walks all 8 tiles straight onto the exit!',
      ],
      snippetHelper: {
        title: 'Your First for Loop',
        code: 'for i in range(4):\n\thero.move_right(2)',
        tip: "Tip: Don't forget the colon : after range(4), and press Tab before hero.move_right(2)!",
      },
      starterCode: '# Repeat hero.move_right(2) four times using for i in range(4):\n',
      solutionCode: 'for i in range(4):\n' + '\thero.move_right(2)\n',
      winConditions: { reachExit: true, collectAllCoins: true },
      customObjectives: [
        { label: 'Write a for loop (for i in range(4):)', kind: 'hasFor' },
        { label: 'Move inside the for loop with hero.move_right()', kind: 'moveInFor' },
      ],
      availableCommands: ['hero.move_right(steps)', 'range(stop)'],
    },
    {
      id: 'loop-2',
      order: 21,
      unitId: 'loop-for',
      isUnitIntro: false,
      nodeLabel: 'For Loops 2',
      title: 'Dungeon 21: The Long Hall',
      concept: 'for Loops + Combat',
      objectiveText:
        'Now put 3 steps (`move_right(2)`, `attack()`, `move_right(1)`) inside `for i in range(3):` to clear all 3 ogres and coins!',
      map: [
        '#############',
        '#...#...#...#',
        '#...........#',
        '#H.CO.CO.COE#',
        '#...........#',
        '#...#...#...#',
        '#############',
      ],
      ogres: [
        { x: 4, y: 3, hp: 1, name: 'Gorg' },
        { x: 7, y: 3, hp: 1, name: 'Morg' },
        { x: 10, y: 3, hp: 1, name: 'Krag' },
      ],
      hints: [
        'Spot the repeating pattern: move right `2` (grab coin), `hero.attack()`, move right `1`.',
        'Put all 3 steps inside `for i in range(3):`.',
        'After the loop ends (un-indented!), move right `1` more step onto the exit!',
      ],
      snippetHelper: {
        title: 'Multiple Steps in a for Loop',
        code: 'for i in range(3):\n\thero.move_right(2)\n\thero.attack()\n\thero.move_right(1)\n\nhero.move_right(1)',
        tip: 'Tip: Any line NOT indented with Tab runs once after the loop finishes!',
      },
      starterCode: '# Use a for loop with range(3) to defeat all 3 ogres, grab all coins, and exit!\n',
      solutionCode:
        'for i in range(3):\n' +
        '\thero.move_right(2)\n' +
        '\thero.attack()\n' +
        '\thero.move_right(1)\n\n' +
        'hero.move_right(1)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        { label: 'Use a for loop to repeat the pattern', kind: 'hasFor' },
        { label: 'Move inside the for loop', kind: 'moveInFor' },
      ],
      availableCommands: ['hero.move_right(steps)', 'hero.attack()', 'range(stop)'],
    },
    {
      id: 'loop-3',
      order: 22,
      unitId: 'loop-while',
      isUnitIntro: true,
      nodeLabel: 'While Loops 1',
      title: 'Dungeon 22: The Stubborn Ogre',
      concept: 'while Loops',
      objectiveText:
        'The cyan Ogre Brute spawns with random HP (2 to 4)! Use `while hero.sees_ogre():` to keep attacking until it falls, then grab both coins and exit.',
      map: [
        '###########',
        '#H.O.C....#',
        '#.........#',
        '#........C#',
        '#.........#',
        '#........E#',
        '###########',
      ],
      ogres: [
        {
          x: 3,
          y: 1,
          randomHp: [2, 4],
          name: 'Ogre Brute',
          label: 'This cyan Ogre Brute randomly gets 2, 3, or 4 HP each run!',
        },
      ],
      hints: [
        'Walk right `1` step so you stand right next to the cyan Ogre Brute.',
        'Write `while hero.sees_ogre():` with `hero.attack()` indented by a Tab underneath it.',
        'After the loop finishes, move right `7` and down `4` to collect both coins and reach the exit!',
      ],
      snippetHelper: {
        title: 'How to Write a while Loop',
        code: 'while hero.sees_ogre():\n\thero.attack()',
        tip: "Tip: Don't forget the () on sees_ogre() and the colon : at the end!",
      },
      starterCode:
        '# The cyan Ogre Brute has random HP (2 to 4)!\n' +
        '# Walk up to it, loop while hero.sees_ogre():, then head to the exit.\n',
      solutionCode:
        'hero.move_right(1)\n\n' +
        'while hero.sees_ogre():\n' +
        '\thero.attack()\n\n' +
        'hero.move_right(7)\n' +
        'hero.move_down(4)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        {
          label: 'Attack repeatedly using while hero.sees_ogre():',
          kind: 'whileChecksMethod',
          methodName: 'sees_ogre',
        },
      ],
      availableCommands: [
        'hero.sees_ogre()',
        'hero.attack()',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
      ],
    },
    {
      id: 'loop-4',
      order: 23,
      unitId: 'loop-exit',
      isUnitIntro: true,
      nodeLabel: 'While Loops 2',
      title: 'Dungeon 23: Walk Until the Exit',
      concept: 'while not at_exit()',
      objectiveText:
        'Use `while not hero.at_exit():` to walk right 1 step at a time until your hero arrives at the exit!',
      map: [
        '#############',
        '#...........#',
        '#H.C.C.C.C.E#',
        '#...........#',
        '#############',
      ],
      hints: [
        'Write `while not hero.at_exit():` on the first line.',
        'Indent `hero.move_right(1)` with a Tab underneath it.',
        'Your hero keeps stepping right and stops the instant they reach the exit!',
      ],
      snippetHelper: {
        title: 'Looping Until You Reach the Exit',
        code: 'while not hero.at_exit():\n\thero.move_right(1)',
        tip: 'Tip: hero.at_exit() becomes True the moment your hero touches the exit!',
      },
      starterCode: '# Walk step-by-step using while not hero.at_exit(): until you reach the exit!\n',
      solutionCode: 'while not hero.at_exit():\n' + '\thero.move_right(1)\n',
      winConditions: { reachExit: true, collectAllCoins: true },
      customObjectives: [
        {
          label: 'Loop until arrival with while not hero.at_exit():',
          kind: 'whileChecksMethod',
          methodName: 'at_exit',
        },
      ],
      availableCommands: ['hero.at_exit()', 'hero.move_right(steps)'],
    },
    {
      id: 'loop-5',
      order: 24,
      unitId: 'loop-exit',
      isUnitIntro: false,
      nodeLabel: 'Loop Combo',
      title: 'Dungeon 24: Clockwork Gauntlet',
      concept: 'for + while Combo',
      objectiveText:
        'Three cyan Brutes stand 3 tiles apart! Combine a `for` loop with `while hero.sees_ogre():` inside it to defeat all 3 and escape Clockwork Deep.',
      map: [
        '#############',
        '#...........#',
        '#...........#',
        '#H.O..O..O.E#',
        '#...........#',
        '#...........#',
        '#############',
      ],
      ogres: [
        {
          x: 3,
          y: 3,
          randomHp: [1, 3],
          name: 'Clockwork Brute 1',
          label: 'All 3 cyan Brutes randomly get 1 to 3 HP each run!',
        },
        { x: 6, y: 3, randomHp: [1, 3], name: 'Clockwork Brute 2' },
        { x: 9, y: 3, randomHp: [1, 3], name: 'Clockwork Brute 3' },
      ],
      hints: [
        'Inside `for i in range(3):`, move right `1` to stand beside a Brute.',
        'Next inside the `for` loop, add `while hero.sees_ogre():` with `hero.attack()` (indented with TWO Tabs!).',
        'Still inside the `for` loop, add `hero.move_right(2)` to pass it. After the `for` loop finishes, move right `1` to exit!',
      ],
      snippetHelper: {
        title: 'while Loop Inside a for Loop',
        code: 'for i in range(3):\n\thero.move_right(1)\n\twhile hero.sees_ogre():\n\t\thero.attack()\n\thero.move_right(2)',
        tip: 'Tip: Code inside while inside for needs TWO Tabs!',
      },
      starterCode: '# Put a while hero.sees_ogre(): loop INSIDE a for i in range(3): loop!\n',
      solutionCode:
        'for i in range(3):\n' +
        '\thero.move_right(1)\n' +
        '\twhile hero.sees_ogre():\n' +
        '\t\thero.attack()\n' +
        '\thero.move_right(2)\n\n' +
        'hero.move_right(1)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        { label: 'Repeat 3 times using a for loop', kind: 'hasFor' },
        {
          label: 'Beat each Brute using while hero.sees_ogre():',
          kind: 'whileChecksMethod',
          methodName: 'sees_ogre',
        },
      ],
      availableCommands: ['hero.sees_ogre()', 'hero.attack()', 'hero.move_right(steps)', 'range(stop)'],
    },
  ],
};
