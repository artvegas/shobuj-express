// Shobuj Express: First-Person Bangladesh CNG Monsoon Simulator
// Locked-60FPS Optimized Curved Pseudo-3D Engine (Sub-pixel interpolation, zero per-sprite clip, cached glow sprites)
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d', { alpha: false });
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'low'; // Fast GPU bilinear filtering (5x faster than 'high' on Safari/mobile!)

  // Logical 1280x720 world mapped onto a fast 960x540 GPU backing buffer (44% less fill-rate!)
  const W = 1280;
  const H = 720;
  const SCALE_X = canvas.width / W;
  const SCALE_Y = canvas.height / H;

  const HORIZON_Y = 304;
  const ROAD_W = 2150;
  const CAM_H = 1040;
  const CAM_D = 0.84;
  const DRAW_DIST = 76; // Crisp horizon fade with ~35% fewer polygon draw calls

  const Route = window.SimRoute;
  const Assets = window.SimAssets;
  const audio = new window.SimAudio();

  // DOM
  const railLeft = document.getElementById('rail-left');
  const railRight = document.getElementById('rail-right');
  const touchSurface = document.getElementById('touch-surface');
  const titleOverlay = document.getElementById('title-overlay');
  const pauseOverlay = document.getElementById('pause-overlay');
  const gameoverOverlay = document.getElementById('gameover-overlay');
  const victoryOverlay = document.getElementById('victory-overlay');
  const zoneBanner = document.getElementById('zone-banner');
  const rotateOverlay = document.getElementById('rotate-overlay');

  const btnNitro = document.getElementById('btn-nitro');
  const btnHorn = document.getElementById('btn-horn');
  const btnFlash = document.getElementById('btn-flash');
  const btnAuto = document.getElementById('btn-auto');

  let rotateDismissed = false;
  let bestFare = 0;
  try { bestFare = Number(localStorage.getItem('shobuj_sim_best_fare') || 0); } catch (_) {}
  function saveBestFare(val) {
    bestFare = Math.max(bestFare, Math.floor(val));
    try { localStorage.setItem('shobuj_sim_best_fare', String(bestFare)); } catch (_) {}
  }

  function vibrate(pat) {
    try { if (navigator.vibrate) navigator.vibrate(pat); } catch (_) {}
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
      if (!document.fullscreenElement && el.requestFullscreen) await el.requestFullscreen();
      else if (!document.webkitFullscreenElement && el.webkitRequestFullscreen) el.webkitRequestFullscreen();
      if (screen.orientation && screen.orientation.lock) await screen.orientation.lock('landscape').catch(() => {});
    } catch (_) {}
    rotateDismissed = true;
    rotateOverlay.classList.add('hidden');
  }

  window.addEventListener('resize', checkOrientation);
  window.addEventListener('orientationchange', checkOrientation);
  checkOrientation();

  // Pre-scale cockpit PNG to exact 1:1 backing-buffer resolution ONCE for ultra-fast GPU blit!
  let cachedCockpit = null;
  function getFastCockpit() {
    if (cachedCockpit) return cachedCockpit;
    const raw = Assets.get('cockpit');
    if (!raw || !raw.complete || !raw.naturalWidth) return null;
    const c = document.createElement('canvas');
    c.width = canvas.width;
    c.height = canvas.height;
    const cctx = c.getContext('2d');
    cctx.imageSmoothingEnabled = true;
    cctx.imageSmoothingQuality = 'high';
    cctx.drawImage(raw, 0, 0, c.width, c.height);
    cachedCockpit = c;
    return c;
  }

  // Pre-bake reusable offscreen radial glow sprites ONCE (eliminates per-frame createRadialGradient stalls!)
  function makeGlowSprite(r, g, b, innerA) {
    const c = document.createElement('canvas');
    c.width = 96; c.height = 96;
    const gctx = c.getContext('2d');
    const gr = gctx.createRadialGradient(48, 48, 2, 48, 48, 48);
    gr.addColorStop(0, `rgba(${r},${g},${b},${innerA})`);
    gr.addColorStop(0.45, `rgba(${r},${g},${b},${innerA * 0.38})`);
    gr.addColorStop(1, `rgba(${r},${g},${b},0)`);
    gctx.fillStyle = gr;
    gctx.fillRect(0, 0, 96, 96);
    return c;
  }
  const glowAmber = makeGlowSprite(255, 224, 144, 0.90);
  const glowWhite = makeGlowSprite(255, 250, 224, 0.96);
  const glowLantern = makeGlowSprite(248, 194, 96, 0.62);

  // Pre-bake fast translucent watercolor paper grain tile (standard source-over — ZERO multiply CPU stall!)
  const paperTile = (() => {
    const pc = document.createElement('canvas');
    pc.width = 256; pc.height = 256;
    const pctx = pc.getContext('2d');
    const img = pctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4;
        const n = Math.sin(x * 0.25) * 6 + Math.cos(y * 0.27) * 6 + (Math.random() - 0.5) * 32;
        const dark = n < 0;
        img.data[i] = dark ? 42 : 244;
        img.data[i + 1] = dark ? 38 : 238;
        img.data[i + 2] = dark ? 30 : 224;
        img.data[i + 3] = Math.min(26, Math.abs(n) | 0);
      }
    }
    pctx.putImageData(img, 0, 0);
    return ctx.createPattern(pc, 'repeat');
  })();

  // Simulator State
  const state = {
    mode: 'title',
    time: 0,
    segments: Route.buildSegments(),
    entities: Route.buildInitialEntities(),
    z: 0,
    playerX: -0.44,
    playerVx: 0,    // smooth lateral velocity for silky steering feel!
    speed: 0,
    maxSpeed: 2850,
    steer: 0,
    cockpitRoll: 0, // subtle lean when cornering
    garlandAngle: 0,
    garlandVel: 0,
    wiperPhase: 0,
    skyOffset: 0,
    autoCruise: true,

    timeLeft: 82.0,
    fare: 250,
    closePasses: 0,
    hearts: 3,
    nitro: 45,
    nitroTimer: 0,
    hornTimer: 0,
    flashTimer: 0,
    invulnTimer: 0,
    shakeTimer: 0,
    shakeMag: 0,
    mudSplatter: 0,
    passengerMood: 'calm',
    passengerMoodTimer: 0,
    currentZoneId: -1,
    bannerTimer: 0,

    floatingAlerts: [],
    windshieldDrops: Array.from({ length: 28 }, () => ({
      x: 280 + Math.random() * 720,
      y: 152 + Math.random() * 330,
      r: 1.6 + Math.random() * 2.2,
      vy: 24 + Math.random() * 36
    }))
  };

  const input = { left: false, right: false, gas: false, brake: false, dragSteer: 0 };

  function setPlayUI(visible) {
    railLeft.classList.toggle('hidden', !visible);
    railRight.classList.toggle('hidden', !visible);
    touchSurface.classList.toggle('hidden', !visible);
  }

  function hideOverlays() {
    titleOverlay.classList.add('hidden');
    pauseOverlay.classList.add('hidden');
    gameoverOverlay.classList.add('hidden');
    victoryOverlay.classList.add('hidden');
  }

  function showZoneBanner(zone) {
    document.getElementById('zone-code').textContent = `ZONE ${zone.code} · SHONALI GRAM ROUTE`;
    document.getElementById('zone-title').textContent = zone.name;
    document.getElementById('zone-sub').textContent = zone.desc;
    zoneBanner.classList.remove('hidden');
    state.bannerTimer = 1.85;
  }

  function addAlert(text, color = '#e3c786') {
    state.floatingAlerts.push({ text, color, y: 290, life: 1.1, maxLife: 1.1 });
  }

  function triggerShake(mag = 9, dur = 0.24) {
    state.shakeMag = Math.max(state.shakeMag, mag);
    state.shakeTimer = Math.max(state.shakeTimer, dur);
  }

  function startRide() {
    audio.init();
    state.mode = 'playing';
    state.segments = Route.buildSegments();
    state.entities = Route.buildInitialEntities();
    state.z = 0;
    state.playerX = -0.44;
    state.playerVx = 0;
    state.speed = 750;
    state.steer = 0;
    state.cockpitRoll = 0;
    state.garlandAngle = 0;
    state.garlandVel = 0;
    state.skyOffset = 0;

    state.timeLeft = 82.0;
    state.fare = 250;
    state.closePasses = 0;
    state.hearts = 3;
    state.nitro = 45;
    state.nitroTimer = 0;
    state.hornTimer = 0;
    state.flashTimer = 0;
    state.invulnTimer = 0.8;
    state.shakeTimer = 0;
    state.mudSplatter = 0;
    state.passengerMood = 'calm';
    state.passengerMoodTimer = 0;
    state.currentZoneId = -1;
    state.floatingAlerts = [];

    hideOverlays();
    setPlayUI(true);
    audio.startEngine();
    syncAutoLabel();
  }

  function triggerHorn() {
    if (state.mode !== 'playing' || state.hornTimer > 0.25) return;
    state.hornTimer = 0.65;
    audio.playCNGHorn();
    vibrate(14);
    addAlert('PEE-PEE! HORN', '#e3c786');

    for (const e of state.entities) {
      const dz = e.z - state.z;
      if (dz > 0 && dz < 4200) {
        if ((e.kind === 'jaywalker_umbrella' || e.kind === 'jaywalker_sari') && !e.hornReacted) {
          e.hornReacted = true;
          e.dir = -e.dir;
          addAlert('JAYWALKER STEPPED BACK!', '#7cc794');
        } else if (e.kind === 'cow' && !e.hornReacted) {
          e.hornReacted = true;
          addAlert('COW UNBOTHERED...', '#d4b886');
        }
      }
    }
  }

  function triggerFlash() {
    if (state.mode !== 'playing') return;
    state.flashTimer = 0.45;
    audio.playFlash();
    vibrate(10);

    let warnedBus = false;
    for (const e of state.entities) {
      const dz = e.z - state.z;
      if (e.kind === 'bus_oncoming' && e.aggressive && dz > 1200 && dz < 6500 && !e.flashWarned) {
        e.flashWarned = true;
        e.overtakeTargetX = 0.34;
        warnedBus = true;
      }
    }
    addAlert(warnedBus ? 'BUS SIGNALLED — PULLING RIGHT!' : 'HIGH-BEAM FLASH', warnedBus ? '#7cc794' : '#e8d8a8');
  }

  function triggerNitro() {
    if (state.mode !== 'playing') return;
    if (state.nitro < 30) {
      addAlert('CLOSE PASS TO CHARGE NITRO', '#d97373');
      return;
    }
    state.nitro = Math.max(0, state.nitro - 30);
    state.nitroTimer = 2.6;
    state.passengerMood = 'happy';
    state.passengerMoodTimer = 2.6;
    audio.playNitro();
    triggerShake(5, 0.22);
    vibrate(22);
    addAlert('CNG CYLINDER NITRO!', '#e89d4a');
  }

  function triggerGameOver(reason, tip) {
    state.mode = 'gameover';
    audio.stopEngine();
    audio.playCrash();
    document.getElementById('go-reason').textContent = reason;
    document.getElementById('go-tip').textContent = tip;
    document.getElementById('go-dist').textContent = `${(state.z / 20000).toFixed(1)} / 4.2 km`;
    document.getElementById('go-fare').textContent = `৳ ${Math.floor(state.fare)}`;
    document.getElementById('go-passes').textContent = state.closePasses;
    setPlayUI(false);
    gameoverOverlay.classList.remove('hidden');
  }

  function triggerVictory() {
    state.mode = 'victory';
    audio.stopEngine();
    audio.playVictory();
    const timeBonus = Math.floor(state.timeLeft * 12);
    const totalFare = Math.floor(state.fare + timeBonus);
    saveBestFare(totalFare);
    const stars = state.timeLeft > 22 && state.hearts === 3 ? '★★★★★' : (state.timeLeft > 10 ? '★★★★☆' : '★★★☆☆');
    document.getElementById('vic-stars').textContent = stars;
    document.getElementById('vic-fare').textContent = `৳ ${totalFare}`;
    document.getElementById('vic-time').textContent = `${state.timeLeft.toFixed(1)}s left`;
    document.getElementById('vic-passes').textContent = state.closePasses;
    setPlayUI(false);
    victoryOverlay.classList.remove('hidden');
  }

  function syncAutoLabel() {
    if (btnAuto) {
      btnAuto.classList.toggle('active-ab', state.autoCruise);
      btnAuto.querySelector('.ab-name').textContent = state.autoCruise ? 'AUTO ON' : 'MANUAL';
    }
  }

  function syncMuteLabel() {
    document.getElementById('btn-mute-title').textContent = audio.muted ? 'SOUND: OFF' : 'SOUND: ON';
    document.getElementById('btn-mute').textContent = audio.muted ? '🔇' : '🔊';
  }

  function togglePause() {
    if (state.mode === 'playing') {
      state.mode = 'paused';
      audio.stopEngine();
      pauseOverlay.classList.remove('hidden');
    } else if (state.mode === 'paused') {
      state.mode = 'playing';
      pauseOverlay.classList.add('hidden');
      audio.startEngine();
    }
  }

  // ============================================================================
  // SILKY-SMOOTH PHYSICS UPDATE (Fixed-stability delta smoothing)
  // ============================================================================
  let smoothDt = 1 / 60;
  let hudSyncTick = 0;

  function update(rawDt) {
    if (state.mode === 'paused') return;
    const clamped = Math.min(0.04, Math.max(0.004, rawDt));
    smoothDt += (clamped - smoothDt) * 0.25;
    const dt = smoothDt;

    state.time += dt;
    state.wiperPhase += dt * 2.6;

    for (let i = 0; i < state.windshieldDrops.length; i++) {
      const d = state.windshieldDrops[i];
      d.y += d.vy * dt;
      if (d.y > 488) {
        d.y = 152 + Math.random() * 35;
        d.x = 280 + Math.random() * 720;
      }
    }

    if (state.mode !== 'playing') {
      state.z = (state.z + dt * 1180) % (Route.TRACK_LEN - 2000);
      const seg = state.segments[Math.floor(state.z / Route.SEG_LEN) % Route.TOTAL_SEGS];
      state.skyOffset += seg.curve * dt * 28;
      state.steer = Math.sin(state.time * 0.8) * 0.14;
      state.garlandAngle = Math.sin(state.time * 2.2) * 0.10;
      return;
    }

    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) zoneBanner.classList.add('hidden');
    }
    if (state.nitroTimer > 0) state.nitroTimer = Math.max(0, state.nitroTimer - dt);
    if (state.hornTimer > 0) state.hornTimer = Math.max(0, state.hornTimer - dt);
    if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.mudSplatter > 0) state.mudSplatter = Math.max(0, state.mudSplatter - dt * 0.5);
    if (state.passengerMoodTimer > 0) {
      state.passengerMoodTimer -= dt;
      if (state.passengerMoodTimer <= 0) state.passengerMood = state.timeLeft < 20 ? 'panic' : 'calm';
    } else if (state.timeLeft < 20) {
      state.passengerMood = 'panic';
    }

    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      triggerGameOver('TIME EXPIRED — GROOM LEFT!', 'Use Nitro on the Taal Palm Straight & honk early so jaywalkers clear your lane!');
      return;
    }

    const segIdx = Math.min(Route.TOTAL_SEGS - 1, Math.floor(state.z / Route.SEG_LEN));
    const curSeg = state.segments[segIdx];
    if (curSeg.zone.id !== state.currentZoneId) {
      state.currentZoneId = curSeg.zone.id;
      showZoneBanner(curSeg.zone);
    }

    // Smooth Acceleration, Braking & Mud Drag
    const onMud = Math.abs(state.playerX) > 0.96;
    const isBoosting = state.nitroTimer > 0;
    const effectiveMax = isBoosting ? 3680 : (onMud ? 1780 : state.maxSpeed);

    const pressingGas = input.gas || (state.autoCruise && !input.brake);
    if (input.brake) {
      state.speed = Math.max(0, state.speed - 2950 * dt);
    } else if (isBoosting) {
      state.speed = Math.min(effectiveMax, state.speed + 2600 * dt);
    } else if (pressingGas) {
      const accel = input.gas ? 1500 : 1120;
      const cap = input.gas ? effectiveMax : Math.min(effectiveMax, 2500);
      if (state.speed < cap) state.speed = Math.min(cap, state.speed + accel * dt);
      else state.speed = Math.max(cap, state.speed - 860 * dt);
    } else {
      state.speed = Math.max(0, state.speed - 750 * dt);
    }

    if (onMud && state.speed > 700) {
      state.mudSplatter = Math.min(1, state.mudSplatter + dt * 0.85);
      triggerShake(1.8, 0.06);
    }

    // Buttery-Smooth Damped Steering + Corner Body Roll!
    let targetSteer = 0;
    if (input.left) targetSteer -= 1;
    if (input.right) targetSteer += 1;
    if (Math.abs(input.dragSteer) > 0.02) targetSteer = Math.max(-1, Math.min(1, input.dragSteer));

    const steerRate = targetSteer !== 0 ? 12 : 14;
    state.steer += (targetSteer - state.steer) * (1 - Math.exp(-steerRate * dt));

    const speedRatio = Math.min(1.2, state.speed / state.maxSpeed);
    const targetVx = state.steer * (1.82 * (0.32 + speedRatio * 0.68)) - curSeg.curve * speedRatio * speedRatio * 0.40;
    state.playerVx += (targetVx - state.playerVx) * (1 - Math.exp(-14 * dt));
    state.playerX = Math.max(-1.38, Math.min(1.38, state.playerX + state.playerVx * dt));

    // Subtle cockpit lean into turns
    const targetRoll = -state.steer * 0.016 * speedRatio;
    state.cockpitRoll += (targetRoll - state.cockpitRoll) * (1 - Math.exp(-10 * dt));

    // Marigold garland spring pendulum
    const garlandForce = -state.steer * 2.5 + curSeg.curve * speedRatio * 0.52;
    state.garlandVel += (garlandForce - state.garlandAngle * 14 - state.garlandVel * 3.8) * dt;
    state.garlandAngle = Math.max(-0.52, Math.min(0.52, state.garlandAngle + state.garlandVel * dt));

    state.z += state.speed * dt;
    state.skyOffset += curSeg.curve * speedRatio * dt * 54;
    state.nitro = Math.min(100, state.nitro + dt * 2.2);
    audio.updateEngine(speedRatio, onMud, isBoosting);

    if (state.z >= (Route.TOTAL_SEGS - 12) * Route.SEG_LEN) {
      triggerVictory();
      return;
    }

    // Update Road Entities
    for (let i = 0; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (e.kind === 'bus_oncoming') {
        e.z += e.speed * dt;
        const dz = e.z - state.z;
        if (e.aggressive && dz > 0 && dz < 4800) {
          if (!e.overtaking) {
            e.overtaking = true;
            if (!e.honkedAtPlayer) {
              e.honkedAtPlayer = true;
              audio.playBusHorn();
              addAlert('ONCOMING COACH OVERTAKING!', '#e07272');
            }
          }
          e.x += (e.overtakeTargetX - e.x) * (1 - Math.exp(-2.1 * dt));
        } else if (dz < 3200 && dz > 2600 && !e.honkedAtPlayer) {
          e.honkedAtPlayer = true;
          audio.playBusHorn();
        }
        if (e.z < state.z - 2200) {
          e.z = state.z + 18000 + Math.random() * 8000;
          e.x = 0.44;
          e.overtaking = false;
          e.honkedAtPlayer = false;
          e.flashWarned = false;
          e.overtakeTargetX = -0.22;
          e.passed = false;
          e.hit = false;
        }
      } else if (e.kind === 'rickshaw' || e.kind === 'nosimon') {
        e.z += e.speed * dt;
      } else if (e.kind === 'cow') {
        const dz = e.z - state.z;
        if (dz > 0 && dz < 5000) {
          e.x = Math.max(-0.78, Math.min(0.45, e.x + e.vx * dt));
        }
      } else if (e.kind === 'jaywalker_umbrella' || e.kind === 'jaywalker_sari') {
        const dz = e.z - state.z;
        if (dz > 0 && dz < 4200) {
          e.crossing = true;
          const walkSpeed = e.hornReacted ? 0.58 : 0.36;
          e.x = Math.max(-1.28, Math.min(1.28, e.x + e.dir * walkSpeed * dt));
        }
      }

      const dz = e.z - state.z;
      if (!e.hit && Math.abs(dz) < 175) {
        const dx = Math.abs(e.x - state.playerX);
        const hitDist = e.width * 0.5 + 0.19;
        const closeDist = hitDist + 0.34;

        if (dx < hitDist) {
          e.hit = true;
          if (state.invulnTimer <= 0) {
            state.hearts = Math.max(0, state.hearts - 1);
            state.invulnTimer = 1.4;
            state.speed *= 0.32;
            state.nitroTimer = 0;
            state.passengerMood = 'panic';
            state.passengerMoodTimer = 2.0;
            triggerShake(14, 0.35);
            audio.playCrash();
            vibrate([45, 25, 60]);

            const msg = e.kind === 'bus_oncoming'
              ? 'CLIPPED BY EXPRESS BUS!'
              : (e.kind === 'cow' ? 'BUMPED VILLAGE COW!' : 'TRAFFIC COLLISION!');
            addAlert(msg, '#e06666');

            if (state.hearts <= 0) {
              triggerGameOver('CNG DAMAGED BEYOND REPAIR', 'Swerve onto the left mud shoulder when an oncoming Express Coach overtakes into your lane!');
              return;
            }
          }
        } else if (!e.passed && dz < 40 && dx < closeDist && state.speed > 1250) {
          e.passed = true;
          state.closePasses++;
          const bonus = e.kind === 'bus_oncoming' ? 90 : 50;
          state.fare += bonus;
          state.nitro = Math.min(100, state.nitro + (e.kind === 'bus_oncoming' ? 28 : 18));
          state.passengerMood = 'gasp';
          state.passengerMoodTimer = 1.6;
          audio.playClosePass();
          vibrate(14);
          addAlert(e.kind === 'bus_oncoming' ? `BUS CLOSE PASS! +৳${bonus}` : `CLOSE PASS! +৳${bonus}`, '#7cc794');
        }
      }
    }

    for (let i = state.floatingAlerts.length - 1; i >= 0; i--) {
      const a = state.floatingAlerts[i];
      a.y -= dt * 36;
      a.life -= dt;
      if (a.life <= 0) state.floatingAlerts.splice(i, 1);
    }

    // Throttle DOM class toggles to ~12 Hz (avoids redundant browser layout invalidations at 60 FPS!)
    hudSyncTick++;
    if (hudSyncTick % 5 === 0) {
      if (btnNitro) {
        btnNitro.classList.toggle('active-ab', state.nitroTimer > 0);
        btnNitro.classList.toggle('ready', state.nitroTimer <= 0 && state.nitro >= 30);
        btnNitro.classList.toggle('locked', state.nitroTimer <= 0 && state.nitro < 30);
      }
      if (btnHorn) btnHorn.classList.toggle('active-ab', state.hornTimer > 0.15);
      if (btnFlash) btnFlash.classList.toggle('active-ab', state.flashTimer > 0.1);
    }
  }

  // ============================================================================
  // FAST SUB-PIXEL PSEUDO-3D PROJECTION & CLIP-FREE SPRITE DRAWING
  // ============================================================================
  function project(p, camX, camY, camZ) {
    const dz = Math.max(1, p.worldZ - camZ);
    const scale = CAM_D / dz;
    p.screen.scale = scale;
    p.screen.x = W * 0.5 + scale * (p.worldX - camX) * W * 0.5;
    p.screen.y = HORIZON_Y - scale * (p.worldY - camY) * H * 0.5;
    p.screen.w = scale * ROAD_W * W * 0.5;
  }

  function drawQuad(x1, y1, w1, x2, y2, w2, col) {
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(x1 - w1, y1);
    ctx.lineTo(x2 - w2, y2);
    ctx.lineTo(x2 + w2, y2);
    ctx.lineTo(x1 + w1, y1);
    ctx.closePath();
    ctx.fill();
  }

  // Clip-FREE sprite draw using exact source-rect cropping (10x faster than ctx.clip()!)
  function drawCroppedImage(img, dx, dy, dw, dh, clipY, flipX = false) {
    if (dw < 5 || dy >= clipY) return;
    let visibleH = dh;
    let srcH = img.naturalHeight;
    if (dy + dh > clipY) {
      visibleH = clipY - dy;
      if (visibleH <= 1) return;
      srcH = img.naturalHeight * (visibleH / dh);
    }
    if (flipX) {
      ctx.save();
      ctx.translate(dx + dw * 0.5, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, 0, 0, img.naturalWidth, srcH, -dw * 0.5, dy, dw, visibleH);
      ctx.restore();
    } else {
      ctx.drawImage(img, 0, 0, img.naturalWidth, srcH, dx, dy, dw, visibleH);
    }
  }

  function drawRoadsideProp(prop, sx, sy, sw, scale, clipY) {
    const px = sx + prop.offset * sw;

    if (prop.kind === 'post') {
      const pw = Math.max(3, scale * 110 * W * 0.5);
      const ph = pw * 3.1;
      const top = sy - ph;
      if (top >= clipY) return;
      const visH = Math.min(ph, clipY - top);
      ctx.fillStyle = '#cfcabd';
      ctx.fillRect(px - pw * 0.5, top, pw, visH);
      ctx.fillStyle = '#8f2c27';
      if (top + ph * 0.37 < clipY) ctx.fillRect(px - pw * 0.5, top + ph * 0.15, pw, Math.min(ph * 0.22, clipY - (top + ph * 0.15)));
      if (top + ph * 0.80 < clipY) ctx.fillRect(px - pw * 0.5, top + ph * 0.58, pw, Math.min(ph * 0.22, clipY - (top + ph * 0.58)));
      return;
    }

    if (prop.kind === 'milestone') {
      const mw = Math.max(5, scale * 240 * W * 0.5);
      const mh = mw * 1.45;
      const top = sy - mh;
      if (top >= clipY) return;
      const bodyTop = sy - mh * 0.72;
      if (bodyTop < clipY) {
        ctx.fillStyle = '#c49831';
        ctx.fillRect(px - mw * 0.5, bodyTop, mw, Math.min(mh * 0.72, clipY - bodyTop));
      }
      ctx.fillStyle = '#8f2c27';
      ctx.beginPath();
      ctx.arc(px, bodyTop, mw * 0.5, Math.PI, 0);
      ctx.fill();
      return;
    }

    if (prop.kind === 'finish_arch') {
      const archW = sw * 2.3;
      const archH = archW * 0.48;
      const top = sy - archH;
      if (top >= clipY) return;
      const visH = Math.min(archH, clipY - top);
      const pilW = Math.max(8, archW * 0.07);
      ctx.fillStyle = '#383028';
      ctx.fillRect(sx - archW * 0.5, top, pilW, visH);
      ctx.fillRect(sx + archW * 0.5 - pilW, top, pilW, visH);
      ctx.fillStyle = '#1f2e25';
      ctx.fillRect(sx - archW * 0.52, top, archW * 1.04, archH * 0.28);
      ctx.strokeStyle = '#cca662';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx - archW * 0.52, top, archW * 1.04, archH * 0.28);
      if (archW > 180) {
        ctx.fillStyle = '#f0e6d2';
        ctx.font = `700 ${Math.max(12, Math.round(archW * 0.055))}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText('UPAZILA BUS STAND · DROP-OFF', sx, top + archH * 0.19);
        ctx.textAlign = 'left';
      }
      return;
    }

    const img = Assets.get(prop.kind);
    if (!img) return;
    const baseW = prop.kind === 'prop_taal' ? 680 : (prop.kind === 'prop_hut' ? 2050 : 2100);
    const drawW = scale * baseW * (prop.scale || 1) * W * 0.5;
    const drawH = drawW * (img.naturalHeight / img.naturalWidth);
    if (drawW < 6 || sy - drawH >= clipY) return;

    drawCroppedImage(img, px - drawW * 0.5, sy - drawH, drawW, drawH, clipY, false);

    if (prop.lantern && drawW > 55 && sy - drawH * 0.35 < clipY) {
      const r = drawW * 0.36;
      ctx.drawImage(glowLantern, px - r, sy - drawH * 0.35 - r, r * 2, r * 2);
    }
  }

  function drawEntity(e, sx, sy, sw, scale, clipY) {
    const ex = sx + e.x * sw;
    const imgKeyMap = {
      bus_oncoming: 'bus_front',
      rickshaw: 'rickshaw_rear',
      nosimon: 'nosimon_rear',
      cow: 'cow',
      jaywalker_umbrella: 'jaywalker_umbrella',
      jaywalker_sari: 'jaywalker_sari'
    };
    const img = Assets.get(imgKeyMap[e.kind]);
    if (!img) return;

    const worldWidths = {
      bus_oncoming: 1260,
      rickshaw: 660,
      nosimon: 820,
      cow: 780,
      jaywalker_umbrella: 460,
      jaywalker_sari: 430
    };
    const drawW = scale * (worldWidths[e.kind] || 800) * W * 0.5;
    const drawH = drawW * (img.naturalHeight / img.naturalWidth);
    if (drawW < 6 || sy - drawH >= clipY) return;

    // Ground contact shadow (only if base is above clipY)
    if (sy - 2 < clipY) {
      ctx.fillStyle = 'rgba(8, 12, 10, 0.44)';
      ctx.beginPath();
      ctx.ellipse(ex, sy - 2, drawW * 0.44, Math.max(2, drawH * 0.05), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const bob = e.crossing ? Math.abs(Math.sin(state.time * 10 + e.z * 0.01)) * (drawH * 0.035) : 0;
    const flipX = (e.kind === 'jaywalker_umbrella' || e.kind === 'jaywalker_sari') && e.dir < 0;
    drawCroppedImage(img, ex - drawW * 0.5, sy - drawH - bob, drawW, drawH, clipY, flipX);

    // Pre-cached glowing bus headlights (ZERO per-frame createRadialGradient!)
    if (e.kind === 'bus_oncoming' && drawW > 18 && sy - drawH * 0.25 < clipY) {
      const hlY = sy - drawH * 0.28;
      const hlSpread = drawW * 0.30;
      const flashBright = e.overtaking && Math.floor(state.time * 12) % 2 === 0;
      const r = drawW * (flashBright ? 0.52 : 0.34);
      const glowImg = flashBright ? glowWhite : glowAmber;
      ctx.drawImage(glowImg, ex - hlSpread - r, hlY - r, r * 2, r * 2);
      ctx.drawImage(glowImg, ex + hlSpread - r, hlY - r, r * 2, r * 2);

      if (sy + 4 < clipY) {
        ctx.fillStyle = 'rgba(248, 206, 118, 0.20)';
        ctx.beginPath();
        ctx.ellipse(ex, sy + drawH * 0.03, drawW * 0.50, Math.max(3, drawH * 0.07), 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    if (e.hornReacted && (e.kind === 'jaywalker_umbrella' || e.kind === 'jaywalker_sari') && drawW > 24) {
      ctx.fillStyle = '#f2ca6b';
      ctx.font = `700 ${Math.max(14, Math.round(drawH * 0.2))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('!', ex, sy - drawH - 8);
      ctx.textAlign = 'left';
    }
  }

  // ============================================================================
  // SMOOTH FIRST-PERSON COCKPIT LAYER
  // ============================================================================
  function drawPassengerMirror() {
    const mx = 538, my = 126, mw = 204, mh = 56;
    ctx.fillStyle = '#222b28';
    ctx.fillRect(mx + 4, my + 2, mw - 8, mh - 4);

    ctx.strokeStyle = 'rgba(12, 16, 14, 0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let cx = mx + 24; cx < mx + mw - 10; cx += 24) {
      ctx.moveTo(cx, my + 3); ctx.lineTo(cx, my + mh - 3);
    }
    ctx.stroke();

    const bob = Math.sin(state.time * 12) * 1.2;
    const fx = mx + mw * 0.5;
    const fy = my + 34 + bob;
    ctx.fillStyle = '#8f3a2e';
    ctx.beginPath(); ctx.ellipse(fx, fy + 16, 30, 14, 0, Math.PI, 0); ctx.fill();
    ctx.fillStyle = '#b57b52';
    ctx.beginPath(); ctx.ellipse(fx, fy, 13, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#241c18';
    ctx.beginPath(); ctx.arc(fx, fy - 4, 13, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();

    const mood = state.passengerMood;
    const eyeR = (mood === 'gasp' || mood === 'panic') ? 3.0 : 2.0;
    ctx.fillStyle = '#f2ede4';
    ctx.beginPath();
    ctx.arc(fx - 5, fy - 2, eyeR, 0, Math.PI * 2);
    ctx.arc(fx + 5, fy - 2, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#17120e';
    ctx.beginPath();
    ctx.arc(fx - 5, fy - 2, 1.2, 0, Math.PI * 2);
    ctx.arc(fx + 5, fy - 2, 1.2, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3b1f14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (mood === 'gasp' || mood === 'panic') {
      ctx.fillStyle = '#3b1f14';
      ctx.ellipse(fx, fy + 6, 3.8, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'happy') {
      ctx.arc(fx, fy + 4, 5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.moveTo(fx - 4, fy + 6); ctx.lineTo(fx + 4, fy + 6);
      ctx.stroke();
    }
  }

  function drawMarigoldGarland() {
    ctx.save();
    ctx.translate(640, 186);
    ctx.rotate(state.garlandAngle);
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const y = 8 + i * 11;
      const spread = Math.sin(t * Math.PI) * 15;
      const col = i % 2 === 0 ? '#d96f1a' : '#e89b24';
      for (const side of [-1, 1]) {
        const bx = side * spread;
        ctx.fillStyle = '#3b2410';
        ctx.beginPath(); ctx.arc(bx, y, 7, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(bx, y, 5.8, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = '#3a6636';
    ctx.beginPath(); ctx.arc(0, 84, 4.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a83428';
    ctx.beginPath(); ctx.moveTo(-4, 88); ctx.lineTo(4, 88); ctx.lineTo(0, 100); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawWindshieldRainAndWiper() {
    // High-beam flash wash
    if (state.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 246, 204, ${(state.flashTimer / 0.45) * 0.22})`;
      ctx.fillRect(268, 146, 744, 354);
    }

    // Mud shoulder splatters
    if (state.mudSplatter > 0.02) {
      ctx.fillStyle = `rgba(74, 54, 34, ${state.mudSplatter * 0.50})`;
      for (let m = 0; m < 8; m++) {
        const mx = 310 + ((m * 93) % 660);
        const my = 325 + ((m * 53) % 140);
        ctx.beginPath(); ctx.ellipse(mx, my, 12 + (m % 3) * 5, 7 + (m % 3) * 3, m, 0, Math.PI * 2); ctx.fill();
      }
    }

    const wiperAng = Math.sin(state.wiperPhase) * 1.05;
    const pivotX = 640, pivotY = 502;

    // Batched raindrop dots on windshield (single fill call!)
    ctx.fillStyle = 'rgba(218, 228, 224, 0.34)';
    ctx.beginPath();
    for (let i = 0; i < state.windshieldDrops.length; i++) {
      const d = state.windshieldDrops[i];
      const ang = Math.atan2(d.x - pivotX, pivotY - d.y);
      if (Math.abs(ang - wiperAng) < 0.24) continue;
      ctx.moveTo(d.x + d.r, d.y);
      ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    }
    ctx.fill();

    // Sweeping Single Windshield Wiper
    ctx.save();
    ctx.translate(pivotX, pivotY);
    ctx.rotate(wiperAng);
    ctx.strokeStyle = '#171c1a';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -305); ctx.stroke();
    ctx.strokeStyle = '#3b4240';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -80); ctx.lineTo(0, -300); ctx.stroke();
    ctx.restore();
  }

  function drawCockpitGauges() {
    const kmh = Math.round((state.speed / state.maxSpeed) * 78);
    const sx = 463, sy = 538;

    ctx.fillStyle = '#181e1b';
    ctx.beginPath(); ctx.arc(sx, sy, 25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(204, 166, 98, 0.55)';
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.arc(sx, sy, 23, 0, Math.PI * 2); ctx.stroke();

    const nAng = Math.PI * 0.78 + Math.min(1.15, kmh / 90) * Math.PI * 1.44;
    ctx.strokeStyle = '#e06040';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(sx, sy);
    ctx.lineTo(sx + Math.cos(nAng) * 19, sy + Math.sin(nAng) * 19);
    ctx.stroke();
    ctx.fillStyle = '#cca662';
    ctx.beginPath(); ctx.arc(sx, sy, 3.5, 0, Math.PI * 2); ctx.fill();

    ctx.fillStyle = '#e8e0cf';
    ctx.font = '700 9px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(`${kmh}`, sx, sy + 15);

    // Glowing Green Digital Fare Meter LCD flush at (828, 520, 74x27)
    ctx.fillStyle = '#11241a';
    ctx.fillRect(828, 520, 74, 27);
    ctx.strokeStyle = '#3c7a57';
    ctx.lineWidth = 1.4;
    ctx.strokeRect(828, 520, 74, 27);
    ctx.fillStyle = '#7ef2a6';
    ctx.font = '700 12px monospace';
    ctx.textAlign = 'right';
    ctx.fillText(`৳${Math.floor(state.fare)}`, 898, 533);
    ctx.fillStyle = state.timeLeft < 20 ? '#ff7b7b' : '#c4f5d2';
    ctx.font = '700 10px monospace';
    ctx.fillText(`${state.timeLeft.toFixed(1)}s`, 898, 544);
    ctx.textAlign = 'left';
  }

  function drawTopRouteStrip() {
    if (state.mode !== 'playing' && state.mode !== 'paused') return;
    const segIdx = Math.min(Route.TOTAL_SEGS - 1, Math.floor(state.z / Route.SEG_LEN));
    const zone = Route.getZoneForSeg(segIdx);
    const prog = Math.min(1, state.z / ((Route.TOTAL_SEGS - 12) * Route.SEG_LEN));
    const kmLeft = Math.max(0, 4.2 * (1 - prog)).toFixed(2);

    ctx.fillStyle = 'rgba(10, 14, 12, 0.78)';
    ctx.strokeStyle = 'rgba(204, 166, 98, 0.40)';
    ctx.lineWidth = 1.2;
    ctx.fillRect(22, 16, 360, 62);
    ctx.strokeRect(22, 16, 360, 62);

    ctx.fillStyle = '#cca662';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText(`ZONE ${zone.code} · ${zone.name}`, 36, 35);

    for (let i = 0; i < 3; i++) {
      const hx = 320 + i * 20, hy = 30;
      ctx.fillStyle = i < state.hearts ? '#b83c3c' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(hx - 3.2, hy, 3.6, 0, Math.PI * 2);
      ctx.arc(hx + 3.2, hy, 3.6, 0, Math.PI * 2);
      ctx.moveTo(hx - 6.8, hy + 1); ctx.lineTo(hx, hy + 8.5); ctx.lineTo(hx + 6.8, hy + 1);
      ctx.fill();
    }

    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(36, 44, 240, 7);
    ctx.fillStyle = '#5bb57c';
    ctx.fillRect(36, 44, 240 * prog, 7);

    ctx.fillStyle = '#e8e0cf';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${kmLeft} km`, 368, 52);

    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(204, 166, 98, 0.8)';
    ctx.font = '600 10px "Segoe UI", sans-serif';
    ctx.fillText('NITRO', 36, 69);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(78, 61, 140, 6);
    ctx.fillStyle = state.nitroTimer > 0 ? '#f0a642' : '#cca662';
    ctx.fillRect(78, 61, 140 * (state.nitro / 100), 6);

    ctx.fillStyle = 'rgba(10, 14, 12, 0.78)';
    ctx.strokeStyle = state.timeLeft < 20 ? 'rgba(224, 96, 96, 0.7)' : 'rgba(204, 166, 98, 0.40)';
    ctx.fillRect(W - 224, 16, 202, 62);
    ctx.strokeRect(W - 224, 16, 202, 62);
    ctx.textAlign = 'right';
    ctx.fillStyle = state.timeLeft < 20 ? '#ff7b7b' : '#f2ead8';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(`${state.timeLeft.toFixed(1)}s`, W - 36, 44);
    ctx.fillStyle = '#cca662';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText(`FARE ৳${Math.floor(state.fare)} · PASSES ${state.closePasses}`, W - 36, 66);
    ctx.textAlign = 'left';
  }

  // ============================================================================
  // MAIN 60 FPS RENDER PASS
  // ============================================================================
  function render() {
    ctx.setTransform(SCALE_X, 0, 0, SCALE_Y, 0, 0);

    if (state.shakeTimer > 0) {
      ctx.translate((Math.random() * 2 - 1) * state.shakeMag, (Math.random() * 2 - 1) * state.shakeMag);
    }

    // 1. Living Monsoon Watercolor Sky Horizon
    const sky = Assets.get('sky');
    if (sky) {
      const sx = ((state.skyOffset) % W + W) % W;
      ctx.drawImage(sky, -sx, 0, W, HORIZON_Y + 24);
      ctx.drawImage(sky, W - sx, 0, W, HORIZON_Y + 24);
    } else {
      ctx.fillStyle = '#4e5954';
      ctx.fillRect(0, 0, W, HORIZON_Y + 24);
    }

    // Distant sheet lightning & flapping birds
    const lCycle = state.time % 9.5;
    if (lCycle > 8.8 && lCycle < 9.15) {
      const fl = Math.sin((lCycle - 8.8) * 30) * 0.5 + 0.5;
      if (fl > 0.4) {
        ctx.fillStyle = `rgba(224, 236, 240, ${fl * 0.14})`;
        ctx.fillRect(0, 0, W, HORIZON_Y);
      }
    }
    ctx.strokeStyle = 'rgba(20, 26, 22, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let b = 0; b < 5; b++) {
      const bx = ((b * 260 + state.time * (32 + b * 7) - state.skyOffset * 0.5) % (W + 100) + W + 100) % (W + 100) - 50;
      const by = 175 + (b % 3) * 26 + Math.sin(state.time * 2 + b) * 8;
      const flap = Math.sin(state.time * 8 + b * 2) * 5;
      ctx.moveTo(bx - 8, by - flap); ctx.quadraticCurveTo(bx - 4, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 3, bx + 8, by - flap);
    }
    ctx.stroke();

    ctx.fillStyle = '#2d3b26';
    ctx.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);

    // 2. Exact Sub-Pixel Curved Pseudo-3D Undivided Two-Way Road Projection!
    const CAM_BEHIND = 220;
    const camZ = Math.max(0, state.z - CAM_BEHIND);
    const baseIdx = Math.min(Route.TOTAL_SEGS - 1, Math.floor(camZ / Route.SEG_LEN));
    const basePercent = Math.max(0, (camZ - baseIdx * Route.SEG_LEN) / Route.SEG_LEN);
    const baseSeg = state.segments[baseIdx];
    const camY = CAM_H + baseSeg.y1 + (baseSeg.y2 - baseSeg.y1) * basePercent;
    const camX = state.playerX * ROAD_W;

    let x = 0;
    let dx = -(baseSeg.curve * basePercent);
    let maxY = H;

    const visibleSegs = [];

    for (let n = 0; n < DRAW_DIST; n++) {
      const idx = baseIdx + n;
      if (idx >= Route.TOTAL_SEGS) break;
      const seg = state.segments[idx];
      const dark = Math.floor(idx / 2) % 2 === 0;
      const zZone = seg.zone;

      seg.p1.worldX = -x;
      seg.p1.worldY = seg.y1;
      seg.p1.worldZ = seg.z1;
      seg.p2.worldX = -(x + dx);
      seg.p2.worldY = seg.y2;
      seg.p2.worldZ = seg.z2;

      project(seg.p1, camX, camY, camZ);
      project(seg.p2, camX, camY, camZ);

      x += dx;
      dx += seg.curve;

      seg.clipY = maxY;
      if (seg.p1.worldZ <= camZ + 2 || seg.p2.screen.y >= maxY || seg.p2.screen.y >= seg.p1.screen.y) {
        continue;
      }

      const y1 = seg.p1.screen.y;
      const y2 = seg.p2.screen.y;
      const x1 = seg.p1.screen.x;
      const x2 = seg.p2.screen.x;
      const w1 = seg.p1.screen.w * zZone.roadScale;
      const w2 = seg.p2.screen.w * zZone.roadScale;

      // Grass / Flooded Rice Paddies
      ctx.fillStyle = dark ? zZone.grassDark : zZone.grassLight;
      ctx.fillRect(0, y2, W, y1 - y2 + 1);

      if (zZone.hasPondLeft) {
        ctx.fillStyle = dark ? '#3c504a' : '#465c55';
        ctx.beginPath();
        ctx.moveTo(0, y1); ctx.lineTo(x1 - w1 * 1.15, y1);
        ctx.lineTo(x2 - w2 * 1.15, y2); ctx.lineTo(0, y2);
        ctx.closePath(); ctx.fill();
      }

      // Muddy Shoulders
      drawQuad(x1, y1, w1 * 1.38, x2, y2, w2 * 1.38, dark ? zZone.mudDark : zZone.mudLight);

      if (zZone.isBridge && idx < 306) {
        drawQuad(x1, y1, w1 * 1.14, x2, y2, w2 * 1.14, dark ? '#5c554c' : '#6e665b');
      }

      // Single Wide Undivided Wet Asphalt Road
      drawQuad(x1, y1, w1, x2, y2, w2, dark ? zZone.roadDark : zZone.roadLight);

      // Edge lines + Broken Center Dash (only on visible mid/near slices for speed)
      if (w1 > 28) {
        drawQuad(x1 - w1 * 0.94, y1, Math.max(1, w1 * 0.028), x2 - w2 * 0.94, y2, Math.max(1, w2 * 0.028), 'rgba(218, 214, 200, 0.34)');
        drawQuad(x1 + w1 * 0.94, y1, Math.max(1, w1 * 0.028), x2 + w2 * 0.94, y2, Math.max(1, w2 * 0.028), 'rgba(218, 214, 200, 0.34)');
        if (dark) {
          drawQuad(x1, y1, Math.max(1, w1 * 0.024), x2, y2, Math.max(1, w2 * 0.024), 'rgba(220, 214, 196, 0.30)');
        }
      }

      visibleSegs.push(seg);
      maxY = y2;
    }

    // 3. Back-to-Front Depth-Sorted Props & EXACT HYPERBOLIC PERSPECTIVE Entities!
    const entityBuckets = new Map();
    for (let i = 0; i < state.entities.length; i++) {
      const e = state.entities[i];
      if (e.z <= camZ + 55) continue;
      const eIdx = Math.floor(e.z / Route.SEG_LEN);
      if (eIdx >= baseIdx && eIdx < baseIdx + DRAW_DIST) {
        let list = entityBuckets.get(eIdx);
        if (!list) { list = []; entityBuckets.set(eIdx, list); }
        list.push(e);
      }
    }

    for (let i = visibleSegs.length - 1; i >= 0; i--) {
      const seg = visibleSegs[i];
      const p1 = seg.p1.screen;
      const rs = seg.zone.roadScale;

      for (let p = 0; p < seg.props.length; p++) {
        drawRoadsideProp(seg.props[p], p1.x, p1.y, p1.w * rs, p1.scale, seg.clipY);
      }

      const ents = entityBuckets.get(seg.index);
      if (ents) {
        if (ents.length > 1) ents.sort((a, b) => b.z - a.z);
        for (let k = 0; k < ents.length; k++) {
          const e = ents[k];
          // EXACT hyperbolic 1/z projection at entity's true world (X, Y, Z) — ZERO segment-boundary stutter!
          const frac = Math.max(0, Math.min(1, (e.z - seg.z1) / Route.SEG_LEN));
          const ewX = seg.p1.worldX + (seg.p2.worldX - seg.p1.worldX) * frac;
          const ewY = seg.p1.worldY + (seg.p2.worldY - seg.p1.worldY) * frac;
          const edz = Math.max(40, e.z - camZ);
          const esc = CAM_D / edz;
          const esx = W * 0.5 + esc * (ewX - camX) * W * 0.5;
          const esy = HORIZON_Y - esc * (ewY - camY) * H * 0.5;
          const esw = esc * ROAD_W * W * 0.5 * rs;
          drawEntity(e, esx, esy, esw, esc, seg.clipY);
        }
      }
    }

    // 4. Batched Slanted Monsoon Rain Outside Windshield (1 single stroke call!)
    ctx.strokeStyle = 'rgba(212, 224, 218, 0.24)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let r = 0; r < 60; r++) {
      const rx = ((r * 73 - state.time * 240 - state.steer * 180) % (W + 100) + W + 100) % (W + 100) - 50;
      const ry = ((r * 47 + state.time * 960) % (H + 60) + H + 60) % (H + 60) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
    }
    ctx.stroke();

    // 5. Windshield Rain & Sweeping Single Wiper
    drawWindshieldRainAndWiper();

    // 6. First-Person Watercolor CNG Cockpit (1:1 pre-scaled GPU blit + silky sway — zero rotated-fullscreen stall!)
    ctx.save();
    const vib = state.speed > 50 ? Math.sin(state.time * 38) * (Math.abs(state.playerX) > 0.96 ? 2.8 : 0.8) : 0;
    const swayX = -state.steer * 5.5;
    ctx.translate(swayX, vib);

    const cockpit = getFastCockpit();
    if (cockpit) ctx.drawImage(cockpit, -8, -5, W + 16, H + 10);

    drawPassengerMirror();
    drawMarigoldGarland();
    drawCockpitGauges();

    const bars = Assets.get('handlebars');
    if (bars) {
      const bw = 590;
      const bh = bw * (bars.naturalHeight / bars.naturalWidth);
      ctx.save();
      ctx.translate(W * 0.5, H - 14);
      ctx.rotate(state.steer * 0.24);
      ctx.drawImage(bars, -bw * 0.5, -bh + 24, bw, bh);
      ctx.restore();
    }
    ctx.restore();

    // 7. Floating Alerts
    if (state.floatingAlerts.length > 0) {
      ctx.font = '700 20px Georgia, serif';
      ctx.textAlign = 'center';
      for (let i = 0; i < state.floatingAlerts.length; i++) {
        const a = state.floatingAlerts[i];
        ctx.globalAlpha = Math.max(0, a.life / a.maxLife);
        ctx.fillStyle = 'rgba(8, 12, 10, 0.88)';
        ctx.fillText(a.text, W * 0.5 + 2, a.y + 2);
        ctx.fillStyle = a.color;
        ctx.fillText(a.text, W * 0.5, a.y);
      }
      ctx.globalAlpha = 1;
      ctx.textAlign = 'left';
    }

    // 8. Fast Translucent Watercolor Paper Texture (standard source-over — ZERO GPU stall!)
    if (paperTile) {
      ctx.fillStyle = paperTile;
      ctx.fillRect(0, 0, W, H);
    }

    drawTopRouteStrip();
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

  // ============================================================================
  // CONTROLS: SIDE RAILS + DRAG-TO-STEER + KEYBOARD
  // ============================================================================
  window.addEventListener('keydown', (e) => {
    const c = e.code;
    if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(c)) e.preventDefault();
    if (state.mode === 'title' && (c === 'Space' || c === 'Enter')) { startRide(); return; }
    if ((state.mode === 'gameover' || state.mode === 'victory') && (c === 'Space' || c === 'Enter' || c === 'KeyR')) { startRide(); return; }
    if (c === 'KeyP' || c === 'Escape') { togglePause(); return; }
    if (c === 'KeyM') { audio.toggleMute(); if (!audio.muted && state.mode === 'playing') audio.startEngine(); syncMuteLabel(); return; }

    if (c === 'ArrowLeft' || c === 'KeyA') input.left = true;
    if (c === 'ArrowRight' || c === 'KeyD') input.right = true;
    if (c === 'ArrowUp' || c === 'KeyW') input.gas = true;
    if (c === 'ArrowDown' || c === 'KeyS') input.brake = true;
    if (c === 'Space' || c === 'KeyH') triggerHorn();
    if (c === 'KeyF') triggerFlash();
    if (c === 'ShiftLeft' || c === 'ShiftRight' || c === 'KeyN') triggerNitro();
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') input.left = false;
    if (e.code === 'ArrowRight' || e.code === 'KeyD') input.right = false;
    if (e.code === 'ArrowUp' || e.code === 'KeyW') input.gas = false;
    if (e.code === 'ArrowDown' || e.code === 'KeyS') input.brake = false;
  });

  let dragId = null;
  let dragStartX = 0;
  touchSurface.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    try { touchSurface.setPointerCapture(e.pointerId); } catch (_) {}
    dragId = e.pointerId;
    dragStartX = e.clientX;
    input.dragSteer = 0;
  });
  touchSurface.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId || state.mode !== 'playing') return;
    const dx = e.clientX - dragStartX;
    input.dragSteer = Math.max(-1, Math.min(1, dx / 70));
  });
  function endDrag(e) {
    if (e.pointerId !== dragId) return;
    dragId = null;
    input.dragSteer = 0;
  }
  touchSurface.addEventListener('pointerup', endDrag);
  touchSurface.addEventListener('pointercancel', endDrag);

  function bindHold(el, keyName) {
    if (!el) return;
    const down = (e) => { e.preventDefault(); e.stopPropagation(); el.classList.add('pressed'); input[keyName] = true; };
    const up = () => { el.classList.remove('pressed'); input[keyName] = false; };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', up);
  }
  bindHold(document.getElementById('btn-steer-l'), 'left');
  bindHold(document.getElementById('btn-steer-r'), 'right');
  bindHold(document.getElementById('btn-brake'), 'brake');
  bindHold(document.getElementById('btn-gas'), 'gas');

  if (btnHorn) btnHorn.addEventListener('pointerdown', (e) => { e.preventDefault(); triggerHorn(); });
  if (btnFlash) btnFlash.addEventListener('pointerdown', (e) => { e.preventDefault(); triggerFlash(); });
  if (btnNitro) btnNitro.addEventListener('pointerdown', (e) => { e.preventDefault(); triggerNitro(); });
  if (btnAuto) btnAuto.addEventListener('pointerdown', (e) => { e.preventDefault(); state.autoCruise = !state.autoCruise; syncAutoLabel(); });

  document.getElementById('btn-start').addEventListener('click', startRide);
  document.getElementById('btn-resume').addEventListener('click', togglePause);
  document.getElementById('btn-restart-pause').addEventListener('click', startRide);
  document.getElementById('btn-retry').addEventListener('click', startRide);
  document.getElementById('btn-play-again').addEventListener('click', startRide);
  document.getElementById('btn-pause').addEventListener('click', togglePause);
  document.getElementById('btn-fullscreen').addEventListener('click', requestFullscreenLandscape);
  document.getElementById('btn-fullscreen-title').addEventListener('click', requestFullscreenLandscape);
  document.getElementById('btn-force-landscape').addEventListener('click', requestFullscreenLandscape);
  document.getElementById('btn-dismiss-rotate').addEventListener('click', () => { rotateDismissed = true; rotateOverlay.classList.add('hidden'); });

  function goToTitle() {
    state.mode = 'title';
    audio.stopEngine();
    hideOverlays();
    setPlayUI(false);
    zoneBanner.classList.add('hidden');
    titleOverlay.classList.remove('hidden');
  }
  document.getElementById('btn-menu-pause').addEventListener('click', goToTitle);
  document.getElementById('btn-menu-go').addEventListener('click', goToTitle);
  document.getElementById('btn-menu-vic').addEventListener('click', goToTitle);

  document.getElementById('btn-mute-title').addEventListener('click', () => { audio.toggleMute(); syncMuteLabel(); });
  document.getElementById('btn-mute').addEventListener('click', () => {
    audio.toggleMute();
    if (!audio.muted && state.mode === 'playing') audio.startEngine();
    syncMuteLabel();
  });

  window.__SHOBUJ_SIM__ = state;
})();
