// @ts-check

import { DungeonWorld } from '../engine/world.js';
import { DungeonRenderer } from '../engine/renderer.js';
import { runSandboxedPython, staticCheckPython } from '../python/runner.js';
import {
  autocorrectPython,
  HERO_COMPLETIONS,
  KEYWORD_COMPLETIONS,
} from '../python/autocorrect.js';
import { highlightPython } from '../python/highlight.js';
import { sfx } from '../audio/sfx.js';
import { showConceptModal, showHintModal, showObjectivesModal, showResultModal } from './modal.js';

/**
 * Interactive Level Play View:
 * Balanced split-screen where Canvas, Objectives, Console, Code Editor, Snippet Helper, and Commands are all visible.
 */

/** @param {string} str */
function esc(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

const FULL_HERO_COMMANDS = [
  'hero.move_right(steps)',
  'hero.move_left(steps)',
  'hero.move_up(steps)',
  'hero.move_down(steps)',
  'hero.attack()',
  'hero.sees_ogre()',
  'hero.sees_spikes()',
  'hero.path_clear()',
  'hero.at_exit()',
  'hero.unlock(code)',
  'hero.say(message)',
  'hero.coins',
];

/**
 * Categorize a command string for color-coding in the all commands area.
 * @param {string} cmd
 * @returns {string}
 */
function getCommandClass(cmd) {
  const lower = cmd.toLowerCase();
  if (lower.includes('sees_') || lower.includes('path_clear')) return 'cmd-sense';
  if (lower.includes('move_') || lower.includes('at_exit')) return 'cmd-move';
  if (lower.includes('attack')) return 'cmd-combat';
  if (lower.includes('unlock') || lower.includes('say')) return 'cmd-action';
  return 'cmd-data';
}

/** @type {Record<string, string>} */
const PAIRS = {
  '(': ')',
  '[': ']',
  '"': '"',
  "'": "'",
};

/**
 * @param {HTMLElement} container
 * @param {HTMLElement} modalRoot
 * @param {{
 *   level: import('../types.js').LevelDef,
 *   realm: import('../types.js').RealmDef,
 *   savedCode: string | null,
 *   seenPaths: string[],
 *   hasNext: boolean,
 *   unlockedNextRealm: import('../types.js').RealmDef | null,
 *   isFinalVictory: boolean,
 *   muted: boolean,
 *   onToggleMute: () => void,
 *   onSaveCode: (code: string) => void,
 *   onRecordSeenPath: (paths: string[]) => void,
 *   onLevelComplete: (coinsEarned: number, totalCoins: number) => void,
 *   onBackToMap: () => void,
 *   onNextLevel: () => void,
 *   onContinueAfterRealm: () => void
 * }} opts
 * @returns {() => void} cleanup function
 */
export function mountLevelView(container, modalRoot, opts) {
  const {
    level,
    realm,
    savedCode,
    seenPaths,
    hasNext,
    unlockedNextRealm,
    isFinalVictory,
    muted,
    onToggleMute,
    onSaveCode,
    onRecordSeenPath,
    onLevelComplete,
    onBackToMap,
    onNextLevel,
    onContinueAfterRealm,
  } = opts;

  let initialWorld = new DungeonWorld(level, { previewOnly: true });
  const seenPathSet = new Set(seenPaths || []);
  let playbackTimer = 0;
  let isPlaying = false;
  let showAllCommands = false;
  let activeExecLine = 0;

  const presetNames = (level.presetVariables || []).map((p) => p.name);
  const randomNotices = [
    ...(level.randomTiles || []).map((r) => r.label),
    ...(level.ogres || []).filter((o) => Boolean(o.label)).map((o) => /** @type {string} */ (o.label)),
    ...(level.presetVariables || []).map((p) => p.label),
  ];

  const hintTexts = level.hints || level.lesson.tips || [];
  const totalHints = hintTexts.length + 1;
  let hintsRevealed = 0;
  let runsSinceLastHint = 0;

  const initialCode = savedCode !== null ? savedCode : level.starterCode;

  container.innerHTML = `
    <div class="level-screen" style="--realm-accent: ${realm.accentColor}; --realm-soft: ${realm.accentSoft};">
      <header class="top-bar realm-top-bar">
        <div class="brand-group">
          <button type="button" class="btn btn-iron btn-sm" id="back-map-btn">← ${esc(realm.title)}</button>
          <div>
            <h1 class="level-heading">${esc(level.title)}</h1>
            <p class="level-subheading">${esc(level.nodeLabel)} • ${esc(level.concept)}</p>
          </div>
        </div>
        <div class="hud-pills">
          <div class="hud-pill" id="hud-coins">
            <span class="coin-glyph" aria-hidden="true">🪙</span>
            <span>Coins: <strong>0/${initialWorld.totalCoinsAvailable}</strong></span>
          </div>
          <button type="button" class="btn btn-iron btn-sm" id="show-lesson-btn">? Learn</button>
          <button type="button" class="btn btn-iron btn-sm" id="lvl-mute-btn">
            ${muted ? '🔇 Muted' : '🔊 Sound'}
          </button>
        </div>
      </header>

      <div class="play-grid">
        <section class="arena-pane">
          <div class="viewport-frame">
            <canvas id="dungeon-canvas" class="dungeon-canvas"></canvas>
            ${
              randomNotices.length > 0
                ? `<div class="cyan-callout" id="cyan-callout">
                    <span class="cyan-dot" aria-hidden="true">?</span>
                    <span>${randomNotices.map((n) => esc(n)).join(' • ')}</span>
                  </div>`
                : ''
            }
          </div>

          <div class="stone-card objectives-card" id="objectives-card">
            <div class="card-header">Objectives</div>
            <ul class="objectives-list" id="objectives-list"></ul>
          </div>

          <div class="stone-card console-card" id="console-card" style="display: none;">
            <div class="card-header">Dungeon Console</div>
            <div class="console-log" id="console-log"></div>
          </div>
        </section>

        <section class="editor-pane">
          <div class="editor-header">
            <span class="editor-title">hero_plan.py</span>
            <span class="type-pill is-ok" id="code-status-pill">✓ Ready</span>
            <button type="button" class="btn btn-iron btn-sm autofix-btn" id="autofix-btn" style="display: none;">
              ✨ Auto-Fix
            </button>
            <div class="editor-controls">
              <button type="button" class="btn btn-ember btn-sm" id="run-btn" title="Ctrl+Enter">▶ Run</button>
              <button type="button" class="btn btn-iron btn-sm" id="reset-world-btn">⏹ Reset</button>
              <button type="button" class="btn btn-iron btn-sm hint-btn" id="hint-btn">
                💡 Hint (0/${totalHints})
              </button>
              <button type="button" class="btn btn-iron btn-sm" id="reset-code-btn">Restore</button>
            </div>
          </div>

          <div class="editor-shell" id="editor-shell">
            <div class="line-gutter" id="line-gutter" aria-hidden="true"></div>
            <div class="editor-input-wrap">
              <div class="active-line-highlight" id="active-line-highlight" style="display: none;"></div>
              <pre class="code-highlight" id="code-highlight" aria-hidden="true"></pre>
              <textarea
                id="code-editor"
                class="code-editor"
                spellcheck="false"
                autocapitalize="off"
                autocomplete="off"
                autocorrect="off"
                aria-label="Python code editor"
              ></textarea>
              <div class="autocomplete-menu" id="autocomplete-menu" style="display: none;"></div>
            </div>
          </div>

          <div class="stone-card snippet-helper-card">
            ${
              level.snippetHelper
                ? `<div class="card-header">📖 ${esc(level.snippetHelper.title)}</div>
                   <pre class="snippet-helper-code"><code>${highlightPython(level.snippetHelper.code)}</code></pre>
                   <p class="snippet-helper-tip">${esc(level.snippetHelper.tip)}</p>`
                : `<div class="card-header">📖 Hero Help</div>`
            }
            <div class="integrated-commands">
              <div class="commands-header">
                <span class="all-commands-label">all commands:</span>
                <button type="button" class="link-btn" id="toggle-all-cmds-btn">Show Full List</button>
              </div>
              <div class="commands-list" id="commands-list"></div>
            </div>
          </div>
        </section>
      </div>
    </div>
  `;

  const canvas = /** @type {HTMLCanvasElement} */ (container.querySelector('#dungeon-canvas'));
  const renderer = new DungeonRenderer(canvas);
  renderer.setState(initialWorld.snapshot());

  const editor = /** @type {HTMLTextAreaElement} */ (container.querySelector('#code-editor'));
  const editorShell = /** @type {HTMLElement} */ (container.querySelector('#editor-shell'));
  const codeHighlight = /** @type {HTMLPreElement} */ (container.querySelector('#code-highlight'));
  const gutter = /** @type {HTMLElement} */ (container.querySelector('#line-gutter'));
  const activeLineEl = /** @type {HTMLElement} */ (container.querySelector('#active-line-highlight'));
  const statusPill = /** @type {HTMLElement} */ (container.querySelector('#code-status-pill'));
  const autofixBtn = /** @type {HTMLButtonElement} */ (container.querySelector('#autofix-btn'));
  const acMenu = /** @type {HTMLElement} */ (container.querySelector('#autocomplete-menu'));
  const consoleCard = /** @type {HTMLElement} */ (container.querySelector('#console-card'));
  const consoleLog = /** @type {HTMLElement} */ (container.querySelector('#console-log'));
  const objectivesCard = /** @type {HTMLElement} */ (container.querySelector('#objectives-card'));
  const objectivesList = /** @type {HTMLElement} */ (container.querySelector('#objectives-list'));
  const commandsList = /** @type {HTMLElement} */ (container.querySelector('#commands-list'));
  const hudCoins = /** @type {HTMLElement} */ (container.querySelector('#hud-coins'));
  const runBtn = /** @type {HTMLButtonElement} */ (container.querySelector('#run-btn'));
  const hintBtn = /** @type {HTMLButtonElement} */ (container.querySelector('#hint-btn'));

  editor.value = initialCode;

  /** @type {Array<{label: string, insert: string, cursorBack: number, detail: string}>} */
  let acItems = [];
  let acIndex = 0;
  let acReplaceStart = 0;

  function hideAutocomplete() {
    acMenu.style.display = 'none';
    acItems = [];
  }

  function updateAutocomplete() {
    const pos = editor.selectionStart;
    if (pos !== editor.selectionEnd) {
      hideAutocomplete();
      return;
    }
    const before = editor.value.slice(0, pos);
    const lineStart = before.lastIndexOf('\n') + 1;
    const linePrefix = before.slice(lineStart);

    const heroMatch = linePrefix.match(/(?:^|[^A-Za-z0-9_])hero\.([A-Za-z0-9_]*)$/);
    if (heroMatch) {
      const prefix = heroMatch[1].toLowerCase();
      const matches = HERO_COMPLETIONS.filter((c) => c.label.toLowerCase().startsWith(prefix));
      if (matches.length > 0) {
        acItems = matches;
        acReplaceStart = pos - heroMatch[1].length;
        acIndex = 0;
        renderAutocomplete(linePrefix, before.slice(0, lineStart).split('\n').length);
        return;
      }
    }

    const wordMatch = linePrefix.match(/(?:^|[\s(])([A-Za-z_][A-Za-z0-9_]{1,})$/);
    if (wordMatch) {
      const prefix = wordMatch[1].toLowerCase();
      const matches = KEYWORD_COMPLETIONS.filter(
        (c) => c.label.toLowerCase().startsWith(prefix) && c.label.toLowerCase() !== prefix
      );
      if (matches.length > 0) {
        acItems = matches;
        acReplaceStart = pos - wordMatch[1].length;
        acIndex = 0;
        renderAutocomplete(linePrefix, before.slice(0, lineStart).split('\n').length);
        return;
      }
    }

    hideAutocomplete();
  }

  /**
   * @param {string} linePrefix
   * @param {number} lineCountBefore
   */
  function renderAutocomplete(linePrefix, lineCountBefore) {
    const lineHeight = 22;
    const lineEls = codeHighlight.children;
    const lineEl = /** @type {HTMLElement | undefined} */ (lineEls[lineCountBefore - 1]);
    const rawTop = lineEl
      ? lineEl.offsetTop + lineEl.offsetHeight + 2 - editor.scrollTop
      : 14 + lineCountBefore * lineHeight - editor.scrollTop;
    const maxTop = Math.max(24, editor.clientHeight - 4);
    const top = Math.max(24, Math.min(maxTop, rawTop));
    const maxLeft = Math.max(14, editor.clientWidth - 280);
    const left = Math.min(maxLeft, 14 + Math.max(0, linePrefix.length - 4) * 7.8);

    acMenu.style.top = `${top}px`;
    acMenu.style.left = `${left}px`;
    acMenu.style.display = 'block';
    acMenu.innerHTML = acItems
      .map(
        (item, idx) => `
        <button type="button" class="ac-item ${idx === acIndex ? 'is-selected' : ''}" data-ac-idx="${idx}">
          <span class="ac-label">${esc(item.label)}</span>
          <span class="ac-detail">${esc(item.detail)}</span>
        </button>
      `
      )
      .join('');

    acMenu.querySelectorAll('.ac-item').forEach((btn) => {
      btn.addEventListener('mousedown', (e) => {
        e.preventDefault();
        const idx = Number(btn.getAttribute('data-ac-idx'));
        applyAutocomplete(idx);
      });
    });
  }

  /** @param {number} idx */
  function applyAutocomplete(idx) {
    const item = acItems[idx];
    if (!item) return;
    const pos = editor.selectionStart;
    const val = editor.value;
    const nextVal = val.slice(0, acReplaceStart) + item.insert + val.slice(pos);
    const newCursor = acReplaceStart + item.insert.length - item.cursorBack;
    editor.value = nextVal;
    editor.selectionStart = editor.selectionEnd = newCursor;
    hideAutocomplete();
    editor.dispatchEvent(new Event('input'));
    if (item.insert === 'hero.') {
      updateAutocomplete();
    }
  }

  function renderCommands() {
    const cmds = showAllCommands
      ? FULL_HERO_COMMANDS
      : level.availableCommands && level.availableCommands.length > 0
        ? level.availableCommands
        : FULL_HERO_COMMANDS;
    commandsList.innerHTML = cmds
      .map((c) => `<code class="cmd-chip ${getCommandClass(c)}">${esc(c)}</code>`)
      .join('');
  }
  renderCommands();

  /** @param {import('../types.js').WorldSnapshot} snap */
  function updateHud(snap) {
    hudCoins.innerHTML = `<span class="coin-glyph" aria-hidden="true">🪙</span><span>Coins: <strong>${snap.hero.coins}/${snap.totalCoinsAvailable}</strong></span>`;
  }

  /** @returns {string[]} */
  function getInitialObjectiveLabels() {
    const dummyConstructs = {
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
    return initialWorld.evaluateWin(dummyConstructs).objectiveStatuses.map((s) => s.label);
  }

  /**
   * @param {Array<{label: string, passed: boolean}> | null} [statuses]
   * @param {boolean} [failed]
   */
  function renderObjectives(statuses = null, failed = false) {
    const hasResult = statuses !== null || failed;
    const resolved =
      statuses || getInitialObjectiveLabels().map((label) => ({ label, passed: false }));
    objectivesCard.classList.toggle('is-failed', failed);
    objectivesCard.classList.toggle(
      'is-passed',
      !failed && statuses !== null && resolved.every((s) => s.passed)
    );
    objectivesList.innerHTML = resolved
      .map((s) => {
        const cls = s.passed ? 'is-done' : hasResult ? 'is-fail' : '';
        const icon = s.passed ? '✓' : hasResult ? '✕' : '○';
        return `<li class="${cls}"><span class="obj-mark">${icon}</span><span>${esc(s.label)}</span></li>`;
      })
      .join('');
  }
  renderObjectives();

  function syncHighlight() {
    if (editor.clientWidth > 0) {
      codeHighlight.style.width = `${editor.clientWidth}px`;
    }
    const rawLines = editor.value.split('\n');
    codeHighlight.innerHTML = rawLines
      .map((line) => `<div class="hl-line">${line ? highlightPython(line) : '\u200b'}</div>`)
      .join('');
    codeHighlight.scrollTop = editor.scrollTop;
    codeHighlight.scrollLeft = editor.scrollLeft;
  }

  let lastEditorHeight = 0;

  function syncLineNumbers() {
    syncHighlight();
    const lineEls = codeHighlight.children;
    let html = '';
    let contentLinesHeight = 0;
    for (let i = 0; i < Math.max(1, lineEls.length); i++) {
      const h = lineEls[i] ? lineEls[i].getBoundingClientRect().height : 22;
      contentLinesHeight += h;
      html += `<div class="gutter-num ${i + 1 === activeExecLine ? 'is-active' : ''}" style="height: ${h}px">${i + 1}</div>`;
    }
    gutter.innerHTML = html;

    // Auto-size editor shell to code height + ~6 newlines ahead, clamped between min and max
    const lookaheadPx = 6 * 22;
    const targetHeight = Math.max(190, Math.min(420, Math.ceil(contentLinesHeight + 28 + lookaheadPx)));
    if (targetHeight !== lastEditorHeight) {
      lastEditorHeight = targetHeight;
      editorShell.style.height = `${targetHeight}px`;
    }

    gutter.scrollTop = editor.scrollTop;

    if (activeExecLine > 0 && lineEls[activeExecLine - 1]) {
      const targetEl = /** @type {HTMLElement} */ (lineEls[activeExecLine - 1]);
      const relTop = targetEl.offsetTop - editor.scrollTop;
      if (relTop >= 0 && relTop + targetEl.offsetHeight <= editor.clientHeight + 2) {
        activeLineEl.style.display = 'block';
        activeLineEl.style.top = `${relTop}px`;
        activeLineEl.style.height = `${targetEl.offsetHeight}px`;
      } else {
        activeLineEl.style.display = 'none';
      }
    } else {
      activeLineEl.style.display = 'none';
    }
  }
  syncLineNumbers();

  const resizeObserver =
    typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(() => syncLineNumbers())
      : null;
  resizeObserver?.observe(editor);

  let checkTimer = 0;
  function runLiveCheck() {
    const auto = autocorrectPython(editor.value);
    if (auto.changes.length > 0) {
      autofixBtn.style.display = 'inline-flex';
      autofixBtn.textContent = `✨ Auto-Correct (${auto.changes.length})`;
      autofixBtn.title = auto.changes.map((c) => `L${c.line}: ${c.message}`).join('\n');
    } else {
      autofixBtn.style.display = 'none';
    }

    const res = staticCheckPython(auto.corrected, presetNames);
    if (res.ok && auto.changes.length === 0) {
      statusPill.className = 'type-pill is-ok';
      statusPill.textContent = '✓ Python Ready';
      statusPill.title = 'Python syntax is valid';
    } else if (res.ok && auto.changes.length > 0) {
      statusPill.className = 'type-pill is-fix';
      statusPill.textContent = `✨ ${auto.changes.length} Auto-Fix Ready`;
      statusPill.title = 'Click Auto-Correct or Run Python to apply fixes automatically';
    } else {
      const first = res.diagnostics[0];
      statusPill.className = 'type-pill is-err';
      statusPill.textContent = `✕ Line ${first.line}: Error`;
      statusPill.title = first.message;
    }
  }
  runLiveCheck();

  function applyAutoFixToEditor() {
    const auto = autocorrectPython(editor.value);
    if (auto.changes.length === 0) return [];
    const cursor = editor.selectionStart;
    editor.value = auto.corrected;
    editor.selectionStart = editor.selectionEnd = Math.min(cursor, editor.value.length);
    onSaveCode(editor.value);
    syncLineNumbers();
    runLiveCheck();
    return auto.changes;
  }

  function updateHintBtnLabel() {
    if (hintsRevealed >= totalHints) {
      hintBtn.textContent = `💡 Hints (${totalHints}/${totalHints})`;
    } else {
      hintBtn.textContent = `💡 Hint (${hintsRevealed}/${totalHints})`;
    }
  }
  updateHintBtnLabel();

  function openHintPopup(errorMsg = '') {
    showHintModal(modalRoot, {
      level,
      hints: hintTexts,
      hintsRevealed,
      totalHints,
      canUnlockNext: runsSinceLastHint >= 1 && hintsRevealed < totalHints,
      errorMsg,
      onRequestNextHint: () => {
        if (runsSinceLastHint < 1 || hintsRevealed >= totalHints) return;
        hintsRevealed += 1;
        runsSinceLastHint = 0;
        updateHintBtnLabel();
        openHintPopup('');
      },
      onUseSolution: () => {
        editor.value = level.solutionCode;
        onSaveCode(editor.value);
        syncLineNumbers();
        runLiveCheck();
        sfx.unlock();
        editor.focus();
      },
      onClose: () => {
        editor.focus();
      },
    });
  }

  function stopPlayback() {
    if (playbackTimer) {
      clearTimeout(playbackTimer);
      playbackTimer = 0;
    }
    isPlaying = false;
    activeExecLine = 0;
    syncLineNumbers();
    runBtn.disabled = false;
    runBtn.textContent = '▶ Run';
  }

  function resetWorld() {
    stopPlayback();
    initialWorld = new DungeonWorld(level, { previewOnly: true });
    renderer.clearPopups();
    renderer.setState(initialWorld.snapshot());
    updateHud(initialWorld.snapshot());
    renderObjectives();
    consoleLog.innerHTML = '';
    consoleCard.style.display = 'none';
  }

  /** @param {Array<{text: string, cls: string}>} entries */
  function appendLogs(entries) {
    consoleCard.style.display = 'block';
    consoleLog.innerHTML = entries
      .map((e) => `<div class="log-line ${e.cls}">${esc(e.text)}</div>`)
      .join('');
    consoleLog.scrollTop = consoleLog.scrollHeight;
  }

  async function handleRun() {
    if (isPlaying) return;
    stopPlayback();
    hideAutocomplete();
    renderer.clearPopups();
    renderObjectives();

    const fixes = applyAutoFixToEditor();
    onSaveCode(editor.value);
    runsSinceLastHint += 1;

    runBtn.disabled = true;
    runBtn.textContent = 'Running...';

    const result = await runSandboxedPython(editor.value, level);

    if (!result.ok && result.diagnostics.length > 0) {
      sfx.error();
      const diagEntries = fixes.map((f) => ({
        text: `✨ Auto-corrected [Line ${f.line}]: ${f.message}`,
        cls: 'is-say',
      }));
      for (const d of result.diagnostics) {
        diagEntries.push({ text: `[Line ${d.line}] ${d.message}`, cls: 'is-error' });
      }
      appendLogs(diagEntries);
      renderObjectives(null, true);
      runBtn.disabled = false;
      runBtn.textContent = '▶ Run';
      return;
    }

    isPlaying = true;
    runBtn.textContent = 'Playing...';
    /** @type {Array<{text: string, cls: string}>} */
    const liveLogs = fixes.map((f) => ({
      text: `✨ Auto-corrected [Line ${f.line}]: ${f.message}`,
      cls: 'is-say',
    }));
    liveLogs.push({ text: '✓ Running in Python sandbox...', cls: 'is-ok' });
    for (const logMsg of result.logs) {
      if (logMsg.startsWith('🎲')) {
        liveLogs.push({ text: logMsg, cls: 'is-cyan' });
      }
    }
    appendLogs(liveLogs);

    const frames = result.frames;
    let idx = 0;
    let prevX = initialWorld.hero.x;
    let prevY = initialWorld.hero.y;
    let recordedNewPath = false;

    const stepFrame = () => {
      if (!isPlaying || idx >= frames.length) {
        if (recordedNewPath) {
          onRecordSeenPath(Array.from(seenPathSet));
        }
        activeExecLine = 0;
        syncLineNumbers();
        isPlaying = false;
        runBtn.disabled = false;
        runBtn.textContent = '▶ Run';

        renderObjectives(result.objectiveStatuses, !result.levelWon);
        updateHud(result.finalSnapshot);

        if (result.logs.length > 0) {
          for (const line of result.logs) {
            if (!liveLogs.some((l) => l.text === line)) {
              liveLogs.push({ text: line, cls: 'is-say' });
            }
          }
        }
        if (result.levelWon) {
          sfx.win();
          liveLogs.push({ text: `★ ${level.title} cleared!`, cls: 'is-win' });
          onLevelComplete(result.finalSnapshot.hero.coins, result.finalSnapshot.totalCoinsAvailable);
          appendLogs(liveLogs);

          showResultModal(modalRoot, {
            won: true,
            level,
            coinsEarned: result.finalSnapshot.hero.coins,
            totalCoins: result.finalSnapshot.totalCoinsAvailable,
            objectiveStatuses: result.objectiveStatuses,
            hasNext,
            unlockedNextRealm,
            isFinalVictory,
            onReplay: () => resetWorld(),
            onNext: () => onNextLevel(),
            onContinueAfterRealm: () => onContinueAfterRealm(),
            onMap: () => onBackToMap(),
          });
        } else {
          sfx.error();
          liveLogs.push({ text: 'Dungeon incomplete — check your Objectives.', cls: 'is-warn' });
          appendLogs(liveLogs);
        }
        return;
      }

      const frame = frames[idx];
      idx += 1;
      const hx = frame.snapshot.hero.x;
      const hy = frame.snapshot.hero.y;
      const stepKey = `${prevX},${prevY}->${hx},${hy}:${frame.type}`;
      const isFamiliar = frame.type === 'start' ? true : seenPathSet.has(stepKey);

      if (frame.type !== 'start' && !isFamiliar) {
        seenPathSet.add(stepKey);
        recordedNewPath = true;
      }
      prevX = hx;
      prevY = hy;

      activeExecLine = frame.line || 0;
      syncLineNumbers();
      renderer.setState(frame.snapshot, frame, isFamiliar);
      updateHud(frame.snapshot);

      if (frame.type === 'move') sfx.step();
      else if (frame.type === 'coin') sfx.coin();
      else if (frame.type === 'attack' || frame.type === 'miss') sfx.sword();
      else if (frame.type === 'unlock') sfx.unlock();
      else if (frame.type === 'trap' || frame.type === 'bump' || frame.type === 'unlock_fail') sfx.hit();

      if (frame.message && frame.type !== 'start') {
        liveLogs.push({
          text: frame.line ? `[L${frame.line}] ${frame.message}` : frame.message,
          cls:
            frame.type === 'trap' || frame.type === 'bump' || frame.type === 'unlock_fail'
              ? 'is-warn'
              : frame.type === 'coin' || frame.type === 'unlock'
                ? 'is-ok'
                : 'is-muted',
        });
        appendLogs(liveLogs);
      }

      const delay = frame.type === 'start' ? 80 : isFamiliar ? 110 : 430;
      playbackTimer = window.setTimeout(stepFrame, delay);
    };

    stepFrame();
  }

  editor.addEventListener('keydown', (e) => {
    if (acMenu.style.display !== 'none' && acItems.length > 0) {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        acIndex = (acIndex + 1) % acItems.length;
        acMenu.querySelectorAll('.ac-item').forEach((el, i) => el.classList.toggle('is-selected', i === acIndex));
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        acIndex = (acIndex - 1 + acItems.length) % acItems.length;
        acMenu.querySelectorAll('.ac-item').forEach((el, i) => el.classList.toggle('is-selected', i === acIndex));
        return;
      }
      if (e.key === 'Tab' || e.key === 'Enter') {
        e.preventDefault();
        applyAutocomplete(acIndex);
        return;
      }
      if (e.key === 'Escape') {
        e.preventDefault();
        hideAutocomplete();
        return;
      }
    }

    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      handleRun();
      return;
    }

    if ((e.key === ')' || e.key === ']' || e.key === '"' || e.key === "'") && editor.selectionStart === editor.selectionEnd) {
      const pos = editor.selectionStart;
      if (editor.value[pos] === e.key) {
        e.preventDefault();
        editor.selectionStart = editor.selectionEnd = pos + 1;
        return;
      }
    }

    if (Object.prototype.hasOwnProperty.call(PAIRS, e.key) && editor.selectionStart === editor.selectionEnd) {
      const pos = editor.selectionStart;
      const close = PAIRS[e.key];
      e.preventDefault();
      editor.value = editor.value.slice(0, pos) + e.key + close + editor.value.slice(pos);
      editor.selectionStart = editor.selectionEnd = pos + 1;
      editor.dispatchEvent(new Event('input'));
      return;
    }

    if (e.key === 'Backspace' && editor.selectionStart === editor.selectionEnd && editor.selectionStart > 0) {
      const pos = editor.selectionStart;
      const prev = editor.value[pos - 1];
      const next = editor.value[pos];
      if (PAIRS[prev] && PAIRS[prev] === next) {
        e.preventDefault();
        editor.value = editor.value.slice(0, pos - 1) + editor.value.slice(pos + 1);
        editor.selectionStart = editor.selectionEnd = pos - 1;
        editor.dispatchEvent(new Event('input'));
        return;
      }
    }

    if (e.key === 'Tab') {
      e.preventDefault();
      const start = editor.selectionStart;
      const end = editor.selectionEnd;
      const val = editor.value;
      if (!e.shiftKey && start === end) {
        editor.value = val.slice(0, start) + '\t' + val.slice(end);
        editor.selectionStart = editor.selectionEnd = start + 1;
      } else {
        const lineStart = val.lastIndexOf('\n', start - 1) + 1;
        const selected = val.slice(lineStart, end);
        const lines = selected.split('\n');
        const updated = lines
          .map((l) => (e.shiftKey ? l.replace(/^(\t| {1,4})/, '') : '\t' + l))
          .join('\n');
        editor.value = val.slice(0, lineStart) + updated + val.slice(end);
        editor.selectionStart = lineStart;
        editor.selectionEnd = lineStart + updated.length;
      }
      editor.dispatchEvent(new Event('input'));
      return;
    }

    if (e.key === 'Enter') {
      e.preventDefault();
      const pos = editor.selectionStart;
      const val = editor.value;
      const lineStart = val.lastIndexOf('\n', pos - 1) + 1;
      const curLine = val.slice(lineStart, pos);
      const indentMatch = curLine.match(/^[ \t]*/);
      let indent = indentMatch ? indentMatch[0] : '';
      const trimmedCur = curLine.trim();
      let extraColon = '';
      if (/^(if|elif|for|while|def)\b.+/.test(trimmedCur) && !trimmedCur.endsWith(':')) {
        extraColon = ':';
      } else if (trimmedCur === 'else') {
        extraColon = ':';
      }
      if (trimmedCur.endsWith(':') || extraColon === ':') {
        indent += '\t';
      }
      const insert = extraColon + '\n' + indent;
      editor.value = val.slice(0, pos) + insert + val.slice(editor.selectionEnd);
      editor.selectionStart = editor.selectionEnd = pos + insert.length;
      editor.dispatchEvent(new Event('input'));
    }
  });

  editor.addEventListener('input', () => {
    if (/[“”‘’]/.test(editor.value)) {
      const pos = editor.selectionStart;
      editor.value = editor.value.replace(/[“”]/g, '"').replace(/[‘’]/g, "'");
      editor.selectionStart = editor.selectionEnd = pos;
    }
    syncLineNumbers();
    updateAutocomplete();
    onSaveCode(editor.value);
    if (checkTimer) clearTimeout(checkTimer);
    checkTimer = window.setTimeout(runLiveCheck, 220);
  });

  editor.addEventListener('blur', () => {
    setTimeout(hideAutocomplete, 120);
  });

  editor.addEventListener('scroll', () => {
    syncLineNumbers();
  });

  autofixBtn.addEventListener('click', () => {
    const fixes = applyAutoFixToEditor();
    if (fixes.length > 0) {
      sfx.unlock();
      appendLogs(
        fixes.map((f) => ({
          text: `✨ Auto-corrected [Line ${f.line}]: ${f.message}`,
          cls: 'is-say',
        }))
      );
    }
  });

  container.querySelector('#back-map-btn')?.addEventListener('click', () => {
    stopPlayback();
    onBackToMap();
  });

  container.querySelector('#show-lesson-btn')?.addEventListener('click', () => {
    showConceptModal(modalRoot, level, () => {
      editor.focus();
    });
  });

  container.querySelector('#lvl-mute-btn')?.addEventListener('click', () => {
    onToggleMute();
    const btn = container.querySelector('#lvl-mute-btn');
    if (btn) btn.textContent = sfx.muted ? '🔇 Muted' : '🔊 Sound';
  });

  runBtn.addEventListener('click', handleRun);
  container.querySelector('#reset-world-btn')?.addEventListener('click', resetWorld);

  hintBtn.addEventListener('click', () => {
    if (hintsRevealed >= totalHints) {
      openHintPopup('');
      return;
    }

    if (runsSinceLastHint < 1) {
      sfx.error();
      const errMsg =
        hintsRevealed === 0
          ? 'Try running your Python code at least once before unlocking a hint!'
          : 'Run your code at least once since your last hint to unlock the next one!';

      hintBtn.classList.remove('btn-shake');
      void hintBtn.offsetWidth;
      hintBtn.classList.add('btn-shake');

      openHintPopup(errMsg);
      return;
    }

    hintsRevealed += 1;
    runsSinceLastHint = 0;
    updateHintBtnLabel();
    openHintPopup('');
  });

  container.querySelector('#reset-code-btn')?.addEventListener('click', () => {
    editor.value = level.starterCode;
    onSaveCode(editor.value);
    syncLineNumbers();
    runLiveCheck();
    resetWorld();
  });

  container.querySelector('#toggle-all-cmds-btn')?.addEventListener('click', (e) => {
    showAllCommands = !showAllCommands;
    const btn = /** @type {HTMLButtonElement} */ (e.currentTarget);
    btn.textContent = showAllCommands ? 'Level Only' : 'Show Full List';
    renderCommands();
  });

  if (level.isUnitIntro !== false) {
    showConceptModal(modalRoot, level, () => {
      showObjectivesModal(modalRoot, level, getInitialObjectiveLabels(), () => {
        editor.focus();
      });
    });
  } else {
    showObjectivesModal(modalRoot, level, getInitialObjectiveLabels(), () => {
      editor.focus();
    });
  }

  return () => {
    stopPlayback();
    if (checkTimer) clearTimeout(checkTimer);
    resizeObserver?.disconnect();
    renderer.destroy();
  };
}
