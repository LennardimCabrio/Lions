// ============================================================================
// src/hud.js — Animated Scoreboard, Shot Meter, Locker Room & Match Stats UI
// ============================================================================

import { BOT_PRESETS, OPTIONS } from './customization.js';
import { getControlLabels } from './input.js';

export class HUDManager {
  constructor(handlers = {}) {
    this.handlers = handlers;

    // Cache DOM refs
    this.el = {
      hudLayer: document.getElementById('hud-layer'),
      menuScreen: document.getElementById('menu-screen'),
      lockerScreen: document.getElementById('locker-screen'),
      pauseScreen: document.getElementById('pause-screen'),
      gameoverScreen: document.getElementById('gameover-screen'),
      screenFlash: document.getElementById('screen-flash'),

      btnMute: document.getElementById('btn-mute'),
      muteIcon: document.getElementById('mute-icon'),
      muteLabel: document.getElementById('mute-label'),
      btnPause: document.getElementById('btn-pause'),

      scorePlayer: document.getElementById('score-player'),
      scoreBot: document.getElementById('score-bot'),
      namePlayer: document.getElementById('name-player'),
      nameBot: document.getElementById('name-bot'),
      diffBotTag: document.getElementById('diff-bot-tag'),
      swatchPlayer: document.getElementById('swatch-player'),
      swatchBot: document.getElementById('swatch-bot'),
      sidePlayer: document.getElementById('score-side-player'),
      sideBot: document.getElementById('score-side-bot'),
      possPlayer: document.getElementById('poss-player'),
      possBot: document.getElementById('poss-bot'),
      firePlayer: document.getElementById('fire-player'),
      fireBot: document.getElementById('fire-bot'),

      targetBadge: document.getElementById('target-badge'),
      matchModeSub: document.getElementById('match-mode-sub'),
      shotClockBox: document.getElementById('shot-clock-box'),
      shotClock: document.getElementById('shot-clock'),
      clearBanner: document.getElementById('clear-banner'),

      takeoverPlayerFill: document.getElementById('takeover-player-fill'),
      takeoverPlayerLabel: document.getElementById('takeover-player-label'),
      takeoverBotFill: document.getElementById('takeover-bot-fill'),
      takeoverBotLabel: document.getElementById('takeover-bot-label'),

      eventBanner: document.getElementById('event-banner'),
      eventBannerText: document.getElementById('event-banner-text'),
      eventBannerSub: document.getElementById('event-banner-sub'),

      checkBallBanner: document.getElementById('check-ball-banner'),
      cbHint: document.getElementById('cb-hint'),

      shotMeterWrap: document.getElementById('shot-meter-wrap'),
      meterFillArc: document.getElementById('meter-fill-arc'),
      meterGreenArc: document.getElementById('meter-green-arc'),
      meterTick: document.getElementById('meter-tick'),
      meterDot: document.getElementById('meter-dot'),
      shotContestInline: document.getElementById('shot-contest-inline'),

      shotFeedback: document.getElementById('shot-feedback'),
      contestBadge: document.getElementById('contest-badge'),
      floatingPopups: document.getElementById('floating-popups'),

      ctrlDot: document.getElementById('controller-dot'),
      ctrlStatusText: document.getElementById('controller-status-text'),
      controlsList: document.getElementById('controls-list'),
      menuCtrlBanner: document.getElementById('menu-controller-banner'),
      menuCtrlText: document.getElementById('menu-controller-text'),

      phasePill: document.getElementById('phase-pill'),
      staminaFill: document.getElementById('stamina-fill'),
      balanceFill: document.getElementById('balance-fill'),

      lockerTabBody: document.getElementById('locker-tab-body'),
      goTitle: document.getElementById('go-title'),
      goKicker: document.getElementById('go-kicker'),
      goPlayerName: document.getElementById('go-player-name'),
      goBotName: document.getElementById('go-bot-name'),
      goPlayerScore: document.getElementById('go-player-score'),
      goBotScore: document.getElementById('go-bot-score'),
      goStatsBody: document.getElementById('go-stats-body'),
    };

    // Cached render state to avoid per-frame DOM thrashing
    this._cache = {
      pScore: -1,
      bScore: -1,
      clockText: '',
      clockUrgent: false,
      deviceKey: '',
      isOffense: null,
      ctrlConnected: null,
      clearVisible: null,
      pTake: -1,
      bTake: -1,
      pFire: null,
      bFire: null,
      stamina: -1,
      balance: -1,
      poss: '',
    };

    // Arc geometry for curved SVG shot meter
    this.meterPathLen = this.el.meterFillArc ? this.el.meterFillArc.getTotalLength() : 120;
    if (this.el.meterFillArc) {
      this.el.meterFillArc.style.strokeDasharray = `${this.meterPathLen}`;
      this.el.meterFillArc.style.strokeDashoffset = `${this.meterPathLen}`;
    }

    this.eventTimer = 0;
    this.feedbackTimer = 0;
    this.flashTimer = 0;
    this.activeLockerTab = 'look';
    this.navButtons = [];
    this.navIndex = 0;

    this._bindStaticButtons();
  }

  _bindStaticButtons() {
    this.el.btnMute.addEventListener('click', () => this.handlers.onToggleMute?.());
    this.el.btnPause.addEventListener('click', () => this.handlers.onTogglePause?.());

    document.getElementById('btn-play')?.addEventListener('click', () => this.handlers.onStartMatch?.());
    document.getElementById('btn-locker')?.addEventListener('click', () => this.handlers.onOpenLocker?.());

    // Match config buttons
    document.querySelectorAll('[data-target]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = Number(btn.dataset.target);
        document.querySelectorAll('[data-target]').forEach((b) => b.classList.toggle('active', b === btn));
        this.handlers.onConfigChange?.({ targetScore: val });
      });
    });

    const winBy2Btn = document.getElementById('opt-winby2');
    const winBy2Label = document.getElementById('opt-winby2-label');
    winBy2Btn?.addEventListener('click', () => {
      const next = !winBy2Btn.classList.contains('active');
      winBy2Btn.classList.toggle('active', next);
      winBy2Btn.setAttribute('aria-pressed', String(next));
      if (winBy2Label) winBy2Label.textContent = next ? 'AN' : 'AUS';
      this.handlers.onConfigChange?.({ winBy2: next });
    });

    document.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const diff = btn.dataset.diff;
        document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b === btn));
        this.handlers.onConfigChange?.({ difficulty: diff });
      });
    });

    // Locker Room buttons
    document.querySelectorAll('[data-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeLockerTab = btn.dataset.tab;
        document.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('active', b === btn));
        this.handlers.onLockerTabChange?.(this.activeLockerTab);
      });
    });
    document.getElementById('btn-locker-random')?.addEventListener('click', () => this.handlers.onRandomize?.());
    document.getElementById('btn-locker-play')?.addEventListener('click', () => {
      this.handlers.onSaveLocker?.();
      this.handlers.onStartMatch?.();
    });
    document.getElementById('btn-locker-back')?.addEventListener('click', () => {
      this.handlers.onSaveLocker?.();
      this.handlers.onBackToMenu?.();
    });

    // Pause buttons
    document.getElementById('btn-resume')?.addEventListener('click', () => this.handlers.onResume?.());
    document.getElementById('btn-restart')?.addEventListener('click', () => this.handlers.onStartMatch?.());
    document.getElementById('btn-pause-locker')?.addEventListener('click', () => this.handlers.onOpenLocker?.());
    document.getElementById('btn-pause-menu')?.addEventListener('click', () => this.handlers.onBackToMenu?.());

    // Game Over buttons
    document.getElementById('btn-rematch')?.addEventListener('click', () => this.handlers.onStartMatch?.());
    document.getElementById('btn-go-locker')?.addEventListener('click', () => this.handlers.onOpenLocker?.());
    document.getElementById('btn-go-menu')?.addEventListener('click', () => this.handlers.onBackToMenu?.());
  }

  setMuteUI(muted) {
    this.el.btnMute.classList.toggle('muted', muted);
    this.el.muteIcon.textContent = muted ? '🔇' : '🔊';
    this.el.muteLabel.textContent = muted ? 'STUMM' : 'TON';
  }

  setScreen(state) {
    const showHud = ['CHECK_BALL', 'PLAYING', 'DUNK_SEQUENCE', 'SCORE_CELEBRATION', 'PAUSED'].includes(state);
    this.el.hudLayer.classList.toggle('hidden', !showHud);
    this.el.btnPause.classList.toggle('hidden', !showHud);
    this.el.menuScreen.classList.toggle('hidden', state !== 'MENU');
    this.el.lockerScreen.classList.toggle('hidden', state !== 'LOCKER_ROOM');
    this.el.pauseScreen.classList.toggle('hidden', state !== 'PAUSED');
    this.el.gameoverScreen.classList.toggle('hidden', state !== 'GAME_OVER');

    if (state !== 'PLAYING' && state !== 'DUNK_SEQUENCE') {
      this.hideShotMeter();
    }

    // Refresh controller focus list for current modal
    this.navButtons = [];
    this.navIndex = 0;
    document.querySelectorAll('.ctrl-focus').forEach((el) => el.classList.remove('ctrl-focus'));
    if (state === 'MENU') {
      this.navButtons = Array.from(this.el.menuScreen.querySelectorAll('[data-nav="true"]'));
    } else if (state === 'PAUSED') {
      this.navButtons = Array.from(this.el.pauseScreen.querySelectorAll('button'));
    } else if (state === 'GAME_OVER') {
      this.navButtons = Array.from(this.el.gameoverScreen.querySelectorAll('button'));
    }
  }

  handleMenuControllerNav(input) {
    if (this.navButtons.length === 0) return;
    if (input.navY !== 0 || input.navX !== 0) {
      const step = input.navY !== 0 ? input.navY : input.navX;
      this.navButtons[this.navIndex]?.classList.remove('ctrl-focus');
      this.navIndex = (this.navIndex + step + this.navButtons.length) % this.navButtons.length;
      this.navButtons[this.navIndex]?.classList.add('ctrl-focus');
    }
    if (input.uiConfirm) {
      this.navButtons[this.navIndex]?.click();
    }
  }

  cycleLockerTab(dir) {
    const order = ['look', 'jersey', 'ball', 'fx', 'bot'];
    const idx = (order.indexOf(this.activeLockerTab) + dir + order.length) % order.length;
    this.activeLockerTab = order[idx];
    document.querySelectorAll('[data-tab]').forEach((b) =>
      b.classList.toggle('active', b.dataset.tab === this.activeLockerTab)
    );
    return this.activeLockerTab;
  }

  setMatchMeta(playerProfile, botProfile, config) {
    this.el.namePlayer.textContent = (playerProfile.name || 'BALLER').toUpperCase();
    this.el.nameBot.textContent = (botProfile.name || 'BOT').toUpperCase();
    this.el.diffBotTag.textContent = (config.difficulty || 'street').toUpperCase();
    this.el.swatchPlayer.style.background = playerProfile.jerseyPrimary;
    this.el.swatchBot.style.background = botProfile.jerseyPrimary;
    this.el.targetBadge.textContent = `TO ${config.targetScore}`;
    this.el.matchModeSub.textContent = config.winBy2 ? 'WIN BY 2' : 'FIRST TO CAP';
    this._cache.pScore = -1;
    this._cache.bScore = -1;
  }

  updateControllerStatus(input) {
    const connected = Boolean(input.controllerConnected);
    const dev = input.activeDevice || 'keyboard';
    if (this._cache.ctrlConnected !== connected || this._cache.deviceKey !== dev) {
      this._cache.ctrlConnected = connected;
      this.el.ctrlDot.classList.toggle('connected', connected);
      this.el.menuCtrlBanner.classList.toggle('connected', connected);
      if (connected) {
        const tag = dev === 'ps' ? 'PLAYSTATION' : 'XBOX / GAMEPAD';
        this.el.ctrlStatusText.textContent = `${tag} VERBUNDEN`;
        this.el.menuCtrlText.textContent = `Controller erkannt: ${(input.controllerName || tag).slice(0, 38)}`;
      } else {
        this.el.ctrlStatusText.textContent = 'TASTATUR';
        this.el.menuCtrlText.textContent = 'Drücke eine Taste auf dem Controller (oder nutze Tastatur)';
      }
    }
  }

  updateControlsBar(device, isOffense) {
    const key = `${device}_${isOffense}`;
    if (this._cache.controlsBarKey === key) return;
    this._cache.controlsBarKey = key;
    const labels = getControlLabels(device, isOffense);
    this.el.controlsList.innerHTML = labels
      .map((item) => `<span class="ctrl-chip"><span class="ctrl-key">${item.key}</span>${item.label}</span>`)
      .join('');
    this.el.phasePill.textContent = isOffense ? 'OFFENSE' : 'DEFENSE';
    this.el.phasePill.className = `phase-pill ${isOffense ? 'offense' : 'defense'}`;
  }

  updateMatchHUD(dt, player, bot, playerScore, botScore, shotClock, poss, needsClear, isCheckBall, device) {
    // Score digits with pop animation
    if (this._cache.pScore !== playerScore) {
      if (this._cache.pScore >= 0) this._retriggerClass(this.el.scorePlayer, 'pop');
      this.el.scorePlayer.textContent = String(playerScore);
      this._cache.pScore = playerScore;
    }
    if (this._cache.bScore !== botScore) {
      if (this._cache.bScore >= 0) this._retriggerClass(this.el.scoreBot, 'pop');
      this.el.scoreBot.textContent = String(botScore);
      this._cache.bScore = botScore;
    }

    // Possession indicator
    if (this._cache.poss !== poss) {
      this._cache.poss = poss;
      this.el.possPlayer.classList.toggle('hidden', poss !== 'player');
      this.el.possBot.classList.toggle('hidden', poss !== 'bot');
      this.el.sidePlayer.classList.toggle('has-possession', poss === 'player');
      this.el.sideBot.classList.toggle('has-possession', poss === 'bot');
    }

    // On-Fire badge (3+ streak)
    const pFire = player.streak >= 3;
    const bFire = bot.streak >= 3;
    if (this._cache.pFire !== pFire) {
      this._cache.pFire = pFire;
      this.el.firePlayer.classList.toggle('hidden', !pFire);
      this.el.sidePlayer.classList.toggle('on-fire', pFire);
    }
    if (this._cache.bFire !== bFire) {
      this._cache.bFire = bFire;
      this.el.fireBot.classList.toggle('hidden', !bFire);
      this.el.sideBot.classList.toggle('on-fire', bFire);
    }

    // Shot clock
    const roundedClock = shotClock <= 5 ? shotClock.toFixed(1) : String(Math.ceil(shotClock));
    if (this._cache.clockText !== roundedClock) {
      this._cache.clockText = roundedClock;
      this.el.shotClock.textContent = roundedClock;
    }
    const urgent = shotClock <= 5.0 && shotClock > 0;
    if (this._cache.clockUrgent !== urgent) {
      this._cache.clockUrgent = urgent;
      this.el.shotClockBox.classList.toggle('urgent', urgent);
    }
    this.el.shotClockBox.classList.toggle('buzzer', shotClock <= 0.05);

    // Clear banner
    if (this._cache.clearVisible !== needsClear) {
      this._cache.clearVisible = needsClear;
      this.el.clearBanner.classList.toggle('hidden', !needsClear);
    }

    // Check-ball prompt
    this.el.checkBallBanner.classList.toggle('hidden', !isCheckBall);
    if (isCheckBall) {
      this.el.cbHint.textContent =
        device === 'ps' ? '✕ zum Starten' : device === 'xbox' ? 'A zum Starten' : 'Leertaste / Enter zum Starten';
    }

    // Takeover bars
    const pTake = Math.round(player.takeover);
    const bTake = Math.round(bot.takeover);
    if (this._cache.pTake !== pTake) {
      this._cache.pTake = pTake;
      this.el.takeoverPlayerFill.style.width = `${pTake}%`;
      this.el.takeoverPlayerFill.parentElement.classList.toggle('active', player.takeoverTimer > 0);
      this.el.takeoverPlayerLabel.textContent =
        player.takeoverTimer > 0 ? 'TAKEOVER AKTIV!' : `TAKEOVER ${pTake}%`;
    }
    if (this._cache.bTake !== bTake) {
      this._cache.bTake = bTake;
      this.el.takeoverBotFill.style.width = `${bTake}%`;
      this.el.takeoverBotFill.parentElement.classList.toggle('active', bot.takeoverTimer > 0);
      this.el.takeoverBotLabel.textContent = bot.takeoverTimer > 0 ? 'BOT TAKEOVER!' : `${bTake}%`;
    }

    // Player Vitals (Stamina / Balance)
    const st = Math.round(player.stamina);
    const bl = Math.round(player.balance);
    if (this._cache.stamina !== st) {
      this._cache.stamina = st;
      this.el.staminaFill.style.width = `${st}%`;
    }
    if (this._cache.balance !== bl) {
      this._cache.balance = bl;
      this.el.balanceFill.style.width = `${bl}%`;
    }

    // Update transient timers
    if (this.eventTimer > 0) {
      this.eventTimer = Math.max(0, this.eventTimer - dt);
      if (this.eventTimer === 0) this.el.eventBanner.classList.add('hidden');
    }
    if (this.feedbackTimer > 0) {
      this.feedbackTimer = Math.max(0, this.feedbackTimer - dt);
      if (this.feedbackTimer === 0) {
        this.el.shotFeedback.classList.add('hidden');
        this.el.contestBadge.classList.add('hidden');
      }
    }
    if (this.flashTimer > 0) {
      this.flashTimer = Math.max(0, this.flashTimer - dt);
      if (this.flashTimer === 0) this.el.screenFlash.classList.remove('active');
    }
  }

  updateShotMeter(shooter, screenPos, contestInfo) {
    if (!shooter || !shooter.shotState.active || !screenPos.visible) {
      this.hideShotMeter();
      return;
    }

    const st = shooter.shotState;
    const maxHold = st.idealTime * 1.38;
    const fillFrac = Math.max(0, Math.min(1, st.holdTime / maxHold));
    const greenCenterFrac = Math.max(0.15, Math.min(0.92, st.idealTime / maxHold));
    const greenSpanFrac = Math.max(0.06, st.greenWindow / maxHold);

    this.el.shotMeterWrap.classList.remove('hidden');
    this.el.shotMeterWrap.style.left = `${screenPos.x + 56}px`;
    this.el.shotMeterWrap.style.top = `${screenPos.y}px`;

    // Progress fill arc
    this.el.meterFillArc.style.strokeDashoffset = `${this.meterPathLen * (1 - fillFrac)}`;

    // Green window segment along arc
    const gStart = Math.max(0, greenCenterFrac - greenSpanFrac * 0.5) * this.meterPathLen;
    const gLen = greenSpanFrac * this.meterPathLen;
    this.el.meterGreenArc.style.strokeDasharray = `${gLen} ${this.meterPathLen}`;
    this.el.meterGreenArc.style.strokeDashoffset = `${-gStart}`;

    // Tick & indicator dot
    const ptTick = this.el.meterFillArc.getPointAtLength(greenCenterFrac * this.meterPathLen);
    this.el.meterTick.setAttribute('x1', String(ptTick.x - 10));
    this.el.meterTick.setAttribute('x2', String(ptTick.x + 11));
    this.el.meterTick.setAttribute('y1', String(ptTick.y));
    this.el.meterTick.setAttribute('y2', String(ptTick.y));

    const ptDot = this.el.meterFillArc.getPointAtLength(fillFrac * this.meterPathLen);
    this.el.meterDot.setAttribute('cx', String(ptDot.x));
    this.el.meterDot.setAttribute('cy', String(ptDot.y));
    const inGreen = Math.abs(fillFrac - greenCenterFrac) <= greenSpanFrac * 0.5;
    this.el.meterDot.setAttribute('fill', inGreen ? '#22e584' : '#fff7eb');

    if (contestInfo) {
      this.el.shotContestInline.classList.remove('hidden');
      this.el.shotContestInline.textContent =
        contestInfo.pct >= 8 ? `${contestInfo.pct}% CONTESTED` : 'WIDE OPEN';
    }
  }

  hideShotMeter() {
    this.el.shotMeterWrap.classList.add('hidden');
  }

  showEventBanner(text, sub = '', tone = 'amber', duration = 1.65) {
    this.el.eventBannerText.textContent = text;
    this.el.eventBannerSub.textContent = sub;
    this.el.eventBanner.className = `event-banner tone-${tone}`;
    this._retriggerClass(this.el.eventBanner, 'banner-anim');
    this.eventTimer = duration;
  }

  showShotFeedback(label, tone, contestPct) {
    this.el.shotFeedback.textContent = label;
    this.el.shotFeedback.className = `shot-feedback ${tone}`;
    this.el.contestBadge.textContent = contestPct >= 8 ? `${contestPct}% CONTESTED` : 'WIDE OPEN';
    this.el.contestBadge.className = `contest-badge ${contestPct >= 45 ? 'high' : contestPct < 10 ? 'open' : ''}`;
    this.feedbackTimer = 1.6;
  }

  spawnFloatingPopup(text, screenPos, styleClass = '') {
    const node = document.createElement('div');
    node.className = `float-popup ${styleClass}`;
    node.textContent = text;
    node.style.left = `${screenPos.x}px`;
    node.style.top = `${screenPos.y}px`;
    this.el.floatingPopups.appendChild(node);
    setTimeout(() => node.remove(), 1300);
  }

  flashScreen(colorCss = 'rgba(255, 66, 66, 0.35)', duration = 0.22) {
    this.el.screenFlash.style.background = colorCss;
    this.el.screenFlash.classList.add('active');
    this.flashTimer = duration;
  }

  _retriggerClass(node, cls) {
    node.classList.remove(cls);
    void node.offsetWidth;
    node.classList.add(cls);
  }

  showGameOver(winnerId, playerScore, botScore, player, bot) {
    const won = winnerId === 'player';
    this.el.goKicker.textContent = won ? 'SIEG AUF DEM SUNSET COURT' : 'REVANCHE GEFÄLLIG?';
    this.el.goTitle.textContent = won ? 'DU GEWINNST!' : 'BOT GEWINNT!';
    this.el.goPlayerName.textContent = (player.profile.name || 'BALLER').toUpperCase();
    this.el.goBotName.textContent = (bot.profile.name || 'BOT').toUpperCase();
    this.el.goPlayerScore.textContent = String(playerScore);
    this.el.goBotScore.textContent = String(botScore);

    const fmtFg = (s) => {
      const pct = s.fga > 0 ? Math.round((s.fgm / s.fga) * 100) : 0;
      return `${s.fgm}/${s.fga} (${pct}%)`;
    };
    const rows = [
      ['Punkte', playerScore, botScore],
      ['FG / Quote', fmtFg(player.stats), fmtFg(bot.stats)],
      ['3PT', `${player.stats.tpm}/${player.stats.tpa}`, `${bot.stats.tpm}/${bot.stats.tpa}`],
      ['Greens', player.stats.greens, bot.stats.greens],
      ['Anklebreakers', player.stats.anklebreakers, bot.stats.anklebreakers],
      ['Blocks', player.stats.blocks, bot.stats.blocks],
      ['Dunks', player.stats.dunks, bot.stats.dunks],
      ['Steals', player.stats.steals, bot.stats.steals],
      ['Rebounds', player.stats.rebounds, bot.stats.rebounds],
    ];
    this.el.goStatsBody.innerHTML = rows
      .map(([label, pVal, bVal]) => `<tr><td>${pVal}</td><td>${label}</td><td>${bVal}</td></tr>`)
      .join('');
  }

  // -------------------------------------------------------------------------
  // Locker Room Dynamic Tab Builder
  // -------------------------------------------------------------------------
  renderLockerTab(tab, customization, onMutate) {
    this.activeLockerTab = tab;
    const p = customization.player;
    const body = this.el.lockerTabBody;
    body.innerHTML = '';

    const addField = (labelText) => {
      const wrap = document.createElement('div');
      wrap.className = 'locker-field';
      const lbl = document.createElement('span');
      lbl.className = 'locker-field-label';
      lbl.textContent = labelText;
      wrap.appendChild(lbl);
      body.appendChild(wrap);
      return wrap;
    };

    const addSwatches = (labelText, colors, currentHex, setter) => {
      const field = addField(labelText);
      const grid = document.createElement('div');
      grid.className = 'swatch-grid';
      colors.forEach((entry) => {
        const hex = typeof entry === 'string' ? entry : entry.hex;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `color-swatch ${currentHex?.toLowerCase() === hex.toLowerCase() ? 'active' : ''}`;
        btn.style.background = hex;
        btn.title = typeof entry === 'string' ? hex : entry.label || hex;
        btn.addEventListener('click', () => {
          setter(hex);
          onMutate();
          this.renderLockerTab(tab, customization, onMutate);
        });
        grid.appendChild(btn);
      });
      field.appendChild(grid);
    };

    const addChips = (labelText, items, currentId, setter) => {
      const field = addField(labelText);
      const grid = document.createElement('div');
      grid.className = 'option-grid';
      items.forEach((item) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `opt-chip ${currentId === item.id ? 'active' : ''}`;
        btn.textContent = item.label;
        btn.addEventListener('click', () => {
          setter(item.id);
          onMutate();
          this.renderLockerTab(tab, customization, onMutate);
        });
        grid.appendChild(btn);
      });
      field.appendChild(grid);
    };

    const addToggle = (labelText, checked, setter) => {
      const field = addField(labelText);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `toggle-btn ${checked ? 'active' : ''}`;
      btn.innerHTML = `<span class="toggle-knob"></span><span>${checked ? 'AN' : 'AUS'}</span>`;
      btn.addEventListener('click', () => {
        setter(!checked);
        onMutate();
        this.renderLockerTab(tab, customization, onMutate);
      });
      field.appendChild(btn);
    };

    if (tab === 'look') {
      const nameField = addField('Spielername');
      const input = document.createElement('input');
      input.type = 'text';
      input.maxLength = 10;
      input.className = 'locker-input';
      input.value = p.name || 'BALLER';
      input.addEventListener('input', () => {
        p.name = input.value.toUpperCase().replace(/[^A-Z0-9 _-]/g, '') || 'BALLER';
        onMutate();
      });
      nameField.appendChild(input);

      addSwatches('Hautfarbe', OPTIONS.skinTones, p.skinTone, (v) => (p.skinTone = v));
      addChips('Frisur', OPTIONS.hairStyles, p.hairStyle, (v) => (p.hairStyle = v));
      addSwatches('Haarfarbe', OPTIONS.hairColors, p.hairColor, (v) => (p.hairColor = v));
      addChips('Bart / Gesicht', OPTIONS.facialHair, p.facialHair, (v) => (p.facialHair = v));
      addToggle('Stirnband', p.headband, (v) => (p.headband = v));
      if (p.headband) {
        addSwatches('Stirnband-Farbe', OPTIONS.jerseyColors, p.headbandColor, (v) => (p.headbandColor = v));
      }
      addChips('Brille', OPTIONS.glasses, p.glasses, (v) => (p.glasses = v));
      addToggle('Arm-Sleeve', p.sleeve, (v) => (p.sleeve = v));
    } else if (tab === 'jersey') {
      addSwatches('Hauptfarbe', OPTIONS.jerseyColors, p.jerseyPrimary, (v) => (p.jerseyPrimary = v));
      addSwatches('Akzentfarbe', OPTIONS.jerseyColors, p.jerseyAccent, (v) => (p.jerseyAccent = v));
      addChips('Muster', OPTIONS.jerseyPatterns, p.jerseyPattern, (v) => (p.jerseyPattern = v));

      const numField = addField('Trikotnummer (0–99)');
      const row = document.createElement('div');
      row.className = 'number-row';
      const slider = document.createElement('input');
      slider.type = 'range';
      slider.min = '0';
      slider.max = '99';
      slider.value = String(p.jerseyNumber ?? 23);
      slider.className = 'locker-range';
      const disp = document.createElement('span');
      disp.className = 'number-display';
      disp.textContent = String(p.jerseyNumber ?? 23);
      slider.addEventListener('input', () => {
        p.jerseyNumber = Number(slider.value);
        disp.textContent = String(p.jerseyNumber);
        onMutate();
      });
      row.append(slider, disp);
      numField.appendChild(row);

      addSwatches('Schuhfarbe', OPTIONS.shoeColors, p.shoeColor, (v) => (p.shoeColor = v));
    } else if (tab === 'ball') {
      addChips('Basketball-Skin', OPTIONS.ballStyles, p.ballStyle, (v) => (p.ballStyle = v));
      addChips('Ballspur (Trail)', OPTIONS.trails, p.trail, (v) => (p.trail = v));
    } else if (tab === 'fx') {
      addChips('Green-Release-Animation', OPTIONS.greenFx, p.greenFx, (v) => (p.greenFx = v));
      const previewField = addField('Effekt testen');
      const testBtn = document.createElement('button');
      testBtn.type = 'button';
      testBtn.className = 'btn btn-small';
      testBtn.textContent = 'GREEN-FX ABFEUERN';
      testBtn.addEventListener('click', () => this.handlers.onPreviewGreenFX?.());
      previewField.appendChild(testBtn);
    } else if (tab === 'bot') {
      addChips('Bot-Outfit Preset', BOT_PRESETS, customization.botPreset, (v) => (customization.botPreset = v));
      const note = document.createElement('p');
      note.className = 'ctrl-tip';
      note.textContent =
        'Auto-Kontrast wählt automatisch ein Trikot, das sich auf dem Court deutlich von deinem abhebt.';
      body.appendChild(note);
    }
  }
}
