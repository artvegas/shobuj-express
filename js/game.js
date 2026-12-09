// Shobuj Express: Dhaka Dash — HD 1280x720 Option D Cinematic Runner Engine
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const W = 1280;
  const H = 720;
  const audio = new window.SoundEngine();
  const ROUNDS = window.ROUNDS;
  const ABILITIES = window.ABILITIES;

  // DOM Elements
  const titleOverlay = document.getElementById('title-overlay');
  const pauseOverlay = document.getElementById('pause-overlay');
  const clearOverlay = document.getElementById('clear-overlay');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const victoryOverlay = document.getElementById('victory-overlay');
  const hudControls = document.getElementById('hud-controls');
  const topUtility = document.getElementById('top-utility');
  const touchSurface = document.getElementById('touch-surface');
  const stageBanner = document.getElementById('stage-banner');
  const rotateOverlay = document.getElementById('rotate-overlay');

  const abButtons = [0, 1, 2, 3].map((i) => document.getElementById(`ab-${i}`));
  const stageChips = Array.from(document.querySelectorAll('.stage-chip'));

  let selectedStage = 0;
  let rotateDismissed = false;
  let bestScore = 0;
  try {
    bestScore = Number(localStorage.getItem('shobuj_best_score') || 0);
  } catch (_) {
    bestScore = 0;
  }

  function saveBestScore(val) {
    bestScore = Math.floor(val);
    try {
      localStorage.setItem('shobuj_best_score', String(bestScore));
    } catch (_) {}
  }

  function vibrate(pattern) {
    try {
      if (navigator.vibrate) navigator.vibrate(pattern);
    } catch (_) {}
  }

  function checkOrientation() {
    const isPortraitMobile = window.innerHeight > window.innerWidth && window.innerWidth < 860;
    if (isPortraitMobile && !rotateDismissed) {
      rotateOverlay.classList.remove('hidden');
    } else {
      rotateOverlay.classList.add('hidden');
      if (!isPortraitMobile) rotateDismissed = false;
    }
  }

  async function requestFullscreenLandscape() {
    try {
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) {
        await el.requestFullscreen();
      } else if (!document.webkitFullscreenElement && el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen();
      }
      if (screen.orientation && screen.orientation.lock) {
        await screen.orientation.lock('landscape').catch(() => {});
      }
    } catch (_) {}
    rotateDismissed = true;
    rotateOverlay.classList.add('hidden');
  }

  window.addEventListener('resize', checkOrientation);
  window.addEventListener('orientationchange', checkOrientation);
  checkOrientation();

  const state = {
    mode: 'title',
    roundIdx: 0,
    time: 0,
    camX: 0,
    distance: 0,
    speed: 430,
    slowdownTimer: 0,
    score: 0,
    coins: 0,
    closeShaves: 0,
    combo: 0,
    hearts: 3,
    gas: 65,
    policeDist: 56,
    shakeTimer: 0,
    shakeMag: 0,
    finaleSpawned: false,
    spawnTimer: 1.0,
    bannerTimer: 0,
    victoryFireworksTimer: 0,

    player: {
      x: 310,
      y: 524,
      vy: 0,
      w: 186,
      h: 122,
      onGround: true,
      ducking: false,
      tilt: 0,
      squash: 0,
      wheelAngle: 0,
      coyoteTimer: 0,
      jumpBuffer: 0,
      jumpHoldTimer: 0,
      invulnTimer: 0,
      boostTimer: 0,
      teaTimer: 0,
      springVisual: 0,
      ridingRoof: false
    },

    police: {
      x: 78,
      type: 'moto',
      stunTimer: 0
    },

    obstacles: [],
    collectibles: [],
    particles: [],
    hornWaves: [],
    floatingTexts: []
  };

  const keys = { jump: false, duck: false };
  let swipeDuckTimer = 0;

  function getRound() {
    return ROUNDS[state.roundIdx] || ROUNDS[0];
  }

  function hideAllOverlays() {
    titleOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    clearOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
  }

  function setPlayUIVisible(visible) {
    hudControls.classList.toggle('hidden', !visible);
    topUtility.classList.toggle('hidden', !visible);
    touchSurface.classList.toggle('hidden', !visible);
  }

  function showStageBanner(round) {
    document.getElementById('banner-round').textContent = `CHAPTER ${round.num} OF 5`;
    document.getElementById('banner-name').textContent = round.name;
    document.getElementById('banner-sub').textContent = round.subtitle;
    stageBanner.classList.remove('hidden');
    state.bannerTimer = 2.6;
  }

  function startRound(roundIdx, keepScore = false) {
    audio.init();
    state.roundIdx = roundIdx;
    const round = getRound();

    if (!keepScore) {
      state.score = 0;
      state.coins = 0;
      state.closeShaves = 0;
      state.hearts = 3;
      state.gas = 65;
    } else {
      state.hearts = Math.min(3, state.hearts + 1);
      state.gas = Math.min(100, Math.max(55, state.gas + 25));
    }

    state.mode = 'playing';
    state.distance = 0;
    state.camX = 0;
    state.speed = round.baseSpeed;
    state.slowdownTimer = 0;
    state.combo = 0;
    state.policeDist = 56;
    state.finaleSpawned = false;
    state.spawnTimer = 1.15;
    state.shakeTimer = 0;
    swipeDuckTimer = 0;
    keys.jump = false;
    keys.duck = false;

    state.player.x = 310;
    state.player.y = round.groundY - state.player.h;
    state.player.vy = 0;
    state.player.onGround = true;
    state.player.ducking = false;
    state.player.tilt = 0;
    state.player.squash = 0;
    state.player.invulnTimer = 0.6;
    state.player.boostTimer = 0;
    state.player.teaTimer = 0;
    state.player.springVisual = 0;
    state.player.ridingRoof = false;

    state.police.type = round.pursuerType;
    state.police.stunTimer = 0;
    state.police.x = 78;

    state.obstacles = [];
    state.collectibles = [];
    state.particles = [];
    state.hornWaves = [];
    state.floatingTexts = [];

    for (let i = 0; i < 4; i++) {
      state.collectibles.push({
        kind: 'coin',
        x: 720 + i * 64,
        y: round.groundY - 66,
        seed: i * 0.7
      });
    }

    hideAllOverlays();
    setPlayUIVisible(true);
    showStageBanner(round);
    audio.slowMo = false;
    audio.startMusic(roundIdx);
  }

  function addFloatText(x, y, text, color = '#e3c786') {
    state.floatingTexts.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
  }

  function spawnParticles(x, y, count, color, vxMin, vxMax, vyMin, vyMax, size = 4, life = 0.45) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x,
        y,
        vx: vxMin + Math.random() * (vxMax - vxMin),
        vy: vyMin + Math.random() * (vyMax - vyMin),
        color,
        size: size + Math.random() * 2.5,
        life: life * (0.65 + Math.random() * 0.5),
        maxLife: life
      });
    }
  }

  function triggerShake(mag = 9, dur = 0.24) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTimer = Math.max(state.shakeTimer, dur);
  }

  function requestJump() {
    if (state.mode !== 'playing') return;
    swipeDuckTimer = 0;
    state.player.jumpBuffer = 0.14;
  }

  function executeJump(impulse = -810, isSpring = false) {
    const p = state.player;
    p.vy = impulse;
    p.onGround = false;
    p.ridingRoof = false;
    p.coyoteTimer = 0;
    p.jumpBuffer = 0;
    p.jumpHoldTimer = isSpring ? 0.08 : 0.16;
    p.tilt = isSpring ? -0.22 : -0.14;
    p.squash = -0.65;
    if (isSpring) {
      p.springVisual = 0.28;
      audio.playSpring();
      vibrate(20);
      spawnParticles(p.x + p.w * 0.5, p.y + p.h, 18, 'rgba(130, 198, 152, 0.85)', -180, 140, 20, 220, 5, 0.45);
    } else {
      audio.playJump();
      vibrate(10);
      spawnParticles(p.x + p.w * 0.3, p.y + p.h - 4, 10, 'rgba(168, 154, 130, 0.72)', -160, -30, -70, 20, 4, 0.35);
    }
  }

  function useAbility(index) {
    if (state.mode !== 'playing') return;
    const ab = ABILITIES[index];
    if (!ab) return;
    if (state.gas < ab.cost) {
      addFloatText(state.player.x + 54, state.player.y - 16, 'LOW PRESSURE', '#d96b6b');
      return;
    }

    const p = state.player;
    state.gas = Math.max(0, state.gas - ab.cost);
    vibrate(18);

    if (ab.id === 'boost') {
      p.boostTimer = ab.duration;
      state.policeDist = Math.min(96, state.policeDist + 26);
      audio.playBoost();
      triggerShake(8, 0.24);
      addFloatText(p.x + 48, p.y - 20, 'CNG NITRO', '#e89d4a');
      spawnParticles(p.x - 10, p.y + p.h * 0.75, 22, 'rgba(232, 136, 52, 0.85)', -460, -160, -110, 110, 6, 0.45);
    } else if (ab.id === 'horn') {
      audio.playHorn();
      triggerShake(6, 0.16);
      state.hornWaves.push({ x: p.x + p.w * 0.72, y: p.y + p.h * 0.52, r: 24, maxR: 420, life: 0.55 });
      state.police.stunTimer = 2.4;
      state.policeDist = Math.min(96, state.policeDist + 18);
      addFloatText(p.x + 54, p.y - 22, 'AIR HORN BLAST', '#e3c786');

      for (const o of state.obstacles) {
        if (o.x > p.x - 40 && o.x < p.x + 680 && !o.cleared && o.kind !== 'finale_gate') {
          if (o.kind === 'cow') {
            o.scared = true;
            o.cleared = true;
            o.vy = -440;
            state.score += 100;
            addFloatText(o.x, o.y - 24, '+100 CLEARED', '#e3c786');
          } else if (['haystack', 'jackfruit', 'cones', 'tire', 'barricade', 'brick_stack'].includes(o.kind)) {
            o.cleared = true;
            state.score += 120;
            spawnParticles(o.x + o.w * 0.5, o.y + o.h * 0.5, 16, 'rgba(196, 152, 86, 0.8)', -160, 320, -290, -40, 6, 0.5);
            addFloatText(o.x, o.y - 18, '+120 SHATTERED', '#e3c786');
          }
        }
      }
    } else if (ab.id === 'tea') {
      p.teaTimer = ab.duration;
      audio.slowMo = true;
      audio.playTeaSlowMo();
      addFloatText(p.x + 36, p.y - 22, 'GARAM CHA FOCUS', '#e0b872');
      spawnParticles(p.x + p.w * 0.65, p.y + 34, 14, 'rgba(232, 200, 140, 0.65)', -80, 100, -180, -40, 4, 0.65);
    } else if (ab.id === 'spring') {
      executeJump(-1115, true);
      addFloatText(p.x + 48, p.y - 22, 'SPRING VAULT', '#7cc794');
    }
  }

  function spawnWave(round) {
    const gY = round.groundY;
    const pool = round.obstacles;
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const sx = W + 64;

    const defs = {
      puddle:        { w: 146, h: 24,  y: gY - 12,  soft: true },
      oil_slick:     { w: 152, h: 24,  y: gY - 12,  soft: true },
      cow:           { w: 122, h: 88,  y: gY - 88,  hard: true },
      brick_stack:   { w: 94,  h: 56,  y: gY - 56,  rideable: true, hardSide: true },
      haystack:      { w: 96,  h: 66,  y: gY - 66,  hard: true },
      clothesline:   { w: 162, h: 48,  y: gY - 134, overhead: true },
      ramp:          { w: 132, h: 52,  y: gY - 52,  ramp: true },
      awning:        { w: 168, h: 40,  y: gY - 128, overhead: true },
      jackfruit:     { w: 46,  h: 40,  y: gY - 40,  soft: true, rollSpeed: 105 },
      stall:         { w: 112, h: 68,  y: gY - 68,  rideable: true, hardSide: true },
      ferry_gap:     { w: 138, h: 72,  y: gY,       gap: true },
      crate_stack:   { w: 116, h: 78,  y: gY - 78,  rideable: true, hardSide: true },
      hanging_cargo: { w: 134, h: 50,  y: gY - 138, overhead: true },
      truck:         { w: 280, h: 115, y: gY - 115, rideable: true, hardSide: true, rollSpeed: 56 },
      toll_bar:      { w: 164, h: 32,  y: gY - 122, overhead: true },
      cones:         { w: 62,  h: 42,  y: gY - 42,  soft: true },
      tire:          { w: 46,  h: 46,  y: gY - 46,  soft: true, rollSpeed: 145 },
      brtc_bus:      { w: 312, h: 152, y: gY - 152, rideable: true, hardSide: true, rollSpeed: 44 },
      rickshaw:      { w: 136, h: 92,  y: gY - 92,  hard: true, rollSpeed: 38 },
      barricade:     { w: 86,  h: 64,  y: gY - 64,  hard: true },
      spike_strip:   { w: 96,  h: 26,  y: gY - 26,  hard: true },
      neon_sign_low: { w: 154, h: 42,  y: gY - 130, overhead: true }
    };

    const d = defs[kind];
    if (!d) return;

    const obs = {
      kind,
      x: sx,
      y: d.y,
      w: d.w,
      h: d.h,
      soft: !!d.soft,
      hard: !!d.hard,
      hardSide: !!d.hardSide,
      overhead: !!d.overhead,
      ramp: !!d.ramp,
      rideable: !!d.rideable,
      gap: !!d.gap,
      rollSpeed: d.rollSpeed || 0,
      seed: Math.random() * 10,
      shaved: false,
      cleared: false,
      scared: false,
      vy: 0
    };
    state.obstacles.push(obs);

    if (obs.ramp) {
      for (let i = 0; i < 4; i++) {
        state.collectibles.push({
          kind: i === 2 ? 'gas' : 'coin',
          x: sx + 135 + i * 68,
          y: gY - 184 - Math.sin((i / 3) * Math.PI) * 82,
          seed: i
        });
      }
    } else if (obs.rideable) {
      const count = obs.w >= 220 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        state.collectibles.push({
          kind: (i === count - 1 && Math.random() < 0.45) ? 'gas' : 'coin',
          x: sx + 44 + i * 56,
          y: obs.y - 46,
          seed: i * 0.9
        });
      }
    } else if (obs.overhead) {
      for (let i = 0; i < 3; i++) {
        state.collectibles.push({
          kind: 'coin',
          x: sx + 26 + i * 52,
          y: gY - 38,
          seed: i
        });
      }
    } else if (Math.random() < 0.65) {
      const pickup = Math.random() < 0.28 ? 'gas' : (state.hearts < 3 && Math.random() < 0.14 ? 'cha' : 'coin');
      state.collectibles.push({
        kind: pickup,
        x: sx + obs.w * 0.5,
        y: gY - 148,
        seed: Math.random() * 5
      });
    }
  }

  function spawnFinaleGate(round) {
    state.finaleSpawned = true;
    addFloatText(W * 0.5 - 120, 210, `${round.finaleName} AHEAD`, '#cca662');
    state.obstacles.push({
      kind: 'ramp',
      x: W + 44,
      y: round.groundY - 52,
      w: 132,
      h: 52,
      ramp: true,
      seed: 0,
      shaved: true,
      cleared: false
    });
    state.obstacles.push({
      kind: 'finale_gate',
      x: W + 250,
      y: round.groundY - 26,
      w: 120,
      h: 30,
      finale: true,
      seed: 0,
      shaved: true,
      cleared: false
    });
  }

  function rectsOverlap(a, b) {
    return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
  }

  function getPlayerHitbox() {
    const p = state.player;
    if (p.ducking) {
      return { x: p.x + 28, y: p.y + 52, w: p.w - 56, h: p.h - 56 };
    }
    return { x: p.x + 28, y: p.y + 18, w: p.w - 56, h: p.h - 22 };
  }

  function hurtPlayer(reasonText, loseHeart, policeDrop) {
    const p = state.player;
    state.combo = 0;
    state.slowdownTimer = 0.55;
    state.policeDist = Math.max(0, state.policeDist - policeDrop);
    triggerShake(loseHeart ? 12 : 7, 0.25);

    if (loseHeart) {
      state.hearts = Math.max(0, state.hearts - 1);
      p.invulnTimer = 1.15;
      audio.playHit();
      vibrate([30, 20, 45]);
      spawnParticles(p.x + p.w * 0.55, p.y + p.h * 0.5, 18, 'rgba(184, 60, 60, 0.85)', -240, 240, -280, 50, 5, 0.5);
      addFloatText(p.x + 36, p.y - 20, reasonText, '#e07272');
    } else {
      audio.playSplash();
      vibrate(18);
      spawnParticles(p.x + p.w * 0.55, p.y + p.h - 8, 16, 'rgba(154, 146, 128, 0.78)', -220, 160, -230, -30, 5, 0.45);
      addFloatText(p.x + 36, p.y - 20, reasonText, '#d4b886');
    }

    if (state.hearts <= 0) {
      triggerGameOver('BIJLI ENGINE OVERHEATED');
    } else if (state.policeDist <= 2) {
      triggerGameOver('INTERCEPTED BY INSPECTOR BABUL');
    }
  }

  function triggerGameOver(reason) {
    state.mode = 'gameover';
    audio.slowMo = false;
    audio.stopMusic();
    audio.playWhistle();
    if (state.score > bestScore) saveBestScore(state.score);
    document.getElementById('gameover-reason').textContent = reason;
    document.getElementById('go-score').textContent = Math.floor(state.score);
    document.getElementById('go-best').textContent = bestScore;
    document.getElementById('go-round').textContent = `${state.roundIdx + 1} / 5`;
    setPlayUIVisible(false);
    gameoverOverlay.classList.remove('hidden');
  }

  function triggerRoundClear() {
    const round = getRound();
    audio.slowMo = false;
    audio.stopMusic();
    state.score += 500 + state.hearts * 150;
    if (state.score > bestScore) saveBestScore(state.score);
    setPlayUIVisible(false);

    if (state.roundIdx >= ROUNDS.length - 1) {
      state.mode = 'victory';
      audio.playVictory();
      document.getElementById('vic-score').textContent = Math.floor(state.score);
      document.getElementById('vic-coins').textContent = state.coins;
      document.getElementById('vic-shaves').textContent = state.closeShaves;
      victoryOverlay.classList.remove('hidden');
    } else {
      state.mode = 'clear';
      audio.playRoundClear();
      document.getElementById('clear-title').textContent = `CHAPTER ${round.num} CLEARED`;
      document.getElementById('clear-flavor').textContent = round.clearFlavor;
      document.getElementById('clear-score').textContent = Math.floor(state.score);
      document.getElementById('clear-coins').textContent = state.coins;
      document.getElementById('clear-shaves').textContent = state.closeShaves;
      clearOverlay.classList.remove('hidden');
    }
  }

  function updateHUDButtons() {
    for (let i = 0; i < ABILITIES.length; i++) {
      const ab = ABILITIES[i];
      const btn = abButtons[i];
      const active =
        (ab.id === 'boost' && state.player.boostTimer > 0) ||
        (ab.id === 'tea' && state.player.teaTimer > 0);
      btn.classList.toggle('active-ab', active);
      btn.classList.toggle('ready', !active && state.gas >= ab.cost);
      btn.classList.toggle('locked', !active && state.gas < ab.cost);
    }
  }

  function update(rawDt) {
    if (state.mode === 'paused') return;

    const dt = Math.min(0.05, rawDt);
    state.time += dt;

    if (state.mode !== 'playing') {
      const previewRound = state.mode === 'title' ? ROUNDS[selectedStage] : getRound();
      state.camX += dt * (previewRound.baseSpeed * 0.45);
      state.player.wheelAngle += dt * 14;
      state.player.y = previewRound.groundY - state.player.h;
      state.police.type = previewRound.pursuerType;
      state.police.x = 76 + Math.sin(state.time * 1.8) * 18;

      if (state.mode === 'victory') {
        state.victoryFireworksTimer -= dt;
        if (state.victoryFireworksTimer <= 0) {
          state.victoryFireworksTimer = 0.5;
          const fx = 180 + Math.random() * 920;
          const fy = 80 + Math.random() * 210;
          const colors = ['#cca662', '#68b583', '#d97b29', '#e8d8b0'];
          const col = colors[Math.floor(Math.random() * colors.length)];
          spawnParticles(fx, fy, 20, col, -220, 220, -220, 220, 4, 0.85);
        }
        updateParticles(dt);
      }
      return;
    }

    const round = getRound();
    const p = state.player;

    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) stageBanner.classList.add('hidden');
    }

    if (p.teaTimer > 0) {
      p.teaTimer = Math.max(0, p.teaTimer - dt);
      if (p.teaTimer === 0) audio.slowMo = false;
    }
    const worldScale = p.teaTimer > 0 ? 0.52 : 1.0;
    const wdt = dt * worldScale;

    if (p.boostTimer > 0) p.boostTimer = Math.max(0, p.boostTimer - dt);
    if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
    if (p.springVisual > 0) p.springVisual = Math.max(0, p.springVisual - dt);
    if (state.slowdownTimer > 0) state.slowdownTimer = Math.max(0, state.slowdownTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.police.stunTimer > 0) state.police.stunTimer = Math.max(0, state.police.stunTimer - dt);
    if (swipeDuckTimer > 0) swipeDuckTimer = Math.max(0, swipeDuckTimer - dt);

    const progress = Math.min(1, state.distance / round.length);
    let targetSpeed = round.baseSpeed + (round.maxSpeed - round.baseSpeed) * progress;
    if (p.boostTimer > 0) targetSpeed *= 1.56;
    else if (state.slowdownTimer > 0) targetSpeed *= 0.68;
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 6);

    const dx = state.speed * wdt;
    state.camX += dx;
    state.distance += dx;
    state.score += dx * 0.05 * (p.boostTimer > 0 ? 2 : 1);
    state.gas = Math.min(100, state.gas + dt * 2.8);

    p.wheelAngle += (state.speed * wdt) * 0.06;
    // Subtle monsoon road spray kicked up from rear tire!
    if (p.boostTimer > 0 && Math.random() < 0.78) {
      spawnParticles(p.x + 8, p.y + p.h * 0.78, 2, 'rgba(232, 138, 54, 0.8)', -380, -160, -60, 60, 5, 0.25);
    } else if (p.onGround && Math.random() < 0.42) {
      spawnParticles(p.x + 28, p.y + p.h - 6, 1, 'rgba(182, 186, 174, 0.45)', -190, -70, -65, -8, 3, 0.30);
    }

    // --- Physics & Input ---
    if (p.onGround) p.coyoteTimer = 0.095;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (p.jumpBuffer > 0) {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      if (p.coyoteTimer > 0) executeJump(-810, false);
    }

    const wantDuck = keys.duck || swipeDuckTimer > 0;
    const wasDucking = p.ducking;
    p.ducking = wantDuck && p.onGround;
    if (p.ducking && !wasDucking) audio.playDuck();
    if (p.ducking && Math.random() < 0.4) {
      spawnParticles(p.x + 42, p.y + p.h - 4, 1, 'rgba(224, 188, 108, 0.7)', -210, -90, -65, -14, 3, 0.22);
    }
    if (wantDuck && !p.onGround && p.vy < 800) {
      p.vy += 3200 * dt;
    }

    let grav = 2280;
    if (keys.jump && p.jumpHoldTimer > 0 && p.vy < 0) {
      grav = 1220;
      p.jumpHoldTimer -= dt;
    } else {
      p.jumpHoldTimer = 0;
    }

    const prevBottom = p.y + p.h;
    p.vy += grav * dt;
    p.y += p.vy * dt;

    let landedSurfaceY = round.groundY;
    p.ridingRoof = false;
    let overGap = false;

    for (const o of state.obstacles) {
      if (o.gap && p.x + p.w * 0.72 > o.x + 18 && p.x + p.w * 0.28 < o.x + o.w - 18) {
        overGap = true;
      }
      if (o.rideable && !o.cleared) {
        if (p.x + p.w * 0.78 > o.x + 8 && p.x + p.w * 0.22 < o.x + o.w - 8) {
          if (p.vy >= 0 && prevBottom <= o.y + 28 && p.y + p.h >= o.y) {
            landedSurfaceY = Math.min(landedSurfaceY, o.y);
            p.ridingRoof = true;
          }
        }
      }
    }

    if (!overGap || p.ridingRoof) {
      if (p.y + p.h >= landedSurfaceY) {
        if (!p.onGround && p.vy > 300) {
          p.squash = 0.55;
          spawnParticles(p.x + p.w * 0.5, landedSurfaceY - 4, 10, 'rgba(182, 186, 174, 0.55)', -160, 140, -110, -15, 4, 0.32);
          if (p.ridingRoof) {
            state.score += 35;
            addFloatText(p.x + 48, p.y - 14, 'ROOFTOP +35', '#7cc794');
          }
        }
        p.y = landedSurfaceY - p.h;
        p.vy = 0;
        p.onGround = true;
      } else {
        p.onGround = false;
      }
    } else {
      p.onGround = false;
      if (p.y > round.groundY + 18) {
        p.y = round.groundY - p.h - 24;
        p.vy = -660;
        hurtPlayer('RIVER GAP SPLASH', true, 22);
        if (state.mode !== 'playing') return;
      }
    }

    const targetTilt = p.onGround ? (p.boostTimer > 0 ? -0.075 : 0) : Math.max(-0.24, Math.min(0.18, p.vy * 0.00024));
    p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 11);
    p.squash += (0 - p.squash) * Math.min(1, dt * 12);

    // --- Elastic Police Pursuit ---
    if (state.police.stunTimer > 0) {
      state.policeDist = Math.min(95, state.policeDist + dt * 9);
    } else if (p.boostTimer > 0) {
      state.policeDist = Math.min(96, state.policeDist + dt * 14);
    } else if (state.slowdownTimer > 0) {
      state.policeDist = Math.max(0, state.policeDist - dt * 18);
    } else {
      state.policeDist = Math.max(8, state.policeDist - dt * (round.policeBaseSpeed * 2.2));
    }
    const targetCopX = 196 - state.policeDist * 2.9;
    state.police.x += (targetCopX - state.police.x) * Math.min(1, dt * 5);

    // --- Spawning ---
    if (!state.finaleSpawned) {
      if (state.distance >= round.length - 980) {
        spawnFinaleGate(round);
      } else {
        state.spawnTimer -= wdt;
        if (state.spawnTimer <= 0) {
          spawnWave(round);
          const [minI, maxI] = round.spawnInterval;
          state.spawnTimer = minI + Math.random() * (maxI - minI);
        }
      }
    }

    // --- Obstacles & Collisions ---
    const pBox = getPlayerHitbox();
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const o = state.obstacles[i];
      o.x -= (state.speed + o.rollSpeed) * wdt;
      if (o.scared) {
        o.vy += 1350 * dt;
        o.y += o.vy * dt;
      }

      if (o.finale && !o.cleared && p.x + p.w * 0.72 >= o.x + 28) {
        o.cleared = true;
        triggerRoundClear();
        return;
      }

      if (!o.cleared && !o.gap && !o.finale) {
        const oBox = { x: o.x + 12, y: o.y + 8, w: Math.max(12, o.w - 24), h: Math.max(12, o.h - 14) };

        if (o.ramp) {
          if (rectsOverlap(pBox, oBox) && p.vy >= -110) {
            o.cleared = true;
            executeJump(-990, false);
            audio.playRampLaunch();
            state.policeDist = Math.min(96, state.policeDist + 10);
            state.gas = Math.min(100, state.gas + 10);
            state.score += 100;
            addFloatText(p.x + 42, p.y - 24, 'RAMP LAUNCH +100', '#e3c786');
          }
        } else if (rectsOverlap(pBox, oBox)) {
          const safelyOnRoof = o.rideable && p.y + p.h <= o.y + 26;
          if (!safelyOnRoof) {
            if (p.boostTimer > 0) {
              o.cleared = true;
              audio.playSmash();
              triggerShake(9, 0.16);
              vibrate(16);
              state.score += 150;
              spawnParticles(o.x + o.w * 0.5, o.y + o.h * 0.5, 20, 'rgba(224, 146, 66, 0.85)', -110, 380, -330, 30, 6, 0.45);
              addFloatText(o.x, o.y - 24, 'SMASH +150', '#e89d4a');
            } else if (o.soft) {
              o.cleared = true;
              hurtPlayer(o.kind === 'puddle' ? 'MUD SPLASH' : 'BUMPED', false, 14);
            } else if (p.invulnTimer <= 0) {
              o.cleared = true;
              hurtPlayer(o.overhead ? 'DUCK WITH ↓' : 'IMPACT', true, 20);
              if (state.mode !== 'playing') return;
            }
          }
        }

        // Close Shave Detection
        if (!o.shaved && !o.cleared && !o.ramp && o.x + o.w < p.x + 24) {
          o.shaved = true;
          const vertGap = o.overhead
            ? Math.abs(pBox.y - (o.y + o.h))
            : Math.abs((pBox.y + pBox.h) - o.y);
          if (vertGap < 96) {
            state.closeShaves++;
            state.combo++;
            state.score += 75 * Math.min(5, state.combo);
            state.gas = Math.min(100, state.gas + 12);
            state.policeDist = Math.min(96, state.policeDist + 5);
            audio.playCloseShave();
            addFloatText(p.x + 36, p.y - 28, 'CLOSE SHAVE · +12 GAS', '#7cc794');
            spawnParticles(p.x + p.w * 0.5, p.y + p.h * 0.5, 10, 'rgba(227, 199, 134, 0.8)', -110, 150, -160, 40, 4, 0.35);
          }
        }
      }

      if (o.x + o.w < -280 || o.y > H + 150) {
        state.obstacles.splice(i, 1);
      }
    }

    // --- Collectibles ---
    for (let i = state.collectibles.length - 1; i >= 0; i--) {
      const c = state.collectibles[i];
      c.x -= state.speed * wdt;
      const cBox = { x: c.x - 18, y: c.y - 18, w: 36, h: 36 };
      if (rectsOverlap(pBox, cBox)) {
        if (c.kind === 'coin') {
          state.coins++;
          state.score += 50;
          state.gas = Math.min(100, state.gas + 3);
          audio.playCoin();
          spawnParticles(c.x, c.y, 7, 'rgba(227, 199, 134, 0.85)', -100, 100, -140, 30, 3, 0.3);
        } else if (c.kind === 'gas') {
          state.gas = Math.min(100, state.gas + 32);
          state.score += 100;
          audio.playGas();
          addFloatText(c.x - 28, c.y - 16, '+32 PRESSURE', '#7cc794');
          spawnParticles(c.x, c.y, 12, 'rgba(110, 196, 140, 0.85)', -140, 140, -180, 40, 4, 0.4);
        } else if (c.kind === 'cha') {
          state.hearts = Math.min(3, state.hearts + 1);
          state.gas = Math.min(100, state.gas + 20);
          state.score += 150;
          audio.playGas();
          addFloatText(c.x - 32, c.y - 18, 'GARAM CHA · +1 LIFE', '#e0b872');
          spawnParticles(c.x, c.y, 14, 'rgba(224, 184, 114, 0.85)', -140, 140, -180, 40, 4, 0.45);
        }
        state.collectibles.splice(i, 1);
        continue;
      }
      if (c.x < -80) state.collectibles.splice(i, 1);
    }

    for (let i = state.hornWaves.length - 1; i >= 0; i--) {
      const hw = state.hornWaves[i];
      hw.r += dt * 860;
      hw.life -= dt;
      if (hw.life <= 0) state.hornWaves.splice(i, 1);
    }

    updateParticles(dt);

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= dt * 58;
      ft.life -= dt;
      if (ft.life <= 0) state.floatingTexts.splice(i, 1);
    }

    updateHUDButtons();
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      pt.vy += 640 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  function render() {
    const round = state.mode === 'title' ? ROUNDS[selectedStage] : getRound();
    ctx.save();

    if (state.shakeTimer > 0) {
      const sx = (Math.random() * 2 - 1) * state.shakeMag;
      const sy = (Math.random() * 2 - 1) * state.shakeMag;
      ctx.translate(sx, sy);
    }

    // 1. Seamless Option D Painted World & Wet Road
    window.Backgrounds.drawWorld(ctx, round, state.camX, state.time, round.groundY);

    // 2. Obstacles & Collectibles
    for (const o of state.obstacles) window.PixelArt.drawObstacle(ctx, o, state.time, round.groundY);
    for (const c of state.collectibles) window.PixelArt.drawCollectible(ctx, c, state.time);

    // 3. Police Pursuer
    window.PixelArt.drawPolice(ctx, state.police, state.time, round.groundY);

    // 4. Soft Contact Shadow under Bijli
    const shadowScale = Math.max(0.32, 1 - (round.groundY - (state.player.y + state.player.h)) / 280);
    ctx.fillStyle = 'rgba(6, 10, 8, 0.50)';
    ctx.beginPath();
    ctx.ellipse(
      state.player.x + state.player.w * 0.5,
      round.groundY - 2,
      state.player.w * 0.44 * shadowScale,
      8 * shadowScale,
      0, 0, Math.PI * 2
    );
    ctx.fill();

    // 5. Raju + "Bijli" CNG Auto-Rickshaw
    window.PixelArt.drawCNG(ctx, state.player, state.time, round);

    // 6. Horn Sonic Shockwaves
    for (const hw of state.hornWaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, hw.life / 0.55) * 0.72;
      ctx.strokeStyle = '#d9b974';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(hw.x, hw.y, hw.r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(245, 236, 212, 0.65)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hw.x, hw.y, Math.max(6, hw.r - 14), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Particles (Rain spray, mud drops, nitro embers)
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      ctx.arc(pt.x, pt.y, pt.size * 0.55, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // 8. Monsoon Mist, Slanted Rain, Film Grain & Moody Vignette!
    window.Backgrounds.drawAtmosphere(ctx, round, state.camX, state.time, round.groundY);

    // Subtle speed streaks during CNG Nitro
    if (state.mode === 'playing' && state.player.boostTimer > 0) {
      ctx.fillStyle = 'rgba(240, 224, 184, 0.20)';
      for (let i = 0; i < 12; i++) {
        const ly = (i * 68 + Math.floor(state.time * 280)) % H;
        const lx = ((i * 213 - state.time * 2200) % W + W) % W;
        ctx.fillRect(lx, ly, 110, 1.5);
      }
    }

    // Warm Amber Tea Focus Wash
    if (state.mode === 'playing' && state.player.teaTimer > 0) {
      ctx.fillStyle = 'rgba(196, 140, 56, 0.14)';
      ctx.fillRect(0, 0, W, H);
    }

    // 9. Clean Floating Stunt Popups
    ctx.font = '600 16px Georgia, serif';
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = 'rgba(6, 10, 8, 0.85)';
      ctx.fillText(ft.text, ft.x + 1.5, ft.y + 1.5);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x, ft.y);
    }
    ctx.globalAlpha = 1;

    // 10. Smoked-Glass Cinematic HUD
    if (state.mode === 'playing' || state.mode === 'paused') {
      window.PixelArt.drawHUD(ctx, state, round, state.time);
    }

    ctx.restore();
  }

  let lastTs = 0;
  function loop(ts) {
    if (!lastTs) lastTs = ts;
    const dt = (ts - lastTs) / 1000;
    lastTs = ts;
    update(dt);
    render();
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // --- Controls & First-Class Touch Gestures ---
  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      audio.stopMusic();
      pauseOverlay.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      pauseOverlay.classList.add('hidden');
      audio.startMusic(state.roundIdx);
    }
  }

  function syncMuteLabels() {
    document.getElementById('btn-mute-title').textContent = audio.muted ? 'SOUND: OFF' : 'SOUND: ON';
    document.getElementById('btn-mute').textContent = audio.muted ? '🔇' : '🔊';
  }

  window.addEventListener('keydown', (e) => {
    const code = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(code)) e.preventDefault();

    if (state.mode === 'title' && (code === 'Space' || code === 'Enter')) {
      startRound(selectedStage, false);
      return;
    }
    if (state.mode === 'clear' && (code === 'Space' || code === 'Enter')) {
      startRound(state.roundIdx + 1, true);
      return;
    }
    if (state.mode === 'gameover' && (code === 'Space' || code === 'Enter' || code === 'KeyR')) {
      startRound(state.roundIdx, false);
      return;
    }
    if (code === 'KeyP' || code === 'Escape') {
      togglePause();
      return;
    }
    if (code === 'KeyM') {
      audio.toggleMute();
      if (!audio.muted && state.mode === 'playing') audio.startMusic(state.roundIdx);
      syncMuteLabels();
      return;
    }

    if (code === 'Space' || code === 'ArrowUp' || code === 'KeyW') {
      if (!keys.jump) requestJump();
      keys.jump = true;
    }
    if (code === 'ArrowDown' || code === 'KeyS') keys.duck = true;
    if (code === 'Digit1' || code === 'KeyJ') useAbility(0);
    if (code === 'Digit2' || code === 'KeyK') useAbility(1);
    if (code === 'Digit3' || code === 'KeyL') useAbility(2);
    if (code === 'Digit4' || code === 'ShiftLeft' || code === 'ShiftRight') useAbility(3);
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keys.jump = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.duck = false;
  });

  const activeTouches = new Map();
  touchSurface.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    const rect = touchSurface.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const isRightSide = relX >= 0.42;

    activeTouches.set(e.pointerId, {
      startY: e.clientY,
      swiped: false,
      side: isRightSide ? 'right' : 'left'
    });

    if (isRightSide) {
      requestJump();
      keys.jump = true;
    } else {
      keys.duck = true;
    }
  });

  touchSurface.addEventListener('pointermove', (e) => {
    const t = activeTouches.get(e.pointerId);
    if (!t || t.swiped || state.mode !== 'playing') return;
    const dy = e.clientY - t.startY;
    if (dy < -28) {
      t.swiped = true;
      keys.duck = false;
      if (!state.player.onGround && state.gas >= 20) {
        useAbility(3);
      } else {
        requestJump();
        keys.jump = true;
      }
    } else if (dy > 28) {
      t.swiped = true;
      keys.jump = false;
      swipeDuckTimer = 0.55;
    }
  });

  function endSurfaceTouch(e) {
    const t = activeTouches.get(e.pointerId);
    if (!t) return;
    if (t.side === 'right') keys.jump = false;
    if (t.side === 'left') keys.duck = false;
    activeTouches.delete(e.pointerId);
  }
  touchSurface.addEventListener('pointerup', endSurfaceTouch);
  touchSurface.addEventListener('pointercancel', endSurfaceTouch);

  stageChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedStage = Number(chip.dataset.stage);
      stageChips.forEach((c) => c.classList.toggle('active', c === chip));
    });
  });

  document.getElementById('btn-start').addEventListener('click', () => startRound(selectedStage, false));
  document.getElementById('btn-resume').addEventListener('click', togglePause);
  document.getElementById('btn-restart-pause').addEventListener('click', () => startRound(state.roundIdx, false));
  document.getElementById('btn-next-round').addEventListener('click', () => startRound(state.roundIdx + 1, true));
  document.getElementById('btn-retry').addEventListener('click', () => startRound(state.roundIdx, false));
  document.getElementById('btn-play-again').addEventListener('click', () => startRound(0, false));

  document.getElementById('btn-force-landscape').addEventListener('click', requestFullscreenLandscape);
  document.getElementById('btn-dismiss-rotate').addEventListener('click', () => {
    rotateDismissed = true;
    rotateOverlay.classList.add('hidden');
  });
  document.getElementById('btn-fullscreen-title').addEventListener('click', requestFullscreenLandscape);
  document.getElementById('btn-fullscreen').addEventListener('click', requestFullscreenLandscape);

  function goToTitle() {
    state.mode = 'title';
    audio.stopMusic();
    hideAllOverlays();
    setPlayUIVisible(false);
    stageBanner.classList.add('hidden');
    titleOverlay.classList.remove('hidden');
  }
  document.getElementById('btn-menu-pause').addEventListener('click', goToTitle);
  document.getElementById('btn-menu-go').addEventListener('click', goToTitle);
  document.getElementById('btn-menu-vic').addEventListener('click', goToTitle);

  document.getElementById('btn-mute-title').addEventListener('click', () => {
    audio.toggleMute();
    syncMuteLabels();
  });
  document.getElementById('btn-mute').addEventListener('click', () => {
    audio.toggleMute();
    if (!audio.muted && state.mode === 'playing') audio.startMusic(state.roundIdx);
    syncMuteLabels();
  });
  document.getElementById('btn-pause').addEventListener('click', togglePause);

  abButtons.forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      useAbility(i);
    });
  });

  const btnJump = document.getElementById('btn-jump');
  const btnDuck = document.getElementById('btn-duck');

  btnJump.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnJump.classList.add('pressed');
    requestJump();
    keys.jump = true;
  });
  const releaseJump = () => {
    btnJump.classList.remove('pressed');
    keys.jump = false;
  };
  btnJump.addEventListener('pointerup', releaseJump);
  btnJump.addEventListener('pointercancel', releaseJump);
  btnJump.addEventListener('pointerleave', releaseJump);

  btnDuck.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    btnDuck.classList.add('pressed');
    keys.duck = true;
  });
  const releaseDuck = () => {
    btnDuck.classList.remove('pressed');
    keys.duck = false;
  };
  btnDuck.addEventListener('pointerup', releaseDuck);
  btnDuck.addEventListener('pointercancel', releaseDuck);
  btnDuck.addEventListener('pointerleave', releaseDuck);

  window.__SHOBUJ_STATE__ = state;
})();
