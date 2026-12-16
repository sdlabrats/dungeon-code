// @ts-check

/**
 * Lightweight IDE-style Python syntax highlighter.
 * Produces safe HTML spans aligned character-for-character with textarea text.
 */

const PY_KEYWORDS = new Set([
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
]);

const PY_CONSTANTS = new Set(['True', 'False', 'None']);

const PY_BUILTINS = new Set([
  'hero',
  'range',
  'len',
  'abs',
  'min',
  'max',
  'round',
  'int',
  'float',
  'str',
  'bool',
  'print',
]);

/** @param {string} s */
function escHtml(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * @param {string} cls
 * @param {string} text
 */
function span(cls, text) {
  return `<span class="${cls}">${escHtml(text)}</span>`;
}

/**
 * Highlight Python source code into HTML spans while preserving exact character positions.
 * @param {string} source
 * @returns {string}
 */
export function highlightPython(source) {
  let out = '';
  let i = 0;
  const n = source.length;
  let afterDef = false;

  while (i < n) {
    const ch = source[i];

    // Comments
    if (ch === '#') {
      let end = i;
      while (end < n && source[end] !== '\n') end += 1;
      out += span('tok-comment', source.slice(i, end));
      i = end;
      afterDef = false;
      continue;
    }

    // f-string prefix or string literal
    if (
      (ch === '"' || ch === "'") ||
      ((ch === 'f' || ch === 'F') && (source[i + 1] === '"' || source[i + 1] === "'"))
    ) {
      const start = i;
      const quote = ch === 'f' || ch === 'F' ? source[i + 1] : ch;
      i = ch === 'f' || ch === 'F' ? i + 2 : i + 1;
      while (i < n) {
        if (source[i] === '\\' && i + 1 < n) {
          i += 2;
          continue;
        }
        if (source[i] === quote) {
          i += 1;
          break;
        }
        if (source[i] === '\n') break;
        i += 1;
      }
      out += span('tok-string', source.slice(start, i));
      afterDef = false;
      continue;
    }

    // Numbers
    if (ch >= '0' && ch <= '9') {
      const start = i;
      while (i < n && ((source[i] >= '0' && source[i] <= '9') || source[i] === '.' || source[i] === '_')) {
        i += 1;
      }
      out += span('tok-number', source.slice(start, i));
      afterDef = false;
      continue;
    }

    // Identifiers & keywords
    if ((ch >= 'a' && ch <= 'z') || (ch >= 'A' && ch <= 'Z') || ch === '_') {
      const start = i;
      while (
        i < n &&
        ((source[i] >= 'a' && source[i] <= 'z') ||
          (source[i] >= 'A' && source[i] <= 'Z') ||
          (source[i] >= '0' && source[i] <= '9') ||
          source[i] === '_')
      ) {
        i += 1;
      }
      const word = source.slice(start, i);

      // Look ahead for '(' (skipping spaces) to detect function/method calls
      let k = i;
      while (k < n && source[k] === ' ') k += 1;
      const isCall = source[k] === '(';

      if (PY_KEYWORDS.has(word)) {
        out += span('tok-keyword', word);
        afterDef = word === 'def';
      } else if (PY_CONSTANTS.has(word)) {
        out += span('tok-const', word);
        afterDef = false;
      } else if (PY_BUILTINS.has(word)) {
        out += span('tok-builtin', word);
        afterDef = false;
      } else if (afterDef || isCall) {
        out += span('tok-func', word);
        afterDef = false;
      } else {
        out += escHtml(word);
        afterDef = false;
      }
      continue;
    }

    // Operators & punctuation
    if ('=+-*/%<>!:,.()[]'.includes(ch)) {
      if ('=+-*/%<>!'.includes(ch)) {
        out += span('tok-op', ch);
      } else {
        out += span('tok-punct', ch);
      }
      if (ch !== ' ') afterDef = false;
      i += 1;
      continue;
    }

    out += escHtml(ch);
    if (ch === '\n') afterDef = false;
    i += 1;
  }

  return out;
}
