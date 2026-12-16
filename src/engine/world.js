// @ts-check

/**
 * Deterministic Dungeon World simulation used by both the sandboxed Python worker and UI.
 */

/** @type {Record<'right' | 'left' | 'up' | 'down', {dx: number, dy: number}>} */
const DIR_DELTAS = {
  right: { dx: 1, dy: 0 },
  left: { dx: -1, dy: 0 },
  up: { dx: 0, dy: -1 },
  down: { dx: 0, dy: 1 },
};

export class DungeonWorld {
  /**
   * @param {import('../types.js').LevelDef} level
   * @param {{
   *   previewOnly?: boolean,
   *   forcedChoices?: Record<string, string>,
   *   forcedOgreHps?: Record<string, number>,
   *   forcedPresets?: Record<string, number>
   * }} [options]
   */
  constructor(level, options = {}) {
    const previewOnly = Boolean(options.previewOnly);
    const forcedChoices = options.forcedChoices || {};
    const forcedOgreHps = options.forcedOgreHps || {};
    const forcedPresets = options.forcedPresets || {};

    this.level = level;
    this.height = level.map.length;
    this.width = level.map[0] ? level.map[0].length : 0;

    /** @type {string[][]} */
    this.tiles = [];
    /** @type {import('../types.js').HeroState} */
    this.hero = { x: 1, y: 1, facing: 'right', defeated: false, coins: 0 };
    /** @type {import('../types.js').OgreState[]} */
    this.ogres = [];
    /** @type {import('../types.js').GateState[]} */
    this.gates = [];
    /** @type {Array<{x: number, y: number, collected: boolean}>} */
    this.coins = [];
    /** @type {Array<{x: number, y: number, options: string[], label: string, resolved?: string}>} */
    this.randomTiles = [];
    /** @type {Record<string, number>} */
    this.presetVars = {};
    this.exit = { x: 1, y: 1 };
    /** @type {string[]} */
    this.logs = [];
    /** @type {string[]} */
    this.spokenTexts = [];

    // Roll preset dynamic variables
    for (const pv of level.presetVariables || []) {
      if (!previewOnly) {
        const val =
          typeof forcedPresets[pv.name] === 'number'
            ? forcedPresets[pv.name]
            : pv.min + Math.floor(Math.random() * (pv.max - pv.min + 1));
        this.presetVars[pv.name] = val;
        this.logs.push(`🎲 Secret variable ${pv.name} = ${val}`);
      } else {
        this.presetVars[pv.name] = pv.min;
      }
    }

    let ogreIdx = 0;
    let gateIdx = 0;

    for (let y = 0; y < this.height; y++) {
      const rowStr = level.map[y];
      /** @type {string[]} */
      const row = [];
      for (let x = 0; x < this.width; x++) {
        const ch = rowStr[x] || '#';
        if (ch === '#') {
          row.push('wall');
        } else if (ch === 'E') {
          row.push('exit');
          this.exit = { x, y };
        } else if (ch === '^') {
          row.push('trap');
        } else if (ch === 'H') {
          row.push('floor');
          this.hero.x = x;
          this.hero.y = y;
        } else if (ch === 'C') {
          row.push('floor');
          this.coins.push({ x, y, collected: false });
        } else if (ch === 'O') {
          row.push('floor');
          const spec =
            (level.ogres || []).find((o) => o.x === x && o.y === y) ||
            (level.ogres || [])[ogreIdx];
          const key = `${x},${y}`;
          let hp = spec && spec.hp ? spec.hp : 1;
          let isRandomHp = false;
          if (spec && spec.randomHp) {
            isRandomHp = true;
            if (!previewOnly) {
              const [minHp, maxHp] = spec.randomHp;
              hp =
                typeof forcedOgreHps[key] === 'number'
                  ? forcedOgreHps[key]
                  : minHp + Math.floor(Math.random() * (maxHp - minHp + 1));
              this.logs.push(`🎲 ${spec.name || 'Ogre'} rolled ${hp} HP!`);
            } else {
              hp = spec.randomHp[1];
            }
          }
          const name = spec && spec.name ? spec.name : 'Ogre';
          this.ogres.push({
            id: `ogre-${ogreIdx + 1}`,
            name,
            x,
            y,
            hp,
            maxHp: hp,
            alive: true,
            isRandomHp,
            randomLabel: spec && spec.label ? spec.label : undefined,
          });
          ogreIdx += 1;
        } else if (ch === 'G') {
          row.push('floor');
          const spec =
            (level.gates || []).find((g) => g.x === x && g.y === y) ||
            (level.gates || [])[gateIdx];
          let gateCode = spec ? spec.code : 0;
          let displayLabel = spec && spec.displayLabel ? spec.displayLabel : undefined;
          if (spec && spec.codeFromVar && Object.prototype.hasOwnProperty.call(this.presetVars, spec.codeFromVar)) {
            const base = this.presetVars[spec.codeFromVar];
            gateCode = spec.codeFormula === 'double_plus_one' ? base * 2 + 1 : base;
            if (previewOnly) {
              displayLabel = spec.displayLabel || '?';
            } else {
              displayLabel = String(gateCode);
            }
          }
          this.gates.push({
            x,
            y,
            code: gateCode,
            clue: spec && spec.clue ? spec.clue : '',
            displayLabel,
            unlocked: false,
          });
          gateIdx += 1;
        } else {
          row.push('floor');
        }
      }
      this.tiles.push(row);
    }

    // Resolve or preview randomTiles
    for (const rt of level.randomTiles || []) {
      const key = `${rt.x},${rt.y}`;
      if (previewOnly) {
        this.randomTiles.push({
          x: rt.x,
          y: rt.y,
          options: rt.options.slice(),
          label: rt.label,
        });
      } else {
        const picked =
          forcedChoices[key] || rt.options[Math.floor(Math.random() * rt.options.length)];
        this.randomTiles.push({
          x: rt.x,
          y: rt.y,
          options: rt.options.slice(),
          label: rt.label,
          resolved: picked,
        });
        if (picked === 'ogre') {
          const hp = rt.ogreHp || 1;
          this.ogres.push({
            id: `ogre-rand-${rt.x}-${rt.y}`,
            name: rt.ogreName || 'Ogre',
            x: rt.x,
            y: rt.y,
            hp,
            maxHp: hp,
            alive: true,
          });
        } else if (picked === 'trap') {
          this.tiles[rt.y][rt.x] = 'trap';
        } else if (picked === 'coin') {
          this.coins.push({ x: rt.x, y: rt.y, collected: false });
        }
        const pretty =
          picked === 'ogre'
            ? 'Ogre'
            : picked === 'trap'
              ? 'Spikes'
              : picked === 'coin'
                ? 'Gold Coin'
                : 'Empty Floor';
        this.logs.push(`🎲 Random tile rolled: ${pretty}!`);
      }
    }

    // Total coins available = floor coins + 1 coin dropped per ogre
    this.totalCoinsAvailable = this.coins.length + this.ogres.length;

    /** @type {import('../types.js').ActionFrame[]} */
    this.frames = [
      {
        line: 0,
        type: 'start',
        message: `Entered ${level.title}`,
        snapshot: this.snapshot(),
      },
    ];
  }

  /** @returns {import('../types.js').WorldSnapshot} */
  snapshot() {
    return {
      width: this.width,
      height: this.height,
      tiles: this.tiles.map((r) => r.slice()),
      hero: { ...this.hero },
      ogres: this.ogres.map((o) => ({ ...o })),
      gates: this.gates.map((g) => ({ ...g })),
      coins: this.coins.map((c) => ({ ...c })),
      randomTiles: this.randomTiles.map((r) => ({ ...r, options: r.options.slice() })),
      exit: { ...this.exit },
      totalCoinsAvailable: this.totalCoinsAvailable,
    };
  }

  /**
   * @param {string} dir
   * @returns {'right' | 'left' | 'up' | 'down'}
   */
  resolveDirection(dir = 'ahead') {
    if (dir === 'ahead' || !dir) return this.hero.facing;
    if (dir === 'right' || dir === 'left' || dir === 'up' || dir === 'down') return dir;
    throw new Error(`ValueError: invalid direction '${dir}'. Use "right", "left", "up", "down", or "ahead".`);
  }

  /**
   * @param {'right' | 'left' | 'up' | 'down'} dir
   */
  adjacentCoord(dir) {
    const d = DIR_DELTAS[dir];
    return { x: this.hero.x + d.dx, y: this.hero.y + d.dy };
  }

  /**
   * @param {number} x
   * @param {number} y
   * @returns {import('../types.js').TileKind}
   */
  inspectTile(x, y) {
    if (y < 0 || y >= this.height || x < 0 || x >= this.width) return 'wall';
    const base = this.tiles[y][x];
    if (base === 'wall') return 'wall';
    const gate = this.gates.find((g) => g.x === x && g.y === y && !g.unlocked);
    if (gate) return 'gate';
    const ogre = this.ogres.find((o) => o.x === x && o.y === y && o.alive);
    if (ogre) return 'ogre';
    if (base === 'trap') return 'trap';
    const coin = this.coins.find((c) => c.x === x && c.y === y && !c.collected);
    if (coin) return 'coin';
    if (base === 'exit') return 'exit';
    return 'empty';
  }

  /**
   * Find all orthogonally adjacent living ogres and the direction to face each.
   * @returns {Array<{ogre: import('../types.js').OgreState, dir: 'right' | 'left' | 'up' | 'down'}>}
   */
  adjacentOgres() {
    /** @type {Array<{ogre: import('../types.js').OgreState, dir: 'right' | 'left' | 'up' | 'down'}>} */
    const found = [];
    /** @type {Array<'right' | 'left' | 'up' | 'down'>} */
    const dirs = ['right', 'left', 'up', 'down'];
    for (const d of dirs) {
      const { x, y } = this.adjacentCoord(d);
      const ogre = this.ogres.find((o) => o.x === x && o.y === y && o.alive);
      if (ogre) found.push({ ogre, dir: d });
    }
    return found;
  }

  /**
   * @param {string} [dir]
   * @returns {boolean}
   */
  seesOgre(dir = 'ahead') {
    if (!dir || dir === 'ahead') {
      return this.adjacentOgres().length > 0;
    }
    return this.sense(dir) === 'ogre';
  }

  /**
   * @param {string} [dir]
   * @returns {string}
   */
  sense(dir = 'ahead') {
    const resolved = this.resolveDirection(dir);
    const { x, y } = this.adjacentCoord(resolved);
    return this.inspectTile(x, y);
  }

  /**
   * @param {string} [dir]
   * @returns {boolean}
   */
  canMove(dir = 'ahead') {
    const kind = this.sense(dir);
    return kind !== 'wall' && kind !== 'gate' && kind !== 'ogre' && kind !== 'trap';
  }

  /**
   * @param {string} [dir]
   * @returns {number}
   */
  ogreHp(dir = 'ahead') {
    const resolved = this.resolveDirection(dir);
    const { x, y } = this.adjacentCoord(resolved);
    const ogre = this.ogres.find((o) => o.x === x && o.y === y && o.alive);
    return ogre ? ogre.hp : 0;
  }

  /** @returns {boolean} */
  atExit() {
    return this.hero.x === this.exit.x && this.hero.y === this.exit.y;
  }

  /**
   * @param {string} dir
   * @param {number} steps
   * @param {number} line
   */
  move(dir, steps, line) {
    if (!Number.isInteger(steps) || steps < 0) {
      throw new Error(`ValueError: steps must be a non-negative integer, got ${steps}`);
    }
    const resolved = this.resolveDirection(dir);
    this.hero.facing = resolved;

    for (let i = 0; i < steps; i++) {
      if (this.hero.defeated) break;
      const { x, y } = this.adjacentCoord(resolved);
      const tile = this.inspectTile(x, y);

      if (tile === 'wall') {
        this.frames.push({
          line,
          type: 'bump',
          message: `Blocked by stone wall at (${x}, ${y})`,
          targetTile: { x, y },
          popup: { x, y, text: 'Blocked', color: '#cbd5e1' },
          snapshot: this.snapshot(),
        });
        break;
      }

      if (tile === 'gate') {
        const gate = this.gates.find((g) => g.x === x && g.y === y && !g.unlocked);
        this.frames.push({
          line,
          type: 'bump',
          message: `Locked iron gate! ${gate && gate.clue ? `Clue: ${gate.clue}` : ''}`,
          targetTile: { x, y },
          popup: { x, y, text: 'Locked!', color: '#f59e0b' },
          snapshot: this.snapshot(),
        });
        break;
      }

      if (tile === 'ogre') {
        const ogre = this.ogres.find((o) => o.x === x && o.y === y && o.alive);
        this.hero.defeated = true;
        this.frames.push({
          line,
          type: 'bump',
          message: `${ogre ? ogre.name : 'Ogre'} defeated your hero!`,
          targetTile: { x, y },
          popup: { x: this.hero.x, y: this.hero.y, text: 'Defeated!', color: '#ef4444' },
          snapshot: this.snapshot(),
        });
        break;
      }

      // Move succeeds
      this.hero.x = x;
      this.hero.y = y;

      const coin = this.coins.find((c) => c.x === x && c.y === y && !c.collected);
      if (coin) {
        coin.collected = true;
        this.hero.coins += 1;
        this.frames.push({
          line,
          type: 'coin',
          message: `Picked up a gold coin! (Total: ${this.hero.coins})`,
          popup: { x, y, text: '+1 Coin', color: '#fbbf24' },
          snapshot: this.snapshot(),
        });
      } else if (tile === 'trap') {
        this.hero.defeated = true;
        this.frames.push({
          line,
          type: 'trap',
          message: `Stepped on floor spikes — defeated!`,
          popup: { x, y, text: 'Defeated!', color: '#ef4444' },
          snapshot: this.snapshot(),
        });
        break;
      } else {
        this.frames.push({
          line,
          type: 'move',
          snapshot: this.snapshot(),
        });
      }
    }
  }

  /**
   * @param {string} dir
   * @param {number} line
   * @returns {boolean}
   */
  attack(dir, line) {
    if (this.hero.defeated) return false;

    /** @type {'right' | 'left' | 'up' | 'down'} */
    let resolved;
    /** @type {import('../types.js').OgreState | undefined} */
    let ogre;
    /** @type {{x: number, y: number}} */
    let targetCoord;

    if (!dir || dir === 'ahead') {
      const nearby = this.adjacentOgres();
      if (nearby.length > 0) {
        const pick = nearby[Math.floor(Math.random() * nearby.length)];
        resolved = pick.dir;
        ogre = pick.ogre;
        targetCoord = { x: ogre.x, y: ogre.y };
      } else {
        resolved = this.hero.facing;
        targetCoord = this.adjacentCoord(resolved);
      }
    } else {
      resolved = this.resolveDirection(dir);
      targetCoord = this.adjacentCoord(resolved);
      ogre = this.ogres.find((o) => o.x === targetCoord.x && o.y === targetCoord.y && o.alive);
    }

    this.hero.facing = resolved;
    const { x, y } = targetCoord;

    if (!ogre) {
      this.frames.push({
        line,
        type: 'miss',
        message: `Hero swung ${resolved}, but no ogre was there.`,
        targetTile: { x, y },
        snapshot: this.snapshot(),
      });
      return false;
    }

    ogre.hp -= 1;
    if (ogre.hp <= 0) {
      ogre.hp = 0;
      ogre.alive = false;
      this.hero.coins += 1;
      this.frames.push({
        line,
        type: 'attack',
        message: `Defeated ${ogre.name}! (+1 Coin)`,
        targetTile: { x, y },
        popup: { x, y, text: 'Slain! +1 Coin', color: '#fbbf24' },
        snapshot: this.snapshot(),
      });
    } else {
      this.frames.push({
        line,
        type: 'attack',
        message: `Struck ${ogre.name}! (${ogre.hp}/${ogre.maxHp} HP left)`,
        targetTile: { x, y },
        popup: { x, y, text: '-1 HP', color: '#fb923c' },
        snapshot: this.snapshot(),
      });
    }
    return true;
  }

  /**
   * @param {number} code
   * @param {string} dir
   * @param {number} line
   * @returns {boolean}
   */
  unlock(code, dir, line) {
    const resolved = this.resolveDirection(dir);
    const { x, y } = this.adjacentCoord(resolved);
    let gate = this.gates.find((g) => g.x === x && g.y === y && !g.unlocked);

    if (!gate && dir === 'ahead') {
      // Check any adjacent locked gate if direction wasn't explicitly specified
      gate = this.gates.find(
        (g) => !g.unlocked && Math.abs(g.x - this.hero.x) + Math.abs(g.y - this.hero.y) === 1
      );
    }

    if (!gate) {
      this.frames.push({
        line,
        type: 'unlock_fail',
        message: `No locked gate adjacent to hero.`,
        snapshot: this.snapshot(),
      });
      return false;
    }

    if (gate.code === code) {
      gate.unlocked = true;
      this.frames.push({
        line,
        type: 'unlock',
        message: `Unlocked the iron gate with code ${code}!`,
        targetTile: { x: gate.x, y: gate.y },
        popup: { x: gate.x, y: gate.y, text: 'Unlocked!', color: '#4ade80' },
        snapshot: this.snapshot(),
      });
      return true;
    }

    this.frames.push({
      line,
      type: 'unlock_fail',
      message: `Wrong gate code (${code}). ${gate.clue ? `Clue: ${gate.clue}` : ''}`,
      targetTile: { x: gate.x, y: gate.y },
      popup: { x: gate.x, y: gate.y, text: 'Wrong Code', color: '#ef4444' },
      snapshot: this.snapshot(),
    });
    return false;
  }

  /**
   * @param {string} message
   * @param {number} line
   */
  say(message, line) {
    this.spokenTexts.push(message.trim().toLowerCase());
    this.logs.push(`Hero says: ${message}`);
    this.frames.push({
      line,
      type: 'say',
      speech: message,
      message: `Hero says: "${message}"`,
      snapshot: this.snapshot(),
    });
  }

  /**
   * Evaluate win conditions and required coding constructs.
   * @param {import('../types.js').ConstructSummary} constructs
   * @returns {{ levelWon: boolean, objectiveStatuses: Array<{label: string, passed: boolean}> }}
   */
  evaluateWin(constructs) {
    /** @type {Array<{label: string, passed: boolean}>} */
    const statuses = [];
    const wc = this.level.winConditions || {};

    // Check required coding concepts
    for (const req of this.level.requiredConstructs || []) {
      if (req === 'Variable') {
        statuses.push({ label: 'Use a variable', passed: constructs.hasVariable });
      } else if (req === 'TypeAnnotation') {
        statuses.push({
          label: 'Include type annotations (e.g. : int)',
          passed: constructs.hasTypeAnnotation,
        });
      } else if (req === 'Operator') {
        statuses.push({
          label: 'Use an operator (+, -, *, //, ==, >)',
          passed: constructs.hasOperator,
        });
      } else if (req === 'Arithmetic') {
        statuses.push({
          label: 'Use arithmetic operators (+, -, *, //)',
          passed: constructs.hasArithmetic,
        });
      } else if (req === 'Comparison') {
        statuses.push({
          label: 'Use a comparison operator (==, !=, <, >, <=, >=)',
          passed: constructs.hasComparison,
        });
      } else if (req === 'If') {
        statuses.push({ label: 'Use an if conditional', passed: constructs.hasIf });
      } else if (req === 'ElifOrElse') {
        statuses.push({
          label: 'Use elif or else branching',
          passed: constructs.hasElifOrElse,
        });
      } else if (req === 'For') {
        statuses.push({ label: 'Use a for loop', passed: constructs.hasFor });
      } else if (req === 'While') {
        statuses.push({ label: 'Use a while loop', passed: constructs.hasWhile });
      } else if (req === 'FunctionDef') {
        statuses.push({ label: 'Define a function with def', passed: constructs.hasFunctionDef });
      } else if (req === 'Parameter') {
        statuses.push({
          label: 'Use function parameters',
          passed: constructs.hasParameter,
        });
      } else if (req === 'Return') {
        statuses.push({ label: 'Return a value from a function', passed: constructs.hasReturn });
      }
    }

    const assigned = constructs.assignedVars || [];
    const reassigned = constructs.reassignedVars || [];
    const heroCalls = constructs.heroCalls || [];
    const ifTests = constructs.ifTestMethods || [];
    const elifTests = constructs.elifTestMethods || [];
    const ifBodyMethods = constructs.ifBodyMethods || [];
    const whileTests = constructs.whileTestMethods || [];
    const forBodyMethods = constructs.forBodyMethods || [];
    const funcNames = constructs.funcNames || [];
    const binaryOps = constructs.binaryOps || [];
    const allSpoken = new Set([...(constructs.sayTexts || []), ...this.spokenTexts]);

    for (const obj of this.level.customObjectives || []) {
      let passed = false;
      const vName = obj.varName || '';
      const mName = obj.methodName || '';
      if (obj.kind === 'hasVar') {
        passed = assigned.includes(vName);
      } else if (obj.kind === 'reassignedVar') {
        passed = reassigned.includes(vName);
      } else if (obj.kind === 'varInMove') {
        passed = heroCalls.some(
          (c) => c.method.startsWith('move_') && c.varNames.includes(vName)
        );
      } else if (obj.kind === 'varInUnlock') {
        passed = heroCalls.some(
          (c) => c.method === 'unlock' && c.varNames.includes(vName)
        );
      } else if (obj.kind === 'ifChecksMethod') {
        passed = mName ? ifTests.includes(mName) : constructs.hasIf;
      } else if (obj.kind === 'elifChecksMethod') {
        passed = mName ? elifTests.includes(mName) : elifTests.length > 0;
      } else if (obj.kind === 'hasElse') {
        passed = Boolean(constructs.hasElseBlock);
      } else if (obj.kind === 'attackInIf') {
        passed = ifBodyMethods.includes('attack');
      } else if (obj.kind === 'sayMatches') {
        const expected = (obj.text || '').trim().toLowerCase();
        const stripPunct = (/** @type {string} */ s) => s.replace(/[!?.]+$/g, '');
        passed = Array.from(allSpoken).some(
          (s) => s === expected || (expected.length > 0 && stripPunct(s) === stripPunct(expected))
        );
      } else if (obj.kind === 'hasFor') {
        passed = constructs.hasFor;
      } else if (obj.kind === 'moveInFor') {
        passed = constructs.hasFor && forBodyMethods.some((m) => m.startsWith('move_'));
      } else if (obj.kind === 'whileChecksMethod') {
        passed = mName ? whileTests.includes(mName) : constructs.hasWhile;
      } else if (obj.kind === 'hasFunctionDef') {
        passed = obj.fnName ? funcNames.includes(obj.fnName) : constructs.hasFunctionDef;
      } else if (obj.kind === 'usesArithmeticOp') {
        passed = obj.op ? binaryOps.includes(obj.op) : constructs.hasArithmetic;
      } else if (obj.kind === 'usesComparison') {
        passed = constructs.hasComparison;
      }
      statuses.push({ label: obj.label, passed });
    }

    if (wc.defeatAllOgres) {
      const aliveCount = this.ogres.filter((o) => o.alive).length;
      const totalOgres = this.ogres.length;
      statuses.push({
        label: `Defeat all ogres (${totalOgres - aliveCount}/${totalOgres})`,
        passed: aliveCount === 0,
      });
    }

    if (wc.collectAllCoins) {
      statuses.push({
        label: `Collect all coins (${this.hero.coins}/${this.totalCoinsAvailable})`,
        passed: this.hero.coins >= this.totalCoinsAvailable,
      });
    } else if (typeof wc.minCoins === 'number') {
      statuses.push({
        label: `Collect at least ${wc.minCoins} coins (${this.hero.coins}/${wc.minCoins})`,
        passed: this.hero.coins >= wc.minCoins,
      });
    }

    if (wc.reachExit !== false) {
      statuses.push({
        label: 'Reach the dungeon exit',
        passed: this.atExit(),
      });
    }

    const levelWon = !this.hero.defeated && statuses.every((s) => s.passed);
    return { levelWon, objectiveStatuses: statuses };
  }
}
