// @ts-check

import { LexerError } from './lexer.js';
import { ParseError, parsePython } from './parser.js';
import { analyzeConstructs, typeCheckProgram } from './typechecker.js';
import { executePythonAst, RuntimeSandboxError } from './interpreter.js';
import { DungeonWorld } from '../engine/world.js';

const WORKER_TIMEOUT_MS = 2500;

/**
 * Fast static parse + type check for live editor diagnostics.
 * @param {string} code
 * @param {string[]} [presetVarNames]
 * @returns {{ ok: boolean, diagnostics: import('../types.js').CodeDiagnostic[], constructs: import('../types.js').ConstructSummary | null }}
 */
export function staticCheckPython(code, presetVarNames = []) {
  try {
    const ast = parsePython(code);
    const constructs = analyzeConstructs(ast, code);
    const diagnostics = typeCheckProgram(ast, presetVarNames);
    return {
      ok: diagnostics.length === 0,
      diagnostics,
      constructs,
    };
  } catch (err) {
    if (err instanceof LexerError || err instanceof ParseError) {
      return {
        ok: false,
        diagnostics: [
          {
            line: err.line || 1,
            col: err.col || 1,
            kind: err instanceof ParseError ? err.kind : 'syntax',
            message: err.message,
          },
        ],
        constructs: null,
      };
    }
    return {
      ok: false,
      diagnostics: [
        {
          line: 1,
          col: 1,
          kind: 'syntax',
          message: err instanceof Error ? err.message : String(err),
        },
      ],
      constructs: null,
    };
  }
}

/**
 * Synchronous sandboxed runner (used when Web Workers are unavailable).
 * @param {string} code
 * @param {import('../types.js').LevelDef} level
 * @param {{ forcedChoices?: Record<string, string>, forcedOgreHps?: Record<string, number> }} [worldOptions]
 */
export function runPythonSync(code, level, worldOptions = {}) {
  const world = new DungeonWorld(level, worldOptions);
  const presetNames = (level.presetVariables || []).map((p) => p.name);
  const check = staticCheckPython(code, presetNames);
  /** @type {import('../types.js').ConstructSummary} */
  const emptyConstructs = {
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
    lineCount: 0,
    assignedVars: [],
    reassignedVars: [],
    heroCalls: [],
    ifTestMethods: [],
    elifTestMethods: [],
    hasElseBlock: false,
    ifBodyMethods: [],
    whileTestMethods: [],
    forBodyMethods: [],
    sayTexts: [],
    funcNames: [],
    binaryOps: [],
  };

  if (!check.ok) {
    return {
      ok: false,
      diagnostics: check.diagnostics,
      frames: world.frames,
      logs: world.logs,
      constructs: check.constructs || emptyConstructs,
      finalSnapshot: world.snapshot(),
      levelWon: false,
      objectiveStatuses: [],
    };
  }

  const ast = parsePython(code);
  const constructs = check.constructs || analyzeConstructs(ast, code);
  /** @type {import('../types.js').CodeDiagnostic[]} */
  const runtimeErrors = [];

  try {
    executePythonAst(ast, world);
  } catch (err) {
    if (err instanceof RuntimeSandboxError) {
      runtimeErrors.push({
        line: err.line || 1,
        col: err.col || 1,
        kind: err.kind || 'runtime',
        message: err.message,
      });
    } else {
      runtimeErrors.push({
        line: 1,
        col: 1,
        kind: 'runtime',
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  const evalRes = world.evaluateWin(constructs);
  return {
    ok: runtimeErrors.length === 0,
    diagnostics: runtimeErrors,
    frames: world.frames,
    logs: world.logs,
    constructs,
    finalSnapshot: world.snapshot(),
    levelWon: runtimeErrors.length === 0 && evalRes.levelWon,
    objectiveStatuses: evalRes.objectiveStatuses,
  };
}

/**
 * Run Python inside an isolated Web Worker sandbox with wall-clock timeout.
 * @param {string} code
 * @param {import('../types.js').LevelDef} level
 * @param {{ forcedChoices?: Record<string, string>, forcedOgreHps?: Record<string, number> }} [worldOptions]
 * @returns {Promise<ReturnType<typeof runPythonSync>>}
 */
export function runSandboxedPython(code, level, worldOptions = {}) {
  // Fast pre-check so syntax/type errors return immediately without worker roundtrip
  const presetNames = (level.presetVariables || []).map((p) => p.name);
  const check = staticCheckPython(code, presetNames);
  if (!check.ok || typeof Worker === 'undefined') {
    return Promise.resolve(runPythonSync(code, level, worldOptions));
  }

  return new Promise((resolve) => {
    let settled = false;
    /** @type {Worker | null} */
    let worker = null;

    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      if (worker) worker.terminate();
      const world = new DungeonWorld(level);
      resolve({
        ok: false,
        diagnostics: [
          {
            line: 1,
            col: 1,
            kind: 'sandbox',
            message: 'SandboxError: execution timed out (possible infinite loop)',
          },
        ],
        frames: world.frames,
        logs: world.logs,
        constructs: check.constructs || {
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
          lineCount: 0,
        },
        finalSnapshot: world.snapshot(),
        levelWon: false,
        objectiveStatuses: [],
      });
    }, WORKER_TIMEOUT_MS);

    try {
      const workerUrl = new URL('./worker.js', import.meta.url);
      worker = new Worker(workerUrl, { type: 'module' });
      const id = Date.now();
      worker.onmessage = (event) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (worker) worker.terminate();
        if (event.data && event.data.result) {
          resolve(event.data.result);
        } else {
          resolve(runPythonSync(code, level, worldOptions));
        }
      };
      worker.onerror = () => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (worker) worker.terminate();
        resolve(runPythonSync(code, level, worldOptions));
      };
      worker.postMessage({ id, code, level, worldOptions });
    } catch {
      clearTimeout(timer);
      settled = true;
      resolve(runPythonSync(code, level, worldOptions));
    }
  });
}
