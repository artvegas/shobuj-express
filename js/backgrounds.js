// 5-Stage Parallax World & Atmosphere Renderer (480x270 Virtual Pixel Canvas)
// Village Dawn -> Haat Bazar -> Meghna River Ghat -> Sunset Highway -> Neon Dhaka Night

const Backgrounds = (() => {
  const W = 480;
  const H = 270;
  const px = (ctx, x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  };

  function drawSkyGradient(ctx, top, mid, bot, groundY) {
    // Banded retro pixel-art sky gradient (chunky 6px horizontal bands!)
    const bands = 24;
    const bandH = Math.ceil(groundY / bands);
    const c1 = hexToRgb(top);
    const c2 = hexToRgb(mid);
    const c3 = hexToRgb(bot);

    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      let r, g, b;
      if (t < 0.5) {
        const u = t * 2;
        r = c1[0] + (c2[0] - c1[0]) * u;
        g = c1[1] + (c2[1] - c1[1]) * u;
        b = c1[2] + (c2[2] - c1[2]) * u;
      } else {
        const u = (t - 0.5) * 2;
        r = c2[0] + (c3[0] - c2[0]) * u;
        g = c2[1] + (c3[1] - c2[1]) * u;
        b = c2[2] + (c3[2] - c2[2]) * u;
      }
      px(ctx, 0, i * bandH, W, bandH + 1, `rgb(${r | 0},${g | 0},${b | 0})`);
    }
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function drawCloud(ctx, x, y, w, col, shade) {
    px(ctx, x + 4, y, w - 8, 5, col);
    px(ctx, x, y + 3, w, 6, col);
    px(ctx, x + 2, y + 7, w - 4, 2, shade);
  }

  function drawPalmTree(ctx, x, baseY, h, sway) {
    // Curved trunk
    for (let i = 0; i < h; i += 3) {
      const bend = Math.round(Math.sin((i / h) * 1.4) * 5 + (i / h) * sway);
      px(ctx, x + bend, baseY - i, 4, 4, i % 6 === 0 ? '#5c3c24' : '#7a5233');
    }
    const tx = x + Math.round(Math.sin(1.4) * 5 + sway);
    const ty = baseY - h;
    // Fronds
    px(ctx, tx - 14, ty - 2, 16, 3, '#2d7a36');
    px(ctx, tx - 16, ty + 1, 6, 3, '#1f5c27');
    px(ctx, tx + 2, ty - 3, 16, 3, '#389141');
    px(ctx, tx + 14, ty, 6, 3, '#22662a');
    px(ctx, tx - 10, ty - 8, 12, 3, '#44a84d');
    px(ctx, tx + 1, ty - 8, 12, 3, '#44a84d');
    // Coconuts
    px(ctx, tx - 1, ty + 1, 3, 3, '#4f3318');
    px(ctx, tx + 2, ty + 2, 3, 3, '#63411f');
  }

  function drawVillageHut(ctx, x, y) {
    // Mud/bamboo walls
    px(ctx, x + 4, y + 14, 34, 18, '#c7a26b');
    px(ctx, x + 6, y + 16, 30, 16, '#d9b882');
    // Door & window
    px(ctx, x + 16, y + 20, 8, 12, '#4a311a');
    px(ctx, x + 27, y + 19, 6, 6, '#3b2714');
    // Thatched / Tin sloped roof
    px(ctx, x, y + 10, 42, 6, '#7a5128');
    px(ctx, x + 4, y + 5, 34, 6, '#9c6b36');
    px(ctx, x + 10, y + 1, 22, 5, '#b88244');
  }

  function drawChaStall(ctx, x, y, time) {
    // Iconic Bangladeshi bamboo Cha-er Dokan!
    px(ctx, x + 2, y + 8, 3, 28, '#6e4924');
    px(ctx, x + 42, y + 8, 3, 28, '#6e4924');
    // Corrugated tin sloped roof
    px(ctx, x - 2, y + 4, 50, 6, '#5c6b73');
    px(ctx, x, y + 2, 46, 3, '#8ca0ab');
    // Back bamboo wall + hanging colorful tea/shampoo sachets
    px(ctx, x + 5, y + 10, 37, 24, '#3d2a18');
    for (let i = 0; i < 4; i++) {
      px(ctx, x + 26 + i * 3, y + 12, 2, 6, i % 2 === 0 ? '#e53935' : '#34e07c');
    }
    // Glowing kerosene lantern!
    const glow = Math.floor(time * 8) % 2 === 0;
    px(ctx, x + 10, y + 12, 4, 5, glow ? '#ffe052' : '#ffae33');
    ctx.save();
    ctx.globalAlpha = 0.22;
    px(ctx, x + 6, y + 9, 12, 11, '#ffe052');
    ctx.restore();
    // Wooden counter + steaming tea kettle
    px(ctx, x + 4, y + 23, 39, 12, '#8c5a2b');
    px(ctx, x + 4, y + 23, 39, 2, '#c78c4e');
    px(ctx, x + 31, y + 19, 6, 4, '#b0bec5'); // kettle
    px(ctx, x + 33, y + 14 - (Math.floor(time * 6) % 3), 2, 4, '#ffffff'); // steam
  }

  function drawNoukaBoat(ctx, x, y, time) {
    const bob = Math.round(Math.sin(time * 3 + x * 0.05) * 1.5);
    const by = y + bob;
    // Wooden crescent hull
    px(ctx, x + 2, by + 12, 30, 5, '#4f2c13');
    px(ctx, x, by + 10, 34, 3, '#784620');
    px(ctx, x + 8, by + 8, 12, 4, '#b87a3d'); // bamboo canopy
    // Mast + billowing sail
    px(ctx, x + 20, by - 8, 2, 18, '#5c3c24');
    px(ctx, x + 12, by - 6, 10, 12, '#fff0c2');
    px(ctx, x + 14, by - 4, 6, 4, '#e55353'); // red patch on sail
    // Water ripple under hull
    px(ctx, x + 4, by + 17, 26, 2, '#b8f0ff');
  }

  function drawCurzonHall(ctx, x, y) {
    // Iconic Red-Brick Curzon Hall (Dhaka) pixel silhouette!
    // Main facade
    px(ctx, x + 12, y + 24, 106, 48, '#7a252c');
    px(ctx, x + 14, y + 26, 102, 44, '#963138');
    // Central grand Mughal dome + spires
    px(ctx, x + 50, y + 8, 30, 18, '#852930');
    px(ctx, x + 55, y + 2, 20, 8, '#a63840');
    px(ctx, x + 64, y - 5, 2, 8, '#f7c948'); // finial
    // Side mini domes
    px(ctx, x + 18, y + 14, 16, 12, '#852930');
    px(ctx, x + 22, y + 9, 8, 6, '#a63840');
    px(ctx, x + 96, y + 14, 16, 12, '#852930');
    px(ctx, x + 100, y + 9, 8, 6, '#a63840');
    // Glowing arched windows
    for (let wx = 18; wx <= 104; wx += 12) {
      px(ctx, x + wx, y + 34, 6, 11, '#ffcf66');
      px(ctx, x + wx + 1, y + 32, 4, 2, '#ffcf66');
      px(ctx, x + wx, y + 52, 6, 12, '#ffae42');
    }
    // Trim line
    px(ctx, x + 10, y + 24, 110, 2, '#f7c948');
  }

  function drawWorld(ctx, round, camX, time, groundY) {
    // 1. Sky
    drawSkyGradient(ctx, round.skyTop, round.skyMid, round.skyBot, groundY);

    if (round.theme === 'village') {
      // Glowing Dawn Sun + Sunbeams
      px(ctx, 214, 82, 52, 52, '#fff7cc');
      px(ctx, 220, 88, 40, 40, '#ffffff');
      ctx.save();
      ctx.globalAlpha = 0.12;
      px(ctx, 198, 68, 84, 84, '#ffe680');
      ctx.restore();

      // Clouds
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 155 - camX * 0.08) % (W + 90) + W + 90) % (W + 90) - 60;
        drawCloud(ctx, cx, 32 + (i % 2) * 18, 48 + (i % 2) * 16, '#fff4d2', '#f7c97e');
      }

      // Far emerald tree horizon
      const farOff = -(camX * 0.14) % 80;
      for (let x = farOff - 80; x < W + 80; x += 40) {
        px(ctx, x, 134, 42, 36, '#4d8a45');
        px(ctx, x + 8, 126, 26, 12, '#5ca34e');
      }

      // Lush terraced Bangladeshi Rice Paddy Fields!
      px(ctx, 0, 152, W, 38, '#77b842');
      px(ctx, 0, 166, W, 34, '#5fa336');
      const paddyOff = -(camX * 0.28) % 64;
      for (let x = paddyOff - 64; x < W + 64; x += 64) {
        px(ctx, x, 152, 2, 42, '#487d28');
        px(ctx, x + 28, 162, 18, 2, '#9ee05c');
      }

      // Midground Palm Trees, Village Huts & Cha-er Dokan!
      const midOff = -(camX * 0.48) % 320;
      for (let base = midOff - 320; base < W + 320; base += 320) {
        const sway = Math.sin(time * 2.2) * 2;
        drawPalmTree(ctx, base + 25, 192, 62, sway);
        drawVillageHut(ctx, base + 68, 162);
        drawPalmTree(ctx, base + 148, 190, 54, -sway);
        drawChaStall(ctx, base + 205, 162, time);
        drawPalmTree(ctx, base + 285, 194, 68, sway);
      }

      // Lush roadside grass strip
      px(ctx, 0, groundY - 28, W, 28, '#3f7d2b');
      px(ctx, 0, groundY - 12, W, 12, '#2f6320');

      // Village Dirt Road
      px(ctx, 0, groundY, W, H - groundY, '#b57b45');
      px(ctx, 0, groundY, W, 3, '#d99e62');
      px(ctx, 0, groundY + 18, W, H - groundY - 18, '#8f5d32');
      const roadOff = -(camX * 1.0) % 48;
      for (let x = roadOff - 48; x < W + 48; x += 48) {
        px(ctx, x, groundY + 7, 16, 2, '#996436');
        px(ctx, x + 22, groundY + 13, 10, 2, '#cfa06b');
        px(ctx, x + 6, groundY - 5, 5, 5, '#4da339'); // grass tufts
      }
    } else if (round.theme === 'bazar') {
      // Clouds
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 140 - camX * 0.1) % (W + 80) + W + 80) % (W + 80) - 50;
        drawCloud(ctx, cx, 26 + (i % 2) * 16, 52, '#ffffff', '#c5e8fa');
      }

      // Far trees & bazar roofs
      const farOff = -(camX * 0.2) % 90;
      for (let x = farOff - 90; x < W + 90; x += 45) {
        px(ctx, x, 118, 46, 54, '#2d7a47');
        px(ctx, x + 10, 108, 26, 14, '#3d9959');
      }

      // Bustling Colorful Haat Bazar Shops!
      const shopOff = -(camX * 0.55) % 240;
      const colors = ['#d94e4e', '#2c8a9e', '#e3a532', '#9e3c72'];
      for (let base = shopOff - 240; base < W + 240; base += 240) {
        for (let s = 0; s < 4; s++) {
          const sx = base + s * 60;
          px(ctx, sx + 2, 134, 54, 68, '#d9c29e');
          px(ctx, sx + 4, 152, 50, 48, '#4a3525'); // open shop interior
          // Tin roof
          px(ctx, sx, 128, 58, 8, '#667b87');
          // Colorful striped shop awning
          for (let a = 0; a < 54; a += 6) {
            px(ctx, sx + 2 + a, 146, 6, 10, (a / 6) % 2 === 0 ? colors[s] : '#fff4d4');
          }
          // Fruit baskets & clay pots in shop
          px(ctx, sx + 8, 178, 12, 10, '#ff9800');
          px(ctx, sx + 24, 176, 12, 12, '#7cb342');
          px(ctx, sx + 38, 180, 10, 8, '#b85c38');
        }
        // Overhead festive bunting triangles across market!
        px(ctx, base, 110, 240, 1, '#3b2c20');
        for (let f = 0; f < 240; f += 16) {
          px(ctx, base + f, 111, 8, 5, colors[(f / 16) % colors.length]);
        }
      }

      // Paved village bazar brick road
      px(ctx, 0, groundY - 22, W, 22, '#9e8465');
      px(ctx, 0, groundY, W, H - groundY, '#756658');
      px(ctx, 0, groundY, W, 3, '#a69483');
      const roadOff = -(camX * 1.0) % 32;
      for (let x = roadOff - 32; x < W + 32; x += 32) {
        px(ctx, x, groundY + 8, 14, 3, '#615347');
        px(ctx, x + 16, groundY + 18, 14, 3, '#615347');
      }
    } else if (round.theme === 'river') {
      // Sun + Clouds + River Gulls
      px(ctx, 370, 32, 26, 26, '#fff8c9');
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 150 - camX * 0.08) % (W + 80) + W + 80) % (W + 80) - 50;
        drawCloud(ctx, cx, 24 + (i % 2) * 14, 54, '#ffffff', '#b8e8ff');
      }
      // Animated seagulls
      for (let g = 0; g < 3; g++) {
        const gx = ((g * 170 - camX * 0.25 + time * 18) % (W + 40) + W + 40) % (W + 40) - 20;
        const gy = 56 + g * 12 + Math.sin(time * 5 + g) * 4;
        const flap = Math.floor(time * 7 + g) % 2;
        px(ctx, gx, gy + flap, 4, 1, '#ffffff');
        px(ctx, gx + 4, gy + 1, 2, 1, '#dceef5');
        px(ctx, gx + 6, gy + flap, 4, 1, '#ffffff');
      }

      // Distant opposite riverbank
      px(ctx, 0, 124, W, 14, '#4d8c68');
      const bankOff = -(camX * 0.1) % 90;
      for (let x = bankOff - 90; x < W + 90; x += 45) {
        px(ctx, x + 6, 118, 22, 8, '#3d7857');
      }

      // Vast shimmering Meghna River!
      px(ctx, 0, 136, W, 76, '#1c7ec2');
      px(ctx, 0, 158, W, 54, '#1567a3');
      const waveOff = -(camX * 0.35 + time * 24) % 44;
      for (let y = 142; y < 204; y += 10) {
        for (let x = waveOff - 44; x < W + 44; x += 44) {
          px(ctx, x + (y % 17), y, 12, 2, '#7ce0ff');
        }
      }

      // Sailing Bangladeshi Wooden Nouka Boats!
      const boatOff = -(camX * 0.32) % 260;
      for (let base = boatOff - 260; base < W + 260; base += 260) {
        drawNoukaBoat(ctx, base + 40, 152, time);
        drawNoukaBoat(ctx, base + 175, 168, time + 1.5);
      }

      // Iron Ferry Deck / Ghat Pier Track
      px(ctx, 0, groundY - 12, W, 12, '#4a5a66'); // railing base
      const railOff = -(camX * 0.85) % 48;
      for (let x = railOff - 48; x < W + 48; x += 48) {
        px(ctx, x, groundY - 26, 3, 26, '#2d3a42');
        px(ctx, x, groundY - 24, 48, 2, '#7c8f9c');
      }
      px(ctx, 0, groundY, W, H - groundY, '#49545c');
      px(ctx, 0, groundY, W, 3, '#83939e');
      const deckOff = -(camX * 1.0) % 40;
      for (let x = deckOff - 40; x < W + 40; x += 40) {
        px(ctx, x, groundY + 2, 2, 42, '#323b42');
        px(ctx, x + 6, groundY + 6, 3, 3, '#6d7c87');
        px(ctx, x + 30, groundY + 6, 3, 3, '#6d7c87');
      }
    } else if (round.theme === 'highway') {
      // Dramatic Sunset Sun sinking on horizon
      px(ctx, 210, 102, 60, 44, '#ffdf73');
      px(ctx, 220, 108, 40, 32, '#fff5b8');

      // Distant Bangladeshi Brick Kilns (Eet Bhata) & rising Dhaka skyline silhouette!
      const kilnOff = -(camX * 0.18) % 260;
      for (let base = kilnOff - 260; base < W + 260; base += 260) {
        // Tall chimney
        px(ctx, base + 40, 96, 8, 66, '#4f2438');
        px(ctx, base + 34, 144, 20, 18, '#5c2a3e');
        // Animated smoke puffs!
        for (let s = 0; s < 4; s++) {
          const sx = base + 44 + s * 10 + Math.sin(time * 3 + s) * 3;
          const sy = 90 - s * 8;
          px(ctx, sx, sy, 10 + s * 2, 6, '#7a4559');
        }
        // Distant city tower silhouettes
        px(ctx, base + 140, 118, 24, 44, '#3d1c3d');
        px(ctx, base + 168, 104, 18, 58, '#4a2347');
        px(ctx, base + 190, 126, 28, 36, '#3d1c3d');
      }

      // Roadside palm silhouettes & highway billboards
      const midOff = -(camX * 0.45) % 220;
      for (let base = midOff - 220; base < W + 220; base += 220) {
        // Highway lamp post
        px(ctx, base + 30, 126, 3, 80, '#2e2236');
        px(ctx, base + 30, 126, 14, 3, '#2e2236');
        px(ctx, base + 38, 129, 6, 3, '#ffe066');
        // Roadside billboard
        px(ctx, base + 120, 144, 44, 24, '#f7c948');
        px(ctx, base + 122, 146, 40, 20, '#185442');
        px(ctx, base + 128, 152, 28, 4, '#ffe066');
        px(ctx, base + 132, 158, 20, 3, '#ffffff');
        px(ctx, base + 130, 168, 3, 38, '#362c3d');
        px(ctx, base + 152, 168, 3, 38, '#362c3d');
      }

      // Highway guardrail & shoulder
      px(ctx, 0, groundY - 18, W, 18, '#473645');
      px(ctx, 0, groundY - 10, W, 3, '#d9d0c7');
      // Smooth dark highway asphalt
      px(ctx, 0, groundY, W, H - groundY, '#2e2c36');
      px(ctx, 0, groundY, W, 2, '#ffae42'); // sunset curb highlight
      const laneOff = -(camX * 1.0) % 54;
      for (let x = laneOff - 54; x < W + 54; x += 54) {
        px(ctx, x, groundY + 14, 26, 3, '#f7e7b2');
      }
    } else {
      // ROUND 5: DHAKA NIGHT RUSH (Neon Dusk + Curzon Hall + Wet Reflections + Rain!)
      // Twinkling night stars & crescent moon
      for (let s = 0; s < 22; s++) {
        const sx = (s * 43 + 17) % W;
        const sy = (s * 29 + 9) % 72;
        if ((Math.floor(time * 4 + s) % 3) !== 0) {
          px(ctx, sx, sy, 1, 1, s % 4 === 0 ? '#ffe082' : '#d6eaff');
        }
      }
      px(ctx, 412, 26, 12, 12, '#fff0b3');
      px(ctx, 416, 24, 10, 10, round.skyTop);

      // Far Dhaka Skyline & Iconic Illuminated Curzon Hall!
      const farOff = -(camX * 0.16) % 360;
      for (let base = farOff - 360; base < W + 360; base += 360) {
        // City high-rises
        px(ctx, base + 10, 96, 34, 90, '#1d183b');
        px(ctx, base + 48, 82, 28, 104, '#241d47');
        px(ctx, base + 82, 108, 32, 78, '#1a1536');
        // Glowing building windows
        for (let wy = 92; wy < 164; wy += 9) {
          px(ctx, base + 16, wy, 4, 4, '#ffd966');
          px(ctx, base + 26, wy + 2, 4, 4, '#5ce6ff');
          px(ctx, base + 54, wy - 4, 4, 4, '#ffcf66');
          px(ctx, base + 64, wy, 4, 4, '#ff80c4');
        }
        // CURZON HALL!
        drawCurzonHall(ctx, base + 165, 114);
      }

      // Midground Old Dhaka Neon Shopfronts, Streetlights & Tangled Wires with Crows!
      const midOff = -(camX * 0.52) % 240;
      for (let base = midOff - 240; base < W + 240; base += 240) {
        // Multi-story Dhaka shop building left
        px(ctx, base + 8, 118, 64, 92, '#2a2240');
        px(ctx, base + 12, 174, 56, 32, '#1c3b47'); // open glowing shop
        px(ctx, base + 16, 182, 48, 22, '#ffcf70'); // warm shop interior
        // Neon Magenta "DHAKA" sign
        px(ctx, base + 14, 152, 44, 14, '#1b0f29');
        px(ctx, base + 15, 153, 42, 12, '#ff3399');
        px(ctx, base + 17, 155, 38, 8, '#260b29');
        px(ctx, base + 20, 157, 32, 2, '#ff80cc');
        px(ctx, base + 24, 159, 24, 2, '#5cf2ff');

        // Glowing Cyan Tea Stall / Hotel sign right
        px(ctx, base + 128, 134, 62, 76, '#23203b');
        px(ctx, base + 136, 162, 46, 12, '#0c2936');
        px(ctx, base + 137, 163, 44, 10, '#29e3ff');
        px(ctx, base + 139, 165, 40, 6, '#0e2430');
        px(ctx, base + 144, 167, 30, 2, '#fff078');
        px(ctx, base + 136, 180, 46, 26, '#ffb84d'); // warm hotel counter

        // Utility pole + warm sodium streetlight
        px(ctx, base + 96, 94, 4, 118, '#171924');
        px(ctx, base + 96, 98, 18, 3, '#171924');
        px(ctx, base + 108, 101, 7, 3, '#ffe484');
        // Warm streetlight cone
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = '#ffd166';
        ctx.beginPath();
        ctx.moveTo(base + 111, 104);
        ctx.lineTo(base + 82, 212);
        ctx.lineTo(base + 142, 212);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Sagging Dhaka overhead wires + perched pixel crows!
        for (let wx = 0; wx < 240; wx += 8) {
          const sag = Math.round(Math.sin((wx / 240) * Math.PI) * 11);
          px(ctx, base + 98 + wx, 102 + sag, 8, 1, '#0d1017');
          px(ctx, base + 98 + wx, 108 + sag, 8, 1, '#141824');
        }
        // Perched crows on wire!
        px(ctx, base + 144, 102, 5, 4, '#090b10');
        px(ctx, base + 149, 103, 2, 1, '#3b4252');
        px(ctx, base + 212, 107, 5, 4, '#090b10');
      }

      // Rain-slicked Dhaka Asphalt + Colorful Neon Puddle Reflections!
      px(ctx, 0, groundY - 12, W, 12, '#32354a'); // wet sidewalk
      px(ctx, 0, groundY, W, H - groundY, '#1c1f2e');
      px(ctx, 0, groundY, W, 2, '#5c668a');
      const refOff = -(camX * 1.0) % 120;
      for (let x = refOff - 120; x < W + 120; x += 120) {
        // Neon reflections shimmering on wet road!
        ctx.save();
        ctx.globalAlpha = 0.34;
        px(ctx, x + 14, groundY + 8, 28, 5, '#ff47b6');
        px(ctx, x + 56, groundY + 14, 34, 4, '#3bf4fb');
        px(ctx, x + 92, groundY + 6, 22, 6, '#ffb84d');
        ctx.restore();
        px(ctx, x + 4, groundY + 20, 20, 2, '#5a6380'); // dashed lane mark
      }
    }
  }

  // Foreground weather (gentle Dhaka neon rain in Round 5, golden fireflies/petals in Round 1/4)
  function drawWeather(ctx, round, time) {
    if (round.theme === 'dhaka') {
      ctx.fillStyle = 'rgba(170, 232, 255, 0.35)';
      for (let i = 0; i < 36; i++) {
        const rx = ((i * 37 - time * 210) % W + W) % W;
        const ry = ((i * 53 + time * 360) % H + H) % H;
        ctx.fillRect(rx | 0, ry | 0, 1, 7);
      }
    } else if (round.theme === 'village') {
      // Floating golden morning dust motes
      ctx.fillStyle = 'rgba(255, 245, 180, 0.45)';
      for (let i = 0; i < 14; i++) {
        const mx = ((i * 71 - time * 26) % W + W) % W;
        const my = 70 + ((i * 29 + Math.sin(time * 2 + i) * 14) % 130);
        ctx.fillRect(mx | 0, my | 0, 2, 2);
      }
    }
  }

  return { drawWorld, drawWeather };
})();

window.Backgrounds = Backgrounds;
