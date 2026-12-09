// Living Moody Watercolor & Ink Wash World Renderer (1280x720)
// Multi-layer living animations: rolling watercolor storm clouds, flapping flocks of birds/crows,
// swaying windblown foliage, distant monsoon lightning, shimmering lantern/water reflections & cold-press paper grain!

const Backgrounds = (() => {
  const W = 1280;
  const H = 720;

  // Pre-bake authentic cold-pressed watercolor paper grain tile once!
  let paperPattern = null;
  function getPaperPattern(ctx) {
    if (paperPattern) return paperPattern;
    const pc = document.createElement('canvas');
    pc.width = 256;
    pc.height = 256;
    const pctx = pc.getContext('2d');
    const img = pctx.createImageData(256, 256);
    // Soft multi-frequency cotton watercolor paper tooth
    for (let y = 0; y < 256; y++) {
      for (let x = 0; x < 256; x++) {
        const i = (y * 256 + x) * 4;
        const weave = Math.sin(x * 0.25) * 4 + Math.cos(y * 0.27) * 4;
        const tooth = (Math.random() - 0.5) * 28;
        const v = Math.max(205, Math.min(255, Math.round(238 + weave + tooth)));
        img.data[i] = v;
        img.data[i + 1] = Math.max(198, v - 4);
        img.data[i + 2] = Math.max(188, v - 11);
        img.data[i + 3] = 255;
      }
    }
    pctx.putImageData(img, 0, 0);
    paperPattern = ctx.createPattern(pc, 'repeat');
    return paperPattern;
  }

  // Animated Watercolor Cloud Washes drifting steadily across the sky
  function drawMovingClouds(ctx, round, camX, time) {
    ctx.save();
    const isNight = round.theme === 'dhaka';
    const baseCol = isNight
      ? 'rgba(18, 24, 38, 0.26)'
      : (round.theme === 'highway' ? 'rgba(66, 38, 38, 0.22)' : 'rgba(54, 66, 64, 0.22)');

    const cloudOff = -(camX * 0.14 + time * 26) % 720;
    for (let x = cloudOff - 360; x < W + 420; x += 360) {
      const cy = 66 + Math.sin(x * 0.01) * 28;
      const rg = ctx.createRadialGradient(x + 140, cy, 18, x + 140, cy, 195);
      rg.addColorStop(0, baseCol);
      rg.addColorStop(0.65, baseCol.replace('0.2', '0.1'));
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.ellipse(x + 140, cy, 210, 74, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Flapping Ink-Wash Birds (Village Egrets, River Gulls, Old Dhaka Crows!)
  function drawLivingBirds(ctx, round, camX, time) {
    ctx.save();
    const isRiver = round.theme === 'river';
    const isDhaka = round.theme === 'dhaka';
    ctx.strokeStyle = isRiver ? 'rgba(225, 222, 208, 0.72)' : 'rgba(16, 20, 18, 0.78)';
    ctx.lineCap = 'round';

    const flockCount = isDhaka ? 7 : 6;
    for (let i = 0; i < flockCount; i++) {
      const speed = 38 + (i % 3) * 24;
      const bx = ((i * 235 + time * speed - camX * 0.22) % (W + 160) + (W + 160)) % (W + 160) - 80;
      const by = 82 + (i % 4) * 38 + Math.sin(time * 2.1 + i * 1.9) * 14;
      const span = 10 + (i % 3) * 4;
      const flap = Math.sin(time * (7.5 + (i % 3) * 1.4) + i * 2.1) * (span * 0.62);

      ctx.lineWidth = isDhaka ? 2.2 : 1.7;
      ctx.beginPath();
      ctx.moveTo(bx - span, by - flap);
      ctx.quadraticCurveTo(bx - span * 0.45, by - Math.abs(flap) * 0.6 - 3, bx, by);
      ctx.quadraticCurveTo(bx + span * 0.45, by - Math.abs(flap) * 0.6 - 3, bx + span, by - flap);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Living Shimmering Water Ripples, Breathing Lantern Halos & Kiln Smoke Plumes!
  function drawLivingEnvironmentDetails(ctx, round, camX, time, groundY) {
    ctx.save();

    // 1. Subtle Distant Monsoon Sheet Lightning Flash (every ~9s)
    const cycle = time % 9.5;
    if (cycle > 8.7 && cycle < 9.15) {
      const flash = Math.sin((cycle - 8.7) * 28) * 0.5 + 0.5;
      if (flash > 0.35) {
        ctx.fillStyle = `rgba(218, 230, 236, ${flash * 0.16})`;
        ctx.fillRect(0, 0, W, groundY - 80);
      }
    }

    // 2. Stage-Specific Living Motion!
    if (round.theme === 'village') {
      // Shimmering pond water ripples drifting smoothly across mid-ground pond band
      const pOff = -(camX * 0.58) % 240;
      ctx.strokeStyle = 'rgba(215, 224, 210, 0.22)';
      ctx.lineWidth = 1.4;
      for (let x = pOff - 120; x < W + 120; x += 120) {
        const ry = groundY - 96 + ((Math.abs(x) % 52));
        const shift = Math.sin(time * 2.4 + x * 0.02) * 10;
        ctx.beginPath();
        ctx.moveTo(x + shift, ry);
        ctx.lineTo(x + shift + 36, ry);
        ctx.stroke();
      }
    } else if (round.theme === 'bazar' || round.theme === 'dhaka') {
      // Breathing warm watercolor kerosene/sodium lantern halos + shimmering road reflections!
      const lOff = -(camX * 0.58) % 340;
      for (let x = lOff - 170; x < W + 220; x += 340) {
        const pulse = 0.78 + Math.sin(time * 5.2 + x * 0.03) * 0.16;
        const ly = round.theme === 'dhaka' ? groundY - 175 : groundY - 165;
        const lg = ctx.createRadialGradient(x + 140, ly, 4, x + 140, ly, 86 * pulse);
        lg.addColorStop(0, `rgba(248, 194, 96, ${0.26 * pulse})`);
        lg.addColorStop(1, 'rgba(248, 194, 96, 0)');
        ctx.fillStyle = lg;
        ctx.beginPath();
        ctx.arc(x + 140, ly, 86 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Shimmering warm watercolor column reflecting on wet street
        const rw = 36 + Math.sin(time * 6 + x) * 8;
        ctx.fillStyle = `rgba(240, 180, 88, ${0.15 * pulse})`;
        ctx.beginPath();
        ctx.ellipse(x + 140, groundY + 18, rw, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (round.theme === 'river') {
      // Animated Meghna river wave crests gliding across water
      const wOff = -(camX * 0.36 + time * 42) % 160;
      ctx.strokeStyle = 'rgba(224, 232, 224, 0.24)';
      ctx.lineWidth = 1.6;
      for (let row = 0; row < 4; row++) {
        const wy = groundY - 195 + row * 28;
        for (let x = wOff - 160; x < W + 160; x += 160) {
          const sx = x + row * 42;
          ctx.beginPath();
          ctx.moveTo(sx, wy);
          ctx.quadraticCurveTo(sx + 22, wy - 4, sx + 44, wy);
          ctx.stroke();
        }
      }
    } else if (round.theme === 'highway') {
      // Rising drifting watercolor smoke plumes curling upward from brick kilns!
      const kOff = -(camX * 0.58) % 440;
      for (let x = kOff - 220; x < W + 220; x += 440) {
        for (let p = 0; p < 5; p++) {
          const phase = (time * 0.38 + p * 0.2) % 1;
          const sx = x + 160 + phase * 120 + Math.sin(time * 2 + p) * 14;
          const sy = 250 - phase * 165;
          const r = 18 + phase * 58;
          ctx.fillStyle = `rgba(38, 30, 32, ${(1 - phase) * 0.22})`;
          ctx.beginPath();
          ctx.arc(sx, sy, r, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }

    ctx.restore();
  }

  function drawWorld(ctx, round, camX, time, groundY) {
    const bg = window.GameAssets.get(round.bgKey);

    // 1. Seamless Scrolling Moody Watercolor Painting (0.62x parallax)
    if (bg) {
      const scrollX = ((camX * 0.62) % W + W) % W;
      ctx.drawImage(bg, -scrollX, 0, W, H);
      ctx.drawImage(bg, W - scrollX, 0, W, H);
    } else {
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#2a3330');
      g.addColorStop(0.75, '#46524b');
      g.addColorStop(1, '#1d211e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Living Sky, Flapping Birds, Shimmering Water/Lanterns & Sheet Lightning!
    drawMovingClouds(ctx, round, camX, time);
    drawLivingBirds(ctx, round, camX, time);
    drawLivingEnvironmentDetails(ctx, round, camX, time, groundY);

    // 3. Road-Locked 1.0x Motion Strip (Watercolor Wet Road Reflections & Passing Road Texture)
    const roadTop = groundY - 46;
    const roadGrad = ctx.createLinearGradient(0, roadTop, 0, H);
    roadGrad.addColorStop(0, 'rgba(18, 22, 20, 0.0)');
    roadGrad.addColorStop(0.28, 'rgba(18, 22, 20, 0.22)');
    roadGrad.addColorStop(1, 'rgba(10, 13, 12, 0.52)');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, roadTop, W, H - roadTop);

    const roadOff = -(camX % 180);
    ctx.save();
    for (let x = roadOff - 180; x < W + 180; x += 180) {
      // Soft wet watercolor sheen gliding at full 1.0x road speed
      ctx.fillStyle = round.theme === 'dhaka'
        ? 'rgba(225, 168, 86, 0.16)'
        : 'rgba(195, 206, 198, 0.12)';
      ctx.beginPath();
      ctx.ellipse(x + 68, groundY + 14, 52, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(218, 212, 198, 0.14)';
      ctx.fillRect(x + 12, groundY - 4, 48, 2);
    }
    ctx.restore();
  }

  // Living Foreground Swaying Vines/Leaves + Monsoon Rain + Mist + Cold-Press Watercolor Paper Grain!
  function drawAtmosphere(ctx, round, camX, time, groundY) {
    // 1. Drifting Low Monsoon Mist Banks
    ctx.save();
    const mistOff = -(camX * 0.28 + time * 24) % 640;
    for (let mx = mistOff - 320; mx < W + 320; mx += 640) {
      const rg = ctx.createRadialGradient(mx + 240, groundY - 110, 24, mx + 240, groundY - 110, 310);
      rg.addColorStop(0, round.fogColor || 'rgba(145, 155, 145, 0.16)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(mx - 100, groundY - 420, 660, 460);
    }
    ctx.restore();

    // 2. Wind-Blown Floating Leaves / Monsoon Debris (Adds lively depth across all stages!)
    ctx.save();
    if (round.theme === 'village' || round.theme === 'bazar') {
      for (let i = 0; i < 12; i++) {
        const lx = ((i * 157 - time * (110 + (i % 3) * 35) - camX * 0.45) % (W + 80) + (W + 80)) % (W + 80) - 40;
        const ly = 140 + ((i * 67 + Math.sin(time * 2.8 + i) * 38 + time * 24) % 440);
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(time * 3 + i);
        ctx.fillStyle = i % 2 === 0 ? 'rgba(64, 86, 46, 0.65)' : 'rgba(128, 96, 48, 0.58)';
        ctx.beginPath();
        ctx.ellipse(0, 0, 7, 3, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    ctx.restore();

    // 3. Fast Foreground Swaying Monsoon Grass & Hanging Vines (1.35x speed — strictly outer edges!)
    ctx.save();
    if (round.theme === 'village' || round.theme === 'bazar') {
      const fgOff = -(camX * 1.35) % 520;
      const gust = Math.sin(time * 3.4) * 14;
      for (let x = fgOff - 120; x < W + 180; x += 520) {
        // Swaying hanging rain-tree vine along very top edge
        ctx.strokeStyle = 'rgba(20, 30, 22, 0.58)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + 90, 0);
        ctx.quadraticCurveTo(x + 90 + gust * 0.6, 38, x + 84 + gust, 78);
        ctx.stroke();

        // Swaying bottom grass cluster at very bottom verge
        ctx.fillStyle = 'rgba(18, 28, 20, 0.62)';
        for (let b = 0; b < 5; b++) {
          const gx = x + 280 + b * 14;
          ctx.beginPath();
          ctx.moveTo(gx, H);
          ctx.quadraticCurveTo(gx + gust * 0.4, H - 24, gx + 10 + gust * 0.7, H - 36 - (b % 2) * 10);
          ctx.lineTo(gx + 7, H);
          ctx.closePath();
          ctx.fill();
        }
      }
    }
    ctx.restore();

    // 4. Slanted Monsoon Rain & Road Splash Ripples
    const count = round.rainDensity || 75;
    ctx.save();
    ctx.strokeStyle = round.theme === 'dhaka'
      ? 'rgba(205, 220, 232, 0.24)'
      : 'rgba(212, 222, 214, 0.23)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const seed = i * 97.31;
      const rx = ((seed * 19.7 - time * 410 - camX * 0.24) % (W + 120) + W + 120) % (W + 120) - 60;
      const ry = ((seed * 31.3 + time * 1020) % (H + 60) + H + 60) % (H + 60) - 30;
      const len = 17 + (i % 4) * 6;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.3, ry + len);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(220, 228, 220, 0.24)';
    ctx.lineWidth = 1.1;
    for (let r = 0; r < 12; r++) {
      const phase = (time * 2.4 + r * 0.31) % 1;
      const rx = ((r * 137 - camX * 0.9) % W + W) % W;
      const ry = groundY - 4 + (r % 4) * 14;
      ctx.globalAlpha = (1 - phase) * 0.42;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 3 + phase * 16, 1 + phase * 4, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 5. Cold-Pressed Watercolor Paper Grain Overlay (Unifies entire scene + characters on real paper!)
    const paper = getPaperPattern(ctx);
    if (paper) {
      ctx.save();
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = 0.24;
      ctx.fillStyle = paper;
      ctx.fillRect(0, 0, W, H);
      ctx.restore();
    }

    // 6. Moody Earthy Tint & Soft Vignette
    if (round.gradeTint) {
      ctx.fillStyle = round.gradeTint;
      ctx.fillRect(0, 0, W, H);
    }
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.35, W * 0.5, H * 0.5, W * 0.69);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(6, 9, 8, 0.46)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  return { drawWorld, drawAtmosphere };
})();

window.Backgrounds = Backgrounds;
