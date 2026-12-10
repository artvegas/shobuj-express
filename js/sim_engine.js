// Shobuj Express: First-Person Bangladesh CNG Monsoon Simulator (1280x720 Curved Pseudo-3D Engine)
(() => {
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';

  const W = 1280;
  const H = 720;
  const HORIZON_Y = 304;
  const ROAD_W = 2150;
  const CAM_H = 1040;
  const CAM_D = 0.84;
  const DRAW_DIST = 108;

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

  // Orientation Handling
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

  // Pre-bake cold-pressed watercolor paper grain
  let paperPattern = null;
  function getPaperPattern() {
    if (paperPattern) return paperPattern;
    const pc = document.createElement('canvas');
    pc.width = 256; pc.height = 256;
    const pctx = pc.getContext('2d');
    const img = pctx.createImageData(256, 256);
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4;
        const w = Math.sin(x * 0.24) * 4 + Math.cos(y * 0.26) * 4;
        const v = Math.max(210, Math.min(255, Math.round(240 + w + (Math.random() - 0.5) * 24)));
        img.data[i] = v; img.data[i + 1] = v - 3; img.data[i + 2] = v - 9; img.data[i + 3] = 255;
      }
    }
    pctx.putImageData(img, 0, 0);
    paperPattern = ctx.createPattern(pc, 'repeat');
    return paperPattern;
  }

  // Simulator State
  const state = {
    mode: 'title', // title | playing | paused | gameover | victory
    time: 0,
    segments: Route.buildSegments(),
    entities: Route.buildInitialEntities(),
    z: 0,
    playerX: -0.42, // left Bangladesh driving lane (-1..+1 asphalt, beyond = mud shoulder)
    speed: 0,       // world units/sec (max ~2850 normal = ~78 km/h, nitro ~3650 = ~98 km/h)
    maxSpeed: 2850,
    steer: 0,       // -1..+1 smooth handlebar angle
    garlandAngle: 0,
    garlandVel: 0,
    wiperPhase: 0,
    skyOffset: 0,
    autoCruise: true,

    timeLeft: 82.0,
    fare: 250,
    closePasses: 0,
    hearts: 3,
    nitro: 45, // 0..100
    nitroTimer: 0,
    hornTimer: 0,
    flashTimer: 0,
    invulnTimer: 0,
    shakeTimer: 0,
    shakeMag: 0,
    mudSplatter: 0,
    passengerMood: 'calm', // calm | gasp | panic | happy
    passengerMoodTimer: 0,
    currentZoneId: -1,
    bannerTimer: 0,

    floatingAlerts: [],
    windshieldDrops: Array.from({ length: 46 }, () => ({
      x: 270 + Math.random() * 740,
      y: 148 + Math.random() * 340,
      r: 1.5 + Math.random() * 2.8,
      vy: 18 + Math.random() * 34
    }))
  };

  // Input State (Supports side rail buttons + drag-to-steer + keyboard simultaneously!)
  const input = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    dragSteer: 0
  };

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
    state.bannerTimer = 2.0;
  }

  function addAlert(text, color = '#e3c786') {
    state.floatingAlerts.push({ text, color, y: 295, life: 1.15, maxLife: 1.15 });
  }

  function triggerShake(mag = 10, dur = 0.28) {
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
    state.speed = 650;
    state.steer = 0;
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

    // Startle nearby human jaywalkers into pausing or stepping back!
    for (const e of state.entities) {
      const dz = e.z - state.z;
      if (dz > 0 && dz < 4200) {
        if ((e.kind === 'jaywalker_umbrella' || e.kind === 'jaywalker_sari') && !e.hornReacted) {
          e.hornReacted = true;
          e.dir = -e.dir; // jump back toward verge!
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
        e.overtakeTargetX = 0.34; // Coach driver pulls back right!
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
    triggerShake(6, 0.25);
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
  // UPDATE LOOP
  // ============================================================================
  function update(rawDt) {
    if (state.mode === 'paused') return;
    const dt = Math.min(0.05, rawDt);
    state.time += dt;
    state.wiperPhase += dt * 2.5;

    // Update windshield raindrops
    for (const d of state.windshieldDrops) {
      d.y += d.vy * dt;
      if (d.y > 488) {
        d.y = 148 + Math.random() * 40;
        d.x = 270 + Math.random() * 740;
      }
    }

    // Attract cruising on Title / Ending screens
    if (state.mode !== 'playing') {
      state.z = (state.z + dt * 1150) % (Route.TRACK_LEN - 2000);
      const seg = state.segments[Math.floor(state.z / Route.SEG_LEN) % Route.TOTAL_SEGS];
      state.skyOffset += seg.curve * dt * 26;
      state.steer = Math.sin(state.time * 0.8) * 0.14;
      state.garlandAngle = Math.sin(state.time * 2.2) * 0.10;
      return;
    }

    // Timers
    if (state.bannerTimer > 0) {
      state.bannerTimer -= dt;
      if (state.bannerTimer <= 0) zoneBanner.classList.add('hidden');
    }
    if (state.nitroTimer > 0) state.nitroTimer = Math.max(0, state.nitroTimer - dt);
    if (state.hornTimer > 0) state.hornTimer = Math.max(0, state.hornTimer - dt);
    if (state.flashTimer > 0) state.flashTimer = Math.max(0, state.flashTimer - dt);
    if (state.invulnTimer > 0) state.invulnTimer = Math.max(0, state.invulnTimer - dt);
    if (state.shakeTimer > 0) state.shakeTimer = Math.max(0, state.shakeTimer - dt);
    if (state.mudSplatter > 0) state.mudSplatter = Math.max(0, state.mudSplatter - dt * 0.45);
    if (state.passengerMoodTimer > 0) {
      state.passengerMoodTimer -= dt;
      if (state.passengerMoodTimer <= 0) state.passengerMood = state.timeLeft < 20 ? 'panic' : 'calm';
    } else if (state.timeLeft < 20) {
      state.passengerMood = 'panic';
    }

    // Passenger Drop-Off Timer!
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.timeLeft <= 0) {
      triggerGameOver('TIME EXPIRED — GROOM LEFT!', 'Use Nitro on the Taal Palm Straight & honk early so jaywalkers clear your lane!');
      return;
    }

    // Current Road Segment & Zone
    const segIdx = Math.min(Route.TOTAL_SEGS - 1, Math.floor(state.z / Route.SEG_LEN));
    const curSeg = state.segments[segIdx];
    if (curSeg.zone.id !== state.currentZoneId) {
      state.currentZoneId = curSeg.zone.id;
      showZoneBanner(curSeg.zone);
    }

    // Acceleration, Braking, Nitro & Mud Shoulder Drag
    const onMud = Math.abs(state.playerX) > 0.96;
    const isBoosting = state.nitroTimer > 0;
    const effectiveMax = isBoosting ? 3680 : (onMud ? 1720 : state.maxSpeed);

    const pressingGas = input.gas || (state.autoCruise && !input.brake);
    if (input.brake) {
      state.speed = Math.max(0, state.speed - 2950 * dt);
    } else if (isBoosting) {
      state.speed = Math.min(effectiveMax, state.speed + 2600 * dt);
    } else if (pressingGas) {
      const accel = input.gas ? 1450 : 1080; // Holding GAS accelerates even harder than auto-cruise!
      const cap = input.gas ? effectiveMax : Math.min(effectiveMax, 2480);
      if (state.speed < cap) state.speed = Math.min(cap, state.speed + accel * dt);
      else state.speed = Math.max(cap, state.speed - 900 * dt);
    } else {
      state.speed = Math.max(0, state.speed - 750 * dt);
    }

    if (onMud && state.speed > 700) {
      state.mudSplatter = Math.min(1, state.mudSplatter + dt * 0.9);
      triggerShake(2.2, 0.08);
    }

    // Steering + Curve Centrifugal Push!
    let targetSteer = 0;
    if (input.left) targetSteer -= 1;
    if (input.right) targetSteer += 1;
    if (Math.abs(input.dragSteer) > 0.02) targetSteer = Math.max(-1, Math.min(1, input.dragSteer));

    state.steer += (targetSteer - state.steer) * Math.min(1, dt * 11);

    const speedRatio = Math.min(1.2, state.speed / state.maxSpeed);
    const lateralSpeed = 1.65 * (0.28 + speedRatio * 0.72);
    state.playerX += state.steer * lateralSpeed * dt;
    // Centrifugal force pulls CNG slightly outward on sweeping S-curves!
    state.playerX -= curSeg.curve * speedRatio * speedRatio * 0.42 * dt;
    state.playerX = Math.max(-1.38, Math.min(1.38, state.playerX));

    // Marigold garland pendulum physics!
    const garlandForce = -state.steer * 2.6 + curSeg.curve * speedRatio * 0.55;
    state.garlandVel += (garlandForce - state.garlandAngle * 14 - state.garlandVel * 3.8) * dt;
    state.garlandAngle = Math.max(-0.55, Math.min(0.55, state.garlandAngle + state.garlandVel * dt));

    // Advance along route
    state.z += state.speed * dt;
    state.skyOffset += curSeg.curve * speedRatio * dt * 52;
    state.nitro = Math.min(100, state.nitro + dt * 2.2);
    audio.updateEngine(speedRatio, onMud, isBoosting);

    // Check Finish Line (Upazila Bus Stand Arch!)
    if (state.z >= (Route.TOTAL_SEGS - 12) * Route.SEG_LEN) {
      triggerVictory();
      return;
    }

    // --- UPDATE ALL ROAD ENTITIES (Two-Way Traffic, Overtaking Buses, Cows & Jaywalkers!) ---
    for (const e of state.entities) {
      if (e.kind === 'bus_oncoming') {
        e.z += e.speed * dt;
        const dz = e.z - state.z;
        // Aggressive Express Coach Bus Overtake AI!
        if (e.aggressive && dz > 0 && dz < 4800) {
          if (!e.overtaking) {
            e.overtaking = true;
            if (!e.honkedAtPlayer) {
              e.honkedAtPlayer = true;
              audio.playBusHorn();
              addAlert('ONCOMING COACH OVERTAKING!', '#e07272');
            }
          }
          e.x += (e.overtakeTargetX - e.x) * Math.min(1, dt * 1.9);
        } else if (dz < 3200 && dz > 2600 && !e.honkedAtPlayer) {
          e.honkedAtPlayer = true;
          audio.playBusHorn();
        }
        // Recycle bus further ahead if it passes far behind player so road stays lively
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
          e.x += e.dir * walkSpeed * dt;
          e.x = Math.max(-1.28, Math.min(1.28, e.x));
        }
      }

      // --- Collision & Close Pass Detection ---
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
            triggerShake(16, 0.38);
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

    // Floating Alerts
    for (let i = state.floatingAlerts.length - 1; i >= 0; i--) {
      const a = state.floatingAlerts[i];
      a.y -= dt * 36;
      a.life -= dt;
      if (a.life <= 0) state.floatingAlerts.splice(i, 1);
    }

    // Sync Nitro & Horn Button States
    if (btnNitro) {
      btnNitro.classList.toggle('active-ab', state.nitroTimer > 0);
      btnNitro.classList.toggle('ready', state.nitroTimer <= 0 && state.nitro >= 30);
      btnNitro.classList.toggle('locked', state.nitroTimer <= 0 && state.nitro < 30);
    }
    if (btnHorn) btnHorn.classList.toggle('active-ab', state.hornTimer > 0.15);
    if (btnFlash) btnFlash.classList.toggle('active-ab', state.flashTimer > 0.1);
  }

  // ============================================================================
  // CURVED PSEUDO-3D PROJECTION & RENDERER
  // ============================================================================
  function project(p, camX, camY, camZ) {
    const dz = Math.max(1, p.worldZ - camZ);
    const scale = CAM_D / dz;
    p.screen.scale = scale;
    p.screen.x = Math.round(W * 0.5 + scale * (p.worldX - camX) * W * 0.5);
    p.screen.y = Math.round(HORIZON_Y - scale * (p.worldY - camY) * H * 0.5);
    p.screen.w = Math.round(scale * ROAD_W * W * 0.5);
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

  function drawRoadsideProp(prop, sx, sy, sw, scale, clipY) {
    const px = sx + prop.offset * sw;
    if (prop.kind === 'post') {
      // Iconic Red & White Bangladeshi roadside concrete guard post!
      const pw = Math.max(3, scale * 110 * W * 0.5);
      const ph = pw * 3.1;
      if (sy - ph > clipY) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip();
      ctx.fillStyle = '#cfcabd';
      ctx.fillRect(px - pw * 0.5, sy - ph, pw, ph);
      ctx.fillStyle = '#8f2c27';
      ctx.fillRect(px - pw * 0.5, sy - ph * 0.85, pw, ph * 0.22);
      ctx.fillRect(px - pw * 0.5, sy - ph * 0.42, pw, ph * 0.22);
      ctx.restore();
      return;
    }

    if (prop.kind === 'milestone') {
      // Iconic Yellow-and-Red Bangladesh Kilometer Milestone!
      const mw = Math.max(5, scale * 240 * W * 0.5);
      const mh = mw * 1.45;
      if (sy - mh > clipY) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip();
      ctx.fillStyle = '#c49831';
      ctx.fillRect(px - mw * 0.5, sy - mh * 0.72, mw, mh * 0.72);
      ctx.fillStyle = '#8f2c27';
      ctx.beginPath();
      ctx.arc(px, sy - mh * 0.72, mw * 0.5, Math.PI, 0);
      ctx.fill();
      ctx.restore();
      return;
    }

    if (prop.kind === 'finish_arch') {
      // Upazila Bus Stand Drop-Off Finish Arch!
      const archW = sw * 2.3;
      const archH = archW * 0.48;
      if (sy - archH > clipY) return;
      ctx.save();
      ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip();
      const pilW = Math.max(8, archW * 0.07);
      ctx.fillStyle = '#383028';
      ctx.fillRect(sx - archW * 0.5, sy - archH, pilW, archH);
      ctx.fillRect(sx + archW * 0.5 - pilW, sy - archH, pilW, archH);
      ctx.fillStyle = '#1f2e25';
      ctx.fillRect(sx - archW * 0.52, sy - archH, archW * 1.04, archH * 0.28);
      ctx.strokeStyle = '#cca662';
      ctx.lineWidth = 3;
      ctx.strokeRect(sx - archW * 0.52, sy - archH, archW * 1.04, archH * 0.28);
      if (archW > 180) {
        ctx.fillStyle = '#f0e6d2';
        ctx.font = `700 ${Math.max(12, Math.round(archW * 0.055))}px Georgia, serif`;
        ctx.textAlign = 'center';
        ctx.fillText('UPAZILA BUS STAND · DROP-OFF', sx, sy - archH * 0.82);
        ctx.textAlign = 'left';
      }
      ctx.restore();
      return;
    }

    const img = Assets.get(prop.kind);
    if (!img) return;
    const baseW = prop.kind === 'prop_taal' ? 680 : (prop.kind === 'prop_hut' ? 2050 : 2100);
    const drawW = scale * baseW * (prop.scale || 1) * W * 0.5;
    const drawH = drawW * (img.naturalHeight / img.naturalWidth);
    if (drawW < 6 || sy - drawH > clipY) return;

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip();
    ctx.drawImage(img, px - drawW * 0.5, sy - drawH, drawW, drawH);

    // Warm monsoon kerosene lantern glow outside Haat market huts!
    if (prop.lantern && drawW > 50) {
      const lg = ctx.createRadialGradient(px, sy - drawH * 0.35, 2, px, sy - drawH * 0.35, drawW * 0.38);
      lg.addColorStop(0, 'rgba(248, 194, 96, 0.55)');
      lg.addColorStop(1, 'rgba(248, 194, 96, 0)');
      ctx.fillStyle = lg;
      ctx.beginPath(); ctx.arc(px, sy - drawH * 0.35, drawW * 0.38, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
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
    const drawW = scale * (worldWidths[e.kind] || 900) * W * 0.5;
    const drawH = drawW * (img.naturalHeight / img.naturalWidth);
    if (drawW < 6 || sy - drawH > clipY) return;

    ctx.save();
    ctx.beginPath(); ctx.rect(0, 0, W, clipY); ctx.clip();

    // Wet road contact shadow
    ctx.fillStyle = 'rgba(8, 12, 10, 0.48)';
    ctx.beginPath();
    ctx.ellipse(ex, sy - 2, drawW * 0.44, Math.max(2, drawH * 0.05), 0, 0, Math.PI * 2);
    ctx.fill();

    // Subtle walk bob for jaywalkers
    const bob = (e.crossing ? Math.abs(Math.sin(state.time * 10 + e.z)) * (drawH * 0.04) : 0);

    // Flip cow/jaywalker smoothly based on movement direction
    ctx.save();
    if ((e.kind === 'jaywalker_umbrella' || e.kind === 'jaywalker_sari') && e.dir < 0) {
      ctx.translate(ex, 0);
      ctx.scale(-1, 1);
      ctx.drawImage(img, -drawW * 0.5, sy - drawH - bob, drawW, drawH);
    } else {
      ctx.drawImage(img, ex - drawW * 0.5, sy - drawH - bob, drawW, drawH);
    }
    ctx.restore();

    // ONCOMING EXPRESS COACH BUS: Blazing Warm Headlight Glare + Overtake High-Beam Flash!
    if (e.kind === 'bus_oncoming' && drawW > 18) {
      const hlY = sy - drawH * 0.28;
      const hlSpread = drawW * 0.30;
      const flashBright = e.overtaking && Math.floor(state.time * 12) % 2 === 0;
      const glowR = drawW * (flashBright ? 0.55 : 0.34);

      for (const side of [-1, 1]) {
        const hx = ex + side * hlSpread;
        const g = ctx.createRadialGradient(hx, hlY, 2, hx, hlY, glowR);
        g.addColorStop(0, flashBright ? 'rgba(255, 252, 224, 0.96)' : 'rgba(255, 226, 152, 0.85)');
        g.addColorStop(0.4, flashBright ? 'rgba(255, 220, 140, 0.42)' : 'rgba(245, 194, 96, 0.26)');
        g.addColorStop(1, 'rgba(245, 194, 96, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.arc(hx, hlY, glowR, 0, Math.PI * 2); ctx.fill();
      }
      // Wet road headlight reflection pool right under the charging coach!
      ctx.fillStyle = 'rgba(248, 206, 118, 0.22)';
      ctx.beginPath();
      ctx.ellipse(ex, sy + drawH * 0.04, drawW * 0.52, Math.max(3, drawH * 0.08), 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Startled exclamation mark above jaywalkers when honked at!
    if (e.hornReacted && (e.kind === 'jaywalker_umbrella' || e.kind === 'jaywalker_sari') && drawW > 24) {
      ctx.fillStyle = '#f2ca6b';
      ctx.font = `700 ${Math.max(14, Math.round(drawH * 0.2))}px Georgia, serif`;
      ctx.textAlign = 'center';
      ctx.fillText('!', ex, sy - drawH - 8);
      ctx.textAlign = 'left';
    }

    ctx.restore();
  }

  // ============================================================================
  // FIRST-PERSON WATERCOLOR CNG COCKPIT RENDERER
  // ============================================================================
  function drawPassengerMirror() {
    // Exact mirror interior coordinates from sim_cockpit.png (x: 536..744, y: 124..184)
    const mx = 538, my = 126, mw = 204, mh = 56;
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(mx, my, mw, mh, 8);
    ctx.clip();

    // Dim rainy rear-cabin background inside mirror
    const bg = ctx.createLinearGradient(mx, my, mx, my + mh);
    bg.addColorStop(0, '#2e3835');
    bg.addColorStop(1, '#1a211f');
    ctx.fillStyle = bg;
    ctx.fillRect(mx, my, mw, mh);

    // Subtle cage bars behind Khala (Auntie)
    ctx.strokeStyle = 'rgba(12, 16, 14, 0.45)';
    ctx.lineWidth = 2;
    for (let cx = mx + 22; cx < mx + mw; cx += 24) {
      ctx.beginPath(); ctx.moveTo(cx, my); ctx.lineTo(cx, my + mh); ctx.stroke();
    }

    // Auntie (Khala) watercolor silhouette & reacting face!
    const bob = Math.sin(state.time * 12) * 1.4;
    const fx = mx + mw * 0.5;
    const fy = my + 34 + bob;
    // Terracotta sari shawl over shoulders
    ctx.fillStyle = '#8f3a2e';
    ctx.beginPath();
    ctx.ellipse(fx, fy + 20, 34, 20, 0, Math.PI, 0);
    ctx.fill();
    // Head
    ctx.fillStyle = '#b57b52';
    ctx.beginPath(); ctx.ellipse(fx, fy, 14, 17, 0, 0, Math.PI * 2); ctx.fill();
    // Hair & sari head drape
    ctx.fillStyle = '#241c18';
    ctx.beginPath(); ctx.arc(fx, fy - 4, 14, Math.PI * 1.05, Math.PI * 1.95); ctx.fill();
    ctx.strokeStyle = '#a34838'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(fx, fy - 1, 16, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();

    // Live Facial Expressions!
    const mood = state.passengerMood;
    const eyeR = (mood === 'gasp' || mood === 'panic') ? 3.2 : 2.1;
    ctx.fillStyle = '#f2ede4';
    ctx.beginPath();
    ctx.arc(fx - 5, fy - 2, eyeR, 0, Math.PI * 2);
    ctx.arc(fx + 5, fy - 2, eyeR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#17120e';
    ctx.beginPath();
    ctx.arc(fx - 5, fy - 2, 1.3, 0, Math.PI * 2);
    ctx.arc(fx + 5, fy - 2, 1.3, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#3b1f14';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    if (mood === 'gasp' || mood === 'panic') {
      ctx.fillStyle = '#3b1f14';
      ctx.ellipse(fx, fy + 7, 4, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (mood === 'happy') {
      ctx.arc(fx, fy + 5, 5, 0.1 * Math.PI, 0.9 * Math.PI);
      ctx.stroke();
    } else {
      ctx.moveTo(fx - 4, fy + 7); ctx.lineTo(fx + 4, fy + 7);
      ctx.stroke();
    }

    // Subtle mirror glass reflection diagonal
    ctx.fillStyle = 'rgba(220, 232, 224, 0.09)';
    ctx.beginPath();
    ctx.moveTo(mx + 14, my); ctx.lineTo(mx + 62, my); ctx.lineTo(mx + 34, my + mh); ctx.lineTo(mx - 10, my + mh);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawMarigoldGarland() {
    // Physics-swinging Bangladeshi orange marigold garland hanging beneath the mirror!
    ctx.save();
    ctx.translate(640, 186);
    ctx.rotate(state.garlandAngle);

    const beads = 7;
    for (let i = 0; i < beads; i++) {
      const t = i / (beads - 1);
      const y = 8 + i * 11;
      const spread = Math.sin(t * Math.PI) * 16;
      const col = i % 2 === 0 ? '#d96f1a' : '#e89b24';
      // Left & right strand flowers
      for (const side of [-1, 1]) {
        const bx = side * spread;
        ctx.fillStyle = '#3b2410';
        ctx.beginPath(); ctx.arc(bx, y, 7.2, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = col;
        ctx.beginPath(); ctx.arc(bx, y, 6, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f5c258';
        ctx.beginPath(); ctx.arc(bx - 1.5, y - 1.5, 2.2, 0, Math.PI * 2); ctx.fill();
      }
    }
    // Bottom tassel
    ctx.fillStyle = '#3a6636';
    ctx.beginPath(); ctx.arc(0, 84, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a83428';
    ctx.beginPath(); ctx.moveTo(-4, 88); ctx.lineTo(4, 88); ctx.lineTo(0, 102); ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  function drawWindshieldRainAndWiper() {
    ctx.save();
    // Clip cleanly to the CNG windshield glass area
    ctx.beginPath();
    ctx.roundRect(268, 146, 744, 354, 24);
    ctx.clip();

    // High-beam flash wash on wet glass & mist!
    if (state.flashTimer > 0) {
      ctx.fillStyle = `rgba(255, 246, 204, ${(state.flashTimer / 0.45) * 0.24})`;
      ctx.fillRect(268, 146, 744, 354);
    }

    // Mud shoulder splatters on windshield
    if (state.mudSplatter > 0.02) {
      ctx.fillStyle = `rgba(74, 54, 34, ${state.mudSplatter * 0.55})`;
      for (let m = 0; m < 10; m++) {
        const mx = 310 + ((m * 89) % 660);
        const my = 320 + ((m * 53) % 150);
        ctx.beginPath(); ctx.ellipse(mx, my, 12 + (m % 4) * 5, 7 + (m % 3) * 4, m, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Sweeping single windshield wiper angle (-1.05 rad to +1.05 rad)
    const wiperAng = Math.sin(state.wiperPhase) * 1.05;
    const pivotX = 640;
    const pivotY = 502;

    // Raindrops on glass (faded out right behind wiper sweep!)
    ctx.fillStyle = 'rgba(218, 228, 224, 0.34)';
    for (const d of state.windshieldDrops) {
      const ang = Math.atan2(d.x - pivotX, pivotY - d.y);
      const dist = Math.hypot(d.x - pivotX, pivotY - d.y);
      if (dist < 325 && Math.abs(ang - wiperAng) < 0.24) continue; // freshly wiped clean!
      ctx.beginPath(); ctx.ellipse(d.x, d.y, d.r * 0.7, d.r * 1.4, 0.15, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle wiped arc highlight
    ctx.strokeStyle = 'rgba(230, 238, 234, 0.10)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(pivotX, pivotY, 310, -Math.PI * 0.5 - 1.05, -Math.PI * 0.5 + 1.05);
    ctx.stroke();

    // Physical Windshield Wiper Arm & Rubber Blade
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

    ctx.restore();
  }

  function drawCockpitGauges() {
    const kmh = Math.round((state.speed / state.maxSpeed) * 78);

    // 1. Live Speedometer Needle dead-center inside cockpit dial at (463, 538)
    const sx = 463, sy = 538;
    ctx.save();
    ctx.fillStyle = '#181e1b';
    ctx.beginPath(); ctx.arc(sx, sy, 25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = 'rgba(204, 166, 98, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(sx, sy, 23, 0, Math.PI * 2); ctx.stroke();

    // Tick marks
    for (let t = 0; t <= 8; t++) {
      const a = Math.PI * 0.78 + (t / 8) * Math.PI * 1.44;
      ctx.strokeStyle = t >= 7 ? '#c94c44' : '#d4c9b2';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(sx + Math.cos(a) * 16, sy + Math.sin(a) * 16);
      ctx.lineTo(sx + Math.cos(a) * 21, sy + Math.sin(a) * 21);
      ctx.stroke();
    }

    // Rotating needle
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
    ctx.restore();

    // 2. Glowing Green Digital CNG Fare Meter LCD flush at (828, 520, 74x27)
    ctx.save();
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
    ctx.restore();
  }

  function drawTopRouteStrip() {
    if (state.mode !== 'playing' && state.mode !== 'paused') return;
    const segIdx = Math.min(Route.TOTAL_SEGS - 1, Math.floor(state.z / Route.SEG_LEN));
    const zone = Route.getZoneForSeg(segIdx);
    const prog = Math.min(1, state.z / ((Route.TOTAL_SEGS - 12) * Route.SEG_LEN));
    const kmLeft = Math.max(0, (4.2 * (1 - prog))).toFixed(2);

    ctx.save();
    // Sleek smoked-glass strip tucked cleanly along the upper canvas roof trim (zero windshield block!)
    ctx.fillStyle = 'rgba(10, 14, 12, 0.78)';
    ctx.strokeStyle = 'rgba(204, 166, 98, 0.40)';
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.roundRect(22, 16, 360, 62, 6); ctx.fill(); ctx.stroke();

    ctx.fillStyle = '#cca662';
    ctx.font = '600 11px Georgia, serif';
    ctx.fillText(`ZONE ${zone.code} · ${zone.name}`, 36, 35);

    // 3 Integrity Hearts
    for (let i = 0; i < 3; i++) {
      const hx = 320 + i * 20;
      const hy = 30;
      ctx.fillStyle = i < state.hearts ? '#b83c3c' : 'rgba(255,255,255,0.14)';
      ctx.beginPath();
      ctx.arc(hx - 3.2, hy, 3.6, 0, Math.PI * 2);
      ctx.arc(hx + 3.2, hy, 3.6, 0, Math.PI * 2);
      ctx.moveTo(hx - 6.8, hy + 1); ctx.lineTo(hx, hy + 8.5); ctx.lineTo(hx + 6.8, hy + 1);
      ctx.fill();
    }

    // Route progress bar (Shonali Gram -> Upazila Stand)
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.beginPath(); ctx.roundRect(36, 44, 240, 7, 3.5); ctx.fill();
    ctx.fillStyle = '#5bb57c';
    ctx.beginPath(); ctx.roundRect(36, 44, 240 * prog, 7, 3.5); ctx.fill();

    ctx.fillStyle = '#e8e0cf';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(`${kmLeft} km`, 368, 52);

    // Nitro Charge Mini Bar
    ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(204, 166, 98, 0.8)';
    ctx.font = '600 10px "Segoe UI", sans-serif';
    ctx.fillText('NITRO', 36, 69);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.beginPath(); ctx.roundRect(78, 61, 140, 6, 3); ctx.fill();
    ctx.fillStyle = state.nitroTimer > 0 ? '#f0a642' : '#cca662';
    ctx.beginPath(); ctx.roundRect(78, 61, 140 * (state.nitro / 100), 6, 3); ctx.fill();

    // Top-right large clear Drop-Off Countdown + Fare pill
    ctx.fillStyle = 'rgba(10, 14, 12, 0.78)';
    ctx.strokeStyle = state.timeLeft < 20 ? 'rgba(224, 96, 96, 0.7)' : 'rgba(204, 166, 98, 0.40)';
    ctx.beginPath(); ctx.roundRect(W - 224, 16, 202, 62, 6); ctx.fill(); ctx.stroke();
    ctx.textAlign = 'right';
    ctx.fillStyle = state.timeLeft < 20 ? '#ff7b7b' : '#f2ead8';
    ctx.font = '700 22px Georgia, serif';
    ctx.fillText(`${state.timeLeft.toFixed(1)}s`, W - 36, 44);
    ctx.fillStyle = '#cca662';
    ctx.font = '600 12px "Segoe UI", sans-serif';
    ctx.fillText(`FARE ৳${Math.floor(state.fare)} · PASSES ${state.closePasses}`, W - 36, 66);
    ctx.textAlign = 'left';
    ctx.restore();
  }

  // ============================================================================
  // MAIN RENDER PASS
  // ============================================================================
  function render() {
    ctx.save();

    if (state.shakeTimer > 0) {
      ctx.translate((Math.random() * 2 - 1) * state.shakeMag, (Math.random() * 2 - 1) * state.shakeMag);
    }

    // 1. Living Monsoon Watercolor Sky Horizon (scrolls horizontally as road curves!)
    const sky = Assets.get('sky');
    if (sky) {
      const sx = ((state.skyOffset) % W + W) % W;
      ctx.drawImage(sky, -sx, 0, W, HORIZON_Y + 24);
      ctx.drawImage(sky, W - sx, 0, W, HORIZON_Y + 24);
    } else {
      ctx.fillStyle = '#4e5954';
      ctx.fillRect(0, 0, W, HORIZON_Y + 24);
    }

    // Subtle Monsoon Sheet Lightning + Flapping Birds in Sky
    const lCycle = state.time % 9.5;
    if (lCycle > 8.8 && lCycle < 9.15) {
      const fl = Math.sin((lCycle - 8.8) * 30) * 0.5 + 0.5;
      if (fl > 0.4) {
        ctx.fillStyle = `rgba(224, 236, 240, ${fl * 0.16})`;
        ctx.fillRect(0, 0, W, HORIZON_Y);
      }
    }
    ctx.strokeStyle = 'rgba(20, 26, 22, 0.72)';
    ctx.lineWidth = 1.6;
    for (let b = 0; b < 5; b++) {
      const bx = ((b * 260 + state.time * (32 + b * 7) - state.skyOffset * 0.5) % (W + 100) + W + 100) % (W + 100) - 50;
      const by = 175 + (b % 3) * 26 + Math.sin(state.time * 2 + b) * 8;
      const flap = Math.sin(state.time * 8 + b * 2) * 5;
      ctx.beginPath();
      ctx.moveTo(bx - 8, by - flap); ctx.quadraticCurveTo(bx - 4, by - 3, bx, by);
      ctx.quadraticCurveTo(bx + 4, by - 3, bx + 8, by - flap);
      ctx.stroke();
    }

    // Ground fill below horizon
    ctx.fillStyle = '#2d3b26';
    ctx.fillRect(0, HORIZON_Y, W, H - HORIZON_Y);

    // 2. Project & Draw Curved Pseudo-3D Undivided Two-Way Bangladesh Road!
    const baseIdx = Math.floor(state.z / Route.SEG_LEN);
    const basePercent = (state.z % Route.SEG_LEN) / Route.SEG_LEN;
    const baseSeg = state.segments[Math.min(Route.TOTAL_SEGS - 1, baseIdx)];
    const camY = CAM_H + baseSeg.y1 + (baseSeg.y2 - baseSeg.y1) * basePercent;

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

      const camX = state.playerX * ROAD_W;
      project(seg.p1, camX, camY, state.z);
      project(seg.p2, camX, camY, state.z);

      x += dx;
      dx += seg.curve;

      seg.clipY = maxY;
      if (seg.p1.worldZ <= state.z + 2 || seg.p2.screen.y >= maxY || seg.p2.screen.y >= seg.p1.screen.y) {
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

      // Zone 3: Shimmering Murky-Olive Village Pukur Pond on the LEFT side of the S-Curve!
      if (zZone.hasPondLeft) {
        ctx.fillStyle = dark ? '#3c504a' : '#465c55';
        ctx.beginPath();
        ctx.moveTo(0, y1); ctx.lineTo(x1 - w1 * 1.15, y1);
        ctx.lineTo(x2 - w2 * 1.15, y2); ctx.lineTo(0, y2);
        ctx.closePath(); ctx.fill();
      }

      // Soft Muddy Shoulders (Left & Right — drivable emergency escape shoulder!)
      drawQuad(x1, y1, w1 * 1.38, x2, y2, w2 * 1.38, dark ? zZone.mudDark : zZone.mudLight);

      // Canal Bridge stone parapets in Zone 4 bridge stretch
      if (zZone.isBridge && idx < 306) {
        drawQuad(x1, y1, w1 * 1.14, x2, y2, w2 * 1.14, dark ? '#5c554c' : '#6e665b');
      }

      // Single Wide Undivided Wet Bangladesh Asphalt Road!
      drawQuad(x1, y1, w1, x2, y2, w2, dark ? zZone.roadDark : zZone.roadLight);

      // Subtle glossy wet monsoon sky reflection band down the damp road center
      drawQuad(x1, y1, w1 * 0.72, x2, y2, w2 * 0.72, 'rgba(176, 188, 182, 0.06)');

      // Faded White Edge Paint Lines
      drawQuad(x1 - w1 * 0.94, y1, Math.max(1, w1 * 0.03), x2 - w2 * 0.94, y2, Math.max(1, w2 * 0.03), 'rgba(218, 214, 200, 0.34)');
      drawQuad(x1 + w1 * 0.94, y1, Math.max(1, w1 * 0.03), x2 + w2 * 0.94, y2, Math.max(1, w2 * 0.03), 'rgba(218, 214, 200, 0.34)');

      // Faded Broken Center Dash (NO barrier — vehicles drive both ways!)
      if (dark) {
        drawQuad(x1, y1, Math.max(1, w1 * 0.025), x2, y2, Math.max(1, w2 * 0.025), 'rgba(220, 214, 196, 0.30)');
      }

      visibleSegs.push(seg);
      maxY = y2;
    }

    // 3. Back-to-Front Painter's Algorithm: Roadside Props + All Two-Way Vehicles, Cows & Jaywalkers!
    // Bucket entities by road segment index for crisp depth sorting
    const entityBuckets = new Map();
    for (const e of state.entities) {
      const eIdx = Math.floor(e.z / Route.SEG_LEN);
      if (eIdx >= baseIdx && eIdx < baseIdx + DRAW_DIST) {
        if (!entityBuckets.has(eIdx)) entityBuckets.set(eIdx, []);
        entityBuckets.get(eIdx).push(e);
      }
    }

    for (let i = visibleSegs.length - 1; i >= 0; i--) {
      const seg = visibleSegs[i];
      const sx = seg.p1.screen.x;
      const sy = seg.p1.screen.y;
      const sw = seg.p1.screen.w * seg.zone.roadScale;
      const sc = seg.p1.screen.scale;

      // Roadside watercolor trees, chatai huts, red-white guard posts, milestones & finish arch
      for (const prop of seg.props) {
        drawRoadsideProp(prop, sx, sy, sw, sc, seg.clipY);
      }

      // Road entities (Oncoming Coach Buses, Rickshaws, Nosimon Vans, Cows, Jaywalkers!)
      const ents = entityBuckets.get(seg.index);
      if (ents) {
        for (const e of ents) {
          drawEntity(e, sx, sy, sw, sc, seg.clipY);
        }
      }
    }

    // 4. Slanted Monsoon Rain Outside the Windshield
    ctx.strokeStyle = 'rgba(212, 224, 218, 0.24)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let r = 0; r < 80; r++) {
      const rx = ((r * 67 - state.time * 240 - state.steer * 180) % (W + 100) + W + 100) % (W + 100) - 50;
      const ry = ((r * 43 + state.time * 960) % (H + 60) + H + 60) % (H + 60) - 30;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 7, ry + 22);
    }
    ctx.stroke();

    // 5. Windshield Raindrops & Sweeping Single Wiper (Drawn right behind cockpit frame!)
    drawWindshieldRainAndWiper();

    // 6. FIRST-PERSON WATERCOLOR CNG COCKPIT FRAME (`sim_cockpit.png`)
    const cockpit = Assets.get('cockpit');
    if (cockpit) {
      const vib = state.speed > 50 ? Math.sin(state.time * 40) * (Math.abs(state.playerX) > 0.96 ? 3.5 : 1.1) : 0;
      ctx.drawImage(cockpit, 0, vib, W, H);
    }

    // 7. Live Reacting Passenger in Rear-View Mirror + Swinging Marigold Garland + Working Dashboard Gauges!
    drawPassengerMirror();
    drawMarigoldGarland();
    drawCockpitGauges();

    // 8. Rotating Watercolor CNG Handlebars & Raju's Hands (`sim_handlebars.png`)
    const bars = Assets.get('handlebars');
    if (bars) {
      const bw = 590;
      const bh = bw * (bars.naturalHeight / bars.naturalWidth);
      const vib = state.speed > 50 ? Math.sin(state.time * 42) * (Math.abs(state.playerX) > 0.96 ? 4.5 : 1.4) : 0;
      ctx.save();
      ctx.translate(W * 0.5, H - 14 + vib);
      ctx.rotate(state.steer * 0.24);
      ctx.drawImage(bars, -bw * 0.5, -bh + 24, bw, bh);
      ctx.restore();
    }

    // 9. Floating Alerts (Close Pass, Bus Overtaking, Jaywalker Reacted!)
    ctx.font = '700 20px Georgia, serif';
    ctx.textAlign = 'center';
    for (const a of state.floatingAlerts) {
      ctx.globalAlpha = Math.max(0, a.life / a.maxLife);
      ctx.fillStyle = 'rgba(8, 12, 10, 0.88)';
      ctx.fillText(a.text, W * 0.5 + 2, a.y + 2);
      ctx.fillStyle = a.color;
      ctx.fillText(a.text, W * 0.5, a.y);
    }
    ctx.globalAlpha = 1;
    ctx.textAlign = 'left';

    // 10. Cold-Pressed Watercolor Paper Grain + Subtle Vignette + Compact Top Route Strip
    const paper = getPaperPattern();
    if (paper) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.16;
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    drawTopRouteStrip();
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

  // ============================================================================
  // CONTROLS: SIDE RAILS + DRAG-TO-STEER + KEYBOARD (ALL ACTIVE SIMULTANEOUSLY!)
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

  // Smooth Drag-to-Steer anywhere on the Windshield!
  let dragId = null;
  let dragStartX = 0;
  touchSurface.addEventListener('pointerdown', (e) => {
    if (state.mode !== 'playing') return;
    e.preventDefault();
    dragId = e.pointerId;
    dragStartX = e.clientX;
    input.dragSteer = 0;
  });
  touchSurface.addEventListener('pointermove', (e) => {
    if (e.pointerId !== dragId || state.mode !== 'playing') return;
    const dx = e.clientX - dragStartX;
    input.dragSteer = Math.max(-1, Math.min(1, dx / 75));
  });
  function endDrag(e) {
    if (e.pointerId !== dragId) return;
    dragId = null;
    input.dragSteer = 0;
  }
  touchSurface.addEventListener('pointerup', endDrag);
  touchSurface.addEventListener('pointercancel', endDrag);

  // Hold Helper for Dedicated Side-Rail Driving Controls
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

  // Buttons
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
