// ============================================================================
// src/customization.js — Locker Room Data, Presets, localStorage & Textures
// ============================================================================

import * as THREE from 'three';

const STORAGE_KEY = 'lions_streetball_customization_v1';

export const OPTIONS = {
  skinTones: [
    { id: 's1', hex: '#f4d2b4', label: 'Hell' },
    { id: 's2', hex: '#e0ad82', label: 'Sand' },
    { id: 's3', hex: '#c68652', label: 'Gold' },
    { id: 's4', hex: '#9b6036', label: 'Bronze' },
    { id: 's5', hex: '#6f4024', label: 'Espresso' },
    { id: 's6', hex: '#4a2916', label: 'Tief' },
  ],
  hairStyles: [
    { id: 'fade', label: 'Fade' },
    { id: 'afro', label: 'Afro' },
    { id: 'dreads', label: 'Dreadlocks' },
    { id: 'buzz', label: 'Buzz' },
    { id: 'bald', label: 'Glatze' },
  ],
  hairColors: [
    { id: 'black', hex: '#1c1816' },
    { id: 'brown', hex: '#4b3120' },
    { id: 'blonde', hex: '#d8b068' },
    { id: 'auburn', hex: '#8b3e22' },
    { id: 'silver', hex: '#c4cad0' },
    { id: 'sunset', hex: '#ff6b35' },
  ],
  facialHair: [
    { id: 'none', label: 'Keiner' },
    { id: 'goatee', label: 'Goatee' },
    { id: 'full', label: 'Vollbart' },
    { id: 'mustache', label: 'Schnauzer' },
  ],
  glasses: [
    { id: 'none', label: 'Keine' },
    { id: 'sport', label: 'Sportbrille' },
    { id: 'shades', label: 'Sonnenbrille' },
  ],
  jerseyColors: [
    '#ff6b35',
    '#ff9e2c',
    '#ffd166',
    '#24c4b5',
    '#1f78d1',
    '#e63946',
    '#1c2026',
    '#f4f1ea',
    '#2e9e5b',
    '#d94862',
  ],
  jerseyPatterns: [
    { id: 'classic', label: 'Classic' },
    { id: 'stripes', label: 'Stripes' },
    { id: 'street_fade', label: 'Street Fade' },
    { id: 'retro', label: 'Retro' },
  ],
  shoeColors: [
    '#fff7eb',
    '#ff6b35',
    '#24c4b5',
    '#ffd166',
    '#e63946',
    '#181b20',
  ],
  ballStyles: [
    { id: 'classic', label: 'Classic Orange' },
    { id: 'street_gold', label: 'Street Gold' },
    { id: 'neon_cyan', label: 'Neon Cyan' },
    { id: 'galaxy', label: 'Galaxy' },
    { id: 'retro_rwb', label: 'Retro W-R-B' },
    { id: 'meme_smiley', label: 'Meme-Smiley' },
  ],
  trails: [
    { id: 'none', label: 'Keine' },
    { id: 'flames', label: 'Flammen' },
    { id: 'lightning', label: 'Blitze' },
    { id: 'rainbow', label: 'Regenbogen' },
    { id: 'neon_ribbon', label: 'Neon-Band' },
    { id: 'pixel_smoke', label: 'Pixel-Rauch' },
  ],
  greenFx: [
    { id: 'explosion_ring', label: 'Explosionsring' },
    { id: 'lightning_bolt', label: 'Blitzschlag' },
    { id: 'confetti', label: 'Konfetti-Regen' },
    { id: 'flame_aura', label: 'Flammen-Aura' },
    { id: 'meme_burst', label: 'Meme-Burst' },
  ],
};

export const DEFAULT_PLAYER_PROFILE = {
  name: 'BALLER',
  skinTone: '#c68652',
  hairStyle: 'fade',
  hairColor: '#1c1816',
  facialHair: 'goatee',
  headband: true,
  headbandColor: '#ff9e2c',
  glasses: 'none',
  sleeve: true,
  jerseyPrimary: '#ff6b35',
  jerseyAccent: '#fff7eb',
  jerseyPattern: 'street_fade',
  jerseyNumber: 23,
  shoeColor: '#fff7eb',
  ballStyle: 'classic',
  trail: 'flames',
  greenFx: 'explosion_ring',
};

export const BOT_PRESETS = [
  {
    id: 'auto',
    label: 'Auto-Kontrast',
    profile: null,
  },
  {
    id: 'teal_menace',
    label: 'Teal Menace',
    profile: {
      name: 'TEAL BOT',
      skinTone: '#9b6036',
      hairStyle: 'dreads',
      hairColor: '#1c1816',
      facialHair: 'full',
      headband: true,
      headbandColor: '#ffd166',
      glasses: 'sport',
      sleeve: true,
      jerseyPrimary: '#24c4b5',
      jerseyAccent: '#14171c',
      jerseyPattern: 'stripes',
      jerseyNumber: 7,
      shoeColor: '#24c4b5',
      ballStyle: 'classic',
      trail: 'none',
      greenFx: 'explosion_ring',
    },
  },
  {
    id: 'retro_uncle',
    label: 'Retro Uncle',
    profile: {
      name: 'UNCLE D',
      skinTone: '#e0ad82',
      hairStyle: 'bald',
      hairColor: '#c4cad0',
      facialHair: 'mustache',
      headband: false,
      headbandColor: '#e63946',
      glasses: 'shades',
      sleeve: false,
      jerseyPrimary: '#1f78d1',
      jerseyAccent: '#ffd166',
      jerseyPattern: 'retro',
      jerseyNumber: 91,
      shoeColor: '#e63946',
      ballStyle: 'classic',
      trail: 'none',
      greenFx: 'confetti',
    },
  },
  {
    id: 'chalk_boss',
    label: 'Street Boss',
    profile: {
      name: 'BIG BOSS',
      skinTone: '#4a2916',
      hairStyle: 'afro',
      hairColor: '#1c1816',
      facialHair: 'full',
      headband: true,
      headbandColor: '#e63946',
      glasses: 'shades',
      sleeve: true,
      jerseyPrimary: '#1c2026',
      jerseyAccent: '#ff9e2c',
      jerseyPattern: 'classic',
      jerseyNumber: 99,
      shoeColor: '#ffd166',
      ballStyle: 'classic',
      trail: 'none',
      greenFx: 'lightning_bolt',
    },
  },
];

export function loadCustomization() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        player: { ...DEFAULT_PLAYER_PROFILE, ...(parsed.player || {}) },
        botPreset: parsed.botPreset || 'auto',
      };
    }
  } catch {
    // Ignore invalid storage
  }
  return {
    player: { ...DEFAULT_PLAYER_PROFILE },
    botPreset: 'auto',
  };
}

export function saveCustomization(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore quota errors
  }
}

function pick(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function randomizeProfile(current = DEFAULT_PLAYER_PROFILE) {
  const primary = pick(OPTIONS.jerseyColors);
  const accents = OPTIONS.jerseyColors.filter((c) => c !== primary);
  return {
    ...current,
    skinTone: pick(OPTIONS.skinTones).hex,
    hairStyle: pick(OPTIONS.hairStyles).id,
    hairColor: pick(OPTIONS.hairColors).hex,
    facialHair: pick(OPTIONS.facialHair).id,
    headband: Math.random() > 0.4,
    headbandColor: pick(OPTIONS.jerseyColors),
    glasses: pick(OPTIONS.glasses).id,
    sleeve: Math.random() > 0.35,
    jerseyPrimary: primary,
    jerseyAccent: pick(accents),
    jerseyPattern: pick(OPTIONS.jerseyPatterns).id,
    jerseyNumber: Math.floor(Math.random() * 100),
    shoeColor: pick(OPTIONS.shoeColors),
    ballStyle: pick(OPTIONS.ballStyles).id,
    trail: pick(OPTIONS.trails).id,
    greenFx: pick(OPTIONS.greenFx).id,
  };
}

function colorDistance(hexA, hexB) {
  const toRgb = (h) => {
    const v = parseInt((h || '#000000').replace('#', ''), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  };
  const a = toRgb(hexA);
  const b = toRgb(hexB);
  return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
}

export function resolveBotProfile(playerProfile, botPresetId = 'auto') {
  const found = BOT_PRESETS.find((p) => p.id === botPresetId);
  if (found && found.profile) {
    return { ...found.profile };
  }
  // Pick a preset that strongly contrasts with the player's jersey color
  const candidates = BOT_PRESETS.filter((p) => p.profile);
  let best = candidates[0].profile;
  let bestDist = -1;
  for (const c of candidates) {
    const d = colorDistance(playerProfile.jerseyPrimary, c.profile.jerseyPrimary);
    if (d > bestDist) {
      bestDist = d;
      best = c.profile;
    }
  }
  return { ...best };
}

// ---------------------------------------------------------------------------
// Procedural Canvas2D Jersey Texture (front & back wrapped cleanly)
// ---------------------------------------------------------------------------
export function createJerseyTexture(profile) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  const primary = profile.jerseyPrimary || '#ff6b35';
  const accent = profile.jerseyAccent || '#fff7eb';
  const pattern = profile.jerseyPattern || 'classic';
  const numStr = String(Math.max(0, Math.min(99, Number(profile.jerseyNumber) || 0)));

  // Base fill
  ctx.fillStyle = primary;
  ctx.fillRect(0, 0, 512, 256);

  if (pattern === 'stripes') {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.25;
    for (let x = 0; x < 512; x += 32) {
      ctx.fillRect(x, 0, 12, 256);
    }
    ctx.globalAlpha = 1;
  } else if (pattern === 'street_fade') {
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, primary);
    grad.addColorStop(0.55, primary);
    grad.addColorStop(1, accent);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 256);
  } else if (pattern === 'retro') {
    ctx.fillStyle = accent;
    ctx.fillRect(0, 96, 512, 32);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(0, 134, 512, 14);
  }

  // Side trim bands
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 16, 256);
  ctx.fillRect(240, 0, 32, 256);
  ctx.fillRect(496, 0, 16, 256);

  // Collar trim
  ctx.fillStyle = accent;
  ctx.fillRect(0, 0, 512, 16);

  // Choose legible number fill contrasting against base
  const numColor = colorDistance(accent, primary) > 120 ? accent : '#121417';
  const strokeColor = colorDistance(numColor, '#121417') < 60 ? '#fff7eb' : '#121417';

  // Draw jersey number on front (x=128) & back (x=384)
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = '800 94px "Barlow Condensed", Impact, sans-serif';
  [128, 384].forEach((cx) => {
    ctx.lineWidth = 8;
    ctx.strokeStyle = strokeColor;
    ctx.strokeText(numStr, cx, 138);
    ctx.fillStyle = numColor;
    ctx.fillText(numStr, cx, 138);
  });

  // Back nameplate label
  const shortName = (profile.name || 'BALLER').toUpperCase().slice(0, 8);
  ctx.font = '700 26px "Barlow Condensed", Arial, sans-serif';
  ctx.fillStyle = numColor;
  ctx.fillText(shortName, 384, 62);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Procedural Canvas2D Basketball Texture (6 Styles)
// ---------------------------------------------------------------------------
export function createBallTexture(ballStyle = 'classic') {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  if (ballStyle === 'street_gold') {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#c88c1a');
    g.addColorStop(0.5, '#ffd86b');
    g.addColorStop(1, '#b87612');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
  } else if (ballStyle === 'neon_cyan') {
    ctx.fillStyle = '#0e1f28';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#24f0e2';
    ctx.fillRect(0, 64, 512, 128);
  } else if (ballStyle === 'galaxy') {
    const g = ctx.createLinearGradient(0, 0, 512, 256);
    g.addColorStop(0, '#0f172a');
    g.addColorStop(0.45, '#1d3557');
    g.addColorStop(0.75, '#e76f51');
    g.addColorStop(1, '#0b132b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 256);
    for (let i = 0; i < 120; i++) {
      ctx.fillStyle = i % 3 === 0 ? '#ffd166' : '#ffffff';
      ctx.globalAlpha = 0.4 + Math.random() * 0.6;
      const r = 1 + Math.random() * 2.2;
      ctx.beginPath();
      ctx.arc(Math.random() * 512, Math.random() * 256, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  } else if (ballStyle === 'retro_rwb') {
    ctx.fillStyle = '#f5f2eb';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = '#d62828';
    for (let x = 0; x < 512; x += 128) ctx.fillRect(x, 0, 42, 256);
    ctx.fillStyle = '#1d4e89';
    for (let x = 84; x < 512; x += 128) ctx.fillRect(x, 0, 44, 256);
  } else if (ballStyle === 'meme_smiley') {
    ctx.fillStyle = '#ffda38';
    ctx.fillRect(0, 0, 512, 256);
    // Draw funny smiley faces on opposite sides
    [128, 384].forEach((cx) => {
      ctx.fillStyle = '#161616';
      ctx.beginPath();
      ctx.arc(cx - 28, 102, 13, 0, Math.PI * 2);
      ctx.arc(cx + 28, 102, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#161616';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(cx, 124, 42, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
      // Sunglasses glint
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(cx - 32, 98, 4, 0, Math.PI * 2);
      ctx.arc(cx + 24, 98, 4, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    // Classic orange leather pebble
    ctx.fillStyle = '#e06419';
    ctx.fillRect(0, 0, 512, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    for (let i = 0; i < 400; i++) {
      ctx.fillRect(Math.random() * 512, Math.random() * 256, 3, 3);
    }
  }

  // Basketball ribs/seams (except smiley keeps thin seams)
  ctx.strokeStyle = ballStyle === 'neon_cyan' ? '#081116' : ballStyle === 'meme_smiley' ? 'rgba(0,0,0,0.22)' : '#1a1410';
  ctx.lineWidth = ballStyle === 'meme_smiley' ? 5 : 9;
  ctx.beginPath();
  ctx.moveTo(0, 128);
  ctx.lineTo(512, 128);
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 256);
  ctx.moveTo(0, 0);
  ctx.lineTo(0, 256);
  ctx.moveTo(512, 0);
  ctx.lineTo(512, 256);
  ctx.stroke();

  // Curved side seams
  ctx.beginPath();
  ctx.ellipse(128, 128, 86, 120, 0, -Math.PI / 2, Math.PI / 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(384, 128, 86, 120, 0, Math.PI / 2, (3 * Math.PI) / 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
