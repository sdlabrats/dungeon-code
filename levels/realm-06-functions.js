// @ts-check

/** @type {import('../src/types.js').RealmDef} */
export default {
  id: 'realm-functions',
  order: 6,
  title: 'Ogre Citadel',
  subtitle: 'Realm 6 • Functions & Final Boss',
  description:
    'Teach your hero reusable moves with def, customize them with parameters, and storm the Ogre King’s Keep!',
  accentColor: '#eab308',
  accentSoft: 'rgba(234, 179, 8, 0.18)',
  badgeIcon: '👑',
  units: {
    'fn-def': {
      title: 'Unit 1: Teaching Custom Moves (def)',
      lesson: {
        heading: 'Teach New Moves with Functions',
        summary:
          'A function lets you bundle a bunch of steps under one custom command name! Write it once with `def`, then call that command anytime you want.',
        cheatSheet: {
          title: 'How Functions Work',
          items: [
            'Start with `def move_name():` (don’t forget the `:` at the end!).',
            'Indent all the steps inside the function with a Tab.',
            'Call your new move later by writing `move_name()`.',
          ],
        },
        exampleCode:
          'def clear_hall():\n\thero.move_right(1)\n\thero.attack("down")\n\thero.move_down(2)\n\thero.move_up(2)\n\thero.move_right(2)\n\nclear_hall()',
      },
    },
    'fn-params': {
      title: 'Unit 2: Customizing Moves with Parameters',
      lesson: {
        heading: 'Customize Functions with Parameters',
        summary:
          'What if two rooms have different depths or gate codes? Add parameters inside `( )`—like `def raid(depth):` or `def unlock_vault(a, b):`—so one flexible function handles them all!',
        cheatSheet: {
          title: 'How Parameters Work',
          items: [
            'One parameter: `def raid(depth):` takes 1 input like `raid(2)`.',
            'Two parameters: `def unlock_vault(a, b):` separates inputs with a comma like `unlock_vault(4, 5)`.',
          ],
        },
        exampleCode:
          'def raid(depth):\n\thero.move_right(1)\n\thero.attack()\n\thero.move_down(depth)\n\thero.move_up(depth)\n\thero.move_right(2)\n\nraid(2)',
      },
    },
    'fn-boss': {
      title: 'Unit 3: Final Boss',
      lesson: {
        heading: "Final Boss: The Ogre King's Keep",
        summary:
          'This is it—the Ogre King’s fortress! Every skill you practiced across all 6 realms is in your toolkit now, so put them together to conquer the Keep.',
        cheatSheet: {
          title: 'Your Complete Hero Toolkit',
          items: [
            '`hero.at_exit()` gives `True` once you reach the exit tile (`while not hero.at_exit():` walks until you arrive!).',
            'Variables & Math (`key_a = 3`, `key_b = 5`, `a * b`)',
            'Functions & Parameters (`unlock_gate(a, b)`, `defeat_ogre()`, `loot_below(depth)`)',
            '`for` & `while` loops + `if / elif / else` with `hero.sees_ogre()` and `hero.sees_spikes()`',
          ],
        },
        exampleCode:
          'def unlock_gate(a, b):\n\thero.unlock(a * b)\n\ndef defeat_ogre():\n\twhile hero.sees_ogre():\n\t\thero.attack()',
      },
    },
  },
  levels: [
    {
      id: 'fn-1',
      order: 25,
      unitId: 'fn-def',
      isUnitIntro: true,
      nodeLabel: 'Functions 1',
      title: 'Dungeon 25: Three Side Hallways',
      concept: 'Functions',
      objectiveText: 'Teach your hero a new move called `clear_hall()` using `def`, then use it to clear all 3 side hallways!',
      map: [
        '############',
        '#..........#',
        '#H........E#',
        '##O##O##O###',
        '##C##C##C###',
        '##^##^##^###',
        '############',
      ],
      ogres: [
        { x: 2, y: 3, hp: 1, name: 'Hall Guard 1' },
        { x: 5, y: 3, hp: 1, name: 'Hall Guard 2' },
        { x: 8, y: 3, hp: 1, name: 'Hall Guard 3' },
      ],
      hints: [
        'Each side hallway has an ogre, a coin right below it, and spikes at the bottom (`move_down(2)` stops safely on the coin!).',
        'Define `clear_hall()` first with `right(1)`, `attack("down")`, `down(2)`, `up(2)`, `right(2)`.',
        'Call `clear_hall()` 3 times (or put it inside `for i in range(3):`)!',
      ],
      snippetHelper: {
        title: 'How to Write a Function',
        code: 'def my_move():\n\t# put your hero steps here\n\nmy_move()  # call it to run!',
        tip: "Tip: Don't forget the () and colon : after the function name, and indent inside with Tab!",
      },
      starterCode:
        '# Define a clear_hall() function with def, then use it to clear all 3 side hallways!\n',
      solutionCode:
        'def clear_hall():\n' +
        '\thero.move_right(1)\n' +
        '\thero.attack("down")\n' +
        '\thero.move_down(2)\n' +
        '\thero.move_up(2)\n' +
        '\thero.move_right(2)\n\n' +
        'for i in range(3):\n' +
        '\tclear_hall()\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        { label: 'Define a function named clear_hall using def', kind: 'hasFunctionDef', fnName: 'clear_hall' },
      ],
      availableCommands: [
        'hero.move_right(steps)',
        'hero.move_down(steps)',
        'hero.move_up(steps)',
        'hero.attack()',
      ],
    },
    {
      id: 'fn-2',
      order: 26,
      unitId: 'fn-def',
      isUnitIntro: false,
      nodeLabel: 'Functions 2',
      title: 'Dungeon 26: Twin Guard Rooms',
      concept: 'Reusing Functions',
      objectiveText: 'Define a `clear_room()` function with `def` and call it twice to clear both deep guard rooms and reach the exit!',
      map: [
        '#############',
        '#...........#',
        '#H.........E#',
        '##O####O#####',
        '##.####.#####',
        '##C####C#####',
        '##^####^#####',
        '#############',
      ],
      ogres: [
        { x: 2, y: 3, hp: 1, name: 'Citadel Guard 1' },
        { x: 7, y: 3, hp: 1, name: 'Citadel Guard 2' },
      ],
      hints: [
        'Each room is 3 tiles deep (coin is at `move_down(3)`—don’t step onto the spikes 1 tile deeper!).',
        'Inside `clear_room()`: `move_right(1)`, `attack("down")`, `move_down(3)`, `move_up(3)`, `move_right(4)`.',
        'Call `clear_room()` twice to reach the exit!',
      ],
      snippetHelper: {
        title: 'Calling a Function Twice',
        code: 'def clear_room():\n\t# clear 1 room and walk to the next\n\nclear_room()\nclear_room()',
        tip: 'Tip: Both rooms are 5 tiles apart (1 step into the room + 4 steps to the next room)!',
      },
      starterCode:
        '# Define clear_room() with def, then call it twice to clear both rooms and reach the exit!\n',
      solutionCode:
        'def clear_room():\n' +
        '\thero.move_right(1)\n' +
        '\thero.attack("down")\n' +
        '\thero.move_down(3)\n' +
        '\thero.move_up(3)\n' +
        '\thero.move_right(4)\n\n' +
        'clear_room()\n' +
        'clear_room()\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        { label: 'Define a function named clear_room using def', kind: 'hasFunctionDef', fnName: 'clear_room' },
      ],
      availableCommands: [
        'hero.move_right(steps)',
        'hero.move_down(steps)',
        'hero.move_up(steps)',
        'hero.attack()',
      ],
    },
    {
      id: 'fn-3',
      order: 27,
      unitId: 'fn-params',
      isUnitIntro: true,
      nodeLabel: 'Parameters 1',
      title: 'Dungeon 27: Deep Hallways',
      concept: '1 Parameter',
      objectiveText: 'Write a `raid(depth)` function with 1 parameter so it can clear all 3 side hallways—even though each hallway goes deeper!',
      map: [
        '############',
        '#..........#',
        '#H........E#',
        '##O##O##O###',
        '##C##.##.###',
        '##^##C##.###',
        '#####^##C###',
        '############',
      ],
      ogres: [
        { x: 2, y: 3, hp: 1, name: 'Hall Guard 1' },
        { x: 5, y: 3, hp: 1, name: 'Hall Guard 2' },
        { x: 8, y: 3, hp: 1, name: 'Hall Guard 3' },
      ],
      hints: [
        'Define `def raid(depth):` with `depth` inside the `()`.',
        'Inside `raid(depth)`, attack the 1-HP ogre, then use `hero.move_down(depth)` and `hero.move_up(depth)` to grab the coin without hitting the spikes!',
        'Call `raid(2)`, `raid(3)`, and `raid(4)` one after another to reach the exit.',
      ],
      snippetHelper: {
        title: 'How to Add 1 Parameter to a Function',
        code: 'def my_move(steps):\n\thero.move_down(steps)\n\thero.move_up(steps)\n\nmy_move(2)',
        tip: "Tip: Put the parameter name inside (), don't forget the colon :, and pass a number like 2 when you call it!",
      },
      starterCode:
        '# Define raid(depth) with 1 parameter, then call it for depths 2, 3, and 4!\n',
      solutionCode:
        'def raid(depth):\n' +
        '\thero.move_right(1)\n' +
        '\thero.attack()\n' +
        '\thero.move_down(depth)\n' +
        '\thero.move_up(depth)\n' +
        '\thero.move_right(2)\n\n' +
        'raid(2)\n' +
        'raid(3)\n' +
        'raid(4)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      requiredConstructs: ['Parameter'],
      customObjectives: [
        { label: 'Define a function named raid using def', kind: 'hasFunctionDef', fnName: 'raid' },
      ],
      availableCommands: [
        'hero.move_right(steps)',
        'hero.move_down(steps)',
        'hero.move_up(steps)',
        'hero.attack()',
      ],
    },
    {
      id: 'fn-4',
      order: 28,
      unitId: 'fn-params',
      isUnitIntro: false,
      nodeLabel: 'Parameters 2',
      title: 'Dungeon 28: The Ogre Vault',
      concept: '2 Parameters',
      objectiveText: 'Write a 2-parameter function `unlock_vault(a, b)` to open the Vault gate (`20`), beat the 3-HP Vault Captain, handle the cyan tile, and exit!',
      map: [
        '#############',
        '#....#......#',
        '#....#......#',
        '#H.C.G.O...E#',
        '#....#...C..#',
        '#....#......#',
        '#############',
      ],
      ogres: [{ x: 7, y: 3, hp: 3, name: 'Vault Captain' }],
      gates: [{ x: 5, y: 3, code: 20, clue: '4 * 5' }],
      randomTiles: [
        {
          x: 8,
          y: 3,
          options: ['trap', 'coin'],
          label: 'This cyan tile will randomly be Spikes or a Coin behind the Captain!',
        },
      ],
      hints: [
        'Move right `3`, call `unlock_vault(4, 5)` to open the gate (`4 * 5 = 20`), then move right `2`.',
        'Beat the 3-HP Vault Captain with `defeat_ogre()` (or `while hero.sees_ogre(): hero.attack()`), then step right `1`.',
        'Check `if hero.sees_spikes():` to go down `1`, right `3`, up `1` (otherwise step right `3`), then right `1` to exit!',
      ],
      snippetHelper: {
        title: 'How to Use 2 Parameters',
        code: 'def unlock_vault(a, b):\n\thero.unlock(a * b)\n\nunlock_vault(4, 5)',
        tip: "Tip: Separate parameter names with a comma inside (), and don't forget the colon : at the end!",
      },
      starterCode:
        '# Write a 2-parameter function unlock_vault(a, b) to unlock the gate (4 * 5 = 20),\n' +
        '# defeat the 3-HP Vault Captain, and handle the cyan random tile!\n',
      solutionCode:
        'def unlock_vault(a, b):\n' +
        '\thero.unlock(a * b)\n\n' +
        'def defeat_ogre():\n' +
        '\twhile hero.sees_ogre():\n' +
        '\t\thero.attack()\n\n' +
        'hero.move_right(3)\n' +
        'unlock_vault(4, 5)\n' +
        'hero.move_right(2)\n' +
        'defeat_ogre()\n' +
        'hero.move_right(1)\n\n' +
        'if hero.sees_spikes():\n' +
        '\thero.move_down(1)\n' +
        '\thero.move_right(3)\n' +
        '\thero.move_up(1)\n' +
        'else:\n' +
        '\thero.move_right(3)\n\n' +
        'hero.move_right(1)\n',
      winConditions: { reachExit: true, minCoins: 2, defeatAllOgres: true },
      requiredConstructs: ['Parameter', 'While', 'If'],
      customObjectives: [
        {
          label: 'Define unlock_vault(a, b) with 2 parameters',
          kind: 'hasFunctionDef',
          fnName: 'unlock_vault',
        },
      ],
      availableCommands: [
        'hero.unlock(code)',
        'hero.sees_ogre()',
        'hero.sees_spikes()',
        'hero.attack()',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
        'hero.move_up(steps)',
      ],
    },
    {
      id: 'fn-boss',
      order: 29,
      unitId: 'fn-boss',
      isUnitIntro: true,
      nodeLabel: 'Final Boss',
      title: "Dungeon 29: The Ogre King's Keep",
      concept: 'Final Boss Mastery',
      objectiveText:
        'Use everything you learned to unlock the gate (`15`), survive the cyan mystery tile (Spikes or Ogre!), defeat the 4-HP Ogre King, grab at least 5 coins, and escape!',
      map: [
        '###############',
        '#....#........#',
        '#H.O.G.....O..#',
        '#..C.#..C....##',
        '#..^.#..^..#C##',
        '#....#.....#.##',
        '#....#.....#C##',
        '#....#.....#E##',
        '###############',
      ],
      ogres: [
        { x: 3, y: 2, hp: 2, name: 'Iron Guard' },
        { x: 11, y: 2, hp: 4, name: 'Ogre King' },
      ],
      gates: [{ x: 5, y: 2, code: 15, clue: '3 * 5' }],
      randomTiles: [
        {
          x: 8,
          y: 2,
          options: ['trap', 'ogre'],
          label: 'This cyan tile will randomly be Spikes or a Guard Ogre each run!',
          ogreName: 'Hall Sentry',
          ogreHp: 1,
        },
      ],
      hints: [
        'Room 1: Beat the 2-HP Iron Guard, dip down `1` (spikes are below!) for the coin, unlock gate `15` with `unlock_gate(key_a, key_b)`, and step right `2`.',
        'Room 2: Use `for i in range(4):` with `if / elif / else` (`hero.sees_ogre()`, `hero.sees_spikes()`) to pass the cyan mystery tile and beat the 4-HP Ogre King!',
        'Room 3: Walk `while not hero.at_exit(): hero.move_down(1)` to grab the final 2 coins and finish with `won = hero.coins >= 5`!',
      ],
      snippetHelper: {
        title: 'Boss Battle Code Patterns',
        code: 'def beat_ogre():\n\twhile hero.sees_ogre():\n\t\thero.attack()\n\nfor i in range(4):\n\tif hero.sees_ogre():\n\t\t# ...',
        tip: "Tip: Double-check your colons : and Tabs—code inside a loop inside a function needs TWO Tabs!",
      },
      starterCode:
        '# Final Boss: use variables, operators, if/elif/else, for & while loops, and functions with parameters!\n' +
        '# Gate clue: 3 * 5\n',
      solutionCode:
        'def unlock_gate(a, b):\n' +
        '\thero.unlock(a * b)\n\n' +
        'def defeat_ogre():\n' +
        '\twhile hero.sees_ogre():\n' +
        '\t\thero.attack()\n\n' +
        'def loot_below(depth):\n' +
        '\thero.move_down(depth)\n' +
        '\thero.move_up(depth)\n\n' +
        'key_a = 3\n' +
        'key_b = 5\n\n' +
        'hero.move_right(1)\n' +
        'defeat_ogre()\n' +
        'hero.move_right(1)\n' +
        'loot_below(1)\n' +
        'hero.move_right(1)\n' +
        'unlock_gate(key_a, key_b)\n' +
        'hero.move_right(2)\n\n' +
        'for i in range(4):\n' +
        '\tif hero.sees_ogre():\n' +
        '\t\tdefeat_ogre()\n' +
        '\t\thero.move_right(2)\n' +
        '\telif hero.sees_spikes():\n' +
        '\t\thero.move_down(1)\n' +
        '\t\thero.move_right(2)\n' +
        '\t\thero.move_up(1)\n' +
        '\telse:\n' +
        '\t\thero.move_right(1)\n\n' +
        'while not hero.at_exit():\n' +
        '\thero.move_down(1)\n\n' +
        'won = hero.coins >= 5\n' +
        'hero.say(won)\n',
      winConditions: { reachExit: true, minCoins: 5, defeatAllOgres: true },
      requiredConstructs: [
        'Variable',
        'Arithmetic',
        'Comparison',
        'If',
        'ElifOrElse',
        'For',
        'While',
        'FunctionDef',
        'Parameter',
      ],
      availableCommands: [
        'hero.move_right(steps)',
        'hero.move_left(steps)',
        'hero.move_up(steps)',
        'hero.move_down(steps)',
        'hero.attack()',
        'hero.sees_ogre()',
        'hero.sees_spikes()',
        'hero.unlock(code)',
        'hero.at_exit()',
        'hero.say(message)',
        'hero.coins',
      ],
    },
  ],
};
