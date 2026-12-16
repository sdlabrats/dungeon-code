// @ts-check

import { sfx } from '../audio/sfx.js';

/**
 * Per-Realm Color-Coded Dungeon Map.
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
 *   realm: import('../types.js').RealmDef,
 *   allLevels: import('../types.js').LevelDef[],
 *   progress: { completed: Record<string, { coins: number, totalCoins: number }>, allUnlocked?: boolean },
 *   muted: boolean,
 *   onToggleMute: () => void,
 *   onSelectLevel: (globalIndex: number) => void,
 *   onBackToRealms: () => void,
 * }} opts
 */
export function renderDungeonMap(container, opts) {
  const { realm, allLevels, progress, muted, onToggleMute, onSelectLevel, onBackToRealms } = opts;

  const realmLevels = realm.levels;
  let realmCoinsEarned = 0;
  let realmCoinsPossible = 0;
  let completedCount = 0;

  realmLevels.forEach((lvl) => {
    const rec = progress.completed[lvl.id];
    realmCoinsPossible += rec ? rec.totalCoins : estimateMaxCoins(lvl);
    if (rec) {
      completedCount += 1;
      realmCoinsEarned += rec.coins;
    }
  });

  // Determine global highest unlocked level
  let highestUnlockedGlobal = progress.allUnlocked ? allLevels.length - 1 : 0;
  if (!progress.allUnlocked) {
    for (let i = 0; i < allLevels.length; i++) {
      if (progress.completed[allLevels[i].id]) {
        highestUnlockedGlobal = Math.min(allLevels.length - 1, i + 1);
      } else {
        break;
      }
    }
  }

  // Serpentine layout for this Realm's 4-5 nodes with generous spacing for larger labels
  const colsPerRow = Math.min(4, realmLevels.length);
  const rows = Math.ceil(realmLevels.length / colsPerRow);
  const mapW = 960;
  const rowHeight = 230;
  const padX = 140;
  const padY = 130;
  const mapH = Math.max(410, padY * 2 + (rows - 1) * rowHeight);
  const colStep = colsPerRow > 1 ? (mapW - padX * 2) / (colsPerRow - 1) : 0;

  /** @type {Array<{x: number, y: number}>} */
  const positions = realmLevels.map((_, i) => {
    const r = Math.floor(i / colsPerRow);
    const cRaw = i % colsPerRow;
    const c = r % 2 === 0 ? cRaw : colsPerRow - 1 - cRaw;
    const wave = cRaw % 2 === 0 ? -16 : 16;
    return {
      x: Math.round(padX + c * colStep),
      y: Math.round(padY + r * rowHeight + wave),
    };
  });

  const pathSegments = [];
  for (let i = 0; i < positions.length - 1; i++) {
    const a = positions[i];
    const b = positions[i + 1];
    const isCleared = Boolean(progress.completed[realmLevels[i].id]);
    const midX = (a.x + b.x) / 2;
    const midY = (a.y + b.y) / 2;
    const d =
      Math.abs(a.y - b.y) > 90
        ? `M ${a.x} ${a.y} Q ${a.x + (a.x > mapW / 2 ? 75 : -75)} ${midY}, ${b.x} ${b.y}`
        : `M ${a.x} ${a.y} Q ${midX} ${midY - 20}, ${b.x} ${b.y}`;
    pathSegments.push(
      `<path d="${d}" class="map-corridor-outer" />`,
      `<path d="${d}" class="map-corridor-inner ${isCleared ? 'is-lit' : ''}" />`
    );
  }

  container.innerHTML = `
    <div class="map-screen" style="--realm-accent: ${realm.accentColor}; --realm-soft: ${realm.accentSoft};">
      <header class="top-bar realm-top-bar">
        <div class="brand-group">
          <button type="button" class="btn btn-iron btn-sm" id="back-realms-btn">← All Realms</button>
          <div class="brand-emblem realm-emblem" aria-hidden="true">${realm.badgeIcon}</div>
          <div>
            <h1 class="brand-title">${esc(realm.title)}</h1>
            <p class="brand-sub">${esc(realm.subtitle)}</p>
          </div>
        </div>
        <div class="hud-pills">
          <div class="hud-pill">
            <span class="coin-glyph" aria-hidden="true">🪙</span>
            <span><strong>${realmCoinsEarned}</strong> / ${realmCoinsPossible} Coins</span>
          </div>
          <div class="hud-pill">
            <span>Dungeons: <strong>${completedCount}</strong> / ${realmLevels.length}</span>
          </div>
          <button type="button" class="btn btn-iron btn-sm" id="map-mute-btn" title="Toggle Sound">
            ${muted ? '🔇 Muted' : '🔊 Sound'}
          </button>
        </div>
      </header>

      <main class="map-stage">
        <div class="map-board-frame realm-colored-frame">
          <div class="map-board-header">
            <div class="map-header-info">
              <span class="map-banner-title">${realm.badgeIcon} ${esc(realm.title)}</span>
              <span class="map-hint-toast" id="map-toast" aria-live="polite">
                ${esc(realm.description)}
              </span>
            </div>
            <div class="map-units-pills">
              ${Object.values(realm.units || {})
                .map((u) => `<span class="map-unit-pill">${esc(u.title)}</span>`)
                .join('')}
            </div>
          </div>

          <div class="map-canvas-wrap" style="aspect-ratio: ${mapW} / ${mapH};">
            <svg class="map-svg" viewBox="0 0 ${mapW} ${mapH}" preserveAspectRatio="xMidYMid meet">
              <defs>
                <radialGradient id="realmGlow" cx="50%" cy="50%" r="50%">
                  <stop offset="0%" stop-color="${realm.accentSoft}" />
                  <stop offset="100%" stop-color="rgba(0,0,0,0)" />
                </radialGradient>
              </defs>
              <circle cx="140" cy="90" r="170" fill="url(#realmGlow)" />
              <circle cx="${mapW - 140}" cy="${mapH - 90}" r="180" fill="url(#realmGlow)" />
              ${pathSegments.join('\n')}
            </svg>

            ${realmLevels
              .map((lvl, idx) => {
                const pos = positions[idx];
                const globalIdx = allLevels.findIndex((x) => x.id === lvl.id);
                const rec = progress.completed[lvl.id];
                const isCompleted = Boolean(rec);
                const isUnlocked = progress.allUnlocked || globalIdx <= highestUnlockedGlobal;
                const isCurrent = isUnlocked && !isCompleted && globalIdx === highestUnlockedGlobal;
                const stateClass = isCompleted
                  ? 'is-completed'
                  : isCurrent
                    ? 'is-current'
                    : isUnlocked
                      ? 'is-unlocked'
                      : 'is-locked';

                const leftPct = (pos.x / mapW) * 100;
                const topPct = (pos.y / mapH) * 100;
                const maxCoins = rec ? rec.totalCoins : estimateMaxCoins(lvl);
                const unitInfo = lvl.unitId ? realm.units[lvl.unitId] : null;
                const unitShort = unitInfo ? unitInfo.title.split(':')[0] : '';

                return `
                  <button
                    type="button"
                    class="map-node ${stateClass}"
                    data-global-idx="${globalIdx}"
                    data-local-idx="${idx}"
                    style="left: ${leftPct.toFixed(2)}%; top: ${topPct.toFixed(2)}%;"
                    aria-label="Dungeon ${lvl.order}: ${esc(lvl.nodeLabel)}"
                  >
                    ${unitShort ? `<span class="node-unit-tag">${esc(unitShort)}</span>` : ''}
                    <span class="node-medallion">
                      ${
                        !isUnlocked
                          ? '<span class="node-lock" aria-hidden="true">🔒</span>'
                          : isCompleted
                            ? `<span class="node-num">${lvl.order}</span><span class="node-check">✓</span>`
                            : `<span class="node-num">${lvl.order}</span>`
                      }
                    </span>
                    <span class="node-label">${esc(lvl.nodeLabel)}</span>
                    <span class="node-concept">${esc(lvl.concept)}</span>
                    <span class="node-meta">
                      ${
                        isCompleted
                          ? `🪙 ${rec.coins}/${maxCoins}`
                          : isCurrent
                            ? '▶ Enter'
                            : isUnlocked
                              ? 'Open'
                              : 'Locked'
                      }
                    </span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      </main>
    </div>
  `;

  container.querySelector('#back-realms-btn')?.addEventListener('click', onBackToRealms);
  container.querySelector('#map-mute-btn')?.addEventListener('click', onToggleMute);

  const toast = container.querySelector('#map-toast');
  container.querySelectorAll('.map-node').forEach((btn) => {
    btn.addEventListener('click', () => {
      const globalIdx = Number(btn.getAttribute('data-global-idx'));
      const localIdx = Number(btn.getAttribute('data-local-idx'));
      if (!progress.allUnlocked && globalIdx > highestUnlockedGlobal) {
        sfx.error();
        btn.classList.remove('shake');
        void /** @type {HTMLElement} */ (btn).offsetWidth;
        btn.classList.add('shake');
        if (toast) {
          const prevLabel = realmLevels[localIdx - 1]
            ? realmLevels[localIdx - 1].nodeLabel
            : 'the previous dungeon';
          toast.textContent = `Locked! Complete "${prevLabel}" first.`;
          toast.classList.add('is-warn');
        }
        return;
      }
      sfx.step();
      onSelectLevel(globalIdx);
    });
  });
}
