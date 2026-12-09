// Shobuj Express: Dhaka Dash — Main Game Engine (640x360 + First-Class Touch & Mobile Landscape)
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const W = 640;
  const H = 360;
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

  // Mobile Orientation & Fullscreen Helper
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

  // Core Game State
  const state = {
    mode: 'title',
    roundIdx: 0,
    time: 0,
    camX: 0,
    distance: 0,
    speed: 215,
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
      x: 148,
      y: 248,
      vy: 0,
      w: 68,
      h: 48,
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
      x: 34,
      type: 'moto',
      stunTimer: 0
    },

    obstacles: [],
    collectibles: [],
    particles: [],
    hornWaves: [],
    floatingTexts: []
  };

  // Multi-source Input State (keyboard + thumb pads + swipe gestures)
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
    document.getElementById('banner-round').textContent = `ROUND ${round.num} / 5`;
    document.getElementById('banner-name').textContent = round.name;
    document.getElementById('banner-sub').textContent = round.subtitle;
    stageBanner.classList.remove('hidden');
    state.bannerTimer = 2.5;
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

    state.player.x = 148;
    state.player.y = round.groundY - 48;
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
    state.police.x = 34;

    state.obstacles = [];
    state.collectibles = [];
    state.particles = [];
    state.hornWaves = [];
    state.floatingTexts = [];

    for (let i = 0; i < 4; i++) {
      state.collectibles.push({
        kind: 'coin',
        x: 350 + i * 32,
        y: round.groundY - 30,
        seed: i * 0.7
      });
    }

    hideAllOverlays();
    setPlayUIVisible(true);
    showStageBanner(round);
    audio.slowMo = false;
    audio.startMusic(roundIdx);
  }

  function addFloatText(x, y, text, color = '#f2ca6b') {
    state.floatingTexts.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
  }

  function spawnParticles(x, y, count, color, vxMin, vxMax, vyMin, vyMax, size = 3, life = 0.45) {
    for (let i = 0; i < count; i++) {
      state.particles.push({
        x,
        y,
        vx: vxMin + Math.random() * (vxMax - vxMin),
        vy: vyMin + Math.random() * (vyMax - vyMin),
        color,
        size: size + (Math.random() < 0.3 ? 1 : 0),
        life: life * (0.65 + Math.random() * 0.5),
        maxLife: life
      });
    }
  }

  function triggerShake(mag = 5, dur = 0.22) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTimer = Math.max(state.shakeTimer, dur);
  }

  function requestJump() {
    if (state.mode !== 'playing') return;
    swipeDuckTimer = 0;
    state.player.jumpBuffer = 0.14;
  }

  function executeJump(impulse = -398, isSpring = false) {
    const p = state.player;
    p.vy = impulse;
    p.onGround = false;
    p.ridingRoof = false;
    p.coyoteTimer = 0;
    p.jumpBuffer = 0;
    p.jumpHoldTimer = isSpring ? 0.08 : 0.16;
    p.tilt = isSpring ? -0.26 : -0.17;
    p.squash = -0.7;
    if (isSpring) {
      p.springVisual = 0.28;
      audio.playSpring();
      vibrate(20);
      spawnParticles(p.x + 32, p.y + 46, 16, '#49d17f', -90, 65, 15, 125, 3, 0.45);
      spawnParticles(p.x + 32, p.y + 46, 10, '#e8b552', -65, 65, -40, 65, 3, 0.4);
    } else {
      audio.playJump();
      vibrate(10);
      spawnParticles(p.x + 18, p.y + 46, 7, '#d1b38c', -80, -15, -35, 14, 3, 0.3);
    }
  }

  function useAbility(index) {
    if (state.mode !== 'playing') return;
    const ab = ABILITIES[index];
    if (!ab) return;
    if (state.gas < ab.cost) {
      addFloatText(state.player.x + 18, state.player.y - 10, 'NEED GAS!', '#ff6b6b');
      return;
    }

    const p = state.player;
    state.gas = Math.max(0, state.gas - ab.cost);
    vibrate(18);

    if (ab.id === 'boost') {
      p.boostTimer = ab.duration;
      state.policeDist = Math.min(96, state.policeDist + 26);
      audio.playBoost();
      triggerShake(4.5, 0.25);
      addFloatText(p.x + 16, p.y - 14, 'CNG BOOST!', '#ff9d3b');
      spawnParticles(p.x - 6, p.y + 30, 20, '#e86814', -240, -80, -60, 60, 4, 0.45);
      spawnParticles(p.x - 6, p.y + 30, 12, '#6cf2ff', -210, -70, -40, 40, 3, 0.35);
    } else if (ab.id === 'horn') {
      audio.playHorn();
      triggerShake(3.2, 0.16);
      state.hornWaves.push({ x: p.x + 48, y: p.y + 24, r: 10, maxR: 210, life: 0.55 });
      state.police.stunTimer = 2.4;
      state.policeDist = Math.min(96, state.policeDist + 18);
      addFloatText(p.x + 22, p.y - 16, 'PEE-PEE BLAST!', '#f2ca6b');

      for (const o of state.obstacles) {
        if (o.x > p.x - 25 && o.x < p.x + 330 && !o.cleared && o.kind !== 'finale_gate') {
          if (o.kind === 'cow') {
            o.scared = true;
            o.cleared = true;
            o.vy = -225;
            state.score += 100;
            addFloatText(o.x, o.y - 16, 'MOO! +100', '#f2ca6b');
          } else if (['haystack', 'jackfruit', 'cones', 'tire', 'barricade', 'brick_stack'].includes(o.kind)) {
            o.cleared = true;
            state.score += 120;
            spawnParticles(o.x + o.w * 0.5, o.y + o.h * 0.5, 16, '#e8b552', -80, 160, -145, -25, 4, 0.5);
            addFloatText(o.x, o.y - 10, 'CLEARED! +120', '#f2ca6b');
          }
        }
      }
    } else if (ab.id === 'tea') {
      p.teaTimer = ab.duration;
      audio.slowMo = true;
      audio.playTeaSlowMo();
      addFloatText(p.x + 14, p.y - 16, 'GARAM CHA FOCUS!', '#f2c86b');
      spawnParticles(p.x + 46, p.y + 14, 14, '#ffe49e', -40, 55, -95, -20, 3, 0.65);
    } else if (ab.id === 'spring') {
      executeJump(-555, true);
      addFloatText(p.x + 18, p.y - 16, 'SPRING HOP!', '#49d17f');
    }
  }

  function spawnWave(round) {
    const gY = round.groundY;
    const pool = round.obstacles;
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const sx = W + 34;

    const defs = {
      puddle:        { w: 58,  h: 11, y: gY - 5,  soft: true },
      oil_slick:     { w: 60,  h: 11, y: gY - 5,  soft: true },
      cow:           { w: 42,  h: 32, y: gY - 32, hard: true },
      brick_stack:   { w: 42,  h: 24, y: gY - 24, rideable: true, hardSide: true },
      haystack:      { w: 38,  h: 27, y: gY - 27, hard: true },
      clothesline:   { w: 76,  h: 20, y: gY - 49, overhead: true },
      ramp:          { w: 60,  h: 22, y: gY - 22, ramp: true },
      awning:        { w: 78,  h: 18, y: gY - 47, overhead: true },
      jackfruit:     { w: 22,  h: 19, y: gY - 19, soft: true, rollSpeed: 52 },
      stall:         { w: 50,  h: 30, y: gY - 30, rideable: true, hardSide: true },
      van:           { w: 60,  h: 30, y: gY - 30, rideable: true, hardSide: true },
      ferry_gap:     { w: 66,  h: 32, y: gY,      gap: true },
      crate_stack:   { w: 56,  h: 35, y: gY - 35, rideable: true, hardSide: true },
      hanging_cargo: { w: 62,  h: 22, y: gY - 50, overhead: true },
      truck:         { w: 100, h: 44, y: gY - 44, rideable: true, hardSide: true, rollSpeed: 28 },
      toll_bar:      { w: 76,  h: 16, y: gY - 45, overhead: true },
      cones:         { w: 30,  h: 19, y: gY - 19, soft: true },
      tire:          { w: 20,  h: 20, y: gY - 20, soft: true, rollSpeed: 68 },
      brtc_bus:      { w: 116, h: 56, y: gY - 56, rideable: true, hardSide: true, rollSpeed: 22 },
      rickshaw:      { w: 46,  h: 32, y: gY - 32, hard: true, rollSpeed: 18 },
      barricade:     { w: 38,  h: 27, y: gY - 27, hard: true },
      spike_strip:   { w: 44,  h: 12, y: gY - 12, hard: true },
      neon_sign_low: { w: 70,  h: 19, y: gY - 48, overhead: true }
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
          x: sx + 64 + i * 32,
          y: gY - 86 - Math.sin((i / 3) * Math.PI) * 38,
          seed: i
        });
      }
    } else if (obs.rideable) {
      const count = obs.w >= 90 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        state.collectibles.push({
          kind: (i === count - 1 && Math.random() < 0.45) ? 'gas' : 'coin',
          x: sx + 16 + i * 24,
          y: obs.y - 24,
          seed: i * 0.9
        });
      }
    } else if (obs.overhead) {
      for (let i = 0; i < 3; i++) {
        state.collectibles.push({
          kind: 'coin',
          x: sx + 10 + i * 24,
          y: gY - 18,
          seed: i
        });
      }
    } else if (Math.random() < 0.65) {
      const pickup = Math.random() < 0.28 ? 'gas' : (state.hearts < 3 && Math.random() < 0.14 ? 'cha' : 'coin');
      state.collectibles.push({
        kind: pickup,
        x: sx + obs.w * 0.5 - 5,
        y: gY - 70,
        seed: Math.random() * 5
      });
    }
  }

  function spawnFinaleGate(round) {
    state.finaleSpawned = true;
    addFloatText(W * 0.5 - 70, 108, `* ${round.finaleName} AHEAD! *`, '#49d17f');
    state.obstacles.push({
      kind: 'ramp',
      x: W + 22,
      y: round.groundY - 22,
      w: 60,
      h: 22,
      ramp: true,
      seed: 0,
      shaved: true,
      cleared: false
    });
    state.obstacles.push({
      kind: 'finale_gate',
      x: W + 124,
      y: round.groundY - 14,
      w: 60,
      h: 16,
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
      return { x: p.x + 11, y: p.y + 24, w: 46, h: 20 };
    }
    return { x: p.x + 11, y: p.y + 9, w: 46, h: 35 };
  }

  function hurtPlayer(reasonText, loseHeart, policeDrop) {
    const p = state.player;
    state.combo = 0;
    state.slowdownTimer = 0.55;
    state.policeDist = Math.max(0, state.policeDist - policeDrop);
    triggerShake(loseHeart ? 6.5 : 4, 0.24);

    if (loseHeart) {
      state.hearts = Math.max(0, state.hearts - 1);
      p.invulnTimer = 1.15;
      audio.playHit();
      vibrate([30, 20, 45]);
      spawnParticles(p.x + 38, p.y + 26, 16, '#e04850', -120, 120, -145, 25, 4, 0.5);
      addFloatText(p.x + 16, p.y - 14, reasonText, '#ff7373');
    } else {
      audio.playSplash();
      vibrate(18);
      spawnParticles(p.x + 38, p.y + 42, 12, '#a37b4d', -105, 80, -110, -15, 3, 0.4);
      addFloatText(p.x + 16, p.y - 14, reasonText, '#f2ca6b');
    }

    if (state.hearts <= 0) {
      triggerGameOver('BIJLI ENGINE OVERHEATED!');
    } else if (state.policeDist <= 2) {
      triggerGameOver('BUSTED BY INSPECTOR BABUL!');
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
      document.getElementById('clear-title').textContent = `ROUND ${round.num} CLEARED!`;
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
      state.camX += dt * (previewRound.baseSpeed * 0.52);
      state.player.wheelAngle += dt * 12;
      state.player.y = previewRound.groundY - 48;
      state.police.type = previewRound.pursuerType;
      state.police.x = 34 + Math.sin(state.time * 2) * 8;

      if (state.mode === 'victory') {
        state.victoryFireworksTimer -= dt;
        if (state.victoryFireworksTimer <= 0) {
          state.victoryFireworksTimer = 0.45;
          const fx = 80 + Math.random() * 480;
          const fy = 40 + Math.random() * 115;
          const colors = ['#f2ca6b', '#49d17f', '#e03c8a', '#2ec4db', '#ff8a2b'];
          const col = colors[Math.floor(Math.random() * colors.length)];
          spawnParticles(fx, fy, 20, col, -120, 120, -120, 120, 3, 0.8);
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
    state.score += dx * 0.095 * (p.boostTimer > 0 ? 2 : 1);
    state.gas = Math.min(100, state.gas + dt * 2.8);

    p.wheelAngle += (state.speed * wdt) * 0.11;
    if (p.boostTimer > 0 && Math.random() < 0.72) {
      spawnParticles(p.x - 14, p.y + 31, 2, '#ff8a2b', -190, -80, -35, 35, 3, 0.25);
    } else if (p.onGround && Math.random() < 0.25) {
      const dustCol = round.theme === 'dhaka' ? '#4fc9de' : (round.theme === 'village' ? '#bfa07a' : '#9eab9e');
      spawnParticles(p.x + 10, p.y + 45, 1, dustCol, -75, -25, -24, 4, 3, 0.28);
    }

    // --- Physics & Input ---
    if (p.onGround) p.coyoteTimer = 0.095;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (p.jumpBuffer > 0) {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      if (p.coyoteTimer > 0) {
        executeJump(-398, false);
      }
    }

    const wantDuck = keys.duck || swipeDuckTimer > 0;
    const wasDucking = p.ducking;
    p.ducking = wantDuck && p.onGround;
    if (p.ducking && !wasDucking) audio.playDuck();
    if (p.ducking && Math.random() < 0.35) {
      spawnParticles(p.x + 16, p.y + 45, 1, '#f2ca6b', -110, -45, -35, -8, 2, 0.2);
    }
    if (wantDuck && !p.onGround && p.vy < 390) {
      p.vy += 1650 * dt;
    }

    let grav = 1120;
    if (keys.jump && p.jumpHoldTimer > 0 && p.vy < 0) {
      grav = 590;
      p.jumpHoldTimer -= dt;
    } else {
      p.jumpHoldTimer = 0;
    }

    const prevBottom = p.y + 48;
    p.vy += grav * dt;
    p.y += p.vy * dt;

    let landedSurfaceY = round.groundY;
    p.ridingRoof = false;
    let overGap = false;

    for (const o of state.obstacles) {
      if (o.gap && p.x + 48 > o.x + 8 && p.x + 18 < o.x + o.w - 8) {
        overGap = true;
      }
      if (o.rideable && !o.cleared) {
        if (p.x + 52 > o.x + 4 && p.x + 14 < o.x + o.w - 4) {
          if (p.vy >= 0 && prevBottom <= o.y + 14 && p.y + 48 >= o.y) {
            landedSurfaceY = Math.min(landedSurfaceY, o.y);
            p.ridingRoof = true;
          }
        }
      }
    }

    if (!overGap || p.ridingRoof) {
      if (p.y + 48 >= landedSurfaceY) {
        if (!p.onGround && p.vy > 150) {
          p.squash = 0.65;
          if (p.ridingRoof) {
            state.score += 35;
            addFloatText(p.x + 18, p.y - 8, 'ROOF RIDE! +35', '#49d17f');
          }
        }
        p.y = landedSurfaceY - 48;
        p.vy = 0;
        p.onGround = true;
      } else {
        p.onGround = false;
      }
    } else {
      p.onGround = false;
      if (p.y > round.groundY + 10) {
        p.y = round.groundY - 54;
        p.vy = -320;
        hurtPlayer('SPLASH! RIVER GAP!', true, 22);
        if (state.mode !== 'playing') return;
      }
    }

    const targetTilt = p.onGround ? (p.boostTimer > 0 ? -0.1 : 0) : Math.max(-0.28, Math.min(0.22, p.vy * 0.00052));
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
    const targetCopX = 94 - state.policeDist * 1.5;
    state.police.x += (targetCopX - state.police.x) * Math.min(1, dt * 5);

    // --- Spawning ---
    if (!state.finaleSpawned) {
      if (state.distance >= round.length - 480) {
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
        o.vy += 680 * dt;
        o.y += o.vy * dt;
      }

      if (o.finale && !o.cleared && p.x + 48 >= o.x + 16) {
        o.cleared = true;
        triggerRoundClear();
        return;
      }

      if (!o.cleared && !o.gap && !o.finale) {
        const oBox = { x: o.x + 4, y: o.y + 3, w: Math.max(6, o.w - 8), h: Math.max(6, o.h - 6) };

        if (o.ramp) {
          if (rectsOverlap(pBox, oBox) && p.vy >= -55) {
            o.cleared = true;
            executeJump(-488, false);
            audio.playRampLaunch();
            state.policeDist = Math.min(96, state.policeDist + 10);
            state.gas = Math.min(100, state.gas + 10);
            state.score += 100;
            addFloatText(p.x + 16, p.y - 16, 'RAMP LAUNCH! +100', '#f2ca6b');
          }
        } else if (rectsOverlap(pBox, oBox)) {
          const safelyOnRoof = o.rideable && p.y + 48 <= o.y + 12;
          if (!safelyOnRoof) {
            if (p.boostTimer > 0) {
              o.cleared = true;
              audio.playSmash();
              triggerShake(4.5, 0.14);
              vibrate(16);
              state.score += 150;
              spawnParticles(o.x + o.w * 0.5, o.y + o.h * 0.5, 18, '#ff9d3b', -55, 200, -170, 15, 4, 0.45);
              addFloatText(o.x, o.y - 14, 'SMASH! +150', '#ff9d3b');
            } else if (o.soft) {
              o.cleared = true;
              hurtPlayer(o.kind === 'puddle' ? 'MUD SPLASH!' : 'BUMPED!', false, 14);
            } else if (p.invulnTimer <= 0) {
              o.cleared = true;
              hurtPlayer(o.overhead ? 'DUCK WITH ↓!' : 'CRASH! -1 ♥', true, 20);
              if (state.mode !== 'playing') return;
            }
          }
        }

        // Close Shave Near-Miss
        if (!o.shaved && !o.cleared && !o.ramp && o.x + o.w < p.x + 11) {
          o.shaved = true;
          const vertGap = o.overhead
            ? Math.abs(pBox.y - (o.y + o.h))
            : Math.abs((pBox.y + pBox.h) - o.y);
          if (vertGap < 46) {
            state.closeShaves++;
            state.combo++;
            const bonus = 75 * Math.min(5, state.combo);
            state.score += bonus;
            state.gas = Math.min(100, state.gas + 12);
            state.policeDist = Math.min(96, state.policeDist + 5);
            audio.playCloseShave();
            addFloatText(p.x + 16, p.y - 18, 'CLOSE SHAVE! +12 GAS', '#49d17f');
            spawnParticles(p.x + 34, p.y + 24, 9, '#f2ca6b', -55, 80, -80, 25, 3, 0.35);
          }
        }
      }

      if (o.x + o.w < -140 || o.y > H + 80) {
        state.obstacles.splice(i, 1);
      }
    }

    // --- Collectibles ---
    for (let i = state.collectibles.length - 1; i >= 0; i--) {
      const c = state.collectibles[i];
      c.x -= state.speed * wdt;
      const cBox = { x: c.x - 3, y: c.y - 3, w: 18, h: 18 };
      if (rectsOverlap(pBox, cBox)) {
        if (c.kind === 'coin') {
          state.coins++;
          state.score += 50;
          state.gas = Math.min(100, state.gas + 3);
          audio.playCoin();
          spawnParticles(c.x + 5, c.y + 5, 6, '#f2ca6b', -55, 55, -80, 15, 2, 0.3);
        } else if (c.kind === 'gas') {
          state.gas = Math.min(100, state.gas + 32);
          state.score += 100;
          audio.playGas();
          addFloatText(c.x, c.y - 8, '+32 CNG GAS!', '#49d17f');
          spawnParticles(c.x + 5, c.y + 5, 11, '#49d17f', -70, 70, -95, 20, 3, 0.4);
        } else if (c.kind === 'cha') {
          state.hearts = Math.min(3, state.hearts + 1);
          state.gas = Math.min(100, state.gas + 20);
          state.score += 150;
          audio.playGas();
          addFloatText(c.x, c.y - 10, 'GARAM CHA! +1 ♥', '#e8a848');
          spawnParticles(c.x + 5, c.y + 5, 13, '#f5c76b', -70, 70, -95, 20, 3, 0.45);
        }
        state.collectibles.splice(i, 1);
        continue;
      }
      if (c.x < -40) state.collectibles.splice(i, 1);
    }

    // Horn Shockwaves
    for (let i = state.hornWaves.length - 1; i >= 0; i--) {
      const hw = state.hornWaves[i];
      hw.r += dt * 420;
      hw.life -= dt;
      if (hw.life <= 0) state.hornWaves.splice(i, 1);
    }

    updateParticles(dt);

    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= dt * 32;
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
      pt.vy += 320 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  function render() {
    const round = state.mode === 'title' ? ROUNDS[selectedStage] : getRound();
    ctx.save();

    if (state.shakeTimer > 0) {
      const sx = Math.round((Math.random() * 2 - 1) * state.shakeMag);
      const sy = Math.round((Math.random() * 2 - 1) * state.shakeMag);
      ctx.translate(sx, sy);
    }

    // 1. Moody Earthy Parallax World
    window.Backgrounds.drawWorld(ctx, round, state.camX, state.time, round.groundY);

    // 2. Obstacles & Collectibles
    for (const o of state.obstacles) window.PixelArt.drawObstacle(ctx, o, state.time);
    for (const c of state.collectibles) window.PixelArt.drawCollectible(ctx, c, state.time);

    // 3. Police Pursuer
    window.PixelArt.drawPolice(ctx, state.police, state.time, round.groundY);

    // 4. Soft Ground Shadow under Bijli
    const shadowScale = Math.max(0.35, 1 - (round.groundY - (state.player.y + 48)) / 145);
    ctx.fillStyle = 'rgba(10, 14, 10, 0.36)';
    ctx.fillRect(
      Math.round(state.player.x + 11 + (1 - shadowScale) * 22),
      round.groundY - 3,
      Math.round(48 * shadowScale),
      5
    );

    // 5. Raju + "Bijli" CNG Auto-Rickshaw
    const isDim = round.theme === 'dhaka' || round.theme === 'highway';
    window.PixelArt.drawCNG(ctx, state.player, state.time, isDim);

    // 6. Horn Sonic Shockwaves
    for (const hw of state.hornWaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, hw.life / 0.55);
      ctx.strokeStyle = '#f2ca6b';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(hw.x | 0, hw.y | 0, hw.r | 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fff8e0';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(hw.x | 0, hw.y | 0, Math.max(3, (hw.r - 8) | 0), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 7. Particles
    for (const pt of state.particles) {
      ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife);
      ctx.fillStyle = pt.color;
      ctx.fillRect(pt.x | 0, pt.y | 0, pt.size, pt.size);
    }
    ctx.globalAlpha = 1;

    // 8. Moody Volumetric Sunbeams, Foreground Depth Silhouettes, Rain & Earthy Vignette!
    window.Backgrounds.drawAtmosphere(ctx, round, state.camX, state.time);

    // Speed lines during CNG Boost
    if (state.mode === 'playing' && state.player.boostTimer > 0) {
      ctx.fillStyle = 'rgba(255, 240, 175, 0.34)';
      for (let i = 0; i < 12; i++) {
        const ly = (i * 34 + Math.floor(state.time * 150)) % H;
        const lx = ((i * 107 - state.time * 1150) % W + W) % W;
        ctx.fillRect(lx | 0, ly | 0, 52, 1);
      }
    }

    // Warm Golden Tea Break Focus Filter
    if (state.mode === 'playing' && state.player.teaTimer > 0) {
      ctx.fillStyle = 'rgba(232, 172, 72, 0.14)';
      ctx.fillRect(0, 0, W, H);
    }

    // 9. Floating Score & Stunt Text
    ctx.font = 'bold 10px monospace';
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = '#09120e';
      ctx.fillText(ft.text, (ft.x | 0) + 1, (ft.y | 0) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x | 0, ft.y | 0);
    }
    ctx.globalAlpha = 1;

    // 10. Pixel HUD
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

  // --- Controls, Pause & First-Class Touch Gestures ---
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
    document.getElementById('btn-mute-title').textContent = audio.muted ? '🔇 SOUND: OFF' : '🔊 SOUND: ON';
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

  // First-Class Full-Screen Touch Gestures (Tap/Hold Right = Hop, Swipe Up = Hop/Spring, Swipe Down / Hold Left = Duck!)
  const activeTouches = new Map();
  touchSurface.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    const rect = touchSurface.getBoundingClientRect();
    const relX = (e.clientX - rect.left) / rect.width;
    const isRightSide = relX >= 0.42;

    activeTouches.set(e.pointerId, {
      startX: e.clientX,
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
        useAbility(3); // Mid-air swipe up triggers Spring Jump!
      } else {
        requestJump();
        keys.jump = true;
      }
    } else if (dy > 28) {
      t.swiped = true;
      keys.jump = false;
      swipeDuckTimer = 0.55; // Smooth timed duck after swipe down!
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

  // Stage Select Chips
  stageChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedStage = Number(chip.dataset.stage);
      stageChips.forEach((c) => c.classList.toggle('active', c === chip));
    });
  });

  // Navigation & Action Buttons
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

  // Ability HUD Buttons (multi-touch safe!)
  abButtons.forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      useAbility(i);
    });
  });

  // Ergonomic Dual-Thumb Pads (HOP & DUCK)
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
