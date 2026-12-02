// VOIDSTORM world: all game state and rules. No drawing, no sound here —
// update() advances the simulation one step, render.js draws it, main.js plays
// the sounds queued in world.sfx.
import {
  VIEW_W, VIEW_H, PLAYER, ENEMY_TYPES, WAVE_COST, POWERUPS,
  POWERUP_DROP_CHANCE, POWERUP_FALL_SPEED, COMBO_WINDOW, COMBO_MAX,
  GRAZE_SCORE, GRAZE_RADIUS, WAVE_CLEAR_BONUS, waveBudget,
} from './config.js';
import { makeRng } from './random.js';

export function createWorld(seed) {
  const rng = makeRng(seed || 1);
  const stars = [];
  for (let i = 0; i < 120; i++) {
    stars.push({
      x: rng.range(0, VIEW_W),
      y: rng.range(0, VIEW_H),
      layer: rng.pick([0.25, 0.5, 1]),
      size: rng.pick([1, 1, 1.5, 2]),
      tw: rng.range(0, Math.PI * 2),
    });
  }
  const nebulas = [];
  const nebColors = ['rgba(64, 40, 160, 0.20)', 'rgba(16, 120, 140, 0.16)', 'rgba(160, 40, 120, 0.14)'];
  for (let i = 0; i < 5; i++) {
    nebulas.push({
      x: rng.range(0, VIEW_W),
      y: rng.range(0, VIEW_H),
      r: rng.range(120, 260),
      color: nebColors[i % nebColors.length],
    });
  }
  let best = 0;
  try {
    best = Number(window.localStorage.getItem('voidstorm-best') || 0) || 0;
  } catch {
    best = 0;
  }
  return {
    seed: seed || 1,
    rng,
    mode: 'title', // title | playing | paused | over
    time: 0,
    score: 0,
    best,
    combo: 0,
    comboTimer: 0,
    lives: PLAYER.lives,
    wave: 1,
    waveState: 'intro',
    waveTimer: 0,
    banner: '',
    bannerTimer: 0,
    spawnQueue: [],
    spawnTimer: 0,
    ambientTimer: 0,
    enemies: [],
    bullets: [],
    ebullets: [],
    particles: [],
    powerups: [],
    popups: [],
    stars,
    nebulas,
    shake: 0,
    kills: 0,
    grazes: 0,
    sfx: [],
    overStats: null,
    player: {
      x: VIEW_W / 2,
      y: VIEW_H - 110,
      fireCd: 0,
      invuln: 0,
      shield: false,
      spreadUntil: 0,
      rapidUntil: 0,
      alive: true,
      respawnTimer: 0,
      trail: 0,
    },
  };
}

export function comboMult(world) {
  return Math.min(1 + Math.floor(world.combo / 5), COMBO_MAX);
}

export function enemiesRemaining(world) {
  return world.enemies.length + world.spawnQueue.length;
}

export function startGame(world) {
  world.mode = 'playing';
  world.score = 0;
  world.combo = 0;
  world.comboTimer = 0;
  world.lives = PLAYER.lives;
  world.kills = 0;
  world.grazes = 0;
  world.enemies = [];
  world.bullets = [];
  world.ebullets = [];
  world.particles = [];
  world.powerups = [];
  world.popups = [];
  world.overStats = null;
  world.shake = 0;
  const p = world.player;
  p.x = VIEW_W / 2;
  p.y = VIEW_H - 110;
  p.fireCd = 0;
  p.invuln = 1;
  p.shield = false;
  p.spreadUntil = 0;
  p.rapidUntil = 0;
  p.alive = true;
  p.respawnTimer = 0;
  startWave(world, 1);
}

function startWave(world, n) {
  world.wave = n;
  world.waveState = 'intro';
  world.waveTimer = 1.6;
  world.banner = `WAVE ${n}`;
  world.bannerTimer = 1.6;
  world.spawnQueue = buildWaveQueue(world, n);
  world.spawnTimer = 0.4;
  world.sfx.push('wave');
}

function buildWaveQueue(world, wave) {
  let budget = waveBudget(wave);
  const queue = [];
  const pool = ['drone', 'drone', 'weaver'];
  if (wave >= 2) pool.push('weaver', 'tank');
  if (wave >= 3) pool.push('dart', 'dart');
  if (wave >= 4) pool.push('tank', 'weaver');
  while (budget > 0) {
    const type = world.rng.pick(pool);
    const cost = WAVE_COST[type];
    if (cost > budget && queue.length > 0) break;
    queue.push({ type, x: world.rng.range(40, VIEW_W - 40) });
    budget -= cost;
  }
  return queue;
}

function spawnEnemy(world, spec) {
  const t = ENEMY_TYPES[spec.type];
  const e = {
    type: spec.type,
    x: spec.x,
    baseX: spec.x,
    y: -30,
    vx: 0,
    vy: 0,
    hp: t.hp,
    maxHp: t.hp,
    radius: t.radius,
    score: t.score,
    color: t.color,
    phase: world.rng.range(0, Math.PI * 2),
    fireTimer: world.rng.range(1.2, 2.4),
    t: 0,
  };
  if (spec.type === 'dart') {
    e.vy = 60;
  }
  world.enemies.push(e);
}

function spawnExplosion(world, x, y, color, count, speed) {
  for (let i = 0; i < count; i++) {
    const a = world.rng.range(0, Math.PI * 2);
    const v = world.rng.range(speed * 0.3, speed);
    world.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: world.rng.range(0.3, 0.8),
      maxLife: 0.8,
      size: world.rng.range(1.5, 3.5),
      color,
    });
  }
}

function addPopup(world, x, y, text, color, size) {
  world.popups.push({ x, y, text, color: color || '#eaf6ff', life: 1.1, size: size || 15 });
}

function addScore(world, base, x, y) {
  const gained = base * comboMult(world);
  world.score += gained;
  addPopup(world, x, y, `+${gained}`, '#7dff5e', 15);
  return gained;
}

function dropPowerup(world, x, y) {
  if (!world.rng.chance(POWERUP_DROP_CHANCE)) return;
  const kind = world.rng.pick(['spread', 'spread', 'rapid', 'shield', 'life']);
  world.powerups.push({ kind, x, y, t: 0, color: POWERUPS[kind].color, label: POWERUPS[kind].label });
}

function applyPowerup(world, kind) {
  const p = world.player;
  if (kind === 'spread') p.spreadUntil = world.time + POWERUPS.spread.seconds;
  if (kind === 'rapid') p.rapidUntil = world.time + POWERUPS.rapid.seconds;
  if (kind === 'shield') p.shield = true;
  if (kind === 'life') world.lives = Math.min(world.lives + 1, 5);
  addPopup(world, p.x, p.y - 30, POWERUPS[kind].name, POWERUPS[kind].color, 17);
  world.sfx.push('power');
}

function damagePlayer(world) {
  const p = world.player;
  if (!p.alive || p.invuln > 0) return;
  if (p.shield) {
    p.shield = false;
    p.invuln = 1.2;
    addPopup(world, p.x, p.y - 30, 'SHIELD DOWN', '#7dff5e', 16);
    world.sfx.push('shield');
    return;
  }
  world.lives -= 1;
  spawnExplosion(world, p.x, p.y, '#37f4ff', 42, 320);
  spawnExplosion(world, p.x, p.y, '#ff4d5e', 24, 220);
  world.shake = 14;
  world.sfx.push('hit');
  p.alive = false;
  p.respawnTimer = PLAYER.respawnDelay;
  world.combo = 0;
  world.comboTimer = 0;
  if (world.lives <= 0) {
    gameOver(world);
  }
}

function gameOver(world) {  world.mode = 'over';
  world.overStats = { score: world.score, wave: world.wave, kills: world.kills, best: Math.max(world.best, world.score) };
  if (world.score > world.best) {
    world.best = world.score;
    try {
      window.localStorage.setItem('voidstorm-best', String(world.best));
    } catch {
      // storage unavailable (e.g. sandboxed file://) — best score just lives for the session
    }
  }
  world.sfx.push('over');
}

// Screenshot posing helper: end the run now, keeping whatever score the
// simulated play earned (no invented tally).
export function endGame(world) {
  if (world.mode === 'over') return;
  world.lives = 0;
  gameOver(world);
}

function firePlayer(world) {
  const p = world.player;
  const interval = world.time < p.rapidUntil ? PLAYER.rapidInterval : PLAYER.fireInterval;
  p.fireCd = interval;
  const shots = world.time < p.spreadUntil ? [-0.22, 0, 0.22] : [0];
  for (const a of shots) {
    world.bullets.push({
      x: p.x,
      y: p.y - 16,
      vx: Math.sin(a) * PLAYER.bulletSpeed,
      vy: -Math.cos(a) * PLAYER.bulletSpeed,
      radius: PLAYER.bulletRadius,
    });
  }
  world.sfx.push('shoot');
}

function updatePlayer(world, input, dt) {
  const p = world.player;
  if (!p.alive) {
    p.respawnTimer -= dt;
    if (p.respawnTimer <= 0 && world.lives > 0) {
      p.alive = true;
      p.x = VIEW_W / 2;
      p.y = VIEW_H - 110;
      p.invuln = PLAYER.invulnTime;
      p.fireCd = 0;
    }
    return;
  }
  const axis = input.axis();
  if (axis.x !== 0 || axis.y !== 0) {
    const len = Math.hypot(axis.x, axis.y) || 1;
    p.x += (axis.x / len) * PLAYER.speed * dt;
    p.y += (axis.y / len) * PLAYER.speed * dt;
  } else if (input.mouse.moved) {
    p.x += (input.mouse.x - p.x) * Math.min(1, PLAYER.mouseEase * dt);
    p.y += (input.mouse.y - p.y) * Math.min(1, PLAYER.mouseEase * dt);
  }
  p.x = Math.max(20, Math.min(VIEW_W - 20, p.x));
  p.y = Math.max(64, Math.min(VIEW_H - 24, p.y));
  p.fireCd -= dt;
  if (input.firing() && p.fireCd <= 0) firePlayer(world);
  if (p.invuln > 0) p.invuln -= dt;
  p.trail -= dt;
  if (p.trail <= 0) {
    p.trail = 0.03;
    world.particles.push({
      x: p.x + world.rng.range(-3, 3), y: p.y + 14,
      vx: world.rng.range(-12, 12), vy: world.rng.range(60, 110),
      life: 0.35, maxLife: 0.35, size: 2, color: '#37f4ff',
    });
  }
}

function updateEnemies(world, dt) {
  const p = world.player;
  for (const e of world.enemies) {
    e.t += dt;
    const t = ENEMY_TYPES[e.type];
    if (e.type === 'drone' || e.type === 'weaver') {
      e.y += t.speed * dt;
      e.x = e.baseX + Math.sin(e.t * (e.type === 'weaver' ? 3 : 1.5) + e.phase) * t.weave;
    } else if (e.type === 'tank') {
      if (e.y < 130) e.y += t.speed * dt;
      else e.y += Math.sin(e.t * 0.8 + e.phase) * 12 * dt;
      e.x = e.baseX + Math.sin(e.t * 0.6 + e.phase) * 26;
      e.fireTimer -= dt;
      if (e.fireTimer <= 0 && e.y > 0 && p.alive) {
        e.fireTimer = world.rng.range(1.6, 2.4);
        const dx = p.x - e.x;
        const dy = p.y - e.y;
        const len = Math.hypot(dx, dy) || 1;
        world.ebullets.push({ x: e.x, y: e.y + e.radius, vx: (dx / len) * 240, vy: (dy / len) * 240, radius: 6, grazed: false });
        world.sfx.push('eshoot');
      }
    } else if (e.type === 'dart') {
      // Kamikaze: steer toward the player, accelerating.
      const dx = p.x - e.x;
      const dy = p.y - e.y;
      const len = Math.hypot(dx, dy) || 1;
      const accel = 340 * dt;
      e.vx += (dx / len) * accel;
      e.vy += (dy / len) * accel;
      const sp = Math.hypot(e.vx, e.vy);
      const max = 300;
      if (sp > max) {
        e.vx = (e.vx / sp) * max;
        e.vy = (e.vy / sp) * max;
      }
      e.x += e.vx * dt;
      e.y += e.vy * dt;
    }
  }
  world.enemies = world.enemies.filter((e) => e.y < VIEW_H + 50 && e.y > -80 && e.x > -80 && e.x < VIEW_W + 80);
}

function updateBullets(world, dt) {
  for (const b of world.bullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  world.bullets = world.bullets.filter((b) => b.y > -20 && b.y < VIEW_H + 20 && b.x > -20 && b.x < VIEW_W + 20);
  for (const b of world.ebullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  world.ebullets = world.ebullets.filter((b) => b.y > -30 && b.y < VIEW_H + 30 && b.x > -30 && b.x < VIEW_W + 30);
}

function collide(world) {
  const p = world.player;
  // Player bullets vs enemies.
  for (const b of world.bullets) {
    for (const e of world.enemies) {
      if (e.hp <= 0) continue;
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      const r = b.radius + e.radius;
      if (dx * dx + dy * dy < r * r) {
        b.dead = true;
        e.hp -= 1;
        spawnExplosion(world, b.x, b.y, e.color, 4, 140);
        if (e.hp <= 0) {
          e.dead = true;
          world.kills += 1;
          world.combo += 1;
          world.comboTimer = COMBO_WINDOW;
          addScore(world, e.score, e.x, e.y);
          spawnExplosion(world, e.x, e.y, e.color, 26, 300);
          spawnExplosion(world, e.x, e.y, '#ffffff', 10, 180);
          world.sfx.push('boom');
          dropPowerup(world, e.x, e.y);
        }
        break;
      }
    }
  }
  world.bullets = world.bullets.filter((b) => !b.dead);
  world.enemies = world.enemies.filter((e) => !e.dead);
  if (!p.alive || p.invuln > 0) return;
  // Enemy bullets vs player (with graze bonus for near misses).
  for (const b of world.ebullets) {
    const dx = b.x - p.x;
    const dy = b.y - p.y;
    const d2 = dx * dx + dy * dy;
    const hitR = b.radius + PLAYER.radius - 3;
    if (d2 < hitR * hitR) {
      b.dead = true;
      damagePlayer(world);
      if (!p.alive) break;
    } else if (!b.grazed && d2 < GRAZE_RADIUS * GRAZE_RADIUS) {
      b.grazed = true;
      world.grazes += 1;
      world.score += GRAZE_SCORE;
      addPopup(world, p.x, p.y - 26, `+${GRAZE_SCORE} GRAZE`, '#ffc233', 13);
    }
  }
  world.ebullets = world.ebullets.filter((b) => !b.dead);
  if (!p.alive) return;
  // Enemies ramming the player.
  for (const e of world.enemies) {
    const dx = e.x - p.x;
    const dy = e.y - p.y;
    const r = e.radius + PLAYER.radius - 4;
    if (dx * dx + dy * dy < r * r) {
      e.dead = true;
      spawnExplosion(world, e.x, e.y, e.color, 26, 300);
      damagePlayer(world);
      break;
    }
  }
  world.enemies = world.enemies.filter((e) => !e.dead);
  // Power-ups.
  for (const u of world.powerups) {
    const dx = u.x - p.x;
    const dy = u.y - p.y;
    if (dx * dx + dy * dy < 28 * 28) {
      u.dead = true;
      applyPowerup(world, u.kind);
    }
  }
  world.powerups = world.powerups.filter((u) => !u.dead);
}

function updateFx(world, dt) {
  for (const pt of world.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vx *= 0.985;
    pt.vy *= 0.985;
    pt.life -= dt;
  }
  world.particles = world.particles.filter((pt) => pt.life > 0);
  for (const pp of world.popups) {
    pp.y -= 34 * dt;
    pp.life -= dt;
  }
  world.popups = world.popups.filter((pp) => pp.life > 0);
  for (const u of world.powerups) {
    u.t += dt;
    u.y += POWERUP_FALL_SPEED * dt;
  }
  world.powerups = world.powerups.filter((u) => u.y < VIEW_H + 20);
  if (world.shake > 0) world.shake = Math.max(0, world.shake - 40 * dt);
  if (world.bannerTimer > 0) world.bannerTimer -= dt;
  if (world.comboTimer > 0) {
    world.comboTimer -= dt;
    if (world.comboTimer <= 0) world.combo = 0;
  }
  for (const s of world.stars) {
    s.y += s.layer * 26 * dt;
    if (s.y > VIEW_H) {
      s.y = -2;
      s.x = world.rng.range(0, VIEW_W);
    }
  }
}

export function update(world, input, dt) {
  world.time += dt;
  updateFx(world, dt);
  if (world.mode === 'title') {
    world.ambientTimer -= dt;
    if (world.ambientTimer <= 0) {
      world.ambientTimer = 1.1;
      const type = world.rng.pick(['drone', 'weaver', 'drone']);
      world.enemies.push({
        type, x: world.rng.range(40, VIEW_W - 40), baseX: 0, y: -30,
        vx: 0, vy: 0, hp: 99, maxHp: 99, radius: ENEMY_TYPES[type].radius,
        score: 0, color: ENEMY_TYPES[type].color, phase: world.rng.range(0, Math.PI * 2),
        fireTimer: 0, t: 0, ambient: true,
      });
      const last = world.enemies[world.enemies.length - 1];
      last.baseX = last.x;
    }
    for (const e of world.enemies) {
      e.t += dt;
      e.y += ENEMY_TYPES[e.type].speed * 0.7 * dt;
      e.x = e.baseX + Math.sin(e.t * 1.5 + e.phase) * ENEMY_TYPES[e.type].weave;
    }
    world.enemies = world.enemies.filter((e) => e.y < VIEW_H + 40);
    return;
  }
  if (world.mode !== 'playing') return;
  if (world.waveState === 'intro') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) world.waveState = 'active';
  } else if (world.waveState === 'active') {
    if (world.spawnQueue.length > 0) {
      world.spawnTimer -= dt;
      if (world.spawnTimer <= 0) {
        world.spawnTimer = 0.5;
        spawnEnemy(world, world.spawnQueue.shift());
      }
    } else if (world.enemies.length === 0) {
      const bonus = WAVE_CLEAR_BONUS + world.wave * 50;
      world.score += bonus;
      world.waveState = 'clear';
      world.waveTimer = 2.0;
      world.banner = `WAVE ${world.wave} CLEAR  +${bonus}`;
      world.bannerTimer = 2.0;
      world.sfx.push('clear');
    }
  } else if (world.waveState === 'clear') {
    world.waveTimer -= dt;
    if (world.waveTimer <= 0) startWave(world, world.wave + 1);
  }
  updatePlayer(world, input, dt);
  updateEnemies(world, dt);
  updateBullets(world, dt);
  collide(world);
}

// Autopilot input for screenshot posing: flies toward the nearest enemy and
// holds fire, reusing the real movement + firing code path.
export function autopilotInput(world) {
  let target = null;
  let bestD = Infinity;
  for (const e of world.enemies) {
    const d = Math.abs(e.x - world.player.x) + Math.abs(e.y - world.player.y) * 0.4;
    if (d < bestD) {
      bestD = d;
      target = e;
    }
  }
  const tx = target ? target.x : VIEW_W / 2;
  const ty = VIEW_H - 170;
  return {
    mouse: { x: tx, y: ty, down: true, moved: true },
    keys: new Set(),
    down() { return false; },
    wasPressed() { return false; },
    endFrame() {},
    axis() { return { x: 0, y: 0 }; },
    firing() { return true; },
  };
}
