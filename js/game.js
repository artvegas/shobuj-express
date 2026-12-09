// Shobuj Express: Dhaka Dash — Main Game Engine & Loop
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;

  const W = 480;
  const H = 270;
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
  const stageBanner = document.getElementById('stage-banner');

  const abButtons = [0, 1, 2, 3].map((i) => document.getElementById(`ab-${i}`));
  const stageChips = Array.from(document.querySelectorAll('.stage-chip'));

  let selectedStage = 0;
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

  // Core Game State
  const state = {
    mode: 'title', // title | playing | paused | clear | gameover | victory
    roundIdx: 0,
    time: 0,
    camX: 0,
    distance: 0,
    speed: 160,
    slowdownTimer: 0,
    score: 0,
    coins: 0,
    closeShaves: 0,
    combo: 0,
    hearts: 3,
    gas: 65,
    policeDist: 56, // 0 = busted, 100 = far behind
    shakeTimer: 0,
    shakeMag: 0,
    finaleSpawned: false,
    spawnTimer: 1.0,
    bannerTimer: 0,
    victoryFireworksTimer: 0,

    player: {
      x: 112,
      y: 189,
      vy: 0,
      w: 50,
      h: 35,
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
      x: 24,
      type: 'moto',
      stunTimer: 0
    },

    obstacles: [],
    collectibles: [],
    particles: [],
    hornWaves: [],
    floatingTexts: []
  };

  // Input State
  const keys = {
    jump: false,
    duck: false
  };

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

  function showStageBanner(round) {
    document.getElementById('banner-round').textContent = `ROUND ${round.num} / 5`;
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

    state.player.x = 112;
    state.player.y = round.groundY - 35;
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
    state.police.x = 24;

    state.obstacles = [];
    state.collectibles = [];
    state.particles = [];
    state.hornWaves = [];
    state.floatingTexts = [];

    // Seed welcoming initial line of coins so player feels instant momentum!
    for (let i = 0; i < 4; i++) {
      state.collectibles.push({
        kind: 'coin',
        x: 260 + i * 24,
        y: round.groundY - 22,
        seed: i * 0.7
      });
    }

    hideAllOverlays();
    hudControls.classList.remove('hidden');
    showStageBanner(round);
    audio.slowMo = false;
    audio.startMusic(roundIdx);
  }

  function addFloatText(x, y, text, color = '#ffe052') {
    state.floatingTexts.push({ x, y, text, color, life: 1.05, maxLife: 1.05 });
  }

  function spawnParticles(x, y, count, color, vxMin, vxMax, vyMin, vyMax, size = 2, life = 0.45) {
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

  function triggerShake(mag = 4, dur = 0.22) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTimer = Math.max(state.shakeTimer, dur);
  }

  // Trigger Jump / Bunny-Hop
  function requestJump() {
    if (state.mode !== 'playing') return;
    state.player.jumpBuffer = 0.13;
  }

  function executeJump(impulse = -295, isSpring = false) {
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
      spawnParticles(p.x + 24, p.y + 34, 14, '#34e07c', -70, 50, 10, 95, 2, 0.45);
      spawnParticles(p.x + 24, p.y + 34, 8, '#f7c948', -50, 50, -30, 50, 2, 0.4);
    } else {
      audio.playJump();
      spawnParticles(p.x + 14, p.y + 34, 6, '#e0c9a6', -60, -10, -25, 10, 2, 0.3);
    }
  }

  // Trigger any of the 4 Special Abilities
  function useAbility(index) {
    if (state.mode !== 'playing') return;
    const ab = ABILITIES[index];
    if (!ab) return;
    if (state.gas < ab.cost) {
      addFloatText(state.player.x + 16, state.player.y - 8, 'NEED GAS!', '#ff6b6b');
      return;
    }

    const p = state.player;
    state.gas = Math.max(0, state.gas - ab.cost);

    if (ab.id === 'boost') {
      p.boostTimer = ab.duration;
      state.policeDist = Math.min(96, state.policeDist + 26);
      audio.playBoost();
      triggerShake(3.5, 0.25);
      addFloatText(p.x + 12, p.y - 10, '🔥 CNG BOOST!', '#ff9d3b');
      spawnParticles(p.x - 4, p.y + 22, 18, '#ff7711', -180, -60, -45, 45, 3, 0.45);
      spawnParticles(p.x - 4, p.y + 22, 10, '#5cf2ff', -160, -50, -30, 30, 2, 0.35);
    } else if (ab.id === 'horn') {
      audio.playHorn();
      triggerShake(2.5, 0.16);
      state.hornWaves.push({ x: p.x + 36, y: p.y + 18, r: 8, maxR: 155, life: 0.55 });
      state.police.stunTimer = 2.4;
      state.policeDist = Math.min(96, state.policeDist + 18);
      addFloatText(p.x + 18, p.y - 12, '📢 PEE-PEE BLAST!', '#ffe052');

      // Startle cows & smash brittle obstacles ahead!
      for (const o of state.obstacles) {
        if (o.x > p.x - 20 && o.x < p.x + 250 && !o.cleared && o.kind !== 'finale_gate') {
          if (o.kind === 'cow') {
            o.scared = true;
            o.cleared = true;
            o.vy = -170;
            state.score += 100;
            addFloatText(o.x, o.y - 12, 'MOO! +100', '#ffe052');
          } else if (['haystack', 'jackfruit', 'cones', 'tire', 'barricade'].includes(o.kind)) {
            o.cleared = true;
            state.score += 120;
            spawnParticles(o.x + o.w * 0.5, o.y + o.h * 0.5, 14, '#f7c948', -60, 120, -110, -20, 3, 0.5);
            addFloatText(o.x, o.y - 8, 'CLEARED! +120', '#ffe052');
          }
        }
      }
    } else if (ab.id === 'tea') {
      p.teaTimer = ab.duration;
      audio.slowMo = true;
      audio.playTeaSlowMo();
      addFloatText(p.x + 10, p.y - 12, '☕ GARAM CHA FOCUS!', '#ffcf66');
      spawnParticles(p.x + 34, p.y + 10, 12, '#ffe49e', -30, 40, -70, -15, 2, 0.65);
    } else if (ab.id === 'spring') {
      executeJump(-415, true);
      addFloatText(p.x + 14, p.y - 12, '🌀 SPRING HOP!', '#34e07c');
    }
  }

  // Obstacle & Collectible Spawner per Round
  function spawnWave(round) {
    const gY = round.groundY;
    const pool = round.obstacles;
    const kind = pool[Math.floor(Math.random() * pool.length)];
    const sx = W + 24;

    const defs = {
      puddle:        { w: 42, h: 8,  y: gY - 4,  soft: true },
      oil_slick:     { w: 44, h: 8,  y: gY - 4,  soft: true },
      cow:           { w: 30, h: 24, y: gY - 24, hard: true },
      haystack:      { w: 28, h: 20, y: gY - 20, hard: true },
      ramp:          { w: 44, h: 16, y: gY - 16, ramp: true },
      awning:        { w: 58, h: 14, y: gY - 35, overhead: true }, // duck under!
      jackfruit:     { w: 16, h: 14, y: gY - 14, soft: true, rollSpeed: 38 },
      stall:         { w: 36, h: 22, y: gY - 22, rideable: true, hardSide: true },
      van:           { w: 44, h: 22, y: gY - 22, rideable: true, hardSide: true },
      ferry_gap:     { w: 48, h: 24, y: gY,      gap: true },
      crate_stack:   { w: 42, h: 26, y: gY - 26, rideable: true, hardSide: true },
      hanging_cargo: { w: 46, h: 16, y: gY - 37, overhead: true }, // duck under!
      truck:         { w: 74, h: 32, y: gY - 32, rideable: true, hardSide: true, rollSpeed: 20 },
      toll_bar:      { w: 56, h: 12, y: gY - 33, overhead: true }, // duck under!
      cones:         { w: 22, h: 14, y: gY - 14, soft: true },
      tire:          { w: 15, h: 15, y: gY - 15, soft: true, rollSpeed: 52 },
      brtc_bus:      { w: 86, h: 42, y: gY - 42, rideable: true, hardSide: true, rollSpeed: 16 },
      rickshaw:      { w: 34, h: 24, y: gY - 24, hard: true, rollSpeed: 14 },
      barricade:     { w: 28, h: 20, y: gY - 20, hard: true },
      spike_strip:   { w: 32, h: 9,  y: gY - 9,  hard: true },
      neon_sign_low: { w: 52, h: 14, y: gY - 35, overhead: true } // duck under!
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

    // Spawn enticing coin arcs & CNG gas canisters tailored to the obstacle!
    if (obs.ramp) {
      for (let i = 0; i < 4; i++) {
        state.collectibles.push({
          kind: i === 2 ? 'gas' : 'coin',
          x: sx + 48 + i * 24,
          y: gY - 64 - Math.sin((i / 3) * Math.PI) * 28,
          seed: i
        });
      }
    } else if (obs.rideable) {
      // Reward rooftop hops with high Taka coins + occasional Gas Canister!
      const count = obs.w >= 70 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        state.collectibles.push({
          kind: (i === count - 1 && Math.random() < 0.45) ? 'gas' : 'coin',
          x: sx + 12 + i * 18,
          y: obs.y - 18,
          seed: i * 0.9
        });
      }
    } else if (obs.overhead) {
      // Low coin line encouraging Squeeze-Duck underneath!
      for (let i = 0; i < 3; i++) {
        state.collectibles.push({
          kind: 'coin',
          x: sx + 8 + i * 18,
          y: gY - 13,
          seed: i
        });
      }
    } else if (Math.random() < 0.65) {
      // Arc over obstacle
      const pickup = Math.random() < 0.28 ? 'gas' : (state.hearts < 3 && Math.random() < 0.14 ? 'cha' : 'coin');
      state.collectibles.push({
        kind: pickup,
        x: sx + obs.w * 0.5 - 4,
        y: gY - 52,
        seed: Math.random() * 5
      });
    }
  }

  function spawnFinaleGate(round) {
    state.finaleSpawned = true;
    addFloatText(W * 0.5 - 50, 82, `★ ${round.finaleName} AHEAD! ★`, '#34e07c');
    // Pre-finale launch ramp right before the finish arch!
    state.obstacles.push({
      kind: 'ramp',
      x: W + 16,
      y: round.groundY - 16,
      w: 44,
      h: 16,
      ramp: true,
      seed: 0,
      shaved: true,
      cleared: false
    });
    state.obstacles.push({
      kind: 'finale_gate',
      x: W + 92,
      y: round.groundY - 10,
      w: 44,
      h: 12,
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
      return { x: p.x + 8, y: p.y + 18, w: 34, h: 15 };
    }
    return { x: p.x + 8, y: p.y + 7, w: 34, h: 26 };
  }

  function hurtPlayer(reasonText, loseHeart, policeDrop) {
    const p = state.player;
    state.combo = 0;
    state.slowdownTimer = 0.55;
    state.policeDist = Math.max(0, state.policeDist - policeDrop);
    triggerShake(loseHeart ? 5 : 3, 0.24);

    if (loseHeart) {
      state.hearts = Math.max(0, state.hearts - 1);
      p.invulnTimer = 1.15;
      audio.playHit();
      spawnParticles(p.x + 28, p.y + 20, 14, '#ff5252', -90, 90, -110, 20, 3, 0.5);
      addFloatText(p.x + 12, p.y - 10, reasonText, '#ff6b6b');
    } else {
      audio.playSplash();
      spawnParticles(p.x + 28, p.y + 32, 10, '#c48d56', -80, 60, -85, -10, 2, 0.4);
      addFloatText(p.x + 12, p.y - 10, reasonText, '#ffbe4f');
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
    if (state.score > bestScore) {
      saveBestScore(state.score);
    }
    document.getElementById('gameover-reason').textContent = reason;
    document.getElementById('go-score').textContent = Math.floor(state.score);
    document.getElementById('go-best').textContent = bestScore;
    document.getElementById('go-round').textContent = `${state.roundIdx + 1} / 5`;
    hudControls.classList.add('hidden');
    gameoverOverlay.classList.remove('hidden');
  }

  function triggerRoundClear() {
    const round = getRound();
    audio.slowMo = false;
    audio.stopMusic();
    state.score += 500 + state.hearts * 150;
    if (state.score > bestScore) {
      saveBestScore(state.score);
    }
    hudControls.classList.add('hidden');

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

  // Main Update Step
  function update(rawDt) {
    if (state.mode === 'paused') return;

    const dt = Math.min(0.05, rawDt);
    state.time += dt;

    // Live animated attract background on Title / Clear / Victory screens!
    if (state.mode !== 'playing') {
      const previewRound = state.mode === 'title' ? ROUNDS[selectedStage] : getRound();
      state.camX += dt * (previewRound.baseSpeed * 0.55);
      state.player.wheelAngle += dt * 12;
      state.player.y = previewRound.groundY - 35;
      state.police.type = previewRound.pursuerType;
      state.police.x = 26 + Math.sin(state.time * 2) * 6;

      if (state.mode === 'victory') {
        state.victoryFireworksTimer -= dt;
        if (state.victoryFireworksTimer <= 0) {
          state.victoryFireworksTimer = 0.45;
          const fx = 60 + Math.random() * 360;
          const fy = 30 + Math.random() * 90;
          const colors = ['#ffe052', '#34e07c', '#ff47b6', '#3bf4fb', '#ff8a2b'];
          const col = colors[Math.floor(Math.random() * colors.length)];
          spawnParticles(fx, fy, 18, col, -90, 90, -90, 90, 2, 0.8);
        }
        updateParticles(dt);
      }
      return;
    }

    const round = getRound();
    const p = state.player;

    // Banner countdown
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) stageBanner.classList.add('hidden');
    }

    // Tea Break Slow-Mo affects world flow while keeping player responsive!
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

    // Compute forward speed
    const progress = Math.min(1, state.distance / round.length);
    let targetSpeed = round.baseSpeed + (round.maxSpeed - round.baseSpeed) * progress;
    if (p.boostTimer > 0) targetSpeed *= 1.58;
    else if (state.slowdownTimer > 0) targetSpeed *= 0.68;
    state.speed += (targetSpeed - state.speed) * Math.min(1, dt * 6);

    const dx = state.speed * wdt;
    state.camX += dx;
    state.distance += dx;
    state.score += dx * 0.12 * (p.boostTimer > 0 ? 2 : 1);

    // Passive slight gas regeneration so abilities never feel dead
    state.gas = Math.min(100, state.gas + dt * 2.8);

    // Wheel spin & dust/boost trail
    p.wheelAngle += (state.speed * wdt) * 0.14;
    if (p.boostTimer > 0 && Math.random() < 0.7) {
      spawnParticles(p.x - 10, p.y + 23, 2, '#ff8a2b', -140, -60, -25, 25, 2, 0.25);
    } else if (p.onGround && Math.random() < 0.25) {
      const dustCol = round.theme === 'dhaka' ? '#5cf2ff' : (round.theme === 'village' ? '#d9a76a' : '#b8c4cc');
      spawnParticles(p.x + 8, p.y + 33, 1, dustCol, -55, -20, -18, 2, 2, 0.28);
    }

    // --- Player Input & Physics ---
    if (p.onGround) p.coyoteTimer = 0.09;
    else p.coyoteTimer = Math.max(0, p.coyoteTimer - dt);

    if (p.jumpBuffer > 0) {
      p.jumpBuffer = Math.max(0, p.jumpBuffer - dt);
      if (p.coyoteTimer > 0) {
        executeJump(-298, false);
      }
    }

    // Duck / Two-Wheel Squeeze (on ground) or Fast-Drop (in air)
    const wasDucking = p.ducking;
    p.ducking = keys.duck && p.onGround;
    if (p.ducking && !wasDucking) {
      audio.playDuck();
    }
    if (p.ducking && Math.random() < 0.35) {
      spawnParticles(p.x + 12, p.y + 33, 1, '#ffe052', -85, -35, -25, -5, 1, 0.2);
    }
    if (keys.duck && !p.onGround && p.vy < 290) {
      p.vy += 1200 * dt; // snappy fast-drop!
    }

    // Variable jump height while holding Jump
    let grav = 840;
    if (keys.jump && p.jumpHoldTimer > 0 && p.vy < 0) {
      grav = 440;
      p.jumpHoldTimer -= dt;
    } else {
      p.jumpHoldTimer = 0;
    }

    const prevBottom = p.y + 35;
    p.vy += grav * dt;
    p.y += p.vy * dt;

    // Ground & Rooftop Resolution
    let landedSurfaceY = round.groundY;
    p.ridingRoof = false;

    // Check if over an open ferry gap
    let overGap = false;
    for (const o of state.obstacles) {
      if (o.gap && p.x + 36 > o.x + 6 && p.x + 14 < o.x + o.w - 6) {
        overGap = true;
      }
      // Rideable rooftops (trucks, stalls, crates, red BRTC double-decker buses!)
      if (o.rideable && !o.cleared) {
        if (p.x + 38 > o.x + 3 && p.x + 10 < o.x + o.w - 3) {
          if (p.vy >= 0 && prevBottom <= o.y + 10 && p.y + 35 >= o.y) {
            landedSurfaceY = Math.min(landedSurfaceY, o.y);
            p.ridingRoof = true;
          }
        }
      }
    }

    if (!overGap || p.ridingRoof) {
      if (p.y + 35 >= landedSurfaceY) {
        if (!p.onGround && p.vy > 120) {
          p.squash = 0.65;
          if (p.ridingRoof) {
            state.score += 35;
            addFloatText(p.x + 14, p.y - 6, 'ROOF RIDE! +35', '#34e07c');
          }
        }
        p.y = landedSurfaceY - 35;
        p.vy = 0;
        p.onGround = true;
      } else {
        p.onGround = false;
      }
    } else {
      p.onGround = false;
      // Fell into Meghna river gap!
      if (p.y > round.groundY + 8) {
        p.y = round.groundY - 40;
        p.vy = -240;
        hurtPlayer('SPLASH! RIVER GAP!', true, 22);
        if (state.mode !== 'playing') return;
      }
    }

    // Smooth tilt & squash recovery
    const targetTilt = p.onGround ? (p.boostTimer > 0 ? -0.1 : 0) : Math.max(-0.28, Math.min(0.22, p.vy * 0.0007));
    p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 11);
    p.squash += (0 - p.squash) * Math.min(1, dt * 12);

    // --- Elastic Police Pursuit Logic ---
    if (state.police.stunTimer > 0) {
      state.policeDist = Math.min(95, state.policeDist + dt * 9);
    } else if (p.boostTimer > 0) {
      state.policeDist = Math.min(96, state.policeDist + dt * 14);
    } else if (state.slowdownTimer > 0) {
      state.policeDist = Math.max(0, state.policeDist - dt * 18);
    } else {
      // Gentle tension: sirens slowly creep if you don't use boosts/ramps/shaves
      state.policeDist = Math.max(8, state.policeDist - dt * (round.policeBaseSpeed * 2.2));
    }
    const targetCopX = 72 - state.policeDist * 1.15;
    state.police.x += (targetCopX - state.police.x) * Math.min(1, dt * 5);

    // --- Spawning Obstacles & Finale ---
    if (!state.finaleSpawned) {
      if (state.distance >= round.length - 360) {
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

    // --- Obstacles Update & Collision ---
    const pBox = getPlayerHitbox();
    for (let i = state.obstacles.length - 1; i >= 0; i--) {
      const o = state.obstacles[i];
      o.x -= (state.speed + o.rollSpeed) * wdt;
      if (o.scared) {
        o.vy += 520 * dt;
        o.y += o.vy * dt;
      }

      if (o.finale && !o.cleared && p.x + 36 >= o.x + 12) {
        o.cleared = true;
        triggerRoundClear();
        return;
      }

      if (!o.cleared && !o.gap && !o.finale) {
        const oBox = { x: o.x + 3, y: o.y + 2, w: Math.max(4, o.w - 6), h: Math.max(4, o.h - 4) };

        if (o.ramp) {
          if (rectsOverlap(pBox, oBox) && p.vy >= -40) {
            o.cleared = true;
            executeJump(-365, false);
            audio.playRampLaunch();
            state.policeDist = Math.min(96, state.policeDist + 10);
            state.gas = Math.min(100, state.gas + 10);
            state.score += 100;
            addFloatText(p.x + 12, p.y - 12, 'RAMP LAUNCH! +100', '#ffe052');
          }
        } else if (rectsOverlap(pBox, oBox)) {
          // Safe if riding on top of a rideable vehicle/stall!
          const safelyOnRoof = o.rideable && p.y + 35 <= o.y + 9;
          if (!safelyOnRoof) {
            if (p.boostTimer > 0) {
              // Smash right through during CNG Boost!
              o.cleared = true;
              audio.playSmash();
              triggerShake(3.5, 0.14);
              state.score += 150;
              spawnParticles(o.x + o.w * 0.5, o.y + o.h * 0.5, 16, '#ff9d3b', -40, 150, -130, 10, 3, 0.45);
              addFloatText(o.x, o.y - 10, 'SMASH! +150', '#ff9d3b');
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

        // Close Shave Detection!
        if (!o.shaved && !o.cleared && !o.ramp && o.x + o.w < p.x + 8) {
          o.shaved = true;
          const vertGap = o.overhead
            ? Math.abs(pBox.y - (o.y + o.h))
            : Math.abs((pBox.y + pBox.h) - o.y);
          if (vertGap < 34) {
            state.closeShaves++;
            state.combo++;
            const bonus = 75 * Math.min(5, state.combo);
            state.score += bonus;
            state.gas = Math.min(100, state.gas + 12);
            state.policeDist = Math.min(96, state.policeDist + 5);
            audio.playCloseShave();
            addFloatText(p.x + 12, p.y - 14, `CLOSE SHAVE! +12 GAS`, '#34e07c');
            spawnParticles(p.x + 26, p.y + 18, 8, '#ffe052', -40, 60, -60, 20, 2, 0.35);
          }
        }
      }

      if (o.x + o.w < -100 || o.y > H + 60) {
        state.obstacles.splice(i, 1);
      }
    }

    // --- Collectibles ---
    for (let i = state.collectibles.length - 1; i >= 0; i--) {
      const c = state.collectibles[i];
      c.x -= state.speed * wdt;
      const cBox = { x: c.x - 2, y: c.y - 2, w: 14, h: 14 };
      if (rectsOverlap(pBox, cBox)) {
        if (c.kind === 'coin') {
          state.coins++;
          state.score += 50;
          state.gas = Math.min(100, state.gas + 3);
          audio.playCoin();
          spawnParticles(c.x + 4, c.y + 4, 6, '#ffe052', -40, 40, -60, 10, 2, 0.3);
        } else if (c.kind === 'gas') {
          state.gas = Math.min(100, state.gas + 32);
          state.score += 100;
          audio.playGas();
          addFloatText(c.x, c.y - 6, '+32 CNG GAS!', '#34e07c');
          spawnParticles(c.x + 4, c.y + 4, 10, '#34e07c', -55, 55, -75, 15, 2, 0.4);
        } else if (c.kind === 'cha') {
          state.hearts = Math.min(3, state.hearts + 1);
          state.gas = Math.min(100, state.gas + 20);
          state.score += 150;
          audio.playGas();
          addFloatText(c.x, c.y - 8, 'GARAM CHA! +1 ♥', '#ffae42');
          spawnParticles(c.x + 4, c.y + 4, 12, '#ffcf66', -55, 55, -75, 15, 2, 0.45);
        }
        state.collectibles.splice(i, 1);
        continue;
      }
      if (c.x < -30) state.collectibles.splice(i, 1);
    }

    // --- Horn Shockwaves ---
    for (let i = state.hornWaves.length - 1; i >= 0; i--) {
      const hw = state.hornWaves[i];
      hw.r += dt * 320;
      hw.life -= dt;
      if (hw.life <= 0) state.hornWaves.splice(i, 1);
    }

    updateParticles(dt);

    // Floating Texts
    for (let i = state.floatingTexts.length - 1; i >= 0; i--) {
      const ft = state.floatingTexts[i];
      ft.y -= dt * 24;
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
      pt.vy += 240 * dt;
      pt.life -= dt;
      if (pt.life <= 0) state.particles.splice(i, 1);
    }
  }

  // Main Render Step
  function render() {
    const round = state.mode === 'title' ? ROUNDS[selectedStage] : getRound();
    ctx.save();

    // Screen Shake
    if (state.shakeTimer > 0) {
      const sx = Math.round((Math.random() * 2 - 1) * state.shakeMag);
      const sy = Math.round((Math.random() * 2 - 1) * state.shakeMag);
      ctx.translate(sx, sy);
    }

    // 1. Parallax World
    window.Backgrounds.drawWorld(ctx, round, state.camX, state.time, round.groundY);

    // 2. Obstacles & Collectibles
    for (const o of state.obstacles) {
      window.PixelArt.drawObstacle(ctx, o, state.time);
    }
    for (const c of state.collectibles) {
      window.PixelArt.drawCollectible(ctx, c, state.time);
    }

    // 3. Police Pursuer
    window.PixelArt.drawPolice(ctx, state.police, state.time, round.groundY);

    // 4. Ground shadow beneath Bijli
    const shadowScale = Math.max(0.35, 1 - (round.groundY - (state.player.y + 35)) / 110);
    ctx.fillStyle = 'rgba(0,0,0,0.32)';
    ctx.fillRect(
      Math.round(state.player.x + 8 + (1 - shadowScale) * 16),
      round.groundY - 2,
      Math.round(36 * shadowScale),
      4
    );

    // 5. Raju + "Bijli" CNG Auto-Rickshaw!
    const isNight = round.theme === 'dhaka' || round.theme === 'highway';
    window.PixelArt.drawCNG(ctx, state.player, state.time, isNight);

    // 6. Horn Sonic Shockwave Rings
    for (const hw of state.hornWaves) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, hw.life / 0.55);
      ctx.strokeStyle = '#ffe052';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(hw.x | 0, hw.y | 0, hw.r | 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(hw.x | 0, hw.y | 0, Math.max(2, (hw.r - 6) | 0), 0, Math.PI * 2);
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

    // 8. Weather & Atmospheric Overlays
    window.Backgrounds.drawWeather(ctx, round, state.time);

    // CNG Boost speed lines!
    if (state.mode === 'playing' && state.player.boostTimer > 0) {
      ctx.fillStyle = 'rgba(255, 240, 170, 0.38)';
      for (let i = 0; i < 10; i++) {
        const ly = (i * 29 + Math.floor(state.time * 120)) % H;
        const lx = ((i * 83 - state.time * 900) % W + W) % W;
        ctx.fillRect(lx | 0, ly | 0, 38, 1);
      }
    }

    // Tea Break warm golden tint
    if (state.mode === 'playing' && state.player.teaTimer > 0) {
      ctx.fillStyle = 'rgba(255, 190, 75, 0.14)';
      ctx.fillRect(0, 0, W, H);
    }

    // 9. Floating Score / Close Shave Popups
    ctx.font = 'bold 8px monospace';
    for (const ft of state.floatingTexts) {
      ctx.globalAlpha = Math.max(0, ft.life / ft.maxLife);
      ctx.fillStyle = '#081217';
      ctx.fillText(ft.text, (ft.x | 0) + 1, (ft.y | 0) + 1);
      ctx.fillStyle = ft.color;
      ctx.fillText(ft.text, ft.x | 0, ft.y | 0);
    }
    ctx.globalAlpha = 1;

    // 10. In-Canvas Pixel HUD (only while playing or paused)
    if (state.mode === 'playing' || state.mode === 'paused') {
      window.PixelArt.drawHUD(ctx, state, round, state.time);
    }

    ctx.restore();
  }

  // Loop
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

  // --- Controls & UI Wiring ---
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
    if (['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyS'].includes(code)) {
      e.preventDefault();
    }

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
    if (code === 'ArrowDown' || code === 'KeyS') {
      keys.duck = true;
    }
    if (code === 'Digit1' || code === 'KeyJ') useAbility(0);
    if (code === 'Digit2' || code === 'KeyK') useAbility(1);
    if (code === 'Digit3' || code === 'KeyL') useAbility(2);
    if (code === 'Digit4' || code === 'ShiftLeft' || code === 'ShiftRight') useAbility(3);
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') keys.jump = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.duck = false;
  });

  // Stage Select Chips
  stageChips.forEach((chip) => {
    chip.addEventListener('click', () => {
      selectedStage = Number(chip.dataset.stage);
      stageChips.forEach((c) => c.classList.toggle('active', c === chip));
    });
  });

  // Buttons
  document.getElementById('btn-start').addEventListener('click', () => startRound(selectedStage, false));
  document.getElementById('btn-resume').addEventListener('click', togglePause);
  document.getElementById('btn-restart-pause').addEventListener('click', () => startRound(state.roundIdx, false));
  document.getElementById('btn-next-round').addEventListener('click', () => startRound(state.roundIdx + 1, true));
  document.getElementById('btn-retry').addEventListener('click', () => startRound(state.roundIdx, false));
  document.getElementById('btn-play-again').addEventListener('click', () => startRound(0, false));

  function goToTitle() {
    state.mode = 'title';
    audio.stopMusic();
    hideAllOverlays();
    hudControls.classList.add('hidden');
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

  // Ability HUD Buttons
  abButtons.forEach((btn, i) => {
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      useAbility(i);
    });
  });

  // On-Screen Hop & Duck Buttons (Touch + Mouse friendly)
  const btnJump = document.getElementById('btn-jump');
  const btnDuck = document.getElementById('btn-duck');
  btnJump.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    requestJump();
    keys.jump = true;
  });
  btnJump.addEventListener('pointerup', () => { keys.jump = false; });
  btnJump.addEventListener('pointerleave', () => { keys.jump = false; });

  btnDuck.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    keys.duck = true;
  });
  btnDuck.addEventListener('pointerup', () => { keys.duck = false; });
  btnDuck.addEventListener('pointerleave', () => { keys.duck = false; });

  // Expose tiny debug hook for automated smoke checks if needed
  window.__SHOBUJ_STATE__ = state;
})();
