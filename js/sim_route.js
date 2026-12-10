// Route 1: Shonali Gram -> Upazila Bus Stand (4.2 km, 5 Distinct Rural Bangladesh Zones)
// Directly implements our approved Village Route Map!

window.SimRoute = (() => {
  const SEG_LEN = 200; // world units per road slice (~10 meters)
  const TOTAL_SEGS = 420; // 4.2 km total!

  const ZONES = [
    {
      id: 0,
      startSeg: 0,
      endSeg: 84,
      code: '01',
      name: 'CHATAI ALLEY',
      desc: 'Woven bamboo huts & jaywalking villagers stepping off the verge',
      grassLight: '#364a2d',
      grassDark: '#2c3d24',
      roadLight: '#494945',
      roadDark: '#41413d',
      mudLight: '#69533b',
      mudDark: '#594530',
      roadScale: 0.94
    },
    {
      id: 1,
      startSeg: 84,
      endSeg: 176,
      code: '02',
      name: 'TAAL PALM STRAIGHT',
      desc: 'Flooded rice paddies, red-banded Taal palms & fast oncoming Coach Buses',
      grassLight: '#3f592d',
      grassDark: '#334a24',
      roadLight: '#444643',
      roadDark: '#3c3e3b',
      mudLight: '#5e4c36',
      mudDark: '#4f3f2c',
      roadScale: 1.02
    },
    {
      id: 2,
      startSeg: 176,
      endSeg: 268,
      code: '03',
      name: 'PUKUR S-CURVES',
      desc: 'Blind S-bends by the village pond — watch for stubborn Deshi Cows!',
      grassLight: '#2f452c',
      grassDark: '#263823',
      roadLight: '#3f4240',
      roadDark: '#363937',
      mudLight: '#594734',
      mudDark: '#4a3b2a',
      roadScale: 0.96,
      hasPondLeft: true
    },
    {
      id: 3,
      startSeg: 268,
      endSeg: 352,
      code: '04',
      name: 'CANAL BRIDGE & HAAT',
      desc: 'Narrow bridge into the lantern-lit bazaar — honk for jaywalkers!',
      grassLight: '#3b3c2d',
      grassDark: '#303125',
      roadLight: '#47433e',
      roadDark: '#3e3a35',
      mudLight: '#614a35',
      mudDark: '#523e2b',
      roadScale: 0.88,
      isBridge: true
    },
    {
      id: 4,
      startSeg: 352,
      endSeg: 420,
      code: '05',
      name: 'UPAZILA STAND',
      desc: 'Final sprint through heavy rain to the Upazila Bus Stand Drop-Off Arch!',
      grassLight: '#31422e',
      grassDark: '#273625',
      roadLight: '#3a3d3d',
      roadDark: '#323535',
      mudLight: '#544332',
      mudDark: '#473829',
      roadScale: 1.05
    }
  ];

  function getZoneForSeg(segIdx) {
    for (let i = ZONES.length - 1; i >= 0; i--) {
      if (segIdx >= ZONES[i].startSeg) return ZONES[i];
    }
    return ZONES[0];
  }

  function buildSegments() {
    const segs = [];

    for (let n = 0; n < TOTAL_SEGS; n++) {
      const zone = getZoneForSeg(n);

      // Authentic curve & gentle village hill profile matching our Village Route Map!
      let curve = 0;
      let y = 0;

      if (n >= 16 && n < 56) {
        curve = Math.sin(((n - 16) / 40) * Math.PI) * 1.3; // gentle alley bend
      } else if (n >= 92 && n < 168) {
        curve = 0; // Zone 2: Iconic Taal Palm Straightaway!
      } else if (n >= 176 && n < 222) {
        curve = -Math.sin(((n - 176) / 46) * Math.PI) * 2.8; // Zone 3: Sweeping Left Pond Curve!
      } else if (n >= 224 && n < 268) {
        curve = Math.sin(((n - 224) / 44) * Math.PI) * 3.1;  // Zone 3: Sweeping Right S-Curve!
      } else if (n >= 276 && n < 306) {
        // Zone 4: Slight bridge arch rise!
        y = Math.sin(((n - 276) / 30) * Math.PI) * 720;
        curve = -0.6;
      } else if (n >= 312 && n < 350) {
        curve = Math.sin(((n - 312) / 38) * Math.PI) * 1.9;
      } else if (n >= 364 && n < 394) {
        curve = -Math.sin(((n - 364) / 30) * Math.PI) * 1.4;
      }

      const props = [];

      // Populate authentic Bangladesh roadside props by zone!
      if (zone.id === 0) {
        // 01. Chatai Alley: woven bamboo huts close to road + rain trees
        if (n % 7 === 0) props.push({ kind: 'prop_hut', offset: -1.65, scale: 1.35 });
        if (n % 9 === 3) props.push({ kind: 'prop_hut', offset: 1.72, scale: 1.32 });
        if (n % 5 === 2) props.push({ kind: 'prop_raintree', offset: (n % 10 === 2) ? -2.2 : 2.2, scale: 1.5 });
      } else if (zone.id === 1) {
        // 02. Taal Palm Straight: iconic paired rows of slender white-red banded Taal Palms!
        if (n % 6 === 0) {
          props.push({ kind: 'prop_taal', offset: -1.48, scale: 1.25 });
          props.push({ kind: 'prop_taal', offset: 1.48, scale: 1.25 });
        }
        if (n % 14 === 6) props.push({ kind: 'prop_hut', offset: -2.8, scale: 1.15 });
      } else if (zone.id === 2) {
        // 03. Pukur S-Curves: pond on left + Koroi rain trees & red-white guard posts!
        if (n % 3 === 0) props.push({ kind: 'post', offset: -1.16 });
        if (n % 5 === 0) props.push({ kind: 'prop_raintree', offset: 1.55, scale: 1.45 });
        if (n % 9 === 4) props.push({ kind: 'prop_taal', offset: -2.1, scale: 1.18 });
        if (n % 18 === 8) props.push({ kind: 'milestone', offset: 1.24 });
      } else if (zone.id === 3) {
        // 04. Canal Bridge & Haat Market
        if (n >= 306) {
          if (n % 5 === 0) props.push({ kind: 'prop_hut', offset: -1.52, scale: 1.35, lantern: true });
          if (n % 6 === 2) props.push({ kind: 'prop_hut', offset: 1.55, scale: 1.35, lantern: true });
        } else if (n % 4 === 0) {
          props.push({ kind: 'post', offset: -1.14 });
          props.push({ kind: 'post', offset: 1.14 });
        }
      } else {
        // 05. Upazila Stand final stretch
        if (n % 5 === 0) props.push({ kind: 'prop_taal', offset: -1.5, scale: 1.6 });
        if (n % 6 === 3) props.push({ kind: 'prop_raintree', offset: 1.68, scale: 1.65 });
        if (n % 12 === 4) props.push({ kind: 'milestone', offset: -1.24 });
      }

      if (n === TOTAL_SEGS - 12) {
        props.push({ kind: 'finish_arch', offset: 0 });
      }

      segs.push({
        index: n,
        z1: n * SEG_LEN,
        z2: (n + 1) * SEG_LEN,
        y1: y,
        y2: y,
        curve,
        zone,
        props,
        p1: { screen: {} },
        p2: { screen: {} }
      });
    }

    // Smooth elevation transitions
    for (let n = 0; n < TOTAL_SEGS - 1; n++) {
      segs[n].y2 = segs[n + 1].y1;
    }

    return segs;
  }

  // Spawn rich, handcrafted + fair traffic & hazards across all 5 zones!
  function buildInitialEntities() {
    const entities = [];

    // Helper
    const add = (e) => entities.push(Object.assign({
      passed: false,
      hit: false,
      hornReacted: false,
      honkedAtPlayer: false,
      overtaking: false,
      flashWarned: false,
      baseLane: e.x
    }, e));

    // --- ONCOMING HIGH-SPEED BANGLADESH EXPRESS COACH BUSES (Right lane + occasional overtake into LEFT lane!) ---
    const busPositions = [62, 108, 142, 168, 206, 246, 294, 330, 368, 396];
    busPositions.forEach((seg, idx) => {
      const aggressive = idx % 2 === 1; // Every 2nd coach bus aggressively overtakes across the center line!
      add({
        kind: 'bus_oncoming',
        z: seg * SEG_LEN,
        x: 0.44, // oncoming right lane
        speed: -(3200 + (idx % 3) * 320), // fast oncoming speed (~95-115 km/h!)
        width: 0.54,
        aggressive,
        overtakeTargetX: -0.22
      });
    });

    // --- SAME-DIRECTION SLOW VILLAGE TRAFFIC (Cycle-Rickshaws & Nosimon Cargo Vans in left lane) ---
    const slowTraffic = [
      { seg: 32,  kind: 'rickshaw', x: -0.46, speed: 680 },
      { seg: 78,  kind: 'nosimon',  x: -0.42, speed: 780 },
      { seg: 124, kind: 'rickshaw', x: -0.48, speed: 660 },
      { seg: 186, kind: 'nosimon',  x: -0.40, speed: 800 },
      { seg: 236, kind: 'rickshaw', x: -0.46, speed: 680 },
      { seg: 288, kind: 'nosimon',  x: -0.38, speed: 760 },
      { seg: 342, kind: 'rickshaw', x: -0.44, speed: 670 },
      { seg: 382, kind: 'nosimon',  x: -0.42, speed: 790 }
    ];
    for (const t of slowTraffic) {
      add({
        kind: t.kind,
        z: t.seg * SEG_LEN,
        x: t.x,
        speed: t.speed,
        width: t.kind === 'nosimon' ? 0.36 : 0.30
      });
    }

    // --- STUBBORN BANGLADESHI VILLAGE COWS (Stand right on the road!) ---
    const cowSegs = [48, 114, 198, 224, 258, 318, 374];
    cowSegs.forEach((seg, i) => {
      add({
        kind: 'cow',
        z: seg * SEG_LEN,
        x: i % 2 === 0 ? -0.52 : -0.06,
        speed: 0,
        width: 0.34,
        vx: (i % 3 === 0 ? 0.04 : -0.03) // tiny lazy stroll
      });
    });

    // --- HUMAN JAYWALKERS (Step out from road verge & cross in front of you! Honk to stop them!) ---
    const jaywalkers = [
      { seg: 22,  kind: 'jaywalker_umbrella', x: -1.05, dir: 1 },
      { seg: 58,  kind: 'jaywalker_sari',     x: 1.02,  dir: -1 },
      { seg: 150, kind: 'jaywalker_umbrella', x: -1.04, dir: 1 },
      { seg: 214, kind: 'jaywalker_sari',     x: -1.06, dir: 1 },
      { seg: 274, kind: 'jaywalker_umbrella', x: 1.04,  dir: -1 },
      { seg: 312, kind: 'jaywalker_sari',     x: -1.02, dir: 1 },
      { seg: 336, kind: 'jaywalker_umbrella', x: 1.05,  dir: -1 },
      { seg: 364, kind: 'jaywalker_sari',     x: -1.05, dir: 1 }
    ];
    for (const j of jaywalkers) {
      add({
        kind: j.kind,
        z: j.seg * SEG_LEN,
        x: j.x,
        dir: j.dir,
        speed: 0,
        width: 0.22,
        crossing: false
      });
    }

    return entities;
  }

  return {
    SEG_LEN,
    TOTAL_SEGS,
    TRACK_LEN: TOTAL_SEGS * SEG_LEN,
    ZONES,
    getZoneForSeg,
    buildSegments,
    buildInitialEntities
  };
})();
