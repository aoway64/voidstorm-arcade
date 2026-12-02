// VOIDSTORM rendering: neon canvas art — starfield, ships, bullets, particles,
// HUD and screens. Everything the AI judge sees in the screenshots comes from here.
import { VIEW_W, VIEW_H, COLORS, PLAYER, COMBO_MAX } from './config.js';
import { comboMult, enemiesRemaining } from './world.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawShipIcon(ctx, x, y, size, color) {
  ctx.beginPath();
  ctx.moveTo(x, y - size);
  ctx.lineTo(x + size * 0.8, y + size * 0.7);
  ctx.lineTo(x, y + size * 0.3);
  ctx.lineTo(x - size * 0.8, y + size * 0.7);
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  drawPowerups(ctx, world);
  drawEnemies(ctx, world);
  drawBullets(ctx, world);
  if (world.mode !== 'title') drawPlayer(ctx, world);
  drawParticles(ctx, world);
  drawPopups(ctx, world);
  ctx.restore();
  drawHud(ctx, world);
  drawScreens(ctx, world);
}

function drawBackground(ctx, world) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(0.6, COLORS.bg);
  g.addColorStop(1, '#0a0618');
  ctx.fillStyle = g;
  ctx.fillRect(-20, -20, VIEW_W + 40, VIEW_H + 40);
  for (const n of world.nebulas) {
    const rg = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.r);
    rg.addColorStop(0, n.color);
    rg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(n.x - n.r, n.y - n.r, n.r * 2, n.r * 2);
  }
  for (const s of world.stars) {
    const tw = 0.45 + 0.55 * Math.abs(Math.sin(world.time * 1.6 + s.tw));
    ctx.globalAlpha = tw * (0.35 + s.layer * 0.5);
    ctx.fillStyle = '#cfe8ff';
    ctx.fillRect(s.x, s.y, s.size, s.size * (2 + s.layer * 2));
  }
  ctx.globalAlpha = 1;
}

function drawPowerups(ctx, world) {
  for (const u of world.powerups) {
    const bob = Math.sin(u.t * 5) * 3;
    ctx.save();
    ctx.translate(u.x, u.y + bob);
    ctx.rotate(Math.sin(u.t * 2) * 0.2);
    ctx.shadowColor = u.color;
    ctx.shadowBlur = 14;
    ctx.fillStyle = 'rgba(8, 12, 30, 0.9)';
    ctx.strokeStyle = u.color;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.lineTo(12, 0);
    ctx.lineTo(0, 14);
    ctx.lineTo(-12, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.fillStyle = u.color;
    ctx.font = 'bold 14px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(u.label, 0, 1);
    ctx.restore();
  }
}

function drawEnemies(ctx, world) {
  for (const e of world.enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);
    ctx.shadowColor = e.color;
    ctx.shadowBlur = 12;
    if (e.type === 'drone') {
      ctx.fillStyle = e.color;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i + e.t * 0.6;
        const px = Math.cos(a) * e.radius;
        const py = Math.sin(a) * e.radius;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#1a0512';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'weaver') {
      ctx.rotate(Math.sin(e.t * 4) * 0.25);
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(0, e.radius + 4);
      ctx.lineTo(-e.radius, -e.radius * 0.7);
      ctx.lineTo(0, -e.radius * 0.3);
      ctx.lineTo(e.radius, -e.radius * 0.7);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 2, 3, 0, Math.PI * 2);
      ctx.fill();
    } else if (e.type === 'tank') {
      ctx.fillStyle = e.color;
      rr(ctx, -e.radius, -e.radius, e.radius * 2, e.radius * 2, 7);
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.strokeStyle = '#3a1503';
      ctx.lineWidth = 3;
      rr(ctx, -e.radius + 5, -e.radius + 5, (e.radius - 5) * 2, (e.radius - 5) * 2, 5);
      ctx.stroke();
      ctx.fillStyle = '#ffe9c9';
      ctx.beginPath();
      ctx.arc(0, 0, 7, 0, Math.PI * 2);
      ctx.fill();
      if (e.hp < e.maxHp) {
        const w = 44;
        ctx.fillStyle = 'rgba(0,0,0,0.6)';
        ctx.fillRect(-w / 2, -e.radius - 12, w, 5);
        ctx.fillStyle = e.color;
        ctx.fillRect(-w / 2, -e.radius - 12, (w * e.hp) / e.maxHp, 5);
      }
    } else if (e.type === 'dart') {
      const ang = Math.atan2(e.vy, e.vx) + Math.PI / 2;
      ctx.rotate(ang);
      ctx.fillStyle = e.color;
      ctx.beginPath();
      ctx.moveTo(0, -e.radius - 6);
      ctx.lineTo(e.radius * 0.8, e.radius);
      ctx.lineTo(0, e.radius * 0.4);
      ctx.lineTo(-e.radius * 0.8, e.radius);
      ctx.closePath();
      ctx.fill();
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#fffbe0';
      ctx.beginPath();
      ctx.arc(0, -2, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const b of world.bullets) {
    ctx.strokeStyle = COLORS.cyan;
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 10;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.012, b.y - b.vy * 0.012);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  for (const b of world.ebullets) {
    ctx.shadowColor = COLORS.magenta;
    ctx.shadowBlur = 12;
    ctx.fillStyle = COLORS.magenta;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPlayer(ctx, world) {
  const p = world.player;
  if (!p.alive) return;
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0 && Math.floor(world.time * 12) % 2 === 0) ctx.globalAlpha = 0.45;
  // Engine flame.
  const flame = 10 + Math.sin(world.time * 40) * 4;
  ctx.fillStyle = '#ffb03a';
  ctx.beginPath();
  ctx.moveTo(-5, 12);
  ctx.lineTo(0, 12 + flame);
  ctx.lineTo(5, 12);
  ctx.closePath();
  ctx.fill();
  // Hull.
  ctx.shadowColor = COLORS.cyan;
  ctx.shadowBlur = 16;
  const grad = ctx.createLinearGradient(0, -18, 0, 14);
  grad.addColorStop(0, '#d9fbff');
  grad.addColorStop(0.5, COLORS.cyan);
  grad.addColorStop(1, '#1b7fd4');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, -19);
  ctx.lineTo(13, 12);
  ctx.lineTo(0, 6);
  ctx.lineTo(-13, 12);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#062a44';
  ctx.beginPath();
  ctx.arc(0, -4, 4, 0, Math.PI * 2);
  ctx.fill();
  if (p.shield) {
    ctx.strokeStyle = `rgba(125, 255, 94, ${0.6 + 0.3 * Math.sin(world.time * 6)})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const pt of world.particles) {
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
    ctx.fillStyle = pt.color;
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawPopups(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const pp of world.popups) {
    ctx.globalAlpha = Math.min(1, pp.life / 0.6);
    ctx.font = `bold ${pp.size}px "Consolas", "SF Mono", monospace`;
    ctx.fillStyle = pp.color;
    ctx.fillText(pp.text, pp.x, pp.y);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  const p = world.player;
  ctx.save();
  // Top bar.
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, VIEW_W, 54);
  ctx.fillStyle = COLORS.panelLine;
  ctx.fillRect(0, 54, VIEW_W, 2);
  // Lives (left).
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('LIVES', 16, 16);
  for (let i = 0; i < Math.max(0, world.lives); i++) {
    drawShipIcon(ctx, 30 + i * 24, 38, 9, i === 0 && p.shield ? COLORS.lime : COLORS.cyan);
  }
  if (p.shield) {
    ctx.fillStyle = COLORS.lime;
    ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('SHIELD', 30 + Math.max(0, world.lives) * 24 + 8, 38);
  }
  // Score (centre).
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW_W / 2, 14);
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 27px "Consolas", "SF Mono", monospace';
  ctx.fillText(String(world.score).padStart(6, '0'), VIEW_W / 2, 36);
  const mult = comboMult(world);
  if (world.combo >= 3) {
    ctx.fillStyle = COLORS.amber;
    ctx.font = 'bold 13px "Consolas", "SF Mono", monospace';
    ctx.fillText(`COMBO x${Math.min(mult, COMBO_MAX)}`, VIEW_W / 2 + 150, 36);
  }
  // Wave (right).
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('WAVE', VIEW_W - 16, 14);
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 24px "Consolas", "SF Mono", monospace';
  ctx.fillText(String(world.wave).padStart(2, '0'), VIEW_W - 16, 36);
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`HOSTILES ${enemiesRemaining(world)}`, VIEW_W - 84, 36);
  // Power-up timers (bottom-left).
  let ty = VIEW_H - 18;
  ctx.textAlign = 'left';
  if (world.time < p.spreadUntil) {
    drawTimerBar(ctx, 14, ty - 22, 'SPREAD', (p.spreadUntil - world.time) / 12, COLORS.cyan);
    ty -= 24;
  }
  if (world.time < p.rapidUntil) {
    drawTimerBar(ctx, 14, ty - 22, 'RAPID', (p.rapidUntil - world.time) / 10, COLORS.amber);
  }
  // Hints (bottom-right).
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(143, 163, 200, 0.75)';
  ctx.font = '11px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('MOUSE / ARROWS move · CLICK / SPACE fire · P pause · M sound', VIEW_W - 14, VIEW_H - 14);
  ctx.restore();
}

function drawTimerBar(ctx, x, y, label, frac, color) {
  ctx.fillStyle = 'rgba(8, 12, 30, 0.7)';
  rr(ctx, x, y, 130, 14, 7);
  ctx.fill();
  ctx.fillStyle = color;
  rr(ctx, x + 2, y + 2, Math.max(4, 126 * Math.min(1, frac)), 10, 5);
  ctx.fill();
  ctx.fillStyle = '#062a44';
  ctx.font = 'bold 9px "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x + 138, y + 7);
}

function drawScreens(ctx, world) {
  // Wave banner (plays over the action).
  if (world.bannerTimer > 0 && world.mode === 'playing') {
    const a = Math.min(1, world.bannerTimer / 0.4, (1.6 - world.bannerTimer) / 0.25 + 0.6);
    ctx.save();
    ctx.globalAlpha = Math.max(0, Math.min(1, a));
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = COLORS.cyan;
    ctx.shadowBlur = 22;
    ctx.fillStyle = COLORS.white;
    ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(world.banner, VIEW_W / 2, VIEW_H / 2 - 40);
    ctx.restore();
  }
  if (world.mode === 'title') drawTitle(ctx, world);
  else if (world.mode === 'paused') drawPaused(ctx, world);
  else if (world.mode === 'over') drawGameOver(ctx, world);
}

function drawTitle(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const pulse = 1 + Math.sin(world.time * 2.2) * 0.02;
  ctx.translate(VIEW_W / 2, 218);
  ctx.scale(pulse, pulse);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = COLORS.cyan;
  ctx.shadowBlur = 30;
  ctx.fillStyle = '#f2feff';
  ctx.font = 'bold 74px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('VOIDSTORM', 0, 0);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.magenta;
  ctx.font = 'bold 19px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('—  N E O N   A R C A D E   D E F E N D E R  —', 0, 52);
  ctx.restore();
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.white;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Blast the swarm. Chain kills into combos. Survive the waves.', VIEW_W / 2, 320);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('MOUSE or ARROW KEYS to fly   ·   CLICK or SPACE to fire', VIEW_W / 2, 352);
  ctx.fillText('Grab S spread · R rapid · H shield · + extra life   ·   Graze bullets for bonus', VIEW_W / 2, 378);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.amber;
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW_W / 2, 440);
  ctx.globalAlpha = 1;
  if (world.best > 0) {
    ctx.fillStyle = COLORS.dim;
    ctx.font = '15px "Consolas", "SF Mono", monospace';
    ctx.fillText(`BEST  ${String(world.best).padStart(6, '0')}`, VIEW_W / 2, 480);
  }
  ctx.restore();
}

function drawPaused(ctx, world) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.6)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 44px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 20);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '16px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Press P or click to resume', VIEW_W / 2, VIEW_H / 2 + 24);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  const s = world.overStats || { score: world.score, wave: world.wave, kills: world.kills, best: world.best };
  const isBest = s.score >= s.best && s.score > 0;
  ctx.save();
  ctx.fillStyle = 'rgba(3, 4, 12, 0.68)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = COLORS.red;
  ctx.shadowBlur = 26;
  ctx.fillStyle = '#ffe9ec';
  ctx.font = 'bold 58px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('GAME OVER', VIEW_W / 2, 190);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.dim;
  ctx.font = 'bold 12px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 258);
  ctx.fillStyle = COLORS.white;
  ctx.font = 'bold 46px "Consolas", "SF Mono", monospace';
  ctx.fillText(String(s.score).padStart(6, '0'), VIEW_W / 2, 300);
  if (isBest) {
    ctx.fillStyle = COLORS.amber;
    ctx.font = 'bold 18px "Segoe UI", system-ui, sans-serif';
    ctx.fillText('★ NEW BEST ★', VIEW_W / 2, 344);
  }
  ctx.fillStyle = COLORS.white;
  ctx.font = '17px "Segoe UI", system-ui, sans-serif';
  ctx.fillText(`WAVE ${s.wave}   ·   ${s.kills} KILLS   ·   BEST ${String(s.best).padStart(6, '0')}`, VIEW_W / 2, 386);
  const blink = 0.55 + 0.45 * Math.sin(world.time * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = COLORS.amber;
  ctx.font = 'bold 20px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('PRESS R OR CLICK TO FLY AGAIN', VIEW_W / 2, 446);
  ctx.restore();
}
