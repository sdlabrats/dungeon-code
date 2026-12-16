// @ts-check

import { sfx } from '../audio/sfx.js';

/**
 * Color-Coded Realms Hub Screen.
 */

/** @param {string} str */
function esc(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/** @param {import('../types.js').LevelDef} lvl */
function estimateMaxCoins(lvl) {
  let coins = 0;
  for (const row of lvl.map) {
    for (const ch of row) {
      if (ch === 'C' || ch === 'O') coins += 1;
    }
  }
  return coins;
}

/**
 * @param {HTMLElement} container
 * @param {{
 *   realms: import('../types.js').RealmDef[],
 *   levels: import('../types.js').LevelDef[],
 *   progress: { completed: Record<string, { coins: number, totalCoins: number }>, allUnlocked?: boolean },
 *   muted: boolean,
 *   newlyUnlockedRealmId?: string | null,
 *   onToggleMute: () => void,
 *   onSelectRealm: (realmIdx: number) => void,
 *   onBackToTitle: () => void,
 *   onResetProgress: () => void
 * }} opts
 */
export function renderRealmsView(container, opts) {
  const {
    realms,
    levels,
    progress,
    muted,
    newlyUnlockedRealmId = null,
    onToggleMute,
    onSelectRealm,
    onBackToTitle,
    onResetProgress,
  } = opts;

  let totalCoinsEarned = 0;
  let totalCoinsPossible = 0;
  let totalDone = 0;

  for (const lvl of levels) {
    const rec = progress.completed[lvl.id];
    totalCoinsPossible += rec ? rec.totalCoins : estimateMaxCoins(lvl);
    if (rec) {
      totalDone += 1;
      totalCoinsEarned += rec.coins;
    }
  }

  // Determine highest unlocked level globally
  let highestUnlockedGlobal = progress.allUnlocked ? levels.length - 1 : 0;
  if (!progress.allUnlocked) {
    for (let i = 0; i < levels.length; i++) {
      if (progress.completed[levels[i].id]) {
        highestUnlockedGlobal = Math.min(levels.length - 1, i + 1);
      } else {
        break;
      }
    }
  }

  const realmUnlocked = realms.map((r) => {
    if (progress.allUnlocked) return true;
    const firstLvl = r.levels[0];
    const globalIdx = levels.findIndex((l) => l.id === firstLvl.id);
    return globalIdx <= highestUnlockedGlobal;
  });

  container.innerHTML = `
    <div class="realms-screen">
      <header class="top-bar">
        <div class="brand-group">
          <button type="button" class="btn btn-iron btn-sm" id="realms-title-btn">← Title</button>
          <div class="brand-emblem" aria-hidden="true">⚔</div>
          <div>
            <h1 class="brand-title">Choose a Realm</h1>
            <p class="brand-sub">Conquer each realm in order to unlock the next</p>
          </div>
        </div>
        <div class="hud-pills">
          <div class="hud-pill">
            <span class="coin-glyph" aria-hidden="true">🪙</span>
            <span><strong>${totalCoinsEarned}</strong> / ${totalCoinsPossible} Coins</span>
          </div>
          <div class="hud-pill">
            <span>Dungeons: <strong>${totalDone}</strong> / ${levels.length}</span>
          </div>
          ${
            progress.allUnlocked
              ? '<div class="hud-pill is-unlocked-badge">🔓 All Realms Unlocked</div>'
              : ''
          }
          <button type="button" class="btn btn-iron btn-sm" id="realms-mute-btn">
            ${muted ? '🔇 Muted' : '🔊 Sound'}
          </button>
          <button type="button" class="btn btn-iron btn-sm" id="realms-reset-btn">Reset Progress</button>
        </div>
      </header>

      <main class="realms-stage">
        <div class="realms-toast" id="realms-toast" aria-live="polite">
          Pick an unlocked realm to open its dungeon map.
        </div>

        <div class="realms-grid">
          ${realms
            .map((realm, idx) => {
              const isUnlocked = realmUnlocked[idx];
              let doneInRealm = 0;
              let coinsInRealm = 0;
              let maxCoinsInRealm = 0;
              for (const lvl of realm.levels) {
                const rec = progress.completed[lvl.id];
                maxCoinsInRealm += rec ? rec.totalCoins : estimateMaxCoins(lvl);
                if (rec) {
                  doneInRealm += 1;
                  coinsInRealm += rec.coins;
                }
              }
              const isCompleted = doneInRealm === realm.levels.length;
              const isCurrent = isUnlocked && !isCompleted && (idx === realms.length - 1 || !realmUnlocked[idx + 1]);
              const isJustUnlocked = newlyUnlockedRealmId === realm.id;
              const pct = Math.round((doneInRealm / realm.levels.length) * 100);
              const shortConcept = realm.subtitle.replace(/^Realm \d+\s*•\s*/, '');

              return `
                <button
                  type="button"
                  class="realm-card ${isCompleted ? 'is-completed' : isCurrent ? 'is-current' : isUnlocked ? 'is-unlocked' : 'is-locked'} ${isJustUnlocked ? 'is-just-unlocked' : ''}"
                  data-realm-idx="${idx}"
                  style="--realm-accent: ${realm.accentColor}; --realm-soft: ${realm.accentSoft};"
                >
                  <div class="realm-top-stripe"></div>
                  <div class="realm-card-top">
                    <span class="realm-badge">${isUnlocked ? realm.badgeIcon : '🔒'}</span>
                  </div>

                  <div class="realm-center-titles">
                    <h2 class="realm-name">${esc(realm.title)}</h2>
                    <span class="realm-concept">${esc(shortConcept)}</span>
                  </div>

                  <div class="realm-card-bottom">
                    <div class="realm-progress-bar">
                      <div class="realm-progress-fill" style="width: ${pct}%;"></div>
                    </div>
                    <div class="realm-stats-row">
                      <span>${doneInRealm} / ${realm.levels.length}</span>
                      <span>🪙 ${coinsInRealm} / ${maxCoinsInRealm}</span>
                    </div>
                    <div class="realm-enter-btn">
                      ${isUnlocked ? 'Enter →' : '🔒 Locked'}
                    </div>
                  </div>
                </button>
              `;
            })
            .join('')}
        </div>
      </main>
    </div>
  `;

  container.querySelector('#realms-title-btn')?.addEventListener('click', onBackToTitle);
  container.querySelector('#realms-mute-btn')?.addEventListener('click', onToggleMute);
  container.querySelector('#realms-reset-btn')?.addEventListener('click', onResetProgress);

  const toast = container.querySelector('#realms-toast');
  container.querySelectorAll('.realm-card').forEach((card) => {
    card.addEventListener('click', () => {
      const idx = Number(card.getAttribute('data-realm-idx'));
      if (!realmUnlocked[idx]) {
        sfx.error();
        card.classList.remove('card-shake');
        void /** @type {HTMLElement} */ (card).offsetWidth;
        card.classList.add('card-shake');
        if (toast) {
          const prevTitle = realms[idx - 1] ? realms[idx - 1].title : 'the previous realm';
          toast.textContent = `Locked! Complete all dungeons in "${prevTitle}" first.`;
          toast.classList.add('is-warn');
        }
        return;
      }
      sfx.step();
      onSelectRealm(idx);
    });
  });
}
