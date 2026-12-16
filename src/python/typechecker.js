// @ts-check

/**
 * Static Python Type Checker & AST Construct Analyzer.
 * Checks variables, operators, conditionals, loops, functions, parameters, and hero API calls.
 */

const SANDBOX_FORBIDDEN_BUILTINS = new Set([
  'eval',
  'exec',
  'open',
  '__import__',
  'compile',
  'getattr',
  'setattr',
  'delattr',
  'globals',
  'locals',
  'vars',
  'dir',
  'input',
  'breakpoint',
]);

/**
 * @typedef {Object} PyType
 * @property {'prim' | 'list' | 'union' | 'func' | 'obj' | 'any'} kind
 * @property {string} [name]
 * @property {PyType} [elem]
 * @property {PyType[]} [members]
 * @property {Array<{name: string, type: PyType, optional: boolean}>} [params]
 * @property {PyType} [returnType]
 * @property {boolean} [variadic]
 * @property {Record<string, PyType>} [attrs]
 */

/** @type {PyType} */ export const T_INT = { kind: 'prim', name: 'int' };
/** @type {PyType} */ export const T_FLOAT = { kind: 'prim', name: 'float' };
/** @type {PyType} */ export const T_STR = { kind: 'prim', name: 'str' };
/** @type {PyType} */ export const T_BOOL = { kind: 'prim', name: 'bool' };
/** @type {PyType} */ export const T_NONE = { kind: 'prim', name: 'None' };
/** @type {PyType} */ export const T_ANY = { kind: 'any' };

/**
 * @param {PyType} elem
 * @returns {PyType}
 */
export function makeListType(elem) {
  return { kind: 'list', elem };
}

/**
 * @param {PyType[]} members
 * @returns {PyType}
 */
export function makeUnionType(members) {
  /** @type {PyType[]} */
  const flat = [];
  for (const m of members) {
    if (m.kind === 'union' && m.members) {
      for (const inner of m.members) flat.push(inner);
    } else {
      flat.push(m);
    }
  }
  // Deduplicate by formatted name
  /** @type {Map<string, PyType>} */
  const unique = new Map();
  for (const item of flat) {
    unique.set(formatType(item), item);
  }
  const deduped = Array.from(unique.values());
  if (deduped.length === 1) return deduped[0];
  return { kind: 'union', members: deduped };
}

/**
 * @param {Array<{name: string, type: PyType, optional?: boolean}>} params
 * @param {PyType} returnType
 * @param {boolean} [variadic]
 * @returns {PyType}
 */
function makeFunc(params, returnType, variadic = false) {
  return {
    kind: 'func',
    params: params.map((p) => ({ name: p.name, type: p.type, optional: Boolean(p.optional) })),
    returnType,
    variadic,
  };
}

/**
 * @param {PyType} t
 * @returns {string}
 */
export function formatType(t) {
  if (!t || t.kind === 'any') return 'any';
  if (t.kind === 'prim') return t.name || 'unknown';
  if (t.kind === 'list') return `list[${formatType(t.elem || T_ANY)}]`;
  if (t.kind === 'union') return (t.members || []).map(formatType).join(' | ');
  if (t.kind === 'func') {
    const p = (t.params || [])
      .map((x) => `${x.name}: ${formatType(x.type)}${x.optional ? '?' : ''}`)
      .join(', ');
    return `(${p}) -> ${formatType(t.returnType || T_NONE)}`;
  }
  if (t.kind === 'obj') return t.name || 'object';
  return 'unknown';
}

/**
 * Returns true if value of type `actual` can be passed/assigned to `expected`.
 * In Python, `bool` is a subtype of `int`, and `int` widens to `float`.
 * @param {PyType} expected
 * @param {PyType} actual
 * @returns {boolean}
 */
export function isAssignable(expected, actual) {
  if (expected.kind === 'any' || actual.kind === 'any') return true;
  if (expected.kind === 'union' && expected.members) {
    return expected.members.some((m) => isAssignable(m, actual));
  }
  if (actual.kind === 'union' && actual.members) {
    return actual.members.every((m) => isAssignable(expected, m));
  }
  if (expected.kind === 'prim' && actual.kind === 'prim') {
    if (expected.name === actual.name) return true;
    if (expected.name === 'float' && (actual.name === 'int' || actual.name === 'bool')) return true;
    if (expected.name === 'int' && actual.name === 'bool') return true;
    return false;
  }
  if (expected.kind === 'list' && actual.kind === 'list') {
    return isAssignable(expected.elem || T_ANY, actual.elem || T_ANY);
  }
  if (expected.kind === 'obj' && actual.kind === 'obj') {
    return expected.name === actual.name;
  }
  return false;
}

/** @param {PyType} t */
function isNumeric(t) {
  if (t.kind === 'any') return true;
  if (t.kind === 'prim') return t.name === 'int' || t.name === 'float' || t.name === 'bool';
  if (t.kind === 'union' && t.members) return t.members.every(isNumeric);
  return false;
}

/** @param {PyType} t */
function isIntLike(t) {
  if (t.kind === 'any') return true;
  if (t.kind === 'prim') return t.name === 'int' || t.name === 'bool';
  return false;
}

/** @returns {PyType} */
export function createHeroType() {
  return {
    kind: 'obj',
    name: 'Hero',
    attrs: {
      move_right: makeFunc([{ name: 'steps', type: T_INT, optional: true }], T_NONE),
      move_left: makeFunc([{ name: 'steps', type: T_INT, optional: true }], T_NONE),
      move_up: makeFunc([{ name: 'steps', type: T_INT, optional: true }], T_NONE),
      move_down: makeFunc([{ name: 'steps', type: T_INT, optional: true }], T_NONE),
      attack: makeFunc([{ name: 'direction', type: T_STR, optional: true }], T_BOOL),
      sees_ogre: makeFunc([{ name: 'direction', type: T_STR, optional: true }], T_BOOL),
      sees_spikes: makeFunc([{ name: 'direction', type: T_STR, optional: true }], T_BOOL),
      path_clear: makeFunc([{ name: 'direction', type: T_STR, optional: true }], T_BOOL),
      sense: makeFunc([{ name: 'direction', type: T_STR, optional: true }], T_STR),
      can_move: makeFunc([{ name: 'direction', type: T_STR, optional: true }], T_BOOL),
      at_exit: makeFunc([], T_BOOL),
      ogre_hp: makeFunc([{ name: 'direction', type: T_STR, optional: true }], T_INT),
      unlock: makeFunc(
        [
          { name: 'code', type: T_INT },
          { name: 'direction', type: T_STR, optional: true },
        ],
        T_BOOL
      ),
      say: makeFunc(
        [{ name: 'message', type: makeUnionType([T_STR, T_INT, T_FLOAT, T_BOOL]) }],
        T_NONE
      ),
      coins: T_INT,
      x: T_INT,
      y: T_INT,
    },
  };
}

/** @returns {Record<string, PyType>} */
function createBuiltinEnv() {
  const num = makeUnionType([T_INT, T_FLOAT]);
  return {
    hero: createHeroType(),
    range: makeFunc(
      [
        { name: 'start_or_stop', type: T_INT },
        { name: 'stop', type: T_INT, optional: true },
        { name: 'step', type: T_INT, optional: true },
      ],
      makeListType(T_INT)
    ),
    len: makeFunc([{ name: 'obj', type: makeUnionType([makeListType(T_ANY), T_STR]) }], T_INT),
    abs: makeFunc([{ name: 'x', type: num }], num),
    min: makeFunc(
      [
        { name: 'a', type: num },
        { name: 'b', type: num },
      ],
      num,
      true
    ),
    max: makeFunc(
      [
        { name: 'a', type: num },
        { name: 'b', type: num },
      ],
      num,
      true
    ),
    round: makeFunc(
      [
        { name: 'x', type: num },
        { name: 'ndigits', type: T_INT, optional: true },
      ],
      T_INT
    ),
    int: makeFunc([{ name: 'x', type: makeUnionType([T_INT, T_FLOAT, T_STR, T_BOOL]) }], T_INT),
    float: makeFunc(
      [{ name: 'x', type: makeUnionType([T_INT, T_FLOAT, T_STR, T_BOOL]) }],
      T_FLOAT
    ),
    str: makeFunc([{ name: 'x', type: T_ANY }], T_STR),
    bool: makeFunc([{ name: 'x', type: T_ANY }], T_BOOL),
    print: makeFunc([{ name: 'value', type: T_ANY, optional: true }], T_NONE, true),
  };
}

class TypeEnv {
  /** @param {TypeEnv | null} [parent] */
  constructor(parent = null) {
    this.parent = parent;
    /** @type {Map<string, { type: PyType, locked: boolean }>} */
    this.bindings = new Map();
  }

  /** @param {string} name */
  get(name) {
    if (this.bindings.has(name)) return this.bindings.get(name) || null;
    if (this.parent) return this.parent.get(name);
    return null;
  }

  /**
   * @param {string} name
   * @param {PyType} type
   * @param {boolean} [locked]
   */
  set(name, type, locked = false) {
    this.bindings.set(name, { type, locked });
  }
}

/**
 * @param {{ type: 'Program', body: any[] }} ast
 * @param {string[]} [presetVarNames]
 * @returns {import('../types.js').CodeDiagnostic[]}
 */
export function typeCheckProgram(ast, presetVarNames = []) {
  /** @type {import('../types.js').CodeDiagnostic[]} */
  const errors = [];
  const rootEnv = new TypeEnv(null);
  const builtins = createBuiltinEnv();
  for (const [k, v] of Object.entries(builtins)) {
    rootEnv.set(k, v, true);
  }
  for (const pv of presetVarNames) {
    rootEnv.set(pv, T_INT, false);
  }

  /**
   * @param {number} line
   * @param {number} col
   * @param {string} message
   * @param {'type' | 'sandbox'} [kind]
   */
  function addError(line, col, message, kind = 'type') {
    errors.push({ line, col, kind, message });
  }

  /**
   * @param {any} typeNode
   * @returns {PyType}
   */
  function resolveAnnotation(typeNode) {
    if (!typeNode) return T_ANY;
    if (typeNode.type === 'TypeUnion') {
      return makeUnionType(typeNode.members.map(resolveAnnotation));
    }
    if (typeNode.type === 'TypeName') {
      const n = typeNode.name;
      if (n === 'int') return T_INT;
      if (n === 'float') return T_FLOAT;
      if (n === 'str') return T_STR;
      if (n === 'bool') return T_BOOL;
      if (n === 'None') return T_NONE;
      if (n === 'any' || n === 'Any') return T_ANY;
      if (n === 'list') {
        const elem = typeNode.args && typeNode.args[0] ? resolveAnnotation(typeNode.args[0]) : T_ANY;
        return makeListType(elem);
      }
      addError(
        typeNode.line || 1,
        typeNode.col || 1,
        `TypeError: unknown type annotation '${n}'`
      );
      return T_ANY;
    }
    return T_ANY;
  }

  /**
   * @param {any[]} stmts
   * @param {TypeEnv} env
   * @param {PyType | null} expectedReturn
   * @param {boolean} inLoop
   * @returns {boolean} whether all paths definitely return
   */
  function checkBlock(stmts, env, expectedReturn, inLoop) {
    let definitelyReturns = false;
    for (const stmt of stmts) {
      if (checkStatement(stmt, env, expectedReturn, inLoop)) {
        definitelyReturns = true;
      }
    }
    return definitelyReturns;
  }

  /**
   * @param {any} stmt
   * @param {TypeEnv} env
   * @param {PyType | null} expectedReturn
   * @param {boolean} inLoop
   * @returns {boolean}
   */
  function checkStatement(stmt, env, expectedReturn, inLoop) {
    switch (stmt.type) {
      case 'Pass':
        return false;
      case 'Break':
      case 'Continue':
        if (!inLoop) {
          addError(
            stmt.line,
            stmt.col,
            `SyntaxError: '${stmt.type.toLowerCase()}' outside loop`
          );
        }
        return false;

      case 'ExprStmt':
        checkExpr(stmt.expr, env);
        return false;

      case 'Assign': {
        if (stmt.target.type === 'Name') {
          const name = stmt.target.id;
          if (name === 'hero' || SANDBOX_FORBIDDEN_BUILTINS.has(name)) {
            addError(
              stmt.line,
              stmt.col,
              `TypeError: cannot overwrite reserved name '${name}'`
            );
            return false;
          }
          const annType = stmt.annotation ? resolveAnnotation(stmt.annotation) : null;
          const valType = stmt.value ? checkExpr(stmt.value, env) : null;

          if (annType && valType && !isAssignable(annType, valType)) {
            addError(
              stmt.line,
              stmt.col,
              `TypeError: cannot assign '${formatType(valType)}' to '${name}: ${formatType(annType)}'`
            );
          }

          const existing = env.bindings.get(name);
          if (existing) {
            // Only enforce type consistency if the variable had an explicit annotation
            if (existing.locked && valType && !isAssignable(existing.type, valType)) {
              addError(
                stmt.line,
                stmt.col,
                `TypeError: incompatible assignment to '${name}' (expected '${formatType(existing.type)}', got '${formatType(valType)}')`
              );
            } else if (annType) {
              env.set(name, annType, true);
            } else if (valType) {
              env.set(name, valType, false);
            }
          } else {
            const boundType = annType || valType || T_ANY;
            env.set(name, boundType, Boolean(annType));
          }
        } else if (stmt.target.type === 'Subscript') {
          const objT = checkExpr(stmt.target.object, env);
          const idxT = checkExpr(stmt.target.index, env);
          const valT = checkExpr(stmt.value, env);
          if (objT.kind !== 'list' && objT.kind !== 'any') {
            addError(
              stmt.line,
              stmt.col,
              `TypeError: '${formatType(objT)}' object does not support item assignment`
            );
          } else if (!isIntLike(idxT)) {
            addError(
              stmt.line,
              stmt.col,
              `TypeError: list indices must be 'int', not '${formatType(idxT)}'`
            );
          } else if (objT.kind === 'list' && objT.elem && !isAssignable(objT.elem, valT)) {
            addError(
              stmt.line,
              stmt.col,
              `TypeError: cannot assign '${formatType(valT)}' into '${formatType(objT)}'`
            );
          }
        }
        return false;
      }

      case 'AugAssign': {
        const targetType = checkExpr(stmt.target, env);
        const valType = checkExpr(stmt.value, env);
        const resultType = checkBinaryOp(stmt.op, targetType, valType, stmt.line, stmt.col);
        if (!isAssignable(targetType, resultType)) {
          addError(
            stmt.line,
            stmt.col,
            `TypeError: '${stmt.op}=' produces '${formatType(resultType)}' which is incompatible with '${formatType(targetType)}'`
          );
        }
        return false;
      }

      case 'If': {
        checkExpr(stmt.test, env);
        const thenRet = checkBlock(stmt.body, env, expectedReturn, inLoop);
        const elseRet = stmt.orelse.length > 0 ? checkBlock(stmt.orelse, env, expectedReturn, inLoop) : false;
        return thenRet && elseRet;
      }

      case 'For': {
        const iterType = checkExpr(stmt.iter, env);
        let itemType = T_ANY;
        if (iterType.kind === 'list') {
          itemType = iterType.elem || T_ANY;
        } else if (iterType.kind === 'prim' && iterType.name === 'str') {
          itemType = T_STR;
        } else if (iterType.kind !== 'any') {
          addError(
            stmt.line,
            stmt.col,
            `TypeError: '${formatType(iterType)}' object is not iterable`
          );
        }
        const loopEnv = new TypeEnv(env);
        loopEnv.set(stmt.target, itemType, false);
        checkBlock(stmt.body, loopEnv, expectedReturn, true);
        return false;
      }

      case 'While': {
        checkExpr(stmt.test, env);
        checkBlock(stmt.body, env, expectedReturn, true);
        return false;
      }

      case 'FunctionDef': {
        /** @type {Array<{name: string, type: PyType, optional: boolean}>} */
        const sigParams = [];
        for (const p of stmt.params) {
          const annType = p.annotation ? resolveAnnotation(p.annotation) : null;
          const defType = p.defaultValue ? checkExpr(p.defaultValue, env) : null;
          if (annType && defType && !isAssignable(annType, defType)) {
            addError(
              p.line,
              p.col,
              `TypeError: default value for '${p.name}' has type '${formatType(defType)}', expected '${formatType(annType)}'`
            );
          }
          const paramType = annType || defType || T_ANY;
          sigParams.push({
            name: p.name,
            type: paramType,
            optional: Boolean(p.defaultValue),
          });
        }
        const retType = stmt.returnAnnotation ? resolveAnnotation(stmt.returnAnnotation) : T_NONE;
        const fnType = makeFunc(sigParams, retType);
        env.set(stmt.name, fnType, true);

        const fnEnv = new TypeEnv(env);
        for (const sp of sigParams) {
          fnEnv.set(sp.name, sp.type, sp.type.kind !== 'any');
        }
        const bodyReturns = checkBlock(stmt.body, fnEnv, stmt.returnAnnotation ? retType : null, false);
        if (
          stmt.returnAnnotation &&
          !(retType.kind === 'prim' && retType.name === 'None') &&
          !bodyReturns
        ) {
          addError(
            stmt.line,
            stmt.col,
            `TypeError: function '${stmt.name}' declares return type '${formatType(retType)}' but may finish without returning a value`
          );
        }
        return false;
      }

      case 'Return': {
        if (expectedReturn === null && !inLoop && env.parent === null) {
          addError(stmt.line, stmt.col, `SyntaxError: 'return' outside function`);
          return false;
        }
        const actualRet = stmt.value ? checkExpr(stmt.value, env) : T_NONE;
        if (expectedReturn !== null) {
          if (!isAssignable(expectedReturn, actualRet)) {
            addError(
              stmt.line,
              stmt.col,
              `TypeError: return type mismatch — expected '${formatType(expectedReturn)}', got '${formatType(actualRet)}'`
            );
          }
        }
        return true;
      }

      default:
        return false;
    }
  }

  /**
   * @param {string} op
   * @param {PyType} left
   * @param {PyType} right
   * @param {number} line
   * @param {number} col
   * @returns {PyType}
   */
  function checkBinaryOp(op, left, right, line, col) {
    if (left.kind === 'any' || right.kind === 'any') {
      if (op === '/') return T_FLOAT;
      return T_ANY;
    }
    if (op === '+') {
      if (left.kind === 'prim' && left.name === 'str' && right.kind === 'prim' && right.name === 'str') {
        return T_STR;
      }
      if (left.kind === 'list' && right.kind === 'list') {
        return makeListType(makeUnionType([left.elem || T_ANY, right.elem || T_ANY]));
      }
      if (isNumeric(left) && isNumeric(right)) {
        return (left.name === 'float' || right.name === 'float') ? T_FLOAT : T_INT;
      }
      addError(
        line,
        col,
        `TypeError: unsupported operand types for '+': '${formatType(left)}' and '${formatType(right)}'`
      );
      return T_ANY;
    }

    if (op === '*') {
      if (isNumeric(left) && isNumeric(right)) {
        return (left.name === 'float' || right.name === 'float') ? T_FLOAT : T_INT;
      }
      if (
        (left.kind === 'prim' && left.name === 'str' && isIntLike(right)) ||
        (right.kind === 'prim' && right.name === 'str' && isIntLike(left))
      ) {
        return T_STR;
      }
      if (
        (left.kind === 'list' && isIntLike(right)) ||
        (right.kind === 'list' && isIntLike(left))
      ) {
        return left.kind === 'list' ? left : right;
      }
      addError(
        line,
        col,
        `TypeError: unsupported operand types for '*': '${formatType(left)}' and '${formatType(right)}'`
      );
      return T_ANY;
    }

    if (op === '-' || op === '/' || op === '//' || op === '%' || op === '**') {
      if (isNumeric(left) && isNumeric(right)) {
        if (op === '/') return T_FLOAT;
        return (left.name === 'float' || right.name === 'float') ? T_FLOAT : T_INT;
      }
      addError(
        line,
        col,
        `TypeError: unsupported operand types for '${op}': '${formatType(left)}' and '${formatType(right)}'`
      );
      return T_ANY;
    }

    return T_ANY;
  }

  /**
   * @param {any} expr
   * @param {TypeEnv} env
   * @returns {PyType}
   */
  function checkExpr(expr, env) {
    if (!expr) return T_ANY;
    switch (expr.type) {
      case 'Literal':
        if (expr.pyType === 'int') return T_INT;
        if (expr.pyType === 'float') return T_FLOAT;
        if (expr.pyType === 'str') return T_STR;
        if (expr.pyType === 'bool') return T_BOOL;
        if (expr.pyType === 'None') return T_NONE;
        return T_ANY;

      case 'FString':
        for (const p of expr.parts) {
          if (p.kind === 'expr') checkExpr(p.expr, env);
        }
        return T_STR;

      case 'ListLiteral': {
        if (expr.elements.length === 0) return makeListType(T_ANY);
        const elemTypes = expr.elements.map((/** @type {any} */ e) => checkExpr(e, env));
        return makeListType(makeUnionType(elemTypes));
      }

      case 'Name': {
        if (SANDBOX_FORBIDDEN_BUILTINS.has(expr.id)) {
          addError(
            expr.line,
            expr.col,
            `SandboxError: '${expr.id}' is blocked in the dungeon Python sandbox`,
            'sandbox'
          );
          return T_ANY;
        }
        const entry = env.get(expr.id);
        if (!entry) {
          addError(expr.line, expr.col, `NameError: '${expr.id}' is not defined`);
          return T_ANY;
        }
        return entry.type;
      }

      case 'UnaryOp': {
        const inner = checkExpr(expr.operand, env);
        if (expr.op === 'not') return T_BOOL;
        if (!isNumeric(inner)) {
          addError(
            expr.line,
            expr.col,
            `TypeError: bad operand type for unary '${expr.op}': '${formatType(inner)}'`
          );
          return T_ANY;
        }
        return inner.kind === 'prim' && inner.name === 'bool' ? T_INT : inner;
      }

      case 'BinaryOp': {
        const left = checkExpr(expr.left, env);
        const right = checkExpr(expr.right, env);
        return checkBinaryOp(expr.op, left, right, expr.line, expr.col);
      }

      case 'BoolOp': {
        const left = checkExpr(expr.left, env);
        const right = checkExpr(expr.right, env);
        if (formatType(left) === formatType(right)) return left;
        return makeUnionType([left, right]);
      }

      case 'Compare': {
        let curLeft = checkExpr(expr.left, env);
        for (let i = 0; i < expr.ops.length; i++) {
          const op = expr.ops[i];
          const right = checkExpr(expr.comparators[i], env);
          if (op === '<' || op === '<=' || op === '>' || op === '>=') {
            const bothNum = isNumeric(curLeft) && isNumeric(right);
            const bothStr =
              curLeft.kind === 'prim' &&
              curLeft.name === 'str' &&
              right.kind === 'prim' &&
              right.name === 'str';
            if (!bothNum && !bothStr && curLeft.kind !== 'any' && right.kind !== 'any') {
              addError(
                expr.line,
                expr.col,
                `TypeError: '${op}' not supported between '${formatType(curLeft)}' and '${formatType(right)}'`
              );
            }
          } else if (op === 'in' || op === 'not in') {
            if (
              right.kind !== 'list' &&
              !(right.kind === 'prim' && right.name === 'str') &&
              right.kind !== 'any'
            ) {
              addError(
                expr.line,
                expr.col,
                `TypeError: '${formatType(right)}' is not iterable for '${op}'`
              );
            }
          }
          curLeft = right;
        }
        return T_BOOL;
      }

      case 'Attribute': {
        const objT = checkExpr(expr.object, env);
        if (objT.kind === 'any') return T_ANY;
        if (objT.kind === 'obj' && objT.attrs) {
          const attrT = objT.attrs[expr.attr];
          if (!attrT) {
            addError(
              expr.line,
              expr.col,
              `AttributeError: '${objT.name}' has no attribute '${expr.attr}'`
            );
            return T_ANY;
          }
          return attrT;
        }
        if (objT.kind === 'list') {
          if (expr.attr === 'append') return makeFunc([{ name: 'item', type: objT.elem || T_ANY }], T_NONE);
          if (expr.attr === 'pop') return makeFunc([], objT.elem || T_ANY);
        }
        addError(
          expr.line,
          expr.col,
          `AttributeError: '${formatType(objT)}' object has no attribute '${expr.attr}'`
        );
        return T_ANY;
      }

      case 'Subscript': {
        const objT = checkExpr(expr.object, env);
        const idxT = checkExpr(expr.index, env);
        if (!isIntLike(idxT)) {
          addError(
            expr.line,
            expr.col,
            `TypeError: index must be 'int', not '${formatType(idxT)}'`
          );
        }
        if (objT.kind === 'list') return objT.elem || T_ANY;
        if (objT.kind === 'prim' && objT.name === 'str') return T_STR;
        if (objT.kind === 'any') return T_ANY;
        addError(expr.line, expr.col, `TypeError: '${formatType(objT)}' object is not subscriptable`);
        return T_ANY;
      }

      case 'Call': {
        const calleeT = checkExpr(expr.callee, env);
        const argTypes = expr.args.map((/** @type {any} */ a) => checkExpr(a, env));
        /** @type {Array<{name: string, type: PyType, line: number, col: number}>} */
        const kwTypes = expr.kwargs.map((/** @type {any} */ kw) => ({
          name: kw.name,
          type: checkExpr(kw.value, env),
          line: kw.value.line || expr.line,
          col: kw.value.col || expr.col,
        }));

        if (calleeT.kind === 'any') return T_ANY;
        if (calleeT.kind !== 'func') {
          addError(
            expr.line,
            expr.col,
            `TypeError: '${formatType(calleeT)}' object is not callable`
          );
          return T_ANY;
        }

        const params = calleeT.params || [];
        const callName =
          expr.callee.type === 'Name'
            ? expr.callee.id
            : expr.callee.type === 'Attribute'
              ? expr.callee.attr
              : 'function';

        if (!calleeT.variadic && argTypes.length + kwTypes.length > params.length) {
          addError(
            expr.line,
            expr.col,
            `TypeError: '${callName}()' takes at most ${params.length} argument(s), got ${argTypes.length + kwTypes.length}`
          );
        }

        /** @type {Set<number>} */
        const filled = new Set();
        for (let i = 0; i < argTypes.length; i++) {
          if (i < params.length) {
            filled.add(i);
            const expected = params[i].type;
            const actual = argTypes[i];
            if (!isAssignable(expected, actual)) {
              addError(
                expr.args[i].line || expr.line,
                expr.args[i].col || expr.col,
                `TypeError: parameter '${params[i].name}' of '${callName}()' expects '${formatType(expected)}', got '${formatType(actual)}'`
              );
            }
          }
        }

        for (const kw of kwTypes) {
          const pIdx = params.findIndex((p) => p.name === kw.name);
          if (pIdx === -1) {
            addError(
              kw.line,
              kw.col,
              `TypeError: '${callName}()' got unexpected keyword argument '${kw.name}'`
            );
          } else if (filled.has(pIdx)) {
            addError(
              kw.line,
              kw.col,
              `TypeError: '${callName}()' got multiple values for argument '${kw.name}'`
            );
          } else {
            filled.add(pIdx);
            if (!isAssignable(params[pIdx].type, kw.type)) {
              addError(
                kw.line,
                kw.col,
                `TypeError: parameter '${kw.name}' of '${callName}()' expects '${formatType(params[pIdx].type)}', got '${formatType(kw.type)}'`
              );
            }
          }
        }

        for (let i = 0; i < params.length; i++) {
          if (!params[i].optional && !filled.has(i)) {
            addError(
              expr.line,
              expr.col,
              `TypeError: '${callName}()' missing required argument '${params[i].name}: ${formatType(params[i].type)}'`
            );
          }
        }

        return calleeT.returnType || T_NONE;
      }

      default:
        return T_ANY;
    }
  }

  checkBlock(ast.body, rootEnv, null, false);
  return errors;
}

/**
 * Inspect AST to verify which lesson constructs were used by the player.
 * @param {{ type: 'Program', body: any[] }} ast
 * @param {string} source
 * @returns {import('../types.js').ConstructSummary}
 */
export function analyzeConstructs(ast, source) {
  const assignedVars = [];
  const reassignedVars = [];
  /** @type {Record<string, number>} */
  const assignCounts = {};
  /** @type {Array<{method: string, varNames: string[]}>} */
  const heroCalls = [];
  /** @type {Set<string>} */
  const ifTestMethods = new Set();
  /** @type {Set<string>} */
  const elifTestMethods = new Set();
  let hasElseBlock = false;
  /** @type {Set<string>} */
  const ifBodyMethods = new Set();
  /** @type {Set<string>} */
  const whileTestMethods = new Set();
  /** @type {Set<string>} */
  const forBodyMethods = new Set();
  /** @type {string[]} */
  const sayTexts = [];
  /** @type {string[]} */
  const funcNames = [];
  /** @type {Set<string>} */
  const binaryOps = new Set();

  /** @param {any} node @param {Set<string>} out */
  function collectNameRefs(node, out) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) collectNameRefs(item, out);
      return;
    }
    if (node.type === 'Name' && typeof node.id === 'string') {
      out.add(node.id);
    }
    for (const k of Object.keys(node)) {
      if (k === 'line' || k === 'col' || k === 'type') continue;
      collectNameRefs(node[k], out);
    }
  }

  /** @param {any} node @param {Set<string>} out */
  function collectHeroMethods(node, out) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) collectHeroMethods(item, out);
      return;
    }
    if (
      node.type === 'Call' &&
      node.callee &&
      node.callee.type === 'Attribute' &&
      node.callee.object &&
      node.callee.object.type === 'Name' &&
      node.callee.object.id === 'hero'
    ) {
      out.add(node.callee.attr);
    }
    for (const k of Object.keys(node)) {
      if (k === 'line' || k === 'col' || k === 'type') continue;
      collectHeroMethods(node[k], out);
    }
  }

  /** @type {import('../types.js').ConstructSummary} */
  const summary = {
    hasVariable: false,
    hasTypeAnnotation: false,
    hasOperator: false,
    hasArithmetic: false,
    hasComparison: false,
    hasIf: false,
    hasElifOrElse: false,
    hasFor: false,
    hasWhile: false,
    hasFunctionDef: false,
    hasParameter: false,
    hasReturn: false,
    lineCount: source
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0 && !l.trim().startsWith('#')).length,
    assignedVars,
    reassignedVars,
    heroCalls,
    ifTestMethods: [],
    elifTestMethods: [],
    hasElseBlock: false,
    ifBodyMethods: [],
    whileTestMethods: [],
    forBodyMethods: [],
    sayTexts,
    funcNames,
    binaryOps: [],
  };

  /** @param {any} node */
  function visit(node) {
    if (!node || typeof node !== 'object') return;
    if (Array.isArray(node)) {
      for (const item of node) visit(item);
      return;
    }

    switch (node.type) {
      case 'Assign':
        summary.hasVariable = true;
        if (node.annotation) summary.hasTypeAnnotation = true;
        if (node.target && node.target.type === 'Name') {
          const name = node.target.id;
          assignCounts[name] = (assignCounts[name] || 0) + 1;
        }
        break;
      case 'AugAssign':
        summary.hasVariable = true;
        summary.hasOperator = true;
        summary.hasArithmetic = true;
        if (node.target && node.target.type === 'Name') {
          const name = node.target.id;
          assignCounts[name] = (assignCounts[name] || 0) + 1;
        }
        break;
      case 'Call':
        if (
          node.callee &&
          node.callee.type === 'Attribute' &&
          node.callee.object &&
          node.callee.object.type === 'Name' &&
          node.callee.object.id === 'hero'
        ) {
          const refs = new Set();
          collectNameRefs(node.args, refs);
          collectNameRefs(node.kwargs, refs);
          heroCalls.push({ method: node.callee.attr, varNames: Array.from(refs) });
          if (node.callee.attr === 'say' && node.args && node.args[0]?.type === 'Literal') {
            sayTexts.push(String(node.args[0].value).trim().toLowerCase());
          }
        }
        break;
      case 'BinaryOp':
        summary.hasOperator = true;
        summary.hasArithmetic = true;
        if (typeof node.op === 'string') binaryOps.add(node.op);
        break;
      case 'Compare':
        summary.hasOperator = true;
        summary.hasComparison = true;
        break;
      case 'BoolOp':
        summary.hasOperator = true;
        break;
      case 'If':
        summary.hasIf = true;
        if (node.isElif) {
          collectHeroMethods(node.test, elifTestMethods);
        } else {
          collectHeroMethods(node.test, ifTestMethods);
        }
        collectHeroMethods(node.body, ifBodyMethods);
        if (node.orelse && node.orelse.length > 0) {
          summary.hasElifOrElse = true;
          if (!node.orelse[0]?.isElif) hasElseBlock = true;
        }
        break;
      case 'For':
        summary.hasFor = true;
        collectHeroMethods(node.body, forBodyMethods);
        break;
      case 'While':
        summary.hasWhile = true;
        collectHeroMethods(node.test, whileTestMethods);
        break;
      case 'FunctionDef':
        summary.hasFunctionDef = true;
        if (typeof node.name === 'string') funcNames.push(node.name);
        if (node.params && node.params.length > 0) {
          summary.hasParameter = true;
          if (node.params.some((/** @type {any} */ p) => Boolean(p.annotation))) {
            summary.hasTypeAnnotation = true;
          }
        }
        if (node.returnAnnotation) summary.hasTypeAnnotation = true;
        break;
      case 'Return':
        summary.hasReturn = true;
        break;
    }

    for (const key of Object.keys(node)) {
      if (key === 'line' || key === 'col' || key === 'type') continue;
      visit(node[key]);
    }
  }

  visit(ast.body);
  for (const [name, count] of Object.entries(assignCounts)) {
    if (count >= 1) assignedVars.push(name);
    if (count >= 2) reassignedVars.push(name);
  }
  summary.ifTestMethods = Array.from(ifTestMethods);
  summary.elifTestMethods = Array.from(elifTestMethods);
  summary.hasElseBlock = hasElseBlock;
  summary.ifBodyMethods = Array.from(ifBodyMethods);
  summary.whileTestMethods = Array.from(whileTestMethods);
  summary.forBodyMethods = Array.from(forBodyMethods);
  summary.binaryOps = Array.from(binaryOps);
  return summary;
}
