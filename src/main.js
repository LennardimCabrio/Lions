// ============================================================================
// src/main.js — Game Loop (dt <= 0.05), State Machine & Module Orchestrator
// ============================================================================

import { AudioEngine } from './audio.js';
import { InputManager } from './input.js';
import {
  loadCustomization,
  saveCustomization,
  randomizeProfile,
  resolveBotProfile,
} from './customization.js';
import { COURT, BallPhysics, isBehindThreePointLine } from './physics.js';
import {
  BALANCE_CONFIG,
  createPlayerEntity,
  updateEntityTimers,
  updateMovement,
  faceTarget,
  tryDribbleMove,
  startPumpFake,
  startJumpShot,
  releaseJumpShot,
  addTakeover,
} from './moves.js';
import { canTriggerDunk, startDunk, updateDunk } from './dunks.js';
import {
  computeContest,
  applyClampsBodyUp,
  tryBlockJump,
  updateBlockJump,
  checkBlockHitbox,
  trySteal,
  checkReboundCapture,
} from './defense.js';
import { StreetballAI } from './ai.js';
import { StreetballRenderer } from './renderer.js';
import { HUDManager } from './hud.js';

const SHOT_CLOCK_SECONDS = 14.0;

class StreetballGame {
  constructor() {
    this.audio = new AudioEngine();
    this.input = new InputManager();
    this.customization = loadCustomization();
    this.config = {
      targetScore: 11,
      winBy2: true,
      difficulty: 'street',
    };

    this.container = document.getElementById('game-container');
    this.renderer = new StreetballRenderer(this.container);
    this.physics = new BallPhysics();
    this.ai = new StreetballAI(this.config.difficulty);

    this.state = 'MENU'; // MENU | LOCKER_ROOM | CHECK_BALL | PLAYING | DUNK_SEQUENCE | SCORE_CELEBRATION | PAUSED | GAME_OVER
    this.prevActiveState = 'PLAYING';
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.timeScale = 1.0;

    this.playerScore = 0;
    this.botScore = 0;
    this.shotClock = SHOT_CLOCK_SECONDS;
    this.possession = 'player';
    this.checkBallTimer = 0;
    this.celebrationTimer = 0;
    this.lastScorer = null;

    this.player = null;
    this.bot = null;

    this.hud = new HUDManager({
      onToggleMute: () => {
        const muted = this.audio.toggleMute();
        this.hud.setMuteUI(muted);
      },
      onTogglePause: () => this.togglePause(),
      onStartMatch: () => this.startMatch(),
      onOpenLocker: () => this.openLockerRoom(),
      onBackToMenu: () => this.goToMenu(),
      onResume: () => this.resumeMatch(),
      onConfigChange: (partial) => {
        Object.assign(this.config, partial);
        if (partial.difficulty) this.ai.setDifficulty(partial.difficulty);
        this.audio.unlock();
        this.audio.playUiClick();
      },
      onLockerTabChange: (tab) => {
        this.audio.unlock();
        this.audio.playUiClick();
        this._renderLocker(tab);
      },
      onRandomize: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        this.customization.player = randomizeProfile(this.customization.player);
        this._syncVisuals();
        this._renderLocker(this.hud.activeLockerTab);
      },
      onSaveLocker: () => {
        this.audio.unlock();
        this.audio.playUiClick();
        saveCustomization(this.customization);
      },
      onPreviewGreenFX: () => {
        this.audio.unlock();
        this.audio.playGreenRelease();
        this.renderer.spawnGreenFX(this.player.pos, this.customization.player.greenFx);
      },
    });

    this.hud.setMuteUI(this.audio.isMuted());
    this._setupEntities();
    this._bindGlobalGestures();
    this.goToMenu();

    this.lastTime = performance.now();
    this._loop = (now) => this.tick(now);
    requestAnimationFrame(this._loop);
  }

  _bindGlobalGestures() {
    const unlock = () => this.audio.unlock();
    window.addEventListener('pointerdown', unlock, { passive: true });
    window.addEventListener('keydown', unlock, { passive: true });

    // Locker Room mouse-drag turntable rotation
    let dragging = false;
    let lastX = 0;
    this.container.addEventListener('pointerdown', (e) => {
      if (this.state !== 'LOCKER_ROOM') return;
      dragging = true;
      lastX = e.clientX;
    });
    window.addEventListener('pointermove', (e) => {
      if (!dragging || this.state !== 'LOCKER_ROOM') return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      this.renderer.rotateLockerPreview(-dx * 0.011);
    });
    window.addEventListener('pointerup', () => {
      dragging = false;
    });
  }

  _setupEntities() {
    const botProfile = resolveBotProfile(this.customization.player, this.customization.botPreset);
    this.player = createPlayerEntity('player', false, this.customization.player);
    this.bot = createPlayerEntity('bot', true, botProfile);
    this.renderer.ensureRigs(this.player.profile, this.bot.profile);
  }

  _syncVisuals() {
    const botProfile = resolveBotProfile(this.customization.player, this.customization.botPreset);
    this.player.profile = this.customization.player;
    this.bot.profile = botProfile;
    this.renderer.ensureRigs(this.player.profile, this.bot.profile);
    saveCustomization(this.customization);
  }

  _renderLocker(tab = 'look') {
    this.hud.renderLockerTab(tab, this.customization, () => this._syncVisuals());
  }

  goToMenu() {
    this.state = 'MENU';
    this.timeScale = 1.0;
    this.renderer.setMode('menu');
    this.renderer.setClearZoneActive(false);
    this.hud.setScreen('MENU');
    this.player.pos = { x: -1.4, y: 0, z: 0.4 };
    this.bot.pos = { x: 1.4, y: 0, z: -0.9 };
    this.player.facing = Math.PI;
    this.bot.facing = 0.2;
    this.physics.setHeld('player');
  }

  openLockerRoom() {
    this.audio.unlock();
    this.audio.playUiClick();
    this.state = 'LOCKER_ROOM';
    this.timeScale = 1.0;
    this.renderer.setMode('locker');
    this.renderer.setClearZoneActive(false);
    this.player.pos = { x: 0, y: 0, z: 0.8 };
    this.player.vel = { x: 0, y: 0, z: 0 };
    this.player.facing = 0;
    this.player.state = 'idle';
    this.player.missingShoeTimer = 0;
    this.bot.pos = { x: 20, y: 0, z: 20 }; // hide bot off-stage in preview
    this.physics.setHeld('player');
    this.hud.setScreen('LOCKER_ROOM');
    this._renderLocker(this.hud.activeLockerTab || 'look');
  }

  startMatch() {
    this.audio.unlock();
    this.audio.playUiClick();
    this._setupEntities();
    this.ai.setDifficulty(this.config.difficulty);
    this.ai.reset();

    this.playerScore = 0;
    this.botScore = 0;
    this.shotClock = SHOT_CLOCK_SECONDS;
    this.possession = 'player';
    this.hitstopTimer = 0;
    this.slowMoTimer = 0;
    this.timeScale = 1.0;
    this.renderer.setMode('play');
    this.hud.setMatchMeta(this.player.profile, this.bot.profile, this.config);
    this._setupCheckBall('player');
  }

  togglePause() {
    if (this.state === 'PAUSED') {
      this.resumeMatch();
    } else if (['CHECK_BALL', 'PLAYING', 'DUNK_SEQUENCE', 'SCORE_CELEBRATION'].includes(this.state)) {
      this.prevActiveState = this.state;
      this.state = 'PAUSED';
      this.hud.setScreen('PAUSED');
      this.audio.playUiClick();
    }
  }

  resumeMatch() {
    if (this.state !== 'PAUSED') return;
    this.state = this.prevActiveState;
    this.hud.setScreen(this.state);
    this.audio.playUiClick();
  }

  _setupCheckBall(offenseId) {
    this.possession = offenseId;
    this.shotClock = SHOT_CLOCK_SECONDS;
    this.physics.needsClear = false;
    this.physics.clearBy = null;
    this.renderer.setClearZoneActive(false);

    const off = offenseId === 'player' ? this.player : this.bot;
    const def = offenseId === 'player' ? this.bot : this.player;

    off.pos = { x: COURT.CHECK_OFFENSE_POS.x, y: 0, z: COURT.CHECK_OFFENSE_POS.z };
    off.vel = { x: 0, y: 0, z: 0 };
    off.facing = Math.PI;
    off.state = 'idle';
    off.stateTimer = 0;
    off.balance = 100;
    off.stamina = Math.max(off.stamina, 85);
    off.blockState.active = false;
    off.shotState.active = false;
    off.dunkState.active = false;
    off.missingShoeTimer = 0;

    def.pos = { x: COURT.CHECK_DEFENSE_POS.x, y: 0, z: COURT.CHECK_DEFENSE_POS.z };
    def.vel = { x: 0, y: 0, z: 0 };
    def.facing = 0;
    def.state = 'idle';
    def.stateTimer = 0;
    def.balance = 100;
    def.stamina = Math.max(def.stamina, 85);
    def.blockState.active = false;
    def.shotState.active = false;
    def.dunkState.active = false;
    def.missingShoeTimer = 0;

    // Brief fluid check-ball handoff from defender to offense
    this.physics.setHeld(def.id);
    this.checkBallTimer = 0.85;
    this.state = 'CHECK_BALL';
    this.hud.setScreen('CHECK_BALL');
  }

  _confirmCheckBall() {
    const off = this.possession === 'player' ? this.player : this.bot;
    const def = this.possession === 'player' ? this.bot : this.player;
    this.physics.launchPass(
      { x: def.pos.x, y: 1.35, z: def.pos.z },
      { x: off.pos.x, y: 1.3, z: off.pos.z },
      off.id,
      0.28
    );
    this.audio.playCheckBall();
    this.state = 'PLAYING';
    this.hud.setScreen('PLAYING');
  }

  _checkWinCondition() {
    const target = this.config.targetScore;
    const diff = Math.abs(this.playerScore - this.botScore);
    const minLead = this.config.winBy2 ? 2 : 1;
    if (this.playerScore >= target && diff >= minLead) return 'player';
    if (this.botScore >= target && diff >= minLead) return 'bot';
    return null;
  }

  _handleScore(shooterId, isThree, isGreen, isDunk, labelOverride = null) {
    const pts = isThree ? 3 : 2;
    const scorer = shooterId === 'player' ? this.player : this.bot;
    const other = shooterId === 'player' ? this.bot : this.player;

    if (shooterId === 'player') this.playerScore += pts;
    else this.botScore += pts;

    scorer.stats.points += pts;
    scorer.stats.fgm += 1;
    if (isThree) scorer.stats.tpm += 1;
    scorer.streak += 1;
    other.streak = 0;

    const takeoverGain = isGreen ? 32 : isThree ? 22 : 15;
    const activated = addTakeover(scorer, takeoverGain);

    // Floating +2 / +3 popup over rim
    const rimScreen = this.renderer.projectToScreen({ x: COURT.RIM_POS.x, y: COURT.RIM_POS.y + 0.5, z: COURT.RIM_POS.z });
    this.hud.spawnFloatingPopup(`+${pts}`, rimScreen, isThree ? 'three' : '');

    if (isDunk) {
      this.renderer.triggerRimSlam(1.3);
      this.renderer.spawnShockwave({ x: COURT.RIM_POS.x, z: COURT.RIM_POS.z + 0.5 }, 0xff9e2c, 4.8);
    } else if (isGreen) {
      this.audio.playSwish();
      this.renderer.triggerNetSwish();
      this.renderer.spawnGreenFX(scorer.pos, scorer.profile.greenFx);
    } else {
      this.audio.playSwish();
      this.renderer.triggerNetSwish();
    }

    if (activated) {
      this.hud.showEventBanner(
        scorer.isBot ? 'BOT TAKEOVER!' : 'TAKEOVER AKTIV!',
        'MAX BOOST & AURA',
        scorer.isBot ? 'teal' : 'amber',
        1.7
      );
    } else if (scorer.streak === 3) {
      this.hud.showEventBanner('ON FIRE!', '3 IN FOLGE!', 'amber', 1.45);
    } else if (labelOverride) {
      this.hud.showEventBanner(labelOverride, '', 'amber', 1.5);
    }

    const winner = this._checkWinCondition();
    this.lastScorer = shooterId;
    if (winner) {
      this.celebrationTimer = 1.6;
      this.state = 'SCORE_CELEBRATION';
      this.pendingWinner = winner;
    } else {
      // Winner keeps ball? Classic streetball make-it-take-it OR alternating? Make-it-take-it feels awesome!
      this.celebrationTimer = 1.25;
      this.state = 'SCORE_CELEBRATION';
      this.pendingWinner = null;
    }
  }

  _handleTurnover(newPossessionId, bannerText, subText = '', tone = 'amber') {
    this.hud.showEventBanner(bannerText, subText, tone, 1.45);
    this.hud.flashScreen('rgba(255, 66, 66, 0.28)', 0.22);
    this.audio.playBuzzer();
    this._setupCheckBall(newPossessionId);
  }

  _updateActorInput(entity, opp, inp, dt, isOffense) {
    updateEntityTimers(entity, dt);
    updateBlockJump(entity, dt);

    // Quick getup on A / Space when staggered/anklebroken
    if (
      ['anklebroken', 'posterized', 'staggered'].includes(entity.state) &&
      (inp.actionJustPressed || inp.blockJustPressed)
    ) {
      entity.stateTimer = Math.max(0, entity.stateTimer - 0.14);
    }

    entity.isContesting = !isOffense && Boolean(inp.contest);

    // Movement with momentum
    updateMovement(entity, inp.moveX, inp.moveZ, inp.sprint, inp.defStance, dt, this.audio, isOffense);

    if (!isOffense) {
      faceTarget(entity, opp.pos.x, opp.pos.z, dt, entity.isClampsActive ? 16 : 9);

      if (inp.blockJustPressed) {
        tryBlockJump(entity, this.audio);
      }
      if (inp.stealJustPressed) {
        trySteal(entity, opp, this.physics, this.audio, {
          onSteal: ({ defender, offense, takeoverActivated }) => {
            this.physics.setHeld(defender.id);
            this.shotClock = SHOT_CLOCK_SECONDS;
            const behind3 = isBehindThreePointLine(defender.pos.x, defender.pos.z);
            this.physics.needsClear = !behind3;
            this.physics.clearBy = behind3 ? null : defender.id;
            this.renderer.setClearZoneActive(!behind3);
            this.possession = defender.id;
            this.hud.showEventBanner('STEAL!', defender.isBot ? 'PASS AUF!' : 'EINGESACKT!', 'teal', 1.25);
            this.renderer.triggerShake(0.18, 0.18);
            if (takeoverActivated && !defender.isBot) {
              this.hud.showEventBanner('TAKEOVER AKTIV!', 'MAX BOOST', 'amber', 1.6);
            }
          },
          onStealMiss: () => {
            this.renderer.spawnParticles({ x: entity.pos.x, y: 0.25, z: entity.pos.z }, 5, 0xd8c3a5, 2.2, 0.08, 0.35);
          },
        });
      }

      // Check 3D block hitbox every frame defender is airborne
      if (entity.blockState.active) {
        const handR = this.renderer.getHandWorldPos(entity.isBot, 'right');
        const handL = this.renderer.getHandWorldPos(entity.isBot, 'left');
        const hitR = checkBlockHitbox(entity, handR, opp, this.physics, this.audio, {
          onBlock: (info) => this._onBlockSuccess(info),
        });
        if (!hitR) {
          checkBlockHitbox(entity, handL, opp, this.physics, this.audio, {
            onBlock: (info) => this._onBlockSuccess(info),
          });
        }
      }
      return;
    }

    // ---------------- OFFENSE ACTIONS ----------------
    if (entity.state === 'dunking') {
      updateDunk(entity, opp, this.physics, dt, this.audio, {
        onDunkApex: ({ offense }) => {
          this.slowMoTimer = 0.22;
          this.renderer.triggerCinematic(offense.pos, { x: 2.3, y: 1.0, z: 3.1 }, 0.65);
        },
        onDunkSlam: ({ offense, posterized, label }) => {
          this.hitstopTimer = 0.065;
          this.renderer.triggerShake(posterized ? 0.52 : 0.32, 0.32);
          this.renderer.triggerRimSlam(posterized ? 1.5 : 1.15);
          this.renderer.spawnParticles({ x: COURT.RIM_POS.x, y: COURT.RIM_POS.y, z: COURT.RIM_POS.z }, 16, 0xffd166, 4.8, 0.12, 0.55);
          if (posterized) {
            this.hud.flashScreen('rgba(255, 158, 44, 0.34)', 0.24);
            this.hud.showEventBanner('POSTERIZED!', 'BODENKONTAKT!', 'danger', 1.85);
          } else {
            this.hud.showEventBanner(label, '', 'amber', 1.45);
          }
          this._handleScore(offense.id, false, false, true);
        },
        onDunkEnd: () => {
          if (this.state === 'DUNK_SEQUENCE') this.state = 'SCORE_CELEBRATION';
        },
      });
      return;
    }

    // If holding ball and shooting
    if (entity.shotState.active) {
      entity.shotState.holdTime += dt;
      // Auto-release if held way too long
      const tooLong = entity.shotState.holdTime > entity.shotState.idealTime * 1.42;
      if (inp.shootJustReleased || tooLong) {
        if (!entity.isBot && entity.shotState.holdTime < BALANCE_CONFIG.PUMP_FAKE_THRESHOLD && !tooLong) {
          // Short tap → Pump Fake!
          entity.shotState.active = false;
          startPumpFake(entity, this.audio);
        } else {
          this._releaseShot(entity);
        }
      }
      return;
    }

    // Clear check: as soon as ball carrier steps behind 3PT arc, clear is satisfied!
    if (this.physics.needsClear && this.physics.clearBy === entity.id) {
      if (isBehindThreePointLine(entity.pos.x, entity.pos.z)) {
        this.physics.needsClear = false;
        this.physics.clearBy = null;
        this.renderer.setClearZoneActive(false);
        this.audio.playCheckBall();
      }
    }

    // Dribble moves (Pro-Stick or keyboard)
    const moveCallbacks = {
      onDribbleMove: (off) => {
        this.renderer.spawnParticles({ x: off.pos.x, y: 0.1, z: off.pos.z }, 5, 0xdccbb5, 2.0, 0.09, 0.35, 3.0);
      },
      onAnklebreaker: ({ offense, defense, line, lostShoe, takeoverActivated }) => {
        this.slowMoTimer = 0.35;
        this.renderer.triggerShake(0.32, 0.32);
        this.renderer.triggerCinematic(defense.pos, { x: -2.4, y: 1.25, z: 3.1 }, 0.78);
        this.renderer.spawnParticles({ x: defense.pos.x, y: 0.25, z: defense.pos.z }, 16, 0xe8d9c5, 4.2, 0.13, 0.75, 5.0);
        if (lostShoe) {
          this.renderer.spawnFlyingShoe(defense.pos, defense.profile.shoeColor);
        }
        this.hud.flashScreen('rgba(255, 209, 102, 0.26)', 0.2);
        this.hud.showEventBanner(
          line,
          lostShoe ? 'SNEAKER VERLOREN!' : 'KNÖCHEL WEG!',
          offense.isBot ? 'danger' : 'green',
          1.75
        );
        if (takeoverActivated && !offense.isBot) {
          this.hud.spawnFloatingPopup('TAKEOVER!', this.renderer.projectToScreen({ x: offense.pos.x, y: 2.6, z: offense.pos.z }), 'meme');
        }
      },
    };

    if (inp.crossJustPressed) {
      tryDribbleMove(entity, opp, 'crossover', inp.moveX, this.audio, moveCallbacks);
    } else if (inp.stepbackJustPressed) {
      tryDribbleMove(entity, opp, 'stepback', inp.moveX, this.audio, moveCallbacks);
    } else if (inp.spinJustPressed) {
      tryDribbleMove(entity, opp, 'spin', inp.moveX, this.audio, moveCallbacks);
    } else if (inp.pumpFakeJustPressed) {
      startPumpFake(entity, this.audio);
    }

    // Dunk trigger (Sprint + Shoot OR Pro-Stick Up in the paint)
    if (
      (inp.dunkStickJustPressed || (inp.shootJustPressed && inp.sprint)) &&
      canTriggerDunk(entity, this.physics)
    ) {
      this.state = 'DUNK_SEQUENCE';
      startDunk(entity, opp, this.physics, this.audio);
      return;
    }

    // Jump Shot trigger
    if (inp.shootJustPressed && !['dunking', 'staggered', 'anklebroken', 'posterized'].includes(entity.state)) {
      const contest = computeContest(entity, opp);
      const isThree = isBehindThreePointLine(entity.pos.x, entity.pos.z);
      startJumpShot(entity, contest.pct, isThree);
    }
  }

  _releaseShot(shooter) {
    releaseJumpShot(shooter, this.physics, this.audio, {
      onShotReleased: ({ isGreen, timingLabel, timingTone, contestPct, memeLine, unclearViolation }) => {
        if (unclearViolation) {
          this.hud.showShotFeedback('NICHT GECLEART!', 'bad', contestPct);
        } else if (!shooter.isBot) {
          this.hud.showShotFeedback(timingLabel, timingTone, contestPct);
          if (isGreen && memeLine) {
            const p = this.renderer.projectToScreen({ x: shooter.pos.x, y: 2.8, z: shooter.pos.z });
            this.hud.spawnFloatingPopup(memeLine, p, 'meme');
          }
        }
      },
    });
  }

  _onBlockSuccess({ defender, line, takeoverActivated }) {
    this.hitstopTimer = 0.095;
    this.renderer.triggerShake(0.45, 0.3);
    this.renderer.spawnParticles(this.physics.pos, 16, 0xffd166, 5.2, 0.12, 0.55);
    this.hud.flashScreen('rgba(36, 196, 181, 0.28)', 0.2);
    this.hud.showEventBanner(line, defender.isBot ? 'BOT BLOCK!' : 'MONSTER BLOCK!', 'teal', 1.65);
    if (takeoverActivated && !defender.isBot) {
      this.hud.showEventBanner('TAKEOVER AKTIV!', 'MAX BOOST', 'amber', 1.6);
    }
    this.state = 'PLAYING';
  }

  tick(now) {
    const rawDt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;

    // Input polling (always responsive even during hitstop/pause)
    const playerIsOffense = this.physics.owner === 'player' || this.player.state === 'dunking' || (this.state === 'CHECK_BALL' && this.possession === 'player');
    const inp = this.input.update(rawDt, playerIsOffense);

    if (inp.muteJustPressed) {
      const muted = this.audio.toggleMute();
      this.hud.setMuteUI(muted);
    }
    if (inp.pauseJustPressed && this.state !== 'MENU' && this.state !== 'LOCKER_ROOM' && this.state !== 'GAME_OVER') {
      this.togglePause();
    }

    this.hud.updateControllerStatus(inp);

    // Handle Menu / Locker / Pause / Game Over states
    if (this.state === 'MENU' || this.state === 'PAUSED' || this.state === 'GAME_OVER') {
      this.hud.handleMenuControllerNav(inp);
      this.renderer.render(rawDt, this.player, this.bot, this.physics);
      requestAnimationFrame(this._loop);
      return;
    }

    if (this.state === 'LOCKER_ROOM') {
      if (Math.abs(inp.proX) > 0.12) {
        this.renderer.rotateLockerPreview(inp.proX * rawDt * 2.8);
      } else {
        this.renderer.rotateLockerPreview(rawDt * 0.22);
      }
      if (inp.tabPrev) this._renderLocker(this.hud.cycleLockerTab(-1));
      if (inp.tabNext) this._renderLocker(this.hud.cycleLockerTab(1));
      if (inp.uiBack) {
        saveCustomization(this.customization);
        this.goToMenu();
      }
      this.renderer.render(rawDt, this.player, this.bot, this.physics);
      requestAnimationFrame(this._loop);
      return;
    }

    // Hitstop freeze frame for juicy blocks & slams
    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - rawDt);
      this.renderer.render(0, this.player, this.bot, this.physics);
      requestAnimationFrame(this._loop);
      return;
    }

    // Slow-Mo time dilation for Anklebreakers & Dunk Apex
    if (this.slowMoTimer > 0) {
      this.slowMoTimer = Math.max(0, this.slowMoTimer - rawDt);
      this.timeScale = 0.34;
    } else {
      this.timeScale += (1.0 - this.timeScale) * Math.min(1, rawDt * 9);
    }
    const dt = rawDt * this.timeScale;

    // Active Match State Machine
    if (this.state === 'CHECK_BALL') {
      this.checkBallTimer -= rawDt;
      if (inp.actionJustPressed || inp.shootJustPressed || this.checkBallTimer <= 0) {
        this._confirmCheckBall();
      }
    } else if (this.state === 'SCORE_CELEBRATION') {
      this.celebrationTimer -= rawDt;
      this.physics.update(dt, {
        onFloorBounce: (sp) => this.audio.playDribble(sp * 0.12),
      });
      if (this.celebrationTimer <= 0) {
        if (this.pendingWinner) {
          this.state = 'GAME_OVER';
          this.hud.setScreen('GAME_OVER');
          this.hud.showGameOver(this.pendingWinner, this.playerScore, this.botScore, this.player, this.bot);
          this.renderer.render(dt, this.player, this.bot, this.physics);
          requestAnimationFrame(this._loop);
          return;
        }
        // Make-it-take-it keeps game flowing fast!
        this._setupCheckBall(this.lastScorer || 'player');
      }
    } else if (this.state === 'PLAYING' || this.state === 'DUNK_SEQUENCE') {
      // Shot Clock countdown (paused only mid-air on dunk or flying shot)
      if (this.physics.mode === 'held') {
        this.shotClock = Math.max(0, this.shotClock - dt);
        if (this.shotClock <= 0) {
          const next = this.possession === 'player' ? 'bot' : 'player';
          this._handleTurnover(next, 'SHOT CLOCK!', '14 SEKUNDEN ABGELAUFEN', 'danger');
        }
      }

      const botInp = this.ai.update(dt, this.bot, this.player, this.physics, this.state);
      const isPOff = this.physics.owner === 'player' || this.player.state === 'dunking';
      const isBOff = this.physics.owner === 'bot' || this.bot.state === 'dunking';

      this._updateActorInput(this.player, this.bot, inp, dt, isPOff);
      this._updateActorInput(this.bot, this.player, botInp, dt, isBOff);

      // Clamps body-up resistance
      if (isPOff) applyClampsBodyUp(this.player, this.bot, dt);
      if (isBOff) applyClampsBodyUp(this.bot, this.player, dt);

      // Update Ball Physics
      this.physics.update(dt, {
        onBackboardHit: () => this.audio.playBackboardThud(),
        onRimHit: (impact) => {
          this.audio.playRimClang(impact);
          this.renderer.triggerRimSlam(impact * 0.45);
          this.shotClock = SHOT_CLOCK_SECONDS; // Reset shot clock on rim touch!
        },
        onFloorBounce: (speed) => this.audio.playDribble(speed * 0.14),
        onScore: (meta) => {
          this._handleScore(meta.shooterId, meta.isThree, meta.isGreen, meta.isDunk);
        },
        onMiss: (meta) => {
          if (meta.unclearViolation) {
            const next = meta.shooterId === 'player' ? 'bot' : 'player';
            this._handleTurnover(next, 'NICHT GECLEART!', 'ERST HINTER DIE 3ER-LINIE', 'danger');
          } else if (meta.isAirball) {
            this.audio.playAirball();
            this.hud.showEventBanner('AIRBALL!', 'DANEBEN IST AUCH VORBEI', 'danger', 1.45);
          }
        },
      });

      // Fair timing-based Rebounds for loose balls
      checkReboundCapture(this.player, this.bot, this.physics, this.audio, {
        onRebound: ({ winner }) => {
          this.possession = winner.id;
          this.shotClock = SHOT_CLOCK_SECONDS;
          const behind3 = isBehindThreePointLine(winner.pos.x, winner.pos.z);
          this.physics.needsClear = !behind3;
          this.physics.clearBy = behind3 ? null : winner.id;
          this.renderer.setClearZoneActive(!behind3);
        },
      });
    }

    // Render 3D scene & update HUD
    this.renderer.render(dt, this.player, this.bot, this.physics);

    if (this.player.shotState.active) {
      const contest = computeContest(this.player, this.bot);
      const sp = this.renderer.projectToScreen({ x: this.player.pos.x, y: this.player.pos.y + 2.15, z: this.player.pos.z });
      this.hud.updateShotMeter(this.player, sp, contest);
    } else if (this.bot.shotState.active) {
      const contest = computeContest(this.bot, this.player);
      const sp = this.renderer.projectToScreen({ x: this.bot.pos.x, y: this.bot.pos.y + 2.15, z: this.bot.pos.z });
      this.hud.updateShotMeter(this.bot, sp, contest);
    } else {
      this.hud.hideShotMeter();
    }

    this.hud.updateControlsBar(inp.activeDevice, this.possession === 'player');
    this.hud.updateMatchHUD(
      rawDt,
      this.player,
      this.bot,
      this.playerScore,
      this.botScore,
      this.shotClock,
      this.possession,
      this.physics.needsClear && this.physics.clearBy === 'player',
      this.state === 'CHECK_BALL',
      inp.activeDevice
    );

    requestAnimationFrame(this._loop);
  }
}

window.addEventListener('DOMContentLoaded', () => {
  new StreetballGame();
});
