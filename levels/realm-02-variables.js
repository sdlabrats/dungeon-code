// @ts-check

/** @type {import('../src/types.js').RealmDef} */
export default {
  id: 'realm-variables',
  order: 4,
  title: 'Ember Vaults',
  subtitle: 'Realm 4 • Variables',
  description:
    'Store numbers in named variables, update them when paths change, and use secret dungeon variables to unlock vaults.',
  accentColor: '#10b981',
  accentSoft: 'rgba(16, 185, 129, 0.18)',
  badgeIcon: '📦',
  units: {
    'var-store': {
      title: 'Unit 1: Creating & Using Variables',
      lesson: {
        heading: 'Variables: Named Boxes for Numbers',
        summary:
          'A variable is a labeled box that holds a value—like `steps = 4`. Once you create a variable, you can put its name inside `hero.move_right(steps)` instead of typing the number each time!',
        cheatSheet: {
          title: 'How Variables Work',
          items: [
            'Create a variable with `=`: `steps = 4`.',
            'Use it inside a command: `hero.move_right(steps)`.',
            'You can make multiple variables with different names, like `across = 4` and `down = 3`.',
          ],
        },
        exampleCode: 'steps = 4\nhero.move_right(steps)\nhero.move_down(steps)',
      },
    },
    'var-update': {
      title: 'Unit 2: Updating & Secret Variables',
      lesson: {
        heading: 'Updating Variables & Secret Vault Codes',
        summary:
          'You can change what is inside a variable anytime—just assign it a new number later (like `steps = 3`, then `steps = 5`). Some dungeons also hand you a built-in secret variable like `gate_code` whose number changes every run!',
        cheatSheet: {
          title: 'Updating & Using Secret Variables',
          items: [
            'Update a variable anytime: write `steps = 3`, then later `steps = 5`.',
            'When a dungeon gives you a secret variable like `gate_code`, pass it directly to `hero.unlock(gate_code)`.',
          ],
        },
        exampleCode:
          'steps = 3\nhero.move_right(steps)\nsteps = 5\nhero.move_right(steps)',
      },
    },
  },
  levels: [
    {
      id: 'var-1',
      order: 16,
      unitId: 'var-store',
      isUnitIntro: true,
      nodeLabel: 'Variables 1',
      title: 'Dungeon 16: Twin Hallways',
      concept: 'Creating Variables',
      objectiveText:
        'Make a variable named `steps` equal to `4`, then use `steps` with your move commands to grab both coins and reach the exit!',
      map: [
        '###########',
        '#H...C....#',
        '#.........#',
        '#.........#',
        '#.........#',
        '#....C...E#',
        '###########',
      ],
      hints: [
        'Start by writing `steps = 4` on the first line.',
        'Call `hero.move_right(steps)` and `hero.move_down(steps)` to grab both coins.',
        'Finish with `hero.move_right(steps)` one more time to reach the exit!',
      ],
      snippetHelper: {
        title: 'How to Make and Use a Variable',
        code: 'steps = 4\nhero.move_right(steps)',
        tip: 'Tip: Every turn in this dungeon is 4 steps long—reuse your steps variable for all 3 moves!',
      },
      starterCode: '# Make a variable named steps = 4 and use it with your move commands!\n',
      solutionCode:
        'steps = 4\n' +
        'hero.move_right(steps)\n' +
        'hero.move_down(steps)\n' +
        'hero.move_right(steps)\n',
      winConditions: { reachExit: true, collectAllCoins: true },
      customObjectives: [
        { label: 'Make a variable named steps', kind: 'hasVar', varName: 'steps' },
        { label: 'Use steps with a move command', kind: 'varInMove', varName: 'steps' },
      ],
      availableCommands: ['hero.move_right(steps)', 'hero.move_down(steps)'],
    },
    {
      id: 'var-2',
      order: 17,
      unitId: 'var-store',
      isUnitIntro: false,
      nodeLabel: 'Variables 2',
      title: 'Dungeon 17: Across and Down',
      concept: 'Multiple Variables',
      objectiveText:
        'Make two variables named `across` (`4`) and `down` (`3`), and use both with your move commands to beat the ogre, collect all coins, and exit!',
      map: [
        '###########',
        '#H..C.O...#',
        '#.........#',
        '#........C#',
        '#........E#',
        '#.........#',
        '###########',
      ],
      ogres: [{ x: 6, y: 1, hp: 1, name: 'Vault Guard' }],
      hints: [
        'Create two variables: `across = 4` and `down = 3`.',
        'Call `hero.move_right(across)`, `hero.attack()`, then `hero.move_right(across)` again.',
        'Finish with `hero.move_down(down)` to collect the last coin and reach the exit!',
      ],
      snippetHelper: {
        title: 'Using Two Variables',
        code: 'across = 4\ndown = 3\nhero.move_right(across)',
        tip: 'Tip: Check the Objectives list to make sure you used both across and down!',
      },
      starterCode: '# Make variables named across and down, then use both to beat the ogre and exit!\n',
      solutionCode:
        'across = 4\n' +
        'down = 3\n\n' +
        'hero.move_right(across)\n' +
        'hero.attack()\n' +
        'hero.move_right(across)\n' +
        'hero.move_down(down)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        { label: 'Make a variable named across', kind: 'hasVar', varName: 'across' },
        { label: 'Make a variable named down', kind: 'hasVar', varName: 'down' },
        { label: 'Use across with a move command', kind: 'varInMove', varName: 'across' },
        { label: 'Use down with a move command', kind: 'varInMove', varName: 'down' },
      ],
      availableCommands: ['hero.move_right(steps)', 'hero.move_down(steps)', 'hero.attack()'],
    },
    {
      id: 'var-3',
      order: 18,
      unitId: 'var-update',
      isUnitIntro: true,
      nodeLabel: 'Variables 3',
      title: 'Dungeon 18: Changing Paths',
      concept: 'Updating Variables',
      objectiveText:
        'Make a variable named `steps` equal to `3`, move right and down, then update `steps` to `5` to reach the exit!',
      map: [
        '###########',
        '#H.C......#',
        '#.........#',
        '#.........#',
        '#...C.....#',
        '#........E#',
        '###########',
      ],
      hints: [
        'Start with `steps = 3`, then call `hero.move_right(steps)` and `hero.move_down(steps)`.',
        'Update your variable by writing `steps = 5` on a new line!',
        'Finish with `hero.move_right(steps)` and `hero.move_down(1)` onto the exit.',
      ],
      snippetHelper: {
        title: 'Updating a Variable',
        code: 'steps = 3\nhero.move_right(steps)\nsteps = 5  # replaces 3 with 5!',
        tip: 'Tip: Assigning steps = 5 replaces the old number inside steps!',
      },
      starterCode: '# Set steps = 3, move right and down, then update steps = 5 to finish!\n',
      solutionCode:
        'steps = 3\n' +
        'hero.move_right(steps)\n' +
        'hero.move_down(steps)\n\n' +
        'steps = 5\n' +
        'hero.move_right(steps)\n' +
        'hero.move_down(1)\n',
      winConditions: { reachExit: true, collectAllCoins: true },
      customObjectives: [
        { label: 'Make a variable named steps', kind: 'hasVar', varName: 'steps' },
        { label: 'Update steps to a new number', kind: 'reassignedVar', varName: 'steps' },
        { label: 'Use steps with a move command', kind: 'varInMove', varName: 'steps' },
      ],
      availableCommands: ['hero.move_right(steps)', 'hero.move_down(steps)'],
    },
    {
      id: 'var-4',
      order: 19,
      unitId: 'var-update',
      isUnitIntro: false,
      nodeLabel: 'Variables 4',
      title: 'Dungeon 19: The Secret Code',
      concept: 'Secret Dungeon Variables',
      objectiveText:
        'Make a `steps` variable (`3`), use `gate_code` inside `hero.unlock(gate_code)` to open the random lock, defeat the Ember Guard, and escape!',
      map: [
        '###########',
        '#....#....#',
        '#H.C.GO..C#',
        '#....#....#',
        '#....#....#',
        '#....#...E#',
        '###########',
      ],
      ogres: [{ x: 6, y: 2, hp: 1, name: 'Ember Guard' }],
      gates: [
        {
          x: 5,
          y: 2,
          code: 12,
          codeFromVar: 'gate_code',
          codeFormula: 'identity',
          displayLabel: '?',
        },
      ],
      presetVariables: [
        {
          name: 'gate_code',
          min: 11,
          max: 25,
          label: 'Secret variable `gate_code` changes randomly (11–25) each run!',
        },
      ],
      hints: [
        'Set `steps = 3` and call `hero.move_right(steps)` to reach the gate.',
        'Call `hero.unlock(gate_code)` using the secret variable `gate_code` directly!',
        'Step right `1`, call `hero.attack()`, move right `4` for the coin, then `hero.move_down(steps)` to exit!',
      ],
      snippetHelper: {
        title: 'Using a Secret Variable',
        code: 'steps = 3\nhero.move_right(steps)\nhero.unlock(gate_code)',
        tip: 'Tip: gate_code already holds the random gate number—just pass gate_code inside hero.unlock()!',
      },
      starterCode:
        '# Make steps = 3, unlock the gate with gate_code, defeat the ogre, and exit!\n',
      solutionCode:
        'steps = 3\n' +
        'hero.move_right(steps)\n' +
        'hero.unlock(gate_code)\n' +
        'hero.move_right(1)\n' +
        'hero.attack()\n' +
        'hero.move_right(4)\n' +
        'hero.move_down(steps)\n',
      winConditions: { reachExit: true, collectAllCoins: true, defeatAllOgres: true },
      customObjectives: [
        { label: 'Make a variable named steps', kind: 'hasVar', varName: 'steps' },
        { label: 'Use steps with a move command', kind: 'varInMove', varName: 'steps' },
        { label: 'Use gate_code inside hero.unlock()', kind: 'varInUnlock', varName: 'gate_code' },
      ],
      availableCommands: [
        'gate_code (secret variable!)',
        'hero.unlock(code)',
        'hero.attack()',
        'hero.move_right(steps)',
        'hero.move_down(steps)',
      ],
    },
  ],
};
