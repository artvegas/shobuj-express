// Option D: Cinematic Oil-Wash Realism Sprite, Lighting & Smoked-Glass HUD Renderer (1280x720)

const PixelArt = (() => {
  const ROMAN = ['I', 'II', 'III', 'IV', 'V'];

  function drawRoundedRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
  }

  // Draw subtle wet-asphalt reflection & soft ground shadow beneath any vehicle sprite
  function drawWetReflection(ctx, img, x, y, w, h, groundY, alpha = 0.20) {
    const dist = Math.max(0, groundY - (y + h));
    if (dist > 140) return;
    const fade = alpha * (1 - dist / 140);
    ctx.save();
    ctx.globalAlpha = fade;
    ctx.translate(x, groundY * 2 - (y + h) + h);
    ctx.scale(1, -0.34);
    ctx.drawImage(img, 0, -h, w, h);
    ctx.restore();
  }

  // Hero: Raju & Bijli CNG Auto-Rickshaw (Real Option D painted PNG + Dynamic Headlight, Spin & Flames!)
  function drawCNG(ctx, player, time, round) {
    const img = window.GameAssets.get('spr_cng');
    const x = player.x;
    const y = player.y;
    const w = player.w;
    const h = player.h;
    const duck = player.ducking;
    const boost = player.boostTimer > 0;
    const tea = player.teaTimer > 0;

    if (player.invulnTimer > 0 && Math.floor(time * 20) % 2 === 0) return;

    // Wet road reflection beneath Bijli
    if (img && !duck) {
      drawWetReflection(ctx, img, x, y, w, h, round.groundY, 0.22);
    }

    ctx.save();

    // Spring coil visual on Spring Jump
    if (player.springVisual > 0) {
      ctx.save();
      ctx.strokeStyle = 'rgba(204, 166, 98, 0.85)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      const sx = x + w * 0.45;
      for (let i = 0; i < 4; i++) {
        ctx.moveTo(sx - 20, y + h + i * 7);
        ctx.lineTo(sx + 20, y + h + i * 7 + 3);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Pivot around rear wheel for natural 3-wheel CNG suspension, wheelie & duck
    const pivotX = x + w * 0.22;
    const pivotY = y + h * 0.88;
    ctx.translate(pivotX, pivotY);

    let tilt = player.tilt;
    if (duck) tilt = 0.085;
    ctx.rotate(tilt);

    const scaleY = duck ? 0.72 : (1 + player.squash * 0.11);
    const scaleX = duck ? 1.10 : (1 - player.squash * 0.06);
    ctx.scale(scaleX, scaleY);
    ctx.translate(-pivotX, -pivotY);

    const vibY = player.onGround ? Math.sin(time * 42) * 1.4 : 0;
    const by = y + vibY;

    // Volumetric Warm Amber Headlight Cone cutting through the monsoon mist!
    ctx.save();
    const hlX = x + w * 0.88;
    const hlY = by + h * 0.67;
    const hlGrad = ctx.createLinearGradient(hlX, hlY, hlX + 340, hlY + 12);
    const baseA = boost ? 0.42 : (round.headlightAlpha || 0.32);
    hlGrad.addColorStop(0, boost ? `rgba(170, 232, 255, ${baseA})` : `rgba(255, 224, 146, ${baseA})`);
    hlGrad.addColorStop(0.45, boost ? `rgba(120, 210, 240, ${baseA * 0.42})` : `rgba(245, 200, 110, ${baseA * 0.40})`);
    hlGrad.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = hlGrad;
    ctx.beginPath();
    ctx.moveTo(hlX, hlY - 8);
    ctx.lineTo(hlX + 340, hlY - 58);
    ctx.lineTo(hlX + 340, hlY + 72);
    ctx.lineTo(hlX, hlY + 10);
    ctx.closePath();
    ctx.fill();

    // Soft headlight bulb bloom
    const bulb = ctx.createRadialGradient(hlX, hlY, 2, hlX, hlY, 24);
    bulb.addColorStop(0, 'rgba(255, 246, 204, 0.92)');
    bulb.addColorStop(1, 'rgba(255, 210, 120, 0)');
    ctx.fillStyle = bulb;
    ctx.beginPath();
    ctx.arc(hlX, hlY, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Tea Break subtle warm amber halo around cabin
    if (tea) {
      const tg = ctx.createRadialGradient(x + w * 0.55, by + h * 0.5, 16, x + w * 0.55, by + h * 0.5, 105);
      tg.addColorStop(0, 'rgba(232, 178, 88, 0.28)');
      tg.addColorStop(1, 'rgba(232, 178, 88, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(x + w * 0.55, by + h * 0.5, 105, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nitro Boost Roaring Exhaust Flame behind CNG!
    if (boost) {
      const fLen = 78 + Math.sin(time * 58) * 20;
      const exX = x + 6;
      const exY = by + h * 0.77;
      const fg = ctx.createLinearGradient(exX, exY, exX - fLen, exY);
      fg.addColorStop(0, 'rgba(180, 242, 255, 0.96)');
      fg.addColorStop(0.32, 'rgba(255, 186, 66, 0.90)');
      fg.addColorStop(0.7, 'rgba(217, 90, 28, 0.65)');
      fg.addColorStop(1, 'rgba(180, 50, 15, 0)');
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(exX, exY - 12);
      ctx.quadraticCurveTo(exX - fLen * 0.5, exY - 18, exX - fLen, exY);
      ctx.quadraticCurveTo(exX - fLen * 0.5, exY + 18, exX, exY + 12);
      ctx.closePath();
      ctx.fill();
    }

    // Painted Watercolor CNG Sprite
    if (img) {
      ctx.drawImage(img, x, by, w, h);
    }

    // Living Animated Watercolor Gamcha Scarf streaming behind Raju in the monsoon wind!
    ctx.save();
    const scX = x + w * 0.53;
    const scY = by + h * 0.42;
    const wave1 = Math.sin(time * 18) * 7;
    const wave2 = Math.cos(time * 18) * 10;
    ctx.strokeStyle = 'rgba(138, 42, 38, 0.88)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(scX, scY);
    ctx.quadraticCurveTo(scX - 22, scY - 4 + wave1, scX - 44, scY + 2 + wave2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(228, 214, 194, 0.55)';
    ctx.lineWidth = 2;
    ctx.setLineDash([4, 5]);
    ctx.stroke();
    ctx.restore();

    // Subtle spinning wheel highlight arcs so tires visibly rotate at speed!
    drawSpinBlur(ctx, x + w * 0.19, by + h * 0.85, 16, player.wheelAngle);
    drawSpinBlur(ctx, x + w * 0.84, by + h * 0.85, 15, player.wheelAngle);

    ctx.restore();
  }

  function drawSpinBlur(ctx, cx, cy, r, ang) {
    ctx.save();
    ctx.strokeStyle = 'rgba(210, 215, 208, 0.26)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, ang, ang + 1.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, ang + Math.PI, ang + Math.PI + 1.15);
    ctx.stroke();
    ctx.restore();
  }

  // Inspector Babul & Escalating Police Pursuers (Real Option D Painted PNGs + Siren Mist Bloom!)
  function drawPolice(ctx, police, time, groundY) {
    const x = police.x;
    const sirenRed = Math.floor(time * 11) % 2 === 0;
    const stunned = police.stunTimer > 0;
    const bob = Math.sin(time * 24) * 1.5;

    function renderUnit(imgKey, ux, uw, uh, sirenOffX, sirenOffY, hlOffX, hlOffY) {
      const img = window.GameAssets.get(imgKey);
      const uy = groundY - uh + bob;

      // Ground contact shadow
      ctx.fillStyle = 'rgba(6, 10, 8, 0.45)';
      ctx.beginPath();
      ctx.ellipse(ux + uw * 0.5, groundY - 2, uw * 0.44, 7, 0, 0, Math.PI * 2);
      ctx.fill();

      if (img) drawWetReflection(ctx, img, ux, uy, uw, uh, groundY, 0.18);

      // Headlight beam
      const hlX = ux + uw * hlOffX;
      const hlY = uy + uh * hlOffY;
      const hlg = ctx.createLinearGradient(hlX, hlY, hlX + 210, hlY + 10);
      hlg.addColorStop(0, 'rgba(255, 232, 168, 0.30)');
      hlg.addColorStop(1, 'rgba(255, 232, 168, 0)');
      ctx.fillStyle = hlg;
      ctx.beginPath();
      ctx.moveTo(hlX, hlY - 6);
      ctx.lineTo(hlX + 210, hlY - 36);
      ctx.lineTo(hlX + 210, hlY + 46);
      ctx.lineTo(hlX, hlY + 8);
      ctx.closePath();
      ctx.fill();

      // Drawn Option D sprite
      if (img) ctx.drawImage(img, ux, uy, uw, uh);

      // Brooding diffused red-and-blue siren mist bloom!
      const sx = ux + uw * sirenOffX;
      const sy = uy + uh * sirenOffY;
      const sr = ctx.createRadialGradient(sx, sy, 3, sx, sy, 92);
      sr.addColorStop(0, sirenRed ? 'rgba(235, 58, 66, 0.72)' : 'rgba(66, 148, 245, 0.72)');
      sr.addColorStop(0.4, sirenRed ? 'rgba(210, 42, 52, 0.25)' : 'rgba(48, 120, 220, 0.25)');
      sr.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = sr;
      ctx.beginPath();
      ctx.arc(sx, sy, 92, 0, Math.PI * 2);
      ctx.fill();
    }

    if (police.type === 'moto') {
      renderUnit('spr_police_moto', x, 152, 120, 0.10, 0.42, 0.77, 0.46);
    } else if (police.type === 'convoy') {
      renderUnit('spr_police_pickup', x - 110, 236, 104, 0.52, 0.24, 0.96, 0.62);
      renderUnit('spr_police_moto', x + 76, 144, 114, 0.10, 0.42, 0.77, 0.46);
    } else {
      renderUnit('spr_police_pickup', x - 34, 242, 106, 0.52, 0.24, 0.96, 0.62);
    }

    // Subtle golden dizzy ring when stunned by Raju's Air Horn
    if (stunned) {
      ctx.save();
      ctx.strokeStyle = 'rgba(232, 186, 94, 0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x + 74, groundY - 126, 26, 7, 0, 0, Math.PI * 2);
      ctx.stroke();
      for (let i = 0; i < 3; i++) {
        const a = time * 8 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#f5d98a';
        ctx.beginPath();
        ctx.arc(x + 74 + Math.cos(a) * 26, groundY - 126 + Math.sin(a) * 7, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  // Smooth Option D Painted Obstacles & Vehicles
  function drawObstacle(ctx, o, time, groundY) {
    const x = o.x;
    const y = o.y;
    const w = o.w;
    const h = o.h;

    // Painted PNG Obstacles (Cow, Painted Highway Truck, Red BRTC Double-Decker Bus, Floral Cycle-Rickshaw)
    if (o.kind === 'cow') {
      const img = window.GameAssets.get('spr_cow');
      const bob = o.scared ? -Math.abs(Math.sin(time * 20) * 26) : Math.sin(time * 4 + o.seed) * 1.5;
      ctx.fillStyle = 'rgba(6, 10, 8, 0.42)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, groundY - 2, w * 0.42, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      if (img) ctx.drawImage(img, x, y + bob, w, h);
      return;
    }
    if (o.kind === 'truck') {
      const img = window.GameAssets.get('spr_truck');
      ctx.fillStyle = 'rgba(6, 10, 8, 0.52)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, groundY - 2, w * 0.46, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      if (img) {
        drawWetReflection(ctx, img, x, y, w, h, groundY, 0.18);
        ctx.drawImage(img, x, y, w, h);
      }
      return;
    }
    if (o.kind === 'brtc_bus') {
      const img = window.GameAssets.get('spr_brtc_bus');
      ctx.fillStyle = 'rgba(6, 10, 8, 0.55)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, groundY - 2, w * 0.46, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      if (img) {
        drawWetReflection(ctx, img, x, y, w, h, groundY, 0.22);
        ctx.drawImage(img, x, y, w, h);
      }
      return;
    }
    if (o.kind === 'rickshaw') {
      const img = window.GameAssets.get('spr_rickshaw');
      ctx.fillStyle = 'rgba(6, 10, 8, 0.44)';
      ctx.beginPath();
      ctx.ellipse(x + w * 0.5, groundY - 2, w * 0.42, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      if (img) {
        drawWetReflection(ctx, img, x, y, w, h, groundY, 0.16);
        ctx.drawImage(img, x, y, w, h);
      }
      return;
    }

    // Painterly Organic Smooth Canvas Obstacles (Zero Pixel Blocks!)
    ctx.save();
    switch (o.kind) {
      case 'puddle':
      case 'oil_slick': {
        const g = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 6, x + w * 0.5, y + h * 0.5, w * 0.54);
        if (o.kind === 'puddle') {
          g.addColorStop(0, 'rgba(136, 154, 150, 0.68)');
          g.addColorStop(0.65, 'rgba(68, 60, 48, 0.72)');
          g.addColorStop(1, 'rgba(42, 34, 24, 0)');
        } else {
          g.addColorStop(0, 'rgba(72, 62, 108, 0.78)');
          g.addColorStop(0.55, 'rgba(34, 68, 72, 0.75)');
          g.addColorStop(1, 'rgba(18, 22, 26, 0)');
        }
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, y + h * 0.6, w * 0.52, h * 0.65, 0, 0, Math.PI * 2);
        ctx.fill();
        // Rain ripple ring
        const rp = (time * 1.8 + o.seed) % 1;
        ctx.strokeStyle = `rgba(210, 224, 218, ${(1 - rp) * 0.4})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(x + w * 0.48, y + h * 0.55, 6 + rp * 24, 2 + rp * 5, 0, 0, Math.PI * 2);
        ctx.stroke();
        break;
      }
      case 'ramp': {
        // Weathered Rain-Dampened Timber Launch Ramp
        const rg = ctx.createLinearGradient(x, y, x + w, y + h);
        rg.addColorStop(0, '#6e5235');
        rg.addColorStop(0.5, '#523b24');
        rg.addColorStop(1, '#2b1e12');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x + w, y);
        ctx.lineTo(x + w, y + h);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#997a54';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.lineTo(x + w, y);
        ctx.stroke();
        // Subtle glowing ochre chevron indicator
        ctx.strokeStyle = `rgba(224, 178, 92, ${0.55 + Math.sin(time * 7) * 0.25})`;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(x + w - 28, y + 20);
        ctx.lineTo(x + w - 16, y + 14);
        ctx.lineTo(x + w - 22, y + 28);
        ctx.stroke();
        break;
      }
      case 'clothesline': {
        // Crooked bamboo posts + swaying damp village laundry (Squeeze-Duck underneath!)
        ctx.strokeStyle = '#3d2e1e';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 4);
        ctx.lineTo(x + 4, groundY + 4);
        ctx.moveTo(x + w - 6, y + 4);
        ctx.lineTo(x + w - 4, groundY + 4);
        ctx.stroke();
        // Sagging rope
        ctx.strokeStyle = '#1f1812';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + 6, y + 8);
        ctx.quadraticCurveTo(x + w * 0.5, y + 18, x + w - 6, y + 8);
        ctx.stroke();
        // Hanging muted earthy village garments swaying in the monsoon wind!
        const cols = ['#7d2e29', '#2b4a66', '#9e7a34', '#9c9686', '#2e5941'];
        for (let i = 0; i < 5; i++) {
          const cx = x + 18 + i * 26;
          const sway = Math.sin(time * 4.5 + i + o.seed) * 4;
          ctx.fillStyle = cols[i];
          ctx.beginPath();
          ctx.moveTo(cx, y + 11);
          ctx.lineTo(cx + 18, y + 11);
          ctx.lineTo(cx + 19 + sway, y + 38 + (i % 2) * 8);
          ctx.lineTo(cx + sway, y + 36 + (i % 2) * 8);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = 'rgba(10,12,10,0.45)';
          ctx.lineWidth = 1;
          ctx.stroke();
        }
        drawDuckCue(ctx, x + w * 0.5, y - 8, time);
        break;
      }
      case 'brick_stack': {
        // Mossy Stacked Bangladeshi Clay Bricks
        ctx.fillStyle = 'rgba(8, 10, 8, 0.45)';
        ctx.beginPath();
        ctx.ellipse(x + w * 0.5, groundY - 2, w * 0.5, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        const rows = 5;
        const bh = h / rows;
        for (let r = 0; r < rows; r++) {
          const shift = (r % 2) * 8;
          for (let bx = 0; bx < w - 12; bx += 22) {
            const bg = ctx.createLinearGradient(x + bx, y + r * bh, x + bx, y + (r + 1) * bh);
            bg.addColorStop(0, r === 0 ? '#964933' : '#7a3927');
            bg.addColorStop(1, '#4a2117');
            ctx.fillStyle = bg;
            ctx.fillRect(x + bx + shift, y + r * bh + 1, Math.min(20, w - bx - shift), bh - 2);
          }
        }
        break;
      }
      case 'haystack': {
        // Domed Earthy Khorer Gada Straw Mound
        const hg = ctx.createRadialGradient(x + w * 0.42, y + h * 0.35, 6, x + w * 0.5, y + h * 0.6, w * 0.65);
        hg.addColorStop(0, '#ab8a4a');
        hg.addColorStop(0.55, '#785c2d');
        hg.addColorStop(1, '#3d2d16');
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(x, y + h);
        ctx.quadraticCurveTo(x + w * 0.12, y, x + w * 0.5, y);
        ctx.quadraticCurveTo(x + w * 0.88, y, x + w, y + h);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'awning':
      case 'hanging_cargo':
      case 'toll_bar':
      case 'neon_sign_low': {
        // Weathered Overhead Squeeze-Duck Barriers
        if (o.kind === 'toll_bar') {
          ctx.fillStyle = '#383d3b';
          ctx.fillRect(x + w - 26, y - 16, 26, groundY - y + 18);
          for (let sx = 0; sx < w - 22; sx += 24) {
            ctx.fillStyle = (sx / 24) % 2 === 0 ? '#8c2f2a' : '#bdb8aa';
            ctx.fillRect(x + sx, y + 6, 24, 14);
          }
          ctx.strokeStyle = 'rgba(0,0,0,0.45)';
          ctx.strokeRect(x, y + 6, w - 22, 14);
        } else if (o.kind === 'neon_sign_low') {
          ctx.strokeStyle = '#1b1f24';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x + 16, 0); ctx.lineTo(x + 16, y);
          ctx.moveTo(x + w - 16, 0); ctx.lineTo(x + w - 16, y);
          ctx.stroke();
          ctx.fillStyle = '#181a22';
          drawRoundedRect(ctx, x, y, w, h, 4);
          ctx.fill();
          ctx.strokeStyle = 'rgba(218, 154, 72, 0.8)';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // Warm rain-diffused signboard glow
          const ng = ctx.createRadialGradient(x + w * 0.5, y + h * 0.5, 4, x + w * 0.5, y + h * 0.5, 76);
          ng.addColorStop(0, 'rgba(232, 168, 76, 0.35)');
          ng.addColorStop(1, 'rgba(232, 168, 76, 0)');
          ctx.fillStyle = ng;
          ctx.fillRect(x - 40, y - 40, w + 80, h + 80);
        } else {
          // Damp sagging canvas awning / suspended cargo bundle
          ctx.strokeStyle = '#3a2d1f';
          ctx.lineWidth = 5;
          ctx.beginPath();
          if (o.kind === 'hanging_cargo') {
            ctx.moveTo(x + w * 0.5, 0); ctx.lineTo(x + w * 0.5, y);
          } else {
            ctx.moveTo(x + 6, y + h); ctx.lineTo(x + 6, groundY + 4);
            ctx.moveTo(x + w - 6, y + h); ctx.lineTo(x + w - 6, groundY + 4);
          }
          ctx.stroke();
          const ag = ctx.createLinearGradient(x, y, x, y + h);
          ag.addColorStop(0, o.kind === 'hanging_cargo' ? '#6e472d' : '#78342d');
          ag.addColorStop(1, '#2b1814');
          ctx.fillStyle = ag;
          drawRoundedRect(ctx, x, y, w, h, 4);
          ctx.fill();
          ctx.strokeStyle = 'rgba(210, 195, 168, 0.35)';
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
        drawDuckCue(ctx, x + w * 0.5, y - 10, time);
        break;
      }
      case 'ferry_gap': {
        const fg = ctx.createLinearGradient(x, y, x, y + 120);
        fg.addColorStop(0, '#142326');
        fg.addColorStop(0.5, '#223638');
        fg.addColorStop(1, '#0b1315');
        ctx.fillStyle = fg;
        ctx.fillRect(x, y - 8, w, 128);
        // Rusted iron deck rim
        ctx.fillStyle = '#473d36';
        ctx.fillRect(x - 8, y - 12, 10, 34);
        ctx.fillRect(x + w - 2, y - 12, 10, 34);
        break;
      }
      case 'stall':
      case 'crate_stack': {
        const cg = ctx.createLinearGradient(x, y, x, y + h);
        cg.addColorStop(0, '#785a3a');
        cg.addColorStop(1, '#332415');
        ctx.fillStyle = cg;
        ctx.fillRect(x, y, w, h);
        ctx.strokeStyle = '#21160d';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(x, y, w, h);
        ctx.fillStyle = '#9c7c54';
        ctx.fillRect(x, y, w, 6);
        break;
      }
      case 'barricade': {
        ctx.fillStyle = '#292e30';
        ctx.fillRect(x + 8, y + 10, 7, h - 10);
        ctx.fillRect(x + w - 15, y + 10, 7, h - 10);
        for (let sx = 0; sx < w; sx += 18) {
          ctx.fillStyle = (sx / 18) % 2 === 0 ? '#b8862e' : '#1b1d1e';
          ctx.fillRect(x + sx, y + 12, Math.min(18, w - sx), 22);
        }
        // Flashing amber warning lamps
        const on = Math.floor(time * 9) % 2 === 0;
        const lampCol = on ? 'rgba(245, 166, 48, 0.92)' : 'rgba(110, 68, 18, 0.6)';
        ctx.fillStyle = lampCol;
        ctx.beginPath();
        ctx.arc(x + 12, y + 6, 6, 0, Math.PI * 2);
        ctx.arc(x + w - 12, y + 6, 6, 0, Math.PI * 2);
        ctx.fill();
        if (on) {
          const lg = ctx.createRadialGradient(x + 12, y + 6, 2, x + 12, y + 6, 36);
          lg.addColorStop(0, 'rgba(245, 166, 48, 0.45)');
          lg.addColorStop(1, 'rgba(245, 166, 48, 0)');
          ctx.fillStyle = lg;
          ctx.beginPath();
          ctx.arc(x + 12, y + 6, 36, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }
      case 'cones':
      case 'jackfruit':
      case 'tire':
      case 'spike_strip': {
        if (o.kind === 'jackfruit') {
          const jg = ctx.createRadialGradient(x + w * 0.4, y + h * 0.4, 3, x + w * 0.5, y + h * 0.5, w * 0.55);
          jg.addColorStop(0, '#6a823c');
          jg.addColorStop(1, '#263616');
          ctx.fillStyle = jg;
          ctx.beginPath();
          ctx.ellipse(x + w * 0.5, y + h * 0.5, w * 0.5, h * 0.48, time * 5, 0, Math.PI * 2);
          ctx.fill();
        } else if (o.kind === 'tire') {
          ctx.strokeStyle = '#1b1d1e';
          ctx.lineWidth = 9;
          ctx.beginPath();
          ctx.arc(x + w * 0.5, y + h * 0.5, w * 0.36, 0, Math.PI * 2);
          ctx.stroke();
        } else if (o.kind === 'cones') {
          for (let i = 0; i < 2; i++) {
            const cx = x + i * 28;
            ctx.fillStyle = '#a84e1c';
            ctx.beginPath();
            ctx.moveTo(cx + 12, y);
            ctx.lineTo(cx + 24, y + h);
            ctx.lineTo(cx, y + h);
            ctx.closePath();
            ctx.fill();
            ctx.fillStyle = '#d4cec2';
            ctx.fillRect(cx + 6, y + h * 0.45, 12, 6);
          }
        } else {
          ctx.fillStyle = '#202426';
          ctx.fillRect(x, y + h - 8, w, 8);
          ctx.fillStyle = '#a8b2b8';
          for (let sx = 6; sx < w - 6; sx += 14) {
            ctx.beginPath();
            ctx.moveTo(x + sx, y + h - 8);
            ctx.lineTo(x + sx + 4, y);
            ctx.lineTo(x + sx + 8, y + h - 8);
            ctx.closePath();
            ctx.fill();
          }
        }
        break;
      }
      case 'finale_gate': {
        // Atmospheric Weathered Checkpoint Arch with Warm Signal Lamps
        ctx.fillStyle = '#332f29';
        ctx.fillRect(x + 10, y - 190, 14, 190 + h);
        ctx.fillRect(x + w - 24, y - 190, 14, 190 + h);
        ctx.fillStyle = '#212622';
        ctx.fillRect(x - 10, y - 208, w + 20, 32);
        ctx.strokeStyle = '#cca662';
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 10, y - 208, w + 20, 32);
        const fg = ctx.createLinearGradient(x, y - 176, x, y + h);
        fg.addColorStop(0, 'rgba(204, 166, 98, 0.36)');
        fg.addColorStop(1, 'rgba(77, 156, 108, 0.08)');
        ctx.fillStyle = fg;
        ctx.fillRect(x + 24, y - 176, w - 48, 176 + h);
        break;
      }
    }
    ctx.restore();
  }

  function drawDuckCue(ctx, cx, cy, time) {
    const a = 0.55 + Math.sin(time * 7) * 0.25;
    ctx.strokeStyle = `rgba(224, 186, 110, ${a})`;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(cx - 8, cy - 4);
    ctx.lineTo(cx, cy + 4);
    ctx.lineTo(cx + 8, cy - 4);
    ctx.stroke();
  }

  // Grounded Atmospheric Collectibles
  function drawCollectible(ctx, c, time) {
    const x = c.x;
    const y = c.y + Math.sin(time * 5 + c.seed) * 5;
    ctx.save();
    if (c.kind === 'coin') {
      // Tarnished antique brass Taka coin
      const rx = 5 + Math.abs(Math.cos(time * 4.5 + c.seed)) * 8;
      const g = ctx.createRadialGradient(x, y, 2, x, y, 16);
      g.addColorStop(0, 'rgba(235, 196, 112, 0.36)');
      g.addColorStop(1, 'rgba(235, 196, 112, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 16, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#c4963f';
      ctx.strokeStyle = '#634414';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(x, y, rx, 12, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    } else if (c.kind === 'gas') {
      // Weathered Dark-Emerald CNG Pressure Canister with sage mist aura
      const g = ctx.createRadialGradient(x, y, 4, x, y, 28);
      g.addColorStop(0, 'rgba(94, 184, 128, 0.42)');
      g.addColorStop(1, 'rgba(94, 184, 128, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 28, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#1f633e';
      ctx.strokeStyle = '#0d2618';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, x - 11, y - 14, 22, 28, 6);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#9aa6a0';
      ctx.fillRect(x - 4, y - 20, 8, 6);
      ctx.fillStyle = 'rgba(182, 232, 196, 0.55)';
      ctx.fillRect(x - 6, y - 9, 4, 16);
    } else if (c.kind === 'cha') {
      // Warm clay matir cup of Garam Cha with curling steam!
      const g = ctx.createRadialGradient(x, y, 4, x, y, 26);
      g.addColorStop(0, 'rgba(232, 166, 84, 0.44)');
      g.addColorStop(1, 'rgba(232, 166, 84, 0)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x, y, 26, 0, Math.PI * 2); ctx.fill();

      ctx.fillStyle = '#944a24';
      ctx.strokeStyle = '#3d1c0c';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - 11, y - 6);
      ctx.lineTo(x + 11, y - 6);
      ctx.lineTo(x + 8, y + 12);
      ctx.lineTo(x - 8, y + 12);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Rising steam
      ctx.strokeStyle = 'rgba(245, 235, 215, 0.55)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(x - 3, y - 10);
      ctx.quadraticCurveTo(x - 7, y - 18, x - 2, y - 25);
      ctx.moveTo(x + 4, y - 10);
      ctx.quadraticCurveTo(x + 8, y - 18, x + 3, y - 24);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Mature Smoked-Glass Cinematic HUD (1280x720)
  function drawHUD(ctx, state, round, time) {
    ctx.save();

    // --- Top-Left Smoked Glass Telemetry Panel ---
    ctx.fillStyle = 'rgba(10, 14, 13, 0.68)';
    ctx.strokeStyle = 'rgba(204, 166, 98, 0.42)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 20, 18, 296, 76, 6);
    ctx.fill();
    ctx.stroke();

    // CNG Pressure Label + Smooth Bar
    ctx.fillStyle = '#d4c39c';
    ctx.font = '600 12px Georgia, serif';
    ctx.fillText('CNG PRESSURE', 34, 38);

    // 3 Muted Crimson Heart Pips
    for (let i = 0; i < 3; i++) {
      const hx = 248 + i * 21;
      const hy = 33;
      const full = i < state.hearts;
      ctx.fillStyle = full ? '#b83c3c' : 'rgba(255, 255, 255, 0.14)';
      ctx.beginPath();
      ctx.arc(hx - 3.5, hy, 4, 0, Math.PI * 2);
      ctx.arc(hx + 3.5, hy, 4, 0, Math.PI * 2);
      ctx.moveTo(hx - 7.3, hy + 1);
      ctx.lineTo(hx, hy + 9);
      ctx.lineTo(hx + 7.3, hy + 1);
      ctx.fill();
    }

    // Smooth CNG Gas Bar
    ctx.fillStyle = 'rgba(255, 255, 255, 0.10)';
    drawRoundedRect(ctx, 34, 46, 266, 11, 5);
    ctx.fill();
    const gasW = Math.max(0, Math.min(266, (state.gas / 100) * 266));
    if (gasW > 2) {
      const gg = ctx.createLinearGradient(34, 0, 300, 0);
      if (state.player.boostTimer > 0) {
        gg.addColorStop(0, '#c75a24');
        gg.addColorStop(1, '#f0b858');
      } else {
        gg.addColorStop(0, '#2a6e4a');
        gg.addColorStop(1, '#68b583');
      }
      ctx.fillStyle = gg;
      drawRoundedRect(ctx, 34, 46, gasW, 11, 5);
      ctx.fill();
    }

    // Score & Taka
    ctx.fillStyle = '#ebe4d5';
    ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`SCORE  ${String(Math.floor(state.score)).padStart(6, '0')}`, 34, 80);
    ctx.fillStyle = '#cca662';
    ctx.textAlign = 'right';
    ctx.fillText(`৳ ${state.coins}`, 300, 80);
    ctx.textAlign = 'left';

    // --- Top-Center Minimalist Elastic Pursuit Track ---
    const barX = 410;
    const barY = 34;
    const barW = 360;
    ctx.fillStyle = 'rgba(10, 14, 13, 0.62)';
    ctx.strokeStyle = 'rgba(204, 166, 98, 0.35)';
    drawRoundedRect(ctx, barX - 12, barY - 14, barW + 24, 36, 18);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 255, 255, 0.14)';
    drawRoundedRect(ctx, barX, barY + 1, barW, 5, 2.5);
    ctx.fill();

    const prog = Math.min(1, state.distance / round.length);
    ctx.fillStyle = '#cca662';
    drawRoundedRect(ctx, barX, barY + 1, barW * prog, 5, 2.5);
    ctx.fill();

    // CNG emerald marker
    const cngX = barX + prog * (barW - 8);
    ctx.fillStyle = '#5bb57c';
    ctx.beginPath();
    ctx.arc(cngX, barY + 3.5, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0d1411';
    ctx.lineWidth = 2;
    ctx.stroke();

    // Pursuer siren marker
    const gapPx = Math.max(12, (state.policeDist / 100) * 112);
    const copX = Math.max(barX + 4, cngX - gapPx);
    const sirenRed = Math.floor(time * 10) % 2 === 0;
    ctx.fillStyle = sirenRed ? '#d94848' : '#4a8fe0';
    ctx.beginPath();
    ctx.arc(copX, barY + 3.5, 5.5, 0, Math.PI * 2);
    ctx.fill();

    if (state.policeDist < 22 && Math.floor(time * 8) % 2 === 0) {
      ctx.fillStyle = '#e86868';
      ctx.font = '700 12px "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('SIRENS CLOSING IN', barX + barW * 0.5, barY + 36);
      ctx.textAlign = 'left';
    }

    // Active Ability Progress Pill
    if (state.player.boostTimer > 0) {
      drawActivePill(ctx, 'CNG NITRO', state.player.boostTimer / 2.6, '#d97b29', barX + barW * 0.5, 68);
    } else if (state.player.teaTimer > 0) {
      drawActivePill(ctx, 'GARAM CHA FOCUS', state.player.teaTimer / 4.2, '#cca662', barX + barW * 0.5, 68);
    }

    // --- Top-Right Stage Badge (Full width available since controls live in side rails!) ---
    ctx.textAlign = 'right';
    ctx.fillStyle = '#e3d5b8';
    ctx.font = '600 16px Georgia, serif';
    ctx.fillText(`${ROMAN[round.num - 1] || round.num} · ${round.name}`, 1254, 38);
    ctx.fillStyle = 'rgba(218, 206, 184, 0.72)';
    ctx.font = '500 11px "Segoe UI", system-ui, sans-serif';
    ctx.fillText(state.combo > 1 ? `CLOSE SHAVE ×${state.combo}` : `CHAPTER ${round.num} OF 5`, 1254, 56);
    ctx.textAlign = 'left';

    ctx.restore();
  }

  function drawActivePill(ctx, label, ratio, col, cx, y) {
    const w = 190;
    const x = cx - w * 0.5;
    ctx.fillStyle = 'rgba(10, 14, 13, 0.78)';
    drawRoundedRect(ctx, x, y, w, 24, 12);
    ctx.fill();
    ctx.fillStyle = col;
    drawRoundedRect(ctx, x + 8, y + 17, (w - 16) * Math.max(0, ratio), 3, 1.5);
    ctx.fill();
    ctx.fillStyle = '#f2ead8';
    ctx.font = '700 11px "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(label, cx, y + 13);
    ctx.textAlign = 'left';
  }

  return {
    drawCNG,
    drawPolice,
    drawObstacle,
    drawCollectible,
    drawHUD
  };
})();

window.PixelArt = PixelArt;
