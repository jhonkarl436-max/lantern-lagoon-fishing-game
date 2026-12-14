// Lantern Lagoon - Part 1
// Seeded RNG & Utilities, Data, State, Canvas, Renderer, Ambient Simulation, HUD, Shot Modes

let seed = 1337;
const urlParams = new URLSearchParams(window.location.search);
if (urlParams.has('seed')) {
  const parsed = parseInt(urlParams.get('seed'), 10);
  if (!isNaN(parsed)) seed = parsed;
}

function mulberry32(a) {
  return function() {
    let t = a += 0x6D2B79F5;
    t = Math.imul(t ^ t >>> 15, t | 1);
    t ^= t + Math.imul(t ^ t >>> 7, t | 61);
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
let rng = mulberry32(seed);

function rand(min = 0, max = 1) {
  return min + rng() * (max - min);
}

function range(min, max) {
  return Math.floor(rand(min, max + 1));
}

function pick(arr) {
  return arr[Math.floor(rand(0, arr.length))];
}

function clamp(val, min, max) {
  return Math.max(min, Math.min(max, val));
}

function lerp(a, b, t) {
  return a + (b - a) * t;
}

// Easing functions
const ease = {
  inQuad: t => t * t,
  outQuad: t => t * (2 - t),
  easeInOutQuad: t => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t,
  sineOut: t => Math.sin(t * Math.PI / 2)
};

// --- DATA DEFINITIONS ---

const ZONES = [
  { id: 'shallows', name: 'Shallows', minDepth: 0, maxDepth: 12, colorTop: '#163663', colorBot: '#12304f', light: 0.9 },
  { id: 'kelp', name: 'Kelp Forest', minDepth: 12, maxDepth: 30, colorTop: '#12304f', colorBot: '#0d263b', light: 0.6 },
  { id: 'twilight', name: 'Twilight Shelf', minDepth: 30, maxDepth: 55, colorTop: '#0d263b', colorBot: '#09182c', light: 0.35 },
  { id: 'abyssal', name: 'Abyssal Glow', minDepth: 55, maxDepth: 90, colorTop: '#09182c', colorBot: '#030814', light: 0.15 }
];

const SPECIES = [
  // Shallows (0-12m)
  { id: 'ember_minnow', name: 'Ember Minnow', rarity: 'common', minDepth: 0, maxDepth: 8, weightKg: [0.1, 0.4], value: 15, bodyColor: '#ff8844', accentColor: '#ffcc77', shape: { len: 26, h: 11, fin: 1 }, blurb: 'A tiny schooling fish that glows with warm amber embers near the surface.' },
  { id: 'moonlit_guppy', name: 'Moonlit Guppy', rarity: 'common', minDepth: 2, maxDepth: 12, weightKg: [0.2, 0.6], value: 20, bodyColor: '#99ddff', accentColor: '#ffffff', shape: { len: 30, h: 13, fin: 1 }, blurb: 'Reflects moonlight off its iridescent scales, creating silvery ripples.' },
  { id: 'phosphor_dart', name: 'Phosphor Dart', rarity: 'common', minDepth: 4, maxDepth: 12, weightKg: [0.3, 0.9], value: 28, bodyColor: '#55ffbb', accentColor: '#ccffee', shape: { len: 38, h: 11, fin: 2 }, blurb: 'Sleek and swift, leaving a brief green glowing streak as it darts past.' },
  { id: 'driftwood_perch', name: 'Driftwood Perch', rarity: 'uncommon', minDepth: 6, maxDepth: 15, weightKg: [0.8, 2.0], value: 45, bodyColor: '#b88a5f', accentColor: '#ffeaaa', shape: { len: 46, h: 22, fin: 1 }, blurb: 'Camouflaged like weathered wood with faint bioluminescent moss on its back.' },

  // Kelp Forest (12-30m)
  { id: 'kelp_lantern', name: 'Kelp Lantern', rarity: 'common', minDepth: 12, maxDepth: 25, weightKg: [1.0, 3.0], value: 60, bodyColor: '#88fa66', accentColor: '#ddff99', shape: { len: 44, h: 24, fin: 2 }, blurb: 'Hangs motionless among kelp stalks, pulsating with a soft green bulb.' },
  { id: 'azure_tetra', name: 'Azure Tetra', rarity: 'uncommon', minDepth: 15, maxDepth: 28, weightKg: [0.5, 1.5], value: 75, bodyColor: '#4477ff', accentColor: '#88ddff', shape: { len: 34, h: 15, fin: 1 }, blurb: 'Swims in tight harmonious clusters of electric blue light.' },
  { id: 'glass_jaw_prowler', name: 'Glassjaw Prowler', rarity: 'rare', minDepth: 18, maxDepth: 32, weightKg: [2.5, 6.0], value: 140, bodyColor: '#99bbdd', accentColor: '#ffffff', shape: { len: 58, h: 26, fin: 3 }, blurb: 'Transparent flesh reveals a glowing skeletal spine and sharp translucent teeth.' },
  { id: 'coral_specter', name: 'Coral Specter', rarity: 'rare', minDepth: 22, maxDepth: 35, weightKg: [3.0, 7.5], value: 180, bodyColor: '#ff55bb', accentColor: '#ffaaee', shape: { len: 54, h: 32, fin: 2 }, blurb: 'Drifts like a pink ghostly petal between coral heads.' },

  // Twilight Shelf (30-55m)
  { id: 'velvet_ray', name: 'Velvet Ray', rarity: 'uncommon', minDepth: 30, maxDepth: 48, weightKg: [5.0, 14.0], value: 220, bodyColor: '#333366', accentColor: '#aa77ff', shape: { len: 75, h: 20, fin: 4 }, blurb: 'Glides silently with velvety wings edged in violet starlight.' },
  { id: 'solar_flare_koi', name: 'Solar Flare Koi', rarity: 'rare', minDepth: 35, maxDepth: 52, weightKg: [4.0, 10.0], value: 310, bodyColor: '#ff6633', accentColor: '#fffa55', shape: { len: 64, h: 30, fin: 2 }, blurb: 'A rare golden wanderer whose scales radiate stored solar warmth.' },
  { id: 'abyssal_viper', name: 'Abyssal Viperfish', rarity: 'epic', minDepth: 40, maxDepth: 60, weightKg: [6.0, 16.0], value: 480, bodyColor: '#1a1a33', accentColor: '#ff4444', shape: { len: 80, h: 24, fin: 3 }, blurb: 'Features a dangling crimson lure that hypnotizes unsuspecting prey.' },
  { id: 'phantom_jellyfish', name: 'Phantom Jelly', rarity: 'epic', minDepth: 45, maxDepth: 65, weightKg: [2.0, 8.0], value: 550, bodyColor: '#bb55ff', accentColor: '#ffddff', shape: { len: 50, h: 54, fin: 5 }, blurb: 'Pulsates hypnotic kaleidoscopic rings of purple and cyan light.' },

  // Abyssal Glow (55-90m)
  { id: 'leviathan_eel', name: 'Leviathan Eel', rarity: 'epic', minDepth: 55, maxDepth: 80, weightKg: [25.0, 60.0], value: 850, bodyColor: '#0c1a26', accentColor: '#33ffff', shape: { len: 115, h: 18, fin: 3 }, blurb: 'An ancient serpentine titan tracing deep thermal vents in eternal darkness.' },
  { id: 'obsidian_jaw', name: 'Obsidian Dread', rarity: 'legendary', minDepth: 65, maxDepth: 88, weightKg: [40.0, 95.0], value: 1400, bodyColor: '#0f0f18', accentColor: '#ff3377', shape: { len: 100, h: 42, fin: 3 }, blurb: 'Armored in light-absorbing black scales with blazing crimson eyes.' },
  { id: 'starlight_whale_calf', name: 'Starlight Calf', rarity: 'legendary', minDepth: 70, maxDepth: 90, weightKg: [80.0, 180.0], value: 2200, bodyColor: '#1a334d', accentColor: '#ffffff', shape: { len: 135, h: 58, fin: 4 }, blurb: 'A gentle colossal visitor carrying constellations on its broad back.' },
  { id: 'chronos_angler', name: 'Chronos Angler', rarity: 'legendary', minDepth: 75, maxDepth: 90, weightKg: [50.0, 120.0], value: 3500, bodyColor: '#080810', accentColor: '#22ffdd', shape: { len: 105, h: 50, fin: 3 }, blurb: 'The legendary primeval angler fish of the lagoon floor. Time seems to slow around its cyan lure.' }
];

const UPGRADES = [
  { id: 'rod', name: 'Flexible Carbon Rod', desc: 'Increases casting distance & control.', maxLevel: 5, costs: [50, 150, 400, 900, 2000], effect: lvl => 1 + lvl * 0.25 },
  { id: 'line', name: 'Titanium Braided Line', desc: 'Reduces line snap tension rate.', maxLevel: 5, costs: [75, 200, 500, 1100, 2500], effect: lvl => 1 + lvl * 0.35 },
  { id: 'lantern', name: 'Abyssal Lantern', desc: 'Attracts rarer, deeper fish species.', maxLevel: 5, costs: [100, 300, 750, 1600, 3500], effect: lvl => 1 + lvl * 0.3 },
  { id: 'reel', name: 'Magnetic High-Speed Reel', desc: 'Reels fish in faster during tension fights.', maxLevel: 5, costs: [60, 180, 450, 1000, 2200], effect: lvl => 1 + lvl * 0.3 }
];

const QUESTS = [
  { id: 'q1', text: 'Catch 3 Shallows fish', targetType: 'count_zone', zone: 'shallows', target: 3, reward: 100, completed: false, progress: 0 },
  { id: 'q2', text: 'Catch a fish weighing over 5kg', targetType: 'weight', target: 5.0, reward: 200, completed: false, progress: 0 },
  { id: 'q3', text: 'Catch a Rare or Epic fish', targetType: 'rarity', target: ['rare', 'epic', 'legendary'], reward: 350, completed: false, progress: 0 },
  { id: 'q4', text: 'Upgrade any gear to Level 2', targetType: 'upgrade', target: 2, reward: 300, completed: false, progress: 0 },
  { id: 'q5', text: 'Catch 10 total bioluminescent fish', targetType: 'total_count', target: 10, reward: 500, completed: false, progress: 0 },
  { id: 'q6', text: 'Reel in a Legendary Abyssal monster', targetType: 'legendary', target: 1, reward: 1500, completed: false, progress: 0 }
];

const WEATHER_TYPES = ['clear', 'mist', 'rain', 'fireflies'];

// --- GAME STATE ---

const STATE = {
  mode: 'title', // 'title', 'idle', 'charging', 'casting', 'waiting', 'bite', 'reeling', 'shop', 'journal'
  coins: 120,
  caughtCount: 4,
  logEntries: [
    'Caught Ember Minnow (0.3kg) - Shallows',
    'Caught Moonlit Guppy (0.5kg) - Shallows',
    'Caught Kelp Lantern (1.8kg) - Kelp Forest',
    'Caught Driftwood Perch (1.2kg) - Shallows'
  ],
  journalCaught: new Set(['ember_minnow', 'moonlit_guppy', 'kelp_lantern', 'driftwood_perch']),
  upgrades: { rod: 0, line: 0, lantern: 0, reel: 0 },
  day: 1,
  clockMinutes: 1140, // 19:00 start in minutes (19 * 60)
  tidePhase: 0, // 0 to 1 cyclic
  weather: 'clear',
  cast: {
    power: 0,
    bobberX: 640,
    bobberY: 360,
    depth: 5,
    fish: null
  },
  tension: 0, // 0 to 100
  charge: 0, // 0 to 1 for casting
  particles: [],
  bubbles: [],
  ambientFish: [],
  lanterns: [],
  msgBanner: { text: '', sub: '', timer: 0 },
  soundOn: true,
  shotMode: null,
  seed: seed
};

if (urlParams.has('shot')) {
  STATE.shotMode = urlParams.get('shot');
}

// --- CANVAS SETUP ---

const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const INTERNAL_WIDTH = 1280;
const INTERNAL_HEIGHT = 720;

function resizeCanvas() {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const scale = Math.min(w / INTERNAL_WIDTH, h / INTERNAL_HEIGHT);
  canvas.style.width = `${INTERNAL_WIDTH * scale}px`;
  canvas.style.height = `${INTERNAL_HEIGHT * scale}px`;
}
window.addEventListener('resize', resizeCanvas);
resizeCanvas();

// --- RENDER FUNCTIONS ---

function drawSky(ctx, timeProg) {
  const grad = ctx.createLinearGradient(0, 0, 0, 360);
  if (timeProg < 0.5) {
    grad.addColorStop(0, '#0c1832');
    grad.addColorStop(0.6, '#182c50');
    grad.addColorStop(1, '#2a4878');
  } else {
    grad.addColorStop(0, '#081226');
    grad.addColorStop(0.7, '#142a50');
    grad.addColorStop(1, '#224070');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, INTERNAL_WIDTH, 360);

  // Stars (increased count for richer nocturnal scene)
  ctx.fillStyle = '#ffffff';
  let starRng = mulberry32(42);
  for (let i = 0; i < 150; i++) {
    const sx = starRng() * INTERNAL_WIDTH;
    const sy = starRng() * 280;
    const alpha = 0.4 + 0.6 * Math.abs(Math.sin(Date.now() * 0.002 + i * 1.3));
    ctx.globalAlpha = alpha;
    const sSize = starRng() > 0.6 ? 2.5 : 1.5;
    ctx.fillRect(sx, sy, sSize, sSize);
  }
  ctx.globalAlpha = 1.0;

  // Moon with stronger glow
  const moonX = 980;
  const moonY = 110;
  const moonGlow = ctx.createRadialGradient(moonX, moonY, 15, moonX, moonY, 200);
  moonGlow.addColorStop(0, 'rgba(210, 240, 255, 0.55)');
  moonGlow.addColorStop(0.5, 'rgba(180, 220, 255, 0.2)');
  moonGlow.addColorStop(1, 'rgba(180, 220, 255, 0)');
  ctx.fillStyle = moonGlow;
  ctx.beginPath();
  ctx.arc(moonX, moonY, 200, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#f8fbff';
  ctx.beginPath();
  ctx.arc(moonX, moonY, 36, 0, Math.PI * 2);
  ctx.fill();

  // Clouds
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.beginPath();
  ctx.ellipse(320 + Math.sin(Date.now() * 0.0001) * 60, 95, 200, 40, 0, 0, Math.PI * 2);
  ctx.ellipse(780 + Math.cos(Date.now() * 0.00015) * 70, 140, 240, 50, 0, 0, Math.PI * 2);
  ctx.fill();
}

function drawMountains(ctx) {
  ctx.fillStyle = '#0a1930';
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.lineTo(0, 250);
  ctx.lineTo(190, 200);
  ctx.lineTo(390, 260);
  ctx.lineTo(610, 180);
  ctx.lineTo(830, 240);
  ctx.lineTo(1060, 170);
  ctx.lineTo(1280, 230);
  ctx.lineTo(1280, 360);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#071224';
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.lineTo(0, 290);
  ctx.lineTo(130, 260);
  ctx.lineTo(290, 310);
  ctx.lineTo(510, 240);
  ctx.lineTo(730, 300);
  ctx.lineTo(990, 250);
  ctx.lineTo(1280, 280);
  ctx.lineTo(1280, 360);
  ctx.closePath();
  ctx.fill();
}

function drawWater(ctx, depthZoneIndex) {
  const zone = ZONES[depthZoneIndex] || ZONES[0];
  const waterGrad = ctx.createLinearGradient(0, 360, 0, 720);
  waterGrad.addColorStop(0, zone.colorTop);
  waterGrad.addColorStop(1, zone.colorBot);
  ctx.fillStyle = waterGrad;
  ctx.fillRect(0, 360, INTERNAL_WIDTH, 360);

  // Water surface wave line
  ctx.strokeStyle = 'rgba(140, 220, 255, 0.6)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let x = 0; x <= INTERNAL_WIDTH; x += 20) {
    const y = 360 + Math.sin(x * 0.02 + Date.now() * 0.003) * 3.5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  // Stronger moon reflection column on water
  const refGrad = ctx.createRadialGradient(980, 380, 15, 980, 520, 280);
  refGrad.addColorStop(0, 'rgba(230, 250, 255, 0.6)');
  refGrad.addColorStop(0.3, 'rgba(160, 220, 255, 0.3)');
  refGrad.addColorStop(1, 'rgba(160, 220, 255, 0)');
  ctx.fillStyle = refGrad;
  ctx.fillRect(720, 360, 520, 360);

  // Water surface sparkle lines / glints
  let sparkleRng = mulberry32(Math.floor(Date.now() * 0.02));
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 1.5;
  for (let i = 0; i < 30; i++) {
    const sx = 650 + sparkleRng() * 600;
    const sy = 362 + sparkleRng() * 65;
    const sLen = 5 + sparkleRng() * 15;
    ctx.globalAlpha = 0.4 + sparkleRng() * 0.6;
    ctx.beginPath();
    ctx.moveTo(sx - sLen, sy);
    ctx.lineTo(sx + sLen, sy);
    ctx.stroke();
  }
  ctx.globalAlpha = 1.0;

  // Light rays through water
  ctx.fillStyle = 'rgba(120, 230, 255, 0.035)';
  ctx.beginPath();
  ctx.moveTo(180, 360); ctx.lineTo(340, 720); ctx.lineTo(460, 720); ctx.lineTo(240, 360);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(680, 360); ctx.lineTo(840, 720); ctx.lineTo(970, 720); ctx.lineTo(770, 360);
  ctx.fill();
}

function drawUnderwater(ctx) {
  // Floor rocks & glowing coral clusters
  ctx.fillStyle = '#091524';
  ctx.beginPath();
  ctx.moveTo(0, 720);
  ctx.lineTo(0, 670);
  for (let rx = 50; rx <= INTERNAL_WIDTH; rx += 120) {
    const rHeight = 30 + Math.sin(rx) * 20;
    ctx.lineTo(rx, 720 - rHeight);
    ctx.lineTo(rx + 60, 720);
  }
  ctx.lineTo(INTERNAL_WIDTH, 720);
  ctx.closePath();
  ctx.fill();

  // Glowing coral clusters on floor
  const coralRng = mulberry32(789);
  for (let i = 0; i < 18; i++) {
    const cx = coralRng() * INTERNAL_WIDTH;
    const cy = 680 + coralRng() * 35;
    const cCol = pick(['#ff4488', '#ff7733', '#44ffcc', '#aa44ff', '#ffff44']);
    ctx.fillStyle = cCol;
    ctx.shadowColor = cCol;
    ctx.shadowBlur = 15;
    ctx.beginPath();
    ctx.arc(cx, cy, 6 + coralRng() * 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx - 8, cy + 4, 4 + coralRng() * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 8, cy + 4, 4 + coralRng() * 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;
  }

  // Kelp: curved tapered blades with leaves, varied greens
  const kelpColors = ['#1b5e20', '#2e7d32', '#388e3c', '#4caf50', '#66bb6a', '#81c784'];
  for (let i = 0; i < 8; i++) {
    const kx = 80 + i * 160 + (i % 2) * 40;
    const kCol = kelpColors[i % kelpColors.length];
    ctx.fillStyle = kCol;
    ctx.strokeStyle = '#113311';
    ctx.lineWidth = 1.5;

    ctx.beginPath();
    ctx.moveTo(kx - 8, 720);
    const sway1 = Math.sin(Date.now() * 0.001 + i) * 25;
    const sway2 = Math.cos(Date.now() * 0.0012 + i) * 35;
    ctx.quadraticCurveTo(kx + sway1 - 15, 540, kx + sway2 - 5, 370);
    ctx.quadraticCurveTo(kx + sway1 + 10, 540, kx + 8, 720);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Kelp leaves / fronds
    ctx.fillStyle = kelpColors[(i + 1) % kelpColors.length];
    for (let l = 0; l < 4; l++) {
      const ly = 450 + l * 60;
      const lx = kx + Math.sin(ly * 0.01 + Date.now() * 0.001) * 20;
      ctx.beginPath();
      ctx.ellipse(lx + (l % 2 === 0 ? 15 : -15), ly, 14, 5, (l % 2 === 0 ? 0.4 : -0.4), 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ambient fish (about 14 with varied sizes, some large 60-110px, brighter glow)
  for (const f of STATE.ambientFish) {
    drawFishShape(ctx, f.x, f.y, f.species, f.scale, f.vx < 0, 0.7);
  }

  // Bubbles
  ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
  for (const b of STATE.bubbles) {
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawDockAndFisher(ctx) {
  // Dock wooden planks with lines
  ctx.fillStyle = '#3a2517';
  ctx.fillRect(0, 335, 280, 45);
  ctx.strokeStyle = '#22150d';
  ctx.lineWidth = 2;
  for (let x = 15; x < 280; x += 25) {
    ctx.beginPath(); ctx.moveTo(x, 335); ctx.lineTo(x, 380); ctx.stroke();
  }

  // Support posts into water
  ctx.fillStyle = '#22150d';
  ctx.fillRect(45, 380, 18, 140);
  ctx.fillRect(195, 380, 18, 140);
  ctx.fillRect(260, 380, 16, 140);

  // Props on dock: Bucket & Tackle Box
  // Tackle box
  ctx.fillStyle = '#992222';
  ctx.fillRect(210, 318, 30, 18);
  ctx.strokeStyle = '#551111';
  ctx.strokeRect(210, 318, 30, 18);
  ctx.fillStyle = '#ffcc00';
  ctx.fillRect(222, 315, 6, 4);

  // Bucket
  ctx.fillStyle = '#778899';
  ctx.beginPath();
  ctx.moveTo(170, 335); ctx.lineTo(175, 318); ctx.lineTo(190, 318); ctx.lineTo(195, 335);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#445566';
  ctx.stroke();

  // String of 4-5 hanging lanterns along the dock
  ctx.strokeStyle = '#111';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(30, 335);
  ctx.quadraticCurveTo(100, 370, 170, 335);
  ctx.stroke();

  const lanternPositions = [50, 90, 130, 170];
  for (let i = 0; i < lanternPositions.length; i++) {
    const lx = lanternPositions[i];
    const ly = 345 + (i % 2 === 0 ? 10 : 0);

    // Warm glow
    const lGlow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 100);
    lGlow.addColorStop(0, 'rgba(255, 200, 80, 0.5)');
    lGlow.addColorStop(1, 'rgba(255, 200, 80, 0)');
    ctx.fillStyle = lGlow;
    ctx.beginPath(); ctx.arc(lx, ly, 100, 0, Math.PI * 2); ctx.fill();

    // Lantern fixture
    ctx.fillStyle = '#222';
    ctx.fillRect(lx - 4, ly - 8, 8, 4);
    ctx.fillStyle = '#ffdd55';
    ctx.beginPath(); ctx.arc(lx, ly + 2, 7, 0, Math.PI * 2); ctx.fill();

    // Water reflection of lanterns
    const refY = 375 + (i * 15);
    ctx.fillStyle = 'rgba(255, 200, 80, 0.25)';
    ctx.beginPath();
    ctx.ellipse(lx, refY, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Main pole & lantern
  const poleX = 85;
  const poleY = 335;
  ctx.strokeStyle = '#1a1a1a';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(poleX, poleY); ctx.lineTo(poleX, poleY - 85); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(poleX, poleY - 85); ctx.lineTo(poleX + 35, poleY - 85); ctx.stroke();

  const mainLX = poleX + 35;
  const mainLY = poleY - 75;
  const mainLGlow = ctx.createRadialGradient(mainLX, mainLY, 3, mainLX, mainLY, 150);
  mainLGlow.addColorStop(0, 'rgba(255, 210, 100, 0.6)');
  mainLGlow.addColorStop(1, 'rgba(255, 200, 100, 0)');
  ctx.fillStyle = mainLGlow;
  ctx.beginPath(); ctx.arc(mainLX, mainLY, 150, 0, Math.PI * 2); ctx.fill();

  ctx.fillStyle = '#ffee55';
  ctx.beginPath(); ctx.arc(mainLX, mainLY, 9, 0, Math.PI * 2); ctx.fill();

  // Fisher character detail: fisher with hat brim, head, torso, arms holding rod, legs sitting/standing on dock
  const fx = 145;
  const fy = 315;

  // Legs sitting/standing on dock
  ctx.fillStyle = '#1e3350';
  ctx.fillRect(fx - 12, fy, 10, 25);
  ctx.fillRect(fx + 2, fy, 10, 25);
  ctx.fillStyle = '#111';
  ctx.fillRect(fx - 14, fy + 22, 12, 6);
  ctx.fillRect(fx + 2, fy + 22, 12, 6);

  // Torso
  ctx.fillStyle = '#203a5c';
  ctx.beginPath();
  ctx.ellipse(fx, fy - 12, 16, 24, 0, 0, Math.PI * 2);
  ctx.fill();

  // Head & Hat
  ctx.fillStyle = '#eac086';
  ctx.beginPath(); ctx.arc(fx, fy - 42, 11, 0, Math.PI * 2); ctx.fill();

  // Hat brim & crown
  ctx.fillStyle = '#3a2817';
  ctx.fillRect(fx - 16, fy - 52, 32, 5);
  ctx.beginPath();
  ctx.arc(fx, fy - 54, 10, Math.PI, Math.PI * 2);
  ctx.fill();

  // Arms holding rod
  ctx.strokeStyle = '#203a5c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx - 4, fy - 22);
  ctx.quadraticCurveTo(fx + 30, fy - 30, fx + 55, fy - 45);
  ctx.stroke();

  // Fishing rod
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.moveTo(fx + 25, fy - 35);
  let rodTipX = fx + 105;
  let rodTipY = fy - 105;
  if (STATE.mode === 'charging') {
    rodTipX = fx + 85;
    rodTipY = fy - 75 + STATE.charge * 35;
  }
  ctx.lineTo(rodTipX, rodTipY);
  ctx.stroke();

  // Fishing line & Bobber
  if (STATE.mode !== 'title' && STATE.mode !== 'idle' && STATE.mode !== 'charging') {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(rodTipX, rodTipY);
    ctx.quadraticCurveTo(
      (rodTipX + STATE.cast.bobberX) * 0.5,
      Math.min(rodTipY, STATE.cast.bobberY) - 35,
      STATE.cast.bobberX,
      STATE.cast.bobberY
    );
    ctx.stroke();

    ctx.fillStyle = '#ff3333';
    ctx.beginPath();
    ctx.arc(STATE.cast.bobberX, STATE.cast.bobberY, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(STATE.cast.bobberX, STATE.cast.bobberY - 2, 7, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = 'rgba(255,255,255,0.4)';
    ctx.lineWidth = 1.5;
    const ripR = (Date.now() * 0.06) % 22;
    ctx.beginPath();
    ctx.ellipse(STATE.cast.bobberX, STATE.cast.bobberY, ripR, ripR * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawFishShape(ctx, x, y, speciesData, scale = 1, flip = false, alpha = 1.0) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.scale(scale, scale);
  ctx.globalAlpha = alpha;

  const len = speciesData.shape.len;
  const h = speciesData.shape.h;

  ctx.shadowColor = speciesData.accentColor;
  ctx.shadowBlur = 18;

  // If legendary in night shot or silhouette mode, render with special glowing silhouette
  const isSilhouette = STATE.shotMode === 'night' && speciesData.rarity === 'legendary';

  ctx.fillStyle = isSilhouette ? '#050508' : speciesData.bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, len * 0.5, h * 0.5, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = isSilhouette ? speciesData.accentColor : speciesData.accentColor;
  ctx.beginPath();
  if (speciesData.shape.fin === 1) {
    ctx.moveTo(-len * 0.5, 0);
    ctx.lineTo(-len * 0.85, -h * 0.65);
    ctx.lineTo(-len * 0.85, h * 0.65);
  } else if (speciesData.shape.fin === 2) {
    ctx.moveTo(-len * 0.5, 0);
    ctx.lineTo(-len * 0.9, -h * 0.85);
    ctx.lineTo(-len * 0.75, 0);
    ctx.lineTo(-len * 0.9, h * 0.85);
  } else {
    ctx.moveTo(-len * 0.5, 0);
    ctx.lineTo(-len * 0.95, -h * 0.55);
    ctx.lineTo(-len * 0.8, 0);
    ctx.lineTo(-len * 0.95, h * 0.55);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = isSilhouette ? '#ff2266' : '#ffffff';
  ctx.beginPath();
  ctx.arc(len * 0.25, -h * 0.15, isSilhouette ? 4 : 3, 0, Math.PI * 2);
  ctx.fill();
  if (!isSilhouette) {
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(len * 0.26, -h * 0.15, 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawParticles(ctx) {
  for (const p of STATE.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = p.alpha;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1.0;
}

function drawWeather(ctx) {
  if (STATE.weather === 'rain') {
    ctx.strokeStyle = 'rgba(150, 200, 255, 0.4)';
    ctx.lineWidth = 1.5;
    let rRng = mulberry32(Math.floor(Date.now() * 0.01));
    for (let i = 0; i < 80; i++) {
      const rx = rRng() * INTERNAL_WIDTH;
      const ry = (rRng() * INTERNAL_HEIGHT + Date.now() * 0.8) % INTERNAL_HEIGHT;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 5, ry + 25);
      ctx.stroke();
    }
  } else if (STATE.weather === 'mist') {
    ctx.fillStyle = 'rgba(200, 230, 255, 0.06)';
    ctx.fillRect(0, 300, INTERNAL_WIDTH, 140);
  } else if (STATE.weather === 'fireflies') {
    let fRng = mulberry32(111);
    ctx.fillStyle = '#aaff66';
    for (let i = 0; i < 25; i++) {
      const fx = (fRng() * INTERNAL_WIDTH + Math.sin(Date.now() * 0.001 + i) * 35) % INTERNAL_WIDTH;
      const fy = 220 + (fRng() * 220 + Math.cos(Date.now() * 0.0015 + i) * 25);
      ctx.beginPath();
      ctx.arc(fx, fy, 3, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawVignette(ctx) {
  const vig = ctx.createRadialGradient(640, 360, 450, 640, 360, 850);
  vig.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vig.addColorStop(1, 'rgba(2, 6, 15, 0.65)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
}

// --- AMBIENT SIMULATION & UPDATE ---

function updateAmbient(dt) {
  STATE.clockMinutes += dt * 10;
  if (STATE.clockMinutes >= 1440) {
    STATE.clockMinutes -= 1440;
    STATE.day++;
  }

  STATE.tidePhase = (Date.now() * 0.00005) % 1;

  for (const f of STATE.ambientFish) {
    f.x += f.vx * dt * 60;
    f.y += f.vy * dt * 60;
    if (f.x < -100) f.x = INTERNAL_WIDTH + 100;
    if (f.x > INTERNAL_WIDTH + 100) f.x = -100;
  }

  for (const b of STATE.bubbles) {
    b.y -= b.speed * dt * 60;
    b.x += Math.sin(Date.now() * 0.003 + b.seed) * 0.5;
    if (b.y < 360) {
      b.y = 720;
      b.x = rand(50, INTERNAL_WIDTH - 50);
    }
  }

  for (let i = STATE.particles.length - 1; i >= 0; i--) {
    const p = STATE.particles[i];
    p.x += p.vx * dt * 60;
    p.y += p.vy * dt * 60;
    p.alpha -= dt * 0.5;
    if (p.alpha <= 0) STATE.particles.splice(i, 1);
  }

  if (STATE.msgBanner.timer > 0) {
    STATE.msgBanner.timer -= dt;
    if (STATE.msgBanner.timer <= 0) {
      const bannerEl = document.getElementById('banner');
      if (bannerEl) bannerEl.classList.add('hidden');
    }
  }
}

// --- MAIN LOOP & HOOKS ---

let updateGame = () => {};
let drawGameExtras = () => {};

let lastTime = performance.now();

function mainLoop(timestamp) {
  const dt = Math.min((timestamp - lastTime) / 1000, 0.1);
  lastTime = timestamp;

  updateAmbient(dt);
  updateGame(dt);

  let depthZoneIdx = 0;
  const currentDepth = STATE.cast.depth || 5;
  for (let i = 0; i < ZONES.length; i++) {
    if (currentDepth >= ZONES[i].minDepth && currentDepth <= ZONES[i].maxDepth) {
      depthZoneIdx = i;
      break;
    }
  }

  ctx.clearRect(0, 0, INTERNAL_WIDTH, INTERNAL_HEIGHT);
  const timeProg = (STATE.clockMinutes / 1440);
  drawSky(ctx, timeProg);
  drawMountains(ctx);
  drawWater(ctx, depthZoneIdx);
  drawUnderwater(ctx);
  drawDockAndFisher(ctx);

  drawGameExtras(ctx);

  drawParticles(ctx);
  drawWeather(ctx);
  drawVignette(ctx);

  requestAnimationFrame(mainLoop);
}

// --- HUD & UI HELPERS ---

function updateHUD() {
  const coinsEl = document.getElementById('shopCoins');
  const topCoinsEl = document.getElementById('statCoins');
  const caughtEl = document.getElementById('statCaught');
  const dayEl = document.getElementById('statDay');
  const clockEl = document.getElementById('statClock');
  const tideEl = document.getElementById('statTide');
  const questEl = document.getElementById('statQuest');
  const depthLabel = document.getElementById('depthLabel');
  const depthFill = document.getElementById('depthFill');
  const logList = document.getElementById('ulogList') || document.getElementById('logList');

  if (topCoinsEl) topCoinsEl.textContent = STATE.coins;
  if (coinsEl) coinsEl.textContent = STATE.coins;
  if (caughtEl) caughtEl.textContent = STATE.caughtCount;
  if (dayEl) dayEl.textContent = STATE.day;

  const hours = Math.floor(STATE.clockMinutes / 60);
  const mins = Math.floor(STATE.clockMinutes % 60);
  if (clockEl) clockEl.textContent = `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;

  if (tideEl) {
    const tVal = STATE.tidePhase;
    tideEl.textContent = tVal < 0.33 ? 'Low Tide' : tVal < 0.66 ? 'Rising' : 'High Tide';
  }

  const activeQuest = QUESTS.find(q => !q.completed) || QUESTS[QUESTS.length - 1];
  if (questEl) questEl.textContent = `${activeQuest.text} (${activeQuest.progress}/${activeQuest.target || 1})`;

  if (depthLabel) depthLabel.textContent = `${Math.round(STATE.cast.depth)}m`;
  if (depthFill) {
    const pct = clamp((STATE.cast.depth / 90) * 100, 0, 100);
    depthFill.style.height = `${pct}%`;
  }

  if (logList) {
    logList.innerHTML = '';
    const recentLogs = STATE.logEntries.slice(-6).reverse();
    for (const log of recentLogs) {
      const li = document.createElement('li');
      li.textContent = log;
      logList.appendChild(li);
    }
  }
}

function showBanner(title, subtitle) {
  STATE.msgBanner = { text: title, sub: subtitle, timer: 3.0 };
  const banner = document.getElementById('banner');
  if (banner) {
    banner.querySelector('h2').textContent = title;
    banner.querySelector('p').textContent = subtitle;
    banner.classList.remove('hidden');
  }
}

// --- SHOT MODES & INIT ---

function applyShotMode() {
  if (!STATE.shotMode) return;
  const titleScreen = document.getElementById('titleScreen');
  const shopPanel = document.getElementById('shopPanel');
  const journalPanel = document.getElementById('journalPanel');

  if (STATE.shotMode === 'cover') {
    if (titleScreen) titleScreen.classList.remove('hidden');
    STATE.mode = 'waiting';
    STATE.cast.bobberX = 640;
    STATE.cast.bobberY = 460;
    STATE.cast.depth = 12;
    STATE.cast.fish = SPECIES[1]; // Moonlit Guppy visible near bobber
  } else if (STATE.shotMode === 'play') {
    if (titleScreen) titleScreen.classList.add('hidden');
    STATE.mode = 'waiting';
    STATE.cast.bobberX = 700;
    STATE.cast.bobberY = 480;
    STATE.cast.depth = 22;
    STATE.cast.fish = SPECIES[4]; // Kelp Lantern close to bobber
  } else if (STATE.shotMode === 'shop') {
    if (titleScreen) titleScreen.classList.add('hidden');
    if (shopPanel) shopPanel.classList.remove('hidden');
    STATE.mode = 'shop';
  } else if (STATE.shotMode === 'journal') {
    if (titleScreen) titleScreen.classList.add('hidden');
    if (journalPanel) journalPanel.classList.remove('hidden');
    STATE.mode = 'journal';
  } else if (STATE.shotMode === 'night') {
    if (titleScreen) titleScreen.classList.add('hidden');
    STATE.weather = 'fireflies';
    STATE.clockMinutes = 1300;
    STATE.mode = 'waiting';
    STATE.cast.bobberX = 850;
    STATE.cast.bobberY = 620;
    STATE.cast.depth = 78;
    STATE.cast.fish = SPECIES.find(s => s.rarity === 'legendary') || SPECIES[13]; // Large legendary fish silhouette with glow near bobber
  }

  if (typeof renderShop === 'function') renderShop();
  if (typeof renderJournal === 'function') renderJournal();
}

function init() {
  rng = mulberry32(seed);

  // About 14 ambient fish with varied sizes (some large 60-110px)
  for (let i = 0; i < 14; i++) {
    STATE.ambientFish.push({
      x: rand(0, INTERNAL_WIDTH),
      y: rand(380, 680),
      species: pick(SPECIES),
      scale: rand(0.7, 1.8),
      vx: (rand(0, 1) > 0.5 ? 1 : -1) * rand(0.5, 1.8),
      vy: rand(-0.2, 0.2)
    });
  }

  for (let i = 0; i < 25; i++) {
    STATE.bubbles.push({
      x: rand(50, INTERNAL_WIDTH - 50),
      y: rand(360, 720),
      r: rand(1.5, 4),
      speed: rand(0.5, 2.0),
      seed: rand(0, 100)
    });
  }

  applyShotMode();
  updateHUD();

  if (typeof renderShop === 'function') renderShop();
  if (typeof renderJournal === 'function') renderJournal();

  requestAnimationFrame(mainLoop);
}

// Initialize journal counts
STATE.journalCounts = STATE.journalCounts || {};
for (const id of STATE.journalCaught) {
  STATE.journalCounts[id] = (STATE.journalCounts[id] || 0) + 1;
}

STATE.prevMode = STATE.mode;
STATE.reelingProgress = 0;
STATE.fishStamina = 100;
STATE.fishPullTimer = 0;
STATE.biteTimer = 0;
STATE.biteActive = false;
STATE.waitTimer = 0;
STATE.tensionTimeOver = 0;

let chargeDir = 1;
let holdReel = false;
let audioCtx = null;

function getAudioContext() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (AudioContext) audioCtx = new AudioContext();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
  return audioCtx;
}

function playSound(type) {
  if (!STATE.soundOn) return;
  const ac = getAudioContext();
  if (!ac) return;

  try {
    const now = ac.currentTime;
    if (type === 'whoosh') {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(150, now);
      osc.frequency.exponentialRampToValueAtTime(40, now + 0.4);
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.4);
    } else if (type === 'splash') {
      const bufferSize = ac.sampleRate * 0.2;
      const buffer = ac.createBuffer(1, bufferSize, ac.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (ac.sampleRate * 0.05));
      }
      const noise = ac.createBufferSource();
      noise.buffer = buffer;
      const filter = ac.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);
      filter.frequency.linearRampToValueAtTime(200, now + 0.2);
      const gain = ac.createGain();
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(ac.destination);
      noise.start(now);
    } else if (type === 'bite') {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.2, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.2);
    } else if (type === 'reel') {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(600 + Math.random() * 200, now);
      gain.gain.setValueAtTime(0.05, now);
      gain.gain.linearRampToValueAtTime(0.001, now + 0.05);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === 'catch') {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((freq, idx) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.1);
        gain.gain.setValueAtTime(0.2, now + idx * 0.1);
        gain.gain.linearRampToValueAtTime(0.01, now + idx * 0.1 + 0.25);
        osc.connect(gain);
        gain.connect(ac.destination);
        osc.start(now + idx * 0.1);
        osc.stop(now + idx * 0.1 + 0.25);
      });
    } else if (type === 'buy') {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.1);
      gain.gain.setValueAtTime(0.25, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.25);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === 'snap') {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(120, now);
      osc.frequency.linearRampToValueAtTime(40, now + 0.15);
      gain.gain.setValueAtTime(0.3, now);
      gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 0.15);
    }
  } catch (e) {
    // ignore
  }
}

function renderShop() {
  const shopItemsContainer = document.getElementById('shopItems');
  if (!shopItemsContainer) return;
  shopItemsContainer.innerHTML = '';

  for (const upgrade of UPGRADES) {
    const currentLvl = STATE.upgrades[upgrade.id] || 0;
    const isMax = currentLvl >= upgrade.maxLevel;
    const cost = isMax ? 0 : upgrade.costs[currentLvl];
    const canAfford = STATE.coins >= cost && !isMax;

    const card = document.createElement('div');
    card.style.cssText = 'background: rgba(10, 20, 35, 0.85); border: 1px solid rgba(100, 200, 255, 0.25); border-radius: 8px; padding: 16px; margin-bottom: 12px; display: flex; justify-content: space-between; align-items: center; color: #fff;';

    let pipsHTML = '';
    for (let i = 0; i < upgrade.maxLevel; i++) {
      pipsHTML += `<span style="display:inline-block; width:12px; height:12px; border-radius:50%; margin-right:4px; background: ${i < currentLvl ? '#44ffaa' : 'rgba(255,255,255,0.2)'};"></span>`;
    }

    card.innerHTML = `
      <div>
        <h3 style="margin:0 0 4px 0; font-size:16px; color:#aaffcc;">${upgrade.name} (Lvl ${currentLvl}/${upgrade.maxLevel})</h3>
        <p style="margin:0 0 6px 0; font-size:13px; color:#aaa;">${upgrade.desc}</p>
        <div>${pipsHTML}</div>
      </div>
      <div>
        <button class="buy-btn" data-id="${upgrade.id}" ${!canAfford ? 'disabled' : ''} style="padding:8px 16px; background:${canAfford ? '#22aa66' : '#444'}; color:#fff; border:none; border-radius:4px; cursor:${canAfford ? 'pointer' : 'not-allowed'}; font-weight:bold;">
          ${isMax ? 'MAX' : `Buy (${cost}g)`}
        </button>
      </div>
    `;
    shopItemsContainer.appendChild(card);
  }

  shopItemsContainer.querySelectorAll('.buy-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const id = e.target.getAttribute('data-id');
      buyUpgrade(id);
    });
  });
}

function buyUpgrade(id) {
  const upgrade = UPGRADES.find(u => u.id === id);
  if (!upgrade) return;
  const currentLvl = STATE.upgrades[id] || 0;
  if (currentLvl >= upgrade.maxLevel) return;
  const cost = upgrade.costs[currentLvl];
  if (STATE.coins >= cost) {
    STATE.coins -= cost;
    STATE.upgrades[id] = currentLvl + 1;
    playSound('buy');
    renderShop();
    updateHUD();
    checkQuestProgress('upgrade', STATE.upgrades[id]);
  }
}

function renderJournal() {
  const journalGrid = document.getElementById('journalGrid');
  if (!journalGrid) return;
  journalGrid.innerHTML = '';

  for (const species of SPECIES) {
    const isCaught = STATE.journalCaught.has(species.id);
    const count = STATE.journalCounts[species.id] || 0;

    const cell = document.createElement('div');
    cell.style.cssText = 'background: rgba(10, 18, 30, 0.85); border: 1px solid rgba(100, 200, 255, 0.2); border-radius: 8px; padding: 12px; text-align: center; color: #fff; position: relative;';

    if (isCaught) {
      cell.innerHTML = `
        <div style="font-weight:bold; font-size:14px; color:${species.accentColor}; margin-bottom:4px;">${species.name}</div>
        <div style="font-size:11px; color:#88ccff; text-transform:uppercase; margin-bottom:6px;">${species.rarity}</div>
        <div style="font-size:12px; color:#ccc; margin-bottom:6px;">Caught: ${count}</div>
        <div style="font-size:11px; color:#999; font-style:italic;">"${species.blurb}"</div>
      `;
    } else {
      cell.innerHTML = `
        <div style="font-weight:bold; font-size:16px; color:#555; margin-bottom:8px;">???</div>
        <div style="font-size:11px; color:#444; text-transform:uppercase; margin-bottom:6px;">Unexplored</div>
        <div style="font-size:11px; color:#444; font-style:italic;">Cast your line into the depths to discover this mysterious species.</div>
      `;
    }
    journalGrid.appendChild(cell);
  }
}

function checkQuestProgress(targetType, value, extraData = {}) {
  for (const q of QUESTS) {
    if (q.completed) continue;
    let matched = false;
    if (q.targetType === targetType) {
      if (targetType === 'count_zone' && extraData.zone === q.zone) {
        q.progress = Math.min(q.target, q.progress + 1);
        if (q.progress >= q.target) matched = true;
      } else if (targetType === 'weight' && value >= q.target) {
        q.progress = q.target;
        matched = true;
      } else if (targetType === 'rarity' && q.target.includes(value)) {
        q.progress = q.target;
        matched = true;
      } else if (targetType === 'upgrade' && value >= q.target) {
        q.progress = q.target;
        matched = true;
      } else if (targetType === 'total_count') {
        q.progress = Math.min(q.target, q.progress + 1);
        if (q.progress >= q.target) matched = true;
      } else if (targetType === 'legendary' && value === 'legendary') {
        q.progress = 1;
        matched = true;
      }
    }
    if (matched) {
      q.completed = true;
      STATE.coins += q.reward;
      showBanner('Quest Completed!', `${q.text} (+${q.reward} coins)`);
      playSound('buy');
      updateHUD();
    }
  }
}

updateGame = (dt) => {
  if (STATE.shotMode) return;

  if (STATE.mode === 'charging') {
    STATE.charge += chargeDir * dt * 1.5;
    if (STATE.charge >= 1) { STATE.charge = 1; chargeDir = -1; }
    if (STATE.charge <= 0) { STATE.charge = 0; chargeDir = 1; }
    const chargeFill = document.getElementById('chargeFill');
    const chargeWrap = document.getElementById('chargeWrap');
    if (chargeFill) chargeFill.style.width = `${STATE.charge * 100}%`;
    if (chargeWrap) chargeWrap.classList.remove('hidden');
  } else {
    const chargeWrap = document.getElementById('chargeWrap');
    if (chargeWrap) chargeWrap.classList.add('hidden');
  }

  if (STATE.mode === 'casting') {
    const rodLvl = STATE.upgrades.rod || 0;
    const maxDist = 300 + rodLvl * 80;
    const targetX = 160 + STATE.cast.power * maxDist;
    const targetY = 380 + STATE.cast.power * 250;
    STATE.cast.bobberX = lerp(STATE.cast.bobberX, targetX, dt * 8);
    STATE.cast.bobberY = lerp(STATE.cast.bobberY, targetY, dt * 8);
    STATE.cast.depth = lerp(STATE.cast.depth, STATE.cast.targetDepth, dt * 8);

    if (Math.abs(STATE.cast.bobberX - targetX) < 5) {
      STATE.mode = 'waiting';
      STATE.waitTimer = rand(3, 7);
      playSound('splash');
      for (let i = 0; i < 15; i++) {
        STATE.particles.push({
          x: STATE.cast.bobberX,
          y: STATE.cast.bobberY,
          vx: rand(-2, 2),
          vy: rand(-3, 0),
          r: rand(1, 3),
          color: '#88ddff',
          alpha: 1.0
        });
      }
    }
  }

  if (STATE.mode === 'waiting') {
    STATE.waitTimer -= dt;
    if (STATE.waitTimer <= 0) {
      const lanternLvl = STATE.upgrades.lantern || 0;
      const validSpecies = SPECIES.filter(s => STATE.cast.depth >= s.minDepth && STATE.cast.depth <= s.maxDepth);
      if (validSpecies.length === 0) validSpecies.push(SPECIES[0]);

      const weighted = [];
      for (const s of validSpecies) {
        let weight = 1;
        if (s.rarity === 'common') weight = 10;
        if (s.rarity === 'uncommon') weight = 5;
        if (s.rarity === 'rare') weight = 2 + lanternLvl * 0.5;
        if (s.rarity === 'epic') weight = 1 + lanternLvl * 0.4;
        if (s.rarity === 'legendary') weight = 0.2 + lanternLvl * 0.3;
        for (let i = 0; i < weight * 10; i++) weighted.push(s);
      }
      STATE.cast.fish = pick(weighted);
      STATE.mode = 'bite';
      STATE.biteTimer = 0.9;
      STATE.biteActive = true;
      playSound('bite');
    }
  }

  if (STATE.mode === 'bite') {
    STATE.biteTimer -= dt;
    if (STATE.biteTimer <= 0) {
      STATE.mode = 'idle';
      showBanner('Fish Escaped!', 'Too slow on the bite.');
      STATE.cast.fish = null;
      updateHUD();
    }
  }

  if (STATE.mode === 'reeling') {
    const reelLvl = STATE.upgrades.reel || 0;
    const lineLvl = STATE.upgrades.line || 0;

    if (holdReel) {
      STATE.reelingProgress += (0.15 + reelLvl * 0.03) * dt;
      STATE.tension += (18 - lineLvl * 2) * dt;
    } else {
      STATE.reelingProgress -= 0.08 * dt;
      STATE.tension -= 15 * dt;
    }
    STATE.tension = clamp(STATE.tension, 0, 120);
    STATE.reelingProgress = clamp(STATE.reelingProgress, 0, 1);

    const tensionFill = document.getElementById('tensionFill');
    const tensionWrap = document.getElementById('tensionWrap');
    if (tensionFill) tensionFill.style.width = `${(STATE.tension / 100) * 100}%`;
    if (tensionWrap) tensionWrap.classList.remove('hidden');

    if (STATE.tension > 100) {
      STATE.tensionTimeOver += dt;
      if (STATE.tensionTimeOver > 1.2) {
        STATE.mode = 'idle';
        STATE.tension = 0;
        STATE.cast.fish = null;
        if (tensionWrap) tensionWrap.classList.add('hidden');
        showBanner('Line Snapped!', 'Tension was too high for too long.');
        playSound('snap');
        updateHUD();
        return;
      }
    } else {
      STATE.tensionTimeOver = 0;
    }

    if (STATE.reelingProgress >= 1) {
      const fish = STATE.cast.fish || SPECIES[0];
      const weightRange = fish.weightKg;
      const weight = Number(rand(weightRange[0], weightRange[1]).toFixed(1));
      let value = Math.round(fish.value * (1 + (weight - weightRange[0]) / (weightRange[1] - weightRange[0]) * 0.5));
      
      STATE.coins += value;
      STATE.caughtCount++;
      STATE.journalCaught.add(fish.id);
      STATE.journalCounts[fish.id] = (STATE.journalCounts[fish.id] || 0) + 1;
      
      const zoneName = ZONES.find(z => STATE.cast.depth >= z.minDepth && STATE.cast.depth <= z.maxDepth)?.name || 'Shallows';
      STATE.logEntries.push(`Caught ${fish.name} (${weight}kg) - ${zoneName}`);

      showBanner(`Caught: ${fish.name}!`, `${weight}kg | +${value} coins (${fish.rarity.toUpperCase()})`);
      playSound('catch');

      for (let i = 0; i < 30; i++) {
        STATE.particles.push({
          x: 145,
          y: 315,
          vx: rand(-4, 4),
          vy: rand(-5, 0),
          r: rand(2, 4),
          color: fish.accentColor,
          alpha: 1.0
        });
      }

      checkQuestProgress('count_zone', 1, { zone: ZONES.find(z => STATE.cast.depth >= z.minDepth && STATE.cast.depth <= z.maxDepth)?.id });
      checkQuestProgress('weight', weight);
      checkQuestProgress('rarity', fish.rarity);
      checkQuestProgress('total_count', 1);
      checkQuestProgress('legendary', fish.rarity);

      STATE.mode = 'idle';
      STATE.tension = 0;
      STATE.cast.fish = null;
      if (tensionWrap) tensionWrap.classList.add('hidden');
      updateHUD();
    }
  } else {
    const tensionWrap = document.getElementById('tensionWrap');
    if (tensionWrap) tensionWrap.classList.add('hidden');
  }
};

drawGameExtras = (ctx) => {
  if (STATE.mode === 'charging') {
    ctx.strokeStyle = 'rgba(255, 204, 68, 0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(145, 240, 40, -Math.PI / 2, -Math.PI / 2 + STATE.charge * Math.PI * 2);
    ctx.stroke();
  }

  if (STATE.cast.fish) {
    const fishX = STATE.cast.bobberX + Math.sin(Date.now() * 0.005) * 20;
    const fishY = STATE.cast.bobberY + 28 + Math.cos(Date.now() * 0.004) * 10;
    drawFishShape(ctx, fishX, fishY, STATE.cast.fish, 0.9, false, 0.75);
  }

  if (STATE.mode === 'bite') {
    ctx.fillStyle = '#ff3333';
    ctx.font = 'bold 38px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('!', STATE.cast.bobberX, STATE.cast.bobberY - 25);

    ctx.strokeStyle = 'rgba(255, 50, 50, 0.85)';
    ctx.lineWidth = 2.5;
    const rR = ((Date.now() * 0.2) % 40);
    ctx.beginPath();
    ctx.ellipse(STATE.cast.bobberX, STATE.cast.bobberY, rR, rR * 0.35, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  if (STATE.mode === 'reeling' && STATE.cast.fish) {
    const fishCurX = lerp(STATE.cast.bobberX, 195, STATE.reelingProgress);
    const fishCurY = lerp(STATE.cast.bobberY, 390, STATE.reelingProgress);
    drawFishShape(ctx, fishCurX, fishCurY, STATE.cast.fish, 1.1, true, 0.95);
  }
};

window.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    if (STATE.mode === 'idle') {
      STATE.mode = 'charging';
      STATE.charge = 0;
      chargeDir = 1;
    } else if (STATE.mode === 'bite') {
      STATE.mode = 'reeling';
      STATE.reelingProgress = 0.2;
      STATE.tension = 20;
      holdReel = true;
      playSound('reel');
    } else if (STATE.mode === 'reeling') {
      holdReel = true;
    }
  } else if (e.code === 'KeyS') {
    const shopPanel = document.getElementById('shopPanel');
    if (shopPanel) {
      if (shopPanel.classList.contains('hidden')) {
        STATE.prevMode = STATE.mode;
        shopPanel.classList.remove('hidden');
        STATE.mode = 'shop';
        if (typeof renderShop === 'function') renderShop();
      } else {
        shopPanel.classList.add('hidden');
        STATE.mode = STATE.prevMode || 'idle';
      }
    }
  } else if (e.code === 'KeyJ') {
    const journalPanel = document.getElementById('journalPanel');
    if (journalPanel) {
      if (journalPanel.classList.contains('hidden')) {
        STATE.prevMode = STATE.mode;
        journalPanel.classList.remove('hidden');
        STATE.mode = 'journal';
        if (typeof renderJournal === 'function') renderJournal();
      } else {
        journalPanel.classList.add('hidden');
        STATE.mode = STATE.prevMode || 'idle';
      }
    }
  } else if (e.code === 'KeyM') {
    STATE.soundOn = !STATE.soundOn;
    const btnSound = document.getElementById('btnSound');
    if (btnSound) btnSound.textContent = STATE.soundOn ? 'Sound: ON' : 'Sound: OFF';
  } else if (e.code === 'Escape') {
    const shopPanel = document.getElementById('shopPanel');
    const journalPanel = document.getElementById('journalPanel');
    if (shopPanel && !shopPanel.classList.contains('hidden')) {
      shopPanel.classList.add('hidden');
      STATE.mode = STATE.prevMode || 'idle';
    }
    if (journalPanel && !journalPanel.classList.contains('hidden')) {
      journalPanel.classList.add('hidden');
      STATE.mode = STATE.prevMode || 'idle';
    }
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space') {
    if (STATE.mode === 'charging') {
      STATE.mode = 'casting';
      STATE.cast.power = STATE.charge;
      const rodLvl = STATE.upgrades.rod || 0;
      STATE.cast.targetDepth = clamp(STATE.charge * (30 + rodLvl * 12), 2, 90);
      playSound('whoosh');
    } else if (STATE.mode === 'reeling') {
      holdReel = false;
    }
  }
});

canvas.addEventListener('mousedown', (e) => {
  getAudioContext();
  if (STATE.mode === 'idle') {
    STATE.mode = 'charging';
    STATE.charge = 0;
    chargeDir = 1;
  } else if (STATE.mode === 'bite') {
    STATE.mode = 'reeling';
    STATE.reelingProgress = 0.2;
    STATE.tension = 20;
    holdReel = true;
    playSound('reel');
  } else if (STATE.mode === 'reeling') {
    holdReel = true;
  }
});

canvas.addEventListener('mouseup', (e) => {
  if (STATE.mode === 'charging') {
    STATE.mode = 'casting';
    STATE.cast.power = STATE.charge;
    const rodLvl = STATE.upgrades.rod || 0;
    STATE.cast.targetDepth = clamp(STATE.charge * (30 + rodLvl * 12), 2, 90);
    playSound('whoosh');
  } else if (STATE.mode === 'reeling') {
    holdReel = false;
  }
});

document.addEventListener('DOMContentLoaded', () => {
  const btnPlay = document.getElementById('btnPlay');
  if (btnPlay) {
    btnPlay.addEventListener('click', () => {
      const titleScreen = document.getElementById('titleScreen');
      if (titleScreen) titleScreen.classList.add('hidden');
      STATE.mode = 'idle';
      showBanner('Cast Your Line', 'Hold click or Space to charge, release to cast.');
    });
  }

  const btnShop = document.getElementById('btnShop');
  const btnShopTitle = document.getElementById('btnShopTitle');
  const btnCloseShop = document.getElementById('btnCloseShop');
  const shopPanel = document.getElementById('shopPanel');

  const openShop = () => {
    if (shopPanel) {
      STATE.prevMode = STATE.mode;
      shopPanel.classList.remove('hidden');
      STATE.mode = 'shop';
      if (typeof renderShop === 'function') renderShop();
    }
  };
  const closeShop = () => {
    if (shopPanel) {
      shopPanel.classList.add('hidden');
      STATE.mode = STATE.prevMode || 'idle';
    }
  };

  if (btnShop) btnShop.addEventListener('click', openShop);
  if (btnShopTitle) btnShopTitle.addEventListener('click', openShop);
  if (btnCloseShop) btnCloseShop.addEventListener('click', closeShop);

  const btnJournal = document.getElementById('btnJournal');
  const btnCloseJournal = document.getElementById('btnCloseJournal');
  const journalPanel = document.getElementById('journalPanel');

  const openJournal = () => {
    if (journalPanel) {
      STATE.prevMode = STATE.mode;
      journalPanel.classList.remove('hidden');
      STATE.mode = 'journal';
      if (typeof renderJournal === 'function') renderJournal();
    }
  };
  const closeJournal = () => {
    if (journalPanel) {
      journalPanel.classList.add('hidden');
      STATE.mode = STATE.prevMode || 'idle';
    }
  };

  if (btnJournal) btnJournal.addEventListener('click', openJournal);
  if (btnCloseJournal) btnCloseJournal.addEventListener('click', closeJournal);

  const btnSound = document.getElementById('btnSound');
  if (btnSound) {
    btnSound.addEventListener('click', () => {
      STATE.soundOn = !STATE.soundOn;
      btnSound.textContent = STATE.soundOn ? 'Sound: ON' : 'Sound: OFF';
    });
  }
});

init();
