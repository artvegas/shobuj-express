// High-Detail Moody Shaded Pixel-Art Sprite & HUD Renderer (640x360 Virtual Resolution)
// Crisp integer pixel coordinates — zero external assets

const PixelArt = (() => {
  const px = (ctx, x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  };

  function drawShadowText(ctx, text, x, y, color, align = 'left') {
    ctx.textAlign = align;
    ctx.fillStyle = '#09120e';
    ctx.fillText(text, (x | 0) + 1, (y | 0) + 1);
    ctx.fillStyle = color;
    ctx.fillText(text, x | 0, y | 0);
  }

  function drawWheel(ctx, cx, cy, r, angle) {
    cx |= 0;
    cy |= 0;
    px(ctx, cx - r, cy - r + 2, r * 2, r * 2 - 4, '#111618');
    px(ctx, cx - r + 2, cy - r, r * 2 - 4, r * 2, '#111618');
    px(ctx, cx - r + 1, cy - r + 1, r * 2 - 2, r * 2 - 2, '#283136');
    const ir = Math.max(2, r - 3);
    px(ctx, cx - ir, cy - ir, ir * 2, ir * 2, '#8b99a1');
    px(ctx, cx - ir + 1, cy - ir + 1, ir * 2 - 2, ir * 2 - 2, '#626f78');
    // Rotating spokes
    const sx = Math.round(Math.cos(angle) * (ir - 0.5));
    const sy = Math.round(Math.sin(angle) * (ir - 0.5));
    px(ctx, cx + sx, cy + sy, 2, 2, '#e3edf2');
    px(ctx, cx - sx, cy - sy, 2, 2, '#3a444a');
    px(ctx, cx - 1, cy - 1, 2, 2, '#151b1e');
  }

  // Hero: Raju driving his souped-up Bangladeshi green CNG "Bijli" (68x48px detailed sprite!)
  function drawCNG(ctx, player, time, isDim) {
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    const duck = player.ducking;
    const boost = player.boostTimer > 0;
    const tea = player.teaTimer > 0;
    const hurtFlash = player.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0;
    if (hurtFlash) return;

    ctx.save();

    // Tea Break warm earthy amber glow
    if (tea) {
      ctx.globalAlpha = 0.24 + Math.sin(time * 10) * 0.07;
      px(ctx, x - 8, y - 8, 84, 60, '#f2b857');
      ctx.globalAlpha = 1;
    }

    // Spring Jump coiled brass spring
    if (player.springVisual > 0) {
      const sy = y + 44;
      for (let i = 0; i < 4; i++) {
        px(ctx, x + 22 + (i % 2) * 5, sy + i * 4, 20, 3, '#e8b552');
        px(ctx, x + 24, sy + i * 4 + 1, 14, 1, '#fff2b8');
      }
    }

    const pivotX = x + 15;
    const pivotY = y + 42;
    ctx.translate(pivotX, pivotY);

    let tilt = player.tilt;
    if (duck) tilt = 0.09;
    ctx.rotate(tilt);

    const scaleY = duck ? 0.67 : (1 + player.squash * 0.13);
    const scaleX = duck ? 1.12 : (1 - player.squash * 0.08);
    ctx.scale(scaleX, scaleY);
    ctx.translate(-pivotX, -pivotY);

    const vibY = player.onGround ? (Math.floor(time * 28) % 2 === 0 ? 0 : -1) : 0;
    const by = y + vibY;

    // Volumetric Headlight Beam (subtle in misty dawn, vivid at dusk/Dhaka night!)
    ctx.save();
    ctx.globalAlpha = isDim ? 0.25 : (boost ? 0.20 : 0.10);
    ctx.fillStyle = boost ? '#72f2ff' : '#ffeaa3';
    ctx.beginPath();
    ctx.moveTo(x + 65, by + 27);
    ctx.lineTo(x + 160, by + 4);
    ctx.lineTo(x + 160, by + 48);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // --- Rear Souped-up CNG Nitro Cylinder ---
    px(ctx, x - 7, by + 22, 12, 10, '#0d1b1e');
    px(ctx, x - 6, by + 23, 10, 8, '#c73e34');
    px(ctx, x - 2, by + 23, 6, 8, '#38b6d9');
    px(ctx, x - 5, by + 24, 3, 2, '#f2e8d5');
    px(ctx, x - 8, by + 32, 9, 4, '#455159'); // exhaust pipe

    // --- Blazing Nitro Boost Flame ---
    if (boost) {
      const fLen = 26 + Math.floor(Math.sin(time * 60) * 9);
      px(ctx, x - 8 - fLen, by + 26, fLen, 10, '#e85d1a');
      px(ctx, x - 8 - Math.floor(fLen * 0.72), by + 28, Math.floor(fLen * 0.72), 6, '#f7c948');
      px(ctx, x - 8 - Math.floor(fLen * 0.42), by + 29, Math.floor(fLen * 0.42), 4, '#6cf2ff');
      px(ctx, x - 12, by + 30, 5, 2, '#ffffff');
    } else if (Math.floor(time * 14) % 2 === 0) {
      px(ctx, x - 11, by + 32, 3, 3, 'rgba(205, 212, 200, 0.7)');
    }

    // --- Main CNG Shell (Rich 4-Tone Weathered Bangladeshi Green!) ---
    px(ctx, x + 2, by + 5, 52, 34, '#0c1c14');
    px(ctx, x + 52, by + 12, 13, 27, '#0c1c14');
    px(ctx, x + 60, by + 22, 8, 16, '#0c1c14');

    // Ribbed Ochre-Yellow Canvas Roof
    px(ctx, x + 4, by + 5, 48, 7, '#cfa236');
    px(ctx, x + 7, by + 3, 42, 3, '#e8c45a');
    px(ctx, x + 16, by + 6, 2, 6, '#9c741c');
    px(ctx, x + 30, by + 6, 2, 6, '#9c741c');
    px(ctx, x + 42, by + 6, 2, 6, '#9c741c');
    px(ctx, x + 4, by + 11, 49, 1, '#0f2418');

    // Rear Green Hood + Hand-Pixeled Royal Bengal Tiger & Lotus Rickshaw Art!
    px(ctx, x + 4, by + 12, 16, 26, '#1c8c4d');
    px(ctx, x + 5, by + 13, 13, 14, '#136637');
    px(ctx, x + 6, by + 14, 9, 7, '#e88323'); // tiger head
    px(ctx, x + 6, by + 14, 2, 2, '#f7c948'); // ear
    px(ctx, x + 13, by + 14, 2, 2, '#f7c948');
    px(ctx, x + 8, by + 16, 1, 2, '#141414'); // eyes
    px(ctx, x + 12, by + 16, 1, 2, '#141414');
    px(ctx, x + 9, by + 19, 3, 2, '#f7efe0'); // snout
    px(ctx, x + 7, by + 23, 3, 2, '#e04f7d'); // lotus L
    px(ctx, x + 11, by + 23, 4, 2, '#f26d97'); // lotus R
    px(ctx, x + 8, by + 25, 6, 1, '#49d17f'); // leaves

    // Iconic Black Metal Passenger Cage Grid
    px(ctx, x + 20, by + 12, 16, 19, '#192b2e');
    for (let cx = 22; cx <= 34; cx += 3) {
      px(ctx, x + cx, by + 12, 1, 19, '#0a1417');
    }
    px(ctx, x + 20, by + 18, 16, 1, '#0a1417');
    px(ctx, x + 20, by + 24, 16, 1, '#0a1417');
    px(ctx, x + 22, by + 22, 9, 6, '#6e3f1c'); // leather bench glimpse

    // Driver Open Compartment
    px(ctx, x + 36, by + 12, 16, 19, '#1c3338');

    // --- RAJU (Detailed Main Character!) ---
    const flutter = Math.sin(time * 22) * 2.2;
    const flutter2 = Math.cos(time * 22) * 2.5;
    // Fluttering Red-and-White Checkered Gamcha Scarf
    px(ctx, x + 32, by + 20, 7, 3, '#c93832');
    px(ctx, x + 26, by + 19 + Math.round(flutter * 0.5), 7, 3, '#f2ece1');
    px(ctx, x + 28, by + 19 + Math.round(flutter * 0.5), 3, 3, '#c93832');
    px(ctx, x + 20, by + 18 + Math.round(flutter2 * 0.8), 6, 3, '#c93832');
    px(ctx, x + 22, by + 18 + Math.round(flutter2 * 0.8), 2, 2, '#f2ece1');

    // Tucked Checkered Lungi
    px(ctx, x + 39, by + 26, 9, 6, '#1c5e70');
    px(ctx, x + 41, by + 27, 3, 3, '#399e8d');
    // Mustard Kurta & Arms gripping handlebar
    px(ctx, x + 39, by + 20, 8, 7, '#d9a42b');
    px(ctx, x + 40, by + 20, 3, 6, '#ebb942');
    px(ctx, x + 46, by + 21, 5, 3, '#b87242');
    // Expressive Head
    px(ctx, x + 40, by + 12, 8, 8, '#b87242');
    px(ctx, x + 41, by + 13, 5, 5, '#cc8452');
    px(ctx, x + 39, by + 10, 9, 3, '#1a1512'); // messy hair
    px(ctx, x + 39, by + 12, 2, 3, '#1a1512');
    // Aviator goggles perched on forehead!
    px(ctx, x + 41, by + 11, 7, 3, '#4f331e');
    px(ctx, x + 42, by + 12, 2, 2, '#7ce8ff');
    px(ctx, x + 45, by + 12, 2, 2, '#7ce8ff');
    // Eye & cheerful grin
    px(ctx, x + 46, by + 15, 1, 2, '#17110d');
    px(ctx, x + 45, by + 18, 3, 1, '#fff8eb');

    // Tea Break cup raised!
    if (tea) {
      px(ctx, x + 49, by + 16, 4, 4, '#b85525');
      px(ctx, x + 50, by + 12 - (Math.floor(time * 8) % 3), 2, 3, '#fff6e0');
    }

    // --- Front Windshield, Pillar & Marigold Garland ---
    px(ctx, x + 52, by + 12, 7, 12, '#8bd4e8');
    px(ctx, x + 53, by + 13, 3, 5, '#e8faff');
    px(ctx, x + 50, by + 12, 3, 19, '#cfa236'); // yellow front pillar

    const sway = Math.round(Math.sin(time * 13) * 1.4);
    px(ctx, x + 50 + sway, by + 14, 3, 3, '#e87a14');
    px(ctx, x + 50 + sway, by + 17, 3, 3, '#f7a828');
    px(ctx, x + 49 + sway, by + 20, 3, 3, '#d95b0d');

    // Sloped Emerald Nose & Chassis Shading
    px(ctx, x + 4, by + 31, 60, 7, '#1c8c4d');
    px(ctx, x + 50, by + 24, 14, 14, '#1c8c4d');
    px(ctx, x + 54, by + 25, 8, 5, '#34bd6d'); // sunlit nose highlight
    px(ctx, x + 63, by + 26, 4, 4, '#fff29e'); // headlight
    px(ctx, x + 55, by + 32, 11, 5, '#136637'); // mudguard
    px(ctx, x + 52, by + 23, 8, 2, '#e89d23');  // turn signal trim
    px(ctx, x + 8, by + 37, 48, 2, '#0e4726');  // undercarriage

    // Wheels
    drawWheel(ctx, x + 15, by + 40, 7, player.wheelAngle);
    drawWheel(ctx, x + 57, by + 40, 7, player.wheelAngle);

    ctx.restore();
  }

  // Inspector Babul & Escalating Police Pursuers (640x360 scale!)
  function drawPolice(ctx, police, time, groundY) {
    const x = Math.round(police.x);
    const y = Math.round(groundY - 46 + Math.sin(time * 20) * 1.0);
    const sirenRed = Math.floor(time * 14) % 2 === 0;
    const stunned = police.stunTimer > 0;
    const type = police.type;

    // Moody atmospheric siren glow halo
    ctx.save();
    ctx.globalAlpha = 0.24;
    px(ctx, x + 4, y - 12, 32, 22, sirenRed ? '#ff2a3c' : '#2e8cff');
    ctx.restore();

    if (type === 'moto') {
      drawWheel(ctx, x + 11, y + 39, 7, time * 18);
      drawWheel(ctx, x + 44, y + 39, 7, time * 18);
      px(ctx, x + 8, y + 32, 34, 5, '#b8c4c9');
      px(ctx, x + 16, y + 25, 22, 8, '#1f364d');
      px(ctx, x + 23, y + 21, 13, 5, '#dce3e6');
      px(ctx, x + 38, y + 21, 5, 14, '#7d9099');
      px(ctx, x + 44, y + 23, 4, 4, '#fff29e');
      // Rear siren beacon pole
      px(ctx, x + 8, y + 10, 3, 19, '#8c9da6');
      px(ctx, x + 7, y + 6, 5, 5, sirenRed ? '#ff2a3c' : '#2e8cff');
      px(ctx, x + 8, y + 7, 3, 3, '#ffffff');
      // Mustachioed Inspector Babul!
      px(ctx, x + 19, y + 13, 12, 14, '#b8955c'); // khaki uniform
      px(ctx, x + 20, y + 25, 11, 8, '#1b2f47');  // navy trousers
      px(ctx, x + 30, y + 17, 8, 3, '#b8955c');
      px(ctx, x + 22, y + 5, 9, 8, '#9e623d');
      px(ctx, x + 20, y + 1, 13, 4, '#1b2f47');   // peaked cap
      px(ctx, x + 26, y + 2, 3, 2, '#e8b552');    // brass badge
      px(ctx, x + 26, y + 9, 7, 3, '#17110e');    // glorious handlebar mustache
      px(ctx, x + 31, y + 11, 4, 2, '#cfd8dc');   // whistle
      if (!stunned && Math.floor(time * 6) % 2 === 0) {
        px(ctx, x + 37, y + 8, 3, 2, '#ffffff');
        px(ctx, x + 40, y + 5, 3, 2, '#ffe066');
      }
    } else if (type === 'boat_jeep') {
      drawPoliceTruck(ctx, x - 10, y + 3, sirenRed, time, '#1b4775', true);
    } else if (type === 'convoy') {
      drawPoliceTruck(ctx, x - 46, y + 1, sirenRed, time, '#18375c', false);
      const mx = x + 18;
      drawWheel(ctx, mx + 8, y + 39, 6, time * 20);
      drawWheel(ctx, mx + 33, y + 39, 6, time * 20);
      px(ctx, mx + 10, y + 27, 20, 8, '#1d497d');
      px(ctx, mx + 15, y + 15, 10, 12, '#183354');
      px(ctx, mx + 16, y + 8, 8, 7, '#e8eef2');
      px(ctx, mx + 20, y + 10, 4, 3, '#14202b');
      px(ctx, mx + 8, y + 16, 4, 4, sirenRed ? '#2e8cff' : '#ff2a3c');
    } else {
      drawPoliceTruck(ctx, x - 12, y + 1, sirenRed, time, type === 'jeep' ? '#264a37' : '#1b3b66', false);
    }

    // Orbiting Dizzy Stars when stunned by Raju's Air Horn!
    if (stunned) {
      for (let i = 0; i < 3; i++) {
        const ang = time * 9 + (i * Math.PI * 2) / 3;
        const sx = x + 24 + Math.cos(ang) * 14;
        const sy = y - 4 + Math.sin(ang) * 4;
        px(ctx, sx, sy, 4, 4, '#f7c948');
        px(ctx, sx + 1, sy + 1, 2, 2, '#ffffff');
      }
    }
  }

  function drawPoliceTruck(ctx, x, y, sirenRed, time, bodyCol, isRiver) {
    px(ctx, x + 2, y + 8, 62, 30, '#0d161f');
    px(ctx, x + 4, y + 10, 27, 17, '#1d2730');
    px(ctx, x + 7, y + 13, 21, 3, '#324252');
    px(ctx, x + 31, y + 11, 23, 15, '#e3e8ed');
    px(ctx, x + 35, y + 13, 15, 8, '#53b2d4');
    px(ctx, x + 39, y + 15, 6, 6, '#995f3a');
    px(ctx, x + 38, y + 13, 8, 3, '#18375c');
    px(ctx, x + 4, y + 25, 59, 11, '#e3e8ed');
    px(ctx, x + 4, y + 28, 59, 5, bodyCol);
    px(ctx, x + 59, y + 26, 4, 4, '#fff29e');
    px(ctx, x + 36, y + 7, 7, 4, sirenRed ? '#ff2a3c' : '#2e8cff');
    px(ctx, x + 43, y + 7, 7, 4, sirenRed ? '#2e8cff' : '#ff2a3c');
    drawWheel(ctx, x + 16, y + 38, 7, time * 18);
    drawWheel(ctx, x + 51, y + 38, 7, time * 18);
    if (isRiver) px(ctx, x - 6, y + 39, 10, 4, '#8be4ff');
  }

  // Draw all obstacles (640x360 detailed earthy sprites!)
  function drawObstacle(ctx, o, time) {
    const x = Math.round(o.x);
    const y = Math.round(o.y);
    const w = Math.round(o.w);
    const h = Math.round(o.h);

    switch (o.kind) {
      case 'puddle': {
        // Muddy rainwater puddle reflecting misty Bengal sky! (Ref photo 3!)
        px(ctx, x + 3, y + 1, w - 6, h, '#4f3823');
        px(ctx, x, y + 3, w, h - 3, '#63482e');
        px(ctx, x + 7, y + 3, w - 14, 4, '#9bb3b0'); // sky reflection!
        if (Math.floor(time * 5) % 2 === 0) {
          px(ctx, x + 14, y + 5, 12, 2, '#d8e3db');
        }
        break;
      }
      case 'oil_slick': {
        px(ctx, x, y + 2, w, h - 2, '#18212e');
        px(ctx, x + 6, y + 4, w - 14, 3, '#6b47c9');
        px(ctx, x + 14, y + 6, w - 28, 2, '#2ec4b6');
        break;
      }
      case 'cow': {
        const bob = o.scared ? -Math.abs(Math.sin(time * 24) * 14) : Math.sin(time * 6 + o.seed) * 1.2;
        const cy = Math.round(y + bob);
        // Legs
        px(ctx, x + 7, cy + 21, 4, 11, '#cfc7b8');
        px(ctx, x + 14, cy + 21, 4, 11, '#a89f8e');
        px(ctx, x + 27, cy + 21, 4, 11, '#cfc7b8');
        px(ctx, x + 33, cy + 21, 4, 11, '#a89f8e');
        // Shaded body
        px(ctx, x + 5, cy + 8, 34, 16, '#ebe3d5');
        px(ctx, x + 5, cy + 20, 34, 4, '#cfc5b4');
        px(ctx, x + 11, cy + 9, 11, 8, '#6e3d21');
        px(ctx, x + 25, cy + 13, 9, 7, '#6e3d21');
        // Head
        px(ctx, x, cy + 4, 12, 11, '#ebe3d5');
        px(ctx, x + 1, cy + 1, 3, 4, '#c7a46b');
        px(ctx, x + 8, cy + 1, 3, 4, '#c7a46b');
        px(ctx, x + 3, cy + 7, 3, 3, '#ffffff');
        px(ctx, x + 3, cy + 7, 2, 2, '#141414');
        px(ctx, x - 2, cy + 11, 7, 4, '#e08e9f');
        px(ctx, x + 39, cy + 12, 3, 8, '#6e3d21');
        if (o.scared || Math.floor(time * 5) % 2 === 0) {
          px(ctx, x + 4, cy - 11, 3, 7, '#f7c948');
          px(ctx, x + 4, cy - 3, 3, 3, '#f7c948');
        }
        break;
      }
      case 'brick_stack': {
        // Authentic roadside pile of Bangladeshi red clay bricks (Ref photo 6!)
        px(ctx, x, y, w, h, '#3d1c14');
        for (let row = 0; row < h; row += 6) {
          const shift = (row / 6) % 2 === 0 ? 0 : 4;
          for (let bx = 2; bx < w - 4; bx += 10) {
            px(ctx, x + bx + shift, y + row + 1, Math.min(8, w - bx - shift - 1), 4, row === 0 ? '#c95c3c' : '#a8472c');
          }
        }
        px(ctx, x + 2, y + 1, w - 4, 2, '#e07a55'); // sunlit top edge
        break;
      }
      case 'haystack': {
        // Domed Khorer Gada haystack bale!
        px(ctx, x + 6, y + 2, w - 12, h - 2, '#b8832b');
        px(ctx, x + 2, y + 9, w - 4, h - 9, '#cfa042');
        px(ctx, x + 8, y + 5, 10, 4, '#ebd078');
        px(ctx, x + 12, y + 15, 16, 2, '#855a18');
        break;
      }
      case 'clothesline': {
        // Village Laundry Clothesline strung across path (Squeeze-Duck underneath! Ref photo 3!)
        px(ctx, x + 2, y + 4, 4, 52, '#543c24');
        px(ctx, x + w - 6, y + 4, 4, 52, '#543c24');
        px(ctx, x + 4, y + 6, w - 8, 2, '#2e2218');
        const sway = Math.round(Math.sin(time * 5 + o.seed) * 1.5);
        const cloths = ['#c93832', '#2663a8', '#e6b83e', '#e8e2d5', '#2a8c5a'];
        for (let i = 0; i < 5; i++) {
          const cx = x + 10 + i * 12 + sway;
          px(ctx, cx, y + 8, 9, 12 + (i % 2) * 3, cloths[i]);
          px(ctx, cx + 1, y + 9, 3, 6, 'rgba(255,255,255,0.2)');
        }
        // Subtle crisp down-arrow hint
        px(ctx, x + Math.floor(w / 2) - 3, y - 5, 6, 2, '#f7c948');
        px(ctx, x + Math.floor(w / 2) - 1, y - 3, 2, 2, '#f7c948');
        break;
      }
      case 'ramp': {
        for (let i = 0; i < w; i += 3) {
          const rh = Math.max(3, Math.round((i / w) * h));
          px(ctx, x + i, y + h - rh, 3, rh, '#6e4722');
          px(ctx, x + i, y + h - rh, 3, 4, '#cfa052');
        }
        px(ctx, x + w - 6, y + 4, 4, h - 4, '#472c13');
        if (Math.floor(time * 8) % 2 === 0) {
          px(ctx, x + w - 16, y + 5, 7, 3, '#f7d654');
          px(ctx, x + w - 12, y + 2, 3, 9, '#f7d654');
        }
        break;
      }
      case 'awning': {
        px(ctx, x + 3, y + h, 3, 46, '#573c22');
        px(ctx, x + w - 6, y + h, 3, 46, '#573c22');
        px(ctx, x - 3, y, w + 6, h, '#1a1412');
        for (let sx = 0; sx < w; sx += 8) {
          px(ctx, x + sx, y + 2, Math.min(8, w - sx), h - 4, (sx / 8) % 2 === 0 ? '#b83d35' : '#e8b552');
        }
        px(ctx, x + Math.floor(w / 2) - 3, y + 5, 7, 3, '#fff7e6');
        px(ctx, x + Math.floor(w / 2) - 1, y + 8, 3, 3, '#fff7e6');
        break;
      }
      case 'jackfruit': {
        const rot = Math.floor(time * 12) % 2;
        px(ctx, x + 2, y + 1, w - 4, h - 2, '#244f1e');
        px(ctx, x + 1, y + 4, w - 2, h - 8, '#46822d');
        px(ctx, x + 5, y + 4, 5, 5, '#78ba43');
        px(ctx, x + 8 + rot * 3, y + 9, 3, 3, '#1e4018');
        break;
      }
      case 'stall':
      case 'van': {
        px(ctx, x, y + 3, w, h - 8, '#5c361a');
        px(ctx, x + 2, y, w - 4, 5, '#258c50');
        px(ctx, x + 4, y + 7, 10, 7, '#d97b29');
        px(ctx, x + 16, y + 7, 10, 7, '#629436');
        px(ctx, x + 28, y + 7, 10, 7, '#c73e34');
        drawWheel(ctx, x + 11, y + h - 5, 5, 0);
        drawWheel(ctx, x + w - 11, y + h - 5, 5, 0);
        break;
      }
      case 'ferry_gap': {
        px(ctx, x, y, w, 64, '#143d52');
        px(ctx, x, y + 5, w, 14, '#215c75');
        const wave = Math.floor(time * 8) % 8;
        for (let wx = 0; wx < w; wx += 14) {
          px(ctx, x + ((wx + wave) % Math.max(10, w - 6)), y + 4, 9, 2, '#b8e0e0');
        }
        px(ctx, x - 4, y - 3, 5, 18, '#4a575e');
        px(ctx, x + w - 1, y - 3, 5, 18, '#4a575e');
        break;
      }
      case 'crate_stack': {
        px(ctx, x, y, w, h, '#331e0e');
        px(ctx, x + 3, y + 3, w - 6, h - 6, '#9c6833');
        px(ctx, x + 3, y + 3, w - 6, 4, '#cfa05c');
        px(ctx, x + 5, y + 10, w - 10, 3, '#6b421c');
        px(ctx, x + 5, y + h - 10, w - 10, 3, '#6b421c');
        break;
      }
      case 'hanging_cargo': {
        px(ctx, x + Math.floor(w / 2) - 1, 0, 3, y, '#435057');
        px(ctx, x, y, w, h, '#211611');
        px(ctx, x + 3, y + 3, w - 6, h - 6, '#b04d2e');
        px(ctx, x + 8, y + 3, 4, h - 6, '#e8b552');
        px(ctx, x + w - 12, y + 3, 4, h - 6, '#e8b552');
        break;
      }
      case 'truck': {
        px(ctx, x + 22, y, w - 22, h - 8, '#0f1b21');
        px(ctx, x + 25, y + 3, w - 28, h - 14, '#1b738f');
        px(ctx, x + 25, y + 3, w - 28, 5, '#e8be4a');
        for (let tx = 30; tx < w - 10; tx += 14) {
          px(ctx, x + tx, y + 14, 8, 8, '#d9455f');
          px(ctx, x + tx + 2, y + 16, 4, 4, '#f5d056');
        }
        px(ctx, x, y + 11, 24, h - 19, '#c74814');
        px(ctx, x + 3, y + 14, 11, 9, '#7ac9e0');
        px(ctx, x + 2, y + 8, 21, 4, '#e8b538');
        px(ctx, x, y + 27, 4, 4, '#fff29e');
        drawWheel(ctx, x + 14, y + h - 7, 7, -time * 10);
        drawWheel(ctx, x + w - 19, y + h - 7, 7, -time * 10);
        break;
      }
      case 'toll_bar': {
        px(ctx, x + w - 14, y - 8, 16, 56, '#b8c4c9');
        px(ctx, x + w - 11, y - 3, 10, 14, '#53b2d4');
        px(ctx, x + w - 15, y - 12, 18, 5, '#c73e34');
        for (let sx = 0; sx < w - 11; sx += 8) {
          px(ctx, x + sx, y + 5, 8, 8, (sx / 8) % 2 === 0 ? '#c73e34' : '#f2ede4');
        }
        px(ctx, x, y + 13, w - 11, 2, '#401512');
        break;
      }
      case 'cones': {
        for (let i = 0; i < 2; i++) {
          const cx = x + i * 15;
          px(ctx, cx, y + h - 4, 12, 4, '#242f36');
          px(ctx, cx + 1, y + h - 11, 10, 7, '#e86814');
          px(ctx, cx + 3, y + h - 15, 6, 4, '#f2ede4');
          px(ctx, cx + 4, y + h - 19, 4, 4, '#e86814');
        }
        break;
      }
      case 'tire': {
        drawWheel(ctx, x + Math.floor(w / 2), y + Math.floor(h / 2), 9, -time * 16);
        break;
      }
      case 'brtc_bus': {
        px(ctx, x, y, w, h - 7, '#170a0c');
        px(ctx, x + 3, y + 3, w - 6, h - 13, '#b82525');
        px(ctx, x + 3, y + 3, w - 6, 4, '#e05858');
        px(ctx, x + 3, y + Math.floor(h * 0.5), w - 6, 4, '#1c8c4d');
        for (let wx = 8; wx < w - 14; wx += 15) {
          px(ctx, x + wx, y + 9, 11, 11, '#f5d97a');
          px(ctx, x + wx + 1, y + 10, 4, 3, '#ffffff');
          px(ctx, x + wx, y + 31, 11, 11, '#e8b654');
        }
        px(ctx, x + 1, y + h - 16, 4, 5, '#fff5a6');
        drawWheel(ctx, x + 20, y + h - 7, 7, -time * 9);
        drawWheel(ctx, x + w - 22, y + h - 7, 7, -time * 9);
        break;
      }
      case 'rickshaw': {
        drawWheel(ctx, x + 8, y + h - 7, 7, -time * 8);
        drawWheel(ctx, x + w - 11, y + h - 7, 7, -time * 8);
        px(ctx, x + 5, y + 11, 7, 13, '#266185');
        px(ctx, x + 7, y + 5, 5, 6, '#a86b42');
        px(ctx, x + 5, y + 23, 14, 3, '#1a262e');
        px(ctx, x + 19, y + 3, 21, 20, '#18427d');
        px(ctx, x + 20, y + 4, 19, 5, '#c73e34');
        px(ctx, x + 23, y + 11, 5, 5, '#f2c144');
        px(ctx, x + 30, y + 13, 5, 5, '#e05893');
        px(ctx, x + 19, y + 23, 23, 6, '#1c8c4d');
        break;
      }
      case 'barricade': {
        px(ctx, x + 3, y + 5, 4, h - 5, '#324047');
        px(ctx, x + w - 7, y + 5, 4, h - 5, '#324047');
        px(ctx, x, y + 7, w, 12, '#e8b552');
        for (let sx = 3; sx < w - 3; sx += 9) {
          px(ctx, x + sx, y + 7, 4, 12, '#14181c');
        }
        const blink = Math.floor(time * 10) % 2 === 0;
        px(ctx, x + 3, y, 5, 5, blink ? '#ff9100' : '#663800');
        px(ctx, x + w - 8, y, 5, 5, blink ? '#ff9100' : '#663800');
        break;
      }
      case 'spike_strip': {
        px(ctx, x, y + h - 4, w, 4, '#242f36');
        for (let sx = 3; sx < w - 3; sx += 7) {
          px(ctx, x + sx, y + h - 9, 4, 5, '#b8c4c9');
          px(ctx, x + sx + 1, y + h - 12, 2, 3, '#ffffff');
        }
        break;
      }
      case 'neon_sign_low': {
        px(ctx, x + 5, 0, 3, y, '#242f36');
        px(ctx, x + w - 8, 0, 3, y, '#242f36');
        px(ctx, x, y, w, h, '#170f29');
        const pulse = Math.floor(time * 8) % 2 === 0;
        px(ctx, x + 2, y + 2, w - 4, 3, pulse ? '#e03c8a' : '#2ec4db');
        px(ctx, x + 2, y + h - 5, w - 4, 3, pulse ? '#2ec4db' : '#e03c8a');
        px(ctx, x + 11, y + 7, 14, 3, '#f5d056');
        px(ctx, x + 15, y + 7, 3, 8, '#f5d056');
        px(ctx, x + 30, y + 7, 16, 3, '#2ec4db');
        px(ctx, x + 35, y + 7, 3, 8, '#2ec4db');
        break;
      }
      case 'finale_gate': {
        px(ctx, x + 8, y - 84, 8, 84 + h, '#e8b552');
        px(ctx, x + w - 16, y - 84, 8, 84 + h, '#e8b552');
        px(ctx, x, y - 90, w, 18, '#132621');
        for (let bx = 3; bx < w - 3; bx += 8) {
          px(ctx, x + bx, y - 87, 8, 6, (bx / 8) % 2 === 0 ? '#f5efe2' : '#14181c');
          px(ctx, x + bx, y - 81, 8, 6, (bx / 8) % 2 === 0 ? '#14181c' : '#f5efe2');
        }
        ctx.save();
        ctx.globalAlpha = 0.5 + Math.sin(time * 16) * 0.22;
        px(ctx, x + 16, y - 68, w - 32, 68 + h, '#49d17f');
        ctx.restore();
        break;
      }
    }
  }

  function drawCollectible(ctx, c, time) {
    const x = Math.round(c.x);
    const y = Math.round(c.y + Math.sin(time * 7 + c.seed) * 3);

    if (c.kind === 'coin') {
      const phase = Math.floor(time * 10 + c.seed) % 4;
      const cw = phase === 2 ? 4 : (phase === 1 || phase === 3 ? 8 : 11);
      const ox = Math.floor((11 - cw) / 2);
      px(ctx, x + ox, y, cw, 12, '#9e6610');
      px(ctx, x + ox + 1, y + 1, Math.max(2, cw - 2), 10, '#f2c844');
      if (cw >= 8) px(ctx, x + ox + 3, y + 3, 2, 3, '#fff7cc');
    } else if (c.kind === 'gas') {
      ctx.save();
      ctx.globalAlpha = 0.26 + Math.sin(time * 10) * 0.1;
      px(ctx, x - 4, y - 4, 21, 24, '#49d17f');
      ctx.restore();
      px(ctx, x + 4, y - 2, 5, 4, '#cfd8dc');
      px(ctx, x + 1, y + 2, 11, 14, '#0c331c');
      px(ctx, x + 2, y + 3, 9, 12, '#21ab5b');
      px(ctx, x + 4, y + 5, 3, 7, '#8affb7');
    } else if (c.kind === 'cha') {
      ctx.save();
      ctx.globalAlpha = 0.28;
      px(ctx, x - 3, y - 3, 18, 18, '#e8a848');
      ctx.restore();
      px(ctx, x + 1, y + 4, 11, 9, '#913f18');
      px(ctx, x + 2, y + 5, 9, 7, '#c7622e');
      px(ctx, x + 2, y + 4, 9, 2, '#f0be73');
      const st = Math.floor(time * 8) % 2;
      px(ctx, x + 4, y - 1 - st, 2, 4, '#fff7e6');
      px(ctx, x + 8, y - 2 + st, 2, 4, '#fff7e6');
    }
  }

  // Mobile-Safe High-Contrast Pixel HUD (640x360)
  function drawHUD(ctx, state, round, time) {
    // --- Top-Left Portrait + Gas + Hearts + Score ---
    px(ctx, 8, 8, 34, 34, '#e8b552');
    px(ctx, 10, 10, 30, 30, '#162922');
    // Detailed Mini Pixel Raju
    px(ctx, 17, 16, 16, 15, '#c47b49');
    px(ctx, 16, 13, 18, 5, '#1a1512');
    px(ctx, 17, 16, 6, 4, '#7ce8ff');
    px(ctx, 27, 16, 6, 4, '#7ce8ff');
    px(ctx, 23, 17, 4, 2, '#4f331e');
    px(ctx, 20, 22, 2, 3, '#17110d');
    px(ctx, 28, 22, 2, 3, '#17110d');
    px(ctx, 21, 27, 8, 2, '#fff8eb');
    px(ctx, 15, 31, 20, 7, '#c93832');
    px(ctx, 18, 32, 4, 3, '#f2ece1');
    px(ctx, 27, 32, 4, 3, '#f2ece1');

    ctx.font = 'bold 9px monospace';
    drawShadowText(ctx, 'CNG GAS', 48, 16, '#f2ca6b');

    px(ctx, 48, 19, 102, 10, '#0a1410');
    px(ctx, 49, 20, 100, 8, '#1b3027');
    const segs = 12;
    const filled = Math.round((state.gas / 100) * segs);
    const barCol = state.player.boostTimer > 0 ? '#ff8a2b' : (state.gas >= 25 ? '#49d17f' : '#e04f48');
    for (let i = 0; i < filled; i++) {
      px(ctx, 51 + i * 8, 21, 6, 6, barCol);
    }

    // 3 Shaded Pixel Hearts
    for (let i = 0; i < 3; i++) {
      const hx = 48 + i * 14;
      const hy = 33;
      const full = i < state.hearts;
      const c = full ? '#e04850' : '#2a3d35';
      px(ctx, hx + 1, hy, 4, 2, c);
      px(ctx, hx + 6, hy, 4, 2, c);
      px(ctx, hx, hy + 2, 11, 4, c);
      px(ctx, hx + 2, hy + 6, 7, 2, c);
      px(ctx, hx + 4, hy + 8, 3, 1, c);
      if (full) px(ctx, hx + 2, hy + 2, 2, 1, '#ffb3b8');
    }

    ctx.font = 'bold 10px monospace';
    drawShadowText(ctx, `SCORE ${String(Math.floor(state.score)).padStart(6, '0')}`, 96, 41, '#f6eed8');

    // --- Top-Center Live Elastic Police Chase Bar ---
    const barX = 196;
    const barY = 18;
    const barW = 166;
    px(ctx, barX - 2, barY - 2, barW + 4, 10, '#0a1410');
    px(ctx, barX, barY, barW, 6, '#1a3028');

    const prog = Math.min(1, state.distance / round.length);
    px(ctx, barX, barY, Math.round(prog * barW), 6, '#49d17f');

    px(ctx, barX + barW, barY - 8, 2, 16, '#f6eed8');
    px(ctx, barX + barW + 2, barY - 8, 8, 6, round.num === 5 ? '#c73e34' : '#e8b552');

    const cngX = barX + Math.round(prog * (barW - 10));
    px(ctx, cngX, barY - 5, 10, 8, '#1c8c4d');
    px(ctx, cngX + 1, barY - 6, 8, 2, '#e8c45a');

    const gapPx = Math.max(6, Math.round((state.policeDist / 100) * 52));
    const copX = Math.max(barX - 5, cngX - gapPx);
    const sirenRed = Math.floor(time * 12) % 2 === 0;
    px(ctx, copX, barY - 4, 8, 6, '#244b78');
    px(ctx, copX + 2, barY - 6, 4, 3, sirenRed ? '#ff2a3c' : '#38b6ff');

    if (state.policeDist < 22 && Math.floor(time * 10) % 2 === 0) {
      ctx.font = 'bold 9px monospace';
      drawShadowText(ctx, '! SIRENS CLOSE !', barX + 42, barY + 18, '#ff5c5c');
    }

    // --- Top-Right Stage & Taka (safely left of top-right utility buttons!) ---
    ctx.font = 'bold 10px monospace';
    drawShadowText(ctx, `R${round.num}/5: ${round.name}`, 532, 18, '#f2ca6b', 'right');
    drawShadowText(ctx, `TAKA ${state.coins}`, 532, 31, '#f7d654', 'right');
    if (state.combo > 1) {
      drawShadowText(ctx, `SHAVE x${state.combo}`, 532, 44, '#49d17f', 'right');
    }
    ctx.textAlign = 'left';

    if (state.player.boostTimer > 0) {
      drawActivePill(ctx, 'CNG BOOST!', state.player.boostTimer / 2.6, '#ff8a2b');
    } else if (state.player.teaTimer > 0) {
      drawActivePill(ctx, 'TEA SLOW-MO', state.player.teaTimer / 4.2, '#e8b552');
    }
  }

  function drawActivePill(ctx, label, ratio, col) {
    const x = 214;
    const y = 33;
    px(ctx, x, y, 132, 15, 'rgba(10, 18, 14, 0.85)');
    px(ctx, x + 2, y + 11, Math.round(128 * Math.max(0, ratio)), 3, col);
    ctx.font = 'bold 9px monospace';
    drawShadowText(ctx, label, x + 66, y + 9, col, 'center');
    ctx.textAlign = 'left';
  }

  return {
    px,
    drawCNG,
    drawPolice,
    drawObstacle,
    drawCollectible,
    drawHUD
  };
})();

window.PixelArt = PixelArt;
