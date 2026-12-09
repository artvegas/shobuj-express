// Hand-Crafted Pixel-Art Sprite & Animation Renderer (480x270 Virtual Resolution)
// Crisp integer pixel coordinates — zero external assets

const PixelArt = (() => {
  const px = (ctx, x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  };

  function drawWheel(ctx, cx, cy, r, angle) {
    cx |= 0;
    cy |= 0;
    // Outer tire
    px(ctx, cx - r, cy - r + 1, r * 2, r * 2 - 2, '#14181c');
    px(ctx, cx - r + 1, cy - r, r * 2 - 2, r * 2, '#14181c');
    // Tire sidewall highlight
    px(ctx, cx - r + 1, cy - r + 1, r * 2 - 2, r * 2 - 2, '#2d363f');
    // Rim
    const ir = Math.max(1, r - 2);
    px(ctx, cx - ir, cy - ir, ir * 2, ir * 2, '#9aa8b4');
    // Rotating spoke pixel
    const sx = Math.round(Math.cos(angle) * (ir - 0.3));
    const sy = Math.round(Math.sin(angle) * (ir - 0.3));
    px(ctx, cx + sx, cy + sy, 1, 1, '#ffffff');
    px(ctx, cx - sx, cy - sy, 1, 1, '#4b5763');
    px(ctx, cx, cy, 1, 1, '#1a2026');
  }

  // Hero: Raju driving his souped-up Bangladeshi green CNG "Bijli"
  function drawCNG(ctx, player, time, isNight) {
    const x = Math.round(player.x);
    const y = Math.round(player.y);
    const duck = player.ducking;
    const boost = player.boostTimer > 0;
    const tea = player.teaTimer > 0;
    const hurtFlash = player.invulnTimer > 0 && Math.floor(time * 22) % 2 === 0;

    if (hurtFlash) return;

    ctx.save();

    // Tea Break warm golden aura
    if (tea) {
      ctx.globalAlpha = 0.25 + Math.sin(time * 12) * 0.08;
      px(ctx, x - 6, y - 6, 62, 42, '#ffbe4f');
      ctx.globalAlpha = 1;
    }

    // Spring Jump visual coil under CNG
    if (player.springVisual > 0) {
      const sy = y + 32;
      for (let i = 0; i < 4; i++) {
        px(ctx, x + 16 + (i % 2) * 4, sy + i * 3, 14, 2, '#f7c948');
        px(ctx, x + 18, sy + i * 3 + 1, 10, 1, '#fff3b0');
      }
    }

    // Pivot around rear wheel for tilt/wheelie/duck
    const pivotX = x + 11;
    const pivotY = y + 31;
    ctx.translate(pivotX, pivotY);

    let tilt = player.tilt;
    if (duck) tilt = 0.09;
    ctx.rotate(tilt);

    // Squash when ducking (Two-Wheel Squeeze!)
    const scaleY = duck ? 0.68 : (1 + player.squash * 0.14);
    const scaleX = duck ? 1.12 : (1 - player.squash * 0.08);
    ctx.scale(scaleX, scaleY);
    ctx.translate(-pivotX, -pivotY);

    // Subtle engine vibration on ground
    const vibY = player.onGround ? (Math.floor(time * 30) % 2 === 0 ? 0 : -1) : 0;
    const by = y + vibY;

    // Ground shadow if near ground (drawn before body in world space elsewhere, skip here)

    // --- Headlight beam (especially vivid in Sunset/Dhaka Night) ---
    if (isNight || boost) {
      ctx.save();
      ctx.globalAlpha = isNight ? 0.24 : 0.14;
      ctx.fillStyle = boost ? '#72f2ff' : '#fff099';
      ctx.beginPath();
      ctx.moveTo(x + 48, by + 20);
      ctx.lineTo(x + 112, by + 4);
      ctx.lineTo(x + 112, by + 35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // --- Rear Souped-up CNG Nitro Cylinder ---
    px(ctx, x - 5, by + 17, 9, 7, '#0f2026');
    px(ctx, x - 4, by + 18, 7, 5, '#e53935');
    px(ctx, x - 1, by + 18, 4, 5, '#3fd8ff');
    px(ctx, x - 3, by + 19, 2, 1, '#ffffff');
    // Exhaust pipe
    px(ctx, x - 6, by + 24, 7, 3, '#3f4d57');

    // --- Nitro Boost Flame ---
    if (boost) {
      const fLen = 18 + Math.floor(Math.sin(time * 65) * 7);
      px(ctx, x - 6 - fLen, by + 20, fLen, 7, '#ff6a00');
      px(ctx, x - 6 - Math.floor(fLen * 0.72), by + 21, Math.floor(fLen * 0.72), 5, '#ffdc3d');
      px(ctx, x - 6 - Math.floor(fLen * 0.42), by + 22, Math.floor(fLen * 0.42), 3, '#72f7ff');
      px(ctx, x - 9, by + 23, 4, 1, '#ffffff');
    } else if (Math.floor(time * 16) % 2 === 0) {
      // Little engine putt-putt puff
      px(ctx, x - 8, by + 24, 2, 2, '#c8d6d9');
    }

    // --- CNG Main Body (Iconic Emerald Green Bangladeshi Auto-Rickshaw) ---
    // Dark pixel outline shell
    px(ctx, x + 2, by + 4, 38, 25, '#0b1e16');
    px(ctx, x + 38, by + 9, 10, 20, '#0b1e16');
    px(ctx, x + 44, by + 17, 6, 11, '#0b1e16');

    // Yellow canvas roof with folds
    px(ctx, x + 3, by + 4, 35, 5, '#e8be36');
    px(ctx, x + 5, by + 3, 30, 2, '#ffe066');
    px(ctx, x + 12, by + 5, 2, 4, '#c2941a');
    px(ctx, x + 24, by + 5, 2, 4, '#c2941a');
    px(ctx, x + 3, by + 8, 36, 1, '#102b1e');

    // Rear painted green hood + Tiger/Lotus rickshaw art decal!
    px(ctx, x + 3, by + 9, 12, 19, '#19a95b');
    px(ctx, x + 4, by + 10, 9, 10, '#127a41');
    // Mini Royal Bengal Tiger face decal + lotus pixels
    px(ctx, x + 5, by + 11, 6, 5, '#ff9922'); // tiger head
    px(ctx, x + 6, by + 12, 1, 1, '#141414'); // left eye
    px(ctx, x + 9, by + 12, 1, 1, '#141414'); // right eye
    px(ctx, x + 7, by + 14, 2, 1, '#ffffff'); // snout
    px(ctx, x + 5, by + 17, 2, 2, '#ff5c93'); // lotus left
    px(ctx, x + 8, by + 17, 3, 2, '#ff77aa'); // lotus right
    px(ctx, x + 6, by + 19, 4, 1, '#58e882'); // leaves

    // Iconic Bangladeshi CNG black metal side-cage cabin
    px(ctx, x + 15, by + 9, 12, 14, '#1b353c');
    for (let cx = 16; cx <= 25; cx += 3) {
      px(ctx, x + cx, by + 9, 1, 14, '#0c181c');
    }
    px(ctx, x + 15, by + 14, 12, 1, '#0c181c');
    px(ctx, x + 15, by + 19, 12, 1, '#0c181c');
    // Passenger seat glimpse inside cage
    px(ctx, x + 17, by + 17, 6, 4, '#7a4822');

    // Driver open compartment
    px(ctx, x + 27, by + 9, 12, 14, '#1e3a42');

    // --- RAJU (Main Character) sitting at handlebars! ---
    // Fluttering Red & White Checkered Gamcha Scarf behind neck
    const flutter = Math.sin(time * 24) * 1.8;
    const flutter2 = Math.cos(time * 24) * 2.1;
    px(ctx, x + 24, by + 15, 5, 2, '#e53935');
    px(ctx, x + 20, by + 14 + Math.round(flutter * 0.5), 5, 2, '#ffffff');
    px(ctx, x + 22, by + 14 + Math.round(flutter * 0.5), 2, 2, '#e53935');
    px(ctx, x + 16, by + 13 + Math.round(flutter2 * 0.8), 4, 2, '#e53935');
    px(ctx, x + 17, by + 13 + Math.round(flutter2 * 0.8), 1, 1, '#ffffff');

    // Tucked blue-green checkered lungi
    px(ctx, x + 29, by + 20, 7, 4, '#1c6d82');
    px(ctx, x + 31, by + 21, 2, 2, '#3db8a3');
    // Mustard kurta torso & arms gripping handlebar
    px(ctx, x + 29, by + 15, 6, 6, '#e6b432');
    px(ctx, x + 34, by + 16, 4, 2, '#c67d4a'); // arm
    // Head + cheerful face
    px(ctx, x + 30, by + 9, 6, 6, '#c67d4a');
    px(ctx, x + 30, by + 8, 6, 2, '#1c1714'); // messy dark hair
    px(ctx, x + 29, by + 9, 2, 2, '#1c1714');
    // Aviator goggles on forehead!
    px(ctx, x + 31, by + 9, 5, 2, '#5c3c24');
    px(ctx, x + 32, by + 9, 2, 2, '#7ce8ff');
    px(ctx, x + 34, by + 9, 2, 2, '#7ce8ff');
    // Eye & big determined grin
    px(ctx, x + 34, by + 11, 1, 1, '#1a120c');
    px(ctx, x + 34, by + 13, 2, 1, '#ffffff');

    // Tea Break cup raised!
    if (tea) {
      px(ctx, x + 36, by + 12, 3, 3, '#c4632b');
      px(ctx, x + 37, by + 9 - (Math.floor(time * 8) % 2), 1, 2, '#ffffff');
    }

    // --- Front Windshield & Iconic Sloped Green Nose ---
    px(ctx, x + 38, by + 9, 5, 9, '#9de8ff');
    px(ctx, x + 39, by + 10, 2, 4, '#ffffff'); // glass glint
    px(ctx, x + 37, by + 9, 2, 14, '#e8be36'); // yellow front pillar

    // Dangling swaying orange marigold garland from windshield top!
    const sway = Math.round(Math.sin(time * 14) * 1.2);
    px(ctx, x + 37 + sway, by + 11, 2, 2, '#ff8811');
    px(ctx, x + 37 + sway, by + 13, 2, 2, '#ffaa11');
    px(ctx, x + 36 + sway, by + 15, 2, 2, '#ff6600');

    // Green lower chassis & front fairing
    px(ctx, x + 3, by + 23, 44, 5, '#19a95b');
    px(ctx, x + 37, by + 18, 10, 10, '#19a95b');
    px(ctx, x + 40, by + 19, 6, 4, '#2cd175'); // nose highlight
    px(ctx, x + 46, by + 19, 3, 3, '#fff08a'); // glowing headlight
    px(ctx, x + 41, by + 23, 8, 4, '#138246'); // front mudguard
    // Yellow indicator stripe
    px(ctx, x + 38, by + 17, 6, 2, '#ffaa1c');
    // Bottom metallic skirt
    px(ctx, x + 6, by + 27, 36, 2, '#105931');

    // --- Wheels (Rear + Front) ---
    drawWheel(ctx, x + 11, by + 30, 5, player.wheelAngle);
    drawWheel(ctx, x + 42, by + 30, 5, player.wheelAngle);

    ctx.restore();
  }

  // Inspector Babul & Police Pursuers on the left!
  function drawPolice(ctx, police, time, groundY) {
    const x = Math.round(police.x);
    const y = Math.round(groundY - 34 + Math.sin(time * 22) * 0.8);
    const sirenRed = Math.floor(time * 14) % 2 === 0;
    const stunned = police.stunTimer > 0;
    const type = police.type;

    // Flashing siren glow aura
    ctx.save();
    ctx.globalAlpha = 0.25;
    px(ctx, x + 6, y - 8, 22, 16, sirenRed ? '#ff2a3c' : '#2e8cff');
    ctx.restore();

    if (type === 'moto') {
      // Vintage Bangladeshi Police Motorbike + Mustachioed Inspector Babul
      drawWheel(ctx, x + 8, y + 29, 5, time * 18);
      drawWheel(ctx, x + 32, y + 29, 5, time * 18);
      // Chassis & chrome exhaust
      px(ctx, x + 6, y + 24, 24, 4, '#cfd8dc');
      px(ctx, x + 12, y + 19, 16, 6, '#233b54');
      px(ctx, x + 17, y + 16, 9, 4, '#e0e6ea'); // fuel tank
      px(ctx, x + 28, y + 16, 4, 10, '#90a4ae'); // fork
      px(ctx, x + 32, y + 17, 3, 3, '#fff3a1'); // headlight
      // Siren pole on rear
      px(ctx, x + 6, y + 8, 2, 14, '#90a4ae');
      px(ctx, x + 5, y + 5, 4, 4, sirenRed ? '#ff2a3c' : '#2e8cff');
      px(ctx, x + 6, y + 6, 2, 2, '#ffffff');
      // Inspector Babul!
      px(ctx, x + 14, y + 10, 9, 10, '#c8a56a'); // khaki uniform
      px(ctx, x + 15, y + 19, 8, 6, '#1f3652'); // navy trousers
      px(ctx, x + 22, y + 13, 6, 2, '#c8a56a'); // arm on handlebar
      px(ctx, x + 16, y + 4, 7, 6, '#a96c45'); // face
      px(ctx, x + 15, y + 1, 9, 3, '#1f3652'); // peaked police cap
      px(ctx, x + 19, y + 2, 2, 1, '#f7c948'); // cap badge
      px(ctx, x + 19, y + 7, 5, 2, '#17120f'); // glorious handlebar mustache!
      px(ctx, x + 23, y + 8, 3, 2, '#cfd8dc'); // brass/silver whistle
      // Whistle toot puffs
      if (!stunned && Math.floor(time * 6) % 2 === 0) {
        px(ctx, x + 27, y + 6, 2, 1, '#ffffff');
        px(ctx, x + 29, y + 4, 2, 1, '#fff08a');
      }
    } else if (type === 'boat_jeep') {
      // River Patrol Jeep + Speedboat nose peeking behind
      drawPoliceTruck(ctx, x - 6, y + 2, sirenRed, time, '#1b4775', true);
    } else if (type === 'convoy') {
      // Dhaka Night Full Convoy: Police Pickup + Motorcycle Officer!
      drawPoliceTruck(ctx, x - 34, y + 1, sirenRed, time, '#18375c', false);
      // Moto officer slightly ahead
      const mx = x + 14;
      drawWheel(ctx, mx + 6, y + 29, 4, time * 20);
      drawWheel(ctx, mx + 24, y + 29, 4, time * 20);
      px(ctx, mx + 8, y + 20, 14, 6, '#1f4f8a');
      px(ctx, mx + 11, y + 11, 7, 9, '#1d3c63');
      px(ctx, mx + 12, y + 6, 6, 5, '#ffffff'); // helmet
      px(ctx, mx + 15, y + 8, 3, 2, '#14202b'); // visor
      px(ctx, mx + 6, y + 12, 3, 3, sirenRed ? '#2e8cff' : '#ff2a3c');
    } else {
      // Thana Jeep / Highway Patrol Pickup
      drawPoliceTruck(ctx, x - 8, y + 1, sirenRed, time, type === 'jeep' ? '#244a38' : '#1b3e6e', false);
    }

    // Orbiting dizzy stars when stunned by Raju's Air Horn!
    if (stunned) {
      for (let i = 0; i < 3; i++) {
        const ang = time * 9 + (i * Math.PI * 2) / 3;
        const sx = x + 18 + Math.cos(ang) * 10;
        const sy = y - 2 + Math.sin(ang) * 3;
        px(ctx, sx, sy, 3, 3, '#ffe052');
        px(ctx, sx + 1, sy + 1, 1, 1, '#ffffff');
      }
    }
  }

  function drawPoliceTruck(ctx, x, y, sirenRed, time, bodyCol, isRiver) {
    // Dark frame
    px(ctx, x + 2, y + 6, 46, 22, '#0d1721');
    // Rear canopy (Bangladesh Police pickup style!)
    px(ctx, x + 3, y + 7, 20, 13, '#1f2b36');
    px(ctx, x + 5, y + 9, 16, 2, '#354759');
    // Cab
    px(ctx, x + 23, y + 8, 17, 11, '#f0f4f8');
    px(ctx, x + 26, y + 10, 11, 6, '#5cc3e8'); // window
    // Inspector silhouette inside
    px(ctx, x + 29, y + 11, 4, 5, '#995f3a');
    px(ctx, x + 28, y + 10, 6, 2, '#18375c');
    // Hood & blue/white patrol stripe
    px(ctx, x + 3, y + 19, 44, 8, '#f0f4f8');
    px(ctx, x + 3, y + 21, 44, 4, bodyCol);
    px(ctx, x + 44, y + 19, 3, 3, '#fff08a'); // headlight
    // Lightbar
    px(ctx, x + 27, y + 5, 5, 3, sirenRed ? '#ff2a3c' : '#2e8cff');
    px(ctx, x + 32, y + 5, 5, 3, sirenRed ? '#2e8cff' : '#ff2a3c');
    // Wheels
    drawWheel(ctx, x + 12, y + 28, 5, time * 18);
    drawWheel(ctx, x + 38, y + 28, 5, time * 18);
    if (isRiver) {
      // Splash trail
      px(ctx, x - 4, y + 29, 8, 3, '#8be4ff');
    }
  }

  // Draw all obstacle types (ground, overhead squeeze-duck, rideable roofs, and round finales!)
  function drawObstacle(ctx, o, time) {
    const x = Math.round(o.x);
    const y = Math.round(o.y);
    const w = Math.round(o.w);
    const h = Math.round(o.h);

    switch (o.kind) {
      case 'puddle': {
        px(ctx, x + 2, y + 1, w - 4, h, '#5a3d24');
        px(ctx, x, y + 3, w, h - 3, '#785231');
        px(ctx, x + 6, y + 3, w - 14, 2, '#b8d7e8');
        if (Math.floor(time * 6) % 2 === 0) {
          px(ctx, x + 12, y + 5, 6, 1, '#e0f4ff');
        }
        break;
      }
      case 'oil_slick': {
        px(ctx, x, y + 2, w, h - 2, '#1a2433');
        px(ctx, x + 5, y + 3, w - 12, 2, '#7b4dff');
        px(ctx, x + 10, y + 5, w - 22, 1, '#30f2d2');
        break;
      }
      case 'cow': {
        const bob = o.scared ? -Math.abs(Math.sin(time * 24) * 10) : Math.sin(time * 6 + o.seed) * 1;
        const cy = Math.round(y + bob);
        // Legs
        px(ctx, x + 5, cy + 16, 3, 8, '#d9d2c5');
        px(ctx, x + 10, cy + 16, 3, 8, '#b5aa98');
        px(ctx, x + 20, cy + 16, 3, 8, '#d9d2c5');
        px(ctx, x + 25, cy + 16, 3, 8, '#b5aa98');
        // Body
        px(ctx, x + 4, cy + 6, 25, 12, '#f5efe6');
        px(ctx, x + 8, cy + 7, 8, 6, '#7a4526'); // brown patch
        px(ctx, x + 19, cy + 10, 6, 5, '#7a4526');
        // Head facing left (surprised at incoming CNG!)
        px(ctx, x, cy + 3, 9, 8, '#f5efe6');
        px(ctx, x + 1, cy + 1, 2, 3, '#d9b57c'); // horns
        px(ctx, x + 6, cy + 1, 2, 3, '#d9b57c');
        px(ctx, x + 2, cy + 5, 2, 2, '#ffffff');
        px(ctx, x + 2, cy + 5, 1, 1, '#141414'); // wide eye!
        px(ctx, x - 1, cy + 8, 5, 3, '#f29eb0'); // pink snout
        // Swishing tail
        px(ctx, x + 29, cy + 9, 2, 6, '#7a4526');
        // Exclamation mark when startled!
        if (o.scared || Math.floor(time * 5) % 2 === 0) {
          px(ctx, x + 3, cy - 8, 2, 5, '#ffe052');
          px(ctx, x + 3, cy - 2, 2, 2, '#ffe052');
        }
        break;
      }
      case 'haystack': {
        px(ctx, x + 4, y + 2, w - 8, h - 2, '#c78c28');
        px(ctx, x + 1, y + 7, w - 2, h - 7, '#e3ad3b');
        px(ctx, x + 6, y + 4, 8, 3, '#ffe078');
        px(ctx, x + 10, y + 11, 12, 2, '#a36c17');
        break;
      }
      case 'ramp': {
        // Bamboo / Steel Launch Ramp with glowing yellow arrow chevrons
        for (let i = 0; i < w; i += 2) {
          const rh = Math.max(2, Math.round((i / w) * h));
          px(ctx, x + i, y + h - rh, 2, rh, '#8c5a2b');
          px(ctx, x + i, y + h - rh, 2, 3, '#e0a952');
        }
        // Support posts
        px(ctx, x + w - 5, y + 3, 3, h - 3, '#5c3818');
        px(ctx, x + Math.floor(w * 0.5), y + Math.floor(h * 0.5), 3, Math.ceil(h * 0.5), '#5c3818');
        // Bright chevron boost indicator
        if (Math.floor(time * 8) % 2 === 0) {
          px(ctx, x + w - 12, y + 4, 5, 2, '#ffe854');
          px(ctx, x + w - 9, y + 2, 2, 6, '#ffe854');
        }
        break;
      }
      case 'awning': {
        // Overhead colorful Haat Bazar Awning (Squeeze-Duck underneath!)
        // Thin background bamboo support poles
        px(ctx, x + 2, y + h, 2, 34, '#6b4926');
        px(ctx, x + w - 4, y + h, 2, 34, '#6b4926');
        // Striped cloth canopy
        px(ctx, x - 2, y, w + 4, h, '#1b1414');
        for (let sx = 0; sx < w; sx += 6) {
          const col = (sx / 6) % 2 === 0 ? '#e53935' : '#f7c948';
          px(ctx, x + sx, y + 2, Math.min(6, w - sx), h - 4, col);
        }
        // Hanging scalloped edge + "DUCK ↓" chevron indicator
        for (let sx = 2; sx < w - 2; sx += 8) {
          px(ctx, x + sx, y + h, 4, 2, '#ff88a8');
        }
        // Little downward arrow sign
        px(ctx, x + Math.floor(w / 2) - 2, y + 4, 5, 2, '#ffffff');
        px(ctx, x + Math.floor(w / 2) - 1, y + 6, 3, 2, '#ffffff');
        break;
      }
      case 'jackfruit': {
        // Rolling giant Bangladeshi jackfruit (Kathal)
        const rot = Math.floor(time * 12) % 2;
        px(ctx, x + 2, y + 1, w - 4, h - 2, '#285921');
        px(ctx, x + 1, y + 3, w - 2, h - 6, '#4d9132');
        px(ctx, x + 4, y + 3, 4, 4, '#84cc4b');
        px(ctx, x + 6 + rot * 2, y + 7, 2, 2, '#224a1b');
        px(ctx, x + 10 - rot * 2, y + 4, 2, 2, '#224a1b');
        break;
      }
      case 'stall':
      case 'van': {
        // Rideable fruit cart / cargo van
        px(ctx, x, y + 2, w, h - 6, '#6e3f1d');
        px(ctx, x + 2, y, w - 4, 4, '#24b05d'); // green tarp/roof (safe to land on!)
        px(ctx, x + 3, y + 5, 7, 5, '#ff9800'); // mangoes
        px(ctx, x + 12, y + 5, 7, 5, '#7cb342'); // jackfruits
        px(ctx, x + 21, y + 5, 7, 5, '#e53935'); // red apples/chili
        drawWheel(ctx, x + 8, y + h - 4, 4, 0);
        drawWheel(ctx, x + w - 8, y + h - 4, 4, 0);
        break;
      }
      case 'ferry_gap': {
        // Open river gap between iron ferry decks!
        px(ctx, x, y, w, 46, '#0d4f82');
        px(ctx, x, y + 4, w, 10, '#1e80bd');
        const wave = Math.floor(time * 8) % 6;
        for (let wx = 0; wx < w; wx += 10) {
          px(ctx, x + ((wx + wave) % Math.max(8, w - 4)), y + 3, 6, 2, '#b8f0ff');
        }
        // Rusted iron deck edges on both sides
        px(ctx, x - 3, y - 2, 4, 14, '#54616b');
        px(ctx, x + w - 1, y - 2, 4, 14, '#54616b');
        break;
      }
      case 'crate_stack': {
        // Rideable harbor cargo crates
        px(ctx, x, y, w, h, '#3d2410');
        px(ctx, x + 2, y + 2, w - 4, h - 4, '#b87a3d');
        px(ctx, x + 2, y + 2, w - 4, 3, '#e3aa62'); // sunlit landable top!
        px(ctx, x + 4, y + 7, w - 8, 2, '#7d4d20');
        px(ctx, x + 4, y + h - 7, w - 8, 2, '#7d4d20');
        break;
      }
      case 'hanging_cargo': {
        // Crane rope from sky + dangling cargo bundle (Squeeze-Duck under!)
        px(ctx, x + Math.floor(w / 2) - 1, 0, 2, y, '#4e5d66');
        px(ctx, x, y, w, h, '#241812');
        px(ctx, x + 2, y + 2, w - 4, h - 4, '#c75b39');
        px(ctx, x + 6, y + 2, 3, h - 4, '#f7c948');
        px(ctx, x + w - 9, y + 2, 3, h - 4, '#f7c948');
        break;
      }
      case 'truck': {
        // Iconic colorful Bangladeshi painted highway truck (Rideable top!)
        // Cargo box
        px(ctx, x + 16, y, w - 16, h - 6, '#0f1c24');
        px(ctx, x + 18, y + 2, w - 20, h - 10, '#1e88a8');
        px(ctx, x + 18, y + 2, w - 20, 4, '#ffe052'); // bright yellow painted roof!
        // Colorful folk art diamond motifs on side
        for (let tx = 22; tx < w - 8; tx += 10) {
          px(ctx, x + tx, y + 10, 6, 6, '#ff4d6d');
          px(ctx, x + tx + 2, y + 12, 2, 2, '#ffe052');
        }
        // Ornate orange-red front cab facing left
        px(ctx, x, y + 8, 18, h - 14, '#e65100');
        px(ctx, x + 2, y + 10, 8, 7, '#8be4ff'); // windshield
        px(ctx, x + 1, y + 6, 16, 3, '#ffca28'); // crown hood
        px(ctx, x, y + 20, 3, 3, '#fff59d'); // headlight
        drawWheel(ctx, x + 10, y + h - 5, 5, -time * 10);
        drawWheel(ctx, x + w - 14, y + h - 5, 5, -time * 10);
        break;
      }
      case 'toll_bar': {
        // Highway Toll Plaza Boom Arm (Squeeze-Duck under!)
        // Toll booth pillar in background
        px(ctx, x + w - 10, y - 6, 12, 42, '#cfd8dc');
        px(ctx, x + w - 8, y - 2, 8, 10, '#5cc3e8');
        px(ctx, x + w - 11, y - 9, 14, 4, '#e53935');
        // Red & white striped lowered boom arm
        for (let sx = 0; sx < w - 8; sx += 6) {
          px(ctx, x + sx, y + 4, 6, 6, (sx / 6) % 2 === 0 ? '#e53935' : '#ffffff');
        }
        px(ctx, x, y + 10, w - 8, 2, '#4a1818');
        break;
      }
      case 'cones': {
        for (let i = 0; i < 2; i++) {
          const cx = x + i * 11;
          px(ctx, cx, y + h - 3, 9, 3, '#263238');
          px(ctx, cx + 1, y + h - 8, 7, 5, '#ff6d00');
          px(ctx, cx + 2, y + h - 11, 5, 3, '#ffffff');
          px(ctx, cx + 3, y + h - 14, 3, 3, '#ff6d00');
        }
        break;
      }
      case 'tire': {
        drawWheel(ctx, x + Math.floor(w / 2), y + Math.floor(h / 2), 7, -time * 16);
        break;
      }
      case 'brtc_bus': {
        // Iconic Red Dhaka BRTC Double-Decker Bus (Rideable Roof!)
        px(ctx, x, y, w, h - 5, '#170a0c');
        px(ctx, x + 2, y + 2, w - 4, h - 9, '#d62828');
        px(ctx, x + 2, y + 2, w - 4, 3, '#ff6b6b'); // roof highlight
        // Green BRTC stripe
        px(ctx, x + 2, y + Math.floor(h * 0.5), w - 4, 3, '#19a95b');
        // Upper deck glowing windows
        for (let wx = 6; wx < w - 10; wx += 11) {
          px(ctx, x + wx, y + 7, 8, 8, '#ffe98a');
          px(ctx, x + wx + 1, y + 8, 3, 2, '#ffffff');
        }
        // Lower deck glowing windows
        for (let wx = 6; wx < w - 10; wx += 11) {
          px(ctx, x + wx, y + 23, 8, 8, '#ffcf66');
        }
        px(ctx, x + 1, y + h - 12, 3, 4, '#fff8b8'); // headlight
        drawWheel(ctx, x + 15, y + h - 5, 5, -time * 9);
        drawWheel(ctx, x + w - 16, y + h - 5, 5, -time * 9);
        break;
      }
      case 'rickshaw': {
        // Colorful Bangladeshi Cycle-Rickshaw with floral painted hood!
        drawWheel(ctx, x + 6, y + h - 5, 5, -time * 8);
        drawWheel(ctx, x + w - 8, y + h - 5, 5, -time * 8);
        // Puller silhouette on left
        px(ctx, x + 4, y + 8, 5, 10, '#2a6f97');
        px(ctx, x + 5, y + 4, 4, 4, '#b5764c');
        px(ctx, x + 4, y + 17, 10, 2, '#1d2b33'); // bicycle frame
        // Ornate folded floral hood on right
        px(ctx, x + 14, y + 2, 16, 15, '#194a8d');
        px(ctx, x + 15, y + 3, 14, 4, '#e53935');
        px(ctx, x + 17, y + 8, 4, 4, '#ffca28'); // floral motif
        px(ctx, x + 22, y + 10, 4, 4, '#ff66a3');
        px(ctx, x + 14, y + 17, 17, 5, '#19a95b');
        break;
      }
      case 'barricade': {
        // Dhaka Police Yellow-Black Striped Barricade + Flashing Amber Lights
        px(ctx, x + 2, y + 4, 3, h - 4, '#37474f');
        px(ctx, x + w - 5, y + 4, 3, h - 4, '#37474f');
        px(ctx, x, y + 5, w, 9, '#f7c948');
        for (let sx = 2; sx < w - 2; sx += 7) {
          px(ctx, x + sx, y + 5, 3, 9, '#14181c');
        }
        const blink = Math.floor(time * 10) % 2 === 0;
        px(ctx, x + 2, y, 4, 4, blink ? '#ff9100' : '#703d00');
        px(ctx, x + w - 6, y, 4, 4, blink ? '#ff9100' : '#703d00');
        break;
      }
      case 'spike_strip': {
        px(ctx, x, y + h - 3, w, 3, '#263238');
        for (let sx = 2; sx < w - 2; sx += 5) {
          px(ctx, x + sx, y + h - 7, 3, 4, '#cfd8dc');
          px(ctx, x + sx + 1, y + h - 9, 1, 2, '#ffffff');
        }
        break;
      }
      case 'neon_sign_low': {
        // Overhead Dhaka neon street sign (Squeeze-Duck under!)
        px(ctx, x + 4, 0, 2, y, '#263238');
        px(ctx, x + w - 6, 0, 2, y, '#263238');
        px(ctx, x, y, w, h, '#19102e');
        const pulse = Math.floor(time * 8) % 2 === 0;
        px(ctx, x + 1, y + 1, w - 2, 2, pulse ? '#ff47b6' : '#3bf4fb');
        px(ctx, x + 1, y + h - 3, w - 2, 2, pulse ? '#3bf4fb' : '#ff47b6');
        // Stylized pixel neon bars inside
        px(ctx, x + 8, y + 5, 10, 2, '#ffe052');
        px(ctx, x + 11, y + 5, 2, 6, '#ffe052');
        px(ctx, x + 22, y + 5, 12, 2, '#3bf4fb');
        px(ctx, x + 26, y + 5, 2, 6, '#3bf4fb');
        break;
      }
      case 'finale_gate': {
        // Celebratory Checkpoint Finish Arch + Launch Ramp!
        // Pillars
        px(ctx, x + 6, y - 62, 6, 62 + h, '#e8be36');
        px(ctx, x + w - 12, y - 62, 6, 62 + h, '#e8be36');
        // Checkered Top Banner
        px(ctx, x, y - 66, w, 14, '#102b36');
        for (let bx = 2; bx < w - 2; bx += 6) {
          px(ctx, x + bx, y - 64, 6, 5, (bx / 6) % 2 === 0 ? '#ffffff' : '#14181c');
          px(ctx, x + bx, y - 59, 6, 5, (bx / 6) % 2 === 0 ? '#14181c' : '#ffffff');
        }
        // Glowing emerald laser ribbon
        ctx.save();
        ctx.globalAlpha = 0.55 + Math.sin(time * 16) * 0.25;
        px(ctx, x + 12, y - 50, w - 24, 50 + h, '#34e07c');
        ctx.restore();
        break;
      }
    }
  }

  function drawCollectible(ctx, c, time) {
    const x = Math.round(c.x);
    const y = Math.round(c.y + Math.sin(time * 7 + c.seed) * 2.5);

    if (c.kind === 'coin') {
      // Spinning golden Taka coin
      const phase = Math.floor(time * 10 + c.seed) % 4;
      const cw = phase === 2 ? 3 : (phase === 1 || phase === 3 ? 6 : 8);
      const ox = Math.floor((8 - cw) / 2);
      px(ctx, x + ox, y, cw, 9, '#b8770f');
      px(ctx, x + ox + 1, y + 1, Math.max(1, cw - 2), 7, '#ffd942');
      if (cw >= 6) {
        px(ctx, x + ox + 2, y + 2, 2, 2, '#fff9c4');
      }
    } else if (c.kind === 'gas') {
      // Glowing Green CNG Gas Cylinder!
      ctx.save();
      ctx.globalAlpha = 0.28 + Math.sin(time * 10) * 0.12;
      px(ctx, x - 3, y - 3, 16, 18, '#34e07c');
      ctx.restore();
      px(ctx, x + 3, y - 1, 4, 3, '#cfd8dc'); // valve
      px(ctx, x + 1, y + 2, 8, 10, '#0d3b20');
      px(ctx, x + 2, y + 3, 6, 8, '#1ec968');
      px(ctx, x + 3, y + 4, 2, 5, '#8affb7');
    } else if (c.kind === 'cha') {
      // Rare Garam Cha Clay Cup (+1 Heart & +20 Gas!)
      ctx.save();
      ctx.globalAlpha = 0.3;
      px(ctx, x - 2, y - 2, 14, 14, '#ffae42');
      ctx.restore();
      px(ctx, x + 1, y + 3, 8, 7, '#a84d20');
      px(ctx, x + 2, y + 4, 6, 5, '#d9733b');
      px(ctx, x + 2, y + 3, 6, 2, '#f5c27a'); // tea surface
      // Steam
      const st = Math.floor(time * 8) % 2;
      px(ctx, x + 3, y - 1 - st, 1, 3, '#ffffff');
      px(ctx, x + 6, y - 2 + st, 1, 3, '#ffffff');
    }
  }

  function drawShadowText(ctx, text, x, y, color, align = 'left') {
    ctx.textAlign = align;
    ctx.fillStyle = '#09141a';
    ctx.fillText(text, (x | 0) + 1, (y | 0) + 1);
    ctx.fillStyle = color;
    ctx.fillText(text, x | 0, y | 0);
  }

  // Pixel-art Raju Portrait + In-Canvas Retro HUD
  function drawHUD(ctx, state, round, time) {
    // --- Top-Left Portrait + Gas + Hearts + Score ---
    // Portrait frame
    px(ctx, 6, 6, 26, 26, '#f7c948');
    px(ctx, 7, 7, 24, 24, '#14323d');
    // Mini pixel Raju face
    px(ctx, 13, 12, 12, 12, '#c67d4a'); // skin
    px(ctx, 12, 10, 14, 4, '#1c1714'); // hair
    px(ctx, 13, 12, 5, 3, '#7ce8ff'); // goggles L
    px(ctx, 20, 12, 5, 3, '#7ce8ff'); // goggles R
    px(ctx, 18, 13, 2, 1, '#5c3c24'); // bridge
    px(ctx, 15, 17, 2, 2, '#1a120c'); // eyes
    px(ctx, 21, 17, 2, 2, '#1a120c');
    px(ctx, 16, 21, 6, 2, '#ffffff'); // grin!
    px(ctx, 11, 24, 16, 5, '#e53935'); // gamcha scarf
    px(ctx, 13, 25, 3, 2, '#ffffff');
    px(ctx, 20, 25, 3, 2, '#ffffff');

    // CNG GAS Bar
    ctx.font = 'bold 7px monospace';
    drawShadowText(ctx, 'CNG GAS', 36, 12, '#ffe066');

    px(ctx, 36, 14, 78, 8, '#0b181f');
    px(ctx, 37, 15, 76, 6, '#1a333d');
    const segs = 12;
    const filled = Math.round((state.gas / 100) * segs);
    const barCol = state.player.boostTimer > 0 ? '#ff8a2b' : (state.gas >= 25 ? '#34e07c' : '#e55353');
    for (let i = 0; i < filled; i++) {
      px(ctx, 38 + i * 6 + 1, 16, 4, 4, barCol);
    }

    // 3 Pixel Hearts
    for (let i = 0; i < 3; i++) {
      const hx = 37 + i * 11;
      const hy = 25;
      const full = i < state.hearts;
      const c = full ? '#ff4757' : '#2d444d';
      px(ctx, hx + 1, hy, 3, 2, c);
      px(ctx, hx + 5, hy, 3, 2, c);
      px(ctx, hx, hy + 1, 9, 3, c);
      px(ctx, hx + 1, hy + 4, 7, 2, c);
      px(ctx, hx + 3, hy + 6, 3, 1, c);
      if (full) px(ctx, hx + 2, hy + 1, 1, 1, '#ffb8bf');
    }

    // Score & Coins
    ctx.font = 'bold 8px monospace';
    drawShadowText(ctx, `SCORE ${String(Math.floor(state.score)).padStart(6, '0')}`, 74, 31, '#ffffff');

    // --- Top-Center Live Chase Progress Bar ---
    const barX = 166;
    const barY = 14;
    const barW = 148;
    px(ctx, barX - 2, barY - 2, barW + 4, 8, '#0b181f');
    px(ctx, barX, barY, barW, 4, '#1b3d4a');

    const prog = Math.min(1, state.distance / round.length);
    px(ctx, barX, barY, Math.round(prog * barW), 4, '#34e07c');

    // Finish Flag / Curzon Hall marker on right end
    px(ctx, barX + barW, barY - 6, 2, 12, '#ffffff');
    px(ctx, barX + barW + 2, barY - 6, 6, 5, round.num === 5 ? '#d64545' : '#f7c948');

    // Mini Green CNG marker
    const cngX = barX + Math.round(prog * (barW - 8));
    px(ctx, cngX, barY - 4, 8, 6, '#19a95b');
    px(ctx, cngX + 1, barY - 5, 6, 2, '#ffe066');

    // Mini Flashing Police marker behind CNG based on policeDist
    const gapPx = Math.max(4, Math.round((state.policeDist / 100) * 44));
    const copX = Math.max(barX - 4, cngX - gapPx);
    const sirenRed = Math.floor(time * 12) % 2 === 0;
    px(ctx, copX, barY - 3, 6, 5, '#2b588c');
    px(ctx, copX + 2, barY - 5, 3, 2, sirenRed ? '#ff2a3c' : '#38b6ff');

    // Danger warning if Inspector Babul is right on your bumper!
    if (state.policeDist < 22 && Math.floor(time * 10) % 2 === 0) {
      ctx.font = 'bold 7px monospace';
      drawShadowText(ctx, '! SIRENS CLOSE !', barX + 38, barY + 14, '#ff5252');
    }

    // --- Top-Right Stage & Coins ---
    ctx.font = 'bold 8px monospace';
    drawShadowText(ctx, `R${round.num}/5: ${round.name}`, 472, 14, '#ffe066', 'right');
    drawShadowText(ctx, `TAKA ${state.coins}`, 472, 25, '#ffd942', 'right');
    if (state.combo > 1) {
      drawShadowText(ctx, `SHAVE x${state.combo}`, 472, 35, '#34e07c', 'right');
    }
    ctx.textAlign = 'left';

    // Active ability status pill
    if (state.player.boostTimer > 0) {
      drawActivePill(ctx, 'CNG BOOST!', state.player.boostTimer / 2.6, '#ff8a2b');
    } else if (state.player.teaTimer > 0) {
      drawActivePill(ctx, 'TEA SLOW-MO', state.player.teaTimer / 4.2, '#f7c948');
    }
  }

  function drawActivePill(ctx, label, ratio, col) {
    const x = 186;
    const y = 26;
    px(ctx, x, y, 108, 12, 'rgba(10, 22, 28, 0.85)');
    px(ctx, x + 2, y + 9, Math.round(104 * Math.max(0, ratio)), 2, col);
    ctx.fillStyle = col;
    ctx.font = 'bold 7px monospace';
    ctx.textAlign = 'center';
    ctx.fillText(label, x + 54, y + 7);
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
