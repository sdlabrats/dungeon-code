// @ts-check

/**
 * Gritty & Rustic Play / Title Screen.
 */

/** @param {string} str */
function esc(str) {
  return str.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

/**
 * @param {HTMLElement} container
 * @param {{
 *   realms: import('../types.js').RealmDef[],
 *   levels: import('../types.js').LevelDef[],
 *   progress: { completed: Record<string, { coins: number, totalCoins: number }>, allUnlocked?: boolean },
 *   onPlay: () => void,
 *   onResetProgress: () => void
 * }} opts
 */
export function renderTitleScreen(container, opts) {
  const { realms, levels, progress, onPlay, onResetProgress } = opts;

  const completedCount = levels.filter((l) => Boolean(progress.completed[l.id])).length;
  const totalCoins = levels.reduce((sum, l) => {
    const rec = progress.completed[l.id];
    return sum + (rec ? rec.coins : 0);
  }, 0);

  container.innerHTML = `
    <div class="title-screen">
      <div class="title-embers" aria-hidden="true">
        <span class="ember-dot e1"></span>
        <span class="ember-dot e2"></span>
        <span class="ember-dot e3"></span>
        <span class="ember-dot e4"></span>
        <span class="ember-dot e5"></span>
      </div>

      <div class="title-card">
        <div class="title-crest" aria-hidden="true">⚔</div>
        <div class="title-eyebrow">Ironcrypt Python Adventure</div>
        <h1 class="title-logo">DUNGEON CODE</h1>
        <p class="title-tagline">
          Guide your hero through 6 realms of stone dungeons, sneaky traps, and stubborn ogres using real Python code.
        </p>

        <div class="title-stats">
          <div class="title-stat">
            <strong>${realms.length}</strong>
            <span>Realms</span>
          </div>
          <div class="title-stat">
            <strong>${completedCount} / ${levels.length}</strong>
            <span>Dungeons</span>
          </div>
          <div class="title-stat">
            <strong>🪙 ${totalCoins}</strong>
            <span>Coins</span>
          </div>
        </div>

        <div class="title-realm-strip" aria-label="Campaign Realms">
          ${realms
            .map(
              (r) => `
              <div class="title-realm-chip" style="--realm-accent: ${r.accentColor}; --realm-soft: ${r.accentSoft};">
                <span>${r.badgeIcon}</span>
                <span>${esc(r.title)}</span>
              </div>`
            )
            .join('')}
        </div>

        <div class="title-actions">
          <button type="button" class="btn btn-ember title-play-btn" id="title-play-btn">
            ${completedCount > 0 ? '⚔ Continue Adventure' : '⚔ Play'}
          </button>
          ${
            completedCount > 0 || progress.allUnlocked
              ? '<button type="button" class="btn btn-iron" id="title-reset-btn">Reset Progress</button>'
              : ''
          }
        </div>
      </div>
    </div>
  `;

  container.querySelector('#title-play-btn')?.addEventListener('click', onPlay);
  container.querySelector('#title-reset-btn')?.addEventListener('click', onResetProgress);
}
