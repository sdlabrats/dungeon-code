// @ts-check

/**
 * Gritty & Rustic 2D Dungeon Canvas Renderer.
 * Renders stone tiles, torchlight flicker, hero, ogres, coins, traps, gates, and popups.
 */

export class DungeonRenderer {
  /** @param {HTMLCanvasElement} canvas */
  constructor(canvas) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not acquire 2D context');
    this.ctx = ctx;

    /** @type {import('../types.js').WorldSnapshot | null} */
    this.snapshot = null;
    /** @type {import('../types.js').WorldSnapshot | null} */
    this.prevSnapshot = null;
    this.interp = 1;
    this.interpStep = 0.08;
    this.actionType = 'start';
    /** @type {{x: number, y: number} | null} */
    this.actionTarget = null;
    this.speechText = '';
    this.speechUntil = 0;

    /** @type {Array<{x: number, y: number, text: string, color: string, createdAt: number}>} */
    this.popups = [];

    this.rafId = 0;
    this.startLoop();
  }

  destroy() {
    if (this.rafId) cancelAnimationFrame(this.rafId);
  }

  /**
   * @param {import('../types.js').WorldSnapshot} snap
   * @param {import('../types.js').ActionFrame | null} [frame]
   * @param {boolean} [fast]
   */
  setState(snap, frame = null, fast = false) {
    this.prevSnapshot = this.snapshot || snap;
    this.snapshot = snap;
    this.interpStep = fast ? 0.28 : 0.08;
    this.interp = frame && frame.type === 'move' ? 0 : 1;
    this.actionType = frame ? frame.type : 'start';
    this.actionTarget = frame && frame.targetTile ? frame.targetTile : null;

    if (frame && frame.speech) {
      this.speechText = frame.speech;
      this.speechUntil = performance.now() + 2200;
    }
    if (frame && frame.popup) {
      this.popups.push({
        ...frame.popup,
        createdAt: performance.now(),
      });
    }
  }

  clearPopups() {
    this.popups = [];
    this.speechText = '';
    this.speechUntil = 0;
  }

  startLoop() {
    const tick = (/** @type {number} */ now) => {
      if (this.interp < 1) {
        this.interp = Math.min(1, this.interp + this.interpStep);
      }
      this.render(now);
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  /** @param {number} now */
  render(now) {
    const snap = this.snapshot;
    if (!snap) return;

    const ctx = this.ctx;
    const dpr = window.devicePixelRatio || 1;
    const rect = this.canvas.getBoundingClientRect();
    const cssW = Math.max(320, Math.floor(rect.width || 620));
    const cssH = Math.max(220, Math.floor(rect.height || 340));

    if (this.canvas.width !== Math.floor(cssW * dpr) || this.canvas.height !== Math.floor(cssH * dpr)) {
      this.canvas.width = Math.floor(cssW * dpr);
      this.canvas.height = Math.floor(cssH * dpr);
    }

    ctx.save();
    ctx.scale(dpr, dpr);

    // Clear dark slate abyss
    ctx.fillStyle = '#0e0c0b';
    ctx.fillRect(0, 0, cssW, cssH);

    const pad = 18;
    const tileSize = Math.floor(
      Math.min((cssW - pad * 2) / snap.width, (cssH - pad * 2) / snap.height)
    );
    const offsetX = Math.floor((cssW - tileSize * snap.width) / 2);
    const offsetY = Math.floor((cssH - tileSize * snap.height) / 2);

    // Draw floor & walls
    for (let y = 0; y < snap.height; y++) {
      for (let x = 0; x < snap.width; x++) {
        const px = offsetX + x * tileSize;
        const py = offsetY + y * tileSize;
        const tile = snap.tiles[y][x];
        if (tile === 'wall') {
          this.drawWallTile(ctx, px, py, tileSize, x, y, now);
        } else {
          this.drawFloorTile(ctx, px, py, tileSize, x, y, snap);
          if (tile === 'exit') {
            this.drawExitTile(ctx, px, py, tileSize, now);
          } else if (tile === 'trap') {
            this.drawTrapTile(ctx, px, py, tileSize);
          }
        }
      }
    }

    // Draw bright cyan mystery/random tile highlights
    for (const rt of snap.randomTiles || []) {
      const px = offsetX + rt.x * tileSize;
      const py = offsetY + rt.y * tileSize;
      this.drawRandomTileHighlight(ctx, px, py, tileSize, rt, now);
    }

    // Draw gates
    for (const gate of snap.gates) {
      const px = offsetX + gate.x * tileSize;
      const py = offsetY + gate.y * tileSize;
      this.drawGate(ctx, px, py, tileSize, gate);
    }

    // Draw uncollected coins
    for (const coin of snap.coins) {
      if (coin.collected) continue;
      const px = offsetX + coin.x * tileSize;
      const py = offsetY + coin.y * tileSize;
      this.drawCoin(ctx, px, py, tileSize, now);
    }

    // Draw living ogres
    for (const ogre of snap.ogres) {
      if (!ogre.alive) continue;
      const px = offsetX + ogre.x * tileSize;
      const py = offsetY + ogre.y * tileSize;
      this.drawOgre(ctx, px, py, tileSize, ogre, now);
    }

    // Draw Hero (interpolated)
    const prevH = this.prevSnapshot ? this.prevSnapshot.hero : snap.hero;
    const hx = prevH.x + (snap.hero.x - prevH.x) * this.interp;
    const hy = prevH.y + (snap.hero.y - prevH.y) * this.interp;
    const heroPx = offsetX + hx * tileSize;
    const heroPy = offsetY + hy * tileSize;
    this.drawHero(ctx, heroPx, heroPy, tileSize, snap.hero, now);

    // Draw sword slash effect on attack / miss
    if ((this.actionType === 'attack' || this.actionType === 'miss') && this.actionTarget) {
      const tx = offsetX + this.actionTarget.x * tileSize + tileSize / 2;
      const ty = offsetY + this.actionTarget.y * tileSize + tileSize / 2;
      ctx.save();
      ctx.strokeStyle = this.actionType === 'attack' ? '#fbbf24' : '#94a3b8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(tx, ty, tileSize * 0.36, -0.8, 1.1);
      ctx.stroke();
      ctx.restore();
    }

    // Speech bubble
    if (this.speechText && now < this.speechUntil) {
      this.drawSpeechBubble(ctx, heroPx + tileSize / 2, heroPy - 6, this.speechText);
    }

    // Floating popups
    this.popups = this.popups.filter((p) => now - p.createdAt < 1100);
    for (const p of this.popups) {
      const age = (now - p.createdAt) / 1100;
      const px = offsetX + p.x * tileSize + tileSize / 2;
      const py = offsetY + p.y * tileSize + tileSize * 0.25 - age * 22;
      ctx.save();
      ctx.globalAlpha = 1 - age * age;
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#090807';
      ctx.fillText(p.text, px + 1, py + 1);
      ctx.fillStyle = p.color;
      ctx.fillText(p.text, px, py);
      ctx.restore();
    }

    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   * @param {number} gx
   * @param {number} gy
   * @param {number} now
   */
  drawWallTile(ctx, px, py, s, gx, gy, now) {
    // Dark obsidian masonry wall for strong contrast against floor tiles
    const shade = ((gx * 7 + gy * 13) % 3) * 3;
    ctx.fillStyle = `rgb(${21 + shade}, ${18 + shade}, ${16 + shade})`;
    ctx.fillRect(px, py, s, s);

    // Top rim & deep bottom ledge
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(px, py, s, 2);
    ctx.fillStyle = 'rgba(0,0,0,0.65)';
    ctx.fillRect(px, py + s - 4, s, 4);
    ctx.strokeStyle = '#070605';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);

    // Brick seam
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.7)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, py + s * 0.5);
    ctx.lineTo(px + s, py + s * 0.5);
    ctx.moveTo(px + s * 0.5, py);
    ctx.lineTo(px + s * 0.5, py + s * 0.5);
    ctx.stroke();

    // Occasional flickering wall torch on top/upper walls
    if (gy === 0 && gx % 4 === 2) {
      const flicker = Math.sin(now * 0.012 + gx) * 1.5;
      const cx = px + s * 0.5;
      const cy = py + s * 0.55;
      const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, s * 1.15 + flicker);
      glow.addColorStop(0, 'rgba(251, 146, 60, 0.44)');
      glow.addColorStop(1, 'rgba(251, 146, 60, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(px - s * 0.6, py - s * 0.5, s * 2.2, s * 2.2);

      // Sconce & flame
      ctx.fillStyle = '#524a44';
      ctx.fillRect(cx - 2, cy, 4, s * 0.25);
      ctx.fillStyle = '#f97316';
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 4 + flicker * 0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(cx, cy - 2, 2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   * @param {number} gx
   * @param {number} gy
   * @param {import('../types.js').WorldSnapshot} snap
   */
  drawFloorTile(ctx, px, py, s, gx, gy, snap) {
    // Warm sandstone flagstones with high contrast against dark walls
    const checker = (gx + gy) % 2 === 0;
    ctx.fillStyle = checker ? '#584a3d' : '#4e4236';
    ctx.fillRect(px, py, s, s);
    ctx.strokeStyle = 'rgba(22, 17, 13, 0.55)';
    ctx.lineWidth = 1;
    ctx.strokeRect(px + 0.5, py + 0.5, s - 1, s - 1);

    // Cast wall shadow on floors directly below a wall
    if (gy > 0 && snap.tiles[gy - 1][gx] === 'wall') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.28)';
      ctx.fillRect(px, py, s, Math.max(4, s * 0.14));
    }

    // Subtle stone fleck
    if ((gx * 11 + gy * 5) % 5 === 0) {
      ctx.fillStyle = 'rgba(255,245,230,0.06)';
      ctx.fillRect(px + s * 0.25, py + s * 0.3, 5, 2);
    }
  }

  /**
   * Draw bright cyan highlight for randomized tiles.
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   * @param {{x: number, y: number, options: string[], label: string, resolved?: string}} rt
   * @param {number} now
   */
  drawRandomTileHighlight(ctx, px, py, s, rt, now) {
    const pulse = 0.65 + Math.sin(now * 0.006) * 0.25;
    ctx.save();
    ctx.fillStyle = rt.resolved ? 'rgba(34, 211, 238, 0.12)' : `rgba(34, 211, 238, ${0.22 + pulse * 0.12})`;
    ctx.fillRect(px + 2, py + 2, s - 4, s - 4);

    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = rt.resolved ? 2 : 2.8;
    ctx.strokeRect(px + 2, py + 2, s - 4, s - 4);

    if (!rt.resolved) {
      ctx.fillStyle = '#67e8f9';
      ctx.font = `bold ${Math.max(16, Math.floor(s * 0.48))}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('?', px + s / 2, py + s / 2);
    }
    ctx.restore();
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   * @param {number} now
   */
  drawExitTile(ctx, px, py, s, now) {
    const pad = s * 0.12;
    const pulse = 0.75 + Math.sin(now * 0.005) * 0.25;

    // Stone stair threshold
    ctx.fillStyle = '#181412';
    ctx.fillRect(px + pad, py + pad, s - pad * 2, s - pad * 2);

    // Steps descending
    for (let i = 0; i < 4; i++) {
      const stepY = py + pad + i * ((s - pad * 2) / 4);
      ctx.fillStyle = `rgba(180, 145, 95, ${0.42 - i * 0.08})`;
      ctx.fillRect(px + pad + 2, stepY, s - pad * 2 - 4, (s - pad * 2) / 4 - 2);
    }

    // Warm exit beacon border
    ctx.strokeStyle = `rgba(251, 191, 36, ${0.55 + pulse * 0.35})`;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + pad, py + pad, s - pad * 2, s - pad * 2);

    ctx.fillStyle = '#fde68a';
    ctx.font = `bold ${Math.max(9, Math.floor(s * 0.2))}px system-ui, sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText('EXIT', px + s / 2, py + s - 4);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   */
  drawTrapTile(ctx, px, py, s) {
    ctx.fillStyle = '#191414';
    ctx.fillRect(px + s * 0.14, py + s * 0.14, s * 0.72, s * 0.72);

    // Iron floor spikes
    const positions = [
      [0.3, 0.35],
      [0.7, 0.35],
      [0.5, 0.55],
      [0.3, 0.75],
      [0.7, 0.75],
    ];
    for (const [rx, ry] of positions) {
      const sx = px + s * rx;
      const sy = py + s * ry;
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(sx, sy - s * 0.14);
      ctx.lineTo(sx - s * 0.07, sy + s * 0.05);
      ctx.lineTo(sx + s * 0.07, sy + s * 0.05);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#e2e8f0';
      ctx.fillRect(sx - 0.5, sy - s * 0.12, 1.5, s * 0.12);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   * @param {import('../types.js').GateState} gate
   */
  drawGate(ctx, px, py, s, gate) {
    if (gate.unlocked) {
      ctx.fillStyle = 'rgba(74, 222, 128, 0.12)';
      ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(px + 3, py + 3, 4, s - 6);
      ctx.fillRect(px + s - 7, py + 3, 4, s - 6);
      return;
    }

    // Iron bars
    ctx.fillStyle = '#334155';
    ctx.fillRect(px + 2, py + s * 0.38, s - 4, 5);
    for (let i = 1; i <= 4; i++) {
      const bx = px + (s * i) / 5;
      ctx.fillStyle = '#64748b';
      ctx.fillRect(bx - 2, py + 3, 4, s - 6);
    }

    // Lock plate with numeric code clue
    ctx.fillStyle = '#78350f';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 1.5;
    const lw = s * 0.58;
    const lh = s * 0.36;
    ctx.fillRect(px + (s - lw) / 2, py + (s - lh) / 2, lw, lh);
    ctx.strokeRect(px + (s - lw) / 2, py + (s - lh) / 2, lw, lh);

    ctx.fillStyle = '#fef3c7';
    ctx.font = `bold ${Math.max(10, Math.floor(s * 0.22))}px monospace`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(gate.displayLabel || String(gate.code), px + s / 2, py + s / 2);
    ctx.textBaseline = 'alphabetic';
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   * @param {number} now
   */
  drawCoin(ctx, px, py, s, now) {
    const cx = px + s / 2;
    const cy = py + s / 2 + Math.sin(now * 0.005 + px) * 2;
    const r = s * 0.22;

    // Warm coin glow
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.45, 0, Math.PI * 2);
    ctx.fill();

    // Coin body
    ctx.fillStyle = '#eab308';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Inner stamp
    ctx.fillStyle = '#a16207';
    ctx.fillRect(cx - r * 0.16, cy - r * 0.45, r * 0.32, r * 0.9);
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   * @param {import('../types.js').OgreState} ogre
   * @param {number} now
   */
  drawOgre(ctx, px, py, s, ogre, now) {
    if (ogre.isRandomHp) {
      ctx.save();
      ctx.fillStyle = 'rgba(34, 211, 238, 0.16)';
      ctx.fillRect(px + 2, py + 2, s - 4, s - 4);
      ctx.strokeStyle = '#22d3ee';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(px + 2, py + 2, s - 4, s - 4);
      ctx.restore();
    }

    const cx = px + s / 2;
    const cy = py + s / 2 + Math.sin(now * 0.004 + ogre.x) * 1.2;
    const r = s * 0.32;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, py + s * 0.84, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hulking body
    ctx.fillStyle = '#4d7c0f';
    ctx.strokeStyle = '#1a2e05';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Leather harness
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.65, cy - r * 0.4);
    ctx.lineTo(cx + r * 0.65, cy + r * 0.55);
    ctx.stroke();

    // Angry eyes & tusks
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(cx - r * 0.42, cy - r * 0.25, r * 0.25, r * 0.2);
    ctx.fillRect(cx + r * 0.17, cy - r * 0.25, r * 0.25, r * 0.2);
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.35, cy + r * 0.35);
    ctx.lineTo(cx - r * 0.22, cy + r * 0.12);
    ctx.lineTo(cx - r * 0.1, cy + r * 0.35);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.1, cy + r * 0.35);
    ctx.lineTo(cx + r * 0.22, cy + r * 0.12);
    ctx.lineTo(cx + r * 0.35, cy + r * 0.35);
    ctx.fill();

    // Spiked club
    ctx.strokeStyle = '#713f12';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx + r * 0.75, cy + r * 0.35);
    ctx.lineTo(cx + r * 1.05, cy - r * 0.45);
    ctx.stroke();

    // HP pips above ogre
    const pipW = 8;
    const gap = 3;
    const totalW = ogre.maxHp * pipW + (ogre.maxHp - 1) * gap;
    const startX = cx - totalW / 2;
    for (let i = 0; i < ogre.maxHp; i++) {
      ctx.fillStyle = i < ogre.hp ? '#ef4444' : '#334155';
      ctx.fillRect(startX + i * (pipW + gap), py + 3, pipW, 4);
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} px
   * @param {number} py
   * @param {number} s
   * @param {import('../types.js').HeroState} hero
   * @param {number} now
   */
  drawHero(ctx, px, py, s, hero, now) {
    const cx = px + s / 2;
    const bob = this.interp < 1 ? Math.abs(Math.sin(this.interp * Math.PI)) * -3 : Math.sin(now * 0.004) * 0.8;
    const cy = py + s / 2 + bob;
    const r = s * 0.3;

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    ctx.beginPath();
    ctx.ellipse(cx, py + s * 0.84, r * 0.85, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crimson cloak
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(cx, cy + 2, r * 0.95, 0, Math.PI * 2);
    ctx.fill();

    // Iron helm & armor body
    ctx.fillStyle = '#94a3b8';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Visor slit facing direction
    const dirOffset = {
      right: { dx: 3, dy: 0 },
      left: { dx: -3, dy: 0 },
      up: { dx: 0, dy: -3 },
      down: { dx: 0, dy: 3 },
    }[hero.facing];
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(cx - r * 0.4 + dirOffset.dx, cy - 2 + dirOffset.dy, r * 0.8, 4);

    // Sword pointing in facing direction
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx + dirOffset.dx * 2, cy + dirOffset.dy * 2);
    ctx.lineTo(cx + dirOffset.dx * 6.5, cy + dirOffset.dy * 6.5);
    ctx.stroke();

    if (hero.defeated) {
      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx - r * 0.65, cy - r * 0.65);
      ctx.lineTo(cx + r * 0.65, cy + r * 0.65);
      ctx.moveTo(cx + r * 0.65, cy - r * 0.65);
      ctx.lineTo(cx - r * 0.65, cy + r * 0.65);
      ctx.stroke();
      ctx.restore();
    }
  }

  /**
   * @param {CanvasRenderingContext2D} ctx
   * @param {number} cx
   * @param {number} topY
   * @param {string} text
   */
  drawSpeechBubble(ctx, cx, topY, text) {
    ctx.save();
    ctx.font = 'bold 11px system-ui, sans-serif';
    const w = Math.min(180, ctx.measureText(text).width + 16);
    const h = 24;
    const x = Math.max(8, cx - w / 2);
    const y = Math.max(6, topY - h);

    ctx.fillStyle = '#f5ebd6';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 5);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#291d12';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x + w / 2, y + h / 2, w - 10);
    ctx.restore();
  }
}
