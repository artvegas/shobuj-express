// HD Option D Cinematic Oil-Wash Asset Loader
window.GameAssets = (() => {
  const manifest = {
    bg_village: 'assets/bg_village.jpg',
    bg_bazar: 'assets/bg_bazar.jpg',
    bg_river: 'assets/bg_river.jpg',
    bg_highway: 'assets/bg_highway.jpg',
    bg_dhaka: 'assets/bg_dhaka.jpg',
    spr_cng: 'assets/spr_cng.png',
    spr_police_moto: 'assets/spr_police_moto.png',
    spr_police_pickup: 'assets/spr_police_pickup.png',
    spr_cow: 'assets/spr_cow.png',
    spr_brtc_bus: 'assets/spr_brtc_bus.png',
    spr_truck: 'assets/spr_truck.png',
    spr_rickshaw: 'assets/spr_rickshaw.png'
  };

  const images = {};
  let loaded = 0;
  const total = Object.keys(manifest).length;

  for (const [key, src] of Object.entries(manifest)) {
    const img = new Image();
    img.onload = () => { loaded++; };
    img.onerror = () => { loaded++; };
    img.src = src;
    images[key] = img;
  }

  function get(key) {
    const img = images[key];
    return (img && img.complete && img.naturalWidth > 0) ? img : null;
  }

  function isReady() {
    return loaded >= total;
  }

  return { get, isReady, images };
})();
