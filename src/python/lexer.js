// @ts-check

/**
 * Python Lexer with INDENT / DEDENT support and line/column tracking.
 */

export const KEYWORDS = new Set([
  'def',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'while',
  'break',
  'continue',
  'pass',
  'and',
  'or',
  'not',
  'True',
  'False',
  'None',
  // Sandbox-restricted / unsupported keywords detected clearly
  'import',
  'from',
  'class',
  'try',
  'except',
  'finally',
  'raise',
  'with',
  'as',
  'lambda',
  'global',
  'nonlocal',
  'assert',
  'del',
  'yield',
  'async',
  'await',
]);

/**
 * @typedef {Object} Token
 * @property {string} type
 * @property {string} value
 * @property {number} line
 * @property {number} col
 * @property {boolean} [isFString]
 */

export class LexerError extends Error {
  /**
   * @param {string} message
   * @param {number} line
   * @param {number} col
   */
  constructor(message, line, col) {
    super(message);
    this.line = line;
    this.col = col;
  }
}

const TWO_CHAR_OPS = new Set([
  '==',
  '!=',
  '<=',
  '>=',
  '//',
  '**',
  '+=',
  '-=',
  '*=',
  '/=',
  '%=',
  '->',
]);

const THREE_CHAR_OPS = new Set(['//=', '**=']);

const SINGLE_CHAR_TOKENS = new Set([
  '+',
  '-',
  '*',
  '/',
  '%',
  '<',
  '>',
  '=',
  '(',
  ')',
  '[',
  ']',
  '{',
  '}',
  ':',
  ',',
  '.',
  '|',
]);

/**
 * @param {string} source
 * @returns {Token[]}
 */
export function tokenize(source) {
  const normalized = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const lines = normalized.split('\n');

  /** @type {Token[]} */
  const tokens = [];
  /** @type {number[]} */
  const indentStack = [0];
  let parenDepth = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx++) {
    const rawLine = lines[lineIdx];
    const lineNum = lineIdx + 1;

    // Measure leading indentation (convert tab to 4 spaces if used consistently)
    let indent = 0;
    let pos = 0;
    while (pos < rawLine.length) {
      const ch = rawLine[pos];
      if (ch === ' ') {
        indent += 1;
        pos += 1;
      } else if (ch === '\t') {
        indent += 4;
        pos += 1;
      } else {
        break;
      }
    }

    // Skip blank lines and comment-only lines
    if (pos >= rawLine.length || rawLine[pos] === '#') {
      continue;
    }

    // Handle indentation changes only at top-level bracket depth
    if (parenDepth === 0) {
      const topIndent = indentStack[indentStack.length - 1];
      if (indent > topIndent) {
        indentStack.push(indent);
        tokens.push({ type: 'INDENT', value: '', line: lineNum, col: 1 });
      } else if (indent < topIndent) {
        while (indentStack.length > 1 && indentStack[indentStack.length - 1] > indent) {
          indentStack.pop();
          tokens.push({ type: 'DEDENT', value: '', line: lineNum, col: 1 });
        }
        if (indentStack[indentStack.length - 1] !== indent) {
          throw new LexerError(
            `IndentationError: unindent does not match any outer indentation level`,
            lineNum,
            1
          );
        }
      }
    }

    // Scan tokens on this line
    while (pos < rawLine.length) {
      const ch = rawLine[pos];
      const col = pos + 1;

      if (ch === ' ' || ch === '\t') {
        pos += 1;
        continue;
      }

      if (ch === '#') {
        break;
      }

      // f-string literal
      if ((ch === 'f' || ch === 'F') && pos + 1 < rawLine.length && (rawLine[pos + 1] === '"' || rawLine[pos + 1] === "'")) {
        const quote = rawLine[pos + 1];
        const parsed = readString(rawLine, pos + 1, quote, lineNum);
        tokens.push({ type: 'STRING', value: parsed.value, line: lineNum, col, isFString: true });
        pos = parsed.nextPos;
        continue;
      }

      // Normal string literal
      if (ch === '"' || ch === "'") {
        const parsed = readString(rawLine, pos, ch, lineNum);
        tokens.push({ type: 'STRING', value: parsed.value, line: lineNum, col, isFString: false });
        pos = parsed.nextPos;
        continue;
      }

      // Number literal
      if (isDigit(ch) || (ch === '.' && pos + 1 < rawLine.length && isDigit(rawLine[pos + 1]))) {
        let end = pos;
        let seenDot = ch === '.';
        if (seenDot) end += 1;
        while (end < rawLine.length) {
          const c = rawLine[end];
          if (isDigit(c)) {
            end += 1;
          } else if (c === '.' && !seenDot) {
            seenDot = true;
            end += 1;
          } else if (c === '_') {
            end += 1;
          } else {
            break;
          }
        }
        const rawNum = rawLine.slice(pos, end).replace(/_/g, '');
        tokens.push({ type: 'NUMBER', value: rawNum, line: lineNum, col });
        pos = end;
        continue;
      }

      // Identifier or keyword
      if (isIdentStart(ch)) {
        let end = pos + 1;
        while (end < rawLine.length && isIdentPart(rawLine[end])) {
          end += 1;
        }
        const word = rawLine.slice(pos, end);
        tokens.push({
          type: KEYWORDS.has(word) ? 'KEYWORD' : 'IDENT',
          value: word,
          line: lineNum,
          col,
        });
        pos = end;
        continue;
      }

      // 3-char operators
      if (pos + 2 < rawLine.length) {
        const three = rawLine.slice(pos, pos + 3);
        if (THREE_CHAR_OPS.has(three)) {
          tokens.push({ type: 'OP', value: three, line: lineNum, col });
          pos += 3;
          continue;
        }
      }

      // 2-char operators
      if (pos + 1 < rawLine.length) {
        const two = rawLine.slice(pos, pos + 2);
        if (TWO_CHAR_OPS.has(two)) {
          tokens.push({ type: 'OP', value: two, line: lineNum, col });
          pos += 2;
          continue;
        }
      }

      // Single-char operators & delimiters
      if (SINGLE_CHAR_TOKENS.has(ch)) {
        if (ch === '(' || ch === '[' || ch === '{') {
          parenDepth += 1;
        } else if (ch === ')' || ch === ']' || ch === '}') {
          parenDepth = Math.max(0, parenDepth - 1);
        }
        tokens.push({ type: 'OP', value: ch, line: lineNum, col });
        pos += 1;
        continue;
      }

      throw new LexerError(`SyntaxError: unexpected character '${ch}'`, lineNum, col);
    }

    if (parenDepth === 0) {
      tokens.push({ type: 'NEWLINE', value: '\n', line: lineNum, col: rawLine.length + 1 });
    }
  }

  if (parenDepth > 0) {
    throw new LexerError(`SyntaxError: unclosed '(' or '['`, lines.length, 1);
  }

  while (indentStack.length > 1) {
    indentStack.pop();
    tokens.push({ type: 'DEDENT', value: '', line: lines.length, col: 1 });
  }

  tokens.push({ type: 'EOF', value: '', line: lines.length, col: 1 });
  return tokens;
}

/**
 * @param {string} line
 * @param {number} startQuotePos
 * @param {string} quote
 * @param {number} lineNum
 * @returns {{ value: string, nextPos: number }}
 */
function readString(line, startQuotePos, quote, lineNum) {
  let pos = startQuotePos + 1;
  let out = '';
  while (pos < line.length) {
    const ch = line[pos];
    if (ch === '\\') {
      if (pos + 1 >= line.length) {
        throw new LexerError(`SyntaxError: unterminated string escape`, lineNum, pos + 1);
      }
      const next = line[pos + 1];
      if (next === 'n') out += '\n';
      else if (next === 't') out += '\t';
      else if (next === '\\') out += '\\';
      else if (next === "'") out += "'";
      else if (next === '"') out += '"';
      else out += next;
      pos += 2;
      continue;
    }
    if (ch === quote) {
      return { value: out, nextPos: pos + 1 };
    }
    out += ch;
    pos += 1;
  }
  throw new LexerError(`SyntaxError: unterminated string literal`, lineNum, startQuotePos + 1);
}

/** @param {string} ch */
function isDigit(ch) {
  return ch >= '0' && ch <= '9';
}

/** @param {string} ch */
function isIdentStart(ch) {
  return (ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_';
}

/** @param {string} ch */
function isIdentPart(ch) {
  return isIdentStart(ch) || isDigit(ch);
}
