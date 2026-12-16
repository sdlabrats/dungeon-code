// @ts-check

import { LexerError } from './lexer.js';
import { ParseError, parsePython } from './parser.js';
import { analyzeConstructs, typeCheckProgram } from './typechecker.js';
import { executePythonAst, RuntimeSandboxError } from './interpreter.js';
import { DungeonWorld } from '../engine/world.js';

/**
 * Isolated Web Worker entry point for sandboxed Python execution.
 */
self.onmessage = (event) => {
  const { id, code, level, worldOptions } = event.data;
  try {
    const result = runPipeline(code, level, worldOptions);
    self.postMessage({ id, result });
  } catch (err) {
    self.postMessage({
      id,
      error: err instanceof Error ? err.message : String(err),
    });
  }
};

/**
 * @param {string} code
 * @param {import('../types.js').LevelDef} level
 * @param {{ forcedChoices?: Record<string, string>, forcedOgreHps?: Record<string, number> }} [worldOptions]
 */
export function runPipeline(code, level, worldOptions = {}) {
  const world = new DungeonWorld(level, worldOptions);
  /** @type {import('../types.js').ConstructSummary} */
  let constructs = {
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
  };

  let ast;
  try {
    ast = parsePython(code);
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
        frames: world.frames,
        logs: world.logs,
        constructs,
        finalSnapshot: world.snapshot(),
        levelWon: false,
        objectiveStatuses: [],
      };
    }
    throw err;
  }

  constructs = analyzeConstructs(ast, code);
  const presetNames = (level.presetVariables || []).map((p) => p.name);
  const typeErrors = typeCheckProgram(ast, presetNames);
  if (typeErrors.length > 0) {
    return {
      ok: false,
      diagnostics: typeErrors,
      frames: world.frames,
      logs: world.logs,
      constructs,
      finalSnapshot: world.snapshot(),
      levelWon: false,
      objectiveStatuses: [],
    };
  }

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
