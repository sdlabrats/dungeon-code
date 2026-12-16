// @ts-check

/**
 * Sandboxed AST Python Interpreter.
 * Executes type-checked Python ASTs in isolation against a DungeonWorld instance.
 */

const MAX_AST_STEPS = 5000;
const MAX_CALL_DEPTH = 64;

export class RuntimeSandboxError extends Error {
  /**
   * @param {string} message
   * @param {number} line
   * @param {number} col
   * @param {'runtime' | 'sandbox'} [kind]
   */
  constructor(message, line, col, kind = 'runtime') {
    super(message);
    this.line = line;
    this.col = col;
    this.kind = kind;
  }
}

class ReturnSignal {
  /** @param {any} value */
  constructor(value) {
    this.value = value;
  }
}
class BreakSignal {}
class ContinueSignal {}

class Env {
  /** @param {Env | null} [parent] */
  constructor(parent = null) {
    this.parent = parent;
    /** @type {Map<string, any>} */
    this.vars = new Map();
  }

  /** @param {string} name */
  has(name) {
    if (this.vars.has(name)) return true;
    return this.parent ? this.parent.has(name) : false;
  }

  /**
   * @param {string} name
   * @param {number} line
   * @param {number} col
   */
  get(name, line, col) {
    if (this.vars.has(name)) return this.vars.get(name);
    if (this.parent) return this.parent.get(name, line, col);
    throw new RuntimeSandboxError(`NameError: '${name}' is not defined`, line, col);
  }

  /**
   * @param {string} name
   * @param {any} val
   */
  set(name, val) {
    this.vars.set(name, val);
  }
}

/** @param {any} v */
function isTruthy(v) {
  if (v === null || v === false || v === 0) return false;
  if (typeof v === 'string' && v.length === 0) return false;
  if (Array.isArray(v) && v.length === 0) return false;
  return true;
}

/** @param {any} v */
export function pyStr(v) {
  if (v === null) return 'None';
  if (v === true) return 'True';
  if (v === false) return 'False';
  if (Array.isArray(v)) return '[' + v.map((x) => (typeof x === 'string' ? `'${x}'` : pyStr(x))).join(', ') + ']';
  return String(v);
}

/**
 * @param {{ type: 'Program', body: any[] }} ast
 * @param {import('../engine/world.js').DungeonWorld} world
 */
export function executePythonAst(ast, world) {
  let steps = 0;
  let callDepth = 0;

  /**
   * @param {number} line
   * @param {number} col
   */
  function tick(line, col) {
    steps += 1;
    if (steps > MAX_AST_STEPS) {
      throw new RuntimeSandboxError(
        `SandboxError: execution exceeded ${MAX_AST_STEPS} steps (possible infinite loop)`,
        line,
        col,
        'sandbox'
      );
    }
    if (world.hero.defeated) {
      throw new BreakSignal();
    }
  }

  const globalEnv = new Env(null);

  // Safe builtins
  globalEnv.set('range', (/** @type {any[]} */ ...args) => {
    if (args.length < 1 || args.length > 3) {
      throw new Error(`TypeError: range() takes 1 to 3 arguments, got ${args.length}`);
    }
    for (const a of args) {
      if (typeof a !== 'number' || !Number.isInteger(a)) {
        throw new Error(`TypeError: range() arguments must be integers`);
      }
    }
    let start = 0;
    let stop = 0;
    let step = 1;
    if (args.length === 1) {
      stop = args[0];
    } else if (args.length === 2) {
      start = args[0];
      stop = args[1];
    } else {
      start = args[0];
      stop = args[1];
      step = args[2];
    }
    if (step === 0) throw new Error('ValueError: range() arg 3 must not be zero');
    /** @type {number[]} */
    const out = [];
    if (step > 0) {
      for (let i = start; i < stop; i += step) {
        out.push(i);
        if (out.length > 2000) throw new Error('SandboxError: range() too large');
      }
    } else {
      for (let i = start; i > stop; i += step) {
        out.push(i);
        if (out.length > 2000) throw new Error('SandboxError: range() too large');
      }
    }
    return out;
  });

  globalEnv.set('len', (/** @type {any} */ obj) => {
    if (typeof obj === 'string' || Array.isArray(obj)) return obj.length;
    throw new Error(`TypeError: object has no len()`);
  });
  globalEnv.set('abs', (/** @type {number} */ x) => Math.abs(x));
  globalEnv.set('min', (/** @type {number[]} */ ...args) => Math.min(...args));
  globalEnv.set('max', (/** @type {number[]} */ ...args) => Math.max(...args));
  globalEnv.set('round', (/** @type {number} */ x, /** @type {number} */ d = 0) => {
    const f = 10 ** d;
    return Math.round(x * f) / f;
  });
  globalEnv.set('int', (/** @type {any} */ x) => {
    const n = parseInt(String(x), 10);
    if (Number.isNaN(n)) throw new Error(`ValueError: invalid literal for int(): '${x}'`);
    return n;
  });
  globalEnv.set('float', (/** @type {any} */ x) => {
    const n = parseFloat(String(x));
    if (Number.isNaN(n)) throw new Error(`ValueError: could not convert string to float: '${x}'`);
    return n;
  });
  globalEnv.set('str', (/** @type {any} */ x) => pyStr(x));
  globalEnv.set('bool', (/** @type {any} */ x) => isTruthy(x));
  globalEnv.set('print', (/** @type {any[]} */ ...args) => {
    world.logs.push(args.map(pyStr).join(' '));
    return null;
  });

  // Preset dynamic variables injected by the level
  for (const [k, v] of Object.entries(world.presetVars || {})) {
    globalEnv.set(k, v);
  }

  // Hero object proxy
  const heroObj = {
    __isHero: true,
    move_right: (/** @type {number} */ stepsArg = 1, /** @type {number} */ line = 0) => {
      world.move('right', stepsArg, line);
      return null;
    },
    move_left: (/** @type {number} */ stepsArg = 1, /** @type {number} */ line = 0) => {
      world.move('left', stepsArg, line);
      return null;
    },
    move_up: (/** @type {number} */ stepsArg = 1, /** @type {number} */ line = 0) => {
      world.move('up', stepsArg, line);
      return null;
    },
    move_down: (/** @type {number} */ stepsArg = 1, /** @type {number} */ line = 0) => {
      world.move('down', stepsArg, line);
      return null;
    },
    attack: (/** @type {string} */ dir = 'ahead', /** @type {number} */ line = 0) =>
      world.attack(dir, line),
    sees_ogre: (/** @type {string} */ dir = 'ahead') => world.seesOgre(dir),
    sees_spikes: (/** @type {string} */ dir = 'ahead') => world.sense(dir) === 'trap',
    path_clear: (/** @type {string} */ dir = 'ahead') => world.canMove(dir),
    sense: (/** @type {string} */ dir = 'ahead') => world.sense(dir),
    can_move: (/** @type {string} */ dir = 'ahead') => world.canMove(dir),
    at_exit: () => world.atExit(),
    ogre_hp: (/** @type {string} */ dir = 'ahead') => world.ogreHp(dir),
    unlock: (
      /** @type {number} */ code,
      /** @type {string} */ dir = 'ahead',
      /** @type {number} */ line = 0
    ) => world.unlock(code, dir, line),
    say: (/** @type {any} */ msg, /** @type {number} */ line = 0) => {
      world.say(pyStr(msg), line);
      return null;
    },
  };
  globalEnv.set('hero', heroObj);

  /**
   * @param {any[]} stmts
   * @param {Env} env
   */
  function execBlock(stmts, env) {
    for (const stmt of stmts) {
      execStmt(stmt, env);
      if (world.hero.defeated) break;
    }
  }

  /**
   * @param {any} stmt
   * @param {Env} env
   */
  function execStmt(stmt, env) {
    tick(stmt.line, stmt.col);
    switch (stmt.type) {
      case 'Pass':
        return;
      case 'Break':
        throw new BreakSignal();
      case 'Continue':
        throw new ContinueSignal();
      case 'Return': {
        const val = stmt.value ? evalExpr(stmt.value, env) : null;
        throw new ReturnSignal(val);
      }
      case 'ExprStmt':
        evalExpr(stmt.expr, env);
        return;

      case 'Assign': {
        if (!stmt.value) {
          if (stmt.target.type === 'Name' && !env.has(stmt.target.id)) {
            env.set(stmt.target.id, null);
          }
          return;
        }
        const val = evalExpr(stmt.value, env);
        if (stmt.target.type === 'Name') {
          env.set(stmt.target.id, val);
        } else if (stmt.target.type === 'Subscript') {
          const arr = evalExpr(stmt.target.object, env);
          const idx = evalExpr(stmt.target.index, env);
          if (!Array.isArray(arr)) {
            throw new RuntimeSandboxError('TypeError: object does not support item assignment', stmt.line, stmt.col);
          }
          const realIdx = idx < 0 ? arr.length + idx : idx;
          if (realIdx < 0 || realIdx >= arr.length) {
            throw new RuntimeSandboxError('IndexError: list assignment index out of range', stmt.line, stmt.col);
          }
          arr[realIdx] = val;
        }
        return;
      }

      case 'AugAssign': {
        if (stmt.target.type !== 'Name') {
          throw new RuntimeSandboxError('Unsupported augmented assignment target', stmt.line, stmt.col);
        }
        const cur = env.get(stmt.target.id, stmt.line, stmt.col);
        const rhs = evalExpr(stmt.value, env);
        const next = applyBinaryOp(stmt.op, cur, rhs, stmt.line, stmt.col);
        env.set(stmt.target.id, next);
        return;
      }

      case 'If': {
        if (isTruthy(evalExpr(stmt.test, env))) {
          execBlock(stmt.body, env);
        } else if (stmt.orelse.length > 0) {
          execBlock(stmt.orelse, env);
        }
        return;
      }

      case 'For': {
        const iterable = evalExpr(stmt.iter, env);
        const items = typeof iterable === 'string' ? iterable.split('') : iterable;
        if (!Array.isArray(items)) {
          throw new RuntimeSandboxError(`TypeError: object is not iterable`, stmt.line, stmt.col);
        }
        for (const item of items) {
          tick(stmt.line, stmt.col);
          env.set(stmt.target, item);
          try {
            execBlock(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
          if (world.hero.defeated) break;
        }
        return;
      }

      case 'While': {
        while (isTruthy(evalExpr(stmt.test, env))) {
          tick(stmt.line, stmt.col);
          try {
            execBlock(stmt.body, env);
          } catch (sig) {
            if (sig instanceof BreakSignal) break;
            if (sig instanceof ContinueSignal) continue;
            throw sig;
          }
          if (world.hero.defeated) break;
        }
        return;
      }

      case 'FunctionDef': {
        const fnObj = {
          __pyFunc: true,
          name: stmt.name,
          params: stmt.params,
          body: stmt.body,
          closure: env,
          line: stmt.line,
        };
        env.set(stmt.name, fnObj);
        return;
      }
    }
  }

  /**
   * @param {string} op
   * @param {any} a
   * @param {any} b
   * @param {number} line
   * @param {number} col
   */
  function applyBinaryOp(op, a, b, line, col) {
    switch (op) {
      case '+':
        if (Array.isArray(a) && Array.isArray(b)) return a.concat(b);
        return a + b;
      case '-':
        return a - b;
      case '*':
        if (typeof a === 'string' && typeof b === 'number') return a.repeat(Math.max(0, b));
        if (typeof b === 'string' && typeof a === 'number') return b.repeat(Math.max(0, a));
        return a * b;
      case '/':
        if (b === 0) throw new RuntimeSandboxError('ZeroDivisionError: division by zero', line, col);
        return a / b;
      case '//':
        if (b === 0) throw new RuntimeSandboxError('ZeroDivisionError: integer division by zero', line, col);
        return Math.floor(a / b);
      case '%':
        if (b === 0) throw new RuntimeSandboxError('ZeroDivisionError: modulo by zero', line, col);
        return ((a % b) + b) % b;
      case '**':
        return a ** b;
      default:
        throw new RuntimeSandboxError(`Unsupported operator '${op}'`, line, col);
    }
  }

  /**
   * @param {any} expr
   * @param {Env} env
   * @returns {any}
   */
  function evalExpr(expr, env) {
    tick(expr.line || 1, expr.col || 1);
    switch (expr.type) {
      case 'Literal':
        return expr.value;

      case 'FString':
        return expr.parts
          .map((/** @type {any} */ p) =>
            p.kind === 'text' ? p.value : pyStr(evalExpr(p.expr, env))
          )
          .join('');

      case 'ListLiteral':
        return expr.elements.map((/** @type {any} */ e) => evalExpr(e, env));

      case 'Name':
        return env.get(expr.id, expr.line, expr.col);

      case 'UnaryOp': {
        const val = evalExpr(expr.operand, env);
        if (expr.op === 'not') return !isTruthy(val);
        if (expr.op === '-') return -val;
        if (expr.op === '+') return +val;
        return val;
      }

      case 'BinaryOp': {
        const l = evalExpr(expr.left, env);
        const r = evalExpr(expr.right, env);
        return applyBinaryOp(expr.op, l, r, expr.line, expr.col);
      }

      case 'BoolOp': {
        const l = evalExpr(expr.left, env);
        if (expr.op === 'and') return isTruthy(l) ? evalExpr(expr.right, env) : l;
        return isTruthy(l) ? l : evalExpr(expr.right, env);
      }

      case 'Compare': {
        let leftVal = evalExpr(expr.left, env);
        for (let i = 0; i < expr.ops.length; i++) {
          const op = expr.ops[i];
          const rightVal = evalExpr(expr.comparators[i], env);
          let ok = false;
          if (op === '==') ok = leftVal === rightVal;
          else if (op === '!=') ok = leftVal !== rightVal;
          else if (op === '<') ok = leftVal < rightVal;
          else if (op === '<=') ok = leftVal <= rightVal;
          else if (op === '>') ok = leftVal > rightVal;
          else if (op === '>=') ok = leftVal >= rightVal;
          else if (op === 'in') {
            ok = Array.isArray(rightVal)
              ? rightVal.includes(leftVal)
              : typeof rightVal === 'string'
                ? rightVal.includes(String(leftVal))
                : false;
          } else if (op === 'not in') {
            ok = Array.isArray(rightVal)
              ? !rightVal.includes(leftVal)
              : typeof rightVal === 'string'
                ? !rightVal.includes(String(leftVal))
                : true;
          }
          if (!ok) return false;
          leftVal = rightVal;
        }
        return true;
      }

      case 'Attribute': {
        const obj = evalExpr(expr.object, env);
        if (obj && obj.__isHero) {
          if (expr.attr === 'coins') return world.hero.coins;
          if (expr.attr === 'x') return world.hero.x;
          if (expr.attr === 'y') return world.hero.y;
          if (typeof obj[expr.attr] === 'function') {
            return { __heroMethod: expr.attr, fn: obj[expr.attr] };
          }
          throw new RuntimeSandboxError(`AttributeError: Hero has no '${expr.attr}'`, expr.line, expr.col);
        }
        if (Array.isArray(obj)) {
          if (expr.attr === 'append') return (/** @type {any} */ v) => { obj.push(v); return null; };
          if (expr.attr === 'pop') return () => obj.pop();
        }
        throw new RuntimeSandboxError(`AttributeError: no attribute '${expr.attr}'`, expr.line, expr.col);
      }

      case 'Subscript': {
        const obj = evalExpr(expr.object, env);
        const idx = evalExpr(expr.index, env);
        if (!Array.isArray(obj) && typeof obj !== 'string') {
          throw new RuntimeSandboxError('TypeError: object is not subscriptable', expr.line, expr.col);
        }
        const realIdx = idx < 0 ? obj.length + idx : idx;
        if (realIdx < 0 || realIdx >= obj.length) {
          throw new RuntimeSandboxError('IndexError: index out of range', expr.line, expr.col);
        }
        return obj[realIdx];
      }

      case 'Call': {
        const callee = evalExpr(expr.callee, env);
        const posArgs = expr.args.map((/** @type {any} */ a) => evalExpr(a, env));
        /** @type {Record<string, any>} */
        const kwMap = {};
        for (const kw of expr.kwargs) {
          kwMap[kw.name] = evalExpr(kw.value, env);
        }

        // Hero method wrapper
        if (callee && callee.__heroMethod) {
          try {
            const name = callee.__heroMethod;
            if (name === 'unlock') {
              const code = kwMap.code !== undefined ? kwMap.code : posArgs[0];
              const dir = kwMap.direction !== undefined ? kwMap.direction : (posArgs[1] ?? 'ahead');
              return callee.fn(code, dir, expr.line);
            }
            if (name === 'say') {
              const msg = kwMap.message !== undefined ? kwMap.message : posArgs[0];
              return callee.fn(msg, expr.line);
            }
            if (
              name === 'attack' ||
              name === 'sees_ogre' ||
              name === 'sees_spikes' ||
              name === 'path_clear' ||
              name === 'sense' ||
              name === 'can_move' ||
              name === 'ogre_hp'
            ) {
              const dir = kwMap.direction !== undefined ? kwMap.direction : (posArgs[0] ?? 'ahead');
              return callee.fn(dir, expr.line);
            }
            if (name === 'at_exit') {
              return callee.fn();
            }
            // move_right / left / up / down
            const stepsArg = kwMap.steps !== undefined ? kwMap.steps : (posArgs[0] ?? 1);
            return callee.fn(stepsArg, expr.line);
          } catch (err) {
            throw new RuntimeSandboxError(
              err instanceof Error ? err.message : String(err),
              expr.line,
              expr.col
            );
          }
        }

        // User-defined Python function
        if (callee && callee.__pyFunc) {
          callDepth += 1;
          if (callDepth > MAX_CALL_DEPTH) {
            throw new RuntimeSandboxError(
              `RecursionError: maximum call depth (${MAX_CALL_DEPTH}) exceeded`,
              expr.line,
              expr.col,
              'sandbox'
            );
          }
          const fnEnv = new Env(callee.closure);
          const params = callee.params;
          for (let i = 0; i < params.length; i++) {
            const p = params[i];
            if (i < posArgs.length) {
              fnEnv.set(p.name, posArgs[i]);
            } else if (Object.prototype.hasOwnProperty.call(kwMap, p.name)) {
              fnEnv.set(p.name, kwMap[p.name]);
            } else if (p.defaultValue) {
              fnEnv.set(p.name, evalExpr(p.defaultValue, callee.closure));
            } else {
              throw new RuntimeSandboxError(
                `TypeError: '${callee.name}()' missing argument '${p.name}'`,
                expr.line,
                expr.col
              );
            }
          }
          let returnVal = null;
          try {
            execBlock(callee.body, fnEnv);
          } catch (sig) {
            if (sig instanceof ReturnSignal) {
              returnVal = sig.value;
            } else {
              callDepth -= 1;
              throw sig;
            }
          }
          callDepth -= 1;
          return returnVal;
        }

        // Builtin JS function
        if (typeof callee === 'function') {
          try {
            return callee(...posArgs);
          } catch (err) {
            throw new RuntimeSandboxError(
              err instanceof Error ? err.message : String(err),
              expr.line,
              expr.col
            );
          }
        }

        throw new RuntimeSandboxError(`TypeError: object is not callable`, expr.line, expr.col);
      }

      default:
        return null;
    }
  }

  try {
    execBlock(ast.body, globalEnv);
  } catch (sig) {
    if (sig instanceof BreakSignal) {
      // Stopped early due to hero HP <= 0
    } else {
      throw sig;
    }
  }
}
