// Moody Earthy High-Bit Pixel Art World Renderer (640x360)
// Inspired directly by authentic rural Bangladesh village photography -> Rainy Neon Dhaka

const Backgrounds = (() => {
  const W = 640;
  const H = 360;

  const px = (ctx, x, y, w, h, c) => {
    ctx.fillStyle = c;
    ctx.fillRect(x | 0, y | 0, w | 0, h | 0);
  };

  function hexToRgb(hex) {
    const n = parseInt(hex.slice(1), 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  function drawSkyGradient(ctx, top, mid, bot, groundY) {
    const bands = 34;
    const bandH = Math.ceil(groundY / bands);
    const c1 = hexToRgb(top);
    const c2 = hexToRgb(mid);
    const c3 = hexToRgb(bot);

    for (let i = 0; i < bands; i++) {
      const t = i / (bands - 1);
      let r, g, b;
      if (t < 0.52) {
        const u = t / 0.52;
        r = c1[0] + (c2[0] - c1[0]) * u;
        g = c1[1] + (c2[1] - c1[1]) * u;
        b = c1[2] + (c2[2] - c1[2]) * u;
      } else {
        const u = (t - 0.52) / 0.48;
        r = c2[0] + (c3[0] - c2[0]) * u;
        g = c2[1] + (c3[1] - c2[1]) * u;
        b = c2[2] + (c3[2] - c2[2]) * u;
      }
      px(ctx, 0, i * bandH, W, bandH + 1, `rgb(${r | 0},${g | 0},${b | 0})`);
    }
  }

  function drawSoftCloud(ctx, x, y, w, cTop, cMid, cBot) {
    px(ctx, x + 10, y, w - 20, 4, cTop);
    px(ctx, x + 4, y + 3, w - 8, 5, cMid);
    px(ctx, x, y + 6, w, 5, cMid);
    px(ctx, x + 3, y + 10, w - 6, 3, cBot);
  }

  // Iconic Bangladesh Taal (Palmyra Palm) with whitewashed trunk & red-yellow stripes! (Ref photo 4)
  function drawTaalPalm(ctx, x, baseY, h, sway, paintedBase = true) {
    for (let i = 0; i < h; i += 4) {
      const bend = Math.round(Math.sin((i / h) * 1.15) * 4 + (i / h) * sway);
      let col = (i % 8 === 0) ? '#3f3830' : '#574e42';
      let hi = '#6e6454';
      if (paintedBase && i < 24) {
        col = '#dedad0'; // iconic Bangladesh whitewashed lower trunk!
        hi = '#f2efe6';
        if (i >= 16 && i < 20) { col = '#b8372e'; hi = '#d64b3e'; } // red stripe!
        if (i >= 12 && i < 16) { col = '#d99e2b'; hi = '#f0bc4d'; } // yellow stripe!
      }
      const thick = i < 18 ? 7 : 5;
      px(ctx, x + bend, baseY - i - 4, thick, 4, col);
      px(ctx, x + bend + 1, baseY - i - 4, 2, 4, hi);
    }
    const tx = x + Math.round(Math.sin(1.15) * 4 + sway);
    const ty = baseY - h;
    // Dense fan-shaped Palmyra palm crown (darker earthy mossy greens)
    px(ctx, tx - 18, ty - 10, 40, 14, '#1c3b23');
    px(ctx, tx - 22, ty - 4, 48, 9, '#234a2b');
    px(ctx, tx - 14, ty - 16, 32, 9, '#2f5e34');
    px(ctx, tx - 8, ty - 18, 18, 5, '#467d43'); // sunlit crown rim
    // Drooping fan tips
    px(ctx, tx - 24, ty + 3, 8, 6, '#18331e');
    px(ctx, tx + 20, ty + 3, 8, 6, '#18331e');
    px(ctx, tx - 10, ty + 4, 6, 5, '#152b1a');
    px(ctx, tx + 8, ty + 4, 6, 5, '#152b1a');
  }

  // Lush Banana Plant Cluster (Kola Gach — Ref photos 2 & 6)
  function drawBananaCluster(ctx, x, baseY) {
    // Stems
    px(ctx, x + 8, baseY - 22, 4, 22, '#3d5e29');
    px(ctx, x + 16, baseY - 18, 4, 18, '#2e4a1f');
    // Broad drooping split banana leaves
    px(ctx, x - 8, baseY - 26, 20, 6, '#4b7a2c');
    px(ctx, x - 12, baseY - 21, 10, 5, '#355c20');
    px(ctx, x + 10, baseY - 28, 22, 6, '#5c8f34');
    px(ctx, x + 24, baseY - 23, 10, 5, '#3b6624');
    px(ctx, x - 2, baseY - 34, 14, 6, '#6da33e');
    px(ctx, x + 12, baseY - 33, 14, 5, '#598c32');
  }

  // Woven Bamboo Chatai Hut with Ribbed Rusted Corrugated Tin Roof + Laundry Line (Ref photo 3!)
  function drawChataiTinHut(ctx, x, baseY, time, wallStyle = 'bamboo') {
    const w = 78;
    const h = 44;
    const y = baseY - h;

    // Raised mud/cement plinth
    px(ctx, x - 3, baseY - 5, w + 6, 5, '#6b5c4d');
    px(ctx, x - 3, baseY - 5, w + 6, 2, '#917f6c');

    // Walls by authentic village style!
    if (wallStyle === 'bamboo') {
      // Woven crisscross bamboo mat (chatai/tarja)
      px(ctx, x + 4, y + 14, w - 8, 25, '#8a6b48');
      for (let by = y + 15; by < baseY - 6; by += 4) {
        for (let bx = x + 5; bx < x + w - 6; bx += 6) {
          const shift = ((by - y) / 4) % 2 === 0 ? 0 : 3;
          px(ctx, bx + shift, by, 3, 2, '#a8875e');
          px(ctx, bx + ((shift + 3) % 6), by + 2, 3, 2, '#694e32');
        }
      }
      // Vertical bamboo corner posts
      px(ctx, x + 4, y + 14, 3, 25, '#543c24');
      px(ctx, x + w - 7, y + 14, 3, 25, '#543c24');
    } else if (wallStyle === 'teal_red') {
      // Painted teal & crimson tin-er ghor (Ref photo 2!)
      px(ctx, x + 4, y + 14, w - 8, 25, '#1e6e68');
      for (let bx = x + 6; bx < x + w - 6; bx += 4) {
        px(ctx, bx, y + 14, 1, 25, '#134d49'); // corrugated ribs
      }
      // Crimson wooden door & horizontal red trim
      px(ctx, x + 4, y + 14, w - 8, 3, '#a8332a');
      px(ctx, x + 4, baseY - 9, w - 8, 4, '#a8332a');
      px(ctx, x + 32, y + 19, 12, 20, '#b8372e');
      px(ctx, x + 13, y + 20, 10, 10, '#192926'); // window
      px(ctx, x + 54, y + 20, 10, 10, '#192926');
    } else {
      // Cobalt-blue corrugated tin house (Ref photo 6!)
      px(ctx, x + 4, y + 14, w - 8, 25, '#1f5b8f');
      for (let bx = x + 6; bx < x + w - 6; bx += 4) {
        px(ctx, bx, y + 14, 1, 25, '#143f66');
      }
      px(ctx, x + 16, y + 20, 11, 10, '#101f2b');
      px(ctx, x + 46, y + 19, 12, 20, '#1c1512');
    }

    // Dark under-eave shadow
    px(ctx, x + 2, y + 14, w - 4, 3, 'rgba(12, 16, 14, 0.55)');

    // Ribbed Weathered Silver-Grey Corrugated Tin Roof with rust patches!
    px(ctx, x - 4, y + 9, w + 8, 6, '#697478');
    px(ctx, x + 2, y + 3, w - 4, 7, '#849094');
    px(ctx, x + 10, y - 1, w - 20, 5, '#9eaab0');
    // Corrugation vertical ridges & warm earthy rust streaks
    for (let rx = x; rx < x + w; rx += 4) {
      px(ctx, rx, y + 4, 1, 10, '#4f585c');
    }
    px(ctx, x + 18, y + 5, 11, 6, '#7a5238'); // rust patina
    px(ctx, x + 52, y + 7, 14, 5, '#6e4931');
    // Ridge beam
    px(ctx, x + 10, y - 2, w - 20, 2, '#bcc7cc');

    // Warm glowing indoor window light (moody cozy touch!)
    if (wallStyle === 'bamboo') {
      px(ctx, x + 24, y + 21, 11, 18, '#261b12');
      px(ctx, x + 48, y + 21, 10, 9, '#332417');
      px(ctx, x + 50, y + 23, 6, 5, '#e8a848'); // warm kerosene glint inside
    }

    // Hanging village laundry line beside the hut (Ref photo 3!)
    const sway = Math.round(Math.sin(time * 3.5 + x * 0.04) * 1.2);
    px(ctx, x + w + 2, baseY - 22, 3, 22, '#5c432c'); // timber post
    px(ctx, x + w - 28, baseY - 19, 32, 1, '#362a20'); // sagging rope
    px(ctx, x + w - 24 + sway, baseY - 18, 6, 8, '#c93832'); // red cloth
    px(ctx, x + w - 16 + sway, baseY - 18, 6, 9, '#2b6cb0'); // blue cloth
    px(ctx, x + w - 8 + sway, baseY - 18, 5, 7, '#e6b83e');  // ochre cloth
  }

  // Iconic Domed Golden Haystack (Khorer Gada) inside Woven Bamboo Fence (Ref photo 2!)
  function drawKhorerGada(ctx, x, baseY) {
    // Domed golden straw stack
    px(ctx, x + 14, baseY - 36, 16, 6, '#cfa144');
    px(ctx, x + 8, baseY - 30, 28, 10, '#bd8b33');
    px(ctx, x + 4, baseY - 20, 36, 16, '#9c6f25');
    // Sunlit warm left rim + straw texture lines
    px(ctx, x + 10, baseY - 29, 8, 14, '#e3b859');
    px(ctx, x + 16, baseY - 39, 6, 4, '#e8c468'); // tip
    for (let sy = baseY - 26; sy < baseY - 8; sy += 4) {
      px(ctx, x + 14, sy, 14, 1, '#785219');
    }
    // Woven bamboo fence (bera) in front
    px(ctx, x, baseY - 11, 44, 11, '#785b3a');
    for (let fx = x + 2; fx < x + 42; fx += 4) {
      px(ctx, fx, baseY - 12, 2, 12, '#9c7b52');
    }
    px(ctx, x, baseY - 8, 44, 1, '#543d25');
    px(ctx, x, baseY - 4, 44, 1, '#543d25');
  }

  // Cozy Moody Bamboo Cha-er Dokan with glowing lantern & steam
  function drawChaStall(ctx, x, baseY, time) {
    const y = baseY - 44;
    px(ctx, x + 3, y + 10, 3, 34, '#4f3620');
    px(ctx, x + 54, y + 10, 3, 34, '#4f3620');
    // Corrugated tin sloped roof
    px(ctx, x - 3, y + 5, 66, 7, '#5c6669');
    px(ctx, x, y + 2, 60, 4, '#7d8a8f');
    px(ctx, x + 22, y + 4, 14, 5, '#6e472f'); // rust patch
    // Shadowy interior
    px(ctx, x + 6, y + 12, 48, 32, '#241a12');
    // Hanging tea/shampoo sachets
    for (let i = 0; i < 5; i++) {
      px(ctx, x + 32 + i * 4, y + 14, 2, 7, i % 2 === 0 ? '#c73e34' : '#3ea35f');
    }
    // Warm flickering oil lantern + moody radial glow!
    const flicker = Math.sin(time * 14) * 0.05;
    ctx.save();
    ctx.globalAlpha = 0.22 + flicker;
    px(ctx, x + 5, y + 10, 24, 24, '#ffae38');
    ctx.globalAlpha = 0.45 + flicker;
    px(ctx, x + 11, y + 15, 12, 12, '#ffd666');
    ctx.restore();
    px(ctx, x + 15, y + 17, 4, 6, '#fff2a6');
    // Counter & steaming kettle
    px(ctx, x + 5, y + 28, 50, 16, '#6e4726');
    px(ctx, x + 5, y + 28, 50, 3, '#a37141');
    px(ctx, x + 40, y + 23, 8, 5, '#9eaab0');
    px(ctx, x + 43, y + 17 - (Math.floor(time * 6) % 4), 2, 5, 'rgba(255,248,230,0.7)');
  }

  // Arching Gnarled Koroi / Rain-Tree Canopy Trunk (Ref photo 5!)
  function drawRainTreeArch(ctx, x, baseY) {
    // Leaning dark mossy trunk
    for (let i = 0; i < 126; i += 6) {
      const lean = Math.round(i * 0.16);
      px(ctx, x + lean, baseY - i - 6, 13 - Math.floor(i / 28), 7, '#29221b');
      px(ctx, x + lean + 2, baseY - i - 6, 3, 7, '#3d3428');
      if (i % 18 === 0) px(ctx, x + lean + 5, baseY - i - 4, 2, 4, '#364d2a'); // moss
    }
    // Sweeping overhead branch canopy reaching across top of screen!
    const topX = x + 18;
    const topY = baseY - 134;
    px(ctx, topX - 18, topY - 12, 136, 22, '#1d331f');
    px(ctx, topX - 6, topY - 22, 118, 18, '#284528');
    px(ctx, topX + 12, topY - 8, 96, 14, '#355930');
    px(ctx, topX + 26, topY - 18, 66, 8, '#4c753d'); // dappled top leaves
  }

  // Moored wooden Nouka boat (Ref photo 2 & Round 3)
  function drawNoukaBoat(ctx, x, y, time, withSail = false) {
    const bob = Math.round(Math.sin(time * 2.8 + x * 0.05) * 1.4);
    const by = y + bob;
    px(ctx, x + 4, by + 13, 38, 6, '#362316');
    px(ctx, x, by + 11, 46, 3, '#573a24');
    px(ctx, x + 6, by + 12, 34, 1, '#85603f');
    if (withSail) {
      px(ctx, x + 10, by + 7, 14, 5, '#8c6239'); // bamboo chhoi canopy
      px(ctx, x + 26, by - 14, 2, 25, '#47311e');
      px(ctx, x + 14, by - 11, 14, 16, '#dfd4b8');
      px(ctx, x + 17, by - 8, 8, 5, '#a83c32'); // earthy terracotta sail patch
    }
    px(ctx, x + 5, by + 19, 36, 2, 'rgba(210, 232, 226, 0.5)');
  }

  // Iconic Red-Brick Curzon Hall (Dhaka — Round 5)
  function drawCurzonHall(ctx, x, y) {
    px(ctx, x + 14, y + 30, 140, 66, '#5c1f24');
    px(ctx, x + 17, y + 33, 134, 60, '#782a2f');
    // Central grand Mughal dome
    px(ctx, x + 64, y + 10, 40, 22, '#692328');
    px(ctx, x + 71, y + 2, 26, 10, '#853036');
    px(ctx, x + 83, y - 7, 2, 10, '#e8b552');
    // Side domes
    px(ctx, x + 24, y + 18, 22, 14, '#692328');
    px(ctx, x + 29, y + 12, 12, 7, '#853036');
    px(ctx, x + 122, y + 18, 22, 14, '#692328');
    px(ctx, x + 127, y + 12, 12, 7, '#853036');
    // Warm amber lit arched windows
    for (let wx = 24; wx <= 136; wx += 16) {
      px(ctx, x + wx, y + 42, 8, 15, '#f2b857');
      px(ctx, x + wx + 1, y + 40, 6, 3, '#f2b857');
      px(ctx, x + wx, y + 66, 8, 16, '#d98a36');
    }
    px(ctx, x + 12, y + 30, 144, 2, '#e8b552');
  }

  function drawWorld(ctx, round, camX, time, groundY) {
    // 1. Moody Atmospheric Sky
    drawSkyGradient(ctx, round.skyTop, round.skyMid, round.skyBot, groundY);

    if (round.theme === 'village') {
      // Soft Misty Veiled Morning Sun (earthy warm glow)
      ctx.save();
      ctx.globalAlpha = 0.16;
      px(ctx, 250, 56, 118, 118, '#f5e2ad');
      ctx.globalAlpha = 0.35;
      px(ctx, 274, 80, 70, 70, '#faeec8');
      ctx.globalAlpha = 0.8;
      px(ctx, 288, 94, 42, 42, '#fff8de');
      ctx.restore();

      // Soft hazy dawn clouds
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 195 - camX * 0.05) % (W + 120) + W + 120) % (W + 120) - 80;
        drawSoftCloud(ctx, cx, 36 + (i % 2) * 20, 74 + (i % 2) * 22, '#f2ebd4', '#d9d2ba', '#b8b8a4');
      }

      // Layer 1 (0.12x): Distant Misty Jungle Canopy & Betel-Nut Palms
      const farOff = -(camX * 0.12) % 120;
      for (let x = farOff - 120; x < W + 120; x += 60) {
        px(ctx, x, 168, 62, 54, '#5a735e');
        px(ctx, x + 10, 156, 38, 18, '#658068');
        // Slender distant supari (betel nut) silhouettes
        px(ctx, x + 22, 136, 2, 26, '#566e5a');
        px(ctx, x + 17, 134, 12, 5, '#566e5a');
      }
      // Morning river mist veil over far treeline!
      px(ctx, 0, 178, W, 30, 'rgba(222, 218, 192, 0.36)');

      // Layer 2 (0.26x): Alternating Lush Rice Paddies & Calm Roadside Pukur Pond! (Ref photos 2, 4, 5)
      const fieldOff = -(camX * 0.26) % 420;
      for (let base = fieldOff - 420; base < W + 420; base += 420) {
        // Left half: Rich emerald-olive rice paddy field
        px(ctx, base, 198, 250, 56, '#487330');
        px(ctx, base, 212, 250, 42, '#3b6127');
        for (let rx = 0; rx < 250; rx += 32) {
          px(ctx, base + rx, 198, 2, 56, '#2d4d1d'); // paddy bunds
          px(ctx, base + rx + 8, 206 + (rx % 12), 14, 2, '#6c9c43'); // breeze glint
        }
        // Right half: Calm reflective village Pukur (pond) with moored Nouka!
        px(ctx, base + 250, 198, 170, 56, '#465e54');
        px(ctx, base + 252, 204, 166, 44, '#546e63');
        // Sky reflection streaks on still pond water
        for (let wy = 208; wy < 242; wy += 8) {
          px(ctx, base + 266 + ((wy * 7) % 40), wy, 28, 2, 'rgba(226, 220, 188, 0.35)');
        }
        drawNoukaBoat(ctx, base + 318, 212, time, false);
        // Grassy pond embankment
        px(ctx, base + 246, 196, 10, 58, '#385726');
        px(ctx, base + 414, 196, 10, 58, '#385726');
      }

      // Layer 3 (0.50x): Authentic Village Architecture (Ref photos 2, 3, 6!)
      const midOff = -(camX * 0.50) % 520;
      for (let base = midOff - 520; base < W + 520; base += 520) {
        drawBananaCluster(ctx, base + 14, 258);
        drawChataiTinHut(ctx, base + 34, 258, time, 'bamboo');
        drawKhorerGada(ctx, base + 148, 258);
        drawChataiTinHut(ctx, base + 214, 258, time, 'teal_red');
        drawBananaCluster(ctx, base + 312, 258);
        drawChaStall(ctx, base + 342, 258, time);
        drawChataiTinHut(ctx, base + 422, 258, time, 'blue');
      }

      // Lush earthy grass embankment behind the road
      px(ctx, 0, groundY - 40, W, 40, '#2c4a21');
      px(ctx, 0, groundY - 22, W, 22, '#223b1a');

      // Layer 4 (0.78x): Painted Taal Palms, Arching Koroi Rain Trees, Guard Posts & Yellow Milestone! (Ref photos 4 & 5!)
      const nearOff = -(camX * 0.78) % 440;
      const sway = Math.sin(time * 2.0) * 2.2;
      for (let base = nearOff - 440; base < W + 440; base += 440) {
        // Painted-trunk Taal palms!
        drawTaalPalm(ctx, base + 24, groundY - 6, 134, sway, true);
        drawTaalPalm(ctx, base + 116, groundY - 6, 122, -sway * 0.8, true);

        // Red-and-white roadside concrete guard posts (Ref photo 5!)
        for (let gp = 0; gp < 4; gp++) {
          const gx = base + 166 + gp * 16;
          px(ctx, gx, groundY - 18, 5, 14, '#dcd8ce');
          px(ctx, gx, groundY - 16, 5, 3, '#b8372e');
          px(ctx, gx, groundY - 10, 5, 3, '#b8372e');
        }

        // Arching Koroi Rain-Tree Canopy Tunnel! (Ref photo 5!)
        drawRainTreeArch(ctx, base + 258, groundY - 4);

        // Iconic Yellow Kilometer Milestone with Crimson Border! (Ref photo 5!)
        px(ctx, base + 362, groundY - 22, 16, 18, '#a8332a');
        px(ctx, base + 364, groundY - 20, 12, 15, '#e0a92b');
        px(ctx, base + 366, groundY - 15, 8, 2, '#4a2b10');
        px(ctx, base + 368, groundY - 11, 5, 2, '#4a2b10');
      }

      // Layer 5 (1.0x): Textured Earthy Clay-Ochre Village Road with Dappled Tree Shadows
      px(ctx, 0, groundY, W, H - groundY, '#8c6947');
      px(ctx, 0, groundY, W, 3, '#b89468'); // sandy bright edge
      px(ctx, 0, groundY + 28, W, H - groundY - 28, '#664a30');
      const roadOff = -(camX * 1.0) % 64;
      for (let x = roadOff - 64; x < W + 64; x += 64) {
        // Tire ruts & pebbles
        px(ctx, x, groundY + 10, 22, 2, '#735336');
        px(ctx, x + 30, groundY + 19, 14, 2, '#a37e58');
        px(ctx, x + 48, groundY + 7, 4, 2, '#573d26');
        // Dappled dark leaf shadows cast across the road!
        ctx.fillStyle = 'rgba(22, 32, 20, 0.22)';
        ctx.fillRect((x + 12) | 0, groundY + 3, 24, 12);
        // Grass tufts along verge
        px(ctx, x + 6, groundY - 5, 6, 5, '#3b6627');
        px(ctx, x + 36, groundY - 4, 4, 4, '#4d7d32');
      }
    } else if (round.theme === 'bazar') {
      // Humid Sun-Dappled Haat Bazar
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 190 - camX * 0.07) % (W + 100) + W + 100) % (W + 100) - 60;
        drawSoftCloud(ctx, cx, 30 + (i % 2) * 18, 70, '#f2ead0', '#d6cca8', '#b5ae92');
      }
      // Misty distant banyan & bamboo skyline
      const farOff = -(camX * 0.16) % 120;
      for (let x = farOff - 120; x < W + 120; x += 60) {
        px(ctx, x, 148, 62, 74, '#3a5741');
        px(ctx, x + 12, 134, 38, 20, '#496b4d');
      }
      px(ctx, 0, 174, W, 24, 'rgba(218, 200, 158, 0.28)');

      // Earthy Colorful Village Market Shops with Tin Roofs, Saris & Warm Lanterns
      const shopOff = -(camX * 0.54) % 320;
      const awCols = ['#b83d35', '#246d78', '#cf932d', '#7d345c'];
      for (let base = shopOff - 320; base < W + 320; base += 320) {
        for (let s = 0; s < 4; s++) {
          const sx = base + s * 80;
          px(ctx, sx + 2, 172, 74, 96, '#8f795e');
          px(ctx, sx + 5, 198, 68, 66, '#2b2018'); // shadowy shop interior
          // Corrugated tin roof
          px(ctx, sx, 162, 78, 12, '#647073');
          for (let r = sx + 2; r < sx + 76; r += 5) px(ctx, r, 162, 1, 12, '#495254');
          // Striped fabric awning
          for (let a = 0; a < 72; a += 8) {
            px(ctx, sx + 3 + a, 188, 8, 13, (a / 8) % 2 === 0 ? awCols[s] : '#ebe0c3');
          }
          // Warm interior hanging bulb glow
          ctx.fillStyle = 'rgba(255, 194, 84, 0.25)';
          ctx.fillRect((sx + 22) | 0, 204, 32, 26);
          px(ctx, sx + 36, 204, 4, 4, '#ffe89e');
          // Fruit & spice baskets
          px(ctx, sx + 10, 238, 16, 14, '#d97b29');
          px(ctx, sx + 30, 234, 16, 18, '#5f8c35');
          px(ctx, sx + 50, 240, 14, 12, '#b83e32');
        }
        // Overhead festive bunting & wires
        px(ctx, base, 142, 320, 1, '#30241b');
        for (let f = 0; f < 320; f += 20) {
          px(ctx, base + f, 143, 10, 6, awCols[(f / 20) % awCols.length]);
        }
      }

      // Worn brick & clay bazaar road
      px(ctx, 0, groundY - 30, W, 30, '#6e5c4a');
      px(ctx, 0, groundY, W, H - groundY, '#594d42');
      px(ctx, 0, groundY, W, 3, '#8f7d6a');
      const rOff = -(camX * 1.0) % 44;
      for (let x = rOff - 44; x < W + 44; x += 44) {
        px(ctx, x, groundY + 10, 18, 4, '#473d34');
        px(ctx, x + 22, groundY + 24, 16, 4, '#473d34');
      }
    } else if (round.theme === 'river') {
      // Moody Silver-Teal Meghna River Ghat
      ctx.fillStyle = 'rgba(245, 240, 214, 0.55)';
      ctx.fillRect(496, 38, 34, 34);
      for (let i = 0; i < 4; i++) {
        const cx = ((i * 195 - camX * 0.06) % (W + 120) + W + 120) % (W + 120) - 70;
        drawSoftCloud(ctx, cx, 28 + (i % 2) * 18, 78, '#e3ebe6', '#b8cbc9', '#92adae');
      }
      // River gulls
      for (let g = 0; g < 3; g++) {
        const gx = ((g * 220 - camX * 0.22 + time * 20) % (W + 50) + W + 50) % (W + 50) - 25;
        const gy = 70 + g * 16 + Math.sin(time * 4.5 + g) * 5;
        const flap = Math.floor(time * 7 + g) % 2;
        px(ctx, gx, gy + flap, 5, 1, '#e8f0ed');
        px(ctx, gx + 5, gy + 1, 3, 1, '#b8ccc8');
        px(ctx, gx + 8, gy + flap, 5, 1, '#e8f0ed');
      }

      // Misty far char (sandbar) & river treeline
      px(ctx, 0, 162, W, 16, '#567367');
      const bankOff = -(camX * 0.09) % 110;
      for (let x = bankOff - 110; x < W + 110; x += 55) {
        px(ctx, x + 8, 152, 30, 12, '#476359');
      }
      px(ctx, 0, 166, W, 18, 'rgba(186, 208, 206, 0.38)');

      // Vast moody teal-slate Meghna River!
      px(ctx, 0, 178, W, 102, '#285c70');
      px(ctx, 0, 212, W, 68, '#1d495c');
      const waveOff = -(camX * 0.34 + time * 26) % 56;
      for (let y = 186; y < 272; y += 12) {
        for (let x = waveOff - 56; x < W + 56; x += 56) {
          px(ctx, x + (y % 23), y, 16, 2, 'rgba(182, 224, 226, 0.45)');
        }
      }

      // Traditional Sailing Bangladeshi Nouka Boats!
      const boatOff = -(camX * 0.3) % 340;
      for (let base = boatOff - 340; base < W + 340; base += 340) {
        drawNoukaBoat(ctx, base + 48, 198, time, true);
        drawNoukaBoat(ctx, base + 225, 222, time + 1.4, true);
      }

      // Weathered Rusted Iron Ferry Deck / Pier
      px(ctx, 0, groundY - 16, W, 16, '#39464d');
      const railOff = -(camX * 0.85) % 64;
      for (let x = railOff - 64; x < W + 64; x += 64) {
        px(ctx, x, groundY - 34, 4, 34, '#242e33');
        px(ctx, x, groundY - 32, 64, 3, '#63757d');
      }
      px(ctx, 0, groundY, W, H - groundY, '#3a4347');
      px(ctx, 0, groundY, W, 3, '#728087');
      const deckOff = -(camX * 1.0) % 52;
      for (let x = deckOff - 52; x < W + 52; x += 52) {
        px(ctx, x, groundY + 2, 2, 58, '#262d30');
        px(ctx, x + 8, groundY + 8, 4, 4, '#5e6b70');
        px(ctx, x + 36, groundY + 12, 12, 6, '#5c3d29'); // iron rust patch
      }
    } else if (round.theme === 'highway') {
      // Smoky Amber-Crimson Sunset Sun
      ctx.save();
      ctx.globalAlpha = 0.25;
      px(ctx, 250, 108, 128, 84, '#f09443');
      ctx.globalAlpha = 0.9;
      px(ctx, 280, 132, 68, 52, '#f5c76b');
      ctx.restore();

      // Brick Kilns (Eet Bhata) & Smoky Dhaka Horizon
      const kilnOff = -(camX * 0.16) % 340;
      for (let base = kilnOff - 340; base < W + 340; base += 340) {
        px(ctx, base + 54, 122, 11, 92, '#3d1c26');
        px(ctx, base + 44, 188, 30, 26, '#4a222c');
        for (let s = 0; s < 5; s++) {
          const sx = base + 60 + s * 14 + Math.sin(time * 2.5 + s) * 4;
          const sy = 114 - s * 11;
          px(ctx, sx, sy, 14 + s * 3, 8, 'rgba(92, 52, 60, 0.65)');
        }
        px(ctx, base + 190, 152, 32, 62, '#2d1829');
        px(ctx, base + 228, 134, 24, 80, '#381e30');
        px(ctx, base + 258, 162, 38, 52, '#2d1829');
      }

      // Highway Lamps, Distant Trees & Billboards
      const midOff = -(camX * 0.46) % 290;
      for (let base = midOff - 290; base < W + 290; base += 290) {
        px(ctx, base + 40, 164, 4, 112, '#241a24');
        px(ctx, base + 40, 164, 18, 4, '#241a24');
        px(ctx, base + 50, 168, 8, 4, '#ffd369');
        // Warm glow cone
        ctx.fillStyle = 'rgba(255, 190, 82, 0.12)';
        ctx.fillRect((base + 34) | 0, 172, 40, 102);

        px(ctx, base + 158, 186, 60, 32, '#e8b552');
        px(ctx, base + 161, 189, 54, 26, '#1a4236');
        px(ctx, base + 169, 197, 38, 5, '#f2ca6b');
        px(ctx, base + 174, 205, 28, 3, '#ded7c5');
        px(ctx, base + 172, 218, 4, 56, '#2b222b');
        px(ctx, base + 200, 218, 4, 56, '#2b222b');
      }

      // Guardrail & Dark Smoky Asphalt
      px(ctx, 0, groundY - 24, W, 24, '#382a30');
      px(ctx, 0, groundY - 14, W, 4, '#c7b8a8');
      px(ctx, 0, groundY, W, H - groundY, '#262329');
      px(ctx, 0, groundY, W, 2, '#d98a45');
      const laneOff = -(camX * 1.0) % 72;
      for (let x = laneOff - 72; x < W + 72; x += 72) {
        px(ctx, x, groundY + 18, 34, 4, '#e6cfa1');
      }
    } else {
      // ROUND 5: DHAKA NIGHT RUSH (Moody Rain-Soaked Neon & Warm Sodium Noir!)
      for (let s = 0; s < 28; s++) {
        const sx = (s * 57 + 23) % W;
        const sy = (s * 37 + 12) % 95;
        if ((Math.floor(time * 3 + s) % 4) !== 0) {
          px(ctx, sx, sy, 2, 2, s % 4 === 0 ? '#f5d27a' : '#b8d0e8');
        }
      }
      px(ctx, 548, 34, 16, 16, '#f5e1a4');
      px(ctx, 553, 31, 14, 14, round.skyTop);

      // Far Dhaka Skyline & Iconic Warm-Lit Curzon Hall!
      const farOff = -(camX * 0.16) % 480;
      for (let base = farOff - 480; base < W + 480; base += 480) {
        px(ctx, base + 14, 128, 46, 124, '#18152e');
        px(ctx, base + 66, 108, 38, 144, '#1f1a38');
        px(ctx, base + 112, 142, 44, 110, '#161329');
        for (let wy = 122; wy < 220; wy += 12) {
          px(ctx, base + 22, wy, 5, 5, '#e8be5a');
          px(ctx, base + 36, wy + 2, 5, 5, '#4fc9de');
          px(ctx, base + 74, wy - 4, 5, 5, '#f2b857');
          px(ctx, base + 88, wy, 5, 5, '#d95b96');
        }
        drawCurzonHall(ctx, base + 220, 152);
      }

      // Midground Old Dhaka Neon Shopfronts, Warm Sodium Lamps & Tangled Wires with Crows!
      const midOff = -(camX * 0.52) % 320;
      for (let base = midOff - 320; base < W + 320; base += 320) {
        // Multi-story Dhaka building left
        px(ctx, base + 10, 156, 86, 124, '#221d33');
        px(ctx, base + 16, 232, 74, 44, '#162d36');
        px(ctx, base + 22, 242, 62, 30, '#e8a848'); // warm lit tea stall interior
        // Neon Magenta Sign
        px(ctx, base + 18, 202, 58, 18, '#170c24');
        px(ctx, base + 20, 204, 54, 14, '#e03c8a');
        px(ctx, base + 22, 206, 50, 10, '#210d26');
        px(ctx, base + 27, 209, 40, 2, '#ff85c0');
        px(ctx, base + 32, 212, 30, 2, '#5ce6f2');

        // Cyan Hotel / Shop right
        px(ctx, base + 172, 178, 82, 102, '#1d1b30');
        px(ctx, base + 182, 216, 62, 16, '#0d222e');
        px(ctx, base + 184, 218, 58, 12, '#2ec4db');
        px(ctx, base + 186, 220, 54, 8, '#0f1f2b');
        px(ctx, base + 194, 223, 38, 2, '#f2d974');
        px(ctx, base + 182, 240, 62, 36, '#d9933b');

        // Utility pole + warm sodium streetlight cone
        px(ctx, base + 128, 126, 5, 156, '#131520');
        px(ctx, base + 128, 130, 24, 4, '#131520');
        px(ctx, base + 144, 134, 9, 4, '#ffe17d');
        ctx.save();
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = '#f2be5c';
        ctx.beginPath();
        ctx.moveTo(base + 148, 138);
        ctx.lineTo(base + 106, 282);
        ctx.lineTo(base + 190, 282);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        // Tangled Dhaka overhead wires + perched pixel crows!
        for (let wx = 0; wx < 320; wx += 10) {
          const sag = Math.round(Math.sin((wx / 320) * Math.PI) * 14);
          px(ctx, base + 130 + wx, 136 + sag, 10, 1, '#0b0d14');
          px(ctx, base + 130 + wx, 144 + sag, 10, 1, '#121622');
        }
        px(ctx, base + 192, 136, 7, 5, '#08090e');
        px(ctx, base + 199, 137, 2, 2, '#3a4152');
        px(ctx, base + 284, 143, 7, 5, '#08090e');
      }

      // Rain-slicked Dhaka Asphalt + Shimmering Neon Reflections!
      px(ctx, 0, groundY - 16, W, 16, '#282b3b');
      px(ctx, 0, groundY, W, H - groundY, '#171924');
      px(ctx, 0, groundY, W, 2, '#4c5470');
      const refOff = -(camX * 1.0) % 160;
      for (let x = refOff - 160; x < W + 160; x += 160) {
        ctx.save();
        ctx.globalAlpha = 0.30;
        px(ctx, x + 18, groundY + 10, 38, 6, '#e03c8a');
        px(ctx, x + 76, groundY + 18, 46, 5, '#2ec4db');
        px(ctx, x + 124, groundY + 8, 28, 7, '#e8a848');
        ctx.restore();
        px(ctx, x + 6, groundY + 28, 26, 3, '#4c536b');
      }
    }

    // Soft Feathering Atmospheric Haze Band along the horizon (no hard stripe edge!)
    if (round.hazeColor) {
      const hz = ctx.createLinearGradient(0, groundY - 126, 0, groundY - 22);
      hz.addColorStop(0, 'rgba(0,0,0,0)');
      hz.addColorStop(0.45, round.hazeColor);
      hz.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = hz;
      ctx.fillRect(0, groundY - 126, W, 104);
    }
  }

  // Cinematic Foreground Depth Silhouettes & Moody Atmospheric Lighting (Drawn AFTER sprites!)
  function drawAtmosphere(ctx, round, camX, time) {
    // 1. Volumetric Diagonal Sunbeams / God-Rays (Village & Haat Bazar!)
    if (round.theme === 'village' || round.theme === 'bazar') {
      ctx.save();
      ctx.fillStyle = round.theme === 'village'
        ? 'rgba(255, 240, 190, 0.075)'
        : 'rgba(255, 224, 156, 0.065)';
      const rayOff = -(camX * 0.22) % 240;
      for (let rx = rayOff - 120; rx < W + 160; rx += 240) {
        ctx.beginPath();
        ctx.moveTo(rx + 60, 0);
        ctx.lineTo(rx + 125, 0);
        ctx.lineTo(rx + 25, H);
        ctx.lineTo(rx - 40, H);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // 2. Foreground Fast-Parallax Edge Silhouettes (1.38x) strictly along bottom verge so top HUD stays 100% clear!
    if (round.theme === 'village') {
      const fgOff = -(camX * 1.38) % 480;
      for (let x = fgOff - 100; x < W + 160; x += 480) {
        px(ctx, x + 220, H - 18, 44, 18, '#132114');
        px(ctx, x + 230, H - 25, 24, 9, '#1c331d');
      }
    }

    // 3. Weather Particles (Monsoon Rain in Dhaka, Golden Morning Mist Motes in Village, Sparks in Dusk)
    if (round.theme === 'dhaka') {
      ctx.fillStyle = 'rgba(175, 224, 245, 0.34)';
      for (let i = 0; i < 48; i++) {
        const rx = ((i * 41 - time * 260) % W + W) % W;
        const ry = ((i * 59 + time * 440) % H + H) % H;
        ctx.fillRect(rx | 0, ry | 0, 1, 9);
      }
    } else if (round.theme === 'village' || round.theme === 'bazar') {
      ctx.fillStyle = 'rgba(255, 242, 196, 0.45)';
      for (let i = 0; i < 20; i++) {
        const mx = ((i * 83 - time * 28) % W + W) % W;
        const my = 72 + ((i * 37 + Math.sin(time * 2 + i) * 16) % 190);
        ctx.fillRect(mx | 0, my | 0, 2, 2);
      }
    } else if (round.theme === 'highway') {
      ctx.fillStyle = 'rgba(255, 175, 92, 0.35)';
      for (let i = 0; i < 16; i++) {
        const mx = ((i * 91 - time * 55) % W + W) % W;
        const my = 90 + ((i * 43 + Math.sin(time * 3 + i) * 14) % 180);
        ctx.fillRect(mx | 0, my | 0, 2, 2);
      }
    }

    // 4. Subtle Earthy Cinematic Color Grade & Soft Corner Vignette
    if (round.gradeTint) {
      ctx.fillStyle = round.gradeTint;
      ctx.fillRect(0, 0, W, H);
    }
    const vig = ctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.32, W * 0.5, H * 0.5, W * 0.65);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(8, 12, 10, 0.34)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);
  }

  return { drawWorld, drawAtmosphere };
})();

window.Backgrounds = Backgrounds;
