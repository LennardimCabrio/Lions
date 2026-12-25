// ============================================================================
// src/dunks.js — 4 Dunk Animations, Rim Spring & Posterizer Reactions
// ============================================================================

import { COURT, distanceToRim2D } from './physics.js';
import { addTakeover } from './moves.js';

export const DUNK_TYPES = ['tomahawk', 'windmill', 'power_two_hand', 'dunk_360'];

export const DUNK_LABELS = {
  tomahawk: 'TOMAHAWK!',
  windmill: 'WINDMILL SLAM!',
  power_two_hand: 'POWER SLAM!',
  dunk_360: '360° DUNK!',
};

export function canTriggerDunk(offense, ballPhysics) {
  if (ballPhysics.needsClear && ballPhysics.clearBy === offense.id) return false;
  if (offense.stamina < 16) return false;
  if (['dunking', 'shooting', 'staggered', 'anklebroken', 'posterized'].includes(offense.state)) {
    return false;
  }
  const dist = distanceToRim2D(offense.pos.x, offense.pos.z);
  return dist <= 3.75 && dist >= 0.7;
}

export function startDunk(offense, defender, ballPhysics, audio, callbacks = {}) {
  const defDist = distanceToRim2D(defender.pos.x, defender.pos.z);
  const openLane = defDist > 2.3;
  let chosen;
  if (offense.takeoverTimer > 0 && Math.random() > 0.3) {
    chosen = Math.random() > 0.5 ? 'dunk_360' : 'windmill';
  } else if (openLane) {
    chosen = DUNK_TYPES[Math.floor(Math.random() * DUNK_TYPES.length)];
  } else {
    chosen = Math.random() > 0.45 ? 'tomahawk' : 'power_two_hand';
  }

  offense.state = 'dunking';
  offense.hasDunkedScore = false;
  offense.stamina = Math.max(0, offense.stamina - 16);
  offense.facing = Math.atan2(COURT.RIM_POS.x - offense.pos.x, COURT.RIM_POS.z - offense.pos.z);
  offense.dunkState = {
    active: true,
    type: chosen,
    progress: 0,
    duration: chosen === 'dunk_360' ? 0.96 : chosen === 'windmill' ? 0.92 : 0.84,
    startPos: { x: offense.pos.x, z: offense.pos.z },
    apexTriggered: false,
    slammed: false,
    spinAngle: 0,
  };

  ballPhysics.mode = 'dunk_attached';
  ballPhysics.owner = offense.id;

  if (audio) audio.playSneakerSqueak();
  if (callbacks.onDunkStart) {
    callbacks.onDunkStart({ offense, dunkType: chosen });
  }
}

export function updateDunk(offense, defender, ballPhysics, dt, audio, callbacks = {}) {
  if (!offense.dunkState.active) return;

  const ds = offense.dunkState;
  ds.progress += dt / ds.duration;
  const p = Math.min(1, ds.progress);

  // Move toward front of rim
  const targetX = COURT.RIM_POS.x;
  const targetZ = COURT.RIM_POS.z + 0.52;
  const moveT = Math.min(1, p / 0.72);
  offense.pos.x = ds.startPos.x + (targetX - ds.startPos.x) * moveT;
  offense.pos.z = ds.startPos.z + (targetZ - ds.startPos.z) * moveT;

  // Parabolic elevation to slam height
  const heightCurve = p < 0.75 ? Math.sin((p / 0.75) * Math.PI * 0.76) : Math.max(0, 1 - (p - 0.75) / 0.25) * 0.68;
  offense.pos.y = heightCurve * 1.48;

  // 360 dunk full rotation
  if (ds.type === 'dunk_360') {
    const baseFacing = Math.atan2(COURT.RIM_POS.x - ds.startPos.x, COURT.RIM_POS.z - ds.startPos.z);
    ds.spinAngle = Math.min(1, p / 0.72) * Math.PI * 2;
    offense.facing = baseFacing + ds.spinAngle;
  }

  // Keep ball attached to dunker's rim hand
  ballPhysics.pos.x = offense.pos.x;
  ballPhysics.pos.y = offense.pos.y + 2.05 + (p > 0.35 && p < 0.74 ? 0.35 : 0);
  ballPhysics.pos.z = offense.pos.z - 0.38;

  // Brief apex slow-mo cue
  if (!ds.apexTriggered && p >= 0.42) {
    ds.apexTriggered = true;
    if (callbacks.onDunkApex) callbacks.onDunkApex({ offense, dunkType: ds.type });
  }

  // Slam moment at rim contact
  if (!ds.slammed && p >= 0.68) {
    ds.slammed = true;
    offense.stats.fga += 1;
    offense.stats.dunks += 1;

    // Check Posterizer reaction on nearby defender who didn't block in time
    const defDist = Math.hypot(defender.pos.x - COURT.RIM_POS.x, defender.pos.z - COURT.RIM_POS.z);
    let posterized = false;
    if (defDist < 1.95 && defender.state !== 'anklebroken') {
      posterized = true;
      defender.state = 'posterized';
      defender.stateTimer = 1.5;
      const kx = defender.pos.x - offense.pos.x;
      const kz = defender.pos.z - offense.pos.z + 0.5;
      const kl = Math.hypot(kx, kz) || 1;
      defender.vel.x = (kx / kl) * 7.8;
      defender.vel.z = (kz / kl) * 7.8;
      defender.balance = 15;
    }

    // Drop ball cleanly through hoop
    ballPhysics.mode = 'loose';
    ballPhysics.owner = null;
    ballPhysics.pos.x = COURT.RIM_POS.x;
    ballPhysics.pos.y = COURT.RIM_POS.y - 0.1;
    ballPhysics.pos.z = COURT.RIM_POS.z;
    ballPhysics.vel.x = 0;
    ballPhysics.vel.y = -4.2;
    ballPhysics.vel.z = 0.25;
    ballPhysics.shotMeta = {
      isThree: false,
      isGreen: false,
      isDunk: true,
      isAirball: false,
      willMake: true,
      touchedRim: true,
      touchedBackboard: false,
      scored: true,
      shooterId: offense.id,
      unclearViolation: false,
      contestPct: 0,
      greenFx: offense.profile.greenFx,
    };

    const takeoverActivated = addTakeover(offense, posterized ? 34 : 20);
    if (audio) {
      audio.playDunkSlam();
      audio.playCrowdReaction(posterized ? 1.0 : 0.8);
    }

    if (callbacks.onDunkSlam) {
      callbacks.onDunkSlam({
        offense,
        defender,
        dunkType: ds.type,
        label: posterized ? 'POSTERIZED!' : DUNK_LABELS[ds.type],
        posterized,
        takeoverActivated,
      });
    }
  }

  // Finish landing
  if (p >= 1) {
    ds.active = false;
    offense.pos.y = 0;
    offense.state = 'idle';
    offense.stateTimer = 0.12;
    if (callbacks.onDunkEnd) callbacks.onDunkEnd({ offense });
  }
}
