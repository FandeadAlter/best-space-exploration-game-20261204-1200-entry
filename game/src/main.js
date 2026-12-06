// Starledger entry point: input, game loop, and deterministic shot scenes.
// ?shot=cover|play|scan|end stages a real game state for screenshots.
import { SITES, VIEW, createWorld, cycleTarget, finishScan, siteById, stepWorld } from "./world.js";
import { PANEL_X, cameraFor, drawGame } from "./render.js";
import { blip, toggleMute } from "./audio.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
let world = createWorld();
let buttons = [];
const keys = new Set();
let lastBanner = null, lastMode = world.mode;

// Fit the 1280x720 chart into the window, keeping its shape.
function fitCanvas() {
  const scale = Math.min(innerWidth / VIEW.width, innerHeight / VIEW.height);
  canvas.style.width = `${VIEW.width * scale}px`;
  canvas.style.height = `${VIEW.height * scale}px`;
  canvas.style.left = `${(innerWidth - VIEW.width * scale) / 2}px`;
  canvas.style.top = `${(innerHeight - VIEW.height * scale) / 2}px`;
}
addEventListener("resize", fitCanvas); fitCanvas();

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  return { x: (event.clientX - rect.left) / rect.width * VIEW.width,
           y: (event.clientY - rect.top) / rect.height * VIEW.height };
}

function startVoyage() {
  if (world.mode === "won" || world.mode === "lost") world = createWorld();
  world.mode = "play"; world.paused = false; blip("click");
  status.textContent = "Voyage started. Chart all eight sites, then dock at Lantern.";
}

canvas.addEventListener("pointerdown", (event) => {
  const p = toGameCoords(event);
  const hit = buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
  if (hit) {
    if (hit.id === "start" || hit.id === "restart") startVoyage();
    if (hit.id === "resume") { world.mode = "play"; blip("click"); }
    return;
  }
  if (world.mode !== "play" || p.x >= PANEL_X) return;
  const cam = cameraFor(world);
  const wx = p.x + cam.x, wy = p.y + cam.y;
  const site = SITES.find((s) => Math.hypot(s.x - wx, s.y - wy) < s.r + 34);
  if (site) { world.targetId = site.id; world.waypoint = null; }
  else world.waypoint = { x: wx, y: wy };
  blip("click");
});

addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowup", "arrowdown", "arrowleft", "arrowright", " ", "tab"].includes(key)) event.preventDefault();
  keys.add(key);
  if (key === "enter" && world.mode !== "play" && world.mode !== "help") startVoyage();
  else if (key === "h") {
    if (world.mode === "play") world.mode = "help";
    else if (world.mode === "help") world.mode = "play";
  } else if (key === "p" && world.mode === "play") world.paused = !world.paused;
  else if (key === "m") status.textContent = toggleMute() ? "Sound muted." : "Sound on.";
  else if (key === "g" && world.mode === "play") {
    world.autopilot = !world.autopilot; blip("click");
    status.textContent = world.autopilot ? "Autopilot on." : "Autopilot off.";
  } else if (key === "tab" && world.mode === "play") {
    status.textContent = `Target: ${cycleTarget(world).name}.`;
  } else if (key === "r" && (world.mode === "won" || world.mode === "lost")) startVoyage();
});
addEventListener("keyup", (event) => keys.delete(event.key.toLowerCase()));

function readInput() {
  const left = keys.has("a") || keys.has("arrowleft"), right = keys.has("d") || keys.has("arrowright");
  const up = keys.has("w") || keys.has("arrowup"), down = keys.has("s") || keys.has("arrowdown");
  return { x: (right ? 1 : 0) - (left ? 1 : 0), y: (down ? 1 : 0) - (up ? 1 : 0),
    boost: keys.has("shift"), scanHeld: keys.has("e") || keys.has(" ") };
}

// Stage honest mid-game states for screenshots: real scans, real log, real HUD.
function stageShot(name) {
  world = createWorld();
  const chart = (id) => { world.mode = "play"; finishScan(world, siteById(id)); };
  if (name === "cover") {
    world.ship.x = 560; world.ship.y = 760; world.ship.angle = -0.5;
    world.time = 42;
    return; // title panel over the live chart, HUD and log visible
  }
  world.mode = "play";
  chart("verdine"); chart("pelagia"); chart("cindral");
  world.time = 186; world.fuel = 64; world.hull = 82;
  if (name === "play") {
    const t = siteById("threnos");
    world.ship.x = t.x - 330; world.ship.y = t.y + 150;
    world.ship.vx = 150; world.ship.vy = -70; world.ship.angle = -0.42;
    world.ship.thrust = 1; world.targetId = "threnos"; world.autopilot = true;
    world.banner = null;
  } else if (name === "scan") {
    const t = siteById("threnos");
    world.ship.x = t.x - t.r - 52; world.ship.y = t.y + 18; world.ship.angle = 0;
    world.targetId = "threnos"; world.scan = { siteId: "threnos", t: 1.05 };
    world.banner = null;
  } else if (name === "end") {
    chart("threnos"); chart("auric"); chart("frostmere"); chart("umbra"); chart("derelict");
    world.time = 512; world.fuel = 38; world.hull = 74;
    const dock = siteById("dock");
    world.ship.x = dock.x + 130; world.ship.y = dock.y - 40;
    finishScan(world, dock); // docks home with all 8 charted: the win screen
    world.banner = null;
  }
}

const shot = new URLSearchParams(location.search).get("shot");
if (shot) {
  stageShot(shot);
  buttons = drawGame(ctx, world);
} else {
  let previous = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - previous) / 1000); previous = now;
    if (!world.paused) stepWorld(world, readInput(), dt);
    if (world.banner && world.banner !== lastBanner) {
      lastBanner = world.banner;
      status.textContent = `${world.banner.title}. ${world.banner.body}`;
      blip(world.banner.title.includes("strike") ? "hit" : "scan");
    }
    if (world.mode !== lastMode) {
      if (world.mode === "won") blip("win");
      if (world.mode === "lost") blip("lose");
      lastMode = world.mode;
    }
    buttons = drawGame(ctx, world);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
