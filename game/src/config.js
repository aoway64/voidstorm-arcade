// VOIDSTORM tuning: one place for every number the game plays by.
export const VIEW_W = 960;
export const VIEW_H = 640;

export const COLORS = {
  bg: '#05060f',
  bgTop: '#0a1030',
  panel: 'rgba(8, 12, 30, 0.72)',
  panelLine: 'rgba(90, 180, 255, 0.35)',
  cyan: '#37f4ff',
  magenta: '#ff3df0',
  amber: '#ffc233',
  lime: '#7dff5e',
  red: '#ff4d5e',
  violet: '#c07bff',
  white: '#eaf6ff',
  dim: '#8fa3c8',
};

export const PLAYER = {
  radius: 13,
  speed: 430, // px per second, keyboard
  mouseEase: 14, // lerp rate toward the pointer
  fireInterval: 0.15,
  rapidInterval: 0.085,
  bulletSpeed: 760,
  bulletRadius: 4,
  lives: 3,
  respawnDelay: 1.2,
  invulnTime: 2.2,
};

// Enemy types: hp, speed, radius, score, colour, behaviour flags.
export const ENEMY_TYPES = {
  drone: { hp: 1, speed: 95, radius: 16, score: 100, color: '#ff5d8f', fire: false, weave: 40 },
  weaver: { hp: 2, speed: 155, radius: 15, score: 150, color: '#c07bff', fire: false, weave: 110 },
  tank: { hp: 5, speed: 52, radius: 23, score: 300, color: '#ff9f43', fire: true, weave: 12 },
  dart: { hp: 1, speed: 235, radius: 12, score: 200, color: '#ffe14d', fire: false, weave: 0 },
};

// Wave budget: each wave buys enemies from this purse; costs keep the mix shifting.
export const WAVE_COST = { drone: 1, weaver: 2, tank: 3, dart: 2 };
export function waveBudget(wave) {
  return 5 + wave * 4;
}

export const POWERUPS = {
  spread: { color: '#37f4ff', label: 'S', name: 'SPREAD SHOT', seconds: 12 },
  rapid: { color: '#ffe14d', label: 'R', name: 'RAPID FIRE', seconds: 10 },
  shield: { color: '#7dff5e', label: 'H', name: 'SHIELD', seconds: 0 }, // one hit, no timer
  life: { color: '#ff5d8f', label: '+', name: 'EXTRA LIFE', seconds: 0 },
};
export const POWERUP_DROP_CHANCE = 0.16;
export const POWERUP_FALL_SPEED = 70;

export const COMBO_WINDOW = 3; // seconds to keep the chain alive
export const COMBO_MAX = 8;
export const GRAZE_SCORE = 25;
export const GRAZE_RADIUS = 30;
export const WAVE_CLEAR_BONUS = 250;
