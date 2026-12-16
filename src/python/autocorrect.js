// @ts-check

/**
 * Python Autocorrection & Autocomplete helpers for beginner-friendly editing.
 */

export const HERO_COMPLETIONS = [
  { label: 'move_right(steps=1)', insert: 'move_right()', cursorBack: 1, detail: 'Move hero right' },
  { label: 'move_left(steps=1)', insert: 'move_left()', cursorBack: 1, detail: 'Move hero left' },
  { label: 'move_up(steps=1)', insert: 'move_up()', cursorBack: 1, detail: 'Move hero up' },
  { label: 'move_down(steps=1)', insert: 'move_down()', cursorBack: 1, detail: 'Move hero down' },
  { label: 'attack()', insert: 'attack()', cursorBack: 0, detail: 'Attack ogre ahead' },
  { label: 'sees_ogre()', insert: 'sees_ogre()', cursorBack: 0, detail: 'True if an ogre is ahead' },
  { label: 'sees_spikes()', insert: 'sees_spikes()', cursorBack: 0, detail: 'True if spikes are ahead' },
  { label: 'path_clear()', insert: 'path_clear()', cursorBack: 0, detail: 'True if tile ahead is safe' },
  { label: 'at_exit()', insert: 'at_exit()', cursorBack: 0, detail: 'True when on exit tile' },
  { label: 'unlock(code)', insert: 'unlock()', cursorBack: 1, detail: 'Unlock adjacent iron gate' },
  { label: 'say(message)', insert: 'say("")', cursorBack: 2, detail: 'Display speech bubble' },
  { label: 'coins', insert: 'coins', cursorBack: 0, detail: 'Coins collected so far' },
];

export const KEYWORD_COMPLETIONS = [
  { label: 'hero', insert: 'hero.', cursorBack: 0, detail: 'Your dungeon hero' },
  { label: 'for i in range():', insert: 'for i in range():\n\t', cursorBack: 4, detail: 'Repeat N times' },
  { label: 'while condition:', insert: 'while :\n\t', cursorBack: 3, detail: 'Loop while true' },
  { label: 'if condition:', insert: 'if :\n\t', cursorBack: 3, detail: 'Conditional branch' },
  { label: 'elif condition:', insert: 'elif :\n\t', cursorBack: 3, detail: 'Else-if branch' },
  { label: 'else:', insert: 'else:\n\t', cursorBack: 0, detail: 'Fallback branch' },
  { label: 'def name():', insert: 'def ():', cursorBack: 3, detail: 'Define a function' },
  { label: 'return ', insert: 'return ', cursorBack: 0, detail: 'Return a value' },
  { label: 'range(n)', insert: 'range()', cursorBack: 1, detail: 'Number sequence' },
  { label: 'print()', insert: 'print()', cursorBack: 1, detail: 'Print to console' },
];

/** @type {Array<[RegExp, string, string]>} */
const CAMEL_FIXES = [
  [/\bHero\./g, 'hero.', 'Fixed `Hero.` -> `hero.`'],
  [/\bmoveRight\b/g, 'move_right', 'Fixed `moveRight` -> `move_right`'],
  [/\bmoveLeft\b/g, 'move_left', 'Fixed `moveLeft` -> `move_left`'],
  [/\bmoveUp\b/g, 'move_up', 'Fixed `moveUp` -> `move_up`'],
  [/\bmoveDown\b/g, 'move_down', 'Fixed `moveDown` -> `move_down`'],
  [/\bogreHp\b/g, 'ogre_hp', 'Fixed `ogreHp` -> `ogre_hp`'],
  [/\batExit\b/g, 'at_exit', 'Fixed `atExit` -> `at_exit`'],
  [/\bcanMove\b/g, 'can_move', 'Fixed `canMove` -> `can_move`'],
];

/**
 * Autocorrect common Python beginner mistakes outside string literals & comments.
 * @param {string} source
 * @returns {{ corrected: string, changes: Array<{line: number, message: string}> }}
 */
export function autocorrectPython(source) {
  const normalized = source
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'");

  const lines = normalized.split('\n');
  /** @type {Array<{line: number, message: string}>} */
  const changes = [];

  const fixedLines = lines.map((rawLine, idx) => {
    const lineNum = idx + 1;
    let line = rawLine;

    // Convert leading groups of 4 spaces into tab characters
    if (/^( {4})+/.test(line)) {
      line = line.replace(/^( {4})+/, (spaces) => '\t'.repeat(spaces.length / 4));
      changes.push({ line: lineNum, message: 'Converted 4-space indent to tab' });
    }

    // Separate trailing comment while preserving string literals
    const split = splitCodeAndComment(line);
    let code = split.code;
    const comment = split.comment;

    if (!code.trim()) return line;

    // Replace outside strings only
    code = transformOutsideStrings(code, (seg) => {
      let out = seg;

      // else if -> elif
      if (/\belse\s+if\b/.test(out)) {
        out = out.replace(/\belse\s+if\b/g, 'elif');
        changes.push({ line: lineNum, message: 'Fixed `else if` -> `elif`' });
      }

      // lowercase booleans / none
      if (/\b(true|false|none)\b/.test(out)) {
        out = out
          .replace(/\btrue\b/g, 'True')
          .replace(/\bfalse\b/g, 'False')
          .replace(/\bnone\b/g, 'None');
        changes.push({ line: lineNum, message: 'Capitalized `True` / `False` / `None`' });
      }

      // camelCase hero methods
      for (const [pattern, replacement, msg] of CAMEL_FIXES) {
        if (pattern.test(out)) {
          pattern.lastIndex = 0;
          out = out.replace(pattern, replacement);
          changes.push({ line: lineNum, message: msg });
        }
      }

      return out;
    });

    // Fix single `=` inside if/elif/while condition -> `==`
    const trimmed = code.trim();
    if (/^(if|elif|while)\b/.test(trimmed)) {
      const fixedEq = transformOutsideStrings(code, (seg) =>
        seg.replace(/([^=!<>])=([^=])/g, '$1==$2')
      );
      if (fixedEq !== code) {
        code = fixedEq;
        changes.push({ line: lineNum, message: 'Fixed `=` to `==` in condition' });
      }
    }

    // Add missing trailing ':' on block headers (if, elif, else, for, while, def)
    const codeRightTrimmed = code.replace(/\s+$/, '');
    const headerTrim = codeRightTrimmed.trimStart();
    const isBlockHeader =
      /^(if|elif|for|while|def)\b.+/.test(headerTrim) || /^else\b\s*$/.test(headerTrim);

    if (isBlockHeader && !headerTrim.endsWith(':') && !hasUnclosedParens(headerTrim)) {
      code = codeRightTrimmed + ':';
      changes.push({ line: lineNum, message: "Added missing ':' at end of block header" });
    }

    return comment ? `${code}${comment}` : code;
  });

  return {
    corrected: fixedLines.join('\n'),
    changes,
  };
}

/**
 * @param {string} line
 * @returns {{ code: string, comment: string }}
 */
function splitCodeAndComment(line) {
  let quote = '';
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (quote) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === quote) {
        quote = '';
      }
    } else {
      if (ch === '"' || ch === "'") {
        quote = ch;
      } else if (ch === '#') {
        return { code: line.slice(0, i), comment: line.slice(i) };
      }
    }
  }
  return { code: line, comment: '' };
}

/**
 * Apply transform only to non-string segments of a code line.
 * @param {string} code
 * @param {(segment: string) => string} fn
 * @returns {string}
 */
function transformOutsideStrings(code, fn) {
  let out = '';
  let buf = '';
  let quote = '';
  for (let i = 0; i < code.length; i++) {
    const ch = code[i];
    if (quote) {
      buf += ch;
      if (ch === '\\' && i + 1 < code.length) {
        i += 1;
        buf += code[i];
      } else if (ch === quote) {
        out += buf;
        buf = '';
        quote = '';
      }
    } else if (ch === '"' || ch === "'") {
      if (buf) {
        out += fn(buf);
        buf = '';
      }
      quote = ch;
      buf = ch;
    } else {
      buf += ch;
    }
  }
  if (buf) {
    out += quote ? buf : fn(buf);
  }
  return out;
}

/** @param {string} s */
function hasUnclosedParens(s) {
  let depth = 0;
  let quote = '';
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(' || ch === '[') {
      depth += 1;
    } else if (ch === ')' || ch === ']') {
      depth -= 1;
    }
  }
  return depth > 0;
}
