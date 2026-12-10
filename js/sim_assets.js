// First-Person Watercolor CNG Simulator Asset Preloader
window.SimAssets = (() => {
  const manifest = {
    sky: 'assets/sim/sim_sky.jpg',
    cockpit: 'assets/sim/sim_cockpit.png',
    handlebars: 'assets/sim/sim_handlebars.png',
    bus_front: 'assets/sim/sim_bus_front.png',
    rickshaw_rear: 'assets/sim/sim_rickshaw_rear.png',
    nosimon_rear: 'assets/sim/sim_nosimon_rear.png',
    cow: 'assets/sim/sim_cow.png',
    jaywalker_umbrella: 'assets/sim/sim_jaywalker_umbrella.png',
    jaywalker_sari: 'assets/sim/sim_jaywalker_sari.png',
    prop_taal: 'assets/sim/sim_prop_taal.png',
    prop_hut: 'assets/sim/sim_prop_hut.png',
    prop_raintree: 'assets/sim/sim_prop_raintree.png'
  };

  const images = {};
  let loaded = 0;
  const total = Object.keys(manifest).length;

  for (const [k, src] of Object.entries(manifest)) {
    const img = new Image();
    img.onload = () => { loaded++; };
    img.onerror = () => { loaded++; };
    img.src = src;
    images[k] = img;
  }

  function get(key) {
    const img = images[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }

  return { get, isReady: () => loaded >= total, images };
})();
