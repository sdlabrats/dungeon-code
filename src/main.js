// @ts-check

import { REALMS, LEVELS } from '../levels/index.js';
import { sfx } from './audio/sfx.js';
import { renderTitleScreen } from './ui/titleView.js';
import { renderRealmsView } from './ui/realmsView.js';
import { renderDungeonMap } from './ui/mapView.js';
import { mountLevelView } from './ui/levelView.js';
import { showConfirmModal, showRealmUnlockedModal, showSecretUnlockModal } from './ui/modal.js';

const STORAGE_KEY = 'dungeon_code_progress_v1';

/**
 * @typedef {Object} SaveState
 * @property {Record<string, { coins: number, totalCoins: number }>} completed
 * @property {Record<string, string>} codeByLevel
 * @property {Record<string, string[]>} seenPathsByLevel
 * @property {boolean} muted
 * @property {boolean} allUnlocked
 */

/** @returns {SaveState} */
function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        completed: parsed.completed || {},
        codeByLevel: parsed.codeByLevel || {},
        seenPathsByLevel: parsed.seenPathsByLevel || {},
        muted: Boolean(parsed.muted),
        allUnlocked: Boolean(parsed.allUnlocked),
      };
    }
  } catch {
    // ignore corrupted storage
  }
  return {
    completed: {},
    codeByLevel: {},
    seenPathsByLevel: {},
    muted: false,
    allUnlocked: false,
  };
}

/** @param {SaveState} state */
function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore storage quota errors
  }
}

const appRoot = /** @type {HTMLElement} */ (document.getElementById('app'));
const modalRoot = /** @type {HTMLElement} */ (document.getElementById('modal-root'));

let state = loadState();
sfx.setMuted(state.muted);

/** @type {'title' | 'realms' | 'map' | 'level'} */
let currentView = 'title';
let currentRealmIdx = 0;
let currentLevelIdx = -1;

/** @type {(() => void) | null} */
let unmountCurrent = null;

function clearCurrent() {
  if (unmountCurrent) {
    unmountCurrent();
    unmountCurrent = null;
  }
  modalRoot.innerHTML = '';
}

function handleResetProgress() {
  showConfirmModal(
    modalRoot,
    'Reset Campaign Progress?',
    'This will lock all realms and dungeons after Dungeon 1 and clear your saved solutions and coins.',
    () => {
      state = {
        completed: {},
        codeByLevel: {},
        seenPathsByLevel: {},
        muted: state.muted,
        allUnlocked: false,
      };
      saveState(state);
      if (currentView === 'title') showTitle();
      else showRealms();
    }
  );
}

function showTitle() {
  clearCurrent();
  currentView = 'title';
  renderTitleScreen(appRoot, {
    realms: REALMS,
    levels: LEVELS,
    progress: state,
    onPlay: () => {
      sfx.step();
      showRealms();
    },
    onResetProgress: handleResetProgress,
  });
}

/**
 * @param {{ unlockedRealm?: import('./types.js').RealmDef | null, isFinalVictory?: boolean }} [realmOpts]
 */
function showRealms(realmOpts = {}) {
  clearCurrent();
  currentView = 'realms';
  const unlockedRealm = realmOpts.unlockedRealm || null;
  const isFinalVictory = Boolean(realmOpts.isFinalVictory);

  renderRealmsView(appRoot, {
    realms: REALMS,
    levels: LEVELS,
    progress: state,
    muted: state.muted,
    newlyUnlockedRealmId: unlockedRealm ? unlockedRealm.id : null,
    onToggleMute: () => {
      state.muted = !state.muted;
      sfx.setMuted(state.muted);
      saveState(state);
      showRealms();
    },
    onSelectRealm: (realmIdx) => showRealmMap(realmIdx),
    onBackToTitle: () => showTitle(),
    onResetProgress: handleResetProgress,
  });

  if (unlockedRealm || isFinalVictory) {
    showRealmUnlockedModal(modalRoot, {
      realm: unlockedRealm,
      isFinalVictory,
      onClose: () => {},
    });
  }
}

/** @param {number} realmIdx */
function showRealmMap(realmIdx) {
  const safeIdx = Math.max(0, Math.min(REALMS.length - 1, realmIdx));
  clearCurrent();
  currentView = 'map';
  currentRealmIdx = safeIdx;

  renderDungeonMap(appRoot, {
    realm: REALMS[safeIdx],
    allLevels: LEVELS,
    progress: state,
    muted: state.muted,
    onToggleMute: () => {
      state.muted = !state.muted;
      sfx.setMuted(state.muted);
      saveState(state);
      showRealmMap(safeIdx);
    },
    onSelectLevel: (globalIdx) => openLevel(globalIdx),
    onBackToRealms: () => showRealms(),
  });
}

/** @param {number} globalIdx */
function openLevel(globalIdx) {
  if (globalIdx < 0 || globalIdx >= LEVELS.length) {
    showRealms();
    return;
  }

  // Enforce sequential unlock rule unless secret unlock is active
  if (!state.allUnlocked && globalIdx > 0 && !state.completed[LEVELS[globalIdx - 1].id]) {
    showRealms();
    return;
  }

  clearCurrent();
  currentView = 'level';
  currentLevelIdx = globalIdx;

  const level = LEVELS[globalIdx];
  const realmIdx = Math.max(
    0,
    REALMS.findIndex((r) => r.id === level.realmId)
  );
  currentRealmIdx = realmIdx;
  const realm = REALMS[realmIdx];
  const nextRealm = REALMS[realmIdx + 1] || null;
  const isLastInRealm = realm.levels[realm.levels.length - 1]?.id === level.id;
  const isFinalVictory = globalIdx === LEVELS.length - 1;

  const savedCode = Object.prototype.hasOwnProperty.call(state.codeByLevel, level.id)
    ? state.codeByLevel[level.id]
    : null;

  unmountCurrent = mountLevelView(appRoot, modalRoot, {
    level,
    realm,
    savedCode,
    seenPaths: state.seenPathsByLevel[level.id] || [],
    hasNext: !isLastInRealm && globalIdx + 1 < LEVELS.length,
    unlockedNextRealm: isLastInRealm && nextRealm ? nextRealm : null,
    isFinalVictory,
    muted: state.muted,
    onToggleMute: () => {
      state.muted = !state.muted;
      sfx.setMuted(state.muted);
      saveState(state);
    },
    onSaveCode: (code) => {
      state.codeByLevel[level.id] = code;
      saveState(state);
    },
    onRecordSeenPath: (paths) => {
      state.seenPathsByLevel[level.id] = paths;
      saveState(state);
    },
    onLevelComplete: (coinsEarned, totalCoins) => {
      const prev = state.completed[level.id];
      state.completed[level.id] = {
        coins: prev ? Math.max(prev.coins, coinsEarned) : coinsEarned,
        totalCoins,
      };
      saveState(state);
    },
    onBackToMap: () => showRealmMap(realmIdx),
    onNextLevel: () => openLevel(globalIdx + 1),
    onContinueAfterRealm: () => {
      if (isLastInRealm && nextRealm) {
        sfx.unlock();
        showRealms({ unlockedRealm: nextRealm });
      } else {
        showRealms();
      }
    },
  });
}

// Secret code trigger: press 'c' 5 times quickly outside text inputs
/** @type {number[]} */
let cPressTimes = [];
window.addEventListener('keydown', (e) => {
  const target = /** @type {HTMLElement | null} */ (e.target);
  if (target && (target.tagName === 'TEXTAREA' || target.tagName === 'INPUT')) {
    return;
  }
  if (e.key.toLowerCase() !== 'c' || e.repeat) return;

  const now = Date.now();
  cPressTimes = cPressTimes.filter((t) => now - t < 1800);
  cPressTimes.push(now);

  if (cPressTimes.length >= 5) {
    cPressTimes = [];
    sfx.unlock();
    const refreshCurrent = () => {
      if (currentView === 'title') showRealms();
      else if (currentView === 'realms') showRealms();
      else if (currentView === 'map') showRealmMap(currentRealmIdx);
    };
    const canSkipLevel =
      currentView === 'level' && currentLevelIdx >= 0 && currentLevelIdx < LEVELS.length;

    showSecretUnlockModal(modalRoot, {
      allUnlocked: state.allUnlocked,
      canSkipLevel,
      onSkipLevel: () => {
        if (!canSkipLevel) return;
        const skippedLevel = LEVELS[currentLevelIdx];
        const prev = state.completed[skippedLevel.id];
        let coinCount = 0;
        for (const row of skippedLevel.map) {
          for (const ch of row) {
            if (ch === 'C' || ch === 'O') coinCount += 1;
          }
        }
        state.completed[skippedLevel.id] = {
          coins: prev ? prev.coins : 0,
          totalCoins: prev ? prev.totalCoins : coinCount,
        };
        saveState(state);

        const rIdx = Math.max(0, REALMS.findIndex((r) => r.id === skippedLevel.realmId));
        const r = REALMS[rIdx];
        const nextR = REALMS[rIdx + 1] || null;
        const lastInR = r.levels[r.levels.length - 1]?.id === skippedLevel.id;
        const finalLvl = currentLevelIdx === LEVELS.length - 1;

        if (lastInR && nextR) {
          sfx.unlock();
          showRealms({ unlockedRealm: nextR });
        } else if (finalLvl) {
          sfx.win();
          showRealms({ isFinalVictory: true });
        } else {
          sfx.step();
          openLevel(currentLevelIdx + 1);
        }
      },
      onUnlockAll: () => {
        state.allUnlocked = true;
        saveState(state);
        sfx.win();
        refreshCurrent();
      },
      onRestoreLocks: () => {
        state.allUnlocked = false;
        saveState(state);
        sfx.step();
        refreshCurrent();
      },
      onResetAll: () => {
        state = {
          completed: {},
          codeByLevel: {},
          seenPathsByLevel: {},
          muted: state.muted,
          allUnlocked: false,
        };
        saveState(state);
        sfx.hit();
        showRealms();
      },
    });
  }
});

showTitle();
