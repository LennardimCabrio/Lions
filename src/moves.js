// ============================================================================
// src/moves.js — Momentum Movement, Dribbling, Shot Meter & Anklebreakers
// ============================================================================
// Hier kannst du Geschwindigkeit, Masseträgheit, Green Window, Ausdauer &
// Anklebreaker-Empfindlichkeit zentral nachjustieren!

import { COURT, clampToCourt, distanceToRim2D } from './physics.js';

export const BALANCE_CONFIG = {
  WALK_SPEED: 4.55,
  SPRINT_SPEED: 7.05,
  DEF_STANCE_SPEED: 4.7,
  LIMP_SPEED_MULT: 0.72,
  TAKEOVER_SPEED_BOOST: 1.15,

  // Masseträgheit (höher = knackiger, niedriger = schwerer)
  ACCEL_BASE: 22.0,
  DECEL_BASE: 17.5,
  DEF_STANCE_ACCEL: 28.0,

  // Ausdauer & Balance
  SPRINT_STAMINA_DRAIN: 17.0,
  STAMINA_REGEN: 15.5,
  MOVE_STAMINA_COST: 11.5,
  BALANCE_REGEN: 20.0,
  SPAM_DECAY: 0.45,

  // Wurf-Timing
  IDEAL_SHOT_TIME_TWO: 0.56,
  IDEAL_SHOT_TIME_THREE: 0.66,
  BASE_GREEN_WINDOW_TWO: 0.12,
  BASE_GREEN_WINDOW_THREE: 0.092,
  MIN_GREEN_WINDOW: 0.036,
  PUMP_FAKE_THRESHOLD: 0.16,

  // Anklebreaker
  ANKLE_RANGE: 2.85,
  CROSS_BASE_DMG: 34,
  SPIN_BASE_DMG: 42,
  STEPBACK_BASE_DMG: 26,
  ANKLE_STUN_TIME: 1.45,
  SHOE_LOSE_CHANCE: 0.65,
  LIMP_TIME: 3.4,
};

export const ANKLEBREAKER_LINES = [
  'ANKLEBREAKER!',
  'KRANKENWAGEN!',
  'RIP KNÖCHEL!',
  'AUF DIE KNIEN!',
  'WO GEHT DER HIN?!',
  'KARTOFFELSALAT!',
];

export const GREEN_MEME_LINES = [
  'CASH!',
  'SPLASH!',
  'MATHE-GENIE!',
  'WET LIKE WATER!',
  'GREEN BEAN!',
  'NICHT MAL KNAPP!',
];

export function createEmptyStats() {
  return {
    points: 0,
    fgm: 0,
    fga: 0,
    tpm: 0,
    tpa: 0,
    greens: 0,
    anklebreakers: 0,
    blocks: 0,
    dunks: 0,
    steals: 0,
    rebounds: 0,
  };
}

export function createPlayerEntity(id, isBot, profile) {
  return {
    id,
    isBot,
    profile,
    pos: { x: 0, y: 0, z: id === 'player' ? COURT.CHECK_OFFENSE_POS.z : COURT.CHECK_DEFENSE_POS.z },
    vel: { x: 0, y: 0, z: 0 },
    facing: id === 'player' ? Math.PI : 0, // Math.PI faces -Z (toward rim)
    stamina: 100,
    balance: 100,
    state: 'idle', // idle | move | dribble_move | pump_fake | shooting | dunking | blocking | stealing | staggered | anklebroken | posterized
    stateTimer: 0,
    moveType: null,
    moveCooldown: 0,
    stealCooldown: 0,
    dribbleHand: 'right',
    dribblePhase: 0,
    spamCounter: 0,
    squeakTimer: 0,
    missingShoeTimer: 0,
    missingShoeSide: 'left',
    takeover: 0,
    takeoverTimer: 0,
    streak: 0,
    isClampsActive: false,
    isContesting: false,
    hasDunkedScore: false,
    shotState: {
      active: false,
      holdTime: 0,
      idealTime: 0.58,
      greenWindow: 0.1,
      contestPct: 0,
      isThree: false,
    },
    dunkState: {
      active: false,
      type: 'tomahawk',
      progress: 0,
      duration: 0.88,
      startPos: { x: 0, z: 0 },
      apexTriggered: false,
      slammed: false,
      spinAngle: 0,
    },
    blockState: {
      active: false,
      timer: 0,
      duration: 0.62,
      didBlockThisJump: false,
      height: 0,
    },
    stats: createEmptyStats(),
  };
}

export function addTakeover(entity, amount) {
  if (entity.takeoverTimer > 0) return false;
  entity.takeover = Math.min(100, entity.takeover + amount);
  if (entity.takeover >= 100) {
    entity.takeover = 100;
    entity.takeoverTimer = 11.0;
    return true;
  }
  return false;
}

export function updateEntityTimers(entity, dt) {
  entity.moveCooldown = Math.max(0, entity.moveCooldown - dt);
  entity.stealCooldown = Math.max(0, entity.stealCooldown - dt);
  entity.spamCounter = Math.max(0, entity.spamCounter - BALANCE_CONFIG.SPAM_DECAY * dt);
  entity.squeakTimer = Math.max(0, entity.squeakTimer - dt);

  if (entity.missingShoeTimer > 0) {
    entity.missingShoeTimer = Math.max(0, entity.missingShoeTimer - dt);
  }

  if (entity.takeoverTimer > 0) {
    entity.takeoverTimer = Math.max(0, entity.takeoverTimer - dt);
    entity.takeover = (entity.takeoverTimer / 11.0) * 100;
    if (entity.takeoverTimer === 0) entity.takeover = 0;
  }

  if (entity.stateTimer > 0) {
    entity.stateTimer = Math.max(0, entity.stateTimer - dt);
    if (
      entity.stateTimer === 0 &&
      ['dribble_move', 'pump_fake', 'stealing', 'staggered', 'anklebroken', 'posterized'].includes(entity.state)
    ) {
      entity.state = 'idle';
      entity.moveType = null;
      if (entity.balance < 55) entity.balance = 55;
    }
  }

  // Natural balance recovery
  if (!['staggered', 'anklebroken', 'posterized'].includes(entity.state)) {
    entity.balance = Math.min(100, entity.balance + BALANCE_CONFIG.BALANCE_REGEN * dt);
  }
}

export function updateMovement(entity, moveX, moveZ, sprint, defStance, dt, audio, isOffense) {
  const locked = [
    'shooting',
    'dunking',
    'anklebroken',
    'posterized',
  ].includes(entity.state);

  if (locked) {
    // Decay residual slide during anklebroken/posterized
    entity.vel.x *= Math.pow(0.08, dt);
    entity.vel.z *= Math.pow(0.08, dt);
    entity.pos.x += entity.vel.x * dt;
    entity.pos.z += entity.vel.z * dt;
    clampToCourt(entity.pos);
    return;
  }

  const inputMag = Math.min(1, Math.hypot(moveX, moveZ));
  const nx = inputMag > 0.001 ? moveX / Math.max(1, Math.hypot(moveX, moveZ)) : 0;
  const nz = inputMag > 0.001 ? moveZ / Math.max(1, Math.hypot(moveX, moveZ)) : 0;

  // Staggered or stealing limits responsiveness briefly
  const controlMult = entity.state === 'staggered' ? 0.35 : entity.state === 'stealing' ? 0.25 : 1.0;
  const canSprint = sprint && entity.stamina > 6 && !defStance && entity.state !== 'dribble_move';
  const limpMult = entity.missingShoeTimer > 0 ? BALANCE_CONFIG.LIMP_SPEED_MULT : 1.0;
  const takeoverMult = entity.takeoverTimer > 0 ? BALANCE_CONFIG.TAKEOVER_SPEED_BOOST : 1.0;

  let maxSpeed = BALANCE_CONFIG.WALK_SPEED;
  if (defStance && !isOffense) {
    maxSpeed = BALANCE_CONFIG.DEF_STANCE_SPEED;
    entity.isClampsActive = true;
  } else {
    entity.isClampsActive = false;
    if (canSprint && inputMag > 0.2) {
      maxSpeed = BALANCE_CONFIG.SPRINT_SPEED;
      entity.stamina = Math.max(0, entity.stamina - BALANCE_CONFIG.SPRINT_STAMINA_DRAIN * dt);
    } else {
      entity.stamina = Math.min(100, entity.stamina + BALANCE_CONFIG.STAMINA_REGEN * dt);
    }
  }

  // Tired penalty
  if (entity.stamina < 18) maxSpeed *= 0.84;
  maxSpeed *= limpMult * takeoverMult * controlMult;

  const targetVx = nx * maxSpeed;
  const targetVz = nz * maxSpeed;

  const isCuttingHard =
    inputMag > 0.45 &&
    Math.hypot(entity.vel.x, entity.vel.z) > 2.4 &&
    (entity.vel.x * nx + entity.vel.z * nz) / (Math.hypot(entity.vel.x, entity.vel.z) + 0.001) < 0.25;

  if (isCuttingHard && entity.squeakTimer <= 0 && audio) {
    audio.playSneakerSqueak();
    entity.squeakTimer = 0.55;
  }

  const accel =
    entity.state === 'dribble_move'
      ? 6.5
      : entity.isClampsActive
        ? BALANCE_CONFIG.DEF_STANCE_ACCEL
        : inputMag > 0.1
          ? BALANCE_CONFIG.ACCEL_BASE
          : BALANCE_CONFIG.DECEL_BASE;

  const blend = 1 - Math.exp(-accel * dt);
  entity.vel.x += (targetVx - entity.vel.x) * blend;
  entity.vel.z += (targetVz - entity.vel.z) * blend;

  entity.pos.x += entity.vel.x * dt;
  entity.pos.z += entity.vel.z * dt;
  clampToCourt(entity.pos);

  // Update facing smoothly
  if (entity.state !== 'dribble_move') {
    const speed = Math.hypot(entity.vel.x, entity.vel.z);
    if (isOffense && speed > 0.6) {
      const targetAngle = Math.atan2(entity.vel.x, entity.vel.z);
      let diff = targetAngle - entity.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      entity.facing += diff * Math.min(1, dt * 11);
    } else if (isOffense && speed <= 0.6) {
      // Face the hoop when standing still
      const targetAngle = Math.atan2(COURT.RIM_POS.x - entity.pos.x, COURT.RIM_POS.z - entity.pos.z);
      let diff = targetAngle - entity.facing;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      entity.facing += diff * Math.min(1, dt * 6);
    }
  }

  // Advance dribble animation cycle
  const spd = Math.hypot(entity.vel.x, entity.vel.z);
  entity.dribblePhase += dt * (3.6 + spd * 0.55);
  if (entity.state === 'idle' && spd > 0.5) entity.state = 'move';
  else if (entity.state === 'move' && spd <= 0.4) entity.state = 'idle';
}

export function faceTarget(entity, tx, tz, dt, rate = 13) {
  const targetAngle = Math.atan2(tx - entity.pos.x, tz - entity.pos.z);
  let diff = targetAngle - entity.facing;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  entity.facing += diff * Math.min(1, dt * rate);
}

export function tryDribbleMove(offense, defense, moveType, dirHintX, audio, callbacks = {}) {
  if (offense.moveCooldown > 0) return false;
  if (['shooting', 'dunking', 'staggered', 'anklebroken', 'posterized'].includes(offense.state)) {
    return false;
  }

  offense.state = 'dribble_move';
  offense.moveType = moveType;
  offense.moveCooldown = moveType === 'spin' ? 0.52 : 0.36;
  offense.stateTimer = moveType === 'spin' ? 0.42 : 0.3;
  offense.stamina = Math.max(0, offense.stamina - BALANCE_CONFIG.MOVE_STAMINA_COST * (1 + offense.spamCounter * 0.35));
  offense.spamCounter = Math.min(4.0, offense.spamCounter + 1.0);

  // Switch dribble hand on cross/spin
  if (moveType === 'crossover' || moveType === 'spin') {
    offense.dribbleHand = offense.dribbleHand === 'right' ? 'left' : 'right';
  }

  const side =
    Math.abs(dirHintX) > 0.2
      ? Math.sign(dirHintX)
      : offense.dribbleHand === 'right'
        ? 1
        : -1;

  // Direction away from hoop for stepback
  const toRimX = COURT.RIM_POS.x - offense.pos.x;
  const toRimZ = COURT.RIM_POS.z - offense.pos.z;
  const toRimLen = Math.hypot(toRimX, toRimZ) || 1;
  const rx = toRimX / toRimLen;
  const rz = toRimZ / toRimLen;
  const perpX = -rz;
  const perpZ = rx;

  if (moveType === 'crossover') {
    offense.vel.x = perpX * side * 7.6 + rx * 2.1;
    offense.vel.z = perpZ * side * 7.6 + rz * 2.1;
  } else if (moveType === 'stepback') {
    offense.vel.x = -rx * 7.2 + perpX * side * 1.4;
    offense.vel.z = -rz * 7.2 + perpZ * side * 1.4;
  } else if (moveType === 'spin') {
    offense.vel.x = rx * 5.8 + perpX * side * 4.8;
    offense.vel.z = rz * 5.8 + perpZ * side * 4.8;
  }

  if (audio) audio.playSneakerSqueak();
  if (callbacks.onDribbleMove) callbacks.onDribbleMove(offense, moveType);

  // Evaluate Anklebreaker damage against defender
  const dist = Math.hypot(defense.pos.x - offense.pos.x, defense.pos.z - offense.pos.z);
  if (dist < BALANCE_CONFIG.ANKLE_RANGE && !['anklebroken', 'posterized'].includes(defense.state)) {
    const defSpeed = Math.hypot(defense.vel.x, defense.vel.z);
    // Extra bite if defender is moving opposite to offense burst
    const offMag = Math.hypot(offense.vel.x, offense.vel.z) || 1;
    const oppose =
      defSpeed > 1.2
        ? Math.max(0, -(defense.vel.x * offense.vel.x + defense.vel.z * offense.vel.z) / (defSpeed * offMag))
        : 0.28;

    let dmg =
      moveType === 'spin'
        ? BALANCE_CONFIG.SPIN_BASE_DMG
        : moveType === 'stepback'
          ? BALANCE_CONFIG.STEPBACK_BASE_DMG
          : BALANCE_CONFIG.CROSS_BASE_DMG;

    dmg *= 0.72 + oppose * 0.85;
    if (defense.isClampsActive) dmg *= 0.76; // Clamps helps resist
    if (defense.state === 'stealing') dmg *= 1.5; // Reached & got cooked!
    if (offense.takeoverTimer > 0) dmg *= 1.38;
    // Slight penalty for mindless spam
    dmg *= Math.max(0.55, 1 - Math.max(0, offense.spamCounter - 2) * 0.2);

    defense.balance = Math.max(0, defense.balance - dmg);

    if (defense.balance <= 0) {
      // FULL ESKALIERENDER ANKLEBREAKER!
      defense.state = 'anklebroken';
      defense.stateTimer = BALANCE_CONFIG.ANKLE_STUN_TIME;
      defense.vel.x = -perpX * side * 6.0;
      defense.vel.z = -perpZ * side * 6.0;
      offense.stats.anklebreakers += 1;

      const lostShoe = Math.random() < BALANCE_CONFIG.SHOE_LOSE_CHANCE;
      if (lostShoe) {
        defense.missingShoeTimer = BALANCE_CONFIG.LIMP_TIME;
        defense.missingShoeSide = Math.random() > 0.5 ? 'left' : 'right';
      }

      const takeoverActivated = addTakeover(offense, 28);
      const line = ANKLEBREAKER_LINES[Math.floor(Math.random() * ANKLEBREAKER_LINES.length)];
      if (audio) {
        audio.playAnklebreaker();
        audio.playCrowdReaction(1.0);
      }
      if (callbacks.onAnklebreaker) {
        callbacks.onAnklebreaker({
          offense,
          defense,
          line,
          lostShoe,
          takeoverActivated,
        });
      }
    } else if (dmg >= 22 && !defense.isBot) {
      defense.state = 'staggered';
      defense.stateTimer = 0.36;
      defense.vel.x += -perpX * side * 3.0;
      defense.vel.z += -perpZ * side * 3.0;
    } else if (dmg >= 22) {
      defense.state = 'staggered';
      defense.stateTimer = 0.42;
      defense.vel.x += -perpX * side * 3.4;
      defense.vel.z += -perpZ * side * 3.4;
    }
  }
  return true;
}

export function startPumpFake(entity, audio) {
  if (['shooting', 'dunking', 'staggered', 'anklebroken', 'posterized'].includes(entity.state)) return false;
  entity.state = 'pump_fake';
  entity.stateTimer = 0.34;
  entity.vel.x *= 0.25;
  entity.vel.z *= 0.25;
  if (audio) audio.playSneakerSqueak();
  return true;
}

export function computeShotWindow(shooter, contestPct, isThree) {
  const idealTime = isThree
    ? BALANCE_CONFIG.IDEAL_SHOT_TIME_THREE
    : BALANCE_CONFIG.IDEAL_SHOT_TIME_TWO;
  let win = isThree
    ? BALANCE_CONFIG.BASE_GREEN_WINDOW_THREE
    : BALANCE_CONFIG.BASE_GREEN_WINDOW_TWO;

  // Stamina fatigue shrinks green window
  if (shooter.stamina < 35) win *= 0.65 + (shooter.stamina / 35) * 0.35;
  // Dribble spam shrinks green window
  win *= Math.max(0.65, 1 - Math.max(0, shooter.spamCounter - 1.5) * 0.12);
  // Contest shrinks green window clearly
  win *= Math.max(0.32, 1 - (contestPct / 100) * 0.68);
  // Takeover / On-Fire boosts green window
  if (shooter.takeoverTimer > 0) win *= 1.38;
  else if (shooter.streak >= 3) win *= 1.18;

  return {
    idealTime,
    greenWindow: Math.max(BALANCE_CONFIG.MIN_GREEN_WINDOW, win),
  };
}

export function startJumpShot(shooter, contestPct, isThree) {
  const { idealTime, greenWindow } = computeShotWindow(shooter, contestPct, isThree);
  shooter.state = 'shooting';
  shooter.vel.x *= 0.22;
  shooter.vel.z *= 0.22;
  shooter.facing = Math.atan2(COURT.RIM_POS.x - shooter.pos.x, COURT.RIM_POS.z - shooter.pos.z);
  shooter.shotState = {
    active: true,
    holdTime: 0,
    idealTime,
    greenWindow,
    contestPct,
    isThree,
  };
}

export function releaseJumpShot(shooter, physics, audio, callbacks = {}) {
  if (!shooter.shotState.active) return null;
  const st = shooter.shotState;
  st.active = false;
  shooter.state = 'idle';
  shooter.stateTimer = 0.28;

  const delta = st.holdTime - st.idealTime;
  const absDelta = Math.abs(delta);
  const halfGreen = st.greenWindow * 0.5;
  const isGreen = absDelta <= halfGreen;

  let timingLabel = 'GREEN!';
  let timingTone = 'green';
  let willMake = false;
  let isAirball = false;

  if (isGreen) {
    timingLabel = 'GREEN!';
    timingTone = 'green';
    willMake = true;
  } else if (absDelta <= st.greenWindow * 1.35) {
    timingLabel = delta < 0 ? 'KNAPP FRÜH' : 'KNAPP SPÄT';
    timingTone = 'good';
    const baseProb = st.isThree ? 0.52 : 0.66;
    const contestMod = (st.contestPct / 100) * 0.44;
    const takeoverMod = shooter.takeoverTimer > 0 ? 0.22 : 0;
    willMake = Math.random() < Math.max(0.08, Math.min(0.88, baseProb - contestMod + takeoverMod));
  } else if (absDelta <= st.greenWindow * 2.4) {
    timingLabel = delta < 0 ? 'FRÜH' : 'SPÄT';
    timingTone = 'bad';
    willMake = Math.random() < Math.max(0.05, 0.24 - (st.contestPct / 100) * 0.2);
  } else {
    timingLabel = delta < 0 ? 'SEHR FRÜH' : 'SEHR SPÄT';
    timingTone = 'bad';
    willMake = false;
    isAirball = absDelta > st.greenWindow * 2.9 || st.contestPct > 78;
  }

  // Track shot attempts
  shooter.stats.fga += 1;
  if (st.isThree) shooter.stats.tpa += 1;
  if (isGreen) shooter.stats.greens += 1;

  // Release height above shooter's head
  const startPos = {
    x: shooter.pos.x + Math.sin(shooter.facing) * 0.22,
    y: shooter.pos.y + 2.35,
    z: shooter.pos.z + Math.cos(shooter.facing) * 0.22,
  };

  const unclearViolation = physics.needsClear && physics.clearBy === shooter.id;

  physics.launchShot(startPos, unclearViolation ? false : willMake, {
    isThree: st.isThree,
    isGreen: isGreen && !unclearViolation,
    isDunk: false,
    isAirball: isAirball && !unclearViolation,
    shooterId: shooter.id,
    unclearViolation,
    contestPct: st.contestPct,
    greenFx: shooter.profile.greenFx || 'explosion_ring',
  });

  if (isGreen && !unclearViolation && audio) {
    audio.playGreenRelease();
  }

  const memeLine =
    isGreen && !unclearViolation
      ? GREEN_MEME_LINES[Math.floor(Math.random() * GREEN_MEME_LINES.length)]
      : null;

  if (callbacks.onShotReleased) {
    callbacks.onShotReleased({
      shooter,
      isGreen: isGreen && !unclearViolation,
      timingLabel,
      timingTone,
      contestPct: st.contestPct,
      memeLine,
      unclearViolation,
      isThree: st.isThree,
    });
  }

  return { isGreen, timingLabel, timingTone, willMake, unclearViolation };
}
