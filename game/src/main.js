// Lantern Lagoon - A Dawn-to-Dusk Fishing Game
// Single-file canvas fishing experience with procedural art, day/night cycle, and economy.

(function () {
  'use strict';

  // --- 1. CONFIGURATION & CONSTANTS ---
  const V_WIDTH = 1280;
  const V_HEIGHT = 720;
  const DOCK_X = 220;
  const DOCK_Y = 460;
  const WATER_LINE = 445;

  // Species Database: procedural traits, weights, value, rarity (1 to 5)
  const SPECIES = [
    {
      id: 'moon_minnow',
      name: 'Moon Minnow',
      rarity: 1,
      minWeight: 0.4,
      maxWeight: 1.2,
      basePrice: 15,
      bodyColor: '#6ee7b7',
      bellyColor: '#e0f2fe',
      finColor: '#34d399',
      glowColor: 'rgba(110,231,183,0.35)',
      shape: 'slender',
      pattern: 'spots',
      length: 32,
      depth: 'shallow',
      desc: 'Small silvery minnow that twinkles like twilight stars.'
    },
    {
      id: 'copper_perch',
      name: 'Copper Perch',
      rarity: 2,
      minWeight: 1.5,
      maxWeight: 3.8,
      basePrice: 32,
      bodyColor: '#f97316',
      bellyColor: '#fef08a',
      finColor: '#ea580c',
      glowColor: 'rgba(249,115,22,0.3)',
      shape: 'round',
      pattern: 'stripes',
      length: 44,
      depth: 'mid',
      desc: 'A feisty bronze swimmer with fiery amber fins.'
    },
    {
      id: 'azure_trout',
      name: 'Azure Trout',
      rarity: 2,
      minWeight: 2.1,
      maxWeight: 5.4,
      basePrice: 48,
      bodyColor: '#38bdf8',
      bellyColor: '#f0f9ff',
      finColor: '#0284c7',
      glowColor: 'rgba(56,189,248,0.4)',
      shape: 'torpedo',
      pattern: 'spots',
      length: 50,
      depth: 'mid',
      desc: 'Darting river traveler known for acrobatic leaps.'
    },
    {
      id: 'lagoon_bass',
      name: 'Emerald Bass',
      rarity: 3,
      minWeight: 4.2,
      maxWeight: 9.6,
      basePrice: 85,
      bodyColor: '#10b981',
      bellyColor: '#a7f3d0',
      finColor: '#047857',
      glowColor: 'rgba(16,185,129,0.45)',
      shape: 'broad',
      pattern: 'bands',
      length: 62,
      depth: 'deep',
      desc: 'A heavy bottom-dweller with deep emerald scales.'
    },
    {
      id: 'amethyst_tetra',
      name: 'Amethyst Tetra',
      rarity: 3,
      minWeight: 1.8,
      maxWeight: 4.1,
      basePrice: 95,
      bodyColor: '#c084fc',
      bellyColor: '#f3e8ff',
      finColor: '#9333ea',
      glowColor: 'rgba(192,132,252,0.5)',
      shape: 'diamond',
      pattern: 'neon_stripe',
      length: 42,
      depth: 'mid',
      desc: 'Glows in shaded waters with an intense violet hue.'
    },
    {
      id: 'solar_pike',
      name: 'Solar Pike',
      rarity: 4,
      minWeight: 7.0,
      maxWeight: 15.8,
      basePrice: 175,
      bodyColor: '#eab308',
      bellyColor: '#fef9c3',
      finColor: '#ca8a04',
      glowColor: 'rgba(234,179,8,0.55)',
      shape: 'long',
      pattern: 'sunburst',
      length: 76,
      depth: 'deep',
      desc: 'Voracious predator blessed with golden sun armor.'
    },
    {
      id: 'golden_koi',
      name: 'Celestial Koi',
      rarity: 5,
      minWeight: 12.0,
      maxWeight: 24.5,
      basePrice: 420,
      bodyColor: '#fbbf24',
      bellyColor: '#fffbeb',
      finColor: '#f59e0b',
      glowColor: 'rgba(251,191,36,0.85)',
      shape: 'broad',
      pattern: 'koi_flow',
      length: 84,
      depth: 'deep',
      desc: 'Legendary lagoon spirit said to bring fortune to dock fishers.'
    }
  ];

  // Upgrades
  const UPGRADE_CONFIG = [
    {
      id: 'rod_power',
      name: 'Rod Backbone',
      desc: 'Reel faster & control tension',
      baseCost: 60,
      costMult: 1.8,
      maxLevel: 5,
      icon: '🎣'
    },
    {
      id: 'lure_luck',
      name: 'Prismatic Lure',
      desc: 'Attracts rarer species',
      baseCost: 75,
      costMult: 1.9,
      maxLevel: 5,
      icon: '✨'
    },
    {
      id: 'line_strength',
      name: 'Braided Silk Line',
      desc: 'Increases tension tolerance',
      baseCost: 50,
      costMult: 1.7,
      maxLevel: 5,
      icon: '🧵'
    },
    {
      id: 'bait_quality',
      name: 'Glow Nectar Bait',
      desc: 'Bites occur much faster',
      baseCost: 65,
      costMult: 1.85,
      maxLevel: 5,
      icon: '🪱'
    }
  ];

  // --- 2. SEEDED PRNG (Mulberry32) ---
  function createRNG(seed) {
    let s = seed >>> 0;
    return function () {
      s = (s + 0x6d2b79f5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t >>> 0) / 4294967296);
    };
  }

  // Check URL params for deterministic shot mode
  const urlParams = new URLSearchParams(window.location.search);
  const shotMode = urlParams.get('shot'); // 'cover', 'play', 'shop', 'night' or null
  let rng = createRNG(shotMode ? 42817 : Date.now());

  // --- 3. WEB AUDIO SYNTHESIZER ---
  class SoundFX {
    constructor() {
      this.ctx = null;
      this.muted = false;
    }

    init() {
      if (!this.ctx && typeof AudioContext !== 'undefined') {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    playCast() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(450, t);
      osc.frequency.exponentialRampToValueAtTime(160, t + 0.28);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.linearRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    }

    playSplash() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const bufferSize = this.ctx.sampleRate * 0.2;
      const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3));
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, t);
      filter.frequency.linearRampToValueAtTime(250, t + 0.2);
      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.2);
      noise.connect(filter);
      filter.connect(gain);
      gain.connect(this.ctx.destination);
      noise.start(t);
    }

    playBite() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(680, t);
      osc.frequency.setValueAtTime(890, t + 0.08);
      gain.gain.setValueAtTime(0.25, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.25);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    }

    playCatch() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
      freqs.forEach((f, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, t + i * 0.07);
        gain.gain.setValueAtTime(0, t + i * 0.07);
        gain.gain.linearRampToValueAtTime(0.2, t + i * 0.07 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, t + i * 0.07 + 0.35);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(t + i * 0.07);
        osc.stop(t + i * 0.07 + 0.36);
      });
    }

    playClick() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(1100, t);
      osc.frequency.linearRampToValueAtTime(800, t + 0.04);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.linearRampToValueAtTime(0.001, t + 0.04);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.04);
    }

    playSnap() {
      if (this.muted || !this.ctx) return;
      const t = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.linearRampToValueAtTime(60, t + 0.15);
      gain.gain.setValueAtTime(0.3, t);
      gain.gain.linearRampToValueAtTime(0.01, t + 0.15);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.16);
    }
  }

  const sfx = new SoundFX();

  // --- 4. GAME STATE & ENTITIES ---
  const state = {
    coins: 45,
    catches: 0,
    totalWeight: 0,
    streak: 0,
    dayTime: 0.15, // 0 = dawn, 0.25 = midday, 0.6 = dusk, 0.85 = night
    daySpeed: 0.0055, // 1 full day is ~3 minutes
    weather: 'clear', // 'clear', 'breeze', 'rain', 'mist'
    weatherTimer: 25,
    paused: false,
    showHelp: false,

    // Depth Zone: 'shallow', 'coral', 'abyss'
    activeZone: shotMode === 'cover' || shotMode === 'night' ? 'abyss' : 'shallow',

    upgrades: {
      rod_power: 0,
      lure_luck: 0,
      line_strength: 0,
      bait_quality: 0
    },

    catchLog: [
      { name: 'Azure Trout', weight: 3.4, value: 48 + 48, rarity: 2, time: '08:14' },
      { name: 'Copper Perch', weight: 2.1, value: 32 + 48, rarity: 2, time: '09:02' },
      { name: 'Moon Minnow', weight: 0.8, value: 15 + 48, rarity: 1, time: '09:41' }
    ],

    quests: [
      { id: 'q1', text: 'Land 5 Lagoon Fish', target: 5, current: 3, reward: 75, done: false },
      { id: 'q2', text: 'Catch a 3★ or Higher', target: 1, current: 0, reward: 110, done: false },
      { id: 'q3', text: 'Accumulate 250 Coins', target: 250, current: 45, done: false }
    ],

    // Fisher & Casting
    castState: 'idle', // 'idle', 'charging', 'flying', 'floating', 'biting', 'hooked', 'celebrating'
    castPower: 0,
    castDir: 1,
    targetX: 620,
    targetY: 530,

    bobber: {
      x: 0,
      y: 0,
      startX: 0,
      startY: 0,
      targetX: 0,
      targetY: 0,
      t: 0,
      bobTimer: 0,
      active: false
    },

    // Reeling minigame
    hookedFish: null,
    tension: 0.35, // 0 to 1, sweet spot 0.45 - 0.75
    distance: 1.0, // 1.0 = far, 0 = landed
    fishFightTimer: 0,
    fishFightDir: 0,
    catchCard: null, // Card preview timer

    // Visuals & particles
    particles: [],
    ripples: [],
    fireflies: [],
    swimmingFishes: [],
    birds: []
  };

  // Pre-seed swimming fish in lagoon
  function initSwimmingFish() {
    state.swimmingFishes = [];
    for (let i = 0; i < 7; i++) {
      const sp = SPECIES[Math.floor(rng() * (SPECIES.length - 1))];
      state.swimmingFishes.push({
        species: sp,
        x: 380 + rng() * 780,
        y: WATER_LINE + 45 + rng() * 200,
        baseY: WATER_LINE + 45 + rng() * 200,
        vx: (rng() > 0.5 ? 1 : -1) * (18 + rng() * 22),
        phase: rng() * Math.PI * 2,
        scale: 0.65 + rng() * 0.45,
        targetBobber: false
      });
    }
  }

  // Pre-seed ambient fireflies
  function initFireflies() {
    state.fireflies = [];
    for (let i = 0; i < 30; i++) {
      state.fireflies.push({
        x: rng() * V_WIDTH,
        y: 200 + rng() * 480,
        vx: (rng() - 0.5) * 15,
        vy: (rng() - 0.5) * 12,
        phase: rng() * Math.PI * 2,
        size: 1.5 + rng() * 2.5
      });
    }
  }

  // --- 5. MATH & PROCEDURAL DRAWING HELPERS ---
  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function drawRoundedRect(ctx, x, y, width, height, radius) {
    ctx.beginPath();
    ctx.moveTo(x + radius, y);
    ctx.lineTo(x + width - radius, y);
    ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
    ctx.lineTo(x + width, y + height - radius);
    ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
    ctx.lineTo(x + radius, y + height);
    ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
    ctx.lineTo(x, y + radius);
    ctx.quadraticCurveTo(x, y, x + radius, y);
    ctx.closePath();
  }

  // --- 6. PROCEDURAL DETAILED FISH DRAWING ---
  function drawFish(ctx, x, y, angle, scale, sp, swimPhase = 0, leaping = false) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);

    const len = sp.length;
    const bodyW = len * (sp.shape === 'broad' ? 0.42 : sp.shape === 'round' ? 0.38 : 0.26);
    const tailWave = Math.sin(swimPhase) * 6;

    // Bioluminescent soft halo if high rarity or glowing species
    if (sp.rarity >= 3 || sp.id === 'moon_minnow') {
      const glowGrad = ctx.createRadialGradient(0, 0, len * 0.2, 0, 0, len * 0.9);
      glowGrad.addColorStop(0, sp.glowColor);
      glowGrad.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glowGrad;
      ctx.beginPath();
      ctx.arc(0, 0, len * 0.85, 0, Math.PI * 2);
      ctx.fill();
    }

    // Caudal Fin (Tail)
    ctx.fillStyle = sp.finColor;
    ctx.beginPath();
    const tailBaseX = -len * 0.48;
    ctx.moveTo(tailBaseX, 0);
    ctx.quadraticCurveTo(tailBaseX - 16, tailWave - 14, tailBaseX - 24, tailWave - 20);
    ctx.quadraticCurveTo(tailBaseX - 18, tailWave, tailBaseX - 26, tailWave);
    ctx.quadraticCurveTo(tailBaseX - 18, tailWave, tailBaseX - 24, tailWave + 20);
    ctx.quadraticCurveTo(tailBaseX - 16, tailWave + 14, tailBaseX, 0);
    ctx.fill();

    // Dorsal Fin
    ctx.beginPath();
    ctx.moveTo(-len * 0.2, -bodyW * 0.85);
    ctx.quadraticCurveTo(0, -bodyW * 1.6, len * 0.15, -bodyW * 0.7);
    ctx.lineTo(-len * 0.1, -bodyW * 0.7);
    ctx.fill();

    // Ventral & Anal Fins
    ctx.beginPath();
    ctx.moveTo(-len * 0.15, bodyW * 0.85);
    ctx.quadraticCurveTo(-len * 0.05, bodyW * 1.5, len * 0.08, bodyW * 0.7);
    ctx.fill();

    // Main Body Gradient
    const bodyGrad = ctx.createLinearGradient(0, -bodyW, 0, bodyW);
    bodyGrad.addColorStop(0, sp.bodyColor);
    bodyGrad.addColorStop(0.65, sp.bodyColor);
    bodyGrad.addColorStop(1, sp.bellyColor);

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    // Head / snout at +len*0.5, tail at -len*0.5
    ctx.moveTo(len * 0.5, 0);
    ctx.bezierCurveTo(len * 0.35, -bodyW * 1.1, -len * 0.25, -bodyW * 0.95, -len * 0.48, 0);
    ctx.bezierCurveTo(-len * 0.25, bodyW * 0.95, len * 0.35, bodyW * 1.1, len * 0.5, 0);
    ctx.fill();

    // Distinct Patterns
    ctx.save();
    ctx.clip(); // clip pattern to fish body
    if (sp.pattern === 'stripes' || sp.pattern === 'bands') {
      ctx.strokeStyle = 'rgba(0,0,0,0.22)';
      ctx.lineWidth = 3.5;
      for (let sx = -len * 0.3; sx <= len * 0.25; sx += 11) {
        ctx.beginPath();
        ctx.moveTo(sx - 4, -bodyW * 1.2);
        ctx.lineTo(sx + 4, bodyW * 1.2);
        ctx.stroke();
      }
    } else if (sp.pattern === 'spots') {
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      for (let i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.25 + i * 8, -4 + (i % 2) * 8, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (sp.pattern === 'neon_stripe') {
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-len * 0.4, 0);
      ctx.lineTo(len * 0.3, 0);
      ctx.stroke();
    } else if (sp.pattern === 'koi_flow') {
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(len * 0.1, -bodyW * 0.25, 9, 5, 0.4, 0, Math.PI * 2);
      ctx.ellipse(-len * 0.15, bodyW * 0.15, 12, 6, -0.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(-len * 0.05, -bodyW * 0.1, 7, 4, 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Pectoral Fin (translucent & expressive)
    ctx.fillStyle = sp.finColor;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.moveTo(len * 0.18, 2);
    ctx.quadraticCurveTo(len * 0.05, 12 + Math.sin(swimPhase * 1.4) * 4, -len * 0.05, 7);
    ctx.fill();
    ctx.globalAlpha = 1.0;

    // Eye: outer ring, cornea, shiny highlight
    const eyeX = len * 0.36;
    const eyeY = -bodyW * 0.28;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX, eyeY, 4.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(eyeX + 0.8, eyeY, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(eyeX + 1.6, eyeY - 1.2, 1.1, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  // --- 7. ENVIRONMENT & DAY/NIGHT RENDERERS ---
  function getTimeColor(t) {
    let skyTop, skyBottom, waterTop, waterBottom, sunMoonColor, sunAlpha, moonAlpha, ambientLight;

    if (t < 0.25) {
      const f = t / 0.25;
      skyTop = interpolateColor([30, 27, 75], [56, 189, 248], f);
      skyBottom = interpolateColor([251, 146, 60], [224, 242, 254], f);
      waterTop = interpolateColor([30, 58, 95], [14, 116, 144], f);
      waterBottom = interpolateColor([10, 25, 47], [6, 40, 61], f);
      sunMoonColor = 'rgba(253, 224, 71, 0.9)';
      sunAlpha = 0.85;
      moonAlpha = 0.1;
      ambientLight = 0.7 + f * 0.3;
    } else if (t < 0.55) {
      const f = (t - 0.25) / 0.3;
      skyTop = interpolateColor([56, 189, 248], [14, 165, 233], f);
      skyBottom = interpolateColor([224, 242, 254], [254, 243, 199], f);
      waterTop = interpolateColor([14, 116, 144], [13, 148, 136], f);
      waterBottom = interpolateColor([6, 40, 61], [4, 47, 46], f);
      sunMoonColor = 'rgba(254, 240, 138, 0.95)';
      sunAlpha = 1.0;
      moonAlpha = 0;
      ambientLight = 1.0;
    } else if (t < 0.8) {
      const f = (t - 0.55) / 0.25;
      skyTop = interpolateColor([14, 165, 233], [49, 16, 74], f);
      skyBottom = interpolateColor([254, 243, 199], [236, 72, 153], f);
      waterTop = interpolateColor([13, 148, 136], [76, 29, 100], f);
      waterBottom = interpolateColor([4, 47, 46], [20, 10, 40], f);
      sunMoonColor = 'rgba(251, 146, 60, 0.95)';
      sunAlpha = 1.0 - f * 0.7;
      moonAlpha = f * 0.6;
      ambientLight = 0.9 - f * 0.45;
    } else {
      const f = (t - 0.8) / 0.2;
      skyTop = interpolateColor([49, 16, 74], [10, 15, 30], f);
      skyBottom = interpolateColor([236, 72, 153], [24, 24, 54], f);
      waterTop = interpolateColor([76, 29, 100], [12, 20, 45], f);
      waterBottom = interpolateColor([20, 10, 40], [5, 8, 22], f);
      sunMoonColor = 'rgba(241, 245, 249, 0.95)';
      sunAlpha = 0;
      moonAlpha = 0.95;
      ambientLight = 0.45;
    }

    return { skyTop, skyBottom, waterTop, waterBottom, sunMoonColor, sunAlpha, moonAlpha, ambientLight };
  }

  function interpolateColor(c1, c2, factor) {
    const r = Math.round(lerp(c1[0], c2[0], factor));
    const g = Math.round(lerp(c1[1], c2[1], factor));
    const b = Math.round(lerp(c1[2], c2[2], factor));
    return `rgb(${r},${g},${b})`;
  }

  function renderBackground(ctx, env, timeSec) {
    const skyGrad = ctx.createLinearGradient(0, 0, 0, WATER_LINE);
    skyGrad.addColorStop(0, env.skyTop);
    skyGrad.addColorStop(1, env.skyBottom);
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, V_WIDTH, WATER_LINE);

    if (state.dayTime > 0.65) {
      const starAlpha = (state.dayTime - 0.65) / 0.35;
      ctx.fillStyle = `rgba(255, 255, 255, ${0.85 * starAlpha})`;
      for (let i = 0; i < 45; i++) {
        const sx = ((i * 12347) % V_WIDTH);
        const sy = ((i * 7321) % (WATER_LINE - 90));
        const tw = (Math.sin(timeSec * 2 + i) + 1) * 0.5;
        ctx.fillRect(sx, sy, 1.2 + tw * 1.3, 1.2 + tw * 1.3);
      }
    }

    // Shift celestial body right/down so it is not hidden behind HUD
    const orbX = V_WIDTH * (0.32 + state.dayTime * 0.58);
    const orbY = 120 + Math.sin(state.dayTime * Math.PI) * -25;

    if (env.sunAlpha > 0.05) {
      const sunGlow = ctx.createRadialGradient(orbX, orbY, 15, orbX, orbY, 120);
      sunGlow.addColorStop(0, env.sunMoonColor);
      sunGlow.addColorStop(0.4, 'rgba(254, 215, 170, 0.35)');
      sunGlow.addColorStop(1, 'rgba(254, 215, 170, 0)');
      ctx.fillStyle = sunGlow;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 120, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#fffbeb';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 26, 0, Math.PI * 2);
      ctx.fill();
    } else if (env.moonAlpha > 0.05) {
      const moonGlow = ctx.createRadialGradient(orbX, orbY, 12, orbX, orbY, 90);
      moonGlow.addColorStop(0, 'rgba(224, 231, 255, 0.6)');
      moonGlow.addColorStop(0.5, 'rgba(199, 210, 254, 0.2)');
      moonGlow.addColorStop(1, 'rgba(199, 210, 254, 0)');
      ctx.fillStyle = moonGlow;
      ctx.beginPath();
      ctx.arc(orbX, orbY, 90, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(orbX, orbY, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = env.skyTop;
      ctx.beginPath();
      ctx.arc(orbX - 8, orbY - 4, 18, 0, Math.PI * 2);
      ctx.fill();
    }

    renderMountains(ctx, WATER_LINE - 40, '#1e1b4b', 0.25, 0.45);
    renderMountains(ctx, WATER_LINE - 15, '#0f172a', 0.55, 0.7);
    renderTreeline(ctx, WATER_LINE - 2);

    const waterGrad = ctx.createLinearGradient(0, WATER_LINE, 0, V_HEIGHT);
    waterGrad.addColorStop(0, env.waterTop);
    waterGrad.addColorStop(1, env.waterBottom);
    ctx.fillStyle = waterGrad;
    ctx.fillRect(0, WATER_LINE, V_WIDTH, V_HEIGHT - WATER_LINE);

    renderGodRays(ctx, orbX, timeSec);
    renderUnderwaterScenery(ctx, timeSec);
    renderWaterSurface(ctx, timeSec, env);

    // Night shot only: huge dark fish silhouette underwater right side
    if (shotMode === 'night' || state.dayTime >= 0.82) {
      ctx.save();
      ctx.fillStyle = 'rgba(2, 6, 23, 0.45)';
      ctx.beginPath();
      const nx = V_WIDTH - 280;
      const ny = WATER_LINE + 160;
      ctx.ellipse(nx, ny, 140, 55, -0.15, 0, Math.PI * 2);
      ctx.fill();
      // Giant tail silhouette
      ctx.beginPath();
      ctx.moveTo(nx + 130, ny);
      ctx.lineTo(nx + 190, ny - 45);
      ctx.lineTo(nx + 180, ny + 45);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  function renderMountains(ctx, baseY, color, speedFactor, heightFactor) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= V_WIDTH; x += 40) {
      const y = baseY - Math.sin((x * 0.0035) + speedFactor * 5) * (90 * heightFactor)
                      - Math.cos((x * 0.008) + speedFactor) * (45 * heightFactor);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(V_WIDTH, baseY + 120);
    ctx.lineTo(0, baseY + 120);
    ctx.fill();
  }

  function renderTreeline(ctx, baseY) {
    ctx.fillStyle = '#061320';
    ctx.beginPath();
    ctx.moveTo(0, baseY);
    for (let x = 0; x <= V_WIDTH; x += 16) {
      const h = 18 + Math.sin(x * 0.05) * 8 + Math.cos(x * 0.12) * 6;
      ctx.lineTo(x - 6, baseY);
      ctx.lineTo(x, baseY - h);
      ctx.lineTo(x + 6, baseY);
    }
    ctx.fill();

    const mistGrad = ctx.createLinearGradient(0, baseY - 20, 0, baseY + 6);
    mistGrad.addColorStop(0, 'rgba(255,255,255,0)');
    mistGrad.addColorStop(0.5, 'rgba(224,242,254,0.18)');
    mistGrad.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mistGrad;
    ctx.fillRect(0, baseY - 20, V_WIDTH, 26);
  }

  function renderGodRays(ctx, sunX, timeSec) {
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    for (let i = 0; i < 5; i++) {
      const angle = 0.28 + Math.sin(timeSec * 0.4 + i * 1.3) * 0.05;
      const rx = sunX * 0.6 + i * 160;
      const rayGrad = ctx.createLinearGradient(rx, WATER_LINE, rx + Math.tan(angle) * 280, V_HEIGHT);
      const intensity = (0.04 + Math.sin(timeSec * 0.8 + i) * 0.02) * (state.dayTime < 0.75 ? 1 : 0.2);
      rayGrad.addColorStop(0, `rgba(254, 240, 138, ${intensity * 1.5})`);
      rayGrad.addColorStop(1, 'rgba(254, 240, 138, 0)');

      ctx.fillStyle = rayGrad;
      ctx.beginPath();
      ctx.moveTo(rx - 25, WATER_LINE);
      ctx.lineTo(rx + 25, WATER_LINE);
      ctx.lineTo(rx + 90 + Math.tan(angle) * 320, V_HEIGHT);
      ctx.lineTo(rx - 40 + Math.tan(angle) * 320, V_HEIGHT);
      ctx.fill();
    }
    ctx.restore();
  }

  function renderUnderwaterScenery(ctx, timeSec) {
    ctx.fillStyle = '#03171d';
    ctx.beginPath();
    ctx.moveTo(260, V_HEIGHT);
    for (let x = 260; x <= V_WIDTH; x += 50) {
      const ry = V_HEIGHT - 35 - Math.sin(x * 0.015) * 18 - Math.cos(x * 0.03) * 8;
      ctx.lineTo(x, ry);
    }
    ctx.lineTo(V_WIDTH, V_HEIGHT);
    ctx.fill();

    for (let k = 0; k < 9; k++) {
      const kx = 340 + k * 105;
      const sway = Math.sin(timeSec * 1.2 + k) * 14;
      ctx.strokeStyle = k % 2 === 0 ? 'rgba(52, 211, 153, 0.45)' : 'rgba(14, 165, 233, 0.35)';
      ctx.lineWidth = 4.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(kx, V_HEIGHT - 10);
      ctx.quadraticCurveTo(kx + sway * 0.6, V_HEIGHT - 70, kx + sway, V_HEIGHT - 140);
      ctx.stroke();

      ctx.fillStyle = k % 2 === 0 ? '#6ee7b7' : '#7dd3fc';
      ctx.beginPath();
      ctx.arc(kx + sway, V_HEIGHT - 142, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function renderWaterSurface(ctx, timeSec, env) {
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 1.5;
    for (let row = 0; row < 4; row++) {
      const y = WATER_LINE + row * 6;
      ctx.beginPath();
      for (let x = 0; x <= V_WIDTH; x += 20) {
        const offset = Math.sin((x * 0.02) + timeSec * 2.5 + row * 1.2) * 2.2;
        if (x === 0) ctx.moveTo(x, y + offset);
        else ctx.lineTo(x, y + offset);
      }
      ctx.stroke();
    }

    ctx.fillStyle = 'rgba(0, 0, 0, 0.32)';
    ctx.beginPath();
    ctx.ellipse(130, WATER_LINE + 16, 140, 20, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // --- 8. DOCK, FISHER, AND LANTERN RENDERING ---
  function renderDockAndFisher(ctx, timeSec) {
    ctx.fillStyle = '#27170e';
    ctx.fillRect(80, WATER_LINE - 20, 18, 140);
    ctx.fillRect(170, WATER_LINE - 10, 20, 150);
    ctx.fillRect(235, WATER_LINE + 5, 22, 130);

    ctx.fillStyle = '#14532d';
    ctx.fillRect(78, WATER_LINE + 20, 22, 12);
    ctx.fillRect(168, WATER_LINE + 28, 24, 14);

    const dockGrad = ctx.createLinearGradient(0, DOCK_Y - 40, DOCK_X + 40, DOCK_Y + 25);
    dockGrad.addColorStop(0, '#593821');
    dockGrad.addColorStop(0.5, '#452a18');
    dockGrad.addColorStop(1, '#2e1b0e');
    ctx.fillStyle = dockGrad;

    ctx.beginPath();
    ctx.moveTo(0, DOCK_Y - 35);
    ctx.lineTo(DOCK_X + 35, DOCK_Y - 20);
    ctx.lineTo(DOCK_X + 25, DOCK_Y + 15);
    ctx.lineTo(0, DOCK_Y + 25);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#1e1108';
    ctx.lineWidth = 2;
    for (let px = 25; px < DOCK_X + 30; px += 28) {
      ctx.beginPath();
      ctx.moveTo(px, DOCK_Y - 30);
      ctx.lineTo(px - 10, DOCK_Y + 20);
      ctx.stroke();
    }

    const poleX = 65;
    const poleTopY = DOCK_Y - 145;
    ctx.strokeStyle = '#1c1917';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(poleX, DOCK_Y - 20);
    ctx.lineTo(poleX, poleTopY);
    ctx.lineTo(poleX + 28, poleTopY - 12);
    ctx.stroke();

    const lanX = poleX + 28;
    const lanY = poleTopY - 2;
    const lanternGlowAlpha = state.dayTime > 0.5 ? 0.75 : 0.3;
    const flicker = Math.sin(timeSec * 7) * 0.08 + Math.cos(timeSec * 13) * 0.04;

    const halo = ctx.createRadialGradient(lanX, lanY + 16, 5, lanX, lanY + 16, 170);
    halo.addColorStop(0, `rgba(251, 191, 36, ${lanternGlowAlpha + flicker})`);
    halo.addColorStop(0.4, `rgba(245, 158, 11, ${(lanternGlowAlpha + flicker) * 0.4})`);
    halo.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(lanX, lanY + 16, 170, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fbbf24';
    ctx.fillRect(lanX - 8, lanY + 6, 16, 20);
    ctx.strokeStyle = '#292524';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(lanX - 8, lanY + 6, 16, 20);

    ctx.fillStyle = '#1c1917';
    ctx.beginPath();
    ctx.moveTo(lanX - 12, lanY + 6);
    ctx.lineTo(lanX, lanY - 3);
    ctx.lineTo(lanX + 12, lanY + 6);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(lanX - 10, lanY + 26, 20, 5);

    renderFisherFigure(ctx, timeSec);
  }

  function renderFisherFigure(ctx, timeSec) {
    const fx = DOCK_X - 45;
    const fy = DOCK_Y - 25;

    ctx.fillStyle = '#1e293b';
    ctx.fillRect(fx - 14, fy + 12, 12, 22);
    ctx.fillRect(fx + 2, fy + 12, 12, 22);

    ctx.fillStyle = '#d97706';
    ctx.beginPath();
    ctx.roundRect(fx - 16, fy - 22, 32, 35, 6);
    ctx.fill();

    ctx.fillStyle = '#fed7aa';
    ctx.beginPath();
    ctx.arc(fx, fy - 32, 11, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#854d0e';
    ctx.beginPath();
    ctx.ellipse(fx, fy - 40, 22, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(fx - 11, fy - 48, 22, 10);

    const rodBaseX = fx + 10;
    const rodBaseY = fy - 14;

    let tipX = rodBaseX + 80;
    let tipY = rodBaseY - 95;
    let bendX = rodBaseX + 45;
    let bendY = rodBaseY - 70;

    if (state.castState === 'charging') {
      tipX = rodBaseX - 35;
      tipY = rodBaseY - 75;
      bendX = rodBaseX - 15;
    } else if (state.castState === 'hooked') {
      const pull = state.tension * 55;
      tipX = rodBaseX + 75 + pull * 0.4;
      tipY = rodBaseY - 60 + pull;
      bendX = rodBaseX + 50 + pull * 0.2;
      bendY = rodBaseY - 90;
    }

    ctx.strokeStyle = '#b45309';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx + 2, fy - 15);
    ctx.lineTo(rodBaseX + 8, rodBaseY - 2);
    ctx.stroke();

    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rodBaseX, rodBaseY);
    ctx.quadraticCurveTo(bendX, bendY, tipX, tipY);
    ctx.stroke();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(tipX, tipY, 3, 0, Math.PI * 2);
    ctx.stroke();

    renderFishingLine(ctx, tipX, tipY);
  }

  function renderFishingLine(ctx, tipX, tipY) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.3;

    if (state.castState === 'floating' || state.castState === 'biting') {
      const bx = state.bobber.x;
      const by = state.bobber.y;
      const sag = 25 + Math.sin(Date.now() * 0.003) * 5;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo((tipX + bx) * 0.5, Math.max(tipY, by) - 30 + sag, bx, by);
      ctx.stroke();
    } else if (state.castState === 'flying') {
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo((tipX + state.bobber.x) * 0.5, tipY - 40, state.bobber.x, state.bobber.y);
      ctx.stroke();
    } else if (state.castState === 'hooked') {
      const hx = state.bobber.x;
      const hy = state.bobber.y;
      const jitter = (Math.random() - 0.5) * (state.tension * 4);
      ctx.strokeStyle = state.tension > 0.8 ? '#f87171' : 'rgba(255,255,255,0.95)';
      ctx.lineWidth = state.tension > 0.8 ? 2 : 1.4;
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.lineTo((tipX + hx) * 0.5 + jitter, (tipY + hy) * 0.5 + jitter);
      ctx.lineTo(hx, hy);
      ctx.stroke();
    } else if (state.castState === 'celebrating' && state.hookedFish) {
      const fx = state.hookedFish.jumpX || state.bobber.x;
      const fy = state.hookedFish.jumpY || (WATER_LINE - 80);
      ctx.beginPath();
      ctx.moveTo(tipX, tipY);
      ctx.quadraticCurveTo((tipX + fx) * 0.5, tipY - 30, fx, fy);
      ctx.stroke();
    }
    ctx.restore();
  }

  // --- 9. BOBBER & REELING MECHANICS ---
  function renderBobber(ctx, timeSec) {
    if (state.castState === 'idle' || state.castState === 'charging') return;

    const bx = state.bobber.x;
    const by = state.bobber.y;

    ctx.save();
    if (state.castState !== 'flying') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(bx, WATER_LINE + 3, 10, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    const dip = state.castState === 'biting' ? Math.sin(timeSec * 22) * 5 + 4 : 0;

    ctx.translate(bx, by + dip);
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -4, 7, Math.PI, 0, false);
    ctx.fill();

    ctx.fillStyle = '#f8fafc';
    ctx.beginPath();
    ctx.arc(0, -4, 7, 0, Math.PI, false);
    ctx.fill();

    ctx.strokeStyle = '#000000';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, -4);
    ctx.stroke();

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(0, -12, 3, 0, Math.PI * 2);
    ctx.fill();

    if (state.castState === 'biting') {
      ctx.restore();
      ctx.save();

      const ringScale = (timeSec * 3) % 1;
      ctx.strokeStyle = `rgba(239, 68, 68, ${1 - ringScale})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(bx, WATER_LINE + 4, 15 + ringScale * 40, 5 + ringScale * 14, 0, 0, Math.PI * 2);
      ctx.stroke();

      const bubbleY = by - 36 + Math.sin(timeSec * 15) * 3;
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      drawRoundedRect(ctx, bx - 14, bubbleY - 14, 28, 26, 8);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#dc2626';
      ctx.font = 'bold 18px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', bx, bubbleY);
      ctx.restore();
      return;
    }

    ctx.restore();
  }

  function startCast(power) {
    sfx.playCast();
    state.castState = 'flying';
    state.castPower = power;
    state.bobber.startX = DOCK_X + 20;
    state.bobber.startY = DOCK_Y - 90;
    state.bobber.targetX = DOCK_X + 160 + power * 540;
    state.bobber.targetY = WATER_LINE + 15 + (rng() - 0.5) * 20;
    state.bobber.t = 0;
  }

  function updateBobberFlight(dt) {
    state.bobber.t += dt * 1.6;
    if (state.bobber.t >= 1) {
      state.bobber.t = 1;
      state.bobber.x = state.bobber.targetX;
      state.bobber.y = state.bobber.targetY;
      state.castState = 'floating';
      sfx.playSplash();

      createSplash(state.bobber.x, WATER_LINE + 5, 18);
      createRipple(state.bobber.x, WATER_LINE + 5);

      const baitReduction = state.upgrades.bait_quality * 0.7;
      state.biteTimer = Math.max(1.8, 4.5 + rng() * 3.5 - baitReduction);
    } else {
      const t = state.bobber.t;
      state.bobber.x = lerp(state.bobber.startX, state.bobber.targetX, t);
      const heightArc = Math.sin(t * Math.PI) * 190;
      state.bobber.y = lerp(state.bobber.startY, state.bobber.targetY, t) - heightArc;
    }
  }

  function triggerBite() {
    state.castState = 'biting';
    state.biteWindow = 1.35;
    sfx.playBite();
  }

  function hookFish() {
    const luck = state.upgrades.lure_luck;
    let pool = SPECIES.slice();
    if (state.activeZone === 'shallow') {
      pool = pool.filter(s => s.depth === 'shallow' || s.rarity <= 2);
    } else if (state.activeZone === 'coral') {
      pool = pool.filter(s => s.depth === 'mid' || s.rarity <= 3);
    } else if (state.activeZone === 'abyss') {
      pool = pool.filter(s => s.depth === 'deep' || s.rarity >= 2);
    }
    if (pool.length === 0) pool = SPECIES.slice();

    if (luck >= 2) pool = pool.concat(SPECIES.filter(s => s.rarity >= 3));
    if (luck >= 4) pool = pool.concat(SPECIES.filter(s => s.rarity >= 4));

    const selectedSp = pool[Math.floor(rng() * pool.length)];
    const weight = +(selectedSp.minWeight + rng() * (selectedSp.maxWeight - selectedSp.minWeight)).toFixed(2);
    
    // Tide multiplier based on clock
    const tideVal = 1.0 + Math.sin(state.dayTime * Math.PI * 2) * 0.6;
    const clampedTide = +clamp(tideVal, 1.0, 2.2).toFixed(1);
    const zoneMult = state.activeZone === 'abyss' ? 1.3 : state.activeZone === 'coral' ? 1.15 : 1.0;
    const value = Math.round(selectedSp.basePrice * (weight / selectedSp.minWeight) * clampedTide * zoneMult + 48);

    state.hookedFish = {
      species: selectedSp,
      weight,
      value,
      strength: 0.8 + selectedSp.rarity * 0.45,
      swimPhase: 0,
      jumpX: state.bobber.x,
      jumpY: WATER_LINE - 20
    };

    state.castState = 'hooked';
    state.distance = 1.0;
    state.tension = 0.45;
    state.fishFightTimer = 0;
    state.fishFightDir = rng() > 0.5 ? 1 : -1;
    createSplash(state.bobber.x, WATER_LINE + 5, 20);
  }

  function updateReeling(dt, isHoldingReel) {
    if (!state.hookedFish) return;

    const fish = state.hookedFish;
    fish.swimPhase += dt * 14;

    state.fishFightTimer -= dt;
    if (state.fishFightTimer <= 0) {
      state.fishFightTimer = 1.0 + rng() * 1.5;
      state.fishFightDir = rng() > 0.4 ? 1 : -1;
    }

    const rodPwr = 1 + state.upgrades.rod_power * 0.28;
    const lineStr = 1 + state.upgrades.line_strength * 0.3;

    if (isHoldingReel) {
      state.tension += (0.65 * dt) / lineStr;
      state.distance -= (0.28 * dt * rodPwr) / (fish.strength * 0.8);
      state.bobber.x = lerp(DOCK_X + 60, state.bobber.targetX, state.distance);
    } else {
      state.tension -= 0.55 * dt;
      if (state.fishFightDir > 0) {
        state.distance += 0.08 * dt * fish.strength;
      }
    }

    if (state.fishFightDir > 0) {
      state.tension += (0.42 * dt * fish.strength) / lineStr;
    }

    state.tension = clamp(state.tension, 0, 1.25);
    state.distance = clamp(state.distance, 0, 1.2);

    if (state.tension >= 1.05) {
      sfx.playSnap();
      createSplash(state.bobber.x, WATER_LINE + 5, 25);
      state.castState = 'idle';
      state.hookedFish = null;
      state.streak = 0;
      return;
    }

    if (state.distance <= 0.08) {
      landFish();
    }
  }

  function landFish() {
    sfx.playCatch();
    const fish = state.hookedFish;
    state.castState = 'celebrating';

    state.coins += fish.value;
    state.catches += 1;
    state.totalWeight = +(state.totalWeight + fish.weight).toFixed(1);
    state.streak += 1;

    const hours = Math.floor(6 + state.dayTime * 16);
    const mins = Math.floor(((state.dayTime * 16) % 1) * 60);
    const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;

    state.catchLog.unshift({
      name: fish.species.name,
      weight: fish.weight,
      value: fish.value,
      rarity: fish.species.rarity,
      time: timeStr
    });
    if (state.catchLog.length > 6) state.catchLog.pop();

    checkQuests(fish);

    createSplash(DOCK_X + 80, WATER_LINE - 20, 35);
    createCatchCelebration(fish);

    state.catchCard = {
      fish,
      timer: 3.5,
      x: V_WIDTH * 0.5,
      y: V_HEIGHT * 0.42
    };
  }

  function checkQuests(fish) {
    state.quests.forEach(q => {
      if (q.done) return;
      if (q.id === 'q1') {
        q.current = state.catches;
      } else if (q.id === 'q2' && fish.species.rarity >= 3) {
        q.current = 1;
      } else if (q.id === 'q3') {
        q.current = state.coins;
      }

      if (q.current >= q.target) {
        q.done = true;
        state.coins += q.reward;
      }
    });
  }

  // --- 10. PARTICLE & CELEBRATION SYSTEMS ---
  function createSplash(x, y, count) {
    for (let i = 0; i < count; i++) {
      const angle = -Math.PI * 0.5 + (rng() - 0.5) * 1.6;
      const spd = 60 + rng() * 140;
      state.particles.push({
        x,
        y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd,
        life: 0.5 + rng() * 0.4,
        maxLife: 0.5 + rng() * 0.4,
        color: rng() > 0.3 ? '#e0f2fe' : '#38bdf8',
        size: 2.5 + rng() * 3.5
      });
    }
  }

  function createRipple(x, y) {
    state.ripples.push({
      x,
      y,
      radius: 4,
      maxRadius: 45 + rng() * 35,
      alpha: 0.9,
      speed: 38 + rng() * 18
    });
  }

  function createCatchCelebration(fish) {
    for (let i = 0; i < 40; i++) {
      const angle = rng() * Math.PI * 2;
      const spd = 80 + rng() * 220;
      state.particles.push({
        x: DOCK_X + 90,
        y: DOCK_Y - 80,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 60,
        life: 1.0 + rng() * 0.8,
        maxLife: 1.0 + rng() * 0.8,
        color: ['#fbbf24', '#34d399', '#38bdf8', '#f472b6', '#fff'][Math.floor(rng() * 5)],
        size: 3 + rng() * 3,
        sparkle: true
      });
    }
  }

  function updateParticles(dt) {
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const p = state.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        state.particles.splice(i, 1);
        continue;
      }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 320 * dt;
    }

    for (let i = state.ripples.length - 1; i >= 0; i--) {
      const r = state.ripples[i];
      r.radius += r.speed * dt;
      r.alpha = clamp(1.0 - (r.radius / r.maxRadius), 0, 1);
      if (r.radius >= r.maxRadius) {
        state.ripples.splice(i, 1);
      }
    }

    state.swimmingFishes.forEach(sf => {
      sf.phase += dt * 3.5;
      sf.x += sf.vx * dt;
      sf.y = sf.baseY + Math.sin(sf.phase * 0.6) * 12;

      if (sf.vx > 0 && sf.x > V_WIDTH + 80) {
        sf.x = 280;
      } else if (sf.vx < 0 && sf.x < 280) {
        sf.x = V_WIDTH + 80;
      }

      if (state.castState === 'floating' || state.castState === 'biting') {
        const dx = state.bobber.x - sf.x;
        const dy = (state.bobber.y + 35) - sf.y;
        const dist = Math.hypot(dx, dy);
        if (dist < 260) {
          sf.x += (dx / dist) * 18 * dt;
          sf.y += (dy / dist) * 12 * dt;
        }
      }
    });

    state.fireflies.forEach(ff => {
      ff.phase += dt * 2.2;
      ff.x += ff.vx * dt + Math.sin(ff.phase) * 0.6;
      ff.y += ff.vy * dt + Math.cos(ff.phase * 0.8) * 0.6;
      if (ff.x < 0) ff.x = V_WIDTH;
      if (ff.x > V_WIDTH) ff.x = 0;
      if (ff.y < 120) ff.y = V_HEIGHT - 60;
      if (ff.y > V_HEIGHT - 40) ff.y = 140;
    });
  }

  function renderParticles(ctx) {
    ctx.lineWidth = 1.8;
    state.ripples.forEach(r => {
      ctx.strokeStyle = `rgba(224, 242, 254, ${r.alpha * 0.6})`;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.radius, r.radius * 0.28, 0, 0, Math.PI * 2);
      ctx.stroke();
    });

    state.particles.forEach(p => {
      const alpha = p.life / p.maxLife;
      ctx.fillStyle = p.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1.0;

    const ffAlpha = state.dayTime > 0.6 ? 0.9 : state.dayTime > 0.4 ? 0.35 : 0.05;
    if (ffAlpha > 0.02) {
      state.fireflies.forEach(ff => {
        const pulse = (Math.sin(ff.phase * 2) + 1) * 0.5;
        const grad = ctx.createRadialGradient(ff.x, ff.y, 1, ff.x, ff.y, ff.size * 3.5);
        grad.addColorStop(0, `rgba(253, 224, 71, ${ffAlpha * (0.4 + pulse * 0.6)})`);
        grad.addColorStop(1, 'rgba(253, 224, 71, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(ff.x, ff.y, ff.size * 3.5, 0, Math.PI * 2);
        ctx.fill();
      });
    }
  }

  // --- 11. HUD, MENUS, SHOP, & LOG PANELS ---
  function renderHUD(ctx) {
    // Top Bar Ribbon (Two rows to give TIDE and Clock complete separation with zero overlap)
    ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, 20, 14, V_WIDTH - 40, 84, 14);
    ctx.fill();
    ctx.stroke();

    // Title / Logo
    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🏮 LANTERN LAGOON', 42, 34);

    // Stat Pills: Coins, Catches, Total Weight with small text labels above values (Top Row)
    renderStatPillWithLabel(ctx, 260, 18, 'COINS', '🪙', `${state.coins} coins`, '#eab308');
    renderStatPillWithLabel(ctx, 395, 18, 'CATCHES', '🐟', `${state.catches} fish`, '#38bdf8');
    renderStatPillWithLabel(ctx, 530, 18, 'WEIGHT', '⚖️', `${state.totalWeight.toFixed(1)} kg`, '#a78bfa');

    // Time Clock & Weather (Top Row, fully spaced)
    const hours = Math.floor(6 + state.dayTime * 16);
    const mins = Math.floor(((state.dayTime * 16) % 1) * 60);
    const timeStr = `${hours.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}`;
    const timePeriod = state.dayTime < 0.25 ? 'Dawn' : state.dayTime < 0.6 ? 'Noon' : state.dayTime < 0.82 ? 'Dusk' : 'Night';
    renderStatPill(ctx, 940, 18, '⏱️', `${timeStr} (${timePeriod})`, '#f97316', 115);

    // Weather pill
    const wIcon = state.weather === 'clear' ? '☀️ Clear' : state.weather === 'breeze' ? '🍃 Breeze' : state.weather === 'rain' ? '🌧️ Rain' : '🌫️ Mist';
    renderStatPill(ctx, 1065, 18, '🌤️', wIcon, '#34d399', 105);

    if (state.streak > 1) {
      ctx.fillStyle = '#ec4899';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`STREAK x${state.streak}!`, 1180, 34);
    }

    // Second Row inside Top Bar: Depth Zone chips and Tide chip right underneath safely
    renderDepthZoneChips(ctx, 260, 56);
  }

  function renderStatPillWithLabel(ctx, x, y, label, icon, text, color) {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, x, y, 125, 32, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '9px system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'left';
    ctx.fillText(label, x + 8, y + 8);

    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.fillText(`${icon} ${text}`, x + 8, y + 23);
  }

  function renderDepthZoneChips(ctx, x, y) {
    const zones = [
      { id: 'shallow', name: 'Shallows' },
      { id: 'coral', name: 'Coral Reef' },
      { id: 'abyss', name: 'Deep Abyss' }
    ];

    let cx = x;
    zones.forEach(z => {
      const active = state.activeZone === z.id;
      ctx.fillStyle = active ? '#d97706' : 'rgba(30, 41, 59, 0.7)';
      ctx.strokeStyle = active ? '#fbbf24' : '#475569';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, cx, y, 78, 30, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.fillStyle = active ? '#ffffff' : '#cbd5e1';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(z.name, cx + 39, y + 15);
      cx += 82;
    });

    // Tide multiplier chip on its own dedicated slot with zero overlap against clock or zone chips
    const tideVal = 1.0 + Math.sin(state.dayTime * Math.PI * 2) * 0.6;
    const clampedTide = clamp(tideVal, 1.0, 2.2).toFixed(1);
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, cx + 10, y, 92, 30, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`🌊 TIDE x${clampedTide}`, cx + 56, y + 15);
    ctx.textBaseline = 'alphabetic';
  }

  function renderStatPill(ctx, x, y, icon, text, color, width = 130) {
    ctx.fillStyle = 'rgba(30, 41, 59, 0.7)';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 1;
    drawRoundedRect(ctx, x, y, width, 32, 8);
    ctx.fill();
    ctx.stroke();

    ctx.font = '13px system-ui, sans-serif';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'left';
    ctx.fillText(`${icon} ${text}`, x + 10, y + 16);
  }

  function renderCatchLogPanel(ctx) {
    const px = 20;
    const py = 105;
    const pw = 250;
    const ph = 260;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.5)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, px, py, pw, ph, 12);
    ctx.fill();
    ctx.stroke();

    // Header: "RECENT CATCHES" plus small "Species 9/16" line
    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('RECENT CATCHES', px + 16, py + 22);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '11px system-ui, sans-serif';
    ctx.fillText('Species 9/16', px + 16, py + 37);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 45);
    ctx.lineTo(px + pw - 12, py + 45);
    ctx.stroke();

    let iy = py + 62;
    if (state.catchLog.length === 0) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = 'italic 13px system-ui, sans-serif';
      ctx.fillText('Cast line to catch fish...', px + 16, iy + 10);
      return;
    }

    state.catchLog.slice(0, 4).forEach((entry, idx) => {
      ctx.fillStyle = idx % 2 === 0 ? 'rgba(30, 41, 59, 0.6)' : 'rgba(15, 23, 42, 0.4)';
      drawRoundedRect(ctx, px + 10, iy - 12, pw - 20, 36, 6);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(entry.name, px + 18, iy + 4);

      const stars = '★'.repeat(entry.rarity);
      ctx.fillStyle = '#fbbf24';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(stars, px + 140, iy + 4);

      ctx.fillStyle = '#94a3b8';
      ctx.font = '12px system-ui, sans-serif';
      ctx.fillText(`${entry.weight}kg`, px + 18, iy + 18);

      ctx.fillStyle = '#34d399';
      ctx.textAlign = 'right';
      ctx.fillText(`+${entry.value} coins`, px + pw - 18, iy + 18);
      ctx.textAlign = 'left';

      iy += 42;
    });
  }

  function renderShopPanel(ctx) {
    const pw = 280;
    const ph = 320;
    const px = V_WIDTH - pw - 20;
    const py = 105;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
    ctx.strokeStyle = 'rgba(217, 119, 6, 0.5)';
    ctx.lineWidth = 1.5;
    drawRoundedRect(ctx, px, py, pw, ph, 12);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fde68a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('🏪 DOCK TACKLE SHOP', px + 16, py + 26);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px + 12, py + 38);
    ctx.lineTo(px + pw - 12, py + 38);
    ctx.stroke();

    let rowY = py + 54;
    UPGRADE_CONFIG.forEach((up, index) => {
      const currentLvl = state.upgrades[up.id];
      const cost = Math.round(up.baseCost * Math.pow(up.costMult, currentLvl));
      const canAfford = state.coins >= cost && currentLvl < up.maxLevel;
      const isMax = currentLvl >= up.maxLevel;

      ctx.fillStyle = canAfford ? 'rgba(30, 41, 59, 0.8)' : 'rgba(30, 41, 59, 0.4)';
      ctx.strokeStyle = canAfford ? 'rgba(234, 179, 8, 0.4)' : '#334155';
      ctx.lineWidth = 1;
      drawRoundedRect(ctx, px + 10, rowY, pw - 20, 56, 8);
      ctx.fill();
      ctx.stroke();

      ctx.font = '18px system-ui, sans-serif';
      ctx.fillText(up.icon, px + 18, rowY + 26);

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(`${index + 1}. ${up.name}`, px + 48, rowY + 20);

      for (let l = 0; l < up.maxLevel; l++) {
        ctx.fillStyle = l < currentLvl ? '#eab308' : '#475569';
        ctx.beginPath();
        ctx.arc(px + 48 + l * 12, rowY + 34, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }

      const btnW = 76;
      const btnH = 28;
      const btnX = px + pw - btnW - 18;
      const btnY = rowY + 14;

      if (isMax) {
        ctx.fillStyle = '#334155';
        drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 6);
        ctx.fill();
        ctx.fillStyle = '#94a3b8';
        ctx.font = 'bold 11px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText('MAX', btnX + btnW / 2, btnY + 18);
      } else {
        ctx.fillStyle = canAfford ? '#ca8a04' : '#1e293b';
        drawRoundedRect(ctx, btnX, btnY, btnW, btnH, 6);
        ctx.fill();

        ctx.fillStyle = canAfford ? '#ffffff' : '#64748b';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText(`${cost} coins`, btnX + btnW / 2, btnY + 18);
      }
      ctx.textAlign = 'left';

      rowY += 64;
    });
  }

  function renderCastAndTensionUI(ctx) {
    if (state.castState === 'charging') {
      const barW = 220;
      const barH = 22;
      const bx = DOCK_X - 10;
      const by = DOCK_Y - 140;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, bx, by, barW, barH, 8);
      ctx.fill();
      ctx.stroke();

      const fillW = barW * state.castPower;
      const pGrad = ctx.createLinearGradient(bx, 0, bx + barW, 0);
      pGrad.addColorStop(0, '#38bdf8');
      pGrad.addColorStop(0.7, '#fbbf24');
      pGrad.addColorStop(1, '#ef4444');
      ctx.fillStyle = pGrad;
      drawRoundedRect(ctx, bx + 2, by + 2, Math.max(0, fillW - 4), barH - 4, 6);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 12px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`CAST POWER: ${Math.round(state.castPower * 100)}%`, bx + barW / 2, by - 8);
    }

    if (state.castState === 'hooked') {
      const mWidth = 340;
      const mHeight = 26;
      const mx = (V_WIDTH - mWidth) * 0.5;
      const my = V_HEIGHT - 95;

      ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, mx, my, mWidth, mHeight, 10);
      ctx.fill();
      ctx.stroke();

      const greenStart = mx + mWidth * 0.4;
      const greenWidth = mWidth * 0.35;
      ctx.fillStyle = 'rgba(34, 197, 94, 0.4)';
      ctx.fillRect(greenStart, my + 3, greenWidth, mHeight - 6);

      const redStart = mx + mWidth * 0.85;
      ctx.fillStyle = 'rgba(239, 68, 68, 0.45)';
      ctx.fillRect(redStart, my + 3, mWidth * 0.15 - 3, mHeight - 6);

      const needleX = mx + clamp(state.tension, 0, 1) * mWidth;
      ctx.fillStyle = state.tension > 0.85 ? '#ef4444' : state.tension > 0.4 ? '#22c55e' : '#38bdf8';
      ctx.beginPath();
      ctx.moveTo(needleX - 6, my - 6);
      ctx.lineTo(needleX + 6, my - 6);
      ctx.lineTo(needleX, my + mHeight + 4);
      ctx.closePath();
      ctx.fill();

      const distW = 240;
      const distH = 10;
      const dx = (V_WIDTH - distW) * 0.5;
      const dy = my + 36;
      ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
      drawRoundedRect(ctx, dx, dy, distW, distH, 5);
      ctx.fill();

      const progress = clamp(1.0 - state.distance, 0, 1);
      ctx.fillStyle = '#38bdf8';
      drawRoundedRect(ctx, dx, dy, distW * progress, distH, 5);
      ctx.fill();

      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('HOLD [SPACE] / CLICK TO REEL - KEEP TENSION IN GREEN ZONE', V_WIDTH * 0.5, my - 14);
      ctx.font = '11px system-ui, sans-serif';
      ctx.fillText(`DISTANCE: ${(state.distance * 35).toFixed(1)}m`, V_WIDTH * 0.5, dy + 24);
    }
  }

  function renderCatchCard(ctx) {
    if (!state.catchCard) return;
    const { fish, timer } = state.catchCard;
    if (timer <= 0) return;

    const alpha = clamp(timer / 0.5, 0, 1);
    ctx.save();
    ctx.globalAlpha = alpha;

    const cw = 320;
    const ch = 200;
    const cx = (V_WIDTH - cw) * 0.5;
    const cy = (V_HEIGHT - ch) * 0.42;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    drawRoundedRect(ctx, cx, cy, cw, ch, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🎉 PRIZE CATCH! 🎉', cx + cw / 2, cy + 30);

    const stars = '★'.repeat(fish.species.rarity);
    ctx.font = '16px system-ui, sans-serif';
    ctx.fillText(stars, cx + cw / 2, cy + 52);

    drawFish(ctx, cx + cw / 2, cy + 95, 0, 1.1, fish.species, Date.now() * 0.005);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px system-ui, sans-serif';
    ctx.fillText(fish.species.name, cx + cw / 2, cy + 142);

    ctx.fillStyle = '#94a3b8';
    ctx.font = '14px system-ui, sans-serif';
    ctx.fillText(`Weight: ${fish.weight} kg   •   Earned: +${fish.value} coins`, cx + cw / 2, cy + 168);

    ctx.restore();
  }

  function renderControlHints(ctx) {
    const hy = V_HEIGHT - 30;
    ctx.fillStyle = 'rgba(15, 23, 42, 0.75)';
    drawRoundedRect(ctx, 20, hy - 14, V_WIDTH - 40, 32, 8);
    ctx.fill();

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '13px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      'CONTROLS: [A/D] Cycle Zone   •   [Hold Space / Click] Cast & Reel   •   [1-4] Buy Upgrades   •   [M] Mute   •   [P] Pause   •   [H] Guide',
      V_WIDTH * 0.5,
      hy + 7
    );
  }

  function renderHelpOverlay(ctx) {
    if (!state.showHelp) return;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);

    const hw = 560;
    const hh = 380;
    const hx = (V_WIDTH - hw) * 0.5;
    const hy = (V_HEIGHT - hh) * 0.5;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.95)';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    drawRoundedRect(ctx, hx, hy, hw, hh, 16);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('LANTERN LAGOON - ANGLER GUIDE', hx + hw / 2, hy + 40);

    const lines = [
      '1. Use A and D keys to cycle depth zones (Shallows, Coral Reef, Deep Abyss).',
      '2. HOLD Space or Left Mouse to charge your cast power, then release.',
      '3. Wait for a fish to bite: look for the red "!" alert above your bobber!',
      '4. TAP Space or click immediately when "!" appears to set the hook.',
      '5. REEL by holding Space/Mouse. Keep line tension inside the GREEN ZONE.',
      '6. Visit the Tackle Shop to upgrade Rod, Lure, and Silk Lines.',
      '7. Watch the dawn-to-dusk cycle and tides for maximum coin bonuses!'
    ];

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '14px system-ui, sans-serif';
    ctx.textAlign = 'left';
    lines.forEach((l, idx) => {
      ctx.fillText(l, hx + 30, hy + 85 + idx * 34);
    });

    ctx.fillStyle = '#38bdf8';
    ctx.textAlign = 'center';
    ctx.fillText('Press [H] or Click anywhere to close', hx + hw / 2, hy + hh - 26);
  }

  function renderVignette(ctx) {
    const vig = ctx.createRadialGradient(V_WIDTH / 2, V_HEIGHT / 2, V_WIDTH * 0.35, V_WIDTH / 2, V_HEIGHT / 2, V_WIDTH * 0.72);
    vig.addColorStop(0, 'rgba(0,0,0,0)');
    vig.addColorStop(1, 'rgba(0,0,0,0.5)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, V_WIDTH, V_HEIGHT);
  }

  // --- 12. INPUT HANDLING ---
  let isPointerDown = false;
  let isSpaceDown = false;

  function onActionStart() {
    sfx.init();

    if (state.showHelp) {
      state.showHelp = false;
      return;
    }

    if (state.castState === 'idle') {
      state.castState = 'charging';
      state.castPower = 0.1;
      state.castDir = 1;
    } else if (state.castState === 'biting') {
      hookFish();
    }
  }

  function onActionEnd() {
    if (state.castState === 'charging') {
      startCast(state.castPower);
    }
  }

  function setupInput(canvas) {
    window.addEventListener('keydown', (e) => {
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }

      if (e.code === 'Space') {
        if (!isSpaceDown) {
          isSpaceDown = true;
          onActionStart();
        }
      } else if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
        if (state.activeZone === 'abyss') state.activeZone = 'coral';
        else if (state.activeZone === 'coral') state.activeZone = 'shallow';
        else state.activeZone = 'abyss';
      } else if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
        if (state.activeZone === 'shallow') state.activeZone = 'coral';
        else if (state.activeZone === 'coral') state.activeZone = 'abyss';
        else state.activeZone = 'shallow';
      } else if (e.key === '1') {
        buyUpgrade('rod_power');
      } else if (e.key === '2') {
        buyUpgrade('lure_luck');
      } else if (e.key === '3') {
        buyUpgrade('line_strength');
      } else if (e.key === '4') {
        buyUpgrade('bait_quality');
      } else if (e.key === 'm' || e.key === 'M') {
        sfx.muted = !sfx.muted;
      } else if (e.key === 'p' || e.key === 'P') {
        state.paused = !state.paused;
      } else if (e.key === 'h' || e.key === 'H') {
        state.showHelp = !state.showHelp;
      }
    });

    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space') {
        isSpaceDown = false;
        onActionEnd();
      }
    });

    canvas.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      isPointerDown = true;

      const rect = canvas.getBoundingClientRect();
      const scaleX = V_WIDTH / rect.width;
      const scaleY = V_HEIGHT / rect.height;
      const mx = (e.clientX - rect.left) * scaleX;
      const my = (e.clientY - rect.top) * scaleY;

      const shopW = 280;
      const shopX = V_WIDTH - shopW - 20;
      const shopY = 105;

      if (mx >= shopX && mx <= shopX + shopW && my >= shopY && my <= shopY + 320) {
        let rowY = shopY + 54;
        UPGRADE_CONFIG.forEach((up) => {
          if (my >= rowY && my <= rowY + 56) {
            buyUpgrade(up.id);
          }
          rowY += 64;
        });
        return;
      }

      onActionStart();
    });

    window.addEventListener('pointerup', (e) => {
      if (isPointerDown) {
        isPointerDown = false;
        onActionEnd();
      }
    });
  }

  function buyUpgrade(id) {
    sfx.init();
    const up = UPGRADE_CONFIG.find(u => u.id === id);
    if (!up) return;

    const currentLvl = state.upgrades[id];
    if (currentLvl >= up.maxLevel) return;

    const cost = Math.round(up.baseCost * Math.pow(up.costMult, currentLvl));
    if (state.coins >= cost) {
      state.coins -= cost;
      state.upgrades[id] += 1;
      sfx.playClick();
    }
  }

  // --- 13. DETERMINISTIC SCREENSHOT PRESETS ---
  function applyShotPreset(mode) {
    if (mode === 'cover') {
      state.dayTime = 0.72;
      state.weather = 'clear';
      state.coins = 245;
      state.catches = 12;
      state.totalWeight = 34.6;
      state.streak = 3;
      state.activeZone = 'abyss';

      state.upgrades.rod_power = 2;
      state.upgrades.lure_luck = 1;
      state.upgrades.line_strength = 2;
      state.upgrades.bait_quality = 1;

      // Fix #2: Keep Celestial Koi value consistent between catch card & log row (+468 coins)
      state.catchLog = [
        { name: 'Celestial Koi', weight: 18.4, value: 468, rarity: 5, time: '18:42' },
        { name: 'Solar Pike', weight: 9.8, value: 175 + 48, rarity: 4, time: '17:15' },
        { name: 'Emerald Bass', weight: 6.2, value: 85 + 48, rarity: 3, time: '16:08' },
        { name: 'Azure Trout', weight: 4.1, value: 48 + 48, rarity: 2, time: '14:30' }
      ];

      state.castState = 'celebrating';
      const leapSp = SPECIES.find(s => s.id === 'golden_koi');
      state.hookedFish = {
        species: leapSp,
        weight: 18.4,
        value: 468,
        jumpX: 580,
        jumpY: WATER_LINE - 110,
        strength: 2.2,
        swimPhase: 1.2
      };
      state.bobber.x = 580;
      state.bobber.y = WATER_LINE - 100;
      createSplash(580, WATER_LINE + 5, 25);
    } else if (mode === 'play') {
      state.dayTime = 0.35;
      state.weather = 'breeze';
      state.coins = 90;
      state.catches = 4;
      state.totalWeight = 9.2;
      state.activeZone = 'shallow';
      state.castState = 'floating';
      state.bobber.x = 680;
      state.bobber.y = WATER_LINE + 10;
      createRipple(680, WATER_LINE + 10);
      createRipple(680, WATER_LINE + 10);

      state.swimmingFishes[0].x = 640;
      state.swimmingFishes[0].y = WATER_LINE + 80;
      state.swimmingFishes[1].x = 730;
      state.swimmingFishes[1].y = WATER_LINE + 110;
      state.swimmingFishes[2].x = 590;
      state.swimmingFishes[2].y = WATER_LINE + 140;
    } else if (mode === 'shop') {
      state.dayTime = 0.62;
      state.coins = 310;
      state.catches = 15;
      state.totalWeight = 42.1;
      state.activeZone = 'coral';
      state.upgrades.rod_power = 3;
      state.upgrades.lure_luck = 2;
      state.upgrades.line_strength = 2;
      state.upgrades.bait_quality = 3;

      state.castState = 'hooked';
      state.distance = 0.3;
      state.tension = 0.62;
      const sp = SPECIES.find(s => s.id === 'amethyst_tetra');
      state.hookedFish = {
        species: sp,
        weight: 3.6,
        value: 95 + 48,
        jumpX: 420,
        jumpY: WATER_LINE - 10,
        strength: 1.5,
        swimPhase: 2.1
      };
      state.bobber.x = 420;
      state.bobber.y = WATER_LINE + 8;
    } else if (mode === 'night') {
      state.dayTime = 0.92;
      state.weather = 'clear';
      state.coins = 520;
      state.catches = 21;
      state.totalWeight = 68.3;
      state.activeZone = 'abyss';
      state.castState = 'celebrating';
      const koi = SPECIES.find(s => s.id === 'golden_koi');
      state.hookedFish = {
        species: koi,
        weight: 22.8,
        value: 468,
        jumpX: 520,
        jumpY: WATER_LINE - 75,
        strength: 2.5,
        swimPhase: 3.4
      };
      state.bobber.x = 520;
      state.bobber.y = WATER_LINE - 70;
      createSplash(520, WATER_LINE + 5, 20);
    }
  }

  // --- 14. MAIN GAME LOOP ---
  function main() {
    const canvas = document.getElementById('game');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');

    function resizeCanvas() {
      const windowW = window.innerWidth;
      const windowH = window.innerHeight;
      const scale = Math.min(windowW / V_WIDTH, windowH / V_HEIGHT);
      canvas.width = V_WIDTH;
      canvas.height = V_HEIGHT;
      canvas.style.width = `${Math.floor(V_WIDTH * scale)}px`;
      canvas.style.height = `${Math.floor(V_HEIGHT * scale)}px`;
      canvas.style.display = 'block';
      canvas.style.margin = 'auto';
      canvas.style.position = 'absolute';
      canvas.style.top = '0';
      canvas.style.bottom = '0';
      canvas.style.left = '0';
      canvas.style.right = '0';
    }

    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();

    initSwimmingFish();
    initFireflies();
    setupInput(canvas);

    if (shotMode) {
      applyShotPreset(shotMode);
    }

    let lastTime = performance.now();

    function frame(now) {
      const dt = clamp((now - lastTime) / 1000, 0, 0.1);
      lastTime = now;
      const timeSec = now / 1000;

      if (!state.paused) {
        if (!shotMode) {
          state.dayTime = (state.dayTime + state.daySpeed * dt) % 1.0;

          if (state.castState === 'charging') {
            state.castPower += state.castDir * dt * 1.25;
            if (state.castPower >= 1.0) {
              state.castPower = 1.0;
              state.castDir = -1;
            } else if (state.castPower <= 0.1) {
              state.castPower = 0.1;
              state.castDir = 1;
            }
          }

          if (state.castState === 'flying') {
            updateBobberFlight(dt);
          }

          if (state.castState === 'floating') {
            state.biteTimer -= dt;
            if (state.biteTimer <= 0) {
              triggerBite();
            }
          }

          if (state.castState === 'biting') {
            state.biteWindow -= dt;
            if (state.biteWindow <= 0) {
              state.castState = 'floating';
              state.biteTimer = 3.5 + rng() * 3.0;
            }
          }

          if (state.castState === 'hooked') {
            const isReeling = isSpaceDown || isPointerDown;
            updateReeling(dt, isReeling);
          }

          if (state.catchCard) {
            state.catchCard.timer -= dt;
            if (state.catchCard.timer <= 0) {
              state.catchCard = null;
              state.castState = 'idle';
              state.hookedFish = null;
            }
          }
        }

        updateParticles(dt);
      }

      ctx.clearRect(0, 0, V_WIDTH, V_HEIGHT);

      const env = getTimeColor(state.dayTime);
      renderBackground(ctx, env, timeSec);

      state.swimmingFishes.forEach(sf => {
        drawFish(ctx, sf.x, sf.y, sf.vx > 0 ? 0 : Math.PI, sf.scale, sf.species, sf.phase);
      });

      renderDockAndFisher(ctx, timeSec);

      if (state.castState === 'celebrating' && state.hookedFish) {
        const hf = state.hookedFish;
        drawFish(ctx, hf.jumpX, hf.jumpY, -0.4 + Math.sin(timeSec * 6) * 0.25, 1.35, hf.species, hf.swimPhase, true);
      } else {
        renderBobber(ctx, timeSec);
      }

      renderParticles(ctx);

      renderHUD(ctx);
      renderCatchLogPanel(ctx);
      renderShopPanel(ctx);
      renderCastAndTensionUI(ctx);

      // Cover shot only: add catch card popup bottom-center-right above water (Fix #2: consistent +468 coins)
      if (shotMode === 'cover') {
        ctx.save();
        const cw = 340;
        const ch = 70;
        const cx = V_WIDTH * 0.52;
        const cy = WATER_LINE - 40;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.94)';
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 2.5;
        drawRoundedRect(ctx, cx, cy, cw, ch, 12);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#fbbf24';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'left';
        ctx.fillText('CELESTIAL KOI 18.4kg +468 coins', cx + 16, cy + 24);

        ctx.fillStyle = '#fde68a';
        ctx.font = 'bold 12px system-ui, sans-serif';
        ctx.fillText('★★★★★ NEW SPECIES', cx + 16, cy + 46);
        ctx.restore();
      }

      // Night shot only: banner "LEGENDARY BOSS FISH NEARBY" top-center below HUD
      if (shotMode === 'night' || state.dayTime >= 0.82) {
        ctx.save();
        const bw = 360;
        const bh = 36;
        const bx = (V_WIDTH - bw) * 0.5;
        const by = 105;
        ctx.fillStyle = 'rgba(15, 23, 42, 0.9)';
        ctx.strokeStyle = '#38bdf8';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, bx, by, bw, bh, 8);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#38bdf8';
        ctx.font = 'bold 13px system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('⚡ LEGENDARY BOSS FISH NEARBY ⚡', bx + bw / 2, by + bh / 2);
        ctx.restore();
      }

      renderCatchCard(ctx);
      renderControlHints(ctx);
      renderVignette(ctx);
      renderHelpOverlay(ctx);

      requestAnimationFrame(frame);
    }

    requestAnimationFrame(frame);
  }

  window.addEventListener('DOMContentLoaded', main);
})();
