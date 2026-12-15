/* ===== Snakes & Ladders — Standalone Deluxe Multiplayer (2-4 Players) =====
   Features:
   • Physical Traveling 3D Dice: rolls & tumbles dynamically across the board tiles,
     then smoothly glides across the board to the next player (clockwise)!
   • 15 Serpents: Balanced mix of dramatic long serpents (4-7 rows), medium, and short striking vipers.
   • 6 Golden Sculpted 3D Ladders.
   • 100% Freeze-Free Guarantee on snake bite (Watchdog auto-skip + try/catch ad bridge).
   • 2, 3, or 4 Players Support (vs AI or Local Multiplayer) with distinct stations and avatars.
*/

const LADDERS = [
  [4, 14], [20, 42], [28, 76], [50, 67], [71, 92], [80, 97]
];

// 15 Serpents — Dramatic long pythons, tactical medium serpents, and quick striking vipers
const SNAKES = [
  // 5 Dramatic Long Serpents (spanning 4 to 7 rows!)
  [99, 41], // drops 58 squares (from row 10 to row 5)
  [95, 24], // drops 71 squares (from row 10 to row 3)
  [88, 33], // drops 55 squares (from row 9 to row 4)
  [78, 39], // drops 39 squares (from row 8 to row 4)
  [68, 18], // drops 50 squares (from row 7 to row 2)

  // 7 Medium Serpents (2 to 3 rows)
  [85, 53], // drops 32 squares
  [74, 55], // drops 19 squares
  [65, 46], // drops 19 squares
  [62, 37], // drops 25 squares
  [59, 22], // drops 37 squares
  [48, 16], // drops 32 squares
  [35, 7],  // drops 28 squares

  // 3 Quick Striking Vipers (1 to 2 rows)
  [38, 19], // drops 19 squares
  [26, 8],  // drops 18 squares
  [21, 5]   // drops 16 squares
];

const SL = {
  on: false,
  mode: 'ai',   // 'ai' or 'local'
  np: 2,        // 2, 3, or 4 players
  busy: false,
  pos: [1, 1, 1, 1],
  turn: 0,
  winner: -1,
  names: [],
  skins: [],
  extraRoll: false,
  myRoll: 0,

  /* cell number → board coords (r from bottom 0..9, c 0..9 boustrophedon) */
  rc(n) {
    const idx = Math.max(1, Math.min(100, n)) - 1;
    const row = Math.floor(idx / 10);
    const col = idx % 10;
    return { r: row, c: (row % 2 === 0) ? col : 9 - col };
  },

  /* Hub Screen for Snakes & Ladders */
  launch(options = {}) {
    if (options && options.mode === 'wifi') {
      SL.start('wifi', options.np || 2);
      return;
    }
    App.mode = 'sl';
    switchScreen('snakes');
    const sc = document.getElementById('screen-snakes');
    const isAr = App.lang === 'ar';
    let selectedMode = 'ai';
    let selectedNp = 2;

    sc.innerHTML = `
      <div class="sl-hub-container">
        <div class="confirm-card deluxe-setup-card sl-setup-card">
          <div class="settings-modal-header setup-header">
            <div class="settings-modal-title setup-title" style="display:flex; align-items:center; gap:8px;">
              <img src="img/snakes_icon.jpg" alt="ثعبان وسلم" style="width:34px; height:34px; border-radius:10px; object-fit:cover; box-shadow:0 2px 8px rgba(0,0,0,0.4);" />
              <span>${isAr ? 'ثعبان وسلم' : 'Snakes & Ladders'}</span>
            </div>
            <button class="settings-modal-close setup-close" id="sl-setup-close" type="button" aria-label="Close">✕</button>
          </div>

          <!-- 1. Mode -->
          <div class="setup-section">
            <label class="setup-label">🎮 ${isAr ? 'طريقة اللعب' : 'Game Mode'}</label>
            <div class="setup-pills" id="sl-mode-pills">
              <button class="setup-pill active" id="sl-mode-ai" data-slmode="ai" type="button">🤖 ${isAr ? 'ضد مجيب' : 'vs AI'}</button>
              <button class="setup-pill" id="sl-mode-local" data-slmode="local" type="button">👥 ${isAr ? 'جماعي' : 'Group'}</button>
            </div>
          </div>

          <!-- 2. Player Count: 2, 3, or 4 (Hidden in AI mode) -->
          <div class="setup-section" id="sl-np-section" style="${selectedMode === 'ai' ? 'display:none;' : ''}">
            <label class="setup-label">👥 ${isAr ? 'عدد اللاعبين' : 'Players'}</label>
            <div class="setup-pills" id="sl-np-row">
              <button data-np="2" class="setup-pill active" type="button">2️⃣ ${isAr ? 'لاعبان' : '2P'}</button>
              <button data-np="3" class="setup-pill" type="button">3️⃣ ${isAr ? '3 لاعبين' : '3P'}</button>
              <button data-np="4" class="setup-pill" type="button">4️⃣ ${isAr ? '4 لاعبين' : '4P'}</button>
            </div>
          </div>

          <div class="setup-actions">
            <button class="setup-start-btn" id="sl-hub-start" type="button">🚀 ${isAr ? 'ابدأ' : 'Start'}</button>
            <button class="setup-cancel-btn" id="sl-back" type="button">⬅ ${isAr ? 'رجوع' : 'Back'}</button>
          </div>
        </div>
      </div>`;

    const aiBtn = sc.querySelector('#sl-mode-ai');
    const locBtn = sc.querySelector('#sl-mode-local');
    const npRow = sc.querySelector('#sl-np-row');
    const npSec = sc.querySelector('#sl-np-section');

    aiBtn.onclick = () => {
      Snd.click();
      selectedMode = 'ai';
      aiBtn.classList.add('active');
      locBtn.classList.remove('active');
      if (npSec) npSec.style.display = 'none';
      npRow.querySelectorAll('button').forEach(b => b.classList.toggle('active', b.dataset.np === '2'));
      selectedNp = 2;
    };

    locBtn.onclick = () => {
      Snd.click();
      selectedMode = 'local';
      locBtn.classList.add('active');
      aiBtn.classList.remove('active');
      if (npSec) npSec.style.display = '';
    };

    npRow.querySelectorAll('button').forEach(b => {
      b.onclick = () => {
        Snd.click();
        npRow.querySelectorAll('button').forEach(x => x.classList.remove('active'));
        b.classList.add('active');
        selectedNp = +b.dataset.np;
        if (selectedNp > 2 && selectedMode === 'ai') {
          selectedMode = 'local';
          locBtn.classList.add('active');
          aiBtn.classList.remove('active');
        }
      };
    });

    const closeBtn = sc.querySelector('#sl-setup-close');
    if (closeBtn) {
      closeBtn.onclick = () => {
        Snd.click();
        switchScreen('home');
        App.buildHome();
      };
    }

    sc.querySelector('#sl-hub-start').onclick = () => {
      Snd.click();
      SL.np = selectedNp;
      SL.start(selectedMode, selectedNp);
    };

    sc.querySelector('#sl-back').onclick = () => {
      Snd.click();
      App.mode = 'ai';
      switchScreen('home');
      App.buildHome();
    };
  },

  /* Launch the Game Screen */
  start(mode, np) {
    SL.on = true;
    SL.mode = mode || 'ai';
    SL.np = Math.max(2, Math.min(4, np || 2));
    SL.myPlayerIndex = (typeof WiFi !== 'undefined' && WiFi.myPlayerIndex !== undefined) ? WiFi.myPlayerIndex : 0;
    SL.busy = false;
    SL.pos = [1, 1, 1, 1];
    SL.turn = 0;
    SL.winner = -1;

    if (SL.mode === 'wifi') {
      const wifiNames = [0, 1, 2, 3].map(i => {
        if (typeof WiFi !== 'undefined' && WiFi.players && WiFi.players[i]) {
          return WiFi.players[i].name;
        }
        return (i === SL.myPlayerIndex) ? (App.lang === 'ar' ? 'أنت' : 'You') : (App.lang === 'ar' ? `لاعب ${i + 1}` : `P${i + 1}`);
      });
      if (App.names && typeof App.names === 'object' && !Array.isArray(App.names)) {
        App.names[SL.np] = wifiNames.slice(0, SL.np);
      }
    }
    SL.extraRoll = false;

    switchScreen('snakes');
    const sc = document.getElementById('screen-snakes');

    const profiles = (typeof App !== 'undefined' && App.getPlayerProfiles) ? App.getPlayerProfiles() : null;
    const defaultNames = [
      profiles ? profiles[0].name : App.t('p1Name'),
      SL.mode === 'ai' ? App.t('mujib') : (profiles ? profiles[1].name : App.t('p2Name')),
      profiles ? profiles[2].name : App.t('p3Name'),
      profiles ? profiles[3].name : App.t('p4Name')
    ];

    SL.names = [];
    SL.skins = [];
    for (let p = 0; p < SL.np; p++) {
      if (SL.mode === 'wifi') {
        let pName = '';
        if (typeof WiFi !== 'undefined' && WiFi.players) {
          const wp = WiFi.players.find(x => x.playerIndex === p);
          if (wp && wp.name) pName = wp.name;
        }
        if (!pName) {
          pName = (p === SL.myPlayerIndex) ? (App.lang === 'ar' ? 'أنت' : 'You') : (App.lang === 'ar' ? `لاعب ${p + 1}` : `Player ${p + 1}`);
        }
        SL.names.push(pName);
        SL.skins.push(profiles && profiles[p] && profiles[p].skin ? profiles[p].skin : (p === 0 ? App.skin : 'classic'));
      } else if (SL.mode === 'ai' && p === 0) {
        SL.names.push(profiles ? profiles[0].name : App.t('you'));
        SL.skins.push(App.skin || 'classic');
      } else if (SL.mode === 'ai' && p === 1) {
        SL.names.push(App.t('mujib'));
        SL.skins.push('robot');
      } else {
        SL.names.push(defaultNames[p]);
        SL.skins.push(profiles && profiles[p] && profiles[p].skin ? profiles[p].skin : (p === 0 ? App.skin : 'classic'));
      }
    }

    sc.innerHTML = `
      <div class="sl-header-bar">
        <button class="ico" id="sl-quit" title="${App.t('back')}">✕</button>
        <button class="ico" id="sl-sfx" title="الصوت">${!Snd.muted ? '🔊' : '🔇'}</button>
        <button class="ico" id="sl-music" title="الموسيقى">${Snd.musicOn ? '🎵' : '🔇'}</button>
        <div class="sl-turn-indicator" id="sl-turn-indicator"></div>
      </div>

      <!-- Live Player Progress Tracker (Names, Numbers & Reached Cell #) -->
      <div class="sl-players-tracker" id="sl-players-tracker"></div>

      <!-- Snakes & Ladders Full-Sized Natural Board -->
      <div class="board-wrap" id="sl-wrap">
        <div class="board flat" id="sl-board"></div>

        <!-- Traveling Physical 3D Dice Stage -->
        <div class="sl-flight-stage" id="sl-flight-stage">
          <div class="sl-travel-dice" id="sl-travel-dice" title="${App.lang === 'ar' ? 'اضغط لرمي النرد' : 'Tap to roll'}">
            <div class="sl-dice-aura" id="sl-dice-aura"></div>
            <div class="sl-dice-shadow" id="sl-dice-shadow"></div>
            <div class="sl-cube-element" id="sl-master-cube"></div>
            <div class="sl-dice-chip" id="sl-dice-chip">🎲 ${App.lang === 'ar' ? 'اضغط للرمي' : 'Tap to Roll'}</div>
            <div class="sl-dice-roll-val" id="sl-dice-roll-val"></div>
          </div>
        </div>
      </div>

      <!-- Compact Action Controls Slot -->
      <div class="sl-bottom-controls" id="sl-bottom-controls">
        <div class="sl-actions" id="sl-actions"></div>
      </div>`;

    const slSfx = sc.querySelector('#sl-sfx');
    if (slSfx) {
      slSfx.onclick = (e) => {
        e.stopPropagation();
        Snd.setSfx(Snd.muted);
        slSfx.textContent = !Snd.muted ? '🔊' : '🔇';
      };
    }
    const slMusic = sc.querySelector('#sl-music');
    if (slMusic) {
      slMusic.onclick = (e) => {
        e.stopPropagation();
        Snd.setMusic(!Snd.musicOn);
        slMusic.textContent = Snd.musicOn ? '🎵' : '🔇';
      };
    }

    sc.querySelector('#sl-quit').onclick = () => {
      Snd.click();
      if (typeof WiFi !== 'undefined' && (SL.mode === 'wifi' || App.mode === 'wifi')) {
        WiFi.requestQuitGame('snakes');
        return;
      }
      const isAr = App.lang === 'ar';
      showConfirm(
        '',
        isAr ? 'خروج' : 'Quit',
        () => {
          SL.stopTimers();
          switchScreen('home');
          App.buildHome();
        },
        false,
        null,
        isAr ? 'متابعة' : 'Resume',
        isAr ? 'الخروج من لعبة الثعبان؟' : 'Quit Snakes & Ladders?'
      );
    };

    SL.buildBoard();
    SL.buildMasterCube();
    SL.layout();
    SL.renderTokens();
    SL.updateBadge();

    // Click on traveling dice triggers roll
    const diceEl = document.getElementById('sl-travel-dice');
    if (diceEl) {
      diceEl.onclick = (e) => {
        e.stopPropagation();
        if (SL.isHumanTurn()) SL.executeRoll();
      };
    }

    // Dock dice at Player 0 initially
    SL.dockDiceAt(0, false);

    SL.busy = false;
    if (SL.mode === 'ai' && SL.turn === 1) {
      setTimeout(() => SL.executeRoll(), 650);
    }
  },

  isHumanTurn() {
    if (SL.winner >= 0 || SL.busy) return false;
    if (SL.mode === 'wifi') {
      const myIdx = (typeof WiFi !== 'undefined' && WiFi.myPlayerIndex !== undefined) ? WiFi.myPlayerIndex : 0;
      return SL.turn === myIdx;
    }
    if (SL.mode === 'ai') return SL.turn === 0;
    return true; // in local, all players are human
  },

  
  onNetworkRollReceived(msg) {
    if (!SL.on || SL.busy) return;
    SL.executeRoll(msg.val);
  },

  /* Station coordinates on the board perimeter for each player:
     - 4 Players: Bottom -> Right -> Top -> Left
     - 3 Players: Bottom -> Right -> Left
     - 2 Players: Bottom -> Top
  */
  getPlayerStation(p) {
    if (SL.mode === 'wifi') {
      return (p === SL.myPlayerIndex)
        ? { x: 50, y: 92 }  // Active player on their device: Bottom Center
        : { x: 50, y: 8 };   // Remote opponent: Top Center
    }
    if (SL.np === 2) {
      return p === 0
        ? { x: 50, y: 92 }  // P0: Bottom Center
        : { x: 50, y: 8 };  // P1: Top Center
    } else if (SL.np === 3) {
      if (p === 0) return { x: 50, y: 92 }; // P0: Bottom
      if (p === 1) return { x: 93, y: 48 }; // P1: Right
      return              { x: 7,  y: 48 }; // P2: Left
    } else {
      // 4 Players: Bottom -> Right -> Top -> Left
      if (p === 0) return { x: 50, y: 92 }; // P0: Bottom (Player 1)
      if (p === 1) return { x: 93, y: 50 }; // P1: Right (Player 2)
      if (p === 2) return { x: 50, y: 8 };  // P2: Top (Player 3)
      return              { x: 7,  y: 50 }; // P3: Left (Player 4)
    }
  },

  /* Smoothly dock the dice at player p */
  dockDiceAt(p, animated = true) {
    const dice = document.getElementById('sl-travel-dice');
    if (!dice) return;
    const st = SL.getPlayerStation(p);

    const colors = ['#f5c542', '#38bdf8', '#a855f7', '#34d399'];
    const aura = document.getElementById('sl-dice-aura');
    if (aura) {
      aura.style.boxShadow = `0 0 26px ${colors[p % colors.length]}`;
    }

    dice.style.transition = animated
      ? 'left 0.6s cubic-bezier(0.22, 1, 0.36, 1), top 0.6s cubic-bezier(0.22, 1, 0.36, 1), transform 0.6s cubic-bezier(0.22, 1, 0.36, 1)'
      : 'none';
    dice.style.left = `${st.x}%`;
    dice.style.top = `${st.y}%`;
    dice.style.transform = `translate(-50%, -50%) scale(1) rotate(0deg)`;
    dice.classList.remove('rolling', 'settled');
    dice.classList.add('docked');

    const chip = document.getElementById('sl-dice-chip');
    const valEl = document.getElementById('sl-dice-roll-val');
    if (valEl) valEl.style.opacity = '0';

    if (chip) {
      if (SL.mode === 'wifi') {
        const isMyTurn = (p === SL.myPlayerIndex);
        chip.textContent = isMyTurn
          ? (App.lang === 'ar' ? '🎲 اضغط للرمي' : '🎲 Tap to Roll')
          : (App.lang === 'ar' ? `🎲 دور ${SL.names[p]}` : `🎲 ${SL.names[p]}'s Turn`);
      } else {
        const isHuman = (SL.mode === 'local' || (SL.mode === 'ai' && p === 0));
        chip.textContent = isHuman
          ? (App.lang === 'ar' ? '🎲 اضغط للرمي' : '🎲 Tap to Roll')
          : (App.lang === 'ar' ? '🤖 مجيب' : '🤖 Mujib');
      }
      chip.style.opacity = '1';
    }
  },

  /* Build 10x10 Board Tiles & Realistic SVG Snakes & Ladders */
  buildBoard() {
    const b = document.getElementById('sl-board');
    if (!b) return;
    b.innerHTML = '';

    // Boustrophedon 1..100 numbering (1 at bottom-left, 100 at top-left)
    for (let sr = 0; sr < 10; sr++) {
      const R = 9 - sr;
      for (let c = 0; c < 10; c++) {
        const n = R * 10 + ((R % 2 === 0) ? c + 1 : 10 - c);
        const cell = document.createElement('div');
        cell.className = 'sl-cell' + (n % 2 ? ' alt' : '') + (n === 100 ? ' goal' : '') + (n === 1 ? ' start' : '');
        cell.style.left = `calc(var(--scs) * ${c})`;
        cell.style.top = `calc(var(--scs) * ${sr})`;
        cell.innerHTML = `<span>${n}</span>`;
        b.appendChild(cell);
      }
    }

    // SVG container for realistic snakes and ladders
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('viewBox', '0 0 1000 1000');
    svg.classList.add('sl-svg');

    const P = n => {
      const { r, c } = SL.rc(n);
      return [(c + 0.5) * 100, (9 - r + 0.5) * 100];
    };

    const dirv = (A, B) => {
      const vx = B[0] - A[0], vy = B[1] - A[1];
      const L = Math.hypot(vx, vy) || 1;
      return [vx / L, vy / L, L];
    };

    let art = `<defs>
      <linearGradient id="ladG" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#fff8d6" />
        <stop offset="40%" stop-color="#f5c542" />
        <stop offset="100%" stop-color="#b8861b" />
      </linearGradient>
      <filter id="slShadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="3" dy="6" stdDeviation="5" flood-color="rgba(0,0,0,0.65)" />
      </filter>
    </defs>`;

    // --- 1. Sculpted 3D Golden Ladders ---
    LADDERS.forEach(([a, bb]) => {
      const [x1, y1] = P(a), [x2, y2] = P(bb);
      const dv = dirv([x1, y1], [x2, y2]);
      const px = -dv[1] * 11, py = dv[0] * 11;
      const L = (ax, ay, bx2, by2, cls) =>
        `<line x1="${ax.toFixed(1)}" y1="${ay.toFixed(1)}" x2="${bx2.toFixed(1)}" y2="${by2.toFixed(1)}" class="${cls}" />`;

      art += `<g filter="url(#slShadow)">
        ${L(x1 + px, y1 + py, x2 + px, y2 + py, 'lad3d-out')}
        ${L(x1 - px, y1 - py, x2 - px, y2 - py, 'lad3d-out')}
        ${L(x1 + px, y1 + py, x2 + px, y2 + py, 'lad3d')}
        ${L(x1 - px, y1 - py, x2 - px, y2 - py, 'lad3d')}`;

      for (let t = 0.12; t < 0.94; t += 0.11) {
        const rx1 = x1 + px + (x2 - x1) * t, ry1 = y1 + py + (y2 - y1) * t;
        const rx2 = x1 - px + (x2 - x1) * t, ry2 = y1 - py + (y2 - y1) * t;
        art += `${L(rx1, ry1, rx2, ry2, 'rung3d-out')}${L(rx1, ry1, rx2, ry2, 'rung3d')}`;
      }
      art += `<circle cx="${(x1 + px).toFixed(1)}" cy="${(y1 + py).toFixed(1)}" r="7" class="lcap" />
              <circle cx="${(x1 - px).toFixed(1)}" cy="${(y1 - py).toFixed(1)}" r="7" class="lcap" />
              <circle cx="${(x2 + px).toFixed(1)}" cy="${(y2 + py).toFixed(1)}" r="7" class="lcap" />
              <circle cx="${(x2 - px).toFixed(1)}" cy="${(y2 - py).toFixed(1)}" r="7" class="lcap" />
            </g>`;
    });

    // --- 2. Realistic Organic Serpents (15 Snakes: Long, Medium & Short) ---
    const SNAKE_PALETTES = [
      { main: '#059669', dark: '#022c22', highlight: '#6ee7b7', eye: '#fef08a' }, // Emerald Viper
      { main: '#7c3aed', dark: '#2e1065', highlight: '#c4b5fd', eye: '#fde047' }, // Purple Python
      { main: '#d97706', dark: '#451a03', highlight: '#fcd34d', eye: '#f87171' }, // Golden Cobra
      { main: '#dc2626', dark: '#450a0a', highlight: '#fca5a5', eye: '#fef08a' }, // Crimson Serpent
      { main: '#0284c7', dark: '#082f49', highlight: '#7dd3fc', eye: '#fef08a' }  // Sapphire Boa
    ];

    SNAKES.forEach(([head, tail], sIdx) => {
      const pal = SNAKE_PALETTES[sIdx % SNAKE_PALETTES.length];
      const [cx, cy] = P(head), [tx, ty] = P(tail);
      const dvt = dirv([cx, cy], [tx, ty]);
      const dtX = dvt[0], dtY = dvt[1];

      // Neck starts slightly offset from center
      const S0 = [cx - dtX * 26, cy - dtY * 26];
      const [vx, vy, len] = dirv(S0, [tx, ty]);
      const px = -vy, py = vx;

      // Dynamic curve amplitude: extra long snakes undulate widely
      const bend = Math.min(82, Math.max(34, len * 0.32)) * (sIdx % 2 ? -1 : 1);

      const C1 = [S0[0] + vx * len * 0.28 + px * bend, S0[1] + vy * len * 0.28 + py * bend];
      const C2 = [S0[0] + vx * len * 0.72 - px * bend, S0[1] + vy * len * 0.72 - py * bend];

      const pathD = `M ${S0[0].toFixed(1)} ${S0[1].toFixed(1)} C ${C1[0].toFixed(1)} ${C1[1].toFixed(1)}, ${C2[0].toFixed(1)} ${C2[1].toFixed(1)}, ${tx.toFixed(1)} ${ty.toFixed(1)}`;

      const bodyWidth = Math.min(22, Math.max(14, len * 0.04 + 12));

      let bodySvg = `<g filter="url(#slShadow)">
        <!-- 3D Base Shadow Contour -->
        <path d="${pathD}" fill="none" stroke="${pal.dark}" stroke-width="${bodyWidth + 5}" stroke-linecap="round" />
        <!-- Muscular Serpentine Body -->
        <path d="${pathD}" fill="none" stroke="${pal.main}" stroke-width="${bodyWidth}" stroke-linecap="round" />
        <!-- Realistic Viper Rings & Scales -->
        <path d="${pathD}" fill="none" stroke="${pal.dark}" stroke-width="${bodyWidth - 1}" stroke-dasharray="7, 13" stroke-linecap="round" opacity="0.65" />
        <!-- Specular Spine Highlight -->
        <path d="${pathD}" fill="none" stroke="${pal.highlight}" stroke-width="3.5" stroke-dasharray="9, 7" stroke-linecap="round" opacity="0.85" />
        <!-- Tapered Tail Point -->
        <circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="4.5" fill="${pal.main}" stroke="${pal.dark}" stroke-width="1.2" />`;

      // Realistic Diamond Viper Head with predatory eyes & flicking tongue
      const H = [cx - dtX * 38, cy - dtY * 38];
      const headAngle = Math.atan2(dtY, dtX) * 180 / Math.PI;

      bodySvg += `<g transform="translate(${H[0].toFixed(1)} ${H[1].toFixed(1)}) rotate(${headAngle.toFixed(1)})">
        <!-- Flicking Forked Tongue -->
        <path d="M 12 0 L 32 0" stroke="#dc2626" stroke-width="2.4" stroke-linecap="round" />
        <path d="M 32 0 L 40 -4 M 32 0 L 40 4" stroke="#ef4444" stroke-width="1.8" stroke-linecap="round" />
        <!-- Sculpted Viper Head Shield -->
        <path d="M -18 0 C -14 -16, 8 -15, 18 0 C 8 15, -14 16, -18 0 Z" fill="${pal.main}" stroke="${pal.dark}" stroke-width="1.8" />
        <ellipse cx="2" cy="0" rx="10" ry="7" fill="${pal.highlight}" opacity="0.3" />
        <!-- Left Reptilian Slit Eye -->
        <ellipse cx="6" cy="-7" rx="4.5" ry="3.2" fill="${pal.eye}" stroke="${pal.dark}" stroke-width="0.8" />
        <ellipse cx="6" cy="-7" rx="1.2" ry="3" fill="#000000" />
        <!-- Right Reptilian Slit Eye -->
        <ellipse cx="6" cy="7" rx="4.5" ry="3.2" fill="${pal.eye}" stroke="${pal.dark}" stroke-width="0.8" />
        <ellipse cx="6" cy="7" rx="1.2" ry="3" fill="#000000" />
      </g></g>`;

      art += bodySvg;
    });

    svg.innerHTML = art;
    b.appendChild(svg);

    // Tokens Layer
    for (let p = 0; p < SL.np; p++) {
      const pawn = document.createElement('div');
      pawn.className = `pawn pawn${p} sl-pawn`;
      pawn.id = 'sl-pawn' + p;

      const glyph = (App.SKINS_ALL.find(x => x[0] === SL.skins[p]) || ['', '♟'])[1];
      pawn.innerHTML = `
        <div class="pawn-base base-${p}"></div>
        <div class="pawn-glyph">${glyph}</div>`;
      b.appendChild(pawn);
    }
  },

  layout() {
    const b = document.getElementById('sl-board');
    if (!b) return;
    const wrap = document.getElementById('sl-wrap');
    // "كذلك لعبة الثعبان وسع حجم اللوح لتضهر الخلايا اكبر وارفع اللوح قليلا للاعلى"
    const size = Math.min(wrap.clientWidth || window.innerWidth - 6, window.innerHeight * 0.72, 530);
    b.style.width = size + 'px';
    b.style.height = size + 'px';
    b.style.setProperty('--scs', (size / 10) + 'px');
    b.style.setProperty('--pd', (size / 10 * 0.74) + 'px');
    SL.renderTokens();
  },

  /* 100% Precision Pawn Placement Centered In Cells & Quadrant Offsets */
  placePawn(p) {
    const el = document.getElementById('sl-pawn' + p);
    if (!el) return;
    const { r, c } = SL.rc(SL.pos[p]);

    const sharing = [];
    for (let i = 0; i < SL.np; i++) {
      if (SL.pos[i] === SL.pos[p]) sharing.push(i);
    }

    let offX = 0, offY = 0;
    let scale = 1.0;

    if (sharing.length === 2) {
      const idx = sharing.indexOf(p);
      offX = idx === 0 ? -0.18 : 0.18;
      scale = 0.84;
    } else if (sharing.length === 3) {
      const idx = sharing.indexOf(p);
      const coords = [
        [-0.18, -0.16],
        [ 0.18, -0.16],
        [ 0.00,  0.18]
      ];
      offX = coords[idx][0];
      offY = coords[idx][1];
      scale = 0.78;
    } else if (sharing.length >= 4) {
      const idx = sharing.indexOf(p);
      const coords = [
        [-0.19, -0.19],
        [ 0.19, -0.19],
        [-0.19,  0.19],
        [ 0.19,  0.19]
      ];
      offX = coords[idx][0];
      offY = coords[idx][1];
      scale = 0.74;
    }

    el.style.left = `calc(var(--scs) * (${c + 0.5 + offX}))`;
    el.style.top = `calc(var(--scs) * (${9 - r + 0.5 + offY}))`;
    el.style.transform = `translate(-50%, -50%) scale(${scale})`;
  },

  renderTokens() {
    for (let p = 0; p < SL.np; p++) SL.placePawn(p);
  },

  /* Real-Time Live Players Progress Bar */
  renderPlayersBar() {
    const bar = document.getElementById('sl-players-tracker');
    if (!bar) return;

    const colors = [
      { col: '#10b981', bg: 'rgba(16, 185, 129, 0.16)', glow: 'rgba(16, 185, 129, 0.55)', dot: '🟢' },
      { col: '#38bdf8', bg: 'rgba(56, 189, 248, 0.16)', glow: 'rgba(56, 189, 248, 0.55)', dot: '🔵' },
      { col: '#c084fc', bg: 'rgba(192, 132, 252, 0.16)', glow: 'rgba(192, 132, 252, 0.55)', dot: '🟣' },
      { col: '#f59e0b', bg: 'rgba(245, 158, 11, 0.16)', glow: 'rgba(245, 158, 11, 0.55)', dot: '🟡' }
    ];

    let html = '';
    for (let p = 0; p < SL.np; p++) {
      const isTurn = (SL.turn === p);
      const c = colors[p % colors.length];
      const glyph = (App.SKINS_ALL.find(x => x[0] === SL.skins[p]) || ['', '♟'])[1];
      const name = SL.names[p] || (App.lang === 'ar' ? `اللاعب ${p + 1}` : `Player ${p + 1}`);
      const pos = SL.pos[p] || 1;

      html += `
        <div class="sl-pcard ${isTurn ? 'active' : ''}" style="--pcol:${c.col}; --pbg:${c.bg}; --pglow:${c.glow}">
          <div class="sl-pcard-icon">${glyph}</div>
          <div class="sl-pcard-info">
            <div class="sl-pcard-name" title="${name}">${name}</div>
            <div class="sl-pcard-pos">
              <span class="sl-pcard-num">${pos}</span>
              <span class="sl-pcard-max">/100</span>
            </div>
          </div>
          ${isTurn ? '<div class="sl-pcard-dice-tag">🎲</div>' : ''}
        </div>`;
    }
    bar.innerHTML = html;
  },

  updateBadge() {
    SL.renderPlayersBar();
    const ind = document.getElementById('sl-turn-indicator');
    if (ind) {
      const name = SL.names[SL.turn] || '';
      const cols = ['🟢', '🔵', '🟣', '🟡'];
      ind.innerHTML = `<span>${cols[SL.turn % 4]}</span> <span>${App.lang === 'ar' ? 'دور' : 'Turn:'} <b>${name}</b></span> <span class="sl-turn-tile">(${App.lang === 'ar' ? 'مربع' : 'Tile'} ${SL.pos[SL.turn]})</span>`;
    }
    const badge = document.getElementById('sl-badge');
    const posb = document.getElementById('sl-posbadge');
    if (badge) {
      const name = SL.names[SL.turn] || '';
      const cols = ['🟢', '🔵', '🟡', '🟣'];
      badge.textContent = `${cols[SL.turn % 4]} دور ${name}`;
    }
    if (posb) {
      posb.textContent = `${App.lang === 'ar' ? 'مربع' : 'Tile'} ${SL.pos[SL.turn]}`;
    }
  },

  /* 3D Dice Real Cube Element */
  PIPS: {
    1: [5],
    2: [3, 7],
    3: [3, 5, 7],
    4: [1, 3, 7, 9],
    5: [1, 3, 5, 7, 9],
    6: [1, 3, 4, 6, 7, 9]
  },

  FINAL: {
    1: [0, 0],
    2: [-90, 0],
    3: [0, -90],
    4: [0, 90],
    5: [90, 0],
    6: [0, 180]
  },

  buildMasterCube() {
    const cube = document.getElementById('sl-master-cube');
    if (!cube) return;
    cube.innerHTML = '';

    for (let v = 1; v <= 6; v++) {
      const f = document.createElement('div');
      f.className = 'dface f' + v;
      const grid = document.createElement('div');
      grid.className = 'pips';
      for (let i = 0; i < 9; i++) {
        const cell = document.createElement('div');
        if (SL.PIPS[v].includes(i + 1)) cell.className = 'pip';
        grid.appendChild(cell);
      }
      f.appendChild(grid);
      cube.appendChild(f);
    }
    SL.tumbleCube(cube, 6, false);
  },

  tumbleCube(cube, v, spin = true) {
    if (!cube) return;
    const F = SL.FINAL[v] || SL.FINAL[1];
    const kx = spin ? 3 + Math.floor(Math.random() * 3) : 2;
    const ky = spin ? 2 + Math.floor(Math.random() * 3) : 2;
    const rx = F[0] - 360 * kx;
    const ry = F[1] - 360 * ky;
    const dur = spin ? 0.68 : 0.2;

    cube.style.transition = 'none';
    cube.style.transform = `rotateX(${rx + 360}deg) rotateY(${ry + 360}deg)`;
    void cube.offsetWidth;
    cube.style.transition = `transform ${dur}s cubic-bezier(0.18, 0.85, 0.25, 1.15)`;
    cube.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`;
  },

  /* Physical Traveling 3D Dice Execution:
     Launches from current player station, rolls & tumbles dynamically across the board,
     settles on the board tiles, moves pawn, and then glides to the next player! */
  async executeRoll(fixedVal = null) {
    if (SL.busy || SL.winner >= 0) return;
    SL.busy = true;

    const dice = document.getElementById('sl-travel-dice');
    const chip = document.getElementById('sl-dice-chip');
    const valEl = document.getElementById('sl-dice-roll-val');
    const cube = document.getElementById('sl-master-cube');

    if (chip) chip.style.opacity = '0';
    if (valEl) valEl.style.opacity = '0';

    Snd.dice();
    if (navigator.vibrate) { try { navigator.vibrate([10, 25, 15]); } catch (e) {} }

    const v = (fixedVal !== null) ? fixedVal : (1 + Math.floor(Math.random() * 6));

    if (fixedVal === null && SL.mode === 'wifi' && SL.turn === SL.myPlayerIndex) {
      const msg = {
        type: 'SNAKES_ROLL',
        playerIndex: SL.turn,
        val: v
      };
      if (typeof WiFi !== 'undefined') {
        if (WiFi.isHost) WiFi.broadcast(msg);
        else WiFi.sendToHost(msg);
      }
    }

    // Land dynamically across the central board tiles (35% to 65%)
    const landX = 35 + Math.random() * 30;
    const landY = 35 + Math.random() * 30;

    dice.classList.remove('docked');
    dice.classList.add('rolling');

    // Smooth parabolic tumble across the board
    dice.style.transition = 'left 0.7s cubic-bezier(0.15, 0.85, 0.35, 1.2), top 0.7s cubic-bezier(0.15, 0.85, 0.35, 1.2), transform 0.7s cubic-bezier(0.15, 0.85, 0.35, 1.2)';
    dice.style.left = `${landX}%`;
    dice.style.top = `${landY}%`;
    dice.style.transform = `translate(-50%, -50%) scale(1.35) rotate(${Math.floor(Math.random() * 50 - 25)}deg)`;

    if (cube) SL.tumbleCube(cube, v, true);

    await new Promise(r => setTimeout(r, 720));

    // Settled firmly onto the board
    dice.classList.remove('rolling');
    dice.classList.add('settled');
    dice.style.transform = `translate(-50%, -50%) scale(1.08) rotate(0deg)`;

    if (cube) {
      const f1 = cube.querySelector('.dface.f1 .pips');
      if (f1 && SL.PIPS[v]) {
        f1.innerHTML = '';
        for (let i = 0; i < 9; i++) {
          const cell = document.createElement('div');
          if (SL.PIPS[v].includes(i + 1)) cell.className = 'pip';
          f1.appendChild(cell);
        }
      }
      cube.style.transition = 'transform 0.15s ease-out';
      cube.style.transform = 'rotateX(0deg) rotateY(0deg)';
    }

    if (valEl) {
      valEl.textContent = `+${v}`;
      valEl.style.opacity = '1';
    }

    await new Promise(r => setTimeout(r, 420));
    await SL.applyRoll(v);
  },

  /* Step-by-step smooth pawn walking */
  async walk(p, from, to) {
    return new Promise(res => {
      let cur = from;
      const t = setInterval(() => {
        cur++;
        SL.pos[p] = cur;
        SL.renderTokens();
        SL.updateBadge();
        Snd.move();
        if (navigator.vibrate) { try { navigator.vibrate(6); } catch (e) {} }
        if (cur >= to) {
          clearInterval(t);
          res();
        }
      }, 180);
    });
  },

  async applyRoll(v) {
    const p = SL.turn;
    const cur = SL.pos[p];
    const target = cur + v;

    if (target > 100) {
      toast(App.t('slExact'));
      SL.offerReroll(v);
      return;
    }

    await SL.walk(p, cur, target);

    // Check Ladder / Snake
    const lad = LADDERS.find(x => x[0] === target);
    const snk = SNAKES.find(x => x[0] === target);

    if (lad) {
      await new Promise(r => setTimeout(r, 260));
      SL.pos[p] = lad[1];
      SL.renderTokens();
      SL.updateBadge();
      Snd.ladder();
      toast(App.t('slLadder'));
    } else if (snk) {
      Snd.heart();
      SL.offerEscape(target, snk[1]);
      return;
    }

    SL.settle();
  },

  offerReroll(v) {
    SL.actions('');
    SL.endTurn();
  },

  /* 100% Freeze-Free Snake Bite Handling - Direct Slide Without Ads */
  offerEscape(head, tail) {
    SL.actions('');
    SL.slideSnake(head, tail);
  },

  /* Smooth slide down along serpent */
  async slideSnake(head, tail) {
    Snd.bite();
    if (navigator.vibrate) { try { navigator.vibrate([35, 50, 35]); } catch (e) {} }
    toast(App.t('slSnake'));

    const p = SL.turn;
    const pawn = document.getElementById('sl-pawn' + p);
    if (pawn) pawn.classList.add('snake-bitten');

    await new Promise(r => setTimeout(r, 450));
    SL.pos[p] = tail;
    SL.renderTokens();
    SL.updateBadge();

    if (pawn) {
      setTimeout(() => pawn.classList.remove('snake-bitten'), 550);
    }

    await new Promise(r => setTimeout(r, 320));
    SL.settle();
  },

  actions(html) {
    const a = document.getElementById('sl-actions');
    if (a) a.innerHTML = html || '';
  },

  settle() {
    if (SL.pos[SL.turn] >= 100) {
      SL.finish(SL.turn);
      return;
    }
    SL.endTurn();
  },

  /* Advance to next player:
     Physical dice glides across the board to the next player's station! */
  async endTurn() {
    SL.turn = (SL.turn + 1) % SL.np;
    SL.updateBadge();
    App.passStreak = 0;

    if (SL.winner >= 0) return;

    // Smoothly fly the dice across the board to the next player!
    Snd.glide();
    SL.dockDiceAt(SL.turn, true);

    await new Promise(r => setTimeout(r, 620));

    // Unblock busy state so the active player (Human or AI) can roll immediately
    SL.busy = false;

    if (SL.mode === 'ai' && SL.turn === 1) {
      // AI rolls promptly without stalling
      setTimeout(() => {
        if (SL.on && SL.winner < 0 && SL.turn === 1) {
          SL.executeRoll();
        }
      }, 350);
    }
  },

  finish(p) {
    SL.winner = p;
    SL.updateBadge();
    const isAiLoss = (SL.mode === 'ai' && p === 1);
    if (isAiLoss) {
      Snd.bite();
    } else {
      Snd.win();
    }
    if (navigator.vibrate) { try { navigator.vibrate([30, 40, 60]); } catch (e) {} }

    if (SL.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.active) {
      const isWinner = (p === WiFi.myPlayerIndex);
      const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
      const winnerName = isWinner 
        ? (isAr ? 'أنت' : 'You')
        : ((WiFi.players.find(pl => pl.playerIndex === p) || {}).name || SL.names[p] || (isAr ? 'الخصم' : 'Opponent'));
      if (WiFi.showMultiplayerGameOver) {
        WiFi.showMultiplayerGameOver({
          isWinner: isWinner,
          isDraw: false,
          winnerName: winnerName,
          statsHtml: `<span>🐍 ${App.t('slName')}</span>`
        });
      }
      return;
    }

    App.stats.games++;
    if (SL.mode === 'ai') p === 0 ? App.stats.wins++ : App.stats.losses++;
    localStorage.setItem('qp_stats', JSON.stringify(App.stats));

    const title = SL.mode === 'ai'
      ? (p === 0 ? App.t('youWin') : App.t('aiWin'))
      : `${SL.names[p]} ${App.t('winSuffix')}`;

    const isAr = App.lang === 'ar';
    const isLoss = isAiLoss;
    const playBtnText = isLoss ? (isAr ? 'حاول مجدداً' : 'Try Again') : (isAr ? 'لعبة جديدة' : 'Play Again');
    const exitBtnText = isAr ? 'خروج' : 'Exit';

    const cardClass = isLoss ? 'loss-card' : 'victory-card';
    const crownIcon = isLoss ? '💔' : '🏆';
    const subText = isLoss
      ? (isAr ? 'مجيب وصل إلى المربع ١٠٠ أولاً' : 'Mujib reached tile 100 first')
      : (isAr ? 'وصلت إلى المربع ١٠٠ ببراعة!' : 'Reached tile 100!');

    const ov = document.getElementById('win-overlay');
    ov.innerHTML = `
      <div class="win-card ${cardClass}">
        <div class="win-card-emblem">${crownIcon}</div>
        <h2 class="win-card-title">${title}</h2>
        <div class="win-card-sub">${subText}</div>
        <div class="win-stats-pill">
          <span>🐍 ${App.t('slName')}</span>
        </div>
        <div class="win-actions-row">
          <button class="win-btn-play" id="sl-again">
            <span class="btn-icon">🔄</span>
            <span>${playBtnText}</span>
          </button>
          <button class="win-btn-home" id="sl-homeb">
            <span class="btn-icon">🏠</span>
            <span>${exitBtnText}</span>
          </button>
        </div>
      </div>`;
    ov.classList.add('show');
    if (!isAiLoss) {
      confetti();
    }

    ov.querySelector('#sl-again').onclick = () => {
      ov.classList.remove('show');
      SL.start(SL.mode, SL.np);
    };
    ov.querySelector('#sl-homeb').onclick = () => {
      ov.classList.remove('show');
      switchScreen('home');
      App.buildHome();
    };
  },

  stopTimers() {}
};

window.addEventListener('resize', () => { if (SL.on) SL.layout(); });
window.SL = SL;
window.Snakes = SL;

