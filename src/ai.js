// ============================================================================
// src/ai.js — 1v1 Bot-KI (Rookie / Street / Tryhard) mit Comedy-Reaktionen
// ============================================================================
// Hier kannst du die Bot-Schwierigkeitsstufen bequem nachjustieren!

import { COURT, distanceToRim2D, isBehindThreePointLine } from './physics.js';
import { computeShotWindow } from './moves.js';

export const DIFFICULTY_PROFILES = {
  rookie: {
    label: 'ROOKIE',
    reactionRate: 4.5,
    timingJitter: 0.085,
    crossBiteChance: 0.72,
    pumpFakeBiteChance: 0.65,
    blockChance: 0.25,
    stealChance: 0.004,
    moveFreq: 0.45,
    driveFreq: 0.42,
    clampsFreq: 0.25,
  },
  street: {
    label: 'STREET',
    reactionRate: 7.4,
    timingJitter: 0.048,
    crossBiteChance: 0.45,
    pumpFakeBiteChance: 0.42,
    blockChance: 0.56,
    stealChance: 0.008,
    moveFreq: 0.75,
    driveFreq: 0.54,
    clampsFreq: 0.55,
  },
  tryhard: {
    label: 'TRYHARD',
    reactionRate: 11.2,
    timingJitter: 0.025,
    crossBiteChance: 0.22,
    pumpFakeBiteChance: 0.22,
    blockChance: 0.82,
    stealChance: 0.012,
    moveFreq: 0.92,
    driveFreq: 0.65,
    clampsFreq: 0.85,
  },
};

export class StreetballAI {
  constructor(difficulty = 'street') {
    this.setDifficulty(difficulty);
    this.reset();
  }

  setDifficulty(diff) {
    this.difficulty = DIFFICULTY_PROFILES[diff] ? diff : 'street';
    this.cfg = DIFFICULTY_PROFILES[this.difficulty];
  }

  reset() {
    this.decisionTimer = 0.4;
    this.mode = 'sizeup'; // 'sizeup' | 'clear' | 'drive' | 'stepback_shoot' | 'shooting'
    this.strafeDir = Math.random() > 0.5 ? 1 : -1;
    this.targetHold = 0.58;
    this.wasShooting = false;
    this.lagPos = { x: 0, z: 1.5 };
    this.fakeCooldown = 0;
  }

  _emptyInput() {
    return {
      moveX: 0,
      moveZ: 0,
      sprint: false,
      defStance: false,
      contest: false,
      shoot: false,
      shootJustPressed: false,
      shootJustReleased: false,
      shootHoldTime: 0,
      stealJustPressed: false,
      crossJustPressed: false,
      stepbackJustPressed: false,
      spinJustPressed: false,
      pumpFakeJustPressed: false,
      dunkStickJustPressed: false,
      actionJustPressed: false,
      blockJustPressed: false,
    };
  }

  update(dt, bot, player, ballPhysics, gameState) {
    const inp = this._emptyInput();
    this.fakeCooldown = Math.max(0, this.fakeCooldown - dt);

    // Check-ball: Bot confirms smoothly
    if (gameState === 'CHECK_BALL') {
      inp.actionJustPressed = true;
      return inp;
    }

    // Track player with realistic reaction lag (makes crossovers effective!)
    const lagBlend = Math.min(1, dt * this.cfg.reactionRate);
    this.lagPos.x += (player.pos.x - this.lagPos.x) * lagBlend;
    this.lagPos.z += (player.pos.z - this.lagPos.z) * lagBlend;

    // Loose ball rebound chase
    if (ballPhysics.mode === 'loose') {
      const dx = ballPhysics.pos.x - bot.pos.x;
      const dz = ballPhysics.pos.z - bot.pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      inp.moveX = dx / dist;
      inp.moveZ = dz / dist;
      inp.sprint = dist > 1.8;
      if (dist < 1.3 && ballPhysics.pos.y > 1.55 && ballPhysics.pos.y < 3.0) {
        inp.blockJustPressed = true;
      }
      return inp;
    }

    // Continue holding shot if already shooting
    if (bot.shotState.active) {
      inp.shoot = true;
      inp.shootHoldTime = bot.shotState.holdTime;
      if (bot.shotState.holdTime >= this.targetHold) {
        inp.shoot = false;
        inp.shootJustReleased = true;
      }
      return inp;
    }

    const isBotOffense = ballPhysics.owner === 'bot' || bot.state === 'dunking';

    if (isBotOffense) {
      return this._updateOffense(dt, bot, player, ballPhysics, inp);
    }
    return this._updateDefense(dt, bot, player, ballPhysics, inp);
  }

  _updateOffense(dt, bot, player, ballPhysics, inp) {
    if (bot.state === 'dunking') return inp;

    // Must clear behind 3PT line first!
    if (ballPhysics.needsClear && ballPhysics.clearBy === 'bot') {
      const targetZ = Math.min(COURT.MAX_Z - 1.2, COURT.RIM_POS.z + COURT.THREE_PT_RADIUS + 0.85);
      const dx = (Math.sin(performance.now() * 0.001) * 1.6) - bot.pos.x;
      const dz = targetZ - bot.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      inp.moveX = dx / d;
      inp.moveZ = dz / d;
      inp.sprint = true;
      return inp;
    }

    this.decisionTimer -= dt;
    const distToRim = distanceToRim2D(bot.pos.x, bot.pos.z);
    const distToDef = Math.hypot(player.pos.x - bot.pos.x, player.pos.z - bot.pos.z);
    const isBehind3 = isBehindThreePointLine(bot.pos.x, bot.pos.z);

    if (this.decisionTimer <= 0) {
      this.decisionTimer = 0.45 + Math.random() * 0.5;
      this.strafeDir = Math.random() > 0.5 ? 1 : -1;

      if (distToDef > 2.35 && isBehind3 && Math.random() < 0.72) {
        this._startBotShot(bot, player, true, inp);
        return inp;
      }
      if (distToRim < 3.4 && distToDef > 1.7) {
        this.mode = 'drive';
      } else {
        const r = Math.random();
        if (r < this.cfg.driveFreq) this.mode = 'drive';
        else if (r < this.cfg.driveFreq + 0.3) this.mode = 'sizeup';
        else this.mode = 'stepback_shoot';
      }
    }

    if (this.mode === 'sizeup') {
      const tx = bot.pos.x + this.strafeDir * 1.5;
      const tz = Math.max(-1.0, Math.min(1.5, bot.pos.z));
      inp.moveX = Math.max(-1, Math.min(1, tx - bot.pos.x));
      inp.moveZ = Math.max(-1, Math.min(1, tz - bot.pos.z));
      if (Math.random() < dt * this.cfg.moveFreq * 1.6) {
        if (Math.random() > 0.45) inp.crossJustPressed = true;
        else inp.spinJustPressed = true;
      }
      if (distToDef < 1.9 && this.fakeCooldown <= 0 && Math.random() < dt * 0.9) {
        inp.pumpFakeJustPressed = true;
        this.fakeCooldown = 1.6;
        this.mode = 'drive';
      }
    } else if (this.mode === 'drive') {
      const dx = COURT.RIM_POS.x + this.strafeDir * 0.45 - bot.pos.x;
      const dz = COURT.RIM_POS.z + 0.75 - bot.pos.z;
      const d = Math.hypot(dx, dz) || 1;
      inp.moveX = dx / d;
      inp.moveZ = dz / d;
      inp.sprint = true;

      if (Math.random() < dt * this.cfg.moveFreq * 0.7) {
        inp.crossJustPressed = true;
      }

      // Close enough to dunk or shoot close layup!
      if (distToRim < 3.05 && distToRim > 0.95) {
        if (distToDef > 1.35 || Math.random() < 0.65) {
          this._startBotShot(bot, player, false, inp);
          inp.sprint = true; // triggers dunk when close!
          return inp;
        }
      }
    } else if (this.mode === 'stepback_shoot') {
      inp.stepbackJustPressed = true;
      this.mode = 'sizeup';
      if (distToRim > 2.2) {
        this._startBotShot(bot, player, isBehind3, inp);
      }
    }

    return inp;
  }

  _startBotShot(bot, player, isThree, inp) {
    const dist = Math.hypot(player.pos.x - bot.pos.x, player.pos.z - bot.pos.z);
    const estContest = dist < 2.2 ? 42 : 8;
    const { idealTime } = computeShotWindow(bot, estContest, isThree);
    const jitter = (Math.random() * 2 - 1) * this.cfg.timingJitter;
    this.targetHold = Math.max(0.28, idealTime + jitter);
    inp.shoot = true;
    inp.shootJustPressed = true;
  }

  _updateDefense(dt, bot, player, ballPhysics, inp) {
    // Stay between lagged player position and rim
    const toRimX = COURT.RIM_POS.x - this.lagPos.x;
    const toRimZ = COURT.RIM_POS.z - this.lagPos.z;
    const len = Math.hypot(toRimX, toRimZ) || 1;
    const guardDist = player.state === 'dunking' ? 0.9 : 1.45;
    const goalX = this.lagPos.x + (toRimX / len) * guardDist;
    const goalZ = this.lagPos.z + (toRimZ / len) * guardDist;

    const dx = goalX - bot.pos.x;
    const dz = goalZ - bot.pos.z;
    const d = Math.hypot(dx, dz);

    if (d > 0.14) {
      inp.moveX = Math.max(-1, Math.min(1, dx * 2.1));
      inp.moveZ = Math.max(-1, Math.min(1, dz * 2.1));
    }

    const playerDist = Math.hypot(player.pos.x - bot.pos.x, player.pos.z - bot.pos.z);
    inp.sprint = d > 1.85;
    inp.defStance = !inp.sprint && playerDist < 2.5 && Math.random() < this.cfg.clampsFreq + 0.3;

    // Contest player shots actively
    if (player.state === 'shooting' || ballPhysics.mode === 'shot') {
      inp.contest = playerDist < 2.8;
      if (playerDist < 2.5 && Math.random() < this.cfg.blockChance * dt * 5.2) {
        inp.blockJustPressed = true;
      }
    }

    // Bite on player pump fakes realistically (comedy!)
    if (player.state === 'pump_fake' && playerDist < 2.4 && !bot.blockState.active) {
      if (Math.random() < this.cfg.pumpFakeBiteChance * dt * 3.8) {
        inp.blockJustPressed = true;
      }
    }

    // Try block against dunks
    if (player.state === 'dunking' && playerDist < 2.7 && Math.random() < this.cfg.blockChance * dt * 5.0) {
      inp.blockJustPressed = true;
    }

    // Occasional reach-in steal
    if (
      playerDist < 1.35 &&
      ballPhysics.owner === 'player' &&
      Math.random() < this.cfg.stealChance
    ) {
      inp.stealJustPressed = true;
    }

    return inp;
  }
}
