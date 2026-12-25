// ============================================================================
// src/physics.js — Half-Court Dimensions, Ball Parabel & Rim/Backboard Physics
// ============================================================================
// Hier kannst du Spielfeldmaße & Schwerkraft zentral nachjustieren!

export const COURT = {
  WIDTH: 15.0,
  MIN_X: -7.5,
  MAX_X: 7.5,
  MIN_Z: -7.5,
  MAX_Z: 7.2,
  RIM_POS: { x: 0, y: 3.05, z: -6.2 },
  RIM_RADIUS: 0.245,
  BACKBOARD_Z: -6.58,
  BACKBOARD_W: 1.83,
  BACKBOARD_H: 1.07,
  BACKBOARD_Y: 3.43,
  THREE_PT_RADIUS: 6.35,
  KEY_HALF_W: 2.05,
  KEY_FRONT_Z: -1.65,
  BALL_RADIUS: 0.125,
  GRAVITY: 15.8,
  CHECK_OFFENSE_POS: { x: 0, z: 1.65 },
  CHECK_DEFENSE_POS: { x: 0, z: -0.75 },
};

export function distanceToRim2D(x, z) {
  return Math.hypot(x - COURT.RIM_POS.x, z - COURT.RIM_POS.z);
}

export function isBehindThreePointLine(x, z) {
  return distanceToRim2D(x, z) >= COURT.THREE_PT_RADIUS;
}

export function clampToCourt(pos, margin = 0.45) {
  pos.x = Math.max(COURT.MIN_X + margin, Math.min(COURT.MAX_X - margin, pos.x));
  pos.z = Math.max(COURT.MIN_Z + margin + 0.55, Math.min(COURT.MAX_Z - margin, pos.z));
  return pos;
}

export class BallPhysics {
  constructor() {
    this.pos = { x: 0, y: 1.0, z: 1.65 };
    this.vel = { x: 0, y: 0, z: 0 };
    this.spin = { x: 0, y: 0, z: 0 };
    this.mode = 'held'; // 'held' | 'shot' | 'pass' | 'loose' | 'dunk_attached'
    this.owner = null; // 'player' | 'bot' | null
    this.lastShooter = null;
    this.needsClear = false;
    this.clearBy = null; // which player must clear behind 3PT
    this.passTarget = null;
    this.passTimer = 0;
    this.passDuration = 0.35;
    this.passStart = null;
    this.passReceiver = null;
    this.rimHitCooldown = 0;
    this.shotMeta = this._emptyShotMeta();
  }

  _emptyShotMeta() {
    return {
      isThree: false,
      isGreen: false,
      isDunk: false,
      isAirball: false,
      willMake: false,
      touchedRim: false,
      touchedBackboard: false,
      scored: false,
      shooterId: null,
      unclearViolation: false,
      contestPct: 0,
      greenFx: 'explosion_ring',
    };
  }

  setHeld(owner) {
    this.mode = 'held';
    this.owner = owner;
    this.vel.x = 0;
    this.vel.y = 0;
    this.vel.z = 0;
  }

  launchShot(startPos, willMake, meta = {}) {
    this.mode = 'shot';
    this.owner = null;
    this.lastShooter = meta.shooterId || null;
    this.shotMeta = {
      ...this._emptyShotMeta(),
      ...meta,
      willMake,
    };

    this.pos.x = startPos.x;
    this.pos.y = startPos.y;
    this.pos.z = startPos.z;

    const rim = COURT.RIM_POS;
    let targetX = rim.x;
    let targetY = rim.y + 0.08;
    let targetZ = rim.z;

    if (!willMake) {
      if (meta.isAirball) {
        // Noticeable short or wide miss
        const side = Math.random() > 0.5 ? 1 : -1;
        targetX = rim.x + side * (0.65 + Math.random() * 0.45);
        targetZ = rim.z + (0.75 + Math.random() * 0.5);
        targetY = rim.y - 0.35;
      } else {
        // Realistic rim bounce miss
        const angle = Math.random() * Math.PI * 2;
        const offset = COURT.RIM_RADIUS * (0.95 + Math.random() * 0.25);
        targetX = rim.x + Math.cos(angle) * offset;
        targetZ = rim.z + Math.sin(angle) * offset;
        targetY = rim.y + 0.06;
      }
    } else if (meta.isGreen) {
      // Dead center swish
      targetX = rim.x;
      targetZ = rim.z;
      targetY = rim.y + 0.1;
    } else {
      // Slightly off-center make (may rattle rim softly)
      const angle = Math.random() * Math.PI * 2;
      targetX = rim.x + Math.cos(angle) * 0.05;
      targetZ = rim.z + Math.sin(angle) * 0.05;
      targetY = rim.y + 0.09;
    }

    const dx = targetX - startPos.x;
    const dz = targetZ - startPos.z;
    const dist = Math.hypot(dx, dz);

    // High, satisfying arc apex
    const apexY = Math.max(startPos.y + 1.45, rim.y + 1.55 + dist * 0.16);
    const g = COURT.GRAVITY;
    const vy0 = Math.sqrt(Math.max(0.5, 2 * g * (apexY - startPos.y)));
    const tUp = vy0 / g;
    const tDown = Math.sqrt(Math.max(0.05, (2 * (apexY - targetY)) / g));
    const totalT = Math.max(0.32, tUp + tDown);

    this.vel.x = dx / totalT;
    this.vel.y = vy0;
    this.vel.z = dz / totalT;
    this.spin.x = -12;
    this.spin.y = (Math.random() - 0.5) * 3;
    this.spin.z = 0;
  }

  launchPass(startPos, targetPos, receiverId, duration = 0.34) {
    this.mode = 'pass';
    this.owner = null;
    this.passStart = { x: startPos.x, y: startPos.y, z: startPos.z };
    this.passTarget = { x: targetPos.x, y: targetPos.y, z: targetPos.z };
    this.passReceiver = receiverId;
    this.passTimer = 0;
    this.passDuration = duration;
    this.pos.x = startPos.x;
    this.pos.y = startPos.y;
    this.pos.z = startPos.z;
  }

  swatBall(originPos, dirX, dirZ, power = 9.5) {
    this.mode = 'loose';
    this.owner = null;
    this.shotMeta = this._emptyShotMeta();
    this.pos.x = originPos.x;
    this.pos.y = Math.max(1.2, originPos.y);
    this.pos.z = originPos.z;

    const len = Math.hypot(dirX, dirZ) || 1;
    this.vel.x = (dirX / len) * power + (Math.random() - 0.5) * 2.2;
    this.vel.y = 2.6 + Math.random() * 2.0;
    this.vel.z = (dirZ / len) * power + (Math.random() - 0.5) * 2.2;
    this.spin.x = (Math.random() - 0.5) * 20;
    this.spin.z = (Math.random() - 0.5) * 20;
  }

  dropLoose(pos, vx = 0, vy = 2.2, vz = 0) {
    this.mode = 'loose';
    this.owner = null;
    this.pos.x = pos.x;
    this.pos.y = pos.y;
    this.pos.z = pos.z;
    this.vel.x = vx;
    this.vel.y = vy;
    this.vel.z = vz;
  }

  update(dt, callbacks = {}) {
    if (this.rimHitCooldown > 0) this.rimHitCooldown = Math.max(0, this.rimHitCooldown - dt);

    if (this.mode === 'held' || this.mode === 'dunk_attached') {
      return;
    }

    if (this.mode === 'pass') {
      this.passTimer += dt;
      const t = Math.min(1, this.passTimer / Math.max(0.05, this.passDuration));
      this.pos.x = this.passStart.x + (this.passTarget.x - this.passStart.x) * t;
      this.pos.z = this.passStart.z + (this.passTarget.z - this.passStart.z) * t;
      this.pos.y =
        this.passStart.y +
        (this.passTarget.y - this.passStart.y) * t +
        Math.sin(t * Math.PI) * 0.45;
      if (t >= 1) {
        this.setHeld(this.passReceiver);
        if (callbacks.onPassComplete) callbacks.onPassComplete(this.passReceiver);
      }
      return;
    }

    // Integrate ballistic motion ('shot' or 'loose')
    const prevY = this.pos.y;
    this.vel.y -= COURT.GRAVITY * dt;
    this.pos.x += this.vel.x * dt;
    this.pos.y += this.vel.y * dt;
    this.pos.z += this.vel.z * dt;

    // Backboard collision
    const bbMinX = -COURT.BACKBOARD_W * 0.5;
    const bbMaxX = COURT.BACKBOARD_W * 0.5;
    const bbMinY = COURT.BACKBOARD_Y - COURT.BACKBOARD_H * 0.5;
    const bbMaxY = COURT.BACKBOARD_Y + COURT.BACKBOARD_H * 0.5;
    if (
      this.pos.z - COURT.BALL_RADIUS < COURT.BACKBOARD_Z &&
      this.vel.z < 0 &&
      this.pos.x >= bbMinX &&
      this.pos.x <= bbMaxX &&
      this.pos.y >= bbMinY &&
      this.pos.y <= bbMaxY
    ) {
      this.pos.z = COURT.BACKBOARD_Z + COURT.BALL_RADIUS;
      this.vel.z = -this.vel.z * 0.58;
      this.vel.x *= 0.85;
      if (this.mode === 'shot') this.shotMeta.touchedBackboard = true;
      if (callbacks.onBackboardHit) callbacks.onBackboardHit(Math.abs(this.vel.z));
    }

    // Hoop scoring plane check (falling downward through rim cylinder)
    const rim = COURT.RIM_POS;
    const distFromRimCenter = Math.hypot(this.pos.x - rim.x, this.pos.z - rim.z);

    if (
      this.mode === 'shot' &&
      !this.shotMeta.scored &&
      prevY >= rim.y &&
      this.pos.y < rim.y &&
      this.vel.y < 0
    ) {
      if (this.shotMeta.willMake && distFromRimCenter < COURT.RIM_RADIUS * 1.15) {
        this.shotMeta.scored = true;
        // Soften descent right through the net
        this.vel.x *= 0.16;
        this.vel.z *= 0.16;
        this.vel.y = Math.max(-4.5, this.vel.y * 0.52);
        if (callbacks.onScore) callbacks.onScore(this.shotMeta);
      } else if (!this.shotMeta.isAirball && distFromRimCenter < COURT.RIM_RADIUS * 1.45) {
        // Missed rim clang bounce -> becomes live loose ball for rebound!
        this.shotMeta.touchedRim = true;
        this.rimHitCooldown = 0.25;
        const angle = Math.atan2(this.pos.z - rim.z, this.pos.x - rim.x);
        const kickAngle = angle + (Math.random() - 0.5) * 0.8;
        const speed = 2.6 + Math.random() * 2.2;
        this.vel.x = Math.cos(kickAngle) * speed;
        this.vel.z = Math.max(0.8, Math.sin(kickAngle) * speed + 1.4);
        this.vel.y = 3.2 + Math.random() * 1.9;
        this.pos.y = rim.y + 0.08;
        this.mode = 'loose';
        if (callbacks.onRimHit) callbacks.onRimHit(0.95);
        if (callbacks.onMiss) callbacks.onMiss(this.shotMeta);
      }
    }

    // Extra physical rim ring touch for grazing loose/missed balls
    if (
      this.rimHitCooldown <= 0 &&
      Math.abs(this.pos.y - rim.y) < COURT.BALL_RADIUS + 0.06 &&
      distFromRimCenter > COURT.RIM_RADIUS - 0.07 &&
      distFromRimCenter < COURT.RIM_RADIUS + COURT.BALL_RADIUS + 0.05 &&
      !this.shotMeta.scored
    ) {
      this.rimHitCooldown = 0.22;
      if (this.mode === 'shot') this.shotMeta.touchedRim = true;
      const nx = (this.pos.x - rim.x) / (distFromRimCenter || 1);
      const nz = (this.pos.z - rim.z) / (distFromRimCenter || 1);
      this.vel.x = nx * 2.5 + this.vel.x * 0.25;
      this.vel.z = nz * 2.5 + this.vel.z * 0.25;
      this.vel.y = Math.max(2.0, Math.abs(this.vel.y) * 0.48);
      if (callbacks.onRimHit) callbacks.onRimHit(0.65);
    }

    // Floor bounce
    if (this.pos.y <= COURT.BALL_RADIUS) {
      const impact = Math.abs(this.vel.y);
      this.pos.y = COURT.BALL_RADIUS;
      this.vel.y = impact > 0.65 ? impact * 0.68 : 0;
      this.vel.x *= 0.86;
      this.vel.z *= 0.86;

      if (this.mode === 'shot' && !this.shotMeta.scored) {
        const isAirball = !this.shotMeta.touchedRim && !this.shotMeta.touchedBackboard;
        this.shotMeta.isAirball = isAirball;
        this.mode = 'loose';
        if (callbacks.onMiss) callbacks.onMiss(this.shotMeta);
      }

      if (impact > 1.1 && callbacks.onFloorBounce) {
        callbacks.onFloorBounce(impact);
      }
    }

    // Fence / perimeter bounds keep ball playable inside court
    if (this.pos.x < COURT.MIN_X + COURT.BALL_RADIUS) {
      this.pos.x = COURT.MIN_X + COURT.BALL_RADIUS;
      this.vel.x = Math.abs(this.vel.x) * 0.65;
    } else if (this.pos.x > COURT.MAX_X - COURT.BALL_RADIUS) {
      this.pos.x = COURT.MAX_X - COURT.BALL_RADIUS;
      this.vel.x = -Math.abs(this.vel.x) * 0.65;
    }
    if (this.pos.z < COURT.MIN_Z + COURT.BALL_RADIUS) {
      this.pos.z = COURT.MIN_Z + COURT.BALL_RADIUS;
      this.vel.z = Math.abs(this.vel.z) * 0.65;
    } else if (this.pos.z > COURT.MAX_Z - COURT.BALL_RADIUS) {
      this.pos.z = COURT.MAX_Z - COURT.BALL_RADIUS;
      this.vel.z = -Math.abs(this.vel.z) * 0.65;
    }
  }
}
