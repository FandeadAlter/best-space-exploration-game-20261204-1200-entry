// Starledger world: pure game logic for charting the Quiet Reach.
// No DOM here, so the same rules can be stepped headlessly in tests and
// staged deterministically for screenshots. Rendering lives in render.js.

export const WORLD = { width: 2600, height: 1800 };
export const VIEW = { width: 1280, height: 720 };

// The nine places worth reaching. Lantern Dock is home: refuel, repair,
// and the finish line once every other site is charted.
export const SITES = [
  { id: "dock", name: "Lantern Dock", kind: "home station", x: 330, y: 900, r: 46,
    colors: ["#ffd98a", "#c98a2e", "#7a4d12"], ring: false,
    find: "Home beacon lit. Fuel and hull patched for the run out.",
    reward: { fuel: 100, hull: 100, samples: 0, credits: 0 } },
  { id: "verdine", name: "Verdine", kind: "jungle world", x: 760, y: 430, r: 58,
    colors: ["#9fe8a8", "#2e9e5b", "#14532d"], ring: false,
    find: "Canopy oceans of leaves. Spore samples glow in the hold.",
    reward: { fuel: 8, hull: 0, samples: 3, credits: 120 } },
  { id: "cindral", name: "Cindral", kind: "ember world", x: 1180, y: 820, r: 52,
    colors: ["#ffb37a", "#e0521f", "#6e1d08"], ring: false,
    find: "Lava rivers spell old survey marks. Heat-shield resin scraped.",
    reward: { fuel: 0, hull: 18, samples: 2, credits: 160 } },
  { id: "pelagia", name: "Pelagia", kind: "ocean world", x: 900, y: 1360, r: 62,
    colors: ["#a8e6ff", "#1f7fd0", "#0b3d6e"], ring: false,
    find: "One endless sea. A whale-song signal repeats every nine seconds.",
    reward: { fuel: 14, hull: 0, samples: 3, credits: 140 } },
  { id: "threnos", name: "Threnos", kind: "ringed giant", x: 1650, y: 420, r: 74,
    colors: ["#e6c8ff", "#8b5cc7", "#3d2166"], ring: true,
    find: "Ring ice sings against the hull. Pristine crystals netted.",
    reward: { fuel: 10, hull: 0, samples: 4, credits: 220 } },
  { id: "auric", name: "Auric", kind: "gilded desert", x: 1780, y: 1030, r: 50,
    colors: ["#ffe9a3", "#d9a62e", "#7a5510"], ring: false,
    find: "Dunes of gold dust over a buried listening post.",
    reward: { fuel: 0, hull: 0, samples: 2, credits: 320 } },
  { id: "frostmere", name: "Frostmere", kind: "ice world", x: 2220, y: 620, r: 56,
    colors: ["#ffffff", "#9fd4e8", "#3f7d9e"], ring: false,
    find: "Frozen geysers. Clean water ice tops up the tanks.",
    reward: { fuel: 26, hull: 10, samples: 3, credits: 150 } },
  { id: "umbra", name: "Umbra", kind: "shadow world", x: 2150, y: 1420, r: 54,
    colors: ["#b8b3d9", "#4a4470", "#17142b"], ring: false,
    find: "Almost no light, yet something down there is gardening.",
    reward: { fuel: 6, hull: 0, samples: 5, credits: 260 } },
  { id: "derelict", name: "The Quiet Bell", kind: "derelict ark", x: 1420, y: 1520, r: 40,
    colors: ["#d8e6e2", "#6f8f8a", "#2c4542"], ring: false,
    find: "An ark with no crew and a bell that rings in vacuum. Salvaged.",
    reward: { fuel: 18, hull: 22, samples: 3, credits: 240 } },
];

// Deterministic PRNG so stars, rocks and screenshot scenes never change.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeStars(seed) {
  const rand = mulberry32(seed);
  const stars = [];
  for (let i = 0; i < 520; i++) {
    stars.push({ x: rand() * WORLD.width, y: rand() * WORLD.height,
      r: 0.6 + rand() * 1.9, tw: rand() * Math.PI * 2, warm: rand() < 0.22 });
  }
  return stars;
}

function makeAsteroids(seed) {
  const rand = mulberry32(seed + 77);
  const fields = [
    { x: 1320, y: 620, spread: 190 }, { x: 1960, y: 820, spread: 170 },
    { x: 620, y: 1120, spread: 150 }, { x: 2350, y: 1080, spread: 150 },
  ];
  const rocks = [];
  for (const f of fields) {
    for (let i = 0; i < 12; i++) {
      const ang = rand() * Math.PI * 2, d = rand() * f.spread;
      rocks.push({ x: f.x + Math.cos(ang) * d, y: f.y + Math.sin(ang) * d * 0.72,
        r: 9 + rand() * 20, vx: (rand() - 0.5) * 14, vy: (rand() - 0.5) * 14,
        spin: (rand() - 0.5) * 0.9, rot: rand() * Math.PI * 2,
        seed: Math.floor(rand() * 1e9) });
    }
  }
  return rocks;
}

export function createWorld(seed = 20261206) {
  const dock = SITES[0];
  return {
    seed, time: 0, mode: "title", // title | play | help | won | lost
    ship: { x: dock.x + 120, y: dock.y, vx: 0, vy: 0, angle: 0, thrust: 0 },
    fuel: 100, hull: 100, samples: 0, credits: 0,
    charted: new Set(["dock"]), log: [
      { t: 0, text: "Departed Lantern Dock. Chart all 8 sites, then come home." },
    ],
    targetId: "verdine", waypoint: null, autopilot: false,
    scan: null, banner: null, hitCooldown: 0, strandedFor: 0,
    stars: makeStars(seed), rocks: makeAsteroids(seed),
    endReason: "",
  };
}

export const siteById = (id) => SITES.find((s) => s.id === id);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const chartedCount = (w) => w.charted.size - 1; // away sites only
export const score = (w) =>
  w.credits + w.samples * 40 + chartedCount(w) * 150 +
  Math.round(w.hull) * 2 + (w.mode === "won" ? 500 : 0);

export function nearestSite(w, maxExtra = 95) {
  let best = null, bestD = Infinity;
  for (const s of SITES) {
    const d = dist(w.ship, s) - s.r;
    if (d < bestD) { bestD = d; best = s; }
  }
  return bestD <= maxExtra ? { site: best, gap: Math.max(0, bestD) } : null;
}

function addLog(w, text) {
  w.log.push({ t: w.time, text });
  if (w.log.length > 40) w.log.shift();
}

function applyReward(w, site) {
  const r = site.reward;
  w.fuel = Math.min(100, w.fuel + r.fuel);
  w.hull = Math.min(100, w.hull + r.hull);
  w.samples += r.samples; w.credits += r.credits;
  const bits = [];
  if (r.samples) bits.push(`+${r.samples} samples`);
  if (r.credits) bits.push(`+${r.credits} credits`);
  if (r.fuel) bits.push(`+${r.fuel} fuel`);
  if (r.hull) bits.push(`+${r.hull} hull`);
  return bits.join(" · ");
}

export function finishScan(w, site) {
  if (site.id === "dock") {
    if (chartedCount(w) >= 8) {
      w.mode = "won";
      w.endReason = "Every site charted and the ledger brought home.";
      addLog(w, "Docked at Lantern. The Quiet Reach is on the chart.");
    } else {
      w.fuel = 100; w.hull = 100;
      addLog(w, `Lantern Dock: refuelled and repaired. ${8 - chartedCount(w)} sites still uncharted.`);
      w.banner = { title: "Lantern Dock", body: "Fuel and hull restored. The Reach still waits.", until: w.time + 4 };
    }
    return;
  }
  const first = !w.charted.has(site.id);
  if (first) {
    w.charted.add(site.id);
    const got = applyReward(w, site);
    addLog(w, `${site.name} charted — ${site.find} (${got})`);
    w.banner = { title: `${site.name} charted  ${chartedCount(w)}/8`,
      body: `${site.find}  ${got}`, until: w.time + 5 };
    const next = SITES.find((s) => s.id !== "dock" && !w.charted.has(s.id));
    w.targetId = next ? next.id : "dock";
    if (!next) addLog(w, "All 8 sites charted. Return to Lantern Dock to finish.");
  } else {
    w.samples += 1; w.credits += 25;
    addLog(w, `${site.name} re-scanned: +1 sample · +25 credits.`);
    w.banner = { title: site.name, body: "Re-scan complete: +1 sample · +25 credits.", until: w.time + 3.5 };
  }
}

// input: {x,y} thrust direction (-1..1), boost, scanHeld
export function stepWorld(w, input, dt) {
  if (w.mode !== "play") return;
  w.time += dt;
  const ship = w.ship;
  let ix = input.x, iy = input.y;

  // Autopilot steers to the waypoint/target and brakes on arrival.
  if (w.autopilot) {
    const goal = w.waypoint || siteById(w.targetId);
    const dx = goal.x - ship.x, dy = goal.y - ship.y, d = Math.hypot(dx, dy);
    const stopAt = w.waypoint ? 26 : (goal.r || 40) + 55;
    if (d < stopAt && Math.hypot(ship.vx, ship.vy) < 46) {
      w.autopilot = false; addLog(w, "Autopilot: arrived and holding position.");
      ix = 0; iy = 0;
    } else {
      const want = Math.min(235, 40 + d * 0.55);
      ix = clamp((dx / (d || 1)) * want - ship.vx, -1, 1);
      iy = clamp((dy / (d || 1)) * want - ship.vy, -1, 1);
      for (const rock of w.rocks) { // autopilot veers around rock fields
        const rd = dist(ship, rock);
        if (rd < rock.r + 72) { const push = 1.25 * (1 - rd / (rock.r + 72)) + 0.35; ix += (ship.x - rock.x) / (rd || 1) * push; iy += (ship.y - rock.y) / (rd || 1) * push; }
      }
      const m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; }
    }
  }

  const mag = Math.hypot(ix, iy);
  ship.thrust = mag;
  if (mag > 0.05 && w.fuel > 0) {
    const accel = input.boost ? 380 : 220;
    ship.vx += (ix / Math.max(1, mag)) * accel * Math.min(1, mag) * dt;
    ship.vy += (iy / Math.max(1, mag)) * accel * Math.min(1, mag) * dt;
    w.fuel = Math.max(0, w.fuel - dt * (input.boost ? 5.0 : 1.5));
    ship.angle = Math.atan2(iy, ix);
  }
  const damp = Math.pow(0.42, dt); // gentle space drag keeps handling kind
  ship.vx *= damp; ship.vy *= damp;
  const speed = Math.hypot(ship.vx, ship.vy), cap = input.boost ? 340 : 250;
  if (speed > cap) { ship.vx *= cap / speed; ship.vy *= cap / speed; }
  if (speed > 24 && mag <= 0.05) ship.angle = Math.atan2(ship.vy, ship.vx);
  ship.x = clamp(ship.x + ship.vx * dt, 36, WORLD.width - 36);
  ship.y = clamp(ship.y + ship.vy * dt, 36, WORLD.height - 36);

  // Asteroids drift, wrap inside their field, and bite on contact.
  w.hitCooldown = Math.max(0, w.hitCooldown - dt);
  for (const rock of w.rocks) {
    rock.x += rock.vx * dt; rock.y += rock.vy * dt; rock.rot += rock.spin * dt;
    if (dist(ship, rock) < rock.r + 15 && w.hitCooldown <= 0) {
      w.hull = Math.max(0, w.hull - 6); w.hitCooldown = 1.2;
      const a = Math.atan2(ship.y - rock.y, ship.x - rock.x);
      ship.vx += Math.cos(a) * 150; ship.vy += Math.sin(a) * 150;
      addLog(w, "Asteroid strike! Hull −6. Steer clear of the rock fields.");
      w.banner = { title: "Asteroid strike", body: "Hull −6. The rock fields are marked on the minimap.", until: w.time + 3 };
    }
  }

  // Scanning: hold near a site for 1.6s. Moving away breaks the lock.
  const near = nearestSite(w);
  if (input.scanHeld && near) {
    if (!w.scan || w.scan.siteId !== near.site.id) w.scan = { siteId: near.site.id, t: 0 };
    w.scan.t += dt;
    if (w.scan.t >= 1.6) { const s = near.site; w.scan = null; finishScan(w, s); }
  } else if (w.scan) {
    w.scan = null;
  }

  if (w.banner && w.time > w.banner.until) w.banner = null;

  // Losing: hull gone, or adrift with empty tanks.
  if (w.hull <= 0) {
    w.mode = "lost"; w.endReason = "The hull gave out among the rocks.";
    addLog(w, "Hull failure. The ledger drifts, waiting for a tug.");
  } else if (w.fuel <= 0 && speed < 14 && !near) {
    w.strandedFor += dt;
    if (w.strandedFor > 3) {
      w.mode = "lost"; w.endReason = "Out of fuel, adrift between the lights.";
      addLog(w, "Tanks dry and no site in reach. A tug is on its way.");
    }
  } else w.strandedFor = 0;
}

export function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

export function cycleTarget(w) {
  const open = SITES.filter((s) => s.id !== "dock" && !w.charted.has(s.id));
  const list = open.length ? open : [SITES[0]];
  const i = list.findIndex((s) => s.id === w.targetId);
  w.targetId = list[(i + 1) % list.length].id;
  w.waypoint = null;
  return siteById(w.targetId);
}

export function formatClock(seconds) {
  const sols = Math.floor(seconds / 60), rest = Math.floor(seconds % 60);
  return `Sol ${sols + 1} · ${String(rest).padStart(2, "0")}s`;
}
