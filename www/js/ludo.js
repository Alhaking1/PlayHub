/* ===== PlayHub — Ludo (لودو) Deluxe =====
   Master Engine with:
   - High-definition Supersonic Jet Fighter Tokens & Permanent Tarmac Launch Pads.
   - Dedicated Independent Sound Controls (Game SFX 🔊 & Ambient Music 🎵).
   - Smart AI Mode: Human vs Mujib 1-on-1 (Player count hidden in AI mode).
   - 75% 6-Roll Boost on First Tap for instant takeoff action!
   - Physical hop-by-hop parabolic flight animation with landing tap sound.
   - In-Base Corner Stations: Top bases have profiles at top; Bottom bases have profiles below launch pads!
   - Consecutive 6 Roll Queuing & Floating Interactive Move Choice Bubbles!
   - Auto-move for single active track jet on roll < 6.
   - Knockout capture awards bonus dice roll!
========================================================================= */

const Ludo = {
  // Game Setup & Options
  mode: 'ai',           // 'ai' | 'local'
  rule: 'classic',      // 'classic' | 'quick' | 'battle'
  np: 2,                // 2 | 3 | 4 players
  tokenCount: 4,        // 2 | 4 tokens
  level: 2,             // AI difficulty
  skin: 'plane',        // 'plane' | 'rocket' | 'ufo' | 'crown'

  // Active Game State
  active: false,
  turn: 0,              // 0..players.length-1
  diceVal: 0,           // Last rolled dice value
  diceQueue: [],        // Moves pool (e.g. [6, 4] or [6, 6, 3])
  rolling: false,
  phase: 'roll',        // 'roll' | 'select' | 'moving'
  consecutiveSixes: 0,
  movableTokens: [],    // array of token indices
  winner: -1,

  // Animation & Rendering
  canvas: null,
  ctx: null,
  animId: null,
  movingToken: null,    // { playerIdx, tokenId, path, hopIdx, hopStartTime, hopDuration, fromPos, toPos }
  returningTokens: [],  // array of { playerIdx, tokenId, fromPos, toPos, startTime, duration, def }
  pulsePhase: 0,
  activeBubblesTokenId: null,

  // Player Color Definitions (Ultra-vibrant, high contrast)
  COLOR_DEFS: [
    {
      id: 0,
      key: 'red',
      nameAr: 'الأحمر',
      nameEn: 'Red',
      color: '#ff1e42',
      dark: '#99001a',
      light: '#ff758c',
      glow: 'rgba(255, 30, 66, 0.65)',
      startTrackIdx: 0,
      homeEntryTrackIdx: 50,
      runwayAngle: -Math.PI / 2 // Faces Up
    },
    {
      id: 1,
      key: 'green',
      nameAr: 'الأخضر',
      nameEn: 'Green',
      color: '#00e676',
      dark: '#007a33',
      light: '#69f0ae',
      glow: 'rgba(0, 230, 118, 0.65)',
      startTrackIdx: 13,
      homeEntryTrackIdx: 11,
      runwayAngle: 0 // Faces Right
    },
    {
      id: 2,
      key: 'yellow',
      nameAr: 'الأصفر',
      nameEn: 'Yellow',
      color: '#ffd600',
      dark: '#997a00',
      light: '#fff59d',
      glow: 'rgba(255, 214, 0, 0.65)',
      startTrackIdx: 26,
      homeEntryTrackIdx: 24,
      runwayAngle: Math.PI / 2 // Faces Down
    },
    {
      id: 3,
      key: 'blue',
      nameAr: 'الأزرق',
      nameEn: 'Blue',
      color: '#00b0ff',
      dark: '#0059b2',
      light: '#80d8ff',
      glow: 'rgba(0, 176, 255, 0.65)',
      startTrackIdx: 39,
      homeEntryTrackIdx: 37,
      runwayAngle: Math.PI // Faces Left
    }
  ],

  // 52 Outer Track Coordinates (Clockwise, 15x15 grid)
  TRACK_CELLS: [
    { r: 13, c: 6 }, // 0: Red Start (⭐)
    { r: 12, c: 6 }, // 1
    { r: 11, c: 6 }, // 2
    { r: 10, c: 6 }, // 3
    { r: 9, c: 6 },  // 4
    { r: 8, c: 5 },  // 5
    { r: 8, c: 4 },  // 6
    { r: 8, c: 3 },  // 7
    { r: 8, c: 2 },  // 8: Safe Globe (⭐)
    { r: 8, c: 1 },  // 9
    { r: 8, c: 0 },  // 10
    { r: 7, c: 0 },  // 11: Green Home Entry Gate
    { r: 6, c: 0 },  // 12
    { r: 6, c: 1 },  // 13: Green Start (⭐)
    { r: 6, c: 2 },  // 14
    { r: 6, c: 3 },  // 15
    { r: 6, c: 4 },  // 16
    { r: 6, c: 5 },  // 17
    { r: 5, c: 6 },  // 18
    { r: 4, c: 6 },  // 19
    { r: 3, c: 6 },  // 20
    { r: 2, c: 6 },  // 21: Safe Globe (⭐)
    { r: 1, c: 6 },  // 22
    { r: 0, c: 6 },  // 23
    { r: 0, c: 7 },  // 24: Yellow Home Entry Gate
    { r: 0, c: 8 },  // 25
    { r: 1, c: 8 },  // 26: Yellow Start (⭐)
    { r: 2, c: 8 },  // 27
    { r: 3, c: 8 },  // 28
    { r: 4, c: 8 },  // 29
    { r: 5, c: 8 },  // 30
    { r: 6, c: 9 },  // 31
    { r: 6, c: 10 }, // 32
    { r: 6, c: 11 }, // 33
    { r: 6, c: 12 }, // 34: Safe Globe (⭐)
    { r: 6, c: 13 }, // 35
    { r: 6, c: 14 }, // 36
    { r: 7, c: 14 }, // 37: Blue Home Entry Gate
    { r: 8, c: 14 }, // 38
    { r: 8, c: 13 }, // 39: Blue Start (⭐)
    { r: 8, c: 12 }, // 40
    { r: 8, c: 11 }, // 41
    { r: 8, c: 10 }, // 42
    { r: 8, c: 9 },  // 43
    { r: 9, c: 8 },  // 44
    { r: 10, c: 8 }, // 45
    { r: 11, c: 8 }, // 46
    { r: 12, c: 8 }, // 47: Safe Globe (⭐)
    { r: 13, c: 8 }, // 48
    { r: 14, c: 8 }, // 49
    { r: 14, c: 7 }, // 50: Red Home Entry Gate
    { r: 14, c: 6 }  // 51
  ],

  SAFE_TRACK_INDICES: [0, 8, 13, 21, 26, 34, 39, 47],

  HOME_CORRIDORS: [
    // 0: Red (bottom to center)
    [ { r: 13, c: 7 }, { r: 12, c: 7 }, { r: 11, c: 7 }, { r: 10, c: 7 }, { r: 9, c: 7 }, { r: 7, c: 7 } ],
    // 1: Green (left to center)
    [ { r: 7, c: 1 }, { r: 7, c: 2 }, { r: 7, c: 3 }, { r: 7, c: 4 }, { r: 7, c: 5 }, { r: 7, c: 7 } ],
    // 2: Yellow (top to center)
    [ { r: 1, c: 7 }, { r: 2, c: 7 }, { r: 3, c: 7 }, { r: 4, c: 7 }, { r: 5, c: 7 }, { r: 7, c: 7 } ],
    // 3: Blue (right to center)
    [ { r: 7, c: 13 }, { r: 7, c: 12 }, { r: 7, c: 11 }, { r: 7, c: 10 }, { r: 7, c: 9 }, { r: 7, c: 7 } ]
  ],

  // Base Launch Pad Coordinates (Rows, Cols in 15x15 grid)
  // Perfectly spaced:
  // Top players (Green 1, Yellow 2): Station is AT TOP (r: 0.2..1.8), Pads are in lower half (r: 3.2 & 4.6).
  // Bottom players (Red 0, Blue 3): Pads are in upper half (r: 9.6 & 11.1), Station is UNDER THEM (r: 12.8..14.5).
  BASE_POCKETS: {
    2: [
      // 0: Red (Bottom-Left)
      [ { r: 10.3, c: 1.8 }, { r: 10.3, c: 3.8 } ],
      // 1: Green (Top-Left)
      [ { r: 4.0, c: 1.8 }, { r: 4.0, c: 3.8 } ],
      // 2: Yellow (Top-Right)
      [ { r: 4.0, c: 10.8 }, { r: 4.0, c: 12.8 } ],
      // 3: Blue (Bottom-Right)
      [ { r: 10.3, c: 10.8 }, { r: 10.3, c: 12.8 } ]
    ],
    4: [
      // 0: Red (Bottom-Left: pads upper half rows 9.6 & 11.2, station bottom row 13.0)
      [ { r: 9.6, c: 1.6 }, { r: 9.6, c: 4.0 }, { r: 11.2, c: 1.6 }, { r: 11.2, c: 4.0 } ],
      // 1: Green (Top-Left: station top row 0.6, pads lower half rows 3.2 & 4.8)
      [ { r: 3.2, c: 1.6 }, { r: 3.2, c: 4.0 }, { r: 4.8, c: 1.6 }, { r: 4.8, c: 4.0 } ],
      // 2: Yellow (Top-Right: station top row 0.6, pads lower half rows 3.2 & 4.8)
      [ { r: 3.2, c: 10.6 }, { r: 3.2, c: 13.0 }, { r: 4.8, c: 10.6 }, { r: 4.8, c: 13.0 } ],
      // 3: Blue (Bottom-Right: pads upper half rows 9.6 & 11.2, station bottom row 13.0)
      [ { r: 9.6, c: 10.6 }, { r: 9.6, c: 13.0 }, { r: 11.2, c: 10.6 }, { r: 11.2, c: 13.0 } ]
    ]
  },

  players: [],

  /* ---------------- SETUP & LAUNCH ---------------- */
  openSetup() {
    let ov = document.getElementById('ludo-setup-modal');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ludo-setup-modal';
      ov.className = 'overlay';
      document.body.appendChild(ov);
    }
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    let chosenMode = Ludo.mode || 'ai';
    let chosenNp = (chosenMode === 'ai') ? 2 : (Ludo.np || 2);
    let chosenRule = Ludo.rule || 'classic';
    let chosenTokens = Ludo.tokenCount || 4;
    let chosenSkin = Ludo.skin || localStorage.getItem('ld_skin') || 'plane';

    ov.innerHTML = `
      <div class="confirm-card deluxe-setup-card ludo-setup-card">
        <div class="settings-modal-header setup-header">
          <div class="settings-modal-title setup-title">
            <span class="icon">🎲</span>
            <span>${isAr ? 'لودو' : 'Ludo'}</span>
          </div>
          <button class="settings-modal-close setup-close" id="ludo-setup-close" type="button" aria-label="Close">✕</button>
        </div>

        <!-- 1. Mode: vs AI or Local Pass & Play -->
        <div class="setup-section">
          <label class="setup-label">🎮 ${isAr ? 'طريقة اللعب' : 'Game Mode'}</label>
          <div class="setup-pills" id="ld-mode-pills">
            <button class="setup-pill ${chosenMode === 'ai' ? 'active' : ''}" data-mode="ai" type="button">🤖 ${isAr ? 'ضد مجيب' : 'vs Mujib'}</button>
            <button class="setup-pill ${chosenMode === 'local' ? 'active' : ''}" data-mode="local" type="button">👥 ${isAr ? 'محلي (نفس الجهاز)' : 'Pass & Play'}</button>
          </div>
        </div>

        <!-- 2. Player Count: Visible ONLY in Local mode! In AI mode, strictly 1-on-1 with Mujib -->
        <div class="setup-section" id="ld-np-section" style="${chosenMode === 'ai' ? 'display:none;' : ''}">
          <label class="setup-label">👥 ${isAr ? 'عدد اللاعبين' : 'Number of Players'}</label>
          <div class="setup-pills" id="ld-np-pills">
            <button class="setup-pill ${chosenNp === 2 ? 'active' : ''}" data-np="2" type="button">✌️ ${isAr ? 'لاعبان' : '2 Players'}</button>
            <button class="setup-pill ${chosenNp === 3 ? 'active' : ''}" data-np="3" type="button">🔺 ${isAr ? '٣ لاعبين' : '3 Players'}</button>
            <button class="setup-pill ${chosenNp === 4 ? 'active' : ''}" data-np="4" type="button">🍀 ${isAr ? '٤ لاعبين' : '4 Players'}</button>
          </div>
        </div>

        <!-- 3. Win Rule (طريقة الفوز) -->
        <div class="setup-section">
          <label class="setup-label">🏆 ${isAr ? 'طريقة الفوز' : 'Win Rule'}</label>
          <div class="setup-pills" id="ld-rule-pills">
            <button class="setup-pill ${chosenRule === 'classic' ? 'active' : ''}" data-rule="classic" type="button">🏆 ${isAr ? 'كلاسيكي' : 'Classic'}</button>
            <button class="setup-pill ${chosenRule === 'quick' ? 'active' : ''}" data-rule="quick" type="button">⚡ ${isAr ? 'سريع' : 'Quick'}</button>
            <button class="setup-pill ${chosenRule === 'battle' ? 'active' : ''}" data-rule="battle" type="button">⚔️ ${isAr ? 'تنافس' : 'Battle'}</button>
          </div>
          <div class="setup-rule-desc" id="ld-rule-desc">
            ${Ludo.getRuleDesc(chosenRule, isAr)}
          </div>
        </div>

        <!-- 4. Token Count (عدد الطائرات) -->
        <div class="setup-section">
          <label class="setup-label">✈️ ${isAr ? 'عدد الطائرات لكل لاعب' : 'Jets per Player'}</label>
          <div class="setup-pills" id="ld-tokens-pills">
            <button class="setup-pill ${chosenTokens === 2 ? 'active' : ''}" data-tokens="2" type="button">✈️ ${isAr ? 'طائرتان (٢)' : '2 Jets'}</button>
            <button class="setup-pill ${chosenTokens === 4 ? 'active' : ''}" data-tokens="4" type="button">✈️ ${isAr ? '٤ طائرات' : '4 Jets'}</button>
          </div>
        </div>

        <!-- 5. Token Skin (شكل القطع) -->
        <div class="setup-section">
          <label class="setup-label">🚀 ${isAr ? 'شكل القطع' : 'Piece Shape'}</label>
          <div class="setup-pills" id="ld-skin-pills">
            <button class="setup-pill ${chosenSkin === 'plane' ? 'active' : ''}" data-skin="plane" type="button">✈️ ${isAr ? 'طائرات' : 'Jets'}</button>
            <button class="setup-pill ${chosenSkin === 'rocket' ? 'active' : ''}" data-skin="rocket" type="button">🚀 ${isAr ? 'صواريخ' : 'Rockets'}</button>
            <button class="setup-pill ${chosenSkin === 'ufo' ? 'active' : ''}" data-skin="ufo" type="button">🛸 ${isAr ? 'مركبات' : 'UFOs'}</button>
            <button class="setup-pill ${chosenSkin === 'crown' ? 'active' : ''}" data-skin="crown" type="button">👑 ${isAr ? 'تيجان' : 'Crowns'}</button>
          </div>
        </div>

        <!-- Launch Button -->
        <button class="primary-btn setup-launch-btn" id="ld-launch-btn" type="button">
          <span>🚀 ${isAr ? 'ابدأ اللعب' : 'Start Match'}</span>
        </button>
      </div>
    `;

    ov.classList.add('show');

    // Pill Click Handlers
    const bindPills = (containerId, onSelect) => {
      const container = ov.querySelector('#' + containerId);
      if (!container) return;
      container.querySelectorAll('.setup-pill').forEach(btn => {
        btn.onclick = () => {
          if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
          container.querySelectorAll('.setup-pill').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          onSelect(btn);
        };
      });
    };

    bindPills('ld-mode-pills', b => {
      chosenMode = b.dataset.mode;
      const npSection = ov.querySelector('#ld-np-section');
      if (npSection) {
        if (chosenMode === 'ai') {
          npSection.style.display = 'none';
          chosenNp = 2; // In AI mode: Human vs Mujib 1-on-1!
        } else {
          npSection.style.display = 'block';
        }
      }
    });

    bindPills('ld-np-pills', b => { chosenNp = parseInt(b.dataset.np, 10); });
    bindPills('ld-rule-pills', b => {
      chosenRule = b.dataset.rule;
      const descEl = ov.querySelector('#ld-rule-desc');
      if (descEl) descEl.textContent = Ludo.getRuleDesc(chosenRule, isAr);
    });
    bindPills('ld-tokens-pills', b => { chosenTokens = parseInt(b.dataset.tokens, 10); });
    bindPills('ld-skin-pills', b => { chosenSkin = b.dataset.skin; });

    ov.querySelector('#ludo-setup-close').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
    };

    ov.querySelector('#ld-launch-btn').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
      Ludo.mode = chosenMode;
      Ludo.np = (chosenMode === 'ai') ? 2 : chosenNp;
      Ludo.rule = chosenRule;
      Ludo.tokenCount = chosenTokens;
      Ludo.skin = chosenSkin;
      try { localStorage.setItem('ld_skin', chosenSkin); } catch (_) {}
      Ludo.startMatch();
    };
  },

  getRuleDesc(rule, isAr) {
    if (rule === 'quick') {
      return isAr ? '⚡ سريع: أول لاعب يوصل إحدى طائراته لنقطة النهاية يفوز فوراً!' : '⚡ Quick: First player to land any 1 jet in Home wins!';
    }
    if (rule === 'battle') {
      return isAr ? '⚔️ تنافس: مدرج النهاية يظل مقفولاً 🔒 حتى تقوم بأكل/دوس إحدى طائرات المنافسين 🔓!' : '⚔️ Battle: Home Run is locked until you capture an opponent jet!';
    }
    return isAr ? '🏆 كلاسيكي: يجب إيصال جميع الطائرات لمدرج النهاية للفوز.' : '🏆 Classic: All jets must reach Home to win.';
  },

  /* ---------------- START MATCH ---------------- */
  startMatch() {
    Ludo.active = true;
    Ludo.winner = -1;
    Ludo.rolling = false;
    Ludo.diceVal = 0;
    Ludo.diceQueue = [];
    Ludo.phase = 'roll';
    Ludo.consecutiveSixes = 0;
    Ludo.movableTokens = [];
    Ludo.movingToken = null;
    Ludo.returningTokens = [];
    Ludo.activeBubblesTokenId = null;

    // Calculate perspective rotation to place this player's base at Bottom-Left:
    // Red (0) is at Bottom-Left natively -> 0 deg
    // Green (1) is at Top-Left -> 270 deg (counter-clockwise 90)
    // Yellow (2) is at Top-Right -> 180 deg
    // Blue (3) is at Bottom-Right -> 90 deg
    const myColor = activeColorIndices[Ludo.myPlayerIndex] !== undefined ? activeColorIndices[Ludo.myPlayerIndex] : 0;
    if (Ludo.mode === 'wifi') {
      if (myColor === 0) Ludo.boardRotationDeg = 0;
      else if (myColor === 1) Ludo.boardRotationDeg = 270;
      else if (myColor === 2) Ludo.boardRotationDeg = 180;
      else if (myColor === 3) Ludo.boardRotationDeg = 90;
    } else {
      Ludo.boardRotationDeg = 0;
    }

    // Active Color Indices:
    // 2 Players: Red (0) & Yellow (2) (diagonal tournament standard)
    // 3 Players: Red (0), Green (1), & Yellow (2)
    // 4 Players: Red (0), Green (1), Yellow (2), Blue (3)
    let activeColorIndices = [0, 2];
    if (Ludo.np === 3) activeColorIndices = [0, 1, 2];
    else if (Ludo.np === 4) activeColorIndices = [0, 1, 2, 3];

    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    Ludo.myPlayerIndex = (typeof WiFi !== 'undefined' && WiFi.myPlayerIndex !== undefined) ? WiFi.myPlayerIndex : 0;

    Ludo.players = activeColorIndices.map((colorIdx, i) => {
      const def = Ludo.COLOR_DEFS[colorIdx];
      const isHuman = (Ludo.mode === 'local' || Ludo.mode === 'wifi') ? true : (i === 0);
      let name = '';
      if (Ludo.mode === 'wifi') {
        if (typeof WiFi !== 'undefined' && WiFi.players && WiFi.players[i]) {
          name = WiFi.players[i].name;
        } else {
          name = (i === Ludo.myPlayerIndex) ? (isAr ? 'أنت' : 'You') : (isAr ? `لاعب ${i + 1}` : `P${i + 1}`);
        }
      } else if (Ludo.mode === 'ai') {
        name = isHuman ? (isAr ? 'أنت' : 'You') : (isAr ? 'مجيب' : 'Mujib');
      } else {
        const profs = (typeof App !== 'undefined' && App.getPlayerProfiles) ? App.getPlayerProfiles() : null;
        name = (profs && profs[i] && profs[i].name) ? profs[i].name : (isAr ? `اللاعب ${i + 1}` : `Player ${i + 1}`);
      }

      const tokens = [];
      for (let t = 0; t < Ludo.tokenCount; t++) {
        tokens.push({
          id: t,
          step: -1, // -1: Base Launch Pad, 0..50: Track, 51..55: Home Run, 56: Home
          inHome: false
        });
      }

      return {
        idx: i,
        colorIdx: colorIdx,
        def: def,
        name: name,
        isHuman: isHuman,
        captures: 0,
        bonusRolls: 0,
        firstRollDone: false, // 75% boost for first roll!
        gateUnlocked: Ludo.rule !== 'battle',
        tokens: tokens
      };
    });

    Ludo.turn = 0;

    Ludo.buildUI();
    if (typeof switchScreen === 'function') switchScreen('ludo');
    Ludo.initCanvas();
    Ludo.renderCornerStations();
    Ludo.updateHUD();
    Ludo.startAnimationLoop();

    // Start background music if musicOn
    if (typeof Snd !== 'undefined' && Snd.musicOn && Snd.startMusic) {
      Snd.startMusic();
    }

    // If starting player is AI, trigger roll
    if (!Ludo.players[Ludo.turn].isHuman) {
      setTimeout(() => Ludo.aiPlayTurn(), 600);
    }
  },

  /* ---------------- BUILD GAME SCREEN UI ---------------- */
  // Top HUD with dual controls: Game SFX (🔊) & Music (🎵)
  buildUI() {
    const scr = document.getElementById('screen-ludo');
    if (!scr) return;
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    let ruleBadgeText = isAr ? 'كلاسيكي' : 'Classic';
    if (Ludo.rule === 'quick') ruleBadgeText = isAr ? 'سريع' : 'Quick';
    if (Ludo.rule === 'battle') ruleBadgeText = isAr ? 'تنافس' : 'Battle';

    const sfxIcon = (typeof Snd !== 'undefined' && Snd.muted) ? '🔇' : '🔊';
    const musicIcon = (typeof Snd !== 'undefined' && Snd.musicOn) ? '🎵' : '🎼';

    scr.innerHTML = `
      <header class="game-hdr ludo-hdr">
        <div class="hdr-left">
          <button class="icon-tool" id="btn-ld-music" title="${isAr ? 'الموسيقى' : 'Music'}">${musicIcon}</button>
          <button class="icon-tool" id="btn-ld-sfx" title="${isAr ? 'أصوات اللعب' : 'Game Sound'}">${sfxIcon}</button>
        </div>
        <div class="hdr-center">
          <div class="dama-mode-badge ld-rule-pill"><span>${ruleBadgeText}</span></div>
          <div class="badge" id="ld-turn-badge">
            <span class="turn-dot"></span>
            <span class="turn-txt">${isAr ? 'دورك' : 'Your Turn'}</span>
          </div>
        </div>
        <div class="hdr-right">
          <button class="icon-tool" id="btn-ld-restart" title="${isAr ? 'إعادة اللعب' : 'Restart'}">🔄</button>
          <button class="icon-tool" id="btn-ld-quit" title="${isAr ? 'خروج' : 'Quit'}">✕</button>
        </div>
      </header>

      <!-- Main Game Arena with Raised Board -->
      <div class="ludo-arena-wrap" id="ld-arena-wrap">
        <div class="ludo-board-wrap" id="ld-board-wrap">
          <canvas id="ludo-board-canvas" width="600" height="600"></canvas>
          <!-- HTML Overlay for Corner Stations & Choice Bubbles -->
          <div class="ludo-board-overlay" id="ld-board-overlay"></div>
        </div>
      </div>
    `;

    const wrap = scr.querySelector('#ld-board-wrap');
    if (wrap) {
      wrap.style.transform = `rotate(${Ludo.boardRotationDeg || 0}deg)`;
    }

    // Bind Top HUD Buttons
    scr.querySelector('#btn-ld-quit').onclick = () => Ludo.confirmQuit();
    const restBtn = scr.querySelector('#btn-ld-restart');
    if (restBtn) {
      restBtn.onclick = () => {
        Snd.click();
        const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
        showConfirm(
          '',
          isAr ? 'إعادة' : 'Restart',
          () => Ludo.startMatch(),
          false,
          null,
          isAr ? 'إلغاء' : 'Cancel',
          isAr ? 'إعادة بدء اللعبة؟' : 'Restart Game?'
        );
      };
    }

    // Dedicated SFX Control Button (أصوات اللعب)
    scr.querySelector('#btn-ld-sfx').onclick = () => {
      if (typeof Snd !== 'undefined') {
        const newMuted = !Snd.muted;
        Snd.setSfx(!newMuted);
        scr.querySelector('#btn-ld-sfx').textContent = newMuted ? '🔇' : '🔊';
      }
    };

    // Dedicated Music Control Button (صوت الموسيقى)
    scr.querySelector('#btn-ld-music').onclick = () => {
      if (typeof Snd !== 'undefined') {
        const newMusicOn = !Snd.musicOn;
        Snd.setMusic(newMusicOn);
        scr.querySelector('#btn-ld-music').textContent = newMusicOn ? '🎵' : '🎼';
      }
    };
  },

  /* ---------------- IN-BASE CORNER STATIONS ---------------- */
  // Top players: Station is AT TOP of base.
  // Bottom players: Station is AT BOTTOM of base (UNDER the airplanes)!
  renderCornerStations() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const overlay = document.getElementById('ld-board-overlay');
    if (!overlay) return;

    overlay.querySelectorAll('.ld-corner-station').forEach(el => el.remove());

    const stationPositions = [
      { id: 0, classPos: 'pos-bottom-left', colorKey: 'red' },
      { id: 1, classPos: 'pos-top-left', colorKey: 'green' },
      { id: 2, classPos: 'pos-top-right', colorKey: 'yellow' },
      { id: 3, classPos: 'pos-bottom-right', colorKey: 'blue' }
    ];

    stationPositions.forEach(sp => {
      const pIdx = Ludo.players.findIndex(p => p.colorIdx === sp.id);
      const isActive = pIdx !== -1;
      const p = isActive ? Ludo.players[pIdx] : null;

      const stationEl = document.createElement('div');
      stationEl.id = `ld-station-${sp.id}`;
      stationEl.className = `ld-corner-station ${sp.classPos} p-${sp.colorKey} ${isActive ? '' : 'dormant-base'} ${isActive && Ludo.turn === pIdx ? 'active-turn' : ''}`;

      if (!isActive) {
        stationEl.innerHTML = `
          <div class="ld-dormant-hangar">
            <span class="ld-dormant-icon">🔒</span>
            <span class="ld-dormant-text">${isAr ? 'مدرج مغلق' : 'Closed'}</span>
          </div>
        `;
        overlay.appendChild(stationEl);
        return;
      }

      const homeCount = p.tokens.filter(t => t.step === 56).length;
      const avatarIcon = p.isHuman ? '👤' : '🤖';

      let gateBadge = '';
      if (Ludo.rule === 'battle') {
        gateBadge = `<span class="ld-station-gate ${p.gateUnlocked ? 'unlocked' : 'locked'}" title="${isAr ? 'مدرج النهاية' : 'Runway Gate'}">${p.gateUnlocked ? '🔓' : '🔒'}</span>`;
      }

      const faceVal = (Ludo.turn === pIdx && Ludo.diceVal > 0) ? Ludo.diceVal : 1;
      const isMyTurn = Ludo.turn === pIdx;
      const canRollNow = isMyTurn && Ludo.phase === 'roll' && !Ludo.rolling && p.isHuman;

      stationEl.innerHTML = `
        <div class="ld-station-inner">
          <div class="ld-station-profile">
            <div class="ld-station-avatar" style="background:${p.def.color};">${avatarIcon}</div>
            <div class="ld-station-info">
              <span class="ld-station-name">${p.name}</span>
              <div class="ld-station-badges">
                <span class="ld-station-score">🏁 ${homeCount}/${Ludo.tokenCount}</span>
                ${gateBadge}
                ${p.captures > 0 ? `<span class="ld-station-caps">⚔️ ${p.captures}</span>` : ''}
              </div>
            </div>
          </div>

          <div class="ld-station-dice-box" id="ld-dice-box-${pIdx}">
            <div class="ld-station-dice ${canRollNow ? 'can-roll' : ''}" id="ld-dice-el-${pIdx}">
              ${Ludo.renderDiceFaceHTML(faceVal, p.def.color)}
            </div>
          </div>
        </div>
      `;

      const diceBox = stationEl.querySelector(`#ld-dice-box-${pIdx}`);
      if (diceBox) {
        diceBox.onclick = (e) => {
          e.stopPropagation();
          if (Ludo.mode === 'wifi') {
            if (Ludo.turn !== pIdx || Ludo.turn !== Ludo.myPlayerIndex || Ludo.phase !== 'roll' || Ludo.rolling) return;
            Ludo.rollDice();
          } else {
            if (Ludo.turn === pIdx && Ludo.phase === 'roll' && !Ludo.rolling && p.isHuman) {
              Ludo.rollDice();
            }
          }
        };
      }

      if (Ludo.boardRotationDeg) {
        stationEl.style.transform = `rotate(${-Ludo.boardRotationDeg}deg)`;
      }

      overlay.appendChild(stationEl);
    });
  },

  renderDiceFaceHTML(val, dotColor) {
    const pipsMap = {
      1: [{ cx: 50, cy: 50 }],
      2: [{ cx: 28, cy: 28 }, { cx: 72, cy: 72 }],
      3: [{ cx: 25, cy: 25 }, { cx: 50, cy: 50 }, { cx: 75, cy: 75 }],
      4: [{ cx: 28, cy: 28 }, { cx: 72, cy: 28 }, { cx: 28, cy: 72 }, { cx: 72, cy: 72 }],
      5: [{ cx: 26, cy: 26 }, { cx: 74, cy: 26 }, { cx: 50, cy: 50 }, { cx: 26, cy: 74 }, { cx: 74, cy: 74 }],
      6: [{ cx: 28, cy: 22 }, { cx: 72, cy: 22 }, { cx: 28, cy: 50 }, { cx: 72, cy: 50 }, { cx: 28, cy: 78 }, { cx: 72, cy: 78 }]
    };
    const pips = pipsMap[val] || pipsMap[1];
    const circles = pips.map(p => `<circle cx="${p.cx}%" cy="${p.cy}%" r="10.5" fill="${dotColor || '#0f172a'}" filter="drop-shadow(0 1px 2px rgba(0,0,0,0.5))" />`).join('');

    return `
      <svg class="dice-svg-face" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="diceShine" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="70%" stop-color="#f8fafc" />
            <stop offset="100%" stop-color="#e2e8f0" />
          </linearGradient>
        </defs>
        <rect width="100" height="100" rx="22" fill="url(#diceShine)" stroke="#cbd5e1" stroke-width="3" />
        ${circles}
      </svg>
    `;
  },

  /* ---------------- DICE INTERACTION: POP, SPIN & RETURN TO PLACE ---------------- */
  // 75% 6-roll boost on very first tap!
  rollDice(fixedVal = null) {
    if (Ludo.rolling || Ludo.phase !== 'roll') return;
    Ludo.rolling = true;
    Ludo.clearChoiceBubbles();
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    if (typeof Snd !== 'undefined' && Snd.dice) Snd.dice();
    if (navigator.vibrate) { try { navigator.vibrate(28); } catch (e) {} }

    const curPlayer = Ludo.players[Ludo.turn];
    const diceEl = document.getElementById(`ld-dice-el-${Ludo.turn}`);

    if (diceEl) {
      diceEl.classList.remove('can-roll');
      diceEl.classList.add('dice-popping');
    }

    // Determine target value upfront so deceleration leads smoothly to it
    const isTurnInitialRoll = (Ludo.diceQueue.length === 0);
    let finalVal = 1;
    if (fixedVal !== null) {
      finalVal = fixedVal;
    } else if (isTurnInitialRoll) {
      const allInBase = curPlayer.tokens.every(t => t.step === -1);
      const sixChance = allInBase ? 0.75 : 0.60;
      if (Math.random() < sixChance) {
        finalVal = 6;
      } else {
        finalVal = Math.floor(Math.random() * 5) + 1;
      }
    } else {
      finalVal = Math.floor(Math.random() * 6) + 1;
    }
    Ludo.diceVal = finalVal;

    // Wi-Fi Broadcast roll
    if (fixedVal === null && Ludo.mode === 'wifi' && Ludo.turn === Ludo.myPlayerIndex) {
      const msg = {
        type: 'LUDO_ROLL',
        playerIndex: Ludo.turn,
        val: finalVal
      };
      if (typeof WiFi !== 'undefined') {
        if (WiFi.isHost) WiFi.broadcast(msg);
        else WiFi.sendToHost(msg);
      }
    }

    // Fast snappy spin without annoying slow deceleration
    const delays = [35, 35, 35, 35, 35];
    let step = 0;

    const rollStep = () => {
      if (step < delays.length) {
        const isLast = (step === delays.length - 1);
        const tempVal = isLast ? finalVal : (Math.floor(Math.random() * 6) + 1);
        if (diceEl) {
          diceEl.innerHTML = Ludo.renderDiceFaceHTML(tempVal, curPlayer.def.color);
          const rotDeg = (step % 2 === 0 ? 1 : -1) * (14 - step);
          const scale = 1.25 - (step / delays.length) * 0.25;
          diceEl.style.transform = `scale(${scale}) rotate(${rotDeg}deg)`;
        }
        step++;
        setTimeout(rollStep, delays[step - 1]);
      } else {
        if (diceEl) {
          diceEl.innerHTML = Ludo.renderDiceFaceHTML(finalVal, curPlayer.def.color);
          diceEl.style.transform = '';
          diceEl.classList.remove('dice-popping');
          diceEl.classList.add('dice-landed-settle');
          setTimeout(() => diceEl.classList.remove('dice-landed-settle'), 260);
        }
        Ludo.rolling = false;
        Ludo.onDiceLanded();
      }
    };

    rollStep();
  },

  onDiceLanded() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const curPlayer = Ludo.players[Ludo.turn];

    Ludo.diceQueue.push(Ludo.diceVal);

    // Rule: Rolling a 6 allows rolling again!
    if (Ludo.diceVal === 6) {
      Ludo.consecutiveSixes++;
      if (Ludo.consecutiveSixes >= 3) {
        // "عند الحصول على 6 6 6 لا داعي لضهور نص تم تخطي الدور احذفة واضف صوت طننن عند الحصول على 666"
        if (typeof Snd !== 'undefined' && Snd.ludoTripleSix) Snd.ludoTripleSix();
        if (navigator.vibrate) { try { navigator.vibrate([70, 40, 110]); } catch (e) {} }

        Ludo.consecutiveSixes = 0;
        Ludo.diceQueue = [];
        setTimeout(() => Ludo.passTurn(), 700);
        return;
      }

      Ludo.phase = 'roll';
      Ludo.renderCornerStations();
      Ludo.updateHUD();

      if (!curPlayer.isHuman) {
        setTimeout(() => Ludo.aiPlayTurn(), 600);
      }
      return;
    }

    // Rolled non-six: proceed to Select & Move Phase
    Ludo.consecutiveSixes = 0;
    Ludo.phase = 'select';
    Ludo.prepareSelectPhase();
  },

  prepareSelectPhase() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const curPlayer = Ludo.players[Ludo.turn];

    Ludo.movableTokens = Ludo.getAllMovableTokensForQueue();

    if (Ludo.movableTokens.length === 0) {
      if (typeof toast === 'function') toast(isAr ? 'لا توجد حركة متاحة' : 'No legal moves');
      Ludo.diceQueue = [];
      Ludo.renderCornerStations();
      setTimeout(() => Ludo.passTurn(), 700);
      return;
    }

    // Auto-move single active token rule:
    // In Wi-Fi mode, only the active player triggers auto-move; remote opponent waits for LUDO_MOVE to prevent double-hop and freezing
    if (Ludo.mode === 'wifi' && Ludo.turn !== Ludo.myPlayerIndex) {
      Ludo.renderCornerStations();
      Ludo.updateHUD();
      return;
    }

    if (Ludo.diceQueue.length === 1 && Ludo.diceQueue[0] < 6) {
      const activeOnTrack = curPlayer.tokens.filter(t => t.step >= 0 && t.step < 56);
      const inBaseOrHome = curPlayer.tokens.filter(t => t.step === -1 || t.step === 56);

      if (activeOnTrack.length === 1 && (activeOnTrack.length + inBaseOrHome.length === curPlayer.tokens.length)) {
        const singleToken = activeOnTrack[0];
        if (Ludo.isMoveLegal(curPlayer.idx, singleToken, Ludo.diceQueue[0])) {
          Ludo.renderCornerStations();
          Ludo.updateHUD();
          setTimeout(() => {
            const moveVal = Ludo.diceQueue.shift();
            Ludo.executeSingleHop(singleToken.id, moveVal);
          }, 350);
          return;
        }
      }
    }

    Ludo.renderCornerStations();
    Ludo.updateHUD();

    if (!curPlayer.isHuman) {
      setTimeout(() => Ludo.aiChooseTokenAndMove(), 650);
    }
  },

  getAllMovableTokensForQueue() {
    const curPlayer = Ludo.players[Ludo.turn];
    const movable = [];

    curPlayer.tokens.forEach(tok => {
      if (tok.step === 56) return;

      const canUseAnyVal = Ludo.diceQueue.some(val => Ludo.isMoveLegal(curPlayer.idx, tok, val));
      if (canUseAnyVal) {
        movable.push(tok.id);
      }
    });

    return movable;
  },

  isMoveLegal(playerIdx, tok, diceVal) {
    const p = Ludo.players[playerIdx];
    if (tok.step === 56) return false;

    if (tok.step === -1) {
      return diceVal === 6;
    }

    const nextStep = tok.step + diceVal;

    if (Ludo.rule === 'battle' && !p.gateUnlocked) {
      return tok.step <= 50;
    } else {
      return nextStep <= 56;
    }
  },

  /* ---------------- INTERACTIVE CHOICE BUBBLES ---------------- */
  onTokenClicked(tokenId) {
    if (Ludo.phase !== 'select') return;
    const curPlayer = Ludo.players[Ludo.turn];
    if (!curPlayer.isHuman) return;

    const tok = curPlayer.tokens[tokenId];
    if (!tok) return;

    const validMovesForToken = [];
    Ludo.diceQueue.forEach((val, qIdx) => {
      if (Ludo.isMoveLegal(curPlayer.idx, tok, val)) {
        validMovesForToken.push({ val: val, qIdx: qIdx });
      }
    });

    if (validMovesForToken.length === 0) return;

    const uniqueVals = [...new Set(validMovesForToken.map(m => m.val))];

    if (uniqueVals.length === 1 || Ludo.diceQueue.length === 1) {
      Ludo.clearChoiceBubbles();
      const chosenVal = uniqueVals[0];
      const idxToRemove = Ludo.diceQueue.indexOf(chosenVal);
      if (idxToRemove !== -1) Ludo.diceQueue.splice(idxToRemove, 1);

      Ludo.executeSingleHop(tokenId, chosenVal);
      return;
    }

    Ludo.showChoiceBubbles(tok, uniqueVals);
  },

  showChoiceBubbles(tok, uniqueVals) {
    Ludo.clearChoiceBubbles();
    Ludo.activeBubblesTokenId = tok.id;

    const overlay = document.getElementById('ld-board-overlay');
    if (!overlay) return;

    const coords = Ludo.getTokenCoords(Ludo.turn, tok);
    const pctX = (coords.x / 600) * 100;
    const pctY = (coords.y / 600) * 100;

    const bubblesWrap = document.createElement('div');
    bubblesWrap.className = 'ld-move-bubbles';
    bubblesWrap.id = 'ld-move-bubbles';

    // Clamp coordinates safely inside board frame
    // "عند النقر على الطائرة وكانت الطائرة قريبة من حافة اللوح"
    const clampedX = Math.max(14, Math.min(86, pctX));
    const clampedY = Math.max(10, Math.min(90, pctY));

    let tx = -50;
    let ty = -135;

    // If near the top edge, flip bubbles BELOW the jet so they are never cut off!
    if (pctY < 22) {
      ty = 45;
    } else if (pctY > 82) {
      ty = -140;
    }

    if (pctX < 18) {
      tx = -15;
    } else if (pctX > 82) {
      tx = -85;
    }

    bubblesWrap.style.left = `${clampedX}%`;
    bubblesWrap.style.top = `${clampedY}%`;
    bubblesWrap.style.setProperty('--bubble-tx', `${tx}%`);
    bubblesWrap.style.setProperty('--bubble-ty', `${ty}%`);
    if (Ludo.boardRotationDeg) {
      bubblesWrap.style.transform = `translate(${tx}%, ${ty}%) rotate(${-Ludo.boardRotationDeg}deg)`;
    }

    uniqueVals.forEach(val => {
      const btn = document.createElement('button');
      btn.className = 'ld-bubble-btn';
      btn.type = 'button';
      btn.textContent = val;

      btn.onclick = (e) => {
        e.stopPropagation();
        Ludo.clearChoiceBubbles();

        const idxToRemove = Ludo.diceQueue.indexOf(val);
        if (idxToRemove !== -1) Ludo.diceQueue.splice(idxToRemove, 1);

        Ludo.executeSingleHop(tok.id, val);
      };

      bubblesWrap.appendChild(btn);
    });

    overlay.appendChild(bubblesWrap);
  },

  clearChoiceBubbles() {
    Ludo.activeBubblesTokenId = null;
    const existing = document.getElementById('ld-move-bubbles');
    if (existing) existing.remove();
  },

  /* ---------------- PHYSICAL HOP-BY-HOP MOVEMENT EXECUTION ---------------- */
  executeSingleHop(tokenId, dice, isNetworkMove = false) {
    if (!isNetworkMove && Ludo.mode === 'wifi' && Ludo.turn === Ludo.myPlayerIndex) {
      const msg = {
        type: 'LUDO_MOVE',
        playerIndex: Ludo.turn,
        tokenId: tokenId,
        val: dice
      };
      if (typeof WiFi !== 'undefined') {
        if (WiFi.isHost) WiFi.broadcast(msg);
        else WiFi.sendToHost(msg);
      }
    }
    Ludo.phase = 'moving';
    Ludo.clearChoiceBubbles();
    const curPlayer = Ludo.players[Ludo.turn];
    const tok = curPlayer.tokens[tokenId];

    if (tok.step === -1) {
      tok.step = 0;
      if (typeof Snd !== 'undefined' && Snd.ludoTakeoff) Snd.ludoTakeoff();
      else if (typeof Snd !== 'undefined' && Snd.move) Snd.move();

      Ludo.afterSingleHopDone(tok);
      return;
    }

    const path = [];
    let curStep = tok.step;
    for (let s = 1; s <= dice; s++) {
      let stepTarget = curStep + 1;
      if (Ludo.rule === 'battle' && !curPlayer.gateUnlocked) {
        if (stepTarget > 51) stepTarget = 0;
      }
      curStep = Math.min(56, stepTarget);
      path.push(curStep);
    }

    const startPos = Ludo.getTokenCoords(curPlayer.idx, tok);
    const firstCellPos = Ludo.getStepCellCoords(curPlayer.idx, path[0]);

    Ludo.movingToken = {
      playerIdx: curPlayer.idx,
      tokenId: tokenId,
      path: path,
      hopIdx: 0,
      hopStartTime: performance.now(),
      hopDuration: 175,
      fromPos: startPos,
      toPos: firstCellPos
    };
  },

  getStepCellCoords(playerIdx, stepVal) {
    const p = Ludo.players[playerIdx];
    const cs = 600 / 15;

    if (stepVal === 56) {
      return { x: 7.5 * cs, y: 7.5 * cs };
    }

    if (stepVal >= 51 && stepVal <= 55) {
      const corridorIdx = stepVal - 51;
      const cell = Ludo.HOME_CORRIDORS[p.colorIdx][corridorIdx];
      return { x: (cell.c + 0.5) * cs, y: (cell.r + 0.5) * cs };
    }

    const globalIdx = (p.def.startTrackIdx + stepVal) % 52;
    const cell = Ludo.TRACK_CELLS[globalIdx];
    return { x: (cell.c + 0.5) * cs, y: (cell.r + 0.5) * cs };
  },

  afterSingleHopDone(tok) {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const curPlayer = Ludo.players[Ludo.turn];

    if (tok.step === 56) {
      tok.inHome = true;
      if (typeof Snd !== 'undefined' && Snd.ludoHome) Snd.ludoHome();
      else if (typeof Snd !== 'undefined' && Snd.win) Snd.win();

      if (Ludo.rule === 'quick') {
        if (typeof toast === 'function') toast(isAr ? '🏁 هبطت أول طائرة وحققت الفوز السريع! 🎉' : '🏁 Quick Win achieved! 🎉');
        Ludo.onGameOver(Ludo.turn);
        return;
      } else {
        const allHome = curPlayer.tokens.every(t => t.step === 56);
        if (allHome) {
          if (typeof toast === 'function') toast(isAr ? '🏁 وصلت كل الطائرات وفزت باللعبة! 🎉' : '🏁 All jets reached home! You win! 🎉');
          Ludo.onGameOver(Ludo.turn);
          return;
        }
      }

      // "عند ايصال طائرة للنهاية يحصل اللاعب على دور اخر" (بدون نص منبثق)
      curPlayer.bonusRolls = (curPlayer.bonusRolls || 0) + 1;
    }

    if (tok.step >= 0 && tok.step <= 50) {
      const globalCellIdx = (curPlayer.def.startTrackIdx + tok.step) % 52;
      const isSafeCell = Ludo.SAFE_TRACK_INDICES.includes(globalCellIdx);

      if (!isSafeCell) {
        Ludo.players.forEach(otherP => {
          if (otherP.idx === curPlayer.idx) return;

          otherP.tokens.forEach(otherTok => {
            if (otherTok.step >= 0 && otherTok.step <= 50) {
              const otherCellIdx = (otherP.def.startTrackIdx + otherTok.step) % 52;
              if (otherCellIdx === globalCellIdx) {
                // "عند ارجاع طائرة الخصم ترجع من مكانها التي هي عليه الى مكان البداية داخل المربع"
                const capturedFrom = Ludo.getStepCellCoords(otherP.idx, otherTok.step);
                const destPockets = Ludo.BASE_POCKETS[Ludo.tokenCount][otherP.colorIdx];
                const pock = destPockets[otherTok.id % destPockets.length];
                const cs = 600 / 15;
                const capturedTo = { x: pock.c * cs, y: pock.r * cs };

                otherTok.step = -1;
                curPlayer.captures++;
                curPlayer.bonusRolls = (curPlayer.bonusRolls || 0) + 1;

                Ludo.returningTokens.push({
                  playerIdx: otherP.idx,
                  tokenId: otherTok.id,
                  fromPos: capturedFrom,
                  toPos: capturedTo,
                  startTime: performance.now(),
                  duration: 650,
                  def: otherP.def
                });

                if (typeof Snd !== 'undefined' && Snd.ludoCapture) Snd.ludoCapture();
                if (typeof Snd !== 'undefined' && Snd.ludoReturn) Snd.ludoReturn();
                if (navigator.vibrate) { try { navigator.vibrate([35, 50, 75]); } catch (e) {} }

                if (Ludo.rule === 'battle' && !curPlayer.gateUnlocked) {
                  curPlayer.gateUnlocked = true;
                  if (typeof toast === 'function') toast(isAr ? '⚔️ أسقطت طائرة المنافس! تم فتح مدرج النهاية 🔓 وحصلت على رمية إضافية 🎲' : '⚔️ Jet downed! Home runway unlocked 🔓 + Bonus roll 🎲');
                } else {
                  if (typeof toast === 'function') toast(isAr ? `⚔️ ${curPlayer.name} أسقط طائرة ${otherP.name}! رمية إضافية 🎲` : `⚔️ Captured! Bonus roll 🎲`);
                }
              }
            }
          });
        });
      }
    }

    if (Ludo.diceQueue.length > 0 && Ludo.winner === -1) {
      Ludo.phase = 'select';
      Ludo.prepareSelectPhase();
      return;
    }

    if (curPlayer.bonusRolls > 0 && Ludo.winner === -1) {
      curPlayer.bonusRolls--;
      Ludo.phase = 'roll';
      Ludo.diceVal = 0;
      Ludo.diceQueue = [];
      Ludo.renderCornerStations();
      Ludo.updateHUD();

      if (!curPlayer.isHuman) {
        setTimeout(() => Ludo.aiPlayTurn(), 600);
      }
      return;
    }

    Ludo.passTurn();
  },

  passTurn() {
    if (Ludo.winner >= 0) return;
    Ludo.turn = (Ludo.turn + 1) % Ludo.players.length;
    Ludo.phase = 'roll';
    Ludo.diceVal = 0;
    Ludo.diceQueue = [];
    Ludo.consecutiveSixes = 0;
    Ludo.movableTokens = [];
    Ludo.clearChoiceBubbles();

    Ludo.renderCornerStations();
    Ludo.updateHUD();

    const nextPlayer = Ludo.players[Ludo.turn];
    if (!nextPlayer.isHuman) {
      setTimeout(() => Ludo.aiPlayTurn(), 550);
    }
  },

  /* ---------------- MUJIB AI ENGINE ---------------- */
  aiPlayTurn() {
    if (!Ludo.active || Ludo.winner >= 0 || Ludo.players[Ludo.turn].isHuman) return;
    Ludo.rollDice();
  },

  aiChooseTokenAndMove() {
    if (!Ludo.active || Ludo.winner >= 0 || Ludo.players[Ludo.turn].isHuman) return;
    if (Ludo.diceQueue.length === 0) return;

    const curPlayer = Ludo.players[Ludo.turn];
    const movable = Ludo.getAllMovableTokensForQueue();
    if (movable.length === 0) {
      Ludo.diceQueue = [];
      setTimeout(() => Ludo.passTurn(), 600);
      return;
    }

    let bestTokenId = movable[0];
    let bestMoveVal = Ludo.diceQueue[0];
    let bestScore = -Infinity;

    movable.forEach(tokenId => {
      const tok = curPlayer.tokens[tokenId];
      Ludo.diceQueue.forEach(val => {
        if (!Ludo.isMoveLegal(curPlayer.idx, tok, val)) return;

        let score = 0;
        if (tok.step === -1 && val === 6) score += 900;
        if (tok.step + val === 56) score += 1600;

        const targetStep = tok.step + val;
        if (targetStep >= 0 && targetStep <= 50) {
          const targetGlobal = (curPlayer.def.startTrackIdx + targetStep) % 52;
          if (!Ludo.SAFE_TRACK_INDICES.includes(targetGlobal)) {
            Ludo.players.forEach(otherP => {
              if (otherP.idx === curPlayer.idx) return;
              otherP.tokens.forEach(otherTok => {
                if (otherTok.step >= 0 && otherTok.step <= 50) {
                  const otherGlobal = (otherP.def.startTrackIdx + otherTok.step) % 52;
                  if (otherGlobal === targetGlobal) {
                    score += 2200;
                    if (Ludo.rule === 'battle' && !curPlayer.gateUnlocked) score += 3200;
                  }
                }
              });
            });
          }
        }

        if (tok.step >= 0) score += tok.step * 10;
        score += Math.random() * 25;

        if (score > bestScore) {
          bestScore = score;
          bestTokenId = tokenId;
          bestMoveVal = val;
        }
      });
    });

    const idx = Ludo.diceQueue.indexOf(bestMoveVal);
    if (idx !== -1) Ludo.diceQueue.splice(idx, 1);

    Ludo.executeSingleHop(bestTokenId, bestMoveVal);
  },

  /* ---------------- CANVAS BOARD RENDERING ---------------- */
  initCanvas() {
    Ludo.canvas = document.getElementById('ludo-board-canvas');
    if (!Ludo.canvas) return;
    Ludo.ctx = Ludo.canvas.getContext('2d');

    Ludo.canvas.onclick = (e) => {
      if (Ludo.phase !== 'select') return;
      if (Ludo.mode === 'wifi' && Ludo.turn !== Ludo.myPlayerIndex) return;
      const curPlayer = Ludo.players[Ludo.turn];
      if (!curPlayer.isHuman) return;

      const rect = Ludo.canvas.getBoundingClientRect();
      const scale = 600 / rect.width;
      let rawX = (e.clientX - rect.left) * scale;
      let rawY = (e.clientY - rect.top) * scale;

      const deg = Ludo.boardRotationDeg || 0;
      let x = rawX;
      let y = rawY;
      if (deg === 180) {
        x = 600 - rawX;
        y = 600 - rawY;
      } else if (deg === 90) {
        x = rawY;
        y = 600 - rawX;
      } else if (deg === 270) {
        x = 600 - rawY;
        y = rawX;
      }

      const clickedTokenId = Ludo.findClickedToken(x, y);
      if (clickedTokenId !== null) {
        Ludo.onTokenClicked(clickedTokenId);
      } else {
        Ludo.clearChoiceBubbles();
      }
    };
  },

  findClickedToken(clickX, clickY) {
    const curPlayer = Ludo.players[Ludo.turn];
    const cellSize = 600 / 15;
    const hitRadius = cellSize * 0.95;

    for (const tokenId of Ludo.movableTokens) {
      const tok = curPlayer.tokens[tokenId];
      const pos = Ludo.getTokenCoords(Ludo.turn, tok);
      const d = Math.hypot(clickX - pos.x, clickY - pos.y);
      if (d <= hitRadius) {
        return tokenId;
      }
    }
    return null;
  },

  getTokenCoords(playerIdx, tok) {
    const cs = 600 / 15;
    const p = Ludo.players[playerIdx];

    // In Base Hangar Launch Pad:
    if (tok.step === -1) {
      const pockets = Ludo.BASE_POCKETS[Ludo.tokenCount][p.colorIdx];
      const pock = pockets[tok.id % pockets.length];
      return { x: pock.c * cs, y: pock.r * cs };
    }

    // In Home Goal (Step 56):
    if (tok.step === 56) {
      const spread = (tok.id - (Ludo.tokenCount - 1) / 2) * 11;
      // Position clearly inside each player's colored home triangle (never obscured under center black circle)
      if (p.colorIdx === 0) {
        // Red: Bottom triangle, facing up
        return { x: 7.5 * cs + spread, y: 8.18 * cs };
      } else if (p.colorIdx === 1) {
        // Green: Left triangle, facing right
        return { x: 6.82 * cs, y: 7.5 * cs + spread };
      } else if (p.colorIdx === 2) {
        // Yellow: Top triangle, facing down
        return { x: 7.5 * cs + spread, y: 6.82 * cs };
      } else {
        // Blue: Right triangle, facing left
        return { x: 8.18 * cs, y: 7.5 * cs + spread };
      }
    }

    // In Home Run Corridor (Steps 51..55):
    if (tok.step >= 51 && tok.step <= 55) {
      const corridorIdx = tok.step - 51;
      const cell = Ludo.HOME_CORRIDORS[p.colorIdx][corridorIdx];
      return { x: (cell.c + 0.5) * cs, y: (cell.r + 0.5) * cs };
    }

    // On Outer Track (Steps 0..50):
    const globalIdx = (p.def.startTrackIdx + tok.step) % 52;
    const cell = Ludo.TRACK_CELLS[globalIdx];
    return { x: (cell.c + 0.5) * cs, y: (cell.r + 0.5) * cs };
  },

  getAirplaneAngle(playerIdx, tok) {
    const p = Ludo.players[playerIdx];

    if (tok.step === -1) return p.def.runwayAngle;
    if (tok.step >= 51 && tok.step <= 56) {
      const angles = [
        -Math.PI / 2, // Red: facing UP
        0,            // Green: facing RIGHT
        Math.PI / 2,  // Yellow: facing DOWN
        Math.PI       // Blue: facing LEFT
      ];
      return angles[p.colorIdx];
    }

    const globalIdx = (p.def.startTrackIdx + tok.step) % 52;
    const nextGlobalIdx = (globalIdx + 1) % 52;
    const c1 = Ludo.TRACK_CELLS[globalIdx];
    const c2 = Ludo.TRACK_CELLS[nextGlobalIdx];
    return Math.atan2(c2.r - c1.r, c2.c - c1.c);
  },

  /* ---------------- ANIMATION & RENDER LOOP ---------------- */
  startAnimationLoop() {
    if (Ludo.animId) cancelAnimationFrame(Ludo.animId);

    const render = (now) => {
      if (!Ludo.active) return;
      Ludo.pulsePhase += 0.05;

      Ludo.updateMovingTokenPhysics(now);

      Ludo.drawBoard();
      Ludo.drawTokens();

      Ludo.animId = requestAnimationFrame(render);
    };

    Ludo.animId = requestAnimationFrame(render);
  },

  updateMovingTokenPhysics(now) {
    if (!Ludo.movingToken) return;
    const mt = Ludo.movingToken;
    const curPlayer = Ludo.players[mt.playerIdx];
    const tok = curPlayer.tokens[mt.tokenId];

    const elapsed = now - mt.hopStartTime;
    const t = Math.min(1, elapsed / mt.hopDuration);

    if (t >= 1) {
      tok.step = mt.path[mt.hopIdx];

      if (typeof Snd !== 'undefined' && Snd.ludoMove) Snd.ludoMove(mt.hopIdx + 1);
      else if (typeof Snd !== 'undefined' && Snd.move) Snd.move();

      mt.hopIdx++;
      if (mt.hopIdx >= mt.path.length) {
        Ludo.movingToken = null;
        Ludo.afterSingleHopDone(tok);
        return;
      }

      mt.fromPos = mt.toPos;
      mt.toPos = Ludo.getStepCellCoords(mt.playerIdx, mt.path[mt.hopIdx]);
      mt.hopStartTime = now;
    }
  },

  /* ---------------- BOARD CANVAS DRAWING ---------------- */
  drawBoard() {
    const ctx = Ludo.ctx;
    if (!ctx) return;
    const cs = 600 / 15;

    ctx.clearRect(0, 0, 600, 600);

    // 1. Board Background
    const bgGrad = ctx.createRadialGradient(300, 300, 50, 300, 300, 420);
    bgGrad.addColorStop(0, '#131b2e');
    bgGrad.addColorStop(1, '#0a0f1d');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, 600, 600);

    // 2. Draw 4 Corner Bases with PERMANENT Circular Launch Pads
    // "على المربعات اجعل في كل مربع دائرة تكون الطائرة عليها قبل الانطلاق وتضل دائرة بعد انطلاق الطائرة"
    const drawBase = (row, col, color, darkColor, lightColor, playerIdx) => {
      const bx = col * cs, by = row * cs, bw = 6 * cs, bh = 6 * cs;

      const baseGrad = ctx.createLinearGradient(bx, by, bx + bw, by + bh);
      baseGrad.addColorStop(0, darkColor);
      baseGrad.addColorStop(1, '#080d19');
      ctx.fillStyle = baseGrad;
      ctx.beginPath();
      ctx.roundRect(bx + 4, by + 4, bw - 8, bh - 8, 16);
      ctx.fill();

      ctx.strokeStyle = color;
      ctx.lineWidth = 2.5;
      ctx.stroke();

      // Inner Tarmac Runway Markings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([4, 6]);
      ctx.strokeRect(bx + 14, by + 14, bw - 28, bh - 28);
      ctx.setLineDash([]);

      // PERMANENT LAUNCH PADS (Always drawn on base floor!)
      const pockets = Ludo.BASE_POCKETS[Ludo.tokenCount][playerIdx];
      pockets.forEach(pock => {
        const cx = pock.c * cs, cy = pock.r * cs;
        const padR = cs * 0.44;

        ctx.save();
        // Pad 3D shadow & base
        ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
        ctx.shadowBlur = 6;
        ctx.shadowOffsetY = 3;

        // Launch Pad Base Disk
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, padR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // White Center Core (الدوائر التي تقف عليها الطائرات بيضاء من الوسط)
        ctx.save();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx, cy, padR * 0.75, 0, Math.PI * 2);
        ctx.fill();

        // Concentric Target Guide Ring in Color
        ctx.strokeStyle = color;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, padR * 0.38, 0, Math.PI * 2);
        ctx.stroke();

        // Subtle Center Pin
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      });
    };

    drawBase(9, 0, '#ff1e42', '#99001a', '#ff758c', 0); // Red
    drawBase(0, 0, '#00e676', '#007a33', '#69f0ae', 1); // Green
    drawBase(0, 9, '#ffd600', '#997a00', '#fff59d', 2); // Yellow
    drawBase(9, 9, '#00b0ff', '#0059b2', '#80d8ff', 3); // Blue

    // 3. Track Cells Grid with Crisp Edges and Central Guide Dots
    // "حواف النقاط الصغيرة اجعلها اوضح"
    for (let r = 0; r < 15; r++) {
      for (let c = 0; c < 15; c++) {
        const inCorner = (r < 6 && c < 6) || (r < 6 && c >= 9) || (r >= 9 && c < 6) || (r >= 9 && c >= 9);
        const inCenter = (r >= 6 && r <= 8 && c >= 6 && c <= 8);
        if (inCorner || inCenter) continue;

        const x = c * cs, y = r * cs;

        // Clear ivory cell background
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(x + 0.5, y + 0.5, cs - 1, cs - 1);

        // Crisp, high-contrast dark-slate border
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 1.4;
        ctx.strokeRect(x + 0.5, y + 0.5, cs - 1, cs - 1);

        // Small clear center guide dot
        ctx.fillStyle = '#cbd5e1';
        ctx.beginPath();
        ctx.arc(x + cs * 0.5, y + cs * 0.5, 1.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 4. Colored Home Corridors & Start Cells with Chevron Arrows
    // Red Start & Home Column (bottom arm)
    ctx.fillStyle = '#ff1e42';
    ctx.fillRect(6 * cs, 13 * cs, cs, cs);
    for (let r = 9; r <= 13; r++) {
      ctx.fillStyle = '#ff1e42';
      ctx.fillRect(7 * cs, r * cs, cs, cs);
      Ludo.drawChevronArrow(ctx, 7.5 * cs, (r + 0.5) * cs, -Math.PI / 2, 'rgba(255,255,255,0.85)');
    }

    // Green Start & Home Row (left arm)
    ctx.fillStyle = '#00e676';
    ctx.fillRect(1 * cs, 6 * cs, cs, cs);
    for (let c = 1; c <= 5; c++) {
      ctx.fillStyle = '#00e676';
      ctx.fillRect(c * cs, 7 * cs, cs, cs);
      Ludo.drawChevronArrow(ctx, (c + 0.5) * cs, 7.5 * cs, 0, 'rgba(255,255,255,0.85)');
    }

    // Yellow Start & Home Column (top arm)
    ctx.fillStyle = '#ffd600';
    ctx.fillRect(8 * cs, 1 * cs, cs, cs);
    for (let r = 1; r <= 5; r++) {
      ctx.fillStyle = '#ffd600';
      ctx.fillRect(7 * cs, r * cs, cs, cs);
      Ludo.drawChevronArrow(ctx, 7.5 * cs, (r + 0.5) * cs, Math.PI / 2, 'rgba(0,0,0,0.6)');
    }

    // Blue Start & Home Row (right arm)
    ctx.fillStyle = '#00b0ff';
    ctx.fillRect(13 * cs, 8 * cs, cs, cs);
    for (let c = 9; c <= 13; c++) {
      ctx.fillStyle = '#00b0ff';
      ctx.fillRect(c * cs, 7 * cs, cs, cs);
      Ludo.drawChevronArrow(ctx, (c + 0.5) * cs, 7.5 * cs, Math.PI, 'rgba(255,255,255,0.85)');
    }

    // 5. Safe Cells: Radiant, High-Definition Golden Star Plates (⭐)
    // "النجمات اجعلها اوضح"
    Ludo.SAFE_TRACK_INDICES.forEach(trackIdx => {
      const cell = Ludo.TRACK_CELLS[trackIdx];
      const cx = (cell.c + 0.5) * cs, cy = (cell.r + 0.5) * cs;

      ctx.save();
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 8;
      const plateGrad = ctx.createRadialGradient(cx, cy, 2, cx, cy, cs * 0.44);
      plateGrad.addColorStop(0, '#fef3c7');
      plateGrad.addColorStop(0.65, '#fbbf24');
      plateGrad.addColorStop(1, '#d97706');
      ctx.fillStyle = plateGrad;
      ctx.beginPath();
      ctx.arc(cx, cy, cs * 0.43, 0, Math.PI * 2);
      ctx.fill();

      // Bold outer metallic ring
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 2.0;
      ctx.stroke();
      ctx.restore();

      // Crisp Star Text with drop shadow
      ctx.save();
      ctx.font = 'bold 22px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 1;
      ctx.fillStyle = '#b45309';
      ctx.fillText('⭐', cx, cy + 1);
      ctx.restore();
    });

    // 6. Battle Mode Gate Locks
    if (Ludo.rule === 'battle') {
      Ludo.players.forEach(p => {
        const cell = Ludo.TRACK_CELLS[p.def.homeEntryTrackIdx];
        const cx = (cell.c + 0.5) * cs, cy = (cell.r + 0.5) * cs;

        ctx.fillStyle = p.gateUnlocked ? 'rgba(0, 230, 118, 0.28)' : 'rgba(255, 30, 66, 0.28)';
        ctx.beginPath();
        ctx.arc(cx, cy, cs * 0.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.font = '16px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(p.gateUnlocked ? '🔓' : '🔒', cx, cy);
      });
    }

    // 7. Center Home Triangles (Diamond convergence at Center 7.5, 7.5)
    const midX = 7.5 * cs, midY = 7.5 * cs;

    ctx.fillStyle = '#ff1e42';
    ctx.beginPath();
    ctx.moveTo(6 * cs, 9 * cs); ctx.lineTo(9 * cs, 9 * cs); ctx.lineTo(midX, midY);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#00e676';
    ctx.beginPath();
    ctx.moveTo(6 * cs, 6 * cs); ctx.lineTo(6 * cs, 9 * cs); ctx.lineTo(midX, midY);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#ffd600';
    ctx.beginPath();
    ctx.moveTo(6 * cs, 6 * cs); ctx.lineTo(9 * cs, 6 * cs); ctx.lineTo(midX, midY);
    ctx.closePath(); ctx.fill();

    ctx.fillStyle = '#00b0ff';
    ctx.beginPath();
    ctx.moveTo(9 * cs, 6 * cs); ctx.lineTo(9 * cs, 9 * cs); ctx.lineTo(midX, midY);
    ctx.closePath(); ctx.fill();

    // Center Golden Victory Ring & Crown
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(midX, midY, cs * 0.65, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#fbbf24';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('👑', midX, midY);

    // 8. Board Outer Metallic Deluxe Frame
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 596, 596);
  },

  drawChevronArrow(ctx, cx, cy, angle, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.strokeStyle = color;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-6, -5);
    ctx.lineTo(0, 0);
    ctx.lineTo(-6, 5);
    ctx.stroke();
    ctx.restore();
  },

  /* ---------------- DRAW AIRPLANE TOKENS ---------------- */
  drawTokens() {
    try {
      const ctx = Ludo.ctx;
      if (!ctx) return;
      const cs = 600 / 15;

      // Occupancy map for shared cells:
      const cellOccupancy = {};
      Ludo.players.forEach(p => {
        p.tokens.forEach(tok => {
          if (Ludo.movingToken && Ludo.movingToken.playerIdx === p.idx && Ludo.movingToken.tokenId === tok.id) return;
          if (Ludo.returningTokens && Ludo.returningTokens.some(r => r.playerIdx === p.idx && r.tokenId === tok.id)) return;
          if (tok.step === -1 || tok.step === 56) return;

          let cellKey = '';
          if (tok.step >= 0 && tok.step <= 50) {
            const globalIdx = (p.def.startTrackIdx + tok.step) % 52;
            cellKey = `track_${globalIdx}`;
          } else if (tok.step >= 51 && tok.step <= 55) {
            cellKey = `corridor_${p.colorIdx}_${tok.step}`;
          }
          if (cellKey) {
            if (!cellOccupancy[cellKey]) cellOccupancy[cellKey] = [];
            cellOccupancy[cellKey].push({ playerIdx: p.idx, tokenId: tok.id });
          }
        });
      });

      Ludo.players.forEach(p => {
        p.tokens.forEach(tok => {
          let coords = Ludo.getTokenCoords(p.idx, tok);
          let angle = Ludo.getAirplaneAngle(p.idx, tok);
          let arcElev = 0;
          let scaleMult = 1.0;
          let isShared = false;
          let sharedOffset = { dx: 0, dy: 0 };
          let sharedScale = 1.0;

          // Smooth flight animation for moving token
          if (Ludo.movingToken && Ludo.movingToken.playerIdx === p.idx && Ludo.movingToken.tokenId === tok.id) {
            const mt = Ludo.movingToken;
            const now = performance.now();
            const elapsed = now - mt.hopStartTime;
            const t = Math.min(1, elapsed / mt.hopDuration);

            const smoothT = (1 - Math.cos(t * Math.PI)) * 0.5;
            coords = {
              x: mt.fromPos.x + (mt.toPos.x - mt.fromPos.x) * smoothT,
              y: mt.fromPos.y + (mt.toPos.y - mt.fromPos.y) * smoothT
            };

            arcElev = -Math.sin(t * Math.PI) * 7;
            scaleMult = 1.0 + Math.sin(t * Math.PI) * 0.10;
            angle = Math.atan2(mt.toPos.y - mt.fromPos.y, mt.toPos.x - mt.fromPos.x);
          }

          // Return-to-base flight animation for captured tokens
          if (Ludo.returningTokens) {
            const returning = Ludo.returningTokens.find(r => r.playerIdx === p.idx && r.tokenId === tok.id);
            if (returning) {
              const now = performance.now();
              const elapsed = now - returning.startTime;
              const t = Math.min(1, elapsed / returning.duration);
              const smoothT = (1 - Math.cos(t * Math.PI)) * 0.5;

              coords = {
                x: returning.fromPos.x + (returning.toPos.x - returning.fromPos.x) * smoothT,
                y: returning.fromPos.y + (returning.toPos.y - returning.fromPos.y) * smoothT
              };

              arcElev = -Math.sin(t * Math.PI) * 28;
              scaleMult = 1.0 + Math.sin(t * Math.PI) * 0.25;
              angle = Math.atan2(returning.toPos.y - returning.fromPos.y, returning.toPos.x - returning.fromPos.x) + t * Math.PI * 2;

              if (t >= 1) {
                Ludo.returningTokens = Ludo.returningTokens.filter(r => r !== returning);
              }
            }
          }

          // Shared cell handling — 100% crash-proof for 2, 3, 4, or any number of tokens
          let cellKey = '';
          if (tok.step >= 0 && tok.step <= 50) {
            const globalIdx = (p.def.startTrackIdx + tok.step) % 52;
            cellKey = `track_${globalIdx}`;
          } else if (tok.step >= 51 && tok.step <= 55) {
            cellKey = `corridor_${p.colorIdx}_${tok.step}`;
          }

          if (cellKey && cellOccupancy[cellKey] && cellOccupancy[cellKey].length > 1) {
            isShared = true;
            const list = cellOccupancy[cellKey];
            const rawIdx = list.findIndex(item => item.playerIdx === p.idx && item.tokenId === tok.id);
            const myPos = rawIdx >= 0 ? rawIdx : 0;
            if (list.length === 2) {
              sharedScale = 0.65;
              sharedOffset = (myPos === 0) ? { dx: -7, dy: -5 } : { dx: 7, dy: 5 };
            } else if (list.length === 3) {
              sharedScale = 0.55;
              const offs3 = [{ dx: -8, dy: -7 }, { dx: 8, dy: -7 }, { dx: 0, dy: 7 }];
              sharedOffset = offs3[myPos % 3];
            } else {
              sharedScale = 0.50;
              const offs4 = [{ dx: -8, dy: -8 }, { dx: 8, dy: -8 }, { dx: -8, dy: 8 }, { dx: 8, dy: 8 }];
              sharedOffset = offs4[myPos % 4];
            }
          }

          const isTurnPlayer = (Ludo.turn === p.idx);
          const isMovable = Ludo.phase === 'select' && isTurnPlayer && Ludo.movableTokens.includes(tok.id);
          const shouldGlow = isMovable || (isShared && isTurnPlayer && (Ludo.phase === 'select' || Ludo.phase === 'roll'));

          const isHomeGoal = (tok.step === 56);
          // Finished planes: size cs * 0.70 with golden victory aura
          const jetSize = isHomeGoal ? (cs * 0.70) : (cs * 0.95 * scaleMult * sharedScale);

          Ludo.drawAirplane(
            ctx,
            coords.x + (sharedOffset.dx || 0),
            coords.y + (sharedOffset.dy || 0) + arcElev,
            jetSize,
            angle,
            p.def.color,
            p.def.dark,
            p.def.light,
            shouldGlow,
            isHomeGoal,
            Ludo.pulsePhase
          );
        });
      });
    } catch (err) {
      console.error('Ludo drawTokens safeguard caught error:', err);
    }
  },

  // Ultra-Clear, Iconic Supersonic Jet Fighter Drawing
  // "غير الوان الطائرات كل لاعب لون طائرتة نفس لون المربع الخاص به"
  drawAirplane(ctx, x, y, size, angle, color, darkColor, lightColor, isMovable, isHome, pulse) {
    ctx.save();
    ctx.translate(x, y);

    // Movable / Active Halo Ring (Pulsating Runway Target)
    if (isMovable) {
      const pSin = (Math.sin(pulse * 3.5) + 1) * 0.5;
      ctx.save();
      ctx.strokeStyle = '#ffd600';
      ctx.lineWidth = Math.max(2, 3.5 + pSin * 2.5);
      ctx.shadowColor = '#ffd600';
      ctx.shadowBlur = 14 + pSin * 10;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.65 + pSin * 3, 0, Math.PI * 2);
      ctx.stroke();

      ctx.setLineDash([4, 4]);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.restore();
    }

    // Winning / Home Jet Victorious Golden Aura
    if (isHome) {
      ctx.save();
      ctx.strokeStyle = '#f59e0b';
      ctx.lineWidth = 2.4;
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.60, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    const hoverY = isMovable ? Math.sin(pulse * 4) * 2.0 : 0;
    ctx.translate(0, hoverY);
    ctx.rotate(angle);

    const skin = Ludo.skin || localStorage.getItem('ld_skin') || 'plane';
    if (skin === 'rocket') {
      Ludo.drawRocket(ctx, size, color, darkColor, lightColor, isHome);
      ctx.restore();
      return;
    }
    if (skin === 'ufo') {
      Ludo.drawUfo(ctx, size, color, darkColor, lightColor, isHome);
      ctx.restore();
      return;
    }
    if (skin === 'crown') {
      ctx.rotate(-angle); // Keep crown upright
      Ludo.drawCrown(ctx, size, color, darkColor, lightColor, isHome);
      ctx.restore();
      return;
    }

    // 1. Ambient Drop Shadow underneath the jet
    if (!isHome) {
      ctx.save();
      ctx.shadowColor = 'rgba(0, 0, 0, 0.7)';
      ctx.shadowBlur = isMovable ? 12 : 7;
      ctx.shadowOffsetY = isMovable ? 7 : 4;

      // Twin Jet Exhaust Thrusters & Flame Plumes
      ctx.fillStyle = '#ff6d00';
      ctx.beginPath();
      ctx.arc(-size * 0.44, -size * 0.13, size * 0.08, 0, Math.PI * 2);
      ctx.arc(-size * 0.44, size * 0.13, size * 0.08, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffd600';
      ctx.beginPath();
      ctx.arc(-size * 0.46, -size * 0.13, size * 0.045, 0, Math.PI * 2);
      ctx.arc(-size * 0.46, size * 0.13, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    // 1b. Extruded 3D Wing Thickness & Under-chassis (طائرة سميكة ثلاثية الأبعاد)
    // "اللودو اجعل الطائرة تبدو كأنها سميكة اكثر"
    ctx.save();
    ctx.fillStyle = '#050b14';
    ctx.beginPath();
    ctx.moveTo(size * 0.14, size * 0.06);
    ctx.lineTo(-size * 0.25, -size * 0.50 + size * 0.06);
    ctx.lineTo(-size * 0.38, -size * 0.44 + size * 0.06);
    ctx.lineTo(-size * 0.20, -size * 0.16 + size * 0.06);
    ctx.lineTo(-size * 0.46, size * 0.06);
    ctx.lineTo(-size * 0.20, size * 0.16 + size * 0.06);
    ctx.lineTo(-size * 0.38, size * 0.44 + size * 0.06);
    ctx.lineTo(-size * 0.25, size * 0.50 + size * 0.06);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // 2. Bold Swept Delta Wings with Player Base Color!
    ctx.save();
    const wingGrad = ctx.createLinearGradient(0, -size * 0.48, 0, size * 0.48);
    wingGrad.addColorStop(0, darkColor);
    wingGrad.addColorStop(0.25, color);
    wingGrad.addColorStop(0.75, color);
    wingGrad.addColorStop(1, darkColor);
    ctx.fillStyle = wingGrad;

    ctx.beginPath();
    ctx.moveTo(size * 0.14, 0);
    // Left Wingtip
    ctx.lineTo(-size * 0.25, -size * 0.50);
    ctx.lineTo(-size * 0.38, -size * 0.44);
    ctx.lineTo(-size * 0.20, -size * 0.16);
    // Rear Jet Mount
    ctx.lineTo(-size * 0.46, 0);
    // Right Wingtip
    ctx.lineTo(-size * 0.20, size * 0.16);
    ctx.lineTo(-size * 0.38, size * 0.44);
    ctx.lineTo(-size * 0.25, size * 0.50);
    ctx.closePath();
    ctx.fill();

    // Bold, crisp outer stroke for high contrast
    ctx.strokeStyle = '#050b14';
    ctx.lineWidth = Math.max(1.4, size * 0.065);
    ctx.stroke();

    // Wingtip Navigation Lights (Red left, Green right)
    if (!isHome) {
      ctx.fillStyle = '#ff1744';
      ctx.beginPath();
      ctx.arc(-size * 0.30, -size * 0.46, size * 0.05, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#00e676';
      ctx.beginPath();
      ctx.arc(-size * 0.30, size * 0.46, size * 0.05, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // 3. Horizontal Tail Stabilizers
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.moveTo(-size * 0.30, 0);
    ctx.lineTo(-size * 0.48, -size * 0.25);
    ctx.lineTo(-size * 0.45, 0);
    ctx.lineTo(-size * 0.48, size * 0.25);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#050b14';
    ctx.lineWidth = Math.max(1.2, size * 0.05);
    ctx.stroke();

    // 4. Streamlined Jet Fuselage (Wider & Thicker 3D Body)
    // Underside 3D shadow bevel for thick fuselage
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.moveTo(size * 0.50, size * 0.06);
    ctx.bezierCurveTo(size * 0.28, -size * 0.22 + size * 0.06, -size * 0.2, -size * 0.22 + size * 0.06, -size * 0.46, size * 0.06);
    ctx.bezierCurveTo(-size * 0.2, size * 0.22 + size * 0.06, size * 0.28, size * 0.22 + size * 0.06, size * 0.50, size * 0.06);
    ctx.closePath();
    ctx.fill();

    const fuseGrad = ctx.createLinearGradient(0, -size * 0.22, 0, size * 0.22);
    fuseGrad.addColorStop(0, lightColor);
    fuseGrad.addColorStop(0.25, color);
    fuseGrad.addColorStop(0.75, color);
    fuseGrad.addColorStop(1, darkColor);
    ctx.fillStyle = fuseGrad;

    ctx.beginPath();
    // Needle nose cone tip
    ctx.moveTo(size * 0.50, 0);
    // Upper contour (Thicker)
    ctx.bezierCurveTo(size * 0.28, -size * 0.22, -size * 0.2, -size * 0.22, -size * 0.46, 0);
    // Lower contour (Thicker)
    ctx.bezierCurveTo(-size * 0.2, size * 0.22, size * 0.28, size * 0.22, size * 0.50, 0);
    ctx.closePath();
    ctx.fill();

    // Bold fuselage outline
    ctx.strokeStyle = '#050b14';
    ctx.lineWidth = Math.max(1.4, size * 0.065);
    ctx.stroke();

    // 5. Cockpit Glass Canopy with Radiant Cyan/White Glint (Chunky 3D Bubble Canopy)
    const glassGrad = ctx.createLinearGradient(size * 0.26, -size * 0.10, size * 0.04, size * 0.10);
    glassGrad.addColorStop(0, '#a5f3fc');
    glassGrad.addColorStop(0.4, '#06b6d4');
    glassGrad.addColorStop(1, '#0e7490');
    ctx.fillStyle = glassGrad;

    ctx.beginPath();
    ctx.ellipse(size * 0.15, 0, size * 0.18, size * 0.10, 0, 0, Math.PI * 2);
    ctx.fill();

    // Canopy dark frame
    ctx.strokeStyle = '#083344';
    ctx.lineWidth = Math.max(1.2, size * 0.045);
    ctx.stroke();

    // Canopy white reflective shine
    ctx.fillStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.beginPath();
    ctx.ellipse(size * 0.20, -size * 0.035, size * 0.075, size * 0.035, -0.2, 0, Math.PI * 2);
    ctx.fill();

    // 6. Central Vertical Tail Fin & Insignia
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-size * 0.18, 0);
    ctx.lineTo(-size * 0.40, 0);
    ctx.lineTo(-size * 0.35, -size * 0.06);
    ctx.closePath();
    ctx.fill();

    ctx.restore();
  },

  drawRocket(ctx, size, color, darkColor, lightColor, isHome) {
    if (!isHome) {
      ctx.save();
      ctx.fillStyle = '#ff3d00';
      ctx.beginPath();
      ctx.moveTo(-size * 0.42, -size * 0.12);
      ctx.lineTo(-size * 0.65, 0);
      ctx.lineTo(-size * 0.42, size * 0.12);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#ffd600';
      ctx.beginPath();
      ctx.moveTo(-size * 0.42, -size * 0.07);
      ctx.lineTo(-size * 0.55, 0);
      ctx.lineTo(-size * 0.42, size * 0.07);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // Rocket Fins
    ctx.save();
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.moveTo(-size * 0.20, -size * 0.18);
    ctx.lineTo(-size * 0.44, -size * 0.46);
    ctx.lineTo(-size * 0.44, -size * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-size * 0.20, size * 0.18);
    ctx.lineTo(-size * 0.44, size * 0.46);
    ctx.lineTo(-size * 0.44, size * 0.15);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#050b14';
    ctx.lineWidth = Math.max(1.4, size * 0.06);
    ctx.stroke();
    ctx.restore();

    // Rocket Fuselage & Nosecone
    ctx.save();
    const bodyGrad = ctx.createLinearGradient(0, -size * 0.22, 0, size * 0.22);
    bodyGrad.addColorStop(0, lightColor);
    bodyGrad.addColorStop(0.3, color);
    bodyGrad.addColorStop(0.8, color);
    bodyGrad.addColorStop(1, darkColor);
    ctx.fillStyle = bodyGrad;

    ctx.beginPath();
    ctx.moveTo(size * 0.50, 0);
    ctx.bezierCurveTo(size * 0.30, -size * 0.24, -size * 0.15, -size * 0.24, -size * 0.42, -size * 0.18);
    ctx.lineTo(-size * 0.42, size * 0.18);
    ctx.bezierCurveTo(-size * 0.15, size * 0.24, size * 0.30, size * 0.24, size * 0.50, 0);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#050b14';
    ctx.lineWidth = Math.max(1.4, size * 0.065);
    ctx.stroke();

    // Nosecone Tip Highlight
    ctx.fillStyle = darkColor;
    ctx.beginPath();
    ctx.moveTo(size * 0.50, 0);
    ctx.bezierCurveTo(size * 0.40, -size * 0.12, size * 0.35, -size * 0.15, size * 0.32, -size * 0.18);
    ctx.lineTo(size * 0.32, size * 0.18);
    ctx.bezierCurveTo(size * 0.35, size * 0.15, size * 0.40, size * 0.12, size * 0.50, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Circular Porthole Window
    ctx.fillStyle = '#083344';
    ctx.beginPath();
    ctx.arc(size * 0.05, 0, size * 0.13, 0, Math.PI * 2);
    ctx.fill();
    const winGrad = ctx.createRadialGradient(size * 0.07, -size * 0.03, 1, size * 0.05, 0, size * 0.11);
    winGrad.addColorStop(0, '#e0f2fe');
    winGrad.addColorStop(0.5, '#38bdf8');
    winGrad.addColorStop(1, '#0284c7');
    ctx.fillStyle = winGrad;
    ctx.beginPath();
    ctx.arc(size * 0.05, 0, size * 0.10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.restore();
  },

  drawUfo(ctx, size, color, darkColor, lightColor, isHome) {
    ctx.save();
    // Saucer base shadow
    ctx.fillStyle = '#050b14';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.06, size * 0.48, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();

    // Main Saucer Disc
    const discGrad = ctx.createLinearGradient(0, -size * 0.24, 0, size * 0.24);
    discGrad.addColorStop(0, lightColor);
    discGrad.addColorStop(0.4, color);
    discGrad.addColorStop(1, darkColor);
    ctx.fillStyle = discGrad;
    ctx.beginPath();
    ctx.ellipse(0, 0, size * 0.48, size * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#050b14';
    ctx.lineWidth = Math.max(1.4, size * 0.06);
    ctx.stroke();

    // Central Cockpit Glass Dome
    const domeGrad = ctx.createRadialGradient(0, -size * 0.08, 1, 0, -size * 0.02, size * 0.20);
    domeGrad.addColorStop(0, '#cffafe');
    domeGrad.addColorStop(0.6, '#06b6d4');
    domeGrad.addColorStop(1, '#083344');
    ctx.fillStyle = domeGrad;
    ctx.beginPath();
    ctx.ellipse(0, -size * 0.05, size * 0.24, size * 0.18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Perimeter Indicator Lights
    const lightColors = ['#ffd600', '#22c55e', '#ec4899', '#38bdf8'];
    for (let i = 0; i < 4; i++) {
      const lx = (i - 1.5) * (size * 0.24);
      ctx.fillStyle = lightColors[i % 4];
      ctx.beginPath();
      ctx.arc(lx, size * 0.10, size * 0.045, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  },

  drawCrown(ctx, size, color, darkColor, lightColor, isHome) {
    ctx.save();
    // Shadow underneath
    ctx.fillStyle = '#050b14';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.32, size * 0.36, size * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();

    // Crown Velvet Body
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(-size * 0.34, size * 0.25);
    ctx.lineTo(-size * 0.40, -size * 0.18);
    ctx.lineTo(-size * 0.18, size * 0.04);
    ctx.lineTo(0, -size * 0.32);
    ctx.lineTo(size * 0.18, size * 0.04);
    ctx.lineTo(size * 0.40, -size * 0.18);
    ctx.lineTo(size * 0.34, size * 0.25);
    ctx.closePath();
    ctx.fill();

    // Golden Rim Band
    const goldGrad = ctx.createLinearGradient(0, size * 0.14, 0, size * 0.32);
    goldGrad.addColorStop(0, '#fef08a');
    goldGrad.addColorStop(0.5, '#eab308');
    goldGrad.addColorStop(1, '#854d0e');
    ctx.fillStyle = goldGrad;
    ctx.beginPath();
    if (ctx.roundRect) {
      ctx.roundRect(-size * 0.35, size * 0.15, size * 0.70, size * 0.15, size * 0.04);
    } else {
      ctx.rect(-size * 0.35, size * 0.15, size * 0.70, size * 0.15);
    }
    ctx.fill();
    ctx.strokeStyle = '#050b14';
    ctx.lineWidth = Math.max(1.4, size * 0.06);
    ctx.stroke();

    // Crown Peaks Outline
    ctx.beginPath();
    ctx.moveTo(-size * 0.34, size * 0.25);
    ctx.lineTo(-size * 0.40, -size * 0.18);
    ctx.lineTo(-size * 0.18, size * 0.04);
    ctx.lineTo(0, -size * 0.32);
    ctx.lineTo(size * 0.18, size * 0.04);
    ctx.lineTo(size * 0.40, -size * 0.18);
    ctx.lineTo(size * 0.34, size * 0.25);
    ctx.stroke();

    // Pearls on Peaks
    const pearls = [
      { x: -size * 0.40, y: -size * 0.18, col: '#ef4444' },
      { x: 0, y: -size * 0.32, col: '#3b82f6' },
      { x: size * 0.40, y: -size * 0.18, col: '#22c55e' }
    ];
    pearls.forEach(p => {
      ctx.fillStyle = p.col;
      ctx.beginPath();
      ctx.arc(p.x, p.y, size * 0.065, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    });
    ctx.restore();
  },

  /* ---------------- HUD & STATUS ---------------- */
  updateHUD() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const turnBadge = document.getElementById('ld-turn-badge');
    if (!turnBadge || Ludo.winner >= 0) return;

    const curPlayer = Ludo.players[Ludo.turn];
    if (!curPlayer) return;

    let txt = '';
    if (curPlayer.isHuman) {
      txt = Ludo.mode === 'local' ? curPlayer.name : (isAr ? 'دورك' : 'Your Turn');
    } else {
      txt = curPlayer.name;
    }

    let queueInfo = '';
    if (Ludo.diceQueue.length > 0) {
      queueInfo = ` <span style="color:#fbbf24;font-size:11px;">[${Ludo.diceQueue.join(', ')}]</span>`;
    }

    turnBadge.innerHTML = `<span class="turn-dot" style="background:${curPlayer.def.color};"></span><span class="turn-txt">${txt}${queueInfo}</span>`;
  },

  /* ---------------- GAME OVER & VICTORY DIALOG ---------------- */
  onGameOver(winnerIdx) {
    Ludo.winner = winnerIdx;
    Ludo.active = false;
    Ludo.clearChoiceBubbles();
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const winnerPlayer = Ludo.players[winnerIdx];
    const isHumanWinner = winnerPlayer.isHuman;
    const isLoss = !isHumanWinner;

    if (Ludo.mode === 'wifi') {
      const isWinner = (winnerIdx === Ludo.myPlayerIndex);
      const winnerName = (typeof WiFi !== 'undefined' && WiFi.players)
        ? ((WiFi.players.find(x => x.playerIndex === winnerIdx) || {}).name || winnerPlayer.name)
        : winnerPlayer.name;
      if (typeof WiFi !== 'undefined' && WiFi.showMultiplayerGameOver) {
        WiFi.showMultiplayerGameOver({
          isWinner: isWinner,
          isDraw: false,
          winnerName: winnerName,
          scoreText: (isAr ? 'وصول جميع الطائرات إلى خط النهاية!' : 'All planes reached destination!'),
          gameKey: 'ludo'
        });
        return;
      }
    }

    if (typeof Snd !== 'undefined' && Snd.win) Snd.win();
    if (navigator.vibrate) { try { navigator.vibrate([40, 60, 80]); } catch (e) {} }

    let icon = isLoss ? '💔' : '🏆';
    let title = '';
    let sub = '';

    if (Ludo.mode === 'ai') {
      if (isHumanWinner) {
        title = isAr ? 'أنت الفائز! 🏆' : 'You Win! 🏆';
        sub = isAr ? 'فوز مستحق وبراعة تكتيكية في اللودو' : 'Outstanding Victory in Ludo!';
      } else {
        title = isAr ? 'حظاً أوفر!' : 'Game Over';
        sub = isAr ? `${winnerPlayer.name} حقق الفوز بهذه الجولة` : `${winnerPlayer.name} won this round`;
      }
    } else {
      title = isAr ? `مبروك فوز ${winnerPlayer.name}! 🏆` : `${winnerPlayer.name} Wins! 🏆`;
      sub = isAr ? 'مباراة حماسية ومنافسة رائعة' : 'Spectacular Ludo Match!';
    }

    let ov = document.getElementById('ludo-win-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'ludo-win-overlay';
      ov.className = 'overlay';
      document.body.appendChild(ov);
    }

    ov.innerHTML = `
      <div class="win-card ${isLoss ? 'loss-card' : 'victory-card'} ludo-win-card">
        <div class="win-card-glow"></div>
        <div class="win-icon-wrapper">
          <div class="win-icon-aura"></div>
          <div class="win-icon">${icon}</div>
        </div>
        <h2 class="win-title">${title}</h2>
        <p class="win-subtitle">${sub}</p>

        <div class="win-stats-grid">
          <div class="win-stat-cell">
            <span class="win-stat-label">${isAr ? 'الفائز' : 'Winner'}</span>
            <span class="win-stat-value" style="color:${winnerPlayer.def.color};">${winnerPlayer.name}</span>
          </div>
          <div class="win-stat-cell">
            <span class="win-stat-label">${isAr ? 'الإسقاطات' : 'Captures'}</span>
            <span class="win-stat-value">⚔️ ${winnerPlayer.captures}</span>
          </div>
        </div>

        <div class="win-actions-row">
          <button class="win-btn-play" id="btn-ld-again" type="button">
            <span>🔄 ${isAr ? 'لعب مجدداً' : 'Play Again'}</span>
          </button>
          <button class="win-btn-home" id="btn-ld-home" type="button">
            <span>🏠 ${isAr ? 'الرئيسية' : 'Home'}</span>
          </button>
        </div>
      </div>
    `;

    ov.classList.add('show');

    ov.querySelector('#btn-ld-again').onclick = () => {
      ov.classList.remove('show');
      Ludo.openSetup();
    };

    ov.querySelector('#btn-ld-home').onclick = () => {
      ov.classList.remove('show');
      if (typeof switchScreen === 'function') switchScreen('home');
      if (typeof App !== 'undefined') App.buildHome();
    };
  },

  onNetworkRollReceived(msg) {
    if (!Ludo.active || Ludo.turn !== msg.playerIndex) return;
    Ludo.rollDice(msg.val);
  },

  onNetworkMoveReceived(msg) {
    if (!Ludo.active) return;
    const idx = Ludo.diceQueue.indexOf(msg.val);
    if (idx !== -1) Ludo.diceQueue.splice(idx, 1);
    Ludo.executeSingleHop(msg.tokenId, msg.val, true);
  },

  confirmQuit() {
    if (Ludo.mode === 'wifi') {
      if (typeof WiFi !== 'undefined' && WiFi.requestQuitGame) {
        WiFi.requestQuitGame('ludo');
        return;
      }
    }
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    if (typeof showConfirm === 'function') {
      showConfirm(
        isAr ? 'هل تريد الخروج من مباراة اللودو والعودة للرئيسية؟' : 'Quit Ludo match and return to Home?',
        isAr ? 'خروج' : 'Quit',
        () => {
          Ludo.active = false;
          Ludo.clearChoiceBubbles();
          if (Ludo.animId) cancelAnimationFrame(Ludo.animId);
          if (typeof switchScreen === 'function') switchScreen('home');
          if (typeof App !== 'undefined') App.buildHome();
        },
        false,
        null,
        isAr ? 'إلغاء' : 'Cancel',
        isAr ? 'مغادرة اللعبة' : 'Leave Game'
      );
    } else {
      Ludo.active = false;
      Ludo.clearChoiceBubbles();
      if (typeof switchScreen === 'function') switchScreen('home');
    }
  }
};

window.Ludo = Ludo;
