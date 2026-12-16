// @ts-check

import { tokenize } from './lexer.js';

/**
 * Recursive-descent Python AST parser supporting type annotations and sandbox guards.
 */

export class ParseError extends Error {
  /**
   * @param {string} message
   * @param {number} line
   * @param {number} col
   * @param {'syntax' | 'sandbox'} [kind]
   */
  constructor(message, line, col, kind = 'syntax') {
    super(message);
    this.line = line;
    this.col = col;
    this.kind = kind;
  }
}

const RESTRICTED_KEYWORDS = new Set([
  'import',
  'from',
  'class',
  'try',
  'except',
  'finally',
  'raise',
  'with',
  'lambda',
  'global',
  'nonlocal',
  'yield',
  'async',
  'await',
]);

const AUG_OPS = new Set(['+=', '-=', '*=', '/=', '//=', '%=', '**=']);
const COMPARE_OPS = new Set(['==', '!=', '<', '<=', '>', '>=']);

/**
 * @typedef {Object} AstNode
 * @property {string} type
 * @property {number} line
 * @property {number} col
 */

/**
 * @param {string} source
 * @returns {{ type: 'Program', body: any[] }}
 */
export function parsePython(source) {
  const tokens = tokenize(source);
  const parser = new Parser(tokens);
  return parser.parseProgram();
}

class Parser {
  /** @param {import('./lexer.js').Token[]} tokens */
  constructor(tokens) {
    this.tokens = tokens;
    this.pos = 0;
  }

  /** @param {number} [offset] */
  peek(offset = 0) {
    const idx = Math.min(this.pos + offset, this.tokens.length - 1);
    return this.tokens[idx];
  }

  advance() {
    const tok = this.peek();
    if (this.pos < this.tokens.length - 1) {
      this.pos += 1;
    }
    return tok;
  }

  /**
   * @param {string} type
   * @param {string} [value]
   */
  match(type, value) {
    const tok = this.peek();
    if (tok.type !== type) return false;
    if (value !== undefined && tok.value !== value) return false;
    this.advance();
    return true;
  }

  /**
   * @param {string} type
   * @param {string} [value]
   * @param {string} [errMsg]
   */
  expect(type, value, errMsg) {
    const tok = this.peek();
    if (tok.type === type && (value === undefined || tok.value === value)) {
      return this.advance();
    }
    const label = value ? `'${value}'` : type;
    throw new ParseError(
      errMsg || `SyntaxError: expected ${label}, got '${tok.value || tok.type}'`,
      tok.line,
      tok.col
    );
  }

  parseProgram() {
    /** @type {any[]} */
    const body = [];
    while (this.peek().type !== 'EOF') {
      while (this.match('NEWLINE')) {
        // skip
      }
      if (this.peek().type === 'EOF') break;
      body.push(this.parseStatement());
    }
    return { type: 'Program', body };
  }

  /** @returns {any[]} */
  parseBlock() {
    this.expect('OP', ':', "SyntaxError: expected ':' before block");
    this.expect('NEWLINE', undefined, 'SyntaxError: expected newline before indented block');
    this.expect('INDENT', undefined, 'IndentationError: expected an indented block');
    /** @type {any[]} */
    const stmts = [];
    while (this.peek().type !== 'DEDENT' && this.peek().type !== 'EOF') {
      if (this.match('NEWLINE')) continue;
      stmts.push(this.parseStatement());
    }
    this.expect('DEDENT', undefined, 'IndentationError: expected dedent');
    return stmts;
  }

  /** @returns {any} */
  parseStatement() {
    const tok = this.peek();

    if (tok.type === 'KEYWORD') {
      if (RESTRICTED_KEYWORDS.has(tok.value)) {
        throw new ParseError(
          `SandboxError: '${tok.value}' is not enabled in the dungeon Python sandbox`,
          tok.line,
          tok.col,
          'sandbox'
        );
      }
      if (tok.value === 'def') return this.parseFunctionDef();
      if (tok.value === 'if') return this.parseIf();
      if (tok.value === 'for') return this.parseFor();
      if (tok.value === 'while') return this.parseWhile();
      if (tok.value === 'return') return this.parseReturn();
      if (tok.value === 'break') {
        this.advance();
        this.consumeNewlineOrEOF();
        return { type: 'Break', line: tok.line, col: tok.col };
      }
      if (tok.value === 'continue') {
        this.advance();
        this.consumeNewlineOrEOF();
        return { type: 'Continue', line: tok.line, col: tok.col };
      }
      if (tok.value === 'pass') {
        this.advance();
        this.consumeNewlineOrEOF();
        return { type: 'Pass', line: tok.line, col: tok.col };
      }
    }

    return this.parseSimpleStatement();
  }

  consumeNewlineOrEOF() {
    if (this.peek().type === 'EOF' || this.peek().type === 'DEDENT') return;
    this.expect('NEWLINE', undefined, 'SyntaxError: unexpected tokens at end of line');
  }

  parseFunctionDef() {
    const defTok = this.expect('KEYWORD', 'def');
    const nameTok = this.expect('IDENT', undefined, 'SyntaxError: expected function name after def');
    this.expect('OP', '(');
    /** @type {Array<{name: string, annotation: any | null, defaultValue: any | null, line: number, col: number}>} */
    const params = [];
    let seenDefault = false;

    while (!(this.peek().type === 'OP' && this.peek().value === ')')) {
      const pTok = this.expect('IDENT', undefined, 'SyntaxError: expected parameter name');
      let annotation = null;
      if (this.match('OP', ':')) {
        annotation = this.parseTypeExpr();
      }
      let defaultValue = null;
      if (this.match('OP', '=')) {
        seenDefault = true;
        defaultValue = this.parseExpression();
      } else if (seenDefault) {
        throw new ParseError(
          'SyntaxError: non-default argument follows default argument',
          pTok.line,
          pTok.col
        );
      }
      params.push({
        name: pTok.value,
        annotation,
        defaultValue,
        line: pTok.line,
        col: pTok.col,
      });
      if (!this.match('OP', ',')) break;
    }

    this.expect('OP', ')', "SyntaxError: expected ')' after parameters");

    let returnAnnotation = null;
    if (this.match('OP', '->')) {
      returnAnnotation = this.parseTypeExpr();
    }

    const body = this.parseBlock();
    return {
      type: 'FunctionDef',
      name: nameTok.value,
      params,
      returnAnnotation,
      body,
      line: defTok.line,
      col: defTok.col,
    };
  }

  /** @returns {any} */
  parseTypeExpr() {
    /** @type {any[]} */
    const parts = [this.parseSingleType()];
    while (this.match('OP', '|')) {
      parts.push(this.parseSingleType());
    }
    if (parts.length === 1) return parts[0];
    return { type: 'TypeUnion', members: parts };
  }

  /** @returns {any} */
  parseSingleType() {
    const tok = this.peek();
    if (tok.type === 'KEYWORD' && tok.value === 'None') {
      this.advance();
      return { type: 'TypeName', name: 'None', args: [], line: tok.line, col: tok.col };
    }
    const idTok = this.expect('IDENT', undefined, 'SyntaxError: expected type name');
    /** @type {any[]} */
    const args = [];
    if (this.match('OP', '[')) {
      args.push(this.parseTypeExpr());
      while (this.match('OP', ',')) {
        args.push(this.parseTypeExpr());
      }
      this.expect('OP', ']', "SyntaxError: expected ']' closing type arguments");
    }
    return { type: 'TypeName', name: idTok.value, args, line: idTok.line, col: idTok.col };
  }

  parseIf() {
    const ifTok = this.expect('KEYWORD', 'if');
    const test = this.parseExpression();
    const body = this.parseBlock();

    /** @type {any[]} */
    let orelse = [];
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'elif') {
      orelse = [this.parseElif()];
    } else if (this.match('KEYWORD', 'else')) {
      orelse = this.parseBlock();
    }

    return {
      type: 'If',
      test,
      body,
      orelse,
      line: ifTok.line,
      col: ifTok.col,
    };
  }

  /** @returns {any} */
  parseElif() {
    const elifTok = this.expect('KEYWORD', 'elif');
    const test = this.parseExpression();
    const body = this.parseBlock();
    /** @type {any[]} */
    let orelse = [];
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'elif') {
      orelse = [this.parseElif()];
    } else if (this.match('KEYWORD', 'else')) {
      orelse = this.parseBlock();
    }
    return {
      type: 'If',
      test,
      body,
      orelse,
      isElif: true,
      line: elifTok.line,
      col: elifTok.col,
    };
  }

  parseFor() {
    const forTok = this.expect('KEYWORD', 'for');
    const targetTok = this.expect('IDENT', undefined, 'SyntaxError: expected loop variable name');
    this.expect('KEYWORD', 'in', "SyntaxError: expected 'in' in for loop");
    const iter = this.parseExpression();
    const body = this.parseBlock();
    return {
      type: 'For',
      target: targetTok.value,
      iter,
      body,
      line: forTok.line,
      col: forTok.col,
    };
  }

  parseWhile() {
    const whileTok = this.expect('KEYWORD', 'while');
    const test = this.parseExpression();
    const body = this.parseBlock();
    return {
      type: 'While',
      test,
      body,
      line: whileTok.line,
      col: whileTok.col,
    };
  }

  parseReturn() {
    const retTok = this.expect('KEYWORD', 'return');
    let value = null;
    if (
      this.peek().type !== 'NEWLINE' &&
      this.peek().type !== 'EOF' &&
      this.peek().type !== 'DEDENT'
    ) {
      value = this.parseExpression();
    }
    this.consumeNewlineOrEOF();
    return { type: 'Return', value, line: retTok.line, col: retTok.col };
  }

  parseSimpleStatement() {
    const startTok = this.peek();

    // Check annotated assignment: `name: Type = expr` or `name: Type`
    if (
      startTok.type === 'IDENT' &&
      this.peek(1).type === 'OP' &&
      this.peek(1).value === ':'
    ) {
      const nameTok = this.advance();
      this.advance(); // ':'
      const annotation = this.parseTypeExpr();
      let value = null;
      if (this.match('OP', '=')) {
        value = this.parseExpression();
      }
      this.consumeNewlineOrEOF();
      return {
        type: 'Assign',
        target: { type: 'Name', id: nameTok.value, line: nameTok.line, col: nameTok.col },
        annotation,
        value,
        line: nameTok.line,
        col: nameTok.col,
      };
    }

    const expr = this.parseExpression();

    if (this.match('OP', '=')) {
      if (expr.type !== 'Name' && expr.type !== 'Subscript') {
        throw new ParseError(
          'SyntaxError: cannot assign to expression',
          startTok.line,
          startTok.col
        );
      }
      const value = this.parseExpression();
      this.consumeNewlineOrEOF();
      return {
        type: 'Assign',
        target: expr,
        annotation: null,
        value,
        line: startTok.line,
        col: startTok.col,
      };
    }

    if (this.peek().type === 'OP' && AUG_OPS.has(this.peek().value)) {
      if (expr.type !== 'Name' && expr.type !== 'Subscript') {
        throw new ParseError(
          'SyntaxError: invalid target for augmented assignment',
          startTok.line,
          startTok.col
        );
      }
      const opTok = this.advance();
      const value = this.parseExpression();
      this.consumeNewlineOrEOF();
      return {
        type: 'AugAssign',
        target: expr,
        op: opTok.value.slice(0, -1),
        value,
        line: startTok.line,
        col: startTok.col,
      };
    }

    this.consumeNewlineOrEOF();
    return {
      type: 'ExprStmt',
      expr,
      line: startTok.line,
      col: startTok.col,
    };
  }

  /** @returns {any} */
  parseExpression() {
    return this.parseOr();
  }

  /** @returns {any} */
  parseOr() {
    let left = this.parseAnd();
    while (this.peek().type === 'KEYWORD' && this.peek().value === 'or') {
      const opTok = this.advance();
      const right = this.parseAnd();
      left = {
        type: 'BoolOp',
        op: 'or',
        left,
        right,
        line: opTok.line,
        col: opTok.col,
      };
    }
    return left;
  }

  /** @returns {any} */
  parseAnd() {
    let left = this.parseNot();
    while (this.peek().type === 'KEYWORD' && this.peek().value === 'and') {
      const opTok = this.advance();
      const right = this.parseNot();
      left = {
        type: 'BoolOp',
        op: 'and',
        left,
        right,
        line: opTok.line,
        col: opTok.col,
      };
    }
    return left;
  }

  /** @returns {any} */
  parseNot() {
    if (this.peek().type === 'KEYWORD' && this.peek().value === 'not') {
      const opTok = this.advance();
      const operand = this.parseNot();
      return { type: 'UnaryOp', op: 'not', operand, line: opTok.line, col: opTok.col };
    }
    return this.parseComparison();
  }

  /** @returns {any} */
  parseComparison() {
    const left = this.parseAddSub();
    /** @type {string[]} */
    const ops = [];
    /** @type {any[]} */
    const comparators = [];

    while (
      (this.peek().type === 'OP' && COMPARE_OPS.has(this.peek().value)) ||
      (this.peek().type === 'KEYWORD' && this.peek().value === 'in') ||
      (this.peek().type === 'KEYWORD' &&
        this.peek().value === 'not' &&
        this.peek(1).type === 'KEYWORD' &&
        this.peek(1).value === 'in')
    ) {
      if (this.peek().type === 'KEYWORD' && this.peek().value === 'not') {
        this.advance();
        this.advance();
        ops.push('not in');
      } else {
        ops.push(this.advance().value);
      }
      comparators.push(this.parseAddSub());
    }

    if (ops.length === 0) return left;
    return {
      type: 'Compare',
      left,
      ops,
      comparators,
      line: left.line,
      col: left.col,
    };
  }

  /** @returns {any} */
  parseAddSub() {
    let left = this.parseMulDiv();
    while (this.peek().type === 'OP' && (this.peek().value === '+' || this.peek().value === '-')) {
      const opTok = this.advance();
      const right = this.parseMulDiv();
      left = {
        type: 'BinaryOp',
        op: opTok.value,
        left,
        right,
        line: opTok.line,
        col: opTok.col,
      };
    }
    return left;
  }

  /** @returns {any} */
  parseMulDiv() {
    let left = this.parseUnary();
    while (
      this.peek().type === 'OP' &&
      (this.peek().value === '*' ||
        this.peek().value === '/' ||
        this.peek().value === '//' ||
        this.peek().value === '%')
    ) {
      const opTok = this.advance();
      const right = this.parseUnary();
      left = {
        type: 'BinaryOp',
        op: opTok.value,
        left,
        right,
        line: opTok.line,
        col: opTok.col,
      };
    }
    return left;
  }

  /** @returns {any} */
  parseUnary() {
    if (this.peek().type === 'OP' && (this.peek().value === '-' || this.peek().value === '+')) {
      const opTok = this.advance();
      const operand = this.parseUnary();
      return {
        type: 'UnaryOp',
        op: opTok.value,
        operand,
        line: opTok.line,
        col: opTok.col,
      };
    }
    return this.parsePower();
  }

  /** @returns {any} */
  parsePower() {
    const base = this.parsePostfix();
    if (this.match('OP', '**')) {
      const exp = this.parseUnary();
      return {
        type: 'BinaryOp',
        op: '**',
        left: base,
        right: exp,
        line: base.line,
        col: base.col,
      };
    }
    return base;
  }

  /** @returns {any} */
  parsePostfix() {
    let expr = this.parsePrimary();
    while (true) {
      if (this.match('OP', '.')) {
        const attrTok = this.expect('IDENT', undefined, 'SyntaxError: expected attribute name after .');
        expr = {
          type: 'Attribute',
          object: expr,
          attr: attrTok.value,
          line: attrTok.line,
          col: attrTok.col,
        };
      } else if (this.match('OP', '(')) {
        /** @type {any[]} */
        const args = [];
        /** @type {Array<{name: string, value: any}>} */
        const kwargs = [];
        let seenKwarg = false;

        while (!(this.peek().type === 'OP' && this.peek().value === ')')) {
          if (
            this.peek().type === 'IDENT' &&
            this.peek(1).type === 'OP' &&
            this.peek(1).value === '='
          ) {
            seenKwarg = true;
            const kTok = this.advance();
            this.advance(); // '='
            const val = this.parseExpression();
            kwargs.push({ name: kTok.value, value: val });
          } else {
            if (seenKwarg) {
              throw new ParseError(
                'SyntaxError: positional argument follows keyword argument',
                this.peek().line,
                this.peek().col
              );
            }
            args.push(this.parseExpression());
          }
          if (!this.match('OP', ',')) break;
        }
        this.expect('OP', ')', "SyntaxError: expected ')' after arguments");
        expr = {
          type: 'Call',
          callee: expr,
          args,
          kwargs,
          line: expr.line,
          col: expr.col,
        };
      } else if (this.match('OP', '[')) {
        const index = this.parseExpression();
        this.expect('OP', ']', "SyntaxError: expected ']' after index");
        expr = {
          type: 'Subscript',
          object: expr,
          index,
          line: expr.line,
          col: expr.col,
        };
      } else {
        break;
      }
    }
    return expr;
  }

  /** @returns {any} */
  parsePrimary() {
    const tok = this.peek();

    if (tok.type === 'NUMBER') {
      this.advance();
      const isFloat = tok.value.includes('.');
      return {
        type: 'Literal',
        value: isFloat ? parseFloat(tok.value) : parseInt(tok.value, 10),
        pyType: isFloat ? 'float' : 'int',
        line: tok.line,
        col: tok.col,
      };
    }

    if (tok.type === 'STRING') {
      this.advance();
      if (tok.isFString) {
        return this.parseFString(tok.value, tok.line, tok.col);
      }
      return {
        type: 'Literal',
        value: tok.value,
        pyType: 'str',
        line: tok.line,
        col: tok.col,
      };
    }

    if (tok.type === 'KEYWORD') {
      if (tok.value === 'True') {
        this.advance();
        return { type: 'Literal', value: true, pyType: 'bool', line: tok.line, col: tok.col };
      }
      if (tok.value === 'False') {
        this.advance();
        return { type: 'Literal', value: false, pyType: 'bool', line: tok.line, col: tok.col };
      }
      if (tok.value === 'None') {
        this.advance();
        return { type: 'Literal', value: null, pyType: 'None', line: tok.line, col: tok.col };
      }
    }

    if (tok.type === 'IDENT') {
      this.advance();
      return { type: 'Name', id: tok.value, line: tok.line, col: tok.col };
    }

    if (this.match('OP', '(')) {
      if (this.match('OP', ')')) {
        return { type: 'ListLiteral', elements: [], line: tok.line, col: tok.col };
      }
      const first = this.parseExpression();
      if (this.match('OP', ',')) {
        const elements = [first];
        while (!(this.peek().type === 'OP' && this.peek().value === ')')) {
          elements.push(this.parseExpression());
          if (!this.match('OP', ',')) break;
        }
        this.expect('OP', ')', "SyntaxError: expected ')'");
        return { type: 'ListLiteral', elements, line: tok.line, col: tok.col };
      }
      this.expect('OP', ')', "SyntaxError: expected ')'");
      return first;
    }

    if (this.match('OP', '[')) {
      /** @type {any[]} */
      const elements = [];
      while (!(this.peek().type === 'OP' && this.peek().value === ']')) {
        elements.push(this.parseExpression());
        if (!this.match('OP', ',')) break;
      }
      this.expect('OP', ']', "SyntaxError: expected ']'");
      return { type: 'ListLiteral', elements, line: tok.line, col: tok.col };
    }

    throw new ParseError(
      `SyntaxError: unexpected token '${tok.value || tok.type}'`,
      tok.line,
      tok.col
    );
  }

  /**
   * Parse an f-string into literal text segments and embedded expression ASTs.
   * @param {string} raw
   * @param {number} line
   * @param {number} col
   */
  parseFString(raw, line, col) {
    /** @type {Array<{kind: 'text', value: string} | {kind: 'expr', expr: any}>} */
    const parts = [];
    let i = 0;
    let buf = '';
    while (i < raw.length) {
      if (raw[i] === '{') {
        if (raw[i + 1] === '{') {
          buf += '{';
          i += 2;
          continue;
        }
        if (buf.length > 0) {
          parts.push({ kind: 'text', value: buf });
          buf = '';
        }
        let depth = 1;
        let j = i + 1;
        while (j < raw.length && depth > 0) {
          if (raw[j] === '{') depth += 1;
          else if (raw[j] === '}') depth -= 1;
          j += 1;
        }
        if (depth !== 0) {
          throw new ParseError('SyntaxError: f-string unclosed "{"', line, col);
        }
        const innerSrc = raw.slice(i + 1, j - 1).trim();
        if (!innerSrc) {
          throw new ParseError('SyntaxError: f-string empty expression "{}"', line, col);
        }
        const innerAst = parsePython(innerSrc);
        if (innerAst.body.length !== 1 || innerAst.body[0].type !== 'ExprStmt') {
          throw new ParseError('SyntaxError: invalid expression inside f-string', line, col);
        }
        parts.push({ kind: 'expr', expr: innerAst.body[0].expr });
        i = j;
      } else if (raw[i] === '}' && raw[i + 1] === '}') {
        buf += '}';
        i += 2;
      } else {
        buf += raw[i];
        i += 1;
      }
    }
    if (buf.length > 0) {
      parts.push({ kind: 'text', value: buf });
    }
    return { type: 'FString', parts, line, col };
  }
}
