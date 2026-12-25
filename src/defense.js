// ============================================================================
// src/defense.js — Clamps Stance, Contest %, Timed 3D Blocks, Steals & Rebounds
// ============================================================================

import { COURT } from './physics.js';
import { addTakeover } from './moves.js';

export const BLOCK_LINES = [
  'SWATTED!',
  'NOT IN MY HOUSE!',
  'GET THAT OUTTA HERE!',
  'VERWEIGERT!',
];

export function computeContest(shooter, defender) {
  const dx = defender.pos.x - shooter.pos.x;
  const dz = defender.pos.z - shooter.pos.z;
  const dist = Math.hypot(dx, dz);

  // Check if defender is actually between shooter and hoop
  const toRimX = COURT.RIM_POS.x - shooter.pos.x;
  const toRimZ = COURT.RIM_POS.z - shooter.pos.z;
  const rimLen = Math.hypot(toRimX, toRimZ) || 1;
  const dot = (dx * toRimX + dz * toRimZ) / ((dist || 1) * rimLen);

  let pct = 0;
  if (dist < 2.9 && dot > 0.25) {
    pct = Math.max(0, (1 - dist / 2.9) * 65);
    if (defender.isClampsActive) pct += 16;
    if (defender.isContesting) pct += 22;
    if (defender.blockState.active) pct += 30;
    if (defender.state === 'anklebroken' || defender.state === 'posterized') pct = 0;
    if (defender.state === 'staggered') pct *= 0.35;
  }

  pct = Math.round(Math.max(0, Math.min(100, pct)));
  let label = 'WIDE OPEN';
  if (pct >= 72) label = 'SMOTHERED';
  else if (pct >= 45) label = 'HEAVY';
  else if (pct >= 22) label = 'CONTESTED';
  else if (pct >= 8) label = 'LIGHT';

  return { pct, label };
}

export function applyClampsBodyUp(offense, defense, dt) {
  if (!defense.isClampsActive) return;
  if (['dunking', 'shooting', 'anklebroken', 'posterized'].includes(offense.state)) return;

  const dx = offense.pos.x - defense.pos.x;
  const dz = offense.pos.z - defense.pos.z;
  const dist = Math.hypot(dx, dz);

  if (dist < 1.15 && dist > 0.01) {
    const nx = dx / dist;
    const nz = dz / dist;
    // Gently push actors apart and damp offense straight-line blow-by
    const overlap = 1.15 - dist;
    offense.pos.x += nx * overlap * 0.65;
    offense.pos.z += nz * overlap * 0.65;
    defense.pos.x -= nx * overlap * 0.35;
    defense.pos.z -= nz * overlap * 0.35;

    const towardDef = -(offense.vel.x * nx + offense.vel.z * nz);
    if (towardDef > 0) {
      offense.vel.x += nx * towardDef * 0.55;
      offense.vel.z += nz * towardDef * 0.55;
      offense.stamina = Math.max(0, offense.stamina - 6 * dt);
    }
  }
}

export function tryBlockJump(defender, audio) {
  if (defender.blockState.active) return false;
  if (['anklebroken', 'posterized', 'staggered', 'dunking', 'shooting'].includes(defender.state)) {
    return false;
  }
  defender.blockState = {
    active: true,
    timer: 0,
    duration: 0.62,
    didBlockThisJump: false,
    height: 0,
  };
  defender.state = 'blocking';
  defender.stamina = Math.max(0, defender.stamina - 8);
  if (audio) audio.playSneakerSqueak();
  return true;
}

export function updateBlockJump(defender, dt) {
  if (!defender.blockState.active) return;
  const bs = defender.blockState;
  bs.timer += dt;
  const t = Math.min(1, bs.timer / bs.duration);
  // Crisp vertical jump arc
  bs.height = Math.sin(t * Math.PI) * 1.15;
  defender.pos.y = bs.height;

  if (t >= 1) {
    bs.active = false;
    bs.height = 0;
    defender.pos.y = 0;
    if (defender.state === 'blocking') defender.state = 'idle';
  }
}

export function checkBlockHitbox(defender, handWorldPos, offense, ballPhysics, audio, callbacks = {}) {
  if (!defender.blockState.active || defender.blockState.didBlockThisJump) return false;
  if (!handWorldPos) return false;

  const isBlockableShot =
    ballPhysics.mode === 'shot' &&
    !ballPhysics.shotMeta.scored &&
    ballPhysics.vel.y > -2.5;
  const isBlockableDunk =
    offense.state === 'dunking' &&
    offense.dunkState.active &&
    offense.dunkState.progress >= 0.25 &&
    offense.dunkState.progress <= 0.66;

  if (!isBlockableShot && !isBlockableDunk) return false;

  const dist = Math.hypot(
    handWorldPos.x - ballPhysics.pos.x,
    handWorldPos.y - ballPhysics.pos.y,
    handWorldPos.z - ballPhysics.pos.z
  );

  // Generous yet fair 3D hand-to-ball block hitbox
  const reachRadius = isBlockableDunk ? 0.72 : 0.66;
  if (dist > reachRadius) return false;

  defender.blockState.didBlockThisJump = true;
  defender.stats.blocks += 1;

  // Cancel dunk if blocked mid-air
  if (isBlockableDunk) {
    offense.dunkState.active = false;
    offense.state = 'staggered';
    offense.stateTimer = 0.7;
    offense.pos.y = Math.min(offense.pos.y, 0.2);
  }

  // Swat ball dramatically away from hoop
  const dirX = defender.pos.x - COURT.RIM_POS.x + (Math.random() - 0.5) * 1.8;
  const dirZ = 1.6;
  ballPhysics.swatBall(ballPhysics.pos, dirX, dirZ, 10.2);

  const takeoverActivated = addTakeover(defender, 28);
  const line = BLOCK_LINES[Math.floor(Math.random() * BLOCK_LINES.length)];
  if (audio) {
    audio.playBlockSwat();
    audio.playCrowdReaction(0.95);
  }
  if (callbacks.onBlock) {
    callbacks.onBlock({ defender, offense, line, takeoverActivated });
  }
  return true;
}

export function trySteal(defender, offense, ballPhysics, audio, callbacks = {}) {
  if (defender.stealCooldown > 0) return false;
  if (['blocking', 'anklebroken', 'posterized', 'staggered'].includes(defender.state)) return false;

  defender.stealCooldown = 0.85;
  defender.state = 'stealing';
  defender.stateTimer = 0.32;
  defender.stamina = Math.max(0, defender.stamina - 6);

  const dist = Math.hypot(defender.pos.x - offense.pos.x, defender.pos.z - offense.pos.z);
  const canSteal =
    ballPhysics.mode === 'held' &&
    ballPhysics.owner === offense.id &&
    dist < 1.55 &&
    offense.state !== 'dunking';

  let chance = 0;
  if (canSteal) {
    chance = 0.24;
    if (offense.spamCounter > 1.5) chance += 0.22;
    if (offense.stamina < 30) chance += 0.16;
    if (offense.state === 'dribble_move') chance += 0.1;
    if (defender.takeoverTimer > 0) chance += 0.18;
    if (offense.state === 'shooting') chance = 0.08;
  }

  if (audio) audio.playStealPoke();

  if (canSteal && Math.random() < chance) {
    defender.stats.steals += 1;
    const takeoverActivated = addTakeover(defender, 22);
    if (callbacks.onSteal) {
      callbacks.onSteal({ defender, offense, takeoverActivated });
    }
    return true;
  }

  // Punish mistimed swipe / spam with short stumble
  defender.state = 'staggered';
  defender.stateTimer = 0.44;
  defender.balance = Math.max(10, defender.balance - 14);
  if (callbacks.onStealMiss) callbacks.onStealMiss({ defender });
  return false;
}

export function checkReboundCapture(player, bot, ballPhysics, audio, callbacks = {}) {
  if (ballPhysics.mode !== 'loose') return false;
  if (ballPhysics.pos.y > 3.15) return false;

  const candidates = [player, bot]
    .filter((p) => !['anklebroken', 'posterized', 'dunking'].includes(p.state))
    .map((p) => {
      const reachY = p.pos.y + 2.05 + (p.blockState.active ? 0.65 : 0);
      const distXZ = Math.hypot(p.pos.x - ballPhysics.pos.x, p.pos.z - ballPhysics.pos.z);
      const dy = Math.abs(reachY - ballPhysics.pos.y);
      const canGrab =
        (ballPhysics.pos.y <= 1.25 && distXZ < 0.85) ||
        (ballPhysics.pos.y > 1.25 && distXZ < 1.1 && dy < 1.15 && ballPhysics.pos.y <= reachY + 0.35);
      return { p, distXZ, canGrab, score: distXZ - (p.blockState.active ? 0.4 : 0) };
    })
    .filter((c) => c.canGrab)
    .sort((a, b) => a.score - b.score);

  if (candidates.length === 0) return false;

  const winner = candidates[0].p;
  ballPhysics.setHeld(winner.id);
  winner.stats.rebounds += 1;
  if (audio) audio.playDribble(0.95);
  if (callbacks.onRebound) callbacks.onRebound({ winner });
  return true;
}
