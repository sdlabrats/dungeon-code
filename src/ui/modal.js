// @ts-check

import { highlightPython } from '../python/highlight.js';

/**
 * Rustic Parchment & Iron Modals for Concept Intros, Progressive Hints, Results, Confirmations, and Secret Unlock.
 */

/** @param {string} str */
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/**
 * Render simple inline backticks `code` cleanly in prose.
 * @param {string} text
 */
function formatInlineCode(text) {
  return escapeHtml(text).replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
}

/**
 * @param {HTMLElement} modalRoot
 * @param {import('../types.js').LevelDef} level
 * @param {() => void} onBegin
 */
export function showConceptModal(modalRoot, level, onBegin) {
  const unitTag = level.unitTitle
    ? level.isUnitIntro === false
      ? `${level.unitTitle} (Review)`
      : level.unitTitle
    : level.nodeLabel;

  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="concept-modal-title">
      <div class="parchment-modal">
        <div class="modal-corner tl"></div>
        <div class="modal-corner tr"></div>
        <div class="modal-corner bl"></div>
        <div class="modal-corner br"></div>
        <div class="modal-eyebrow">${escapeHtml(level.title)} • ${escapeHtml(unitTag)}</div>
        <h2 id="concept-modal-title" class="modal-title">${escapeHtml(level.lesson.heading)}</h2>
        <p class="modal-summary">${formatInlineCode(level.lesson.summary)}</p>

        ${
          level.lesson.cheatSheet && level.lesson.cheatSheet.items.length > 0
            ? `<div class="modal-list-card">
                <div class="modal-list-title">${escapeHtml(level.lesson.cheatSheet.title)}</div>
                <ol class="modal-ordered-list">
                  ${level.lesson.cheatSheet.items
                    .map((item) => `<li>${formatInlineCode(item)}</li>`)
                    .join('')}
                </ol>
              </div>`
            : ''
        }

        ${
          level.lesson.exampleCode
            ? `<div class="modal-section-label">Python Example</div>
               <pre class="modal-code"><code>${highlightPython(level.lesson.exampleCode)}</code></pre>`
            : ''
        }

        <div class="modal-actions">
          <button type="button" class="btn btn-ember" id="modal-begin-btn">Continue</button>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    modalRoot.innerHTML = '';
    onBegin();
  };

  modalRoot.querySelector('#modal-begin-btn')?.addEventListener('click', close);
  const backdrop = modalRoot.querySelector('.modal-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
  }
}

/**
 * Simple standalone Objectives popup shown before entering the dungeon.
 * @param {HTMLElement} modalRoot
 * @param {import('../types.js').LevelDef} level
 * @param {string[]} objectives
 * @param {() => void} onStart
 */
export function showObjectivesModal(modalRoot, level, objectives, onStart) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="obj-modal-title">
      <div class="parchment-modal compact-modal">
        <div class="modal-corner tl"></div>
        <div class="modal-corner tr"></div>
        <div class="modal-corner bl"></div>
        <div class="modal-corner br"></div>
        <div class="modal-eyebrow">${escapeHtml(level.title)}</div>
        <h2 id="obj-modal-title" class="modal-title">🎯 Objectives</h2>
        <ul class="modal-simple-list modal-obj-list">
          ${objectives.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}
        </ul>
        <div class="modal-actions">
          <button type="button" class="btn btn-ember" id="obj-start-btn">Start</button>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    modalRoot.innerHTML = '';
    onStart();
  };

  modalRoot.querySelector('#obj-start-btn')?.addEventListener('click', close);
  const backdrop = modalRoot.querySelector('.modal-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
  }
}

/**
 * Progressive Hint Modal.
 * @param {HTMLElement} modalRoot
 * @param {{
 *   level: import('../types.js').LevelDef,
 *   hints: string[],
 *   hintsRevealed: number,
 *   totalHints: number,
 *   canUnlockNext: boolean,
 *   errorMsg: string,
 *   onRequestNextHint: () => void,
 *   onUseSolution: () => void,
 *   onClose: () => void
 * }} opts
 */
export function showHintModal(modalRoot, opts) {
  const {
    level,
    hints,
    hintsRevealed,
    totalHints,
    canUnlockNext,
    errorMsg,
    onRequestNextHint,
    onUseSolution,
    onClose,
  } = opts;

  const shownHints = hints.slice(0, Math.min(hintsRevealed, hints.length));
  const showSolution = hintsRevealed >= totalHints;

  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="hint-modal-title">
      <div class="parchment-modal">
        <div class="modal-corner tl"></div>
        <div class="modal-corner tr"></div>
        <div class="modal-corner bl"></div>
        <div class="modal-corner br"></div>
        <div class="modal-eyebrow">${escapeHtml(level.title)} • Hints (${hintsRevealed} / ${totalHints})</div>
        <h2 id="hint-modal-title" class="modal-title">💡 Dungeon Hints</h2>

        ${
          errorMsg
            ? `<div class="modal-error-banner" role="alert">${escapeHtml(errorMsg)}</div>`
            : ''
        }

        ${
          shownHints.length > 0
            ? `<div class="modal-list-card">
                <div class="modal-list-title">Unlocked Hints</div>
                <ol class="modal-ordered-list">
                  ${shownHints.map((h) => `<li>${formatInlineCode(h)}</li>`).join('')}
                </ol>
              </div>`
            : `<p class="modal-summary">Run your Python code at least once, then click <strong>Hint</strong> whenever you get stuck to reveal step-by-step help.</p>`
        }

        ${
          showSolution
            ? `<div class="modal-section-label">Final Hint — Full Solution</div>
               <pre class="modal-code"><code>${highlightPython(level.solutionCode)}</code></pre>`
            : ''
        }

        <div class="modal-actions">
          ${
            !showSolution && hintsRevealed > 0
              ? `<button type="button" class="btn btn-iron" id="hint-next-btn" ${canUnlockNext ? '' : 'disabled title="Run your code at least once to unlock the next hint"'}>
                  ${canUnlockNext ? `Reveal Hint ${hintsRevealed + 1}/${totalHints}` : 'Run Code to Unlock Next Hint'}
                </button>`
              : ''
          }
          ${
            showSolution
              ? `<button type="button" class="btn btn-iron" id="hint-use-solution-btn">Copy Solution to Editor</button>`
              : ''
          }
          <button type="button" class="btn btn-ember" id="hint-close-btn">Back to Code</button>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    modalRoot.innerHTML = '';
    onClose();
  };

  modalRoot.querySelector('#hint-close-btn')?.addEventListener('click', close);
  modalRoot.querySelector('#hint-next-btn')?.addEventListener('click', onRequestNextHint);
  modalRoot.querySelector('#hint-use-solution-btn')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
    onUseSolution();
  });

  const backdrop = modalRoot.querySelector('.modal-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
  }
}

/**
 * Secret Developer Panel Modal (triggered by pressing 'c' 5 times quickly).
 * @param {HTMLElement} modalRoot
 * @param {{
 *   allUnlocked: boolean,
 *   canSkipLevel?: boolean,
 *   onSkipLevel?: () => void,
 *   onUnlockAll: () => void,
 *   onRestoreLocks: () => void,
 *   onResetAll: () => void
 * }} opts
 */
export function showSecretUnlockModal(modalRoot, opts) {
  const {
    allUnlocked,
    canSkipLevel = false,
    onSkipLevel,
    onUnlockAll,
    onRestoreLocks,
    onResetAll,
  } = opts;
  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="secret-modal-title">
      <div class="parchment-modal compact-modal">
        <div class="modal-corner tl"></div>
        <div class="modal-corner tr"></div>
        <div class="modal-corner bl"></div>
        <div class="modal-corner br"></div>
        <div class="modal-eyebrow">Developer Tools</div>
        <h2 id="secret-modal-title" class="modal-title">🛠 Dev Panel</h2>
        <p class="modal-summary">Quick shortcuts for testing realms and dungeons.</p>
        <div class="dev-panel-actions">
          ${
            canSkipLevel
              ? '<button type="button" class="btn btn-ember" id="dev-skip-btn">⏭ Skip This Level</button>'
              : ''
          }
          <button type="button" class="btn ${canSkipLevel ? 'btn-iron' : 'btn-ember'}" id="dev-unlock-btn">
            🔓 Unlock All Levels
          </button>
          ${
            allUnlocked
              ? '<button type="button" class="btn btn-iron" id="dev-relock-btn">🔒 Restore Sequential Locks</button>'
              : ''
          }
          <button type="button" class="btn btn-danger" id="dev-reset-btn">
            🗑 Reset All Progress
          </button>
        </div>
        <div class="modal-actions">
          <button type="button" class="btn btn-iron" id="dev-close-btn">Close</button>
        </div>
      </div>
    </div>
  `;

  modalRoot.querySelector('#dev-close-btn')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  if (onSkipLevel) {
    modalRoot.querySelector('#dev-skip-btn')?.addEventListener('click', () => {
      modalRoot.innerHTML = '';
      onSkipLevel();
    });
  }
  modalRoot.querySelector('#dev-unlock-btn')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
    onUnlockAll();
  });
  modalRoot.querySelector('#dev-relock-btn')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
    onRestoreLocks();
  });
  modalRoot.querySelector('#dev-reset-btn')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
    onResetAll();
  });
}

/**
 * @param {HTMLElement} modalRoot
 * @param {{
 *   won: boolean,
 *   level: import('../types.js').LevelDef,
 *   coinsEarned: number,
 *   totalCoins: number,
 *   objectiveStatuses: Array<{label: string, passed: boolean}>,
 *   hasNext: boolean,
 *   unlockedNextRealm?: import('../types.js').RealmDef | null,
 *   isFinalVictory?: boolean,
 *   onReplay: () => void,
 *   onNext: () => void,
 *   onContinueAfterRealm?: () => void,
 *   onMap: () => void
 * }} opts
 */
export function showResultModal(modalRoot, opts) {
  const {
    won,
    level,
    coinsEarned,
    totalCoins,
    objectiveStatuses,
    hasNext,
    unlockedNextRealm = null,
    isFinalVictory = false,
    onReplay,
    onNext,
    onContinueAfterRealm,
    onMap,
  } = opts;

  const heading = !won
    ? 'Dungeon Incomplete'
    : isFinalVictory
      ? '🏆 VICTORY! YOU WIN!'
      : unlockedNextRealm
        ? 'Realm Cleared!'
        : 'Dungeon Cleared!';

  const subBanner =
    won && isFinalVictory
      ? `<div class="modal-victory-banner">You conquered all 6 realms and defeated the Ogre King!</div>`
      : '';

  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="result-modal-title">
      <div class="parchment-modal result-modal ${won ? 'is-win' : 'is-fail'}">
        <div class="modal-eyebrow">${escapeHtml(level.title)}</div>
        <h2 id="result-modal-title" class="modal-title">${heading}</h2>
        ${subBanner}
        <div class="result-coins">
          <span class="coin-glyph" aria-hidden="true">🪙</span>
          <span>${coinsEarned} / ${totalCoins} Coins Collected</span>
        </div>

        <ul class="result-checklist">
          ${objectiveStatuses
            .map(
              (o) => `
              <li class="${o.passed ? 'passed' : 'failed'}">
                <span class="check-mark">${o.passed ? '✓' : '✕'}</span>
                <span>${escapeHtml(o.label)}</span>
              </li>`
            )
            .join('')}
        </ul>

        <div class="modal-actions">
          <button type="button" class="btn btn-iron" id="res-map-btn">Realm Map</button>
          <button type="button" class="btn btn-iron" id="res-replay-btn">${won ? 'Replay' : 'Try Again'}</button>
          ${
            won && isFinalVictory && onContinueAfterRealm
              ? '<button type="button" class="btn btn-ember" id="res-home-btn">Back to Realms →</button>'
              : won && unlockedNextRealm && onContinueAfterRealm
                ? '<button type="button" class="btn btn-ember" id="res-home-btn">Continue to Realms →</button>'
                : won && hasNext
                  ? '<button type="button" class="btn btn-ember" id="res-next-btn">Next Dungeon →</button>'
                  : ''
          }
        </div>
      </div>
    </div>
  `;

  const closeAnd = (/** @type {() => void} */ fn) => () => {
    modalRoot.innerHTML = '';
    fn();
  };

  modalRoot.querySelector('#res-map-btn')?.addEventListener('click', closeAnd(onMap));
  modalRoot.querySelector('#res-replay-btn')?.addEventListener('click', closeAnd(onReplay));
  modalRoot.querySelector('#res-next-btn')?.addEventListener('click', closeAnd(onNext));
  if (onContinueAfterRealm) {
    modalRoot.querySelector('#res-home-btn')?.addEventListener('click', closeAnd(onContinueAfterRealm));
  }
}

/**
 * @param {HTMLElement} modalRoot
 * @param {string} title
 * @param {string} message
 * @param {() => void} onConfirm
 */
export function showConfirmModal(modalRoot, title, message, onConfirm) {
  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true">
      <div class="parchment-modal compact-modal">
        <h2 class="modal-title">${escapeHtml(title)}</h2>
        <p class="modal-summary">${escapeHtml(message)}</p>
        <div class="modal-actions">
          <button type="button" class="btn btn-iron" id="confirm-cancel-btn">Cancel</button>
          <button type="button" class="btn btn-danger" id="confirm-ok-btn">Reset Progress</button>
        </div>
      </div>
    </div>
  `;

  modalRoot.querySelector('#confirm-cancel-btn')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
  });
  modalRoot.querySelector('#confirm-ok-btn')?.addEventListener('click', () => {
    modalRoot.innerHTML = '';
    onConfirm();
  });
}

/**
 * Celebratory modal shown on the Realms home screen when unlocking a new realm (or final victory).
 * @param {HTMLElement} modalRoot
 * @param {{
 *   realm?: import('../types.js').RealmDef | null,
 *   isFinalVictory?: boolean,
 *   onClose: () => void
 * }} opts
 */
export function showRealmUnlockedModal(modalRoot, opts) {
  const { realm = null, isFinalVictory = false, onClose } = opts;
  const isVictory = isFinalVictory && !realm;

  modalRoot.innerHTML = `
    <div class="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="unlock-modal-title">
      <div class="parchment-modal compact-modal">
        <div class="modal-corner tl"></div>
        <div class="modal-corner tr"></div>
        <div class="modal-corner bl"></div>
        <div class="modal-corner br"></div>
        <div class="modal-eyebrow">${isVictory ? 'Campaign Complete' : 'Realm Conquered!'}</div>
        <h2 id="unlock-modal-title" class="modal-title">
          ${isVictory ? '🏆 VICTORY! YOU WIN!' : '🎉 New Realm Unlocked!'}
        </h2>
        ${
          realm
            ? `<div class="modal-realm-preview" style="--realm-accent: ${realm.accentColor}; --realm-soft: ${realm.accentSoft};">
                 <div class="modal-realm-icon">${realm.badgeIcon}</div>
                 <div>
                   <div class="modal-realm-title">${escapeHtml(realm.title)}</div>
                   <div class="modal-realm-sub">${escapeHtml(realm.subtitle)}</div>
                 </div>
               </div>
               <p class="modal-summary">${escapeHtml(realm.description)}</p>`
            : '<p class="modal-summary">You conquered all 6 realms and defeated the Ogre King!</p>'
        }
        <div class="modal-actions">
          <button type="button" class="btn btn-ember" id="unlock-ok-btn">Continue</button>
        </div>
      </div>
    </div>
  `;

  const close = () => {
    modalRoot.innerHTML = '';
    onClose();
  };

  modalRoot.querySelector('#unlock-ok-btn')?.addEventListener('click', close);
  const backdrop = modalRoot.querySelector('.modal-backdrop');
  if (backdrop) {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) close();
    });
  }
}
