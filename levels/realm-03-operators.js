// @ts-check

/** @type {import('../src/types.js').RealmDef} */
export default {
  id: 'realm-operators',
  order: 3,
  title: 'Ironworks',
  subtitle: 'Realm 3 • Operators',
  description:
    'Compare numbers (<, >, ==) inside conditionals and solve iron gate locks step-by-step using math operators (+, -, *, //).',
  accentColor: '#38bdf8',
  accentSoft: 'rgba(56, 189, 248, 0.18)',
  badgeIcon: '⚙',
  units: {
    'op-compare': {
      title: 'Unit 1: Comparing Numbers',
      lesson: {
        heading: 'Comparing Numbers (<, >, ==)',
        summary:
          'Check your coin pouch before moving on! Comparison symbols compare two numbers and give back `True` or `False` so your `if` statement knows whether you need another coin.',
        cheatSheet: {
          title: 'Checking Coins & Comparing Numbers',
          items: [
            '`hero.coins` gives the number of coins your hero has collected so far.',
            '`<` means less than (`1 < 2` is `True`), `>` means greater than (`5 > 2` is `True`)',
            '`==` checks if two numbers are equal (`2 == 2` is `True`), `!=` checks if NOT equal',
            '`>=` means greater or equal, `<=` means less or equal',
          ],
        },
        exampleCode:
          'hero.move_right(5)\n\nif hero.coins < 2:\n\thero.move_down(1)\n\thero.move_up(1)',
      },
    },
    'op-math': {
      title: 'Unit 2: Math Operators',
      lesson: {
        heading: 'Doing Math in Python',
        summary:
          'Python works just like a calculator! Start with simple `+` locks, then combine `*`, `-`, and `//` directly inside `hero.unlock(...)` to open math-locked iron gates.',
        cheatSheet: {
          title: 'The 4 Math Symbols',
          items: [
            '`+` adds numbers (`5 + 7` is `12`)',
            '`-` subtracts (`12 - 2` is `10`)',
            '`*` multiplies (`4 * 3` is `12`)',
            '`//` divides whole numbers (`20 // 2` is `10`)',
          ],
        },
        exampleCode: 'hero.move_right(3)\nhero.unlock(5 + 7)',
      },
    },
  },
  levels: [
    {
      id: 'op-3',
      order: 11,
      unitId: 'op-compare',
      isUnitIntro: true,
      nodeLabel: 'Compare 1',
      title: 'Dungeon 11: Counting Coins',
      concept: 'Comparison Operators',
      objectiveText:
        'The cyan tile might drop a coin—or nothing! Replace `False` with `hero.coins < 2` so your hero grabs the spare coin only when needed.',
      map: [
        '###########',
        '#.........#',
        '#H.C.....E#',
        '#.....C...#',
        '#.........#',
        '#.........#',
        '###########',
      ],
      randomTiles: [
        {
          x: 5,
          y: 2,
          options: ['coin', 'empty'],
          label: 'This cyan tile will randomly spawn a Coin or Empty Floor each run!',
        },
      ],
      hints: [
        'After moving right `5`, you have either `1` coin or `2` coins.',
        'Replace `False` with `hero.coins < 2` (or `hero.coins == 1`).',
        'When you have fewer than 2 coins, your hero dips down to grab the spare coin and reaches the exit with 2 coins!',
      ],
      snippetHelper: {
        title: 'How to Compare Numbers',
        code: 'if hero.coins < 2:\n\t# runs when coins is less than 2',
        tip: "Tip: Use == (not =) to check equality, and don't forget the colon : at the end!",
      },
      starterCode:
        '# The cyan tile might have a coin, or it might be empty!\n' +
        '# You need at least 2 coins. Replace False with a comparison (like hero.coins < 2):\n' +
        'hero.move_right(5)\n\n' +
        'if False:\n' +
        '\thero.move_down(1)\n' +
        '\thero.move_up(1)\n\n' +
        'hero.move_right(3)\n',
      solutionCode:
        'hero.move_right(5)\n\n' +
        'if hero.coins < 2:\n' +
        '\thero.move_down(1)\n' +
        '\thero.move_up(1)\n\n' +
        'hero.move_right(3)\n',
      winConditions: { reachExit: true, minCoins: 2 },
      customObjectives: [
        {
          label: 'Compare your coins (e.g. hero.coins < 2)',
          kind: 'usesComparison',
        },
      ],
      availableCommands: [
        'hero.coins',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
        'hero.move_up(steps)',
      ],
    },
    {
      id: 'op-4',
      order: 12,
      unitId: 'op-compare',
      isUnitIntro: false,
      nodeLabel: 'Compare 2',
      title: 'Dungeon 12: Three-Coin Toll',
      concept: 'Checking Coin Totals',
      objectiveText:
        'You need at least 3 coins! Walk past the cyan mystery tile and compare `hero.coins < 3` to grab the spare coin if you still need it.',
      map: [
        '###########',
        '#.........#',
        '#HC.C....E#',
        '#......C..#',
        '#.........#',
        '#.........#',
        '###########',
      ],
      randomTiles: [
        {
          x: 6,
          y: 2,
          options: ['coin', 'empty'],
          label: 'This cyan tile will randomly spawn a Coin or Empty Floor each run!',
        },
      ],
      hints: [
        'Move right `6` steps to reach `(7, 2)`—you will have `2` or `3` coins.',
        'Replace `False` with `hero.coins < 3` (or `hero.coins != 3`).',
        'Then move right `2` steps to reach the exit with 3 coins!',
      ],
      snippetHelper: {
        title: 'Checking Your Coin Total',
        code: 'if hero.coins < 3:\n\t# grab the spare coin!',
        tip: 'Tip: Both hero.coins < 3 and hero.coins != 3 work when you might have 2 or 3 coins!',
      },
      starterCode:
        '# You need 3 coins to clear this dungeon!\n' +
        '# Replace False with a comparison checking if you have fewer than 3 coins:\n' +
        'hero.move_right(6)\n\n' +
        'if False:\n' +
        '\thero.move_down(1)\n' +
        '\thero.move_up(1)\n\n' +
        'hero.move_right(2)\n',
      solutionCode:
        'hero.move_right(6)\n\n' +
        'if hero.coins < 3:\n' +
        '\thero.move_down(1)\n' +
        '\thero.move_up(1)\n\n' +
        'hero.move_right(2)\n',
      winConditions: { reachExit: true, minCoins: 3 },
      customObjectives: [
        {
          label: 'Compare your coins (e.g. hero.coins < 3)',
          kind: 'usesComparison',
        },
      ],
      availableCommands: [
        'hero.coins',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
        'hero.move_up(steps)',
      ],
    },
    {
      id: 'op-math-1',
      order: 13,
      unitId: 'op-math',
      isUnitIntro: true,
      nodeLabel: 'Math 1',
      title: 'Dungeon 13: First Math Lock',
      concept: 'Addition (+)',
      objectiveText:
        'Use `+` inside `hero.unlock(5 + 7)` to open the iron gate, collect both coins, and reach the exit!',
      map: [
        '###########',
        '#....#....#',
        '#H.C.G..C.#',
        '#....#....#',
        '#....#....#',
        '#....#...E#',
        '###########',
      ],
      gates: [{ x: 5, y: 2, code: 12, clue: '5 + 7', displayLabel: '5+7' }],
      hints: [
        'Move right `3` steps to grab the first coin and stand next to the gate.',
        'Call `hero.unlock(5 + 7)` so Python adds `5 + 7` for you!',
        'Move right `5` steps for the second coin, then down `3` steps to exit!',
      ],
      snippetHelper: {
        title: 'Using + Inside hero.unlock()',
        code: 'hero.unlock(5 + 7)',
        tip: 'Tip: Type 5 + 7 directly inside the parentheses—Python solves it automatically!',
      },
      starterCode: '# Walk 3 steps right to the gate, unlock it using 5 + 7, grab the coins, and exit!\n',
      solutionCode:
        'hero.move_right(3)\n' +
        'hero.unlock(5 + 7)\n' +
        'hero.move_right(5)\n' +
        'hero.move_down(3)\n',
      winConditions: { reachExit: true, collectAllCoins: true },
      customObjectives: [{ label: 'Use + addition inside your code', kind: 'usesArithmeticOp', op: '+' }],
      availableCommands: [
        'hero.unlock(code)',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
      ],
    },
    {
      id: 'op-1',
      order: 14,
      unitId: 'op-math',
      isUnitIntro: false,
      nodeLabel: 'Math 2',
      title: 'Dungeon 14: The Iron Gate',
      concept: 'Multiply & Subtract',
      objectiveText:
        'Use `*` and `-` (`4 * 3 - 2`) inside `hero.unlock(...)` to open the gate, beat the ogre, grab all coins, and exit!',
      map: [
        '###########',
        '#....#....#',
        '#H.C.GOC..#',
        '#....#....#',
        '#....#....#',
        '#....#...E#',
        '###########',
      ],
      ogres: [{ x: 6, y: 2, hp: 1, name: 'Snarl' }],
      gates: [{ x: 5, y: 2, code: 10, clue: '4 * 3 - 2', displayLabel: '4*3-2' }],
      hints: [
        'Walk right `3` steps to grab the coin and stand next to the gate.',
        'Call `hero.unlock(4 * 3 - 2)` so Python calculates `10` for you!',
        'Step right `1`, call `hero.attack()`, then move right `4` and down `3` to reach the exit!',
      ],
      snippetHelper: {
        title: 'Multiplying (*) & Subtracting (-)',
        code: 'hero.unlock(4 * 3 - 2)',
        tip: 'Tip: Python multiplies (*) before subtracting (-), just like in math class!',
      },
      starterCode:
        '# Stand next to the gate, unlock it with 4 * 3 - 2, beat the ogre, and exit!\n',
      solutionCode:
        'hero.move_right(3)\n' +
        'hero.unlock(4 * 3 - 2)\n' +
        'hero.move_right(1)\n' +
        'hero.attack()\n' +
        'hero.move_right(4)\n' +
        'hero.move_down(3)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        { label: 'Use * multiplication in your code', kind: 'usesArithmeticOp', op: '*' },
        { label: 'Use - subtraction in your code', kind: 'usesArithmeticOp', op: '-' },
      ],
      availableCommands: [
        'hero.unlock(code)',
        'hero.attack()',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
      ],
    },
    {
      id: 'op-2',
      order: 15,
      unitId: 'op-math',
      isUnitIntro: false,
      nodeLabel: 'Math 3',
      title: 'Dungeon 15: Twin Math Locks',
      concept: 'Division (//)',
      objectiveText:
        'Solve both math locks (`6 * 2 + 3` and `20 // 2`), defeat the Forge Guard, grab all coins, and escape Ironworks!',
      map: [
        '#############',
        '#...#...#...#',
        '#H.CGO.CG.C.#',
        '#...#...#...#',
        '#...#...#...#',
        '#...#...#..E#',
        '#############',
      ],
      ogres: [{ x: 5, y: 2, hp: 1, name: 'Forge Guard' }],
      gates: [
        { x: 4, y: 2, code: 15, clue: '6 * 2 + 3', displayLabel: '6*2+3' },
        { x: 8, y: 2, code: 10, clue: '20 // 2', displayLabel: '20//2' },
      ],
      hints: [
        'Move right `2` steps and unlock the first gate with `hero.unlock(6 * 2 + 3)`.',
        'Step right `1`, call `hero.attack()`, then move right `3` to stand next to the second gate.',
        'Unlock the second gate with `hero.unlock(20 // 2)`, then move right `4` and down `3` to exit!',
      ],
      snippetHelper: {
        title: 'Using // Whole-Number Division',
        code: 'hero.unlock(6 * 2 + 3)\n# ...\nhero.unlock(20 // 2)',
        tip: 'Tip: // divides whole numbers cleanly (20 // 2 equals 10)!',
      },
      starterCode:
        '# Unlock gate 1 (6 * 2 + 3), beat the ogre, unlock gate 2 (20 // 2), and exit!\n',
      solutionCode:
        'hero.move_right(2)\n' +
        'hero.unlock(6 * 2 + 3)\n' +
        'hero.move_right(1)\n' +
        'hero.attack()\n' +
        'hero.move_right(3)\n' +
        'hero.unlock(20 // 2)\n' +
        'hero.move_right(4)\n' +
        'hero.move_down(3)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        { label: 'Use * multiplication for Gate 1', kind: 'usesArithmeticOp', op: '*' },
        { label: 'Use // division for Gate 2', kind: 'usesArithmeticOp', op: '//' },
      ],
      availableCommands: [
        'hero.unlock(code)',
        'hero.attack()',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
      ],
    },
  ],
};
