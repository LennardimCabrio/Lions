// ============================================================================
// src/input.js — HTML5 Gamepad API (Xbox / PlayStation) + Keyboard Fallback
// ============================================================================

const DEADZONE = 0.15;

function applyRadialDeadzone(x, y, dz = DEADZONE) {
  const mag = Math.hypot(x, y);
  if (mag < dz) return { x: 0, y: 0, mag: 0 };
  const scaled = Math.min(1, (mag - dz) / (1 - dz));
  return { x: (x / mag) * scaled, y: (y / mag) * scaled, mag: scaled };
}

function detectGamepadKind(id = '') {
  if (/sony|playstation|dualsense|dualshock|054c/i.test(id)) return 'ps';
  return 'xbox';
}

export function getControlLabels(device, isOffense) {
  const isPS = device === 'ps';
  const isPad = device === 'xbox' || isPS;

  if (!isPad) {
    if (isOffense) {
      return [
        { key: 'WASD', label: 'Bewegen' },
        { key: 'Shift', label: 'Sprint / Dunk' },
        { key: 'E', label: 'Crossover' },
        { key: 'Q', label: 'Stepback' },
        { key: 'F', label: 'Spin / Fake' },
        { key: 'Space', label: 'Wurf (halten)' },
      ];
    }
    return [
      { key: 'WASD', label: 'Bewegen' },
      { key: 'Shift', label: 'Sprint' },
      { key: 'Q', label: 'Clamps Stance' },
      { key: 'F', label: 'Contest' },
      { key: 'E', label: 'Steal' },
      { key: 'Space', label: 'Block-Sprung' },
    ];
  }

  const btnX = isPS ? '□' : 'X';
  const btnY = isPS ? '△' : 'Y';
  const btnA = isPS ? '✕' : 'A';
  const rt = isPS ? 'R2' : 'RT';
  const lt = isPS ? 'L2' : 'LT';

  if (isOffense) {
    return [
      { key: 'LS', label: 'Bewegen' },
      { key: rt, label: 'Sprint / Dunk' },
      { key: 'RS', label: 'Pro-Stick Moves' },
      { key: btnX, label: 'Wurf / Tap Fake' },
      { key: btnA, label: 'Check / Aufstehen' },
    ];
  }
  return [
    { key: 'LS', label: 'Bewegen' },
    { key: lt, label: 'Clamps Stance' },
    { key: 'RS ↑', label: 'Contest' },
    { key: btnX, label: 'Steal' },
    { key: btnY, label: 'Block-Sprung' },
  ];
}

export class InputManager {
  constructor() {
    this.keys = new Set();
    this.justPressedKeys = new Set();
    this.justReleasedKeys = new Set();

    this.prevPadButtons = [];
    this.activeDevice = 'keyboard';
    this.controllerConnected = false;
    this.controllerName = '';
    this.gamepadIndex = null;

    this.shootHoldTime = 0;
    this.prevShootHeld = false;
    this.proGestureCooldown = 0;
    this.proArmed = true;
    this.navCooldown = 0;

    this.state = this._createEmptyState();

    this._onKeyDown = (e) => {
      const code = e.code;
      if (
        code === 'Space' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        if (document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }
      if (!this.keys.has(code)) {
        this.justPressedKeys.add(code);
      }
      this.keys.add(code);
      if (!this.controllerConnected || code.startsWith('Key') || code === 'Space' || code.startsWith('Shift')) {
        this.activeDevice = 'keyboard';
      }
    };

    this._onKeyUp = (e) => {
      this.keys.delete(e.code);
      this.justReleasedKeys.add(e.code);
    };

    this._onBlur = () => {
      this.keys.clear();
    };

    this._onPadConnected = (e) => {
      this.gamepadIndex = e.gamepad.index;
      this.controllerConnected = true;
      this.controllerName = e.gamepad.id || 'Controller';
      this.activeDevice = detectGamepadKind(e.gamepad.id);
    };

    this._onPadDisconnected = (e) => {
      if (e.gamepad.index === this.gamepadIndex) {
        this.gamepadIndex = null;
        this.controllerConnected = false;
        this.controllerName = '';
        this.activeDevice = 'keyboard';
        this.prevPadButtons = [];
      }
    };

    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    window.addEventListener('blur', this._onBlur);
    window.addEventListener('gamepadconnected', this._onPadConnected);
    window.addEventListener('gamepaddisconnected', this._onPadDisconnected);
  }

  destroy() {
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    window.removeEventListener('blur', this._onBlur);
    window.removeEventListener('gamepadconnected', this._onPadConnected);
    window.removeEventListener('gamepaddisconnected', this._onPadDisconnected);
  }

  _createEmptyState() {
    return {
      moveX: 0,
      moveZ: 0,
      proX: 0,
      proY: 0,
      proGesture: null,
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
      pauseJustPressed: false,
      muteJustPressed: false,
      navX: 0,
      navY: 0,
      uiConfirm: false,
      uiBack: false,
      tabPrev: false,
      tabNext: false,
      activeDevice: 'keyboard',
      controllerConnected: false,
      controllerName: '',
    };
  }

  _pollGamepad() {
    if (!navigator.getGamepads) return null;
    const pads = navigator.getGamepads();
    if (!pads) return null;

    let pad = null;
    if (this.gamepadIndex !== null && pads[this.gamepadIndex]) {
      pad = pads[this.gamepadIndex];
    } else {
      for (let i = 0; i < pads.length; i++) {
        if (pads[i] && pads[i].connected) {
          pad = pads[i];
          this.gamepadIndex = i;
          this.controllerConnected = true;
          this.controllerName = pad.id || 'Controller';
          break;
        }
      }
    }
    if (!pad || !pad.connected) {
      if (this.controllerConnected) {
        this.controllerConnected = false;
        this.controllerName = '';
        this.gamepadIndex = null;
      }
      return null;
    }
    return pad;
  }

  update(dt, isOffense = true) {
    const s = this._createEmptyState();
    const pad = this._pollGamepad();

    // Timers
    this.proGestureCooldown = Math.max(0, this.proGestureCooldown - dt);
    this.navCooldown = Math.max(0, this.navCooldown - dt);

    // Keyboard reading
    const k = (code) => this.keys.has(code);
    const kp = (code) => this.justPressedKeys.has(code);
    const inTextInput = document.activeElement?.tagName === 'INPUT';

    let kmx = 0;
    let kmz = 0;
    if (!inTextInput) {
      if (k('KeyA') || k('ArrowLeft')) kmx -= 1;
      if (k('KeyD') || k('ArrowRight')) kmx += 1;
      if (k('KeyW') || k('ArrowUp')) kmz -= 1;
      if (k('KeyS') || k('ArrowDown')) kmz += 1;
    }
    const kmag = Math.hypot(kmx, kmz);
    if (kmag > 1) {
      kmx /= kmag;
      kmz /= kmag;
    }

    let kSprint = !inTextInput && (k('ShiftLeft') || k('ShiftRight'));
    let kDefStance = !inTextInput && !isOffense && k('KeyQ');
    let kContest = !inTextInput && !isOffense && k('KeyF');
    let kShoot = !inTextInput && k('Space');
    let kBlock = !inTextInput && !isOffense && kp('Space');
    let kSteal = !inTextInput && !isOffense && kp('KeyE');
    let kCross = !inTextInput && isOffense && kp('KeyE');
    let kStepback = !inTextInput && isOffense && kp('KeyQ');
    let kSpin = !inTextInput && isOffense && kp('KeyF') && kmag > 0.25;
    let kPumpFake = !inTextInput && isOffense && kp('KeyF') && kmag <= 0.25;
    let kAction = !inTextInput && (kp('Enter') || kp('Space'));
    let kPause = kp('Escape') || (!inTextInput && kp('KeyP'));
    let kMute = !inTextInput && kp('KeyM');

    let kNavX = 0;
    let kNavY = 0;
    if (kp('ArrowLeft')) kNavX = -1;
    else if (kp('ArrowRight')) kNavX = 1;
    if (kp('ArrowUp')) kNavY = -1;
    else if (kp('ArrowDown')) kNavY = 1;

    // Gamepad reading
    let pmx = 0;
    let pmz = 0;
    let pProX = 0;
    let pProY = 0;
    let pSprint = false;
    let pDefStance = false;
    let pContest = false;
    let pShoot = false;
    let pActionJust = false;
    let pBlockJust = false;
    let pPauseJust = false;
    let pBackJust = false;
    let pTabPrev = false;
    let pTabNext = false;
    let pNavX = 0;
    let pNavY = 0;
    let pUsedThisFrame = false;

    if (pad) {
      const btnHeld = (idx) => {
        const b = pad.buttons[idx];
        return Boolean(b && (b.pressed || b.value > 0.35));
      };
      const btnVal = (idx) => (pad.buttons[idx] ? pad.buttons[idx].value : 0);
      const btnJust = (idx) => btnHeld(idx) && !this.prevPadButtons[idx];

      const left = applyRadialDeadzone(pad.axes[0] || 0, pad.axes[1] || 0, DEADZONE);
      const right = applyRadialDeadzone(pad.axes[2] || 0, pad.axes[3] || 0, DEADZONE);
      pmx = left.x;
      pmz = left.y;
      pProX = right.x;
      pProY = right.y;

      pSprint = btnVal(7) > 0.25 || btnHeld(7); // RT / R2
      pDefStance = btnVal(6) > 0.25 || btnHeld(6); // LT / L2
      pShoot = btnHeld(2); // X / Square
      pActionJust = btnJust(0); // A / Cross
      pBackJust = btnJust(1); // B / Circle
      pBlockJust = btnJust(3); // Y / Triangle
      pTabPrev = btnJust(4); // LB / L1
      pTabNext = btnJust(5); // RB / R1
      pPauseJust = btnJust(9); // Start / Options

      // Active contest on defense: Right stick pushed up or toward hoop
      pContest = !isOffense && pProY < -0.35;

      // D-pad & stick UI nav
      if (btnJust(14)) pNavX = -1;
      else if (btnJust(15)) pNavX = 1;
      if (btnJust(12)) pNavY = -1;
      else if (btnJust(13)) pNavY = 1;

      if (pNavX === 0 && pNavY === 0 && this.navCooldown <= 0) {
        if (Math.abs(pmx) > 0.65) {
          pNavX = pmx > 0 ? 1 : -1;
          this.navCooldown = 0.22;
        } else if (Math.abs(pmz) > 0.65) {
          pNavY = pmz > 0 ? 1 : -1;
          this.navCooldown = 0.22;
        }
      }

      // Detect active controller usage
      const anyBtn = pad.buttons.some((b) => b && (b.pressed || b.value > 0.3));
      if (anyBtn || left.mag > 0.1 || right.mag > 0.1) {
        pUsedThisFrame = true;
        this.activeDevice = detectGamepadKind(pad.id);
      }

      // Save previous button states
      this.prevPadButtons = pad.buttons.map((b) => Boolean(b && (b.pressed || b.value > 0.35)));
    }

    // Pro-Stick gesture detection (for offense)
    if (isOffense && pad) {
      const rMag = Math.hypot(pProX, pProY);
      if (rMag < 0.28) {
        this.proArmed = true;
      } else if (this.proArmed && this.proGestureCooldown <= 0 && rMag > 0.62) {
        this.proArmed = false;
        this.proGestureCooldown = 0.26;
        if (pProY < -0.68 && Math.abs(pProX) < 0.48) {
          s.proGesture = 'dunk_up';
          s.dunkStickJustPressed = true;
        } else if (pProY > 0.65 && Math.abs(pProX) < 0.5) {
          s.proGesture = 'stepback';
          s.stepbackJustPressed = true;
        } else if (Math.abs(pProX) > 0.65 && Math.abs(pProY) < 0.48) {
          s.proGesture = pProX < 0 ? 'cross_left' : 'cross_right';
          s.crossJustPressed = true;
        } else {
          // Diagonal / semi-circle → Spin Move / Behind-the-back
          s.proGesture = 'spin';
          s.spinJustPressed = true;
        }
      }
    }

    // Merge movement (prefer whichever has larger magnitude)
    if (Math.hypot(pmx, pmz) >= Math.hypot(kmx, kmz)) {
      s.moveX = pmx;
      s.moveZ = pmz;
    } else {
      s.moveX = kmx;
      s.moveZ = kmz;
    }

    s.proX = pProX;
    s.proY = pProY;
    s.sprint = pSprint || kSprint;
    s.defStance = pDefStance || kDefStance;
    s.contest = pContest || kContest;

    // Shoot / Steal mapping
    const combinedShoot = isOffense ? pShoot || kShoot : false;
    s.shoot = combinedShoot;
    s.shootJustPressed = combinedShoot && !this.prevShootHeld;
    s.shootJustReleased = !combinedShoot && this.prevShootHeld;

    if (combinedShoot) {
      this.shootHoldTime += dt;
    } else if (s.shootJustReleased) {
      // Keep final hold time for release check this frame
    } else {
      this.shootHoldTime = 0;
    }
    s.shootHoldTime = this.shootHoldTime;
    this.prevShootHeld = combinedShoot;

    if (!isOffense) {
      const pStealJust = Boolean(pad && pShoot && !this._prevDefenseShoot);
      s.stealJustPressed = pStealJust || kSteal;
      this._prevDefenseShoot = pShoot;
    } else {
      this._prevDefenseShoot = false;
    }

    s.crossJustPressed = s.crossJustPressed || kCross;
    s.stepbackJustPressed = s.stepbackJustPressed || kStepback;
    s.spinJustPressed = s.spinJustPressed || kSpin;
    s.pumpFakeJustPressed = kPumpFake;
    s.actionJustPressed = pActionJust || kAction;
    s.blockJustPressed = pBlockJust || kBlock;
    s.pauseJustPressed = pPauseJust || kPause;
    s.muteJustPressed = kMute;

    s.navX = pNavX || kNavX;
    s.navY = pNavY || kNavY;
    s.uiConfirm = pActionJust || kp('Enter');
    s.uiBack = pBackJust || kp('Escape');
    s.tabPrev = pTabPrev || (!inTextInput && kp('KeyQ'));
    s.tabNext = pTabNext || (!inTextInput && kp('KeyE'));

    if (!pUsedThisFrame && this.justPressedKeys.size > 0 && !this.controllerConnected) {
      this.activeDevice = 'keyboard';
    }

    s.activeDevice = this.activeDevice;
    s.controllerConnected = this.controllerConnected;
    s.controllerName = this.controllerName;

    this.state = s;
    this.justPressedKeys.clear();
    this.justReleasedKeys.clear();
    return s;
  }

  getState() {
    return this.state;
  }
}
