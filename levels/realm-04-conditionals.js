// @ts-check

/** @type {import('../src/types.js').RealmDef} */
export default {
  id: 'realm-conditionals',
  order: 2,
  title: 'Shadowcrypt',
  subtitle: 'Realm 2 • Conditionals',
  description:
    'Start slow with simple if checks, add a battle cry, branch with else, sense floor spikes, and master if / elif / else!',
  accentColor: '#a855f7',
  accentSoft: 'rgba(168, 85, 247, 0.18)',
  badgeIcon: '⚡',
  units: {
    'cond-if': {
      title: 'Unit 1: First Steps with if',
      lesson: {
        heading: 'Checking Ahead with if',
        summary:
          'Cyan mystery tiles change every time you press Run! Use `if hero.sees_ogre():` so your hero only swings their sword when an ogre actually appears—and you can shout a battle cry with `hero.say()`!',
        cheatSheet: {
          title: 'How a Simple if Block Works',
          items: [
            '`hero.sees_ogre()` gives `True` if an ogre is right next to you.',
            'Write `if hero.sees_ogre():` (don’t forget the `:`), then press Tab for lines inside.',
            '`hero.say("Attack!")` makes your hero shout a battle cry!',
          ],
        },
        exampleCode:
          'hero.move_right(2)\n\nif hero.sees_ogre():\n\thero.attack()\n\nhero.move_right(6)',
      },
    },
    'cond-else': {
      title: 'Unit 2: Two-Way Choices (if / else)',
      lesson: {
        heading: 'Adding a Plan B with else',
        summary:
          'Now that you know `if`, you can add `else:` right underneath it! When `if hero.sees_ogre():` is `True`, the `if` lines run. When it is `False`, the `else:` lines run instead!',
        cheatSheet: {
          title: 'How if / else Works',
          items: [
            '`if hero.sees_ogre():` runs when an ogre is standing there.',
            '`else:` runs only when there is NO ogre (don’t forget the `:` after `else:`!).',
            'Keep `if` and `else:` lined up on the left, and indent their actions with Tab.',
          ],
        },
        exampleCode:
          'if hero.sees_ogre():\n\thero.attack()\nelse:\n\thero.say("Clear!")',
      },
    },
    'cond-spikes': {
      title: 'Unit 3: Spotting Spikes (sees_spikes)',
      lesson: {
        heading: 'Dodging Mystery Spikes',
        summary:
          'Your hero can also spot sharp floor spikes using `hero.sees_spikes()`! Use `if hero.sees_spikes():` to step around spikes, and `else:` to walk straight ahead when it is safe.',
        cheatSheet: {
          title: 'Using hero.sees_spikes()',
          items: [
            '`hero.sees_spikes()` gives `True` when floor spikes are right in front of you.',
            'Detour around spikes inside `if hero.sees_spikes():` (down, right, up).',
            'Walk straight ahead inside `else:` when the tile is safe!',
          ],
        },
        exampleCode:
          'if hero.sees_spikes():\n\thero.move_down(1)\n\thero.move_right(2)\n\thero.move_up(1)\nelse:\n\thero.move_right(2)',
      },
    },
    'cond-elif': {
      title: 'Unit 4: Three-Way Choices (if / elif / else)',
      lesson: {
        heading: 'Three-Way Choices with elif',
        summary:
          'What if a cyan tile could be THREE different things—an Ogre, Spikes, or a Coin? `elif` (short for "else if") lets your hero check for spikes right after checking for an ogre!',
        cheatSheet: {
          title: 'Combining if, elif, and else',
          items: [
            '`if hero.sees_ogre():` attacks an ogre.',
            '`elif hero.sees_spikes():` walks around floor spikes.',
            '`else:` walks straight when neither danger is there!',
          ],
        },
        exampleCode:
          'if hero.sees_ogre():\n\thero.attack()\nelif hero.sees_spikes():\n\thero.move_down(1)\nelse:\n\thero.move_right(1)',
      },
    },
  },
  levels: [
    {
      id: 'cond-1',
      order: 5,
      unitId: 'cond-if',
      isUnitIntro: true,
      nodeLabel: 'If 1',
      title: 'Dungeon 5: The Surprise Guard',
      concept: 'Simple if Statement',
      objectiveText:
        'Walk to the cyan tile, check for an ogre with `if hero.sees_ogre():`, attack if one spawned, and walk to the exit!',
      map: [
        '###########',
        '#.........#',
        '#H.......E#',
        '#.........#',
        '###########',
      ],
      randomTiles: [
        {
          x: 4,
          y: 2,
          options: ['ogre', 'empty'],
          label: 'This cyan tile will randomly be an Ogre or Empty Floor each run!',
          ogreName: 'Surprise Ogre',
          ogreHp: 1,
        },
      ],
      hints: [
        'Move right `2` steps to stand right next to the cyan tile.',
        'Write `if hero.sees_ogre():` with `hero.attack()` indented by a Tab underneath.',
        'Un-indent back to the left edge and call `hero.move_right(6)` to reach the exit!',
      ],
      snippetHelper: {
        title: 'How to Write an if Statement',
        code: 'if hero.sees_ogre():\n\thero.attack()',
        tip: "Tip: Don't forget the colon : at the end of if, and press Tab before hero.attack()!",
      },
      starterCode:
        '# Move 2 steps right, check with if hero.sees_ogre():, then walk 6 steps to the exit!\n' +
        'hero.move_right(2)\n',
      solutionCode:
        'hero.move_right(2)\n\n' +
        'if hero.sees_ogre():\n' +
        '\thero.attack()\n\n' +
        'hero.move_right(6)\n',
      winConditions: { reachExit: true, defeatAllOgres: true },
      customObjectives: [
        {
          label: 'Check for an ogre with if hero.sees_ogre():',
          kind: 'ifChecksMethod',
          methodName: 'sees_ogre',
        },
        { label: 'Attack inside the if block', kind: 'attackInIf' },
      ],
      availableCommands: ['hero.sees_ogre()', 'hero.attack()', 'hero.move_right(steps)'],
    },
    {
      id: 'cond-2',
      order: 6,
      unitId: 'cond-if',
      isUnitIntro: false,
      nodeLabel: 'If 2',
      title: 'Dungeon 6: Battle Cry!',
      concept: 'if + Battle Cry',
      objectiveText:
        'Use `if hero.sees_ogre():` to shout `"Attack!"` (any caps!) before attacking, grab the coins, and exit!',
      map: [
        '###########',
        '#.........#',
        '#H....C..E#',
        '#.........#',
        '###########',
      ],
      randomTiles: [
        {
          x: 4,
          y: 2,
          options: ['ogre', 'coin'],
          label: 'This cyan tile will randomly be an Ogre or a Coin each run!',
          ogreName: 'Crypt Guard',
          ogreHp: 1,
        },
      ],
      hints: [
        'Move right `2` steps to stand next to the cyan tile.',
        'Inside `if hero.sees_ogre():`, call `hero.say("Attack!")` (any capitalization works!) and `hero.attack()`.',
        'After the `if` block, move right `6` steps to grab the coin and step onto the exit!',
      ],
      snippetHelper: {
        title: 'Battle Cry Inside an if Block',
        code: 'if hero.sees_ogre():\n\thero.say("Attack!")\n\thero.attack()',
        tip: 'Tip: Put both hero.say("Attack!") and hero.attack() indented with Tab under if!',
      },
      starterCode:
        '# Move 2 steps right, shout "Attack!" inside your if block if you see an ogre, and exit!\n' +
        'hero.move_right(2)\n',
      solutionCode:
        'hero.move_right(2)\n\n' +
        'if hero.sees_ogre():\n' +
        '\thero.say("Attack!")\n' +
        '\thero.attack()\n\n' +
        'hero.move_right(6)\n',
      winConditions: { reachExit: true, minCoins: 1, defeatAllOgres: true },
      customObjectives: [
        {
          label: 'Check for an ogre with if hero.sees_ogre():',
          kind: 'ifChecksMethod',
          methodName: 'sees_ogre',
        },
        {
          label: 'Shout battle cry "Attack!" with hero.say() (any caps)',
          kind: 'sayMatches',
          text: 'attack!',
        },
        { label: 'Attack inside the if block', kind: 'attackInIf' },
      ],
      availableCommands: [
        'hero.sees_ogre()',
        'hero.say(message)',
        'hero.attack()',
        'hero.move_right(steps)',
      ],
    },
    {
      id: 'cond-3',
      order: 7,
      unitId: 'cond-else',
      isUnitIntro: true,
      nodeLabel: 'If / Else 1',
      title: 'Dungeon 7: All Clear!',
      concept: 'if / else',
      objectiveText:
        'Add an `else:` branch! Attack if an ogre spawned; otherwise say `"Clear!"` (any caps!) and reach the exit.',
      map: [
        '###########',
        '#.........#',
        '#H....C..E#',
        '#.........#',
        '###########',
      ],
      randomTiles: [
        {
          x: 4,
          y: 2,
          options: ['ogre', 'coin'],
          label: 'This cyan tile will randomly be an Ogre or a Coin each run!',
          ogreName: 'Mystery Ogre',
          ogreHp: 1,
        },
      ],
      hints: [
        'Move right `2` steps to stand next to the cyan tile.',
        'Write `if hero.sees_ogre(): hero.attack()` and `else: hero.say("Clear!")`.',
        'Un-indent and move right `6` steps to collect the coin and reach the exit!',
      ],
      snippetHelper: {
        title: 'How to Write if / else',
        code: 'if hero.sees_ogre():\n\thero.attack()\nelse:\n\thero.say("Clear!")',
        tip: "Tip: Don't forget the colons : after BOTH if and else, and keep them lined up!",
      },
      starterCode:
        '# Move 2 steps right, handle the mystery tile with if / else, then move 6 steps to exit!\n' +
        'hero.move_right(2)\n',
      solutionCode:
        'hero.move_right(2)\n\n' +
        'if hero.sees_ogre():\n' +
        '\thero.attack()\n' +
        'else:\n' +
        '\thero.say("Clear!")\n\n' +
        'hero.move_right(6)\n',
      winConditions: { reachExit: true, minCoins: 1, defeatAllOgres: true },
      customObjectives: [
        {
          label: 'Check for an ogre with if hero.sees_ogre():',
          kind: 'ifChecksMethod',
          methodName: 'sees_ogre',
        },
        { label: 'Add an else: branch when safe', kind: 'hasElse' },
        { label: 'Say "Clear!" with hero.say() (any caps)', kind: 'sayMatches', text: 'clear!' },
      ],
      availableCommands: [
        'hero.sees_ogre()',
        'hero.attack()',
        'hero.say(message)',
        'hero.move_right(steps)',
      ],
    },
    {
      id: 'cond-4',
      order: 8,
      unitId: 'cond-spikes',
      isUnitIntro: true,
      nodeLabel: 'If / Else 2',
      title: 'Dungeon 8: Watch Your Step',
      concept: 'Sensing Spikes',
      objectiveText:
        'The cyan tile randomly spawns Spikes or a Coin! Check with `if hero.sees_spikes():` to go around spikes, or `else:` to walk straight!',
      map: [
        '###########',
        '#.........#',
        '#H.C.....E#',
        '#.........#',
        '#.........#',
        '###########',
      ],
      randomTiles: [
        {
          x: 5,
          y: 2,
          options: ['trap', 'coin'],
          label: 'This cyan tile will randomly be Spikes or a Coin each run!',
        },
      ],
      hints: [
        'Move right `3` steps to grab the first coin and stand next to the cyan tile.',
        'If `hero.sees_spikes()`: go down `1`, right `2`, up `1`, then right `3` to the exit!',
        'Otherwise (`else:`): `hero.move_right(5)` walks straight over the tile to the exit!',
      ],
      snippetHelper: {
        title: 'Going Around Spikes with if / else',
        code: 'if hero.sees_spikes():\n\thero.move_down(1)\n\thero.move_right(2)\n\thero.move_up(1)\n\thero.move_right(3)\nelse:\n\thero.move_right(5)',
        tip: 'Tip: Use hero.sees_spikes() inside if to dodge spikes safely!',
      },
      starterCode:
        '# Move 3 steps right to the cyan tile, dodge spikes with if / else, and exit!\n' +
        'hero.move_right(3)\n',
      solutionCode:
        'hero.move_right(3)\n\n' +
        'if hero.sees_spikes():\n' +
        '\thero.move_down(1)\n' +
        '\thero.move_right(2)\n' +
        '\thero.move_up(1)\n' +
        '\thero.move_right(3)\n' +
        'else:\n' +
        '\thero.move_right(5)\n',
      winConditions: { reachExit: true, minCoins: 1 },
      customObjectives: [
        {
          label: 'Check for spikes with if hero.sees_spikes():',
          kind: 'ifChecksMethod',
          methodName: 'sees_spikes',
        },
        { label: 'Walk straight in an else: branch', kind: 'hasElse' },
      ],
      availableCommands: [
        'hero.sees_spikes()',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
        'hero.move_up(steps)',
      ],
    },
    {
      id: 'cond-5',
      order: 9,
      unitId: 'cond-elif',
      isUnitIntro: true,
      nodeLabel: 'Elif 1',
      title: 'Dungeon 9: Mystery Hazard',
      concept: 'if / elif / else',
      objectiveText:
        'Now the cyan tile can be an Ogre, Spikes, OR a Coin! Combine everything with `if / elif / else` to handle all 3 outcomes.',
      map: [
        '###########',
        '#.........#',
        '#H.C.....E#',
        '#.........#',
        '#.........#',
        '###########',
      ],
      randomTiles: [
        {
          x: 5,
          y: 2,
          options: ['ogre', 'trap', 'coin'],
          label: 'This cyan tile will randomly be an Ogre, Spikes, or a Coin each run!',
          ogreName: 'Gate Ogre',
          ogreHp: 1,
        },
      ],
      hints: [
        'Move right `3` steps to grab the coin and stand next to the cyan tile.',
        'If `hero.sees_ogre()`: `hero.attack()` and `hero.move_right(5)`.',
        'Elif `hero.sees_spikes()`: go down `1`, right `2`, up `1`, then right `3`! Else: `hero.move_right(5)`.',
      ],
      snippetHelper: {
        title: 'How to Write if / elif / else',
        code: 'if hero.sees_ogre():\n\t# handle ogre\nelif hero.sees_spikes():\n\t# go around spikes\nelse:\n\t# walk straight',
        tip: "Tip: Don't forget the colons : after if, elif, and else—and keep all three lined up!",
      },
      starterCode:
        '# Walk 3 steps right to the cyan tile, then handle Ogre, Spikes, or Coin with if / elif / else!\n' +
        'hero.move_right(3)\n',
      solutionCode:
        'hero.move_right(3)\n\n' +
        'if hero.sees_ogre():\n' +
        '\thero.attack()\n' +
        '\thero.move_right(5)\n' +
        'elif hero.sees_spikes():\n' +
        '\thero.move_down(1)\n' +
        '\thero.move_right(2)\n' +
        '\thero.move_up(1)\n' +
        '\thero.move_right(3)\n' +
        'else:\n' +
        '\thero.move_right(5)\n',
      winConditions: { reachExit: true, minCoins: 1, defeatAllOgres: true },
      customObjectives: [
        {
          label: 'Check for an ogre with if hero.sees_ogre():',
          kind: 'ifChecksMethod',
          methodName: 'sees_ogre',
        },
        {
          label: 'Check for spikes with elif hero.sees_spikes():',
          kind: 'elifChecksMethod',
          methodName: 'sees_spikes',
        },
        { label: 'Handle safe floor with else:', kind: 'hasElse' },
      ],
      availableCommands: [
        'hero.sees_ogre()',
        'hero.sees_spikes()',
        'hero.attack()',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
        'hero.move_up(steps)',
      ],
    },
    {
      id: 'cond-6',
      order: 10,
      unitId: 'cond-elif',
      isUnitIntro: false,
      nodeLabel: 'Elif 2',
      title: 'Dungeon 10: Crypt Gate',
      concept: 'Gate + if / elif / else',
      objectiveText:
        'Unlock gate `12`, then handle the cyan tile (Ogre, Spikes, or Coin) using `if / elif / else` to escape Shadowcrypt!',
      map: [
        '###########',
        '#..#......#',
        '#H.GC....E#',
        '#..#......#',
        '#..#......#',
        '###########',
      ],
      gates: [{ x: 3, y: 2, code: 12, clue: '12' }],
      randomTiles: [
        {
          x: 6,
          y: 2,
          options: ['ogre', 'trap', 'coin'],
          label: 'This cyan tile will randomly be an Ogre, Spikes, or a Coin each run!',
          ogreName: 'Crypt Ogre',
          ogreHp: 1,
        },
      ],
      hints: [
        'Move right `1`, call `hero.unlock(12)`, then move right `3` to `(5,2)` (right next to the cyan tile!).',
        'If `hero.sees_ogre()`: `hero.attack()` and `hero.move_right(4)`.',
        'Elif `hero.sees_spikes()`: down `1`, right `2`, up `1`, right `2`! Else: `hero.move_right(4)`.',
      ],
      snippetHelper: {
        title: 'Three-Way Choice (if / elif / else)',
        code: 'if hero.sees_ogre():\n\t# handle ogre\nelif hero.sees_spikes():\n\t# go around spikes\nelse:\n\t# walk straight',
        tip: 'Tip: Unlock gate 12 first, walk 3 steps to the cyan tile, then branch with if / elif / else!',
      },
      starterCode: '# Open gate 12, walk to the cyan tile, and handle Ogre, Spikes, or Coin!\n',
      solutionCode:
        'hero.move_right(1)\n' +
        'hero.unlock(12)\n' +
        'hero.move_right(3)\n\n' +
        'if hero.sees_ogre():\n' +
        '\thero.attack()\n' +
        '\thero.move_right(4)\n' +
        'elif hero.sees_spikes():\n' +
        '\thero.move_down(1)\n' +
        '\thero.move_right(2)\n' +
        '\thero.move_up(1)\n' +
        '\thero.move_right(2)\n' +
        'else:\n' +
        '\thero.move_right(4)\n',
      winConditions: { reachExit: true, minCoins: 1, defeatAllOgres: true },
      customObjectives: [
        {
          label: 'Check for an ogre with if hero.sees_ogre():',
          kind: 'ifChecksMethod',
          methodName: 'sees_ogre',
        },
        {
          label: 'Check for spikes with elif hero.sees_spikes():',
          kind: 'elifChecksMethod',
          methodName: 'sees_spikes',
        },
        { label: 'Handle safe floor with else:', kind: 'hasElse' },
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
  ],
};
