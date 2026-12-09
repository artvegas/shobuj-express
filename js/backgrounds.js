// Option D: Cinematic Oil-Wash Realism World & Monsoon Atmosphere Renderer (1280x720)
// Seamless painted backdrops + 1.0x road-locked wet surface + volumetric mist, rain & film grain

const Backgrounds = (() => {
  const W = 1280;
  const H = 720;

  // Pre-bake subtle 35mm cinema film-grain tile once (zero runtime overhead!)
  let grainPattern = null;
  function getGrainPattern(ctx) {
    if (grainPattern) return grainPattern;
    const gc = document.createElement('canvas');
    gc.width = 160;
    gc.height = 90;
    const gctx = gc.getContext('2d');
    const img = gctx.createImageData(160, 90);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = (Math.random() * 255) | 0;
      img.data[i] = v;
      img.data[i + 1] = v;
      img.data[i + 2] = v;
      img.data[i + 3] = 11;
    }
    gctx.putImageData(img, 0, 0);
    grainPattern = ctx.createPattern(gc, 'repeat');
    return grainPattern;
  }

  function drawWorld(ctx, round, camX, time, groundY) {
    const bg = window.GameAssets.get(round.bgKey);

    // 1. Seamless Scrolling Option D Oil-Wash Backdrop (0.58x parallax for lush depth)
    if (bg) {
      const scrollX = ((camX * 0.58) % W + W) % W;
      ctx.drawImage(bg, -scrollX, 0, W, H);
      ctx.drawImage(bg, W - scrollX, 0, W, H);
    } else {
      // Moody fallback gradient while image initializes
      const g = ctx.createLinearGradient(0, 0, 0, H);
      g.addColorStop(0, '#2a3330');
      g.addColorStop(0.75, '#46524b');
      g.addColorStop(1, '#1d211e');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, W, H);
    }

    // 2. Road-Locked 1.0x Motion Layer along bottom road strip so tires lock to ground!
    const roadTop = groundY - 46;
    const roadGrad = ctx.createLinearGradient(0, roadTop, 0, H);
    roadGrad.addColorStop(0, 'rgba(18, 22, 20, 0.0)');
    roadGrad.addColorStop(0.28, 'rgba(18, 22, 20, 0.28)');
    roadGrad.addColorStop(1, 'rgba(10, 13, 12, 0.58)');
    ctx.fillStyle = roadGrad;
    ctx.fillRect(0, roadTop, W, H - roadTop);

    // Subtle fast-scrolling damp asphalt streaks & passing road reflections (1.0x speed!)
    const roadOff = -(camX % 180);
    ctx.save();
    for (let x = roadOff - 180; x < W + 180; x += 180) {
      // Wet road specular streak
      ctx.fillStyle = round.theme === 'dhaka'
        ? 'rgba(225, 168, 86, 0.14)'
        : 'rgba(190, 204, 196, 0.10)';
      ctx.beginPath();
      ctx.ellipse(x + 64, groundY + 12, 48, 4, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle dashed tarmac line / damp brick seam
      ctx.fillStyle = 'rgba(210, 206, 192, 0.13)';
      ctx.fillRect(x + 12, groundY - 4, 46, 2);

      // Subtle dark foreground grass tuft / gravel edge along very bottom
      ctx.fillStyle = 'rgba(12, 16, 13, 0.42)';
      ctx.beginPath();
      ctx.ellipse(x + 120, H - 14, 34, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  // Atmospheric Post-Pass (drawn AFTER sprites for true cinema depth!)
  function drawAtmosphere(ctx, round, camX, time, groundY) {
    // 1. Drifting Low Monsoon Mist Banks
    ctx.save();
    const mistOff = -(camX * 0.25 + time * 18) % 640;
    for (let mx = mistOff - 320; mx < W + 320; mx += 640) {
      const rg = ctx.createRadialGradient(mx + 220, groundY - 120, 20, mx + 220, groundY - 120, 320);
      rg.addColorStop(0, round.fogColor || 'rgba(145, 155, 145, 0.16)');
      rg.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = rg;
      ctx.fillRect(mx - 120, groundY - 420, 660, 460);
    }
    ctx.restore();

    // 2. Slanted Monsoon Rain & Wet-Road Splash Ripples!
    const count = round.rainDensity || 70;
    ctx.save();
    ctx.strokeStyle = round.theme === 'dhaka'
      ? 'rgba(195, 215, 230, 0.24)'
      : 'rgba(205, 218, 210, 0.22)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    for (let i = 0; i < count; i++) {
      const seed = i * 97.31;
      const rx = ((seed * 19.7 - time * 390 - camX * 0.2) % (W + 120) + W + 120) % (W + 120) - 60;
      const ry = ((seed * 31.3 + time * 980) % (H + 60) + H + 60) % (H + 60) - 30;
      const len = 16 + (i % 4) * 6;
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - len * 0.28, ry + len);
    }
    ctx.stroke();

    // Tiny concentric rain ripples popping on the wet road
    ctx.strokeStyle = 'rgba(215, 224, 218, 0.20)';
    ctx.lineWidth = 1;
    for (let r = 0; r < 10; r++) {
      const phase = (time * 2.2 + r * 0.37) % 1;
      const rx = ((r * 149 - camX * 0.85) % W + W) % W;
      const ry = groundY - 4 + (r % 4) * 14;
      ctx.globalAlpha = (1 - phase) * 0.38;
      ctx.beginPath();
      ctx.ellipse(rx, ry, 3 + phase * 14, 1 + phase * 3.5, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // 3. Subtle Earthy Color Grade & Soft 35mm Film Grain
    if (round.gradeTint) {
      ctx.fillStyle = round.gradeTint;
      ctx.fillRect(0, 0, W, H);
    }

    const gp = getGrainPattern(ctx);
    if (gp) {
      ctx.save();
      ctx.translate(((time * 180) % 160) | 0, ((time * 120) % 90) | 0);
      ctx.fillStyle = gp;
      ctx.fillRect(-160, -90, W + 320, H + 180);
      ctx.restore();
    }

    // 4. Moody Cinematic Corner Vignette
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, W * 0.34, W * 0.5, H * 0.5, W * 0.68);
    vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
    vig.addColorStop(1, 'rgba(5, 8, 7, 0.48)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  return { drawWorld, drawAtmosphere };
})();

window.Backgrounds = Backgrounds;
