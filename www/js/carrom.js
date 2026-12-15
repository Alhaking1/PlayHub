/* ===== Quoridor Pro — Deluxe Carrom (الكيرم للمحترفين) =====
   Realistic 2D Rigid-Body Physics, Friction Powder Simulation,
   Corner Pocket Suction, Slingshot & Slider Controls, Mujib AI Sniper.
*/

const Carrom = {
  // Game Modes: 'ai', 'local', 'solo'
  mode: 'ai',
  ruleMode: 'classic', // 'classic' or 'points'
  playerColors: ['white', 'black'], // P1 color, P2 color in classic mode
  level: 2, // 1: Easy, 2: Pro, 3: Master
  targetScore: 50,
  
  // Game State
  on: false,
  turn: 0, // 0: Player 1 (Human), 1: Player 2 (AI or Local Human)
  scores: [0, 0],
  pocketedCounts: [0, 0],
  turnPocketedList: [],
  queenPocketedBy: -1,
  queenCovered: false,
  queenPendingPlayer: -1,
  statusText: '',
  isSimulating: false,
  isAiming: false,
  aimAngle: -Math.PI / 2, // Aiming upwards by default
  aimPower: 0, // 0..1
  strikerBaseX: 0.5, // 0..1 along baseline
  bonusTurn: false,
  gameOver: false,

  // Board Physical Constants (Virtual board coordinates 600 x 600)
  V_SIZE: 600,
  BORDER_THICK: 12, // Ultra-slim, sleek modern tournament frame
  POCKET_RADIUS: 27.5, // Refined authentic tournament pocket radius
  STRIKER_RADIUS: 25.5, // Slightly larger tournament striker
  PIECE_RADIUS: 18.5, // Slightly larger wooden pieces
  STRIKER_MASS: 2.2, // Authentic mass ratio for solid energy transfer
  PIECE_MASS: 1.0,
  FRICTION: 0.965, // Smooth wood bed glide
  RESTITUTION: 0.74, // Solid hardwood piece collision (dense, realistic wood - no spongy rubber bounce)
  CUSHION_RESTITUTION: 0.72, // Solid hardwood frame cushion for crisp, true bank shots (الروبنة)
  strikerHasHitPiece: false,
  
  // Canvas & Context
  canvas: null,
  ctx: null,
  animId: null,
  dragStart: null,
  strikerDragging: false,

  // Bodies: array of { id, type, x, y, vx, vy, r, mass, color, pocketed, scale, alpha }
  pieces: [],
  striker: null,
  pockets: [],

  roundRect(ctx, x, y, w, h, r) {
    if (typeof r === 'undefined') r = 5;
    if (typeof r === 'number') {
      r = { tl: r, tr: r, br: r, bl: r };
    }
    ctx.beginPath();
    ctx.moveTo(x + r.tl, y);
    ctx.lineTo(x + w - r.tr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r.tr);
    ctx.lineTo(x + w, y + h - r.br);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r.br, y + h);
    ctx.lineTo(x + r.bl, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r.bl);
    ctx.lineTo(x, y + r.tl);
    ctx.quadraticCurveTo(x, y, x + r.tl, y);
    ctx.closePath();
  },

  /* ---------------- SETUP & LAUNCH ---------------- */
  openSetup() {
    let ov = document.getElementById('carrom-setup-modal');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'carrom-setup-modal';
      ov.className = 'overlay';
      document.body.appendChild(ov);
    }
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    let chosenMode = Carrom.mode || 'ai';
    let chosenRule = Carrom.ruleMode || 'classic';
    let chosenColor = (Carrom.playerColors && Carrom.playerColors[0]) || 'white';
    let chosenLevel = Carrom.level || 2;

    ov.innerHTML = `
      <div class="confirm-card deluxe-setup-card carrom-setup-card">
        <div class="settings-modal-header setup-header">
          <div class="settings-modal-title setup-title" style="display:flex; align-items:center; gap:8px;">
            <img src="img/carrom_icon.jpg" alt="كيرم" style="width:34px; height:34px; border-radius:10px; object-fit:cover; box-shadow:0 2px 8px rgba(0,0,0,0.4);" />
            <span>${isAr ? 'كيرم' : 'Carrom'}</span>
          </div>
          <button class="settings-modal-close setup-close" id="carrom-setup-close" type="button" aria-label="Close">✕</button>
        </div>

        <!-- 1. Mode -->
        <div class="setup-section">
          <label class="setup-label">🎮 ${isAr ? 'طريقة اللعب' : 'Game Mode'}</label>
          <div class="setup-pills" id="cr-mode-pills">
            <button class="setup-pill ${chosenMode === 'ai' ? 'active' : ''}" data-mode="ai" type="button">🤖 ${isAr ? 'ضد مجيب' : 'vs AI'}</button>
            <button class="setup-pill ${chosenMode === 'local' ? 'active' : ''}" data-mode="local" type="button">👥 ${isAr ? 'لاعبان' : 'Local 2P'}</button>
            <button class="setup-pill ${chosenMode === 'solo' ? 'active' : ''}" data-mode="solo" type="button">🎯 ${isAr ? 'تدريب' : 'Solo'}</button>
          </div>
        </div>

        <!-- 2. Win Rule -->
        <div class="setup-section">
          <label class="setup-label">🏆 ${isAr ? 'نظام الفوز' : 'Win Rule'}</label>
          <div class="setup-pills" id="cr-rule-pills">
            <button class="setup-pill ${chosenRule === 'classic' ? 'active' : ''}" data-rule="classic" type="button">🏆 ${isAr ? 'كلاسيكي' : 'Classic'}</button>
            <button class="setup-pill ${chosenRule === 'points' ? 'active' : ''}" data-rule="points" type="button">🎯 ${isAr ? 'نقاط' : 'Points'}</button>
          </div>
        </div>

        <!-- 3. Player Color in Classic Mode -->
        <div class="setup-section" id="cr-color-section" style="${chosenRule === 'classic' ? '' : 'display:none;'}">
          <label class="setup-label">⚪ ${isAr ? 'لون أحجارك' : 'Your Color'}</label>
          <div class="setup-pills" id="cr-color-pills">
            <button class="setup-pill ${chosenColor === 'white' ? 'active' : ''}" data-color="white" type="button">⚪ ${isAr ? 'أبيض' : 'White'}</button>
            <button class="setup-pill ${chosenColor === 'black' ? 'active' : ''}" data-color="black" type="button">⚫ ${isAr ? 'أسود' : 'Black'}</button>
          </div>
        </div>

        <!-- 4. AI Difficulty -->
        <div class="setup-section" id="cr-diff-section" style="${chosenMode === 'ai' ? '' : 'display:none;'}">
          <label class="setup-label">🧠 ${isAr ? 'ذكاء مجيب' : 'AI Level'}</label>
          <div class="setup-pills" id="cr-diff-pills">
            <button class="setup-pill ${chosenLevel === 1 ? 'active' : ''}" data-lvl="1" type="button">🟢 ${isAr ? 'متوسط' : 'Med'}</button>
            <button class="setup-pill ${chosenLevel === 2 ? 'active' : ''}" data-lvl="2" type="button">🟡 ${isAr ? 'محترف' : 'Pro'}</button>
            <button class="setup-pill ${chosenLevel === 3 ? 'active' : ''}" data-lvl="3" type="button">🔴 ${isAr ? 'أسطوري' : 'Master'}</button>
          </div>
        </div>

        <div class="setup-actions">
          <button class="setup-start-btn" id="cr-start-btn" type="button">🚀 ${isAr ? 'ابدأ' : 'Start'}</button>
        </div>
      </div>
    `;

    ov.classList.add('show');

    const close = (e) => {
      if (e) e.stopPropagation();
      if (typeof Snd !== 'undefined') Snd.click();
      ov.classList.remove('show');
    };
    ov.querySelector('#carrom-setup-close').onclick = close;
    ov.onclick = (e) => { if (e.target === ov) close(e); };

    ov.querySelectorAll('#cr-mode-pills .setup-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (typeof Snd !== 'undefined') Snd.click();
        ov.querySelectorAll('#cr-mode-pills .setup-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        chosenMode = btn.dataset.mode;
        const diffSec = ov.querySelector('#cr-diff-section');
        if (diffSec) diffSec.style.display = chosenMode === 'ai' ? '' : 'none';
      };
    });

    ov.querySelectorAll('#cr-rule-pills .setup-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (typeof Snd !== 'undefined') Snd.click();
        ov.querySelectorAll('#cr-rule-pills .setup-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        chosenRule = btn.dataset.rule;
        const colorSec = ov.querySelector('#cr-color-section');
        if (colorSec) colorSec.style.display = chosenRule === 'classic' ? '' : 'none';
      };
    });

    ov.querySelectorAll('#cr-color-pills .setup-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (typeof Snd !== 'undefined') Snd.click();
        ov.querySelectorAll('#cr-color-pills .setup-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        chosenColor = btn.dataset.color;
      };
    });

    ov.querySelectorAll('#cr-diff-pills .setup-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        if (typeof Snd !== 'undefined') Snd.click();
        ov.querySelectorAll('#cr-diff-pills .setup-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        chosenLevel = parseInt(btn.dataset.lvl, 10);
      };
    });

    ov.querySelector('#cr-start-btn').onclick = (e) => {
      e.stopPropagation();
      if (typeof Snd !== 'undefined') Snd.click();
      ov.classList.remove('show');
      Carrom.mode = chosenMode;
      Carrom.ruleMode = chosenRule;
      Carrom.level = chosenLevel;
      if (chosenRule === 'classic') {
        Carrom.playerColors = chosenColor === 'white' ? ['white', 'black'] : ['black', 'white'];
      }
      Carrom.launch();
    };
  },

  launch(options = {}) {
    Carrom.on = true;
    Carrom.mode = options.mode || Carrom.mode || 'ai';
    Carrom.myPlayerIndex = (options.myPlayerIndex !== undefined) ? options.myPlayerIndex : (typeof WiFi !== 'undefined' && WiFi.myPlayerIndex !== undefined ? WiFi.myPlayerIndex : 0);
    Carrom.turn = 0;
    Carrom.scores = [0, 0];
    Carrom.pocketedCounts = [0, 0];
    Carrom.turnPocketedList = [];
    Carrom.queenPocketedBy = -1;
    Carrom.queenCovered = false;
    Carrom.queenPendingPlayer = -1;
    Carrom.bonusTurn = false;
    Carrom.gameOver = false;
    Carrom.statusText = '';

    Carrom.isRotated180 = (Carrom.mode === 'wifi' && Carrom.myPlayerIndex === 1);

    Carrom.buildUI();
    if (typeof switchScreen === 'function') switchScreen('carrom');

    const wrap = document.getElementById('cr-board-wrap');
    if (wrap) {
      wrap.classList.toggle('rotated-180', Carrom.isRotated180);
    }

    Carrom.initPhysics();
    Carrom.resetStriker();
    Carrom.resizeCanvas();
    Carrom.startLoop();
    Carrom.updateHUD();

    setTimeout(() => Carrom.resizeCanvas(), 60);
    setTimeout(() => Carrom.resizeCanvas(), 200);
  },

  /* ---------------- UI BUILDER ---------------- */
  buildUI() {
    const screen = document.getElementById('screen-carrom');
    if (!screen) return;
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    const mujibSvg = `
      <svg viewBox="0 0 36 36" width="24" height="24" fill="none" class="cr-robot-svg">
        <defs>
          <linearGradient id="crAiGrad" x1="0" y1="0" x2="36" y2="36" gradientUnits="userSpaceOnUse">
            <stop stop-color="#06b6d4"/>
            <stop offset="1" stop-color="#2563eb"/>
          </linearGradient>
        </defs>
        <rect x="6" y="8" width="24" height="22" rx="7" fill="url(#crAiGrad)" stroke="#67e8f9" stroke-width="1.5"/>
        <rect x="9.5" y="13" width="17" height="10" rx="3.5" fill="#0f172a"/>
        <circle cx="14" cy="18" r="2.2" fill="#38bdf8"/>
        <circle cx="22" cy="18" r="2.2" fill="#38bdf8"/>
        <circle cx="14" cy="18" r="0.9" fill="#ffffff"/>
        <circle cx="22" cy="18" r="0.9" fill="#ffffff"/>
        <line x1="18" y1="8" x2="18" y2="3" stroke="#67e8f9" stroke-width="1.8" stroke-linecap="round"/>
        <circle cx="18" cy="2.5" r="2" fill="#38bdf8"/>
        <rect x="2.5" y="15" width="3.5" height="8" rx="1.75" fill="#0284c7"/>
        <rect x="30" y="15" width="3.5" height="8" rx="1.75" fill="#0284c7"/>
        <path d="M15 26h6" stroke="#bae6fd" stroke-width="1.5" stroke-linecap="round"/>
      </svg>
    `;

    screen.innerHTML = `
      <div class="carrom-container">
        <!-- Top HUD Bar -->
        <div class="carrom-hud">
          <div class="hud-left">
            <button class="ico" id="btn-cr-quit" title="${isAr ? 'خروج' : 'Quit'}">✕</button>
            <button class="ico" id="btn-cr-restart" title="${isAr ? 'إعادة اللعبة' : 'Restart'}">🔄</button>
            <button class="ico" id="btn-cr-sfx" title="${isAr ? 'الصوت' : 'SFX'}">${!Snd.muted ? '🔊' : '🔇'}</button>
            <button class="ico" id="btn-cr-music" title="${isAr ? 'الموسيقى' : 'Music'}">${Snd.musicOn ? '🎵' : '🔇'}</button>
          </div>
          <div class="carrom-turn-badge" id="cr-turn-badge">
            <span class="turn-dot"></span>
            <span class="turn-label">${isAr ? 'دورك' : 'Your Turn'}</span>
          </div>
          <div class="hud-right">
            <div class="carrom-score-pill" id="cr-score-pill">
              <span>${Carrom.ruleMode === 'classic' ? (isAr ? 'كلاسيكي' : 'Classic') : (isAr ? 'نقاط' : 'Points')}</span>
            </div>
          </div>
        </div>

        <!-- Top Striker Position Controller Dock (Local 2-Player mode only) -->
        <div class="carrom-dock carrom-dock-top" id="cr-dock-top" style="${Carrom.mode === 'local' ? 'display: flex;' : 'display: none;'}">
          <div class="dock-slider-row" dir="ltr" style="direction: ltr !important;">
            <div class="dock-slider-track" dir="ltr" style="direction: ltr !important;">
              <input type="range" id="cr-striker-slider-top" min="0" max="1000" value="500" dir="ltr" style="direction: ltr !important;" />
            </div>
          </div>
        </div>

        <!-- Canvas Board Wrapper -->
        <div class="carrom-board-wrap" id="cr-board-wrap">
          <canvas id="carrom-canvas" width="600" height="600"></canvas>
        </div>

        <!-- Bottom Player & Striker Bar (Carrom Pool Layout) -->
        <div class="carrom-bottom-bar" id="cr-bottom-bar">
          <!-- Player 1 Card (User) -->
          <div class="cr-player-card p1-card active" id="cr-p1-card">
            <div class="cr-avatar-wrap">
              <div class="cr-avatar-circle">👤</div>
              <div class="cr-turn-glow"></div>
            </div>
            <div class="cr-player-meta">
              <span class="cr-player-name" id="cr-p1-name">${(typeof App !== 'undefined' && App.names && App.names[0]) ? App.names[0] : (isAr ? 'أنت' : 'You')}</span>
              <div class="cr-player-score-badge" id="cr-p1-badge">
                <span class="piece-icon">${Carrom.ruleMode === 'classic' ? (Carrom.playerColors[0] === 'white' ? '⚪' : '⚫') : '⭐'}</span>
                <span class="piece-count" id="cr-p1-count">0</span>
                <span class="cr-queen-badge hidden" id="cr-p1-queen" style="display:none;" title="${isAr ? 'الملكة الحمراء' : 'Red Queen'}">🔴</span>
              </div>
            </div>
          </div>

          <!-- Bottom Striker Position Controller Dock -->
          <div class="carrom-dock" id="cr-dock">
            <div class="dock-slider-row" dir="ltr" style="direction: ltr !important;">
              <div class="dock-slider-track" dir="ltr" style="direction: ltr !important;">
                <input type="range" id="cr-striker-slider" min="0" max="1000" value="500" dir="ltr" style="direction: ltr !important;" />
              </div>
            </div>
          </div>

          <!-- Player 2 / AI Card -->
          <div class="cr-player-card p2-card" id="cr-p2-card">
            <div class="cr-avatar-wrap">
              <div class="cr-avatar-circle">${Carrom.mode === 'ai' ? mujibSvg : '👥'}</div>
              <div class="cr-turn-glow"></div>
            </div>
            <div class="cr-player-meta">
              <span class="cr-player-name" id="cr-p2-name">${Carrom.mode === 'ai' ? (isAr ? 'مجيب' : 'Mujib') : ((typeof App !== 'undefined' && App.names && App.names[1]) ? App.names[1] : (isAr ? 'اللاعب 2' : 'Player 2'))}</span>
              <div class="cr-player-score-badge" id="cr-p2-badge">
                <span class="piece-icon">${Carrom.ruleMode === 'classic' ? (Carrom.playerColors[1] === 'white' ? '⚪' : '⚫') : '⭐'}</span>
                <span class="piece-count" id="cr-p2-count">0</span>
                <span class="cr-queen-badge hidden" id="cr-p2-queen" style="display:none;" title="${isAr ? 'الملكة الحمراء' : 'Red Queen'}">🔴</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    `;

    screen.classList.toggle('is-local', Carrom.mode === 'local');

    // Event Bindings
    screen.querySelector('#btn-cr-quit').onclick = () => {
      if (typeof Snd !== 'undefined') Snd.click();
      Carrom.confirmQuit();
    };

    const sfxBtn = screen.querySelector('#btn-cr-sfx');
    if (sfxBtn) {
      sfxBtn.onclick = () => {
        Snd.setSfx(Snd.muted);
        sfxBtn.textContent = !Snd.muted ? '🔊' : '🔇';
      };
    }

    const musicBtn = screen.querySelector('#btn-cr-music');
    if (musicBtn) {
      musicBtn.onclick = () => {
        Snd.setMusic(!Snd.musicOn);
        musicBtn.textContent = Snd.musicOn ? '🎵' : '🔇';
      };
    }

    screen.querySelector('#btn-cr-restart').onclick = () => {
      if (typeof Snd !== 'undefined') Snd.click();
      Carrom.launch();
    };

    // Bottom Baseline Position Slider
    const slider = screen.querySelector('#cr-striker-slider');
    if (slider) {
      slider.oninput = () => {
        if (Carrom.isSimulating) return;
        if (Carrom.mode === 'wifi') {
          if (Carrom.turn !== Carrom.myPlayerIndex) return;
        } else if (Carrom.turn !== 0 || (Carrom.mode === 'ai' && Carrom.turn === 1)) {
          return;
        }
        const rawVal = parseFloat(slider.value);
        const val = Carrom.isRotated180 ? (1000 - rawVal) : rawVal;
        Carrom.strikerBaseX = val / 1000;
        Carrom.positionStrikerOnBaseline();
        if (Carrom.mode === 'wifi') {
          Carrom.broadcastAim();
        }
      };
    }

    // Top Baseline Position Slider (Local 2P)
    const sliderTop = screen.querySelector('#cr-striker-slider-top');
    if (sliderTop) {
      sliderTop.oninput = () => {
        if (Carrom.isSimulating) return;
        if (Carrom.turn === 1 && Carrom.mode === 'local') {
          Carrom.strikerBaseX = parseFloat(sliderTop.value) / 1000;
          Carrom.positionStrikerOnBaseline();
        }
      };
    }

    // Canvas touch/pointer interactions
    Carrom.canvas = document.getElementById('carrom-canvas');
    if (Carrom.canvas) {
      Carrom.ctx = Carrom.canvas.getContext('2d');
      Carrom.setupCanvasInput();
      Carrom.resizeCanvas();
    }

    window.addEventListener('resize', Carrom.resizeCanvas);
  },

  resizeCanvas() {
    const wrap = document.getElementById('cr-board-wrap');
    if (!Carrom.canvas) return;
    const clientW = (wrap && wrap.clientWidth > 40) ? wrap.clientWidth : (window.innerWidth - 24);
    const clientH = (wrap && wrap.clientHeight > 40) ? wrap.clientHeight : (window.innerHeight * 0.58);
    const size = Math.max(280, Math.min(clientW, clientH, 480));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    Carrom.canvas.width = Math.round(size * dpr);
    Carrom.canvas.height = Math.round(size * dpr);
    Carrom.canvas.style.width = size + 'px';
    Carrom.canvas.style.height = size + 'px';
  },

  confirmQuit() {
    if (Carrom.mode === 'wifi') {
      if (typeof WiFi !== 'undefined' && WiFi.requestQuitGame) {
        WiFi.requestQuitGame('carrom');
        return;
      }
    }
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const ov = document.getElementById('confirm-overlay');
    if (!ov) {
      if (typeof switchScreen === 'function') switchScreen('home');
      Carrom.stopLoop();
      return;
    }
    ov.innerHTML = `
      <div class="confirm-card deluxe-confirm-card">
        <div class="confirm-header">
          <span class="confirm-icon">🎯</span>
          <h3 class="confirm-title">${isAr ? 'الخروج من لعبة الكيرم؟' : 'Quit Carrom?'}</h3>
        </div>
        <div class="confirm-actions">
          <button class="btn-confirm-cancel" id="cr-quit-cancel">${isAr ? 'متابعة' : 'Resume'}</button>
          <button class="btn-confirm-ok" id="cr-quit-yes">${isAr ? 'خروج' : 'Quit'}</button>
        </div>
      </div>
    `;
    ov.classList.add('show');
    ov.querySelector('#cr-quit-cancel').onclick = () => {
      ov.classList.remove('show');
      if (typeof Snd !== 'undefined') Snd.click();
    };
    ov.querySelector('#cr-quit-yes').onclick = () => {
      ov.classList.remove('show');
      if (typeof Snd !== 'undefined') Snd.click();
      Carrom.stopLoop();
      if (typeof switchScreen === 'function') switchScreen('home');
      if (typeof App !== 'undefined') App.buildHome();
    };
  },

  /* ---------------- PHYSICS SETUP ---------------- */
  initPhysics() {
    Carrom.pieces = [];
    const V = Carrom.V_SIZE;
    const mid = V / 2;

    // Corner Pockets (Large enough for pieces and striker to fall in freely)
    // "واسحب الحفر باتجاه الوسط اكثر قليلا ووسع الحفر قليلا ايضا"
    const pocketOffset = 42; // Pulled inwards towards board center with widened radius
    Carrom.pockets = [
      { x: pocketOffset, y: pocketOffset, r: Carrom.POCKET_RADIUS },
      { x: V - pocketOffset, y: pocketOffset, r: Carrom.POCKET_RADIUS },
      { x: pocketOffset, y: V - pocketOffset, r: Carrom.POCKET_RADIUS },
      { x: V - pocketOffset, y: V - pocketOffset, r: Carrom.POCKET_RADIUS }
    ];

    // 1. Red Queen (الملكة في المركز تماماً)
    Carrom.pieces.push({
      id: 'queen',
      type: 'queen',
      x: mid,
      y: mid,
      vx: 0,
      vy: 0,
      r: Carrom.PIECE_RADIUS,
      mass: Carrom.PIECE_MASS,
      color: '#dc2626',
      points: 25,
      pocketed: false,
      scale: 1,
      alpha: 1
    });

    // 2. Inner Ring: 6 pieces alternating (White, Black, White, Black, White, Black)
    const rInner = Carrom.PIECE_RADIUS * 2.05;
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const isWhite = i % 2 === 0;
      Carrom.pieces.push({
        id: 'inner_' + i,
        type: isWhite ? 'white' : 'black',
        x: mid + Math.cos(angle) * rInner,
        y: mid + Math.sin(angle) * rInner,
        vx: 0,
        vy: 0,
        r: Carrom.PIECE_RADIUS,
        mass: Carrom.PIECE_MASS,
        color: isWhite ? '#f8fafc' : '#1e293b',
        points: isWhite ? 10 : 5,
        pocketed: false,
        scale: 1,
        alpha: 1
      });
    }

    // 3. Outer Ring: 12 pieces alternating
    const rOuter = Carrom.PIECE_RADIUS * 4.08;
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6 + (Math.PI / 12);
      const isWhite = i % 2 === 1;
      Carrom.pieces.push({
        id: 'outer_' + i,
        type: isWhite ? 'white' : 'black',
        x: mid + Math.cos(angle) * rOuter,
        y: mid + Math.sin(angle) * rOuter,
        vx: 0,
        vy: 0,
        r: Carrom.PIECE_RADIUS,
        mass: Carrom.PIECE_MASS,
        color: isWhite ? '#f8fafc' : '#1e293b',
        points: isWhite ? 10 : 5,
        pocketed: false,
        scale: 1,
        alpha: 1
      });
    }

    // 4. The Striker (المضرب)
    Carrom.striker = {
      id: 'striker',
      type: 'striker',
      x: mid,
      y: V - 124,
      vx: 0,
      vy: 0,
      r: Carrom.STRIKER_RADIUS,
      mass: Carrom.STRIKER_MASS,
      color: '#f59e0b',
      pocketed: false,
      scale: 1,
      alpha: 1
    };
  },

  resetStriker() {
    const V = Carrom.V_SIZE;
    const isPlayer1 = Carrom.turn === 0;
    const baseY = isPlayer1 ? V - 124 : 124;

    Carrom.striker.pocketed = false;
    Carrom.striker.scale = 1;
    Carrom.striker.alpha = 1;
    Carrom.striker.vx = 0;
    Carrom.striker.vy = 0;
    Carrom.striker.y = baseY;
    Carrom.strikerHasHitPiece = false;

    // Reset position sliders & dual dock states
    const screen = document.getElementById('screen-carrom');
    if (screen) screen.classList.toggle('is-local', Carrom.mode === 'local');

    const slider = document.getElementById('cr-striker-slider');
    const sliderTop = document.getElementById('cr-striker-slider-top');
    const dock = document.getElementById('cr-dock');
    const dockTop = document.getElementById('cr-dock-top');

    if (slider) slider.value = Math.round(Carrom.strikerBaseX * 1000);
    if (sliderTop) sliderTop.value = Math.round(Carrom.strikerBaseX * 1000);

    // Auto-center striker to the middle of the baseline (0.5) when turn transitions
    Carrom.strikerBaseX = 0.5;

    if (Carrom.mode === 'local') {
      if (dockTop) dockTop.style.display = 'flex';
      if (isPlayer1) {
        if (dock) { dock.style.opacity = '1'; dock.style.pointerEvents = 'auto'; }
        if (dockTop) { dockTop.style.opacity = '0.35'; dockTop.style.pointerEvents = 'none'; }
      } else {
        if (dockTop) { dockTop.style.opacity = '1'; dockTop.style.pointerEvents = 'auto'; }
        if (dock) { dock.style.opacity = '0.35'; dock.style.pointerEvents = 'none'; }
      }
    } else {
      // In AI mode: Disable and dim dock during AI's turn so player cannot move striker!
      if (dockTop) dockTop.style.display = 'none';
      const myTurn = (Carrom.mode === 'wifi') ? (Carrom.turn === Carrom.myPlayerIndex) : (Carrom.turn === 0);
      if (!myTurn) {
        if (dock) { dock.style.opacity = '0.35'; dock.style.pointerEvents = 'none'; }
      } else {
        if (dock) { dock.style.opacity = '1'; dock.style.pointerEvents = 'auto'; }
      }
    }

    Carrom.positionStrikerOnBaseline();
    Carrom.isSimulating = false;
    Carrom.isAiming = false;
    Carrom.aimPower = 0;
    Carrom.aimAngle = isPlayer1 ? -Math.PI / 2 : Math.PI / 2;
    Carrom.strikerGlow = 1.0; // Radiant glow animation upon arrival/return

    // If it's Mujib's turn, trigger AI thinking & shot!
    if (Carrom.turn === 1 && Carrom.mode === 'ai' && !Carrom.gameOver) {
      setTimeout(() => Carrom.aiPlayTurn(), 600);
    }
  },

  positionStrikerOnBaseline() {
    const V = Carrom.V_SIZE;
    const minX = 149;
    const maxX = V - 149;
    let targetX = minX + Carrom.strikerBaseX * (maxX - minX);

    const checkOverlap = (cx) => {
      for (const p of Carrom.pieces) {
        if (p.pocketed) continue;
        const d = Math.hypot(p.x - cx, p.y - Carrom.striker.y);
        if (d < (Carrom.striker.r + p.r + 2)) return true;
      }
      return false;
    };

    // If target position has collision, search outward to find nearest clear spot
    if (checkOverlap(targetX)) {
      let resolvedX = targetX;
      let foundClear = false;
      for (let offset = 14; offset <= (maxX - minX) / 2; offset += 8) {
        // Test right
        if (targetX + offset <= maxX && !checkOverlap(targetX + offset)) {
          resolvedX = targetX + offset;
          foundClear = true;
          break;
        }
        // Test left
        if (targetX - offset >= minX && !checkOverlap(targetX - offset)) {
          resolvedX = targetX - offset;
          foundClear = true;
          break;
        }
      }
      if (foundClear) {
        targetX = resolvedX;
        Carrom.strikerBaseX = Math.max(0, Math.min(1, (targetX - minX) / (maxX - minX)));
      }
    }

    Carrom.striker.x = Math.max(minX, Math.min(maxX, targetX));

    // Keep slider in sync
    const activeSliderId = (Carrom.turn === 1 && Carrom.mode === 'local') ? 'cr-striker-slider-top' : 'cr-striker-slider';
    const slider = document.getElementById(activeSliderId);
    if (slider) {
      const sliderVal = Carrom.isRotated180 ? Math.round((1 - Carrom.strikerBaseX) * 1000) : Math.round(Carrom.strikerBaseX * 1000);
      slider.value = sliderVal;
    }
  },

  /* ---------------- CANVAS INPUT (POINTER / TOUCH) ---------------- */
  setupCanvasInput() {
    const c = Carrom.canvas;
    if (!c) return;

    const toVirtual = (e) => {
      const rect = c.getBoundingClientRect();
      const scale = Carrom.V_SIZE / rect.width;
      let vx = (e.clientX - rect.left) * scale;
      let vy = (e.clientY - rect.top) * scale;
      if (Carrom.isRotated180) {
        vx = Carrom.V_SIZE - vx;
        vy = Carrom.V_SIZE - vy;
      }
      return { x: vx, y: vy };
    };

    c.addEventListener('pointerdown', (e) => {
      if (Carrom.isSimulating || Carrom.gameOver) return;
      if (Carrom.turn === 1 && Carrom.mode === 'ai') return;
      if (Carrom.mode === 'wifi' && Carrom.turn !== Carrom.myPlayerIndex) return;

      const p = toVirtual(e);
      const s = Carrom.striker;
      const d = Math.hypot(p.x - s.x, p.y - s.y);

      // 1. Tapped along the baseline corridor (outside striker): drag baseline position
      if (Math.abs(p.y - s.y) <= 32 && p.x >= 120 && p.x <= Carrom.V_SIZE - 120 && d > s.r * 1.6) {
        Carrom.strikerDragging = true;
        const minX = 175, maxX = Carrom.V_SIZE - 175;
        Carrom.strikerBaseX = Math.max(0, Math.min(1, (p.x - minX) / (maxX - minX)));
        Carrom.positionStrikerOnBaseline();
        const activeSliderId = (Carrom.turn === 1 && Carrom.mode === 'local') ? 'cr-striker-slider-top' : 'cr-striker-slider';
        const slider = document.getElementById(activeSliderId);
        if (slider) slider.value = Math.round(Carrom.strikerBaseX * 1000);
        return;
      }

      // 2. Tapped on striker or below it: initiate pullback slingshot
      Carrom.isAiming = true;
      Carrom.aimPower = 0;
      Carrom.dragStart = { x: s.x, y: s.y };
      try { c.setPointerCapture(e.pointerId); } catch (err) {}
      if (typeof Snd !== 'undefined') Snd.click();
    });

    c.addEventListener('pointermove', (e) => {
      const p = toVirtual(e);
      const s = Carrom.striker;

      if (Carrom.strikerDragging) {
        const minX = 175, maxX = Carrom.V_SIZE - 175;
        Carrom.strikerBaseX = Math.max(0, Math.min(1, (p.x - minX) / (maxX - minX)));
        Carrom.positionStrikerOnBaseline();
        const activeSliderId = (Carrom.turn === 1 && Carrom.mode === 'local') ? 'cr-striker-slider-top' : 'cr-striker-slider';
        const slider = document.getElementById(activeSliderId);
        if (slider) slider.value = Math.round(Carrom.strikerBaseX * 1000);
        return;
      }

      if (Carrom.isAiming && Carrom.dragStart) {
        // Authentic Slingshot: pulling finger backwards from striker sets angle & power
        const dx = s.x - p.x;
        const dy = s.y - p.y;
        const pullDist = Math.hypot(dx, dy);

        if (pullDist > 5) {
          Carrom.aimAngle = Math.atan2(dy, dx);
          // Power calculated smoothly with higher travel range for fine-tuning
          Carrom.aimPower = Math.min(1.0, Math.max(0, (pullDist - 5) / 125));
        } else {
          Carrom.aimPower = 0;
        }
        if (Carrom.mode === 'wifi') {
          Carrom.broadcastAim();
        }
      }
    });

    const finishPointer = (e) => {
      Carrom.strikerDragging = false;
      if (Carrom.isAiming) {
        Carrom.isAiming = false;
        try { c.releasePointerCapture(e.pointerId); } catch (err) {}

        // Fire only if striker was actually pulled back
        if (Carrom.aimPower >= 0.10) {
          Carrom.shootStriker(Carrom.aimAngle, Carrom.aimPower);
        }
      }
    };

    c.addEventListener('pointerup', finishPointer);
    c.addEventListener('pointercancel', finishPointer);
  },

  shootStriker(angle, power, isNetworkShot = false) {
    if (Carrom.isSimulating) return;
    Carrom.isSimulating = true;
    Carrom.bonusTurn = false;
    Carrom.strikerHasHitPiece = false;

    // Wi-Fi move broadcast
    if (Carrom.mode === 'wifi' && Carrom.turn === Carrom.myPlayerIndex && !isNetworkShot) {
      const msg = {
        type: 'CARROM_SHOT',
        playerIndex: Carrom.turn,
        baseX: Carrom.strikerBaseX,
        angle: angle,
        power: power
      };
      if (typeof WiFi !== 'undefined') {
        if (WiFi.isHost) WiFi.broadcast(msg);
        else WiFi.sendToHost(msg);
      }
    }

    // Velocity calculated strictly from pullback power: 14 to 68 (crisp powerful tournament strike)
    // "وقوة الضربة اجعلها اقوى قليلا جدا"
    const speed = 14 + power * 54;
    Carrom.striker.vx = Math.cos(angle) * speed;
    Carrom.striker.vy = Math.sin(angle) * speed;

    if (typeof Snd !== 'undefined' && Snd.carromStrike) {
      Snd.carromStrike(power);
    }
    if (typeof Snd !== 'undefined' && Snd.vibrate) {
      Snd.vibrate(14 + Math.round(power * 16));
    }
  },

  broadcastAim() {
    if (Carrom.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.active) {
      const now = performance.now();
      if (now - (Carrom._lastAimTime || 0) < 45) return;
      Carrom._lastAimTime = now;
      WiFi.sendToPeer({
        type: 'CARROM_AIM',
        turn: Carrom.turn,
        strikerBaseX: Carrom.strikerBaseX,
        isAiming: Carrom.isAiming,
        aimAngle: Carrom.aimAngle,
        aimPower: Carrom.aimPower
      });
    }
  },

  onNetworkAimReceived(msg) {
    if (!Carrom.on || Carrom.turn !== msg.turn) return;
    Carrom.strikerBaseX = msg.strikerBaseX;
    Carrom.positionStrikerOnBaseline();
    Carrom.isAiming = msg.isAiming;
    Carrom.aimAngle = msg.aimAngle;
    Carrom.aimPower = msg.aimPower;
  },

  onNetworkShotReceived(msg) {
    if (!Carrom.on || Carrom.isSimulating) return;
    Carrom.strikerBaseX = msg.baseX;
    Carrom.positionStrikerOnBaseline();
    Carrom.shootStriker(msg.angle, msg.power, true);
  },

  /* ---------------- MUJIB AI SNIPER ---------------- */
  aiPlayTurn() {
    if (!Carrom.on || Carrom.turn !== 1 || Carrom.gameOver) return;

    // 1. Find all active eligible carrom men
    const active = Carrom.pieces.filter(p => !p.pocketed);
    if (!active.length) return;

    const minX = 149, maxX = Carrom.V_SIZE - 149;
    const topY = 118;

    // In Classic mode, prioritize AI's assigned piece color & the Queen
    let candidatesToPocket = active;
    if (Carrom.ruleMode === 'classic') {
      const myColor = Carrom.playerColors[1];
      const myPieces = active.filter(p => p.type === myColor);
      const queenPiece = active.find(p => p.type === 'queen');

      // If only 1 piece remains and Queen is still on board, prioritize Queen to avoid penalty!
      if (myPieces.length === 1 && queenPiece) {
        candidatesToPocket = [queenPiece, ...myPieces];
      } else {
        const eligible = active.filter(p => p.type === myColor || p.type === 'queen');
        candidatesToPocket = eligible.length ? eligible : active;
      }
    }

    // Obstacle line-of-sight test
    const isSegmentBlocked = (x1, y1, x2, y2, excludeIds, collisionRadius) => {
      const dx = x2 - x1;
      const dy = y2 - y1;
      const lenSq = dx * dx + dy * dy;
      if (lenSq < 4) return false;

      for (const p of active) {
        if (excludeIds.includes(p.id)) continue;
        const t = Math.max(0, Math.min(1, ((p.x - x1) * dx + (p.y - y1) * dy) / lenSq));
        const projX = x1 + t * dx;
        const projY = y1 + t * dy;
        const dSq = (p.x - projX) ** 2 + (p.y - projY) ** 2;
        if (dSq < collisionRadius * collisionRadius) {
          return true; // Obstructed by piece p
        }
      }
      return false;
    };

    let bestShot = null;
    let bestScore = -Infinity;

    // Baseline sampling ratios based on difficulty level
    let baseRatios = [0.20, 0.50, 0.80]; // Easy (only 3 spots)
    if (Carrom.level === 2) {
      baseRatios = [0.10, 0.25, 0.40, 0.50, 0.60, 0.75, 0.90]; // Medium (7 spots)
    } else if (Carrom.level >= 3) {
      baseRatios = [0.04, 0.12, 0.20, 0.28, 0.36, 0.44, 0.52, 0.60, 0.68, 0.76, 0.84, 0.92, 0.96]; // Hard (13 spots)
    }

    for (const piece of candidatesToPocket) {
      for (const pocket of Carrom.pockets) {
        // Trajectory vector from piece to pocket
        const toPockX = pocket.x - piece.x;
        const toPockY = pocket.y - piece.y;
        const distToPocket = Math.hypot(toPockX, toPockY);
        if (distToPocket < 15) continue;

        const pockDirX = toPockX / distToPocket;
        const pockDirY = toPockY / distToPocket;

        // Striker contact point on piece
        const impactDist = Carrom.STRIKER_RADIUS + piece.r;
        const impactX = piece.x - pockDirX * impactDist;
        const impactY = piece.y - pockDirY * impactDist;

        // Must be in front of AI's baseline
        if (impactY <= topY + 14) continue;

        // Check if piece path to pocket is blocked by any other piece
        const pockBlocked = isSegmentBlocked(
          piece.x, piece.y,
          pocket.x, pocket.y,
          [piece.id],
          piece.r * 1.6
        );
        if (pockBlocked) continue; // Skip blocked shots

        // Collect candidate baseline X positions (analytical zero-cut + grid)
        const candidates = [...baseRatios];

        // Analytical straight-line solver
        if (pockDirY > 0.05 && piece.y > topY) {
          const idealX = piece.x - pockDirX * ((piece.y - topY) / pockDirY);
          if (idealX >= minX && idealX <= maxX) {
            candidates.push((idealX - minX) / (maxX - minX));
          }
        }

        for (const ratio of candidates) {
          const testX = minX + ratio * (maxX - minX);

          // Check if striker position overlaps another piece on baseline
          let baselineBlocked = false;
          for (const p of active) {
            if (Math.hypot(p.x - testX, p.y - topY) < (Carrom.STRIKER_RADIUS + p.r + 2)) {
              baselineBlocked = true;
              break;
            }
          }
          if (baselineBlocked) continue;

          // Vector from striker to impact point
          const toImpX = impactX - testX;
          const toImpY = impactY - topY;
          const distToImp = Math.hypot(toImpX, toImpY);
          if (distToImp < 12) continue;

          const impDirX = toImpX / distToImp;
          const impDirY = toImpY / distToImp;

          // Cut angle alignment (dot product)
          const dot = impDirX * pockDirX + impDirY * pockDirY;
          if (dot < 0.48) continue; // Too sharp to pocket reliably

          // Check if striker trajectory to impact point is obstructed
          const impBlocked = isSegmentBlocked(
            testX, topY,
            impactX, impactY,
            [piece.id],
            Carrom.STRIKER_RADIUS + piece.r * 0.7
          );
          if (impBlocked) continue;

          // Advanced shot evaluation score
          let score = Math.pow(dot, 3) * 160; // Huge premium on straight shots
          score += (600 - distToPocket) * 0.20; // Closer to pocket = easier
          score += (600 - distToImp) * 0.12;    // Closer to striker = higher accuracy

          // Value bonuses
          if (piece.type === 'queen') score += 120;
          else if (Carrom.ruleMode === 'classic') {
            const isOpponent = piece.type === Carrom.playerColors[0];
            score += isOpponent ? -500 : 45;
          } else if (piece.type === 'white') score += 40;
          else score += 25;

          if (dot > 0.94) score += 70; // Direct sniper lock bonus

          if (score > bestScore) {
            bestScore = score;
            const totalTravel = distToImp + (distToPocket / Math.max(0.4, dot));
            // Power calibrated to overcome board friction and pocket the stone
            const power = Math.min(0.98, Math.max(0.65, 0.54 + (totalTravel / 720) * 0.44));

            bestShot = {
              baseX: Math.max(0, Math.min(1, ratio)),
              strikerX: testX,
              angle: Math.atan2(toImpY, toImpX),
              power: power,
              targetPiece: piece
            };
          }
        }
      }
    }

    // Smart fallback if no direct pocket shot is unblocked
    if (!bestShot) {
      // Find easiest accessible piece to scatter or push towards a pocket
      let fallbackTarget = active[0];
      let minDist = Infinity;
      for (const p of active) {
        if (p.y > topY + 25) {
          const d = Math.hypot(p.x - Carrom.V_SIZE / 2, p.y - topY);
          if (d < minDist) {
            minDist = d;
            fallbackTarget = p;
          }
        }
      }
      const dx = fallbackTarget.x - (Carrom.V_SIZE / 2);
      const dy = fallbackTarget.y - topY;
      bestShot = {
        baseX: 0.5,
        strikerX: Carrom.V_SIZE / 2,
        angle: Math.atan2(dy, dx),
        power: 0.82
      };
    }

    // AI Accuracy and Error Variance scaled strictly by Difficulty Level
    if (Carrom.level === 1) {
      // Easy (سهل): Noticeable aim variance (~16 degrees) & imperfect speed, easy for beginners
      bestShot.angle += (Math.random() - 0.5) * 0.28;
      bestShot.power *= (0.75 + Math.random() * 0.40);
    } else if (Carrom.level === 2) {
      // Medium (متوسط): Balanced aim (~3.5 degrees) and good power
      bestShot.angle += (Math.random() - 0.5) * 0.06;
      bestShot.power *= (0.92 + Math.random() * 0.14);
    } else {
      // Hard/Master (صعب): Laser accuracy (~0.7 degrees) and calibrated pocket power
      bestShot.angle += (Math.random() - 0.5) * 0.012;
      bestShot.power *= (0.98 + Math.random() * 0.04);
    }

    // Animate AI sliding striker to chosen baseline position
    Carrom.strikerBaseX = bestShot.baseX;
    Carrom.positionStrikerOnBaseline();
    const slider = document.getElementById('cr-striker-slider');
    if (slider) slider.value = Math.round(Carrom.strikerBaseX * 1000);

    // Show AI aim trajectory for 650ms, then strike!
    Carrom.isAiming = true;
    Carrom.aimAngle = bestShot.angle;
    Carrom.aimPower = bestShot.power;

    setTimeout(() => {
      Carrom.isAiming = false;
      Carrom.shootStriker(bestShot.angle, bestShot.power);
    }, 650);
  },

  /* ---------------- PHYSICS SIMULATION TICK ---------------- */
  updatePhysics() {
    const V = Carrom.V_SIZE;
    const minCoord = Carrom.BORDER_THICK;
    const maxCoord = V - Carrom.BORDER_THICK;

    const all = [Carrom.striker, ...Carrom.pieces];
    let stillMoving = false;

    // Ultra-precise sub-stepping (16 micro-steps per frame) for 100% precision on edge/glancing hits (Cut shots / الشطف)
    const SUB_STEPS = 16;
    const dt = 1 / SUB_STEPS;

    for (let step = 0; step < SUB_STEPS; step++) {
      // 1. Move bodies incrementally & Check Pockets / Cushions
      for (const b of all) {
        if (b.pocketed) {
          if (b.scale > 0.05 && step === 0) {
            b.scale = Math.max(0, b.scale - 0.14);
            b.alpha = Math.max(0, b.alpha - 0.14);
            if (b.pocketCenter) {
              b.x += (b.pocketCenter.x - b.x) * 0.25;
              b.y += (b.pocketCenter.y - b.y) * 0.25;
            }
            stillMoving = true;
          }
          continue;
        }

        const speed = Math.hypot(b.vx, b.vy);
        if (speed > 0.20) {
          stillMoving = true;
          b.x += b.vx * dt;
          b.y += b.vy * dt;

          // Check Pocketing: Enters pocket ONLY when more than half the piece has crossed the hole rim
          // (i.e. distance from pocket center to piece center is strictly within the pocket radius)
          for (const pocket of Carrom.pockets) {
            const d = Math.hypot(b.x - pocket.x, b.y - pocket.y);
            if (d <= pocket.r) {
              b.pocketed = true;
              b.pocketCenter = pocket;
              b.vx = 0;
              b.vy = 0;
              Carrom.onPiecePocketed(b);
              break;
            }
          }
          if (b.pocketed) continue;

          // Cushion Bounces (Wooden borders)
          // Applied outside the pocket cutout; if on the lip (d > pocket.r), it can rest right on the rim
          const inPocketCutout = Carrom.pockets.some(p => Math.hypot(b.x - p.x, b.y - p.y) <= p.r);
          if (!inPocketCutout) {
            const now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
            let bounced = false;

            // Left Cushion -> Normal points RIGHT (+vx)
            if (b.x - b.r < minCoord) {
              b.x = minCoord + b.r + 0.15;
              b.vx = Math.abs(b.vx) * Carrom.CUSHION_RESTITUTION;
              b.vy *= 0.96; // Tangential friction along wood border
              bounced = true;
            } else if (b.x + b.r > maxCoord) {
              // Right Cushion -> Normal points LEFT (-vx)
              b.x = maxCoord - b.r - 0.15;
              b.vx = -Math.abs(b.vx) * Carrom.CUSHION_RESTITUTION;
              b.vy *= 0.96;
              bounced = true;
            }

            // Top Cushion -> Normal points DOWN (+vy)
            if (b.y - b.r < minCoord) {
              b.y = minCoord + b.r + 0.15;
              b.vy = Math.abs(b.vy) * Carrom.CUSHION_RESTITUTION;
              b.vx *= 0.96;
              bounced = true;
            } else if (b.y + b.r > maxCoord) {
              // Bottom Cushion -> Normal points UP (-vy)
              b.y = maxCoord - b.r - 0.15;
              b.vy = -Math.abs(b.vy) * Carrom.CUSHION_RESTITUTION;
              b.vx *= 0.96;
              bounced = true;
            }

            // Clean sound with cooldown debounce per piece (prevents rattling / طقطقة مستمرة)
            if (bounced && speed > 0.8 && (!b.lastCushionSound || now - b.lastCushionSound > 110)) {
              b.lastCushionSound = now;
              if (typeof Snd !== 'undefined' && Snd.carromCushion) Snd.carromCushion();
            }
          }
        }
      }

      // 2. Circle-Circle Collisions (2D Elastic Impulse with mass-weighted separation)
      for (let i = 0; i < all.length; i++) {
        const b1 = all[i];
        if (b1.pocketed) continue;

        for (let j = i + 1; j < all.length; j++) {
          const b2 = all[j];
          if (b2.pocketed) continue;

          const dx = b2.x - b1.x;
          const dy = b2.y - b1.y;
          const dist = Math.hypot(dx, dy);
          const minDist = b1.r + b2.r;

          if (dist < minDist && dist > 0.0001) {
            // Exact Contact Normal
            const nx = dx / dist;
            const ny = dy / dist;

            // Separate overlapping circles strictly according to inverse mass (prevents striker deflection jitter)
            const overlap = minDist - dist;
            const totalMass = b1.mass + b2.mass;
            const mRatio1 = b2.mass / totalMass; // Striker yields proportionally less due to heavier mass
            const mRatio2 = b1.mass / totalMass;

            b1.x -= nx * overlap * mRatio1;
            b1.y -= ny * overlap * mRatio1;
            b2.x += nx * overlap * mRatio2;
            b2.y += ny * overlap * mRatio2;

            // Relative velocity along normal
            const rvx = b2.vx - b1.vx;
            const rvy = b2.vy - b1.vy;
            const velAlongNormal = rvx * nx + rvy * ny;

            if (velAlongNormal < 0) { // Approaching each other
              const b1IsStriker = (b1 === Carrom.striker);
              const b2IsStriker = (b2 === Carrom.striker);

              if (b1IsStriker || b2IsStriker) {
                // STRIKER <-> PIECE COLLISION
                // (Accurate momentum transfer, cut shots, and slight backward recoil to prevent pocket fouls)
                Carrom.strikerHasHitPiece = true;
                const striker = b1IsStriker ? b1 : b2;
                const piece = b1IsStriker ? b2 : b1;
                // Normal pointing strictly from striker towards piece:
                const snx = b1IsStriker ? nx : -nx;
                const sny = b1IsStriker ? ny : -ny;

                // Striker incoming velocity along normal towards piece
                const strikerVNorm = striker.vx * snx + striker.vy * sny;
                const pieceVNorm = piece.vx * snx + piece.vy * sny;

                // Striker tangential vector and velocity
                const stx = -sny;
                const sty = snx;
                const strikerVTan = striker.vx * stx + striker.vy * sty;

                if (strikerVNorm > 0) {
                  // Forward momentum transfer: The piece is propelled forward with high speed
                  const transferFactor = 1.05 + Carrom.RESTITUTION * 0.16;
                  const newPieceVNorm = Math.max(pieceVNorm, strikerVNorm * transferFactor);
                  piece.vx += (newPieceVNorm - pieceVNorm) * snx;
                  piece.vy += (newPieceVNorm - pieceVNorm) * sny;

                  // Striker Backward Recoil (ارتداد عكسي بسيط للمضرب يمنع دخوله الحفرة بعد القطعة)
                  const nearPocket = Carrom.pockets.some(p => Math.hypot(piece.x - p.x, piece.y - p.y) < 100);
                  const recoilRatio = nearPocket ? 0.16 : 0.09;
                  const recoilSpeed = -Math.max(0.65, strikerVNorm * recoilRatio);

                  // Set striker velocity: slight backward recoil along normal + preserved smooth tangential cut glide
                  const tanFriction = 0.94; // Realistic tangential contact friction for cut shots (الشطف)
                  striker.vx = recoilSpeed * snx + (strikerVTan * tanFriction) * stx;
                  striker.vy = recoilSpeed * sny + (strikerVTan * tanFriction) * sty;
                } else {
                  // Standard elastic rebound when moving away or glancing
                  const impulse = -(1 + Carrom.RESTITUTION) * velAlongNormal / (1 / b1.mass + 1 / b2.mass);
                  const ix = impulse * nx;
                  const iy = impulse * ny;
                  b1.vx -= ix / b1.mass;
                  b1.vy -= iy / b1.mass;
                  b2.vx += ix / b2.mass;
                  b2.vy += iy / b2.mass;
                }
              } else {
                // PIECE <-> PIECE COLLISION (Dense wood collision: direct hits, cut shots, glancing deflections)
                const impulse = -(1 + Carrom.RESTITUTION) * velAlongNormal / (1 / b1.mass + 1 / b2.mass);
                const ix = impulse * nx;
                const iy = impulse * ny;

                b1.vx -= ix / b1.mass;
                b1.vy -= iy / b1.mass;
                b2.vx += ix / b2.mass;
                b2.vy += iy / b2.mass;

                // Tangential impulse for realistic crisp cut / glancing shots (الشطف)
                const tx = -ny;
                const ty = nx;
                const velAlongTangent = rvx * tx + rvy * ty;
                const frictionMu = 0.14; // Accurate wood-on-wood sliding friction
                const maxTangentImpulse = Math.abs(impulse) * frictionMu;
                const tangentImpulse = Math.max(-maxTangentImpulse, Math.min(maxTangentImpulse, -velAlongTangent / (1 / b1.mass + 1 / b2.mass)));
                const itx = tangentImpulse * tx;
                const ity = tangentImpulse * ty;

                b1.vx -= itx / b1.mass;
                b1.vy -= ity / b1.mass;
                b2.vx += itx / b2.mass;
                b2.vy += ity / b2.mass;
              }

              const impactVel = Math.abs(velAlongNormal);
              if (impactVel > 0.5 && step === 0 && typeof Snd !== 'undefined' && Snd.carromHit) {
                Snd.carromHit(impactVel);
              }
            }
          }
        }
      }
    }

    // 3. Apply authentic wooden carrom board surface friction once per animation frame
    for (const b of all) {
      if (b.pocketed) continue;
      const speed = Math.hypot(b.vx, b.vy);
      if (speed > 0.22) {
        // Crisp, natural wood deceleration: pieces slide decisively and settle promptly without prolonged drifting
        const isStriker = (b === Carrom.striker);
        const frictionFactor = isStriker ? 0.958 : 0.950;
        const kineticFriction = isStriker ? 0.22 : 0.28;
        const newSpeed = Math.max(0, speed * frictionFactor - kineticFriction);
        if (newSpeed > 0.22) {
          const ratio = newSpeed / speed;
          b.vx *= ratio;
          b.vy *= ratio;
        } else {
          b.vx = 0;
          b.vy = 0;
        }
      } else {
        b.vx = 0;
        b.vy = 0;
      }
    }

    // 4. Check Turn Completion (All bodies fully settled)
    if (Carrom.isSimulating && !stillMoving) {
      Carrom.onTurnFinished();
    }
  },

  onPiecePocketed(piece) {
    if (typeof Snd !== 'undefined' && Snd.carromPocket) {
      Snd.carromPocket();
    }
    // Record pocketed pieces during this turn's physics simulation
    Carrom.turnPocketedList.push(piece);
  },

  returnPieceToBoard(piece) {
    piece.pocketed = false;
    piece.scale = 1;
    piece.alpha = 1;
    piece.vx = 0;
    piece.vy = 0;
    const mid = Carrom.V_SIZE / 2;
    // Find free spot in/around center circle
    const angles = [0, Math.PI / 2, Math.PI, Math.PI * 1.5, Math.PI / 4, Math.PI * 0.75, Math.PI * 1.25, Math.PI * 1.75];
    let placed = false;
    for (let r = 0; r <= 95; r += 20) {
      for (const a of angles) {
        const tx = mid + Math.cos(a) * r;
        const ty = mid + Math.sin(a) * r;
        const collides = Carrom.pieces.some(p => !p.pocketed && p !== piece && Math.hypot(p.x - tx, p.y - ty) < (p.r + piece.r + 2));
        if (!collides) {
          piece.x = tx;
          piece.y = ty;
          placed = true;
          break;
        }
      }
      if (placed) break;
    }
    if (!placed) {
      piece.x = mid;
      piece.y = mid;
    }
  },

  onTurnFinished() {
    Carrom.isSimulating = false;
    const playerIdx = Carrom.turn;
    const pocketedThisTurn = [...Carrom.turnPocketedList];
    Carrom.turnPocketedList = [];

    const strikerPocketed = pocketedThisTurn.some(p => p.type === 'striker');
    const queenPocketed = pocketedThisTurn.some(p => p.type === 'queen');
    const queenPiece = Carrom.pieces.find(p => p.type === 'queen');

    let earnedBonus = false;

    if (Carrom.ruleMode === 'classic') {
      const myColor = Carrom.playerColors[playerIdx];
      const oppColor = Carrom.playerColors[1 - playerIdx];

      const myPocketedPieces = pocketedThisTurn.filter(p => p.type === myColor);
      const oppPocketedPieces = pocketedThisTurn.filter(p => p.type === oppColor);

      // 1. Queen Cover Rule Handling (قاعدة تغطية الملكة)
      if (queenPocketed) {
        if (myPocketedPieces.length > 0 && !strikerPocketed) {
          // Covered immediately on the same strike!
          Carrom.queenCovered = true;
          Carrom.queenPocketedBy = playerIdx;
          Carrom.queenPendingPlayer = -1;
          earnedBonus = true;
        } else {
          // Queen pending cover: shooter gets an extra turn to cover it
          Carrom.queenPendingPlayer = playerIdx;
          Carrom.queenCovered = false;
          Carrom.queenPocketedBy = -1;
          earnedBonus = true;
        }
      } else if (Carrom.queenPendingPlayer === playerIdx) {
        // Player was on their bonus turn attempting to cover the Queen
        if (myPocketedPieces.length > 0 && !strikerPocketed) {
          // Successfully covered!
          Carrom.queenCovered = true;
          Carrom.queenPocketedBy = playerIdx;
          Carrom.queenPendingPlayer = -1;
          earnedBonus = true;
        } else {
          // Failed to cover: Queen returns to center circle!
          if (queenPiece) Carrom.returnPieceToBoard(queenPiece);
          Carrom.queenPendingPlayer = -1;
          Carrom.queenCovered = false;
          Carrom.queenPocketedBy = -1;
          earnedBonus = false;
        }
      } else if (myPocketedPieces.length > 0) {
        earnedBonus = true;
      }

      // 2. Opponent piece pocketed:
      // "اذا ادخل اللاعب الاخر حجر خصمة الاخيرة ولم تدخل الحمراء بعد ترجع الحجر الى اللوح اذا كانت قد دخلت"
      if (oppPocketedPieces.length > 0) {
        const oppRemaining = Carrom.pieces.filter(p => !p.pocketed && p.type === oppColor).length;
        if (oppRemaining === 0 && !Carrom.queenCovered) {
          const returnPiece = oppPocketedPieces[oppPocketedPieces.length - 1];
          Carrom.returnPieceToBoard(returnPiece);
        }
      }

      // 3. Queen Rule: All pieces pocketed before Queen is covered -> FOUL!
      // "ملاحظة اذا ادخل جميع احجارة قبل الحمراء يجب ان يحتسب خطأ وترجع اخر حجر دخلها وحجر اخرى الى جانبها"
      const myRemaining = Carrom.pieces.filter(p => !p.pocketed && p.type === myColor).length;
      if (myRemaining === 0 && !Carrom.queenCovered) {
        earnedBonus = false;
        if (Carrom.queenPendingPlayer !== -1) {
          if (queenPiece) Carrom.returnPieceToBoard(queenPiece);
          Carrom.queenPendingPlayer = -1;
        }
        // Return last pocketed piece
        if (myPocketedPieces.length > 0) {
          Carrom.returnPieceToBoard(myPocketedPieces[myPocketedPieces.length - 1]);
        }
        // Return another piece of myColor alongside it (2 pieces total returned)
        const otherPocketed = Carrom.pieces.filter(p => p.pocketed && p.type === myColor);
        if (otherPocketed.length > 0) {
          Carrom.returnPieceToBoard(otherPocketed[0]);
        }
      }

      // 4. Striker Pocketed (Scratch / Foul)
      if (strikerPocketed) {
        earnedBonus = false;
        // If queen was pocketed alongside striker, or was pending, return Queen to center
        if (queenPocketed || Carrom.queenPendingPlayer !== -1) {
          if (queenPiece) Carrom.returnPieceToBoard(queenPiece);
          Carrom.queenPendingPlayer = -1;
          Carrom.queenPocketedBy = -1;
          Carrom.queenCovered = false;
        }
        // Return 1 pocketed piece of player to center circle if available
        const myPocketedOnes = Carrom.pieces.filter(p => p.pocketed && p.type === myColor);
        if (myPocketedOnes.length > 0) {
          Carrom.returnPieceToBoard(myPocketedOnes[0]);
        }
      }

      // 5. Check Victory Condition in Classic Mode
      const p1Rem = Carrom.pieces.filter(p => !p.pocketed && p.type === Carrom.playerColors[0]).length;
      const p2Rem = Carrom.pieces.filter(p => !p.pocketed && p.type === Carrom.playerColors[1]).length;

      if (Carrom.queenCovered) {
        if (p1Rem === 0) {
          Carrom.onGameOver(0);
          return;
        }
        if (p2Rem === 0) {
          Carrom.onGameOver(1);
          return;
        }
      }

      Carrom.bonusTurn = earnedBonus;

    } else {
      // Points Mode (تجميع نقاط)
      // "الحجر الحمراء يجب ان تضهر تحت بروفايل الشخص الذي ادخلها بجانب عدد الاحجار التي ادخل ويجب ان لا تضهر وان لا تحتسب له الا اذا ادخل بعدها حجر اخرى من احجارة اذا كان الوضع كلاسيكي او اي حجر اذا كان الوضع نقاط"
      const normalPocketed = pocketedThisTurn.filter(p => p.type === 'white' || p.type === 'black');

      for (const p of normalPocketed) {
        Carrom.scores[playerIdx] += (p.type === 'white' ? 10 : 5);
        earnedBonus = true;
      }

      // Queen Handling in Points Mode:
      if (queenPocketed) {
        if (normalPocketed.length > 0 && !strikerPocketed) {
          // Covered immediately on same shot!
          Carrom.queenCovered = true;
          Carrom.queenPocketedBy = playerIdx;
          Carrom.queenPendingPlayer = -1;
          Carrom.scores[playerIdx] += 30;
          earnedBonus = true;
        } else {
          // Pending cover: bonus turn to pocket ANY piece next
          Carrom.queenPendingPlayer = playerIdx;
          Carrom.queenCovered = false;
          Carrom.queenPocketedBy = -1;
          earnedBonus = true;
        }
      } else if (Carrom.queenPendingPlayer === playerIdx) {
        if (normalPocketed.length > 0 && !strikerPocketed) {
          // Successfully covered!
          Carrom.queenCovered = true;
          Carrom.queenPocketedBy = playerIdx;
          Carrom.queenPendingPlayer = -1;
          Carrom.scores[playerIdx] += 30;
          earnedBonus = true;
        } else {
          // Failed to cover: return Queen to center circle!
          if (queenPiece) Carrom.returnPieceToBoard(queenPiece);
          Carrom.queenPendingPlayer = -1;
          Carrom.queenCovered = false;
          Carrom.queenPocketedBy = -1;
          if (normalPocketed.length === 0) earnedBonus = false;
        }
      }

      if (strikerPocketed) {
        Carrom.scores[playerIdx] = Math.max(0, Carrom.scores[playerIdx] - 5);
        if (queenPocketed || Carrom.queenPendingPlayer !== -1) {
          if (queenPiece) Carrom.returnPieceToBoard(queenPiece);
          Carrom.queenPendingPlayer = -1;
          Carrom.queenPocketedBy = -1;
          Carrom.queenCovered = false;
        }
        earnedBonus = false;
      }

      Carrom.bonusTurn = earnedBonus;

      // Victory Condition: All pieces on board pocketed
      const activePieces = Carrom.pieces.filter(p => !p.pocketed);
      if (activePieces.length === 0) {
        let winnerIdx = -1; // -1: Tie / تعادل
        if (Carrom.scores[0] > Carrom.scores[1]) {
          winnerIdx = 0;
        } else if (Carrom.scores[1] > Carrom.scores[0]) {
          winnerIdx = 1;
        } else {
          winnerIdx = -1; // Tie
        }
        Carrom.onGameOver(winnerIdx);
        return;
      }
    }

    // Switch turn if no bonus turn earned
    if (!Carrom.bonusTurn) {
      Carrom.turn = Carrom.mode === 'solo' ? 0 : 1 - Carrom.turn;
    }

    Carrom.updateHUD();
    Carrom.resetStriker();
  },

  onGameOver(winnerIdx) {
    Carrom.gameOver = true;
    Carrom.stopLoop();
    if (typeof Snd !== 'undefined' && Snd.win) Snd.win();

    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const isTie = winnerIdx === -1;

    if (Carrom.mode === 'wifi') {
      const isWin = (winnerIdx === Carrom.myPlayerIndex);
      const isDraw = isTie;
      const wName = isDraw ? '' : (isWin ? (typeof WiFi !== 'undefined' ? WiFi.myName : 'أنت') : ((typeof WiFi !== 'undefined' && WiFi.players.find(p => p.playerIndex !== WiFi.myPlayerIndex)) || {}).name || 'الخصم');
      if (typeof WiFi !== 'undefined' && WiFi.showMultiplayerGameOver) {
        WiFi.showMultiplayerGameOver({
          isWinner: isWin,
          isDraw: isDraw,
          winnerName: wName,
          scoreText: (isAr ? 'حسم كل أقراص الخصم والملكة!' : 'Pocketed all target carrom men!'),
          gameKey: 'carrom'
        });
        return;
      }
    }

    let winnerName = '';

    if (isTie) {
      winnerName = isAr ? 'مباراة متعادلة!' : 'Match Draw!';
    } else {
      winnerName = winnerIdx === 0
        ? ((typeof App !== 'undefined' && App.names && App.names[0]) ? App.names[0] : (isAr ? 'أنت' : 'Player 1'))
        : (Carrom.mode === 'ai' ? (isAr ? 'مجيب' : 'Mujib AI') : ((typeof App !== 'undefined' && App.names && App.names[1]) ? App.names[1] : (isAr ? 'اللاعب 2' : 'Player 2')));
    }

    const ov = document.getElementById('win-overlay');
    if (!ov) return;

    ov.innerHTML = `
      <div class="win-card carrom-win-card">
        <div class="carrom-win-trophy">${isTie ? '🤝' : '👑'}</div>
        <h2 class="carrom-win-title">${isTie ? (isAr ? 'تعادل بين اللاعبين' : 'Draw Match') : (isAr ? 'مبروك الفوز!' : 'Victory!')}</h2>
        ${!isTie ? `
          <div class="carrom-win-winner-box">
            <span class="winner-crown">🏆</span>
            <span class="winner-name">${winnerName}</span>
          </div>
        ` : `
          <div class="carrom-win-winner-box tie-box">
            <span class="winner-name">${winnerName}</span>
          </div>
        `}
        <div class="win-actions-row carrom-win-actions">
          <button class="win-btn-play cr-win-btn-play" id="btn-cr-play-again"><span class="btn-icon">🔄</span> <span>${isAr ? 'لعبة جديدة' : 'Play Again'}</span></button>
          <button class="win-btn-home cr-win-btn-home" id="btn-cr-back-home"><span class="btn-icon">🏠</span> <span>${isAr ? 'خروج' : 'Home'}</span></button>
        </div>
      </div>
    `;

    ov.classList.add('show');
    ov.querySelector('#btn-cr-play-again').onclick = () => {
      ov.classList.remove('show');
      Carrom.openSetup();
    };
    ov.querySelector('#btn-cr-back-home').onclick = () => {
      ov.classList.remove('show');
      if (typeof switchScreen === 'function') switchScreen('home');
      if (typeof App !== 'undefined') App.buildHome();
    };
  },

  updateHUD() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const turnBadge = document.getElementById('cr-turn-badge');
    const p1Card = document.getElementById('cr-p1-card');
    const p2Card = document.getElementById('cr-p2-card');
    const p1Count = document.getElementById('cr-p1-count');
    const p2Count = document.getElementById('cr-p2-count');

    // Update active turn card
    if (Carrom.turn === 0) {
      if (p1Card) p1Card.classList.add('active');
      if (p2Card) p2Card.classList.remove('active');
      if (turnBadge) {
        const label = Carrom.mode === 'local' ? (isAr ? 'اللاعب 1' : 'Player 1') : (isAr ? 'دورك' : 'Your Turn');
        turnBadge.innerHTML = `<span class="turn-dot p1-dot"></span><span class="turn-label">${label}</span>`;
      }
    } else {
      if (p2Card) p2Card.classList.add('active');
      if (p1Card) p1Card.classList.remove('active');
      if (turnBadge) {
        const label = Carrom.mode === 'ai' ? (isAr ? 'مجيب' : 'Mujib') : (isAr ? 'اللاعب 2' : 'Player 2');
        turnBadge.innerHTML = `<span class="turn-dot p2-dot"></span><span class="turn-label">${label}</span>`;
      }
    }

    // Update counters / scores (تصاعدي: 0 to 9 in classic mode)
    if (Carrom.ruleMode === 'classic') {
      const p1Rem = Carrom.pieces.filter(p => !p.pocketed && p.type === Carrom.playerColors[0]).length;
      const p2Rem = Carrom.pieces.filter(p => !p.pocketed && p.type === Carrom.playerColors[1]).length;
      if (p1Count) p1Count.textContent = 9 - p1Rem;
      if (p2Count) p2Count.textContent = 9 - p2Rem;
    } else {
      if (p1Count) p1Count.textContent = Carrom.scores[0];
      if (p2Count) p2Count.textContent = Carrom.scores[1];
    }

    // Update Red Queen indicator next to piece count under profile of player who COVERED it
    const p1Queen = document.getElementById('cr-p1-queen');
    const p2Queen = document.getElementById('cr-p2-queen');
    const p1HasQueen = Carrom.queenCovered && Carrom.queenPocketedBy === 0;
    const p2HasQueen = Carrom.queenCovered && Carrom.queenPocketedBy === 1;

    if (p1Queen) {
      p1Queen.style.display = p1HasQueen ? 'inline-block' : 'none';
      p1Queen.classList.toggle('hidden', !p1HasQueen);
    }
    if (p2Queen) {
      p2Queen.style.display = p2HasQueen ? 'inline-block' : 'none';
      p2Queen.classList.toggle('hidden', !p2HasQueen);
    }
  },

  showBanner(msg) {
    // Suppressed as per user request to keep gameplay clean
  },

  /* ---------------- RENDERING LOOP ---------------- */
  startLoop() {
    Carrom.stopLoop();
    const frame = () => {
      Carrom.updatePhysics();
      Carrom.drawBoard();
      Carrom.animId = requestAnimationFrame(frame);
    };
    Carrom.animId = requestAnimationFrame(frame);
  },

  stopLoop() {
    if (Carrom.animId) {
      cancelAnimationFrame(Carrom.animId);
      Carrom.animId = null;
    }
  },

  drawBoard() {
    const c = Carrom.canvas;
    const ctx = Carrom.ctx;
    if (!c || !ctx) return;

    const V = Carrom.V_SIZE;
    const mid = V / 2;
    const B = Carrom.BORDER_THICK; // 14px ultra-slim frame
    const scale = (c.width && c.width > 0) ? (c.width / V) : 1;

    ctx.save();
    ctx.scale(scale, scale);
    ctx.clearRect(0, 0, V, V);

    // Rounded Board Outer Frame (زوايا الإطار دائرية)
    ctx.beginPath();
    Carrom.roundRect(ctx, 0, 0, V, V, 34);
    ctx.clip();

    // 1. Ultra-Slim Dark Glassy Lacquered Rosewood / Ebony Solid Frame (اطار اللوح سمكه صغير جداً وخشب غامق زجاجي)
    // Top Rail
    const gradTop = ctx.createLinearGradient(0, 0, 0, B);
    gradTop.addColorStop(0, '#120502');
    gradTop.addColorStop(0.3, '#331006');
    gradTop.addColorStop(0.6, '#4f1a0a');
    gradTop.addColorStop(1, '#0c0301');
    ctx.fillStyle = gradTop;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(V, 0); ctx.lineTo(V - B, B); ctx.lineTo(B, B);
    ctx.closePath();
    ctx.fill();

    // Bottom Rail
    const gradBot = ctx.createLinearGradient(0, V - B, 0, V);
    gradBot.addColorStop(0, '#0c0301');
    gradBot.addColorStop(0.4, '#4f1a0a');
    gradBot.addColorStop(0.7, '#331006');
    gradBot.addColorStop(1, '#120502');
    ctx.fillStyle = gradBot;
    ctx.beginPath();
    ctx.moveTo(0, V); ctx.lineTo(V, V); ctx.lineTo(V - B, V - B); ctx.lineTo(B, V - B);
    ctx.closePath();
    ctx.fill();

    // Left Rail
    const gradLeft = ctx.createLinearGradient(0, 0, B, 0);
    gradLeft.addColorStop(0, '#120502');
    gradLeft.addColorStop(0.3, '#331006');
    gradLeft.addColorStop(0.6, '#4f1a0a');
    gradLeft.addColorStop(1, '#0c0301');
    ctx.fillStyle = gradLeft;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(B, B); ctx.lineTo(B, V - B); ctx.lineTo(0, V);
    ctx.closePath();
    ctx.fill();

    // Right Rail
    const gradRight = ctx.createLinearGradient(V - B, 0, V, 0);
    gradRight.addColorStop(0, '#0c0301');
    gradRight.addColorStop(0.4, '#4f1a0a');
    gradRight.addColorStop(0.7, '#331006');
    gradRight.addColorStop(1, '#120502');
    ctx.fillStyle = gradRight;
    ctx.beginPath();
    ctx.moveTo(V, 0); ctx.lineTo(V, V); ctx.lineTo(V - B, V - B); ctx.lineTo(V - B, B);
    ctx.closePath();
    ctx.fill();

    // Fine specular sheen along slim frame
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 0.8;
    ctx.strokeRect(0.5, 0.5, V - 1, V - 1);
    ctx.restore();

    // 45° Miter Seam Lines at Corners
    ctx.strokeStyle = 'rgba(0, 0, 0, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(B, B);
    ctx.moveTo(V, 0); ctx.lineTo(V - B, B);
    ctx.moveTo(V, V); ctx.lineTo(V - B, V - B);
    ctx.moveTo(0, V); ctx.lineTo(B, V - B);
    ctx.stroke();

    // Circular Golden Corner Casings (إطارات ذهبية دائرية فاخرة على الزوايا)
    // "الاطارات الذهبية التي على الزوايا اجعلها دائرية"
    const drawCircularCornerCasing = (cx, cy, startAng, endAng) => {
      ctx.save();
      const radius = 54; // إطار ذهبي دائري فاخر

      // Main Circular Plate
      const cGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, radius);
      cGrad.addColorStop(0, '#fef08a');
      cGrad.addColorStop(0.25, '#f59e0b');
      cGrad.addColorStop(0.65, '#b45309');
      cGrad.addColorStop(1, '#78350f');

      ctx.fillStyle = cGrad;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, radius, startAng, endAng);
      ctx.closePath();
      ctx.fill();

      // Outer Gleaming Gold Curved Rim
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAng, endAng);
      ctx.stroke();

      // Middle Concentric Filigree Gold Ring
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.70, startAng, endAng);
      ctx.stroke();

      // Inner Concentric Accent Ring
      ctx.strokeStyle = 'rgba(217, 119, 6, 0.7)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(cx, cy, radius * 0.42, startAng, endAng);
      ctx.stroke();

      // Golden Circular Rivets along the curved rim
      const numRivets = 5;
      for (let i = 0; i < numRivets; i++) {
        const ang = startAng + (endAng - startAng) * (i + 0.5) / numRivets;
        const rx = cx + Math.cos(ang) * (radius * 0.70);
        const ry = cy + Math.sin(ang) * (radius * 0.70);
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(rx, ry, 2.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#78350f';
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      ctx.restore();
    };

    drawCircularCornerCasing(0, 0, 0, Math.PI * 0.5);
    drawCircularCornerCasing(V, 0, Math.PI * 0.5, Math.PI);
    drawCircularCornerCasing(V, V, Math.PI, Math.PI * 1.5);
    drawCircularCornerCasing(0, V, Math.PI * 1.5, Math.PI * 2);

    // 2. Playing Surface: Authentic Polished Tournament Wood with subtle warm brown undertones
    // "لون اللوح اجعله يميل قليلا جدا للبني"
    const innerSize = V - B * 2;
    const bedGrad = ctx.createRadialGradient(mid, mid, 35, mid, mid, V * 0.72);
    bedGrad.addColorStop(0, '#c8a680');    // Heartwood: Warm golden-brown tournament wood
    bedGrad.addColorStop(0.52, '#b38d62');  // Mid: Rich warm amber teak brown
    bedGrad.addColorStop(1, '#9b7346');    // Outer edge: Polished antique walnut brown

    ctx.fillStyle = bedGrad;
    ctx.fillRect(B, B, innerSize, innerSize);

    // Subtle Turned Concentric Wood Grain Rings
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 215, 175, 0.038)';
    ctx.lineWidth = 1.2;
    for (let r = 45; r < V * 0.65; r += 28) {
      ctx.beginPath();
      ctx.ellipse(mid, mid, r, r * 0.95, 0.25, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();

    // Polished Glass-Lacquer Diagonal Surface Sheen
    ctx.save();
    const sheenGrad = ctx.createLinearGradient(B, B, V - B, V - B);
    sheenGrad.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    sheenGrad.addColorStop(0.35, 'rgba(255, 255, 255, 0.03)');
    sheenGrad.addColorStop(0.65, 'rgba(0, 0, 0, 0.02)');
    sheenGrad.addColorStop(1, 'rgba(255, 255, 255, 0.06)');
    ctx.fillStyle = sheenGrad;
    ctx.fillRect(B, B, innerSize, innerSize);
    ctx.restore();

    // Inner Cushion Rubber Border (Clean & Sharp Dark Rosewood)
    ctx.save();
    ctx.strokeStyle = '#180702';
    ctx.lineWidth = 2.0;
    ctx.strokeRect(B, B, innerSize, innerSize);
    ctx.restore();

    // 3. Four Corner Pockets (Deep Realistic Tournament Pockets with Brass Rim and Net Mesh)
    for (const p of Carrom.pockets) {
      ctx.save();
      // Outer Gleaming Brass / Gold Pocket Bezel Rim
      const rimGrad = ctx.createLinearGradient(p.x - p.r, p.y - p.r, p.x + p.r, p.y + p.r);
      rimGrad.addColorStop(0, '#fef08a');
      rimGrad.addColorStop(0.4, '#d97706');
      rimGrad.addColorStop(0.8, '#78350f');
      rimGrad.addColorStop(1, '#fde047');
      ctx.strokeStyle = rimGrad;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r + 1.2, 0, Math.PI * 2);
      ctx.stroke();

      // Deep Cavity Well
      const pGrad = ctx.createRadialGradient(p.x - 4, p.y - 4, 3, p.x, p.y, p.r);
      pGrad.addColorStop(0, '#292524');
      pGrad.addColorStop(0.45, '#141110');
      pGrad.addColorStop(0.85, '#050404');
      pGrad.addColorStop(1, '#000000');
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();

      // Woven Tournament Pocket Net Texture
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      for (let offset = -p.r + 6; offset <= p.r - 6; offset += 7) {
        const chord = Math.sqrt(Math.max(0, p.r * p.r - offset * offset)) * 0.85;
        ctx.moveTo(p.x + offset, p.y - chord);
        ctx.lineTo(p.x + offset, p.y + chord);
        ctx.moveTo(p.x - chord, p.y + offset);
        ctx.lineTo(p.x + chord, p.y + offset);
      }
      ctx.stroke();

      // Inner Cavity Drop Shadow
      ctx.strokeStyle = 'rgba(0, 0, 0, 0.85)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r - 0.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // 4. Board Graphics: Baselines, Arrows, and Center Star
    Carrom.drawBoardMarkings(ctx, V, mid);

    // 5. Draw Carrom Men
    for (const piece of Carrom.pieces) {
      if (piece.pocketed && piece.scale <= 0.05) continue;
      Carrom.drawPiece(ctx, piece);
    }

    // 6. Draw Striker
    if (!Carrom.striker.pocketed || Carrom.striker.scale > 0.05) {
      Carrom.drawStriker(ctx, Carrom.striker);
    }

    // 7. Aim Guide (High-Precision Trajectory & Glancing Deflection)
    if (Carrom.isAiming && !Carrom.isSimulating) {
      Carrom.drawAimGuide(ctx);
    }

    ctx.restore();
  },

  drawBoardMarkings(ctx, V, mid) {
    ctx.save();

    // Clear, distinct high-contrast markings for lighter natural wood bed
    // "والنقاط الحمراء التي عليه اجعلها غامقة اكثر ووضح الخطوط التي على اللوح"
    const lineCol = '#1a0d05';
    const accentLine = 'rgba(180, 83, 9, 0.45)';
    const fillDarkRed = '#5a060d'; // دوائر حمراء غامقة ملكية فخمة
    const darkRedHighlight = '#780a13';
    const darkRedBorder = '#2b0205';

    // 1. Center 8-Point Compass Rose Star (مخطط أوسع يلائم حجم الكيرم)
    // "وكذلك وسع المخطط قليلا الذي بالوسط ليلائم حجم الكيرم"
    const rLong = 108;
    const rShort = 82;
    const rCore = 24;
    const rOuterCirc = 108;

    // Crisp high-contrast outer ring
    ctx.strokeStyle = accentLine;
    ctx.lineWidth = 3.8;
    ctx.beginPath();
    ctx.arc(mid, mid, rOuterCirc, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = lineCol;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(mid, mid, rOuterCirc, 0, Math.PI * 2);
    ctx.stroke();

    // 8 Faceted points with warm split caramel shading
    for (let i = 0; i < 8; i++) {
      const isCardinal = i % 2 === 0;
      const ang = (i * Math.PI) / 4;
      const rTip = isCardinal ? rLong : rShort;
      const tipX = mid + Math.cos(ang) * rTip;
      const tipY = mid + Math.sin(ang) * rTip;

      const wSpan = Math.PI / 8;
      const baseLX = mid + Math.cos(ang - wSpan) * rCore;
      const baseLY = mid + Math.sin(ang - wSpan) * rCore;
      const baseRX = mid + Math.cos(ang + wSpan) * rCore;
      const baseRY = mid + Math.sin(ang + wSpan) * rCore;
      const coreTipX = mid + Math.cos(ang) * rCore;
      const coreTipY = mid + Math.sin(ang) * rCore;

      // Left facet
      ctx.fillStyle = '#b45309';
      ctx.beginPath();
      ctx.moveTo(coreTipX, coreTipY);
      ctx.lineTo(baseLX, baseLY);
      ctx.lineTo(tipX, tipY);
      ctx.closePath();
      ctx.fill();

      // Right facet
      ctx.fillStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(coreTipX, coreTipY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(baseRX, baseRY);
      ctx.closePath();
      ctx.fill();

      // Sharp crisp outline
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(baseLX, baseLY);
      ctx.lineTo(tipX, tipY);
      ctx.lineTo(baseRX, baseRY);
      ctx.stroke();
    }

    // Center Dark Red Core Disc (دائرة مركزية أكبر وحمراء غامقة)
    // "ووسع حجم الدوائر قليلا"
    const centerGrad = ctx.createRadialGradient(mid - 3, mid - 3, 2, mid, mid, rCore);
    centerGrad.addColorStop(0, darkRedHighlight);
    centerGrad.addColorStop(1, fillDarkRed);
    ctx.fillStyle = centerGrad;
    ctx.beginPath();
    ctx.arc(mid, mid, rCore, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = darkRedBorder;
    ctx.lineWidth = 2.4;
    ctx.stroke();

    // 2. Baselines on 4 sides (إرجاع الخطوط للخلف قليلاً وزيادة طولها لتتلامس الدوائر بالسهم)
    // "ارجع الخطوط مع النقاط للخلف قليلا جدا وزد من طول الخطوط لكي تتقارب النقاط التي بالقرب من الزوايا وتتلامس حوافها بالسهم الذي باتجاه الحفرة"
    const minX = 149, maxX = V - 149;
    const yBot = V - 118, yTop = 118;
    const xLeft = 118, xRight = V - 118;

    const drawSideBaseline = (x1, y1, x2, y2, isVert) => {
      const circleRadius = 21.0; // دوائر أكبر وحمراء غامقة
      const gap = circleRadius;

      // Subtle underglow for crisp visibility
      ctx.strokeStyle = accentLine;
      ctx.lineWidth = 4.0;
      ctx.beginPath();
      if (!isVert) {
        ctx.moveTo(x1, y1 - gap); ctx.lineTo(x2, y2 - gap);
        ctx.moveTo(x1, y1 + gap); ctx.lineTo(x2, y2 + gap);
      } else {
        ctx.moveTo(x1 - gap, y1); ctx.lineTo(x2 - gap, y2);
        ctx.moveTo(x1 + gap, y1); ctx.lineTo(x2 + gap, y2);
      }
      ctx.stroke();

      // Two parallel crisp main lines
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      if (!isVert) {
        ctx.moveTo(x1, y1 - gap); ctx.lineTo(x2, y2 - gap);
        ctx.moveTo(x1, y1 + gap); ctx.lineTo(x2, y2 + gap);
      } else {
        ctx.moveTo(x1 - gap, y1); ctx.lineTo(x2 - gap, y2);
        ctx.moveTo(x1 + gap, y1); ctx.lineTo(x2 + gap, y2);
      }
      ctx.stroke();

      // Terminal Circles: Solid Dark Red (حمراء غامقة فخمة)
      const drawTerminalCircle = (cx, cy) => {
        const cGrad = ctx.createRadialGradient(cx - 3, cy - 3, 2, cx, cy, circleRadius);
        cGrad.addColorStop(0, darkRedHighlight);
        cGrad.addColorStop(1, fillDarkRed);

        ctx.fillStyle = cGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, circleRadius, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = darkRedBorder;
        ctx.lineWidth = 2.2;
        ctx.stroke();

        // Inner concentric ring
        ctx.strokeStyle = 'rgba(255, 228, 230, 0.75)';
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, 10.5, 0, Math.PI * 2);
        ctx.stroke();

        // Center tiny pip
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
        ctx.fill();
      };

      drawTerminalCircle(x1, y1);
      drawTerminalCircle(x2, y2);
    };

    drawSideBaseline(minX, yBot, maxX, yBot, false);
    drawSideBaseline(minX, yTop, maxX, yTop, false);
    drawSideBaseline(xLeft, minX, xLeft, maxX, true);
    drawSideBaseline(xRight, minX, xRight, maxX, true);

    // 3. Diagonal Straight Corner Arrows pointing to pockets (يمر السهم بوضوح بين الدائرتين غير المتلامستين)
    const drawPocketArrow = (fromX, fromY, toX, toY) => {
      ctx.strokeStyle = accentLine;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(fromX, fromY);
      ctx.lineTo(toX, toY);
      ctx.stroke();

      const ang = Math.atan2(toY - fromY, toX - fromX);
      const hl = 13;
      ctx.fillStyle = lineCol;
      ctx.beginPath();
      ctx.moveTo(toX, toY);
      ctx.lineTo(toX - Math.cos(ang - Math.PI / 6) * hl, toY - Math.sin(ang - Math.PI / 6) * hl);
      ctx.lineTo(toX - Math.cos(ang + Math.PI / 6) * hl, toY - Math.sin(ang + Math.PI / 6) * hl);
      ctx.closePath();
      ctx.fill();
    };

    drawPocketArrow(150, 150, 60, 60);
    drawPocketArrow(V - 150, 150, V - 60, 60);
    drawPocketArrow(150, V - 150, 60, V - 60);
    drawPocketArrow(V - 150, V - 150, V - 60, V - 60);

    // 4. Traditional Curved Foul / Penalty Arcs
    const drawFoulArc = (cx, cy, startAngle, endAngle) => {
      const arcR = 26;
      ctx.strokeStyle = lineCol;
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.arc(cx, cy, arcR, startAngle, endAngle);
      ctx.stroke();

      const endX = cx + Math.cos(endAngle) * arcR;
      const endY = cy + Math.sin(endAngle) * arcR;
      const tangentAng = endAngle + Math.PI / 2;
      const hl = 9;
      ctx.fillStyle = lineCol;
      ctx.beginPath();
      ctx.moveTo(endX, endY);
      ctx.lineTo(endX - Math.cos(tangentAng - Math.PI / 5) * hl, endY - Math.sin(tangentAng - Math.PI / 5) * hl);
      ctx.lineTo(endX - Math.cos(tangentAng + Math.PI / 5) * hl, endY - Math.sin(tangentAng + Math.PI / 5) * hl);
      ctx.closePath();
      ctx.fill();

      // Dark red center accent dot
      ctx.fillStyle = fillDarkRed;
      ctx.beginPath();
      ctx.arc(cx, cy, 3.2, 0, Math.PI * 2);
      ctx.fill();
    };

    drawFoulArc(198, 198, 0.4 * Math.PI, 1.8 * Math.PI);
    drawFoulArc(V - 198, 198, 1.2 * Math.PI, 2.6 * Math.PI);
    drawFoulArc(198, V - 198, 1.6 * Math.PI, 3.0 * Math.PI);
    drawFoulArc(V - 198, V - 198, 0.8 * Math.PI, 2.2 * Math.PI);

    ctx.restore();
  },

  drawPiece(ctx, p) {
    ctx.save();
    ctx.globalAlpha = p.alpha;
    ctx.translate(p.x, p.y);
    ctx.scale(p.scale, p.scale);

    // Realistic Crisp Drop Shadow with Solid Silhouette
    ctx.shadowColor = 'rgba(10, 5, 2, 0.70)';
    ctx.shadowBlur = 2.5;
    ctx.shadowOffsetX = 1.0;
    ctx.shadowOffsetY = 2.0;

    // Authentic Turned Wooden Carrom Men (احجار خشبية ملونة بنقوش مخرطة وحلقات ألياف)
    if (p.type === 'queen') {
      // Royal Crimson Rosewood Wood Grain Queen
      const qGrad = ctx.createRadialGradient(-3.5, -3.5, 2, 0, 0, p.r);
      qGrad.addColorStop(0, '#fecdd3');   // Wood pore highlight
      qGrad.addColorStop(0.25, '#fb7185'); // Warm vivid rosewood tone
      qGrad.addColorStop(0.65, '#e11d48'); // Rich crimson body
      qGrad.addColorStop(1, '#881337');   // Dark rosewood outer rim
      ctx.fillStyle = qGrad;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = 'transparent';

      // Wood Grain Texture Rings
      ctx.strokeStyle = 'rgba(255, 228, 230, 0.45)';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.85, 0, Math.PI * 2);
      ctx.stroke();

      // Sharp Lathe Cut Concentric Grooves
      ctx.strokeStyle = '#9f1239';
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(254, 205, 211, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#881337';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.44, 0, Math.PI * 2);
      ctx.stroke();

      // Center Lathe Golden Boss
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Specular Highlight
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-2, -2, p.r * 0.82, Math.PI * 0.85, Math.PI * 1.6);
      ctx.stroke();

    } else if (p.type === 'white') {
      // Natural Polished Blonde Boxwood (حجر خشب البقس الطبيعي بلون عاجي خشبي فخم)
      const wGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, p.r);
      wGrad.addColorStop(0, '#ffffff');
      wGrad.addColorStop(0.35, '#fefbf6');
      wGrad.addColorStop(0.70, '#f2e7d5');
      wGrad.addColorStop(1, '#d8c5ab');
      ctx.fillStyle = wGrad;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = 'transparent';

      // Outer Bevel Rim
      ctx.strokeStyle = '#785f42';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      // 3 Concentric Carved Wood Grooves
      ctx.strokeStyle = '#a88f72';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.60, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#ba9e7d';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.38, 0, Math.PI * 2);
      ctx.stroke();

      // Center Lathe Wood Boss
      ctx.fillStyle = '#dfd0be';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      // Specular sheen
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-1.5, -1.5, p.r * 0.86, Math.PI * 0.85, Math.PI * 1.6);
      ctx.stroke();

    } else {
      // Polished Dark Ebony / Walnut Wood Grain (حجر خشب الجوز والأبنوس الداكن الفاخر)
      const bGrad = ctx.createRadialGradient(-3, -3, 2, 0, 0, p.r);
      bGrad.addColorStop(0, '#3e322a');
      bGrad.addColorStop(0.35, '#221914');
      bGrad.addColorStop(0.75, '#120c09');
      bGrad.addColorStop(1, '#050302');
      ctx.fillStyle = bGrad;
      ctx.beginPath();
      ctx.arc(0, 0, p.r, 0, Math.PI * 2);
      ctx.fill();

      ctx.shadowColor = 'transparent';

      // Outer Rim
      ctx.strokeStyle = '#050302';
      ctx.lineWidth = 2.0;
      ctx.stroke();

      // Concentric Lathe Carved Grooves
      ctx.strokeStyle = '#6e5e52';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.72, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#2b201a';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.60, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#5c4d42';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, p.r * 0.38, 0, Math.PI * 2);
      ctx.stroke();

      // Center Pip
      ctx.fillStyle = '#2b201a';
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();

      // Dark Wood Specular Reflection
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-1.5, -1.5, p.r * 0.86, Math.PI * 0.85, Math.PI * 1.6);
      ctx.stroke();
    }

    ctx.restore();
  },

  drawStriker(ctx, s) {
    ctx.save();
    ctx.globalAlpha = s.alpha;
    ctx.translate(s.x, s.y);
    ctx.scale(s.scale, s.scale);

    // Striker Crisp Solid Drop Shadow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.75)';
    ctx.shadowBlur = 4.0;
    ctx.shadowOffsetX = 1.0;
    ctx.shadowOffsetY = 2.5;

    // Mythical Fantasy Crystal-Artifact Striker (مضرب أسطوري ساحر من عالم الخيال)
    // "غير لون المضرب وشكلة ليبدو كأنه من عالم الخيال"
    const sGrad = ctx.createRadialGradient(-4, -4, 2, 0, 0, s.r);
    sGrad.addColorStop(0, '#f5d0fe');   // Radiant ethereal glow
    sGrad.addColorStop(0.22, '#c084fc'); // Mythic violet crystal
    sGrad.addColorStop(0.55, '#6366f1'); // Deep stellar indigo
    sGrad.addColorStop(0.85, '#1e1b4b'); // Cosmic obsidian rim
    sGrad.addColorStop(1, '#0f172a');

    ctx.fillStyle = sGrad;
    ctx.beginPath();
    ctx.arc(0, 0, s.r, 0, Math.PI * 2);
    ctx.fill();

    ctx.shadowColor = 'transparent';

    // Outer Enchanted Gold Runed Bezel
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.94, 0, Math.PI * 2);
    ctx.stroke();

    // 6-Pointed Fantasy Rune Hexagram Facets (أضلاع نجمية بلورية ساحرة)
    ctx.save();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.75)';
    ctx.lineWidth = 1.4;
    for (let i = 0; i < 6; i++) {
      const ang = (i * Math.PI) / 3;
      const x1 = Math.cos(ang) * (s.r * 0.38);
      const y1 = Math.sin(ang) * (s.r * 0.38);
      const x2 = Math.cos(ang) * (s.r * 0.88);
      const y2 = Math.sin(ang) * (s.r * 0.88);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Arcane star node pip at tips
      ctx.fillStyle = '#67e8f9';
      ctx.beginPath();
      ctx.arc(x2, y2, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();

    // Inner Glowing Mystic Rune Ring
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.62, 0, Math.PI * 2);
    ctx.stroke();

    // Pulsing Starlight Fantasy Plasma Core (جوهرة البلازما المتوهجة)
    const coreGrad = ctx.createRadialGradient(-2, -2, 1, 0, 0, s.r * 0.38);
    coreGrad.addColorStop(0, '#ffffff');
    coreGrad.addColorStop(0.3, '#67e8f9');
    coreGrad.addColorStop(0.7, '#0284c7');
    coreGrad.addColorStop(1, '#0f172a');
    ctx.fillStyle = coreGrad;
    ctx.beginPath();
    ctx.arc(0, 0, s.r * 0.38, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Center Prismatic Diamond Sparkle
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-1, -1, 3.2, 0, Math.PI * 2);
    ctx.fill();

    // Iridescent Overhead Crystal Arc Specular
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.95)';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(-2, -2, s.r * 0.88, Math.PI * 0.8, Math.PI * 1.6);
    ctx.stroke();

    // Player Turn Radiant Pulse Aura
    const isMyTurn = Carrom.turn === 0 && !Carrom.isSimulating && !Carrom.gameOver;
    if (isMyTurn) {
      const now = performance.now();
      const pulse = 0.5 + 0.5 * Math.sin(now / 200);
      const glowR = s.r + 4 + pulse * 6;

      ctx.save();
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 18 + pulse * 14;
      ctx.strokeStyle = `rgba(245, 158, 11, ${0.5 + pulse * 0.45})`;
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Arrival flash animation
    if (Carrom.strikerGlow && Carrom.strikerGlow > 0) {
      Carrom.strikerGlow = Math.max(0, Carrom.strikerGlow - 0.015);
      const g = Carrom.strikerGlow;
      const glowR = s.r + 5 + (1 - g) * 14;

      ctx.save();
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 24 * g;
      ctx.strokeStyle = `rgba(245, 158, 11, ${g * 0.95})`;
      ctx.lineWidth = 3.6;
      ctx.beginPath();
      ctx.arc(0, 0, glowR, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  },

  drawAimGuide(ctx) {
    const s = Carrom.striker;
    const angle = Carrom.aimAngle;
    const power = Carrom.aimPower;

    ctx.save();

    // 1. Elastic Slingshot Pullback Tension Line (when pulling finger backwards)
    if (Carrom.dragStart) {
      const pullDist = Math.max(12, power * 115);
      const pullX = s.x - Math.cos(angle) * pullDist;
      const pullY = s.y - Math.sin(angle) * pullDist;

      ctx.strokeStyle = 'rgba(245, 158, 11, 0.7)';
      ctx.lineWidth = 2.8;
      ctx.setLineDash([4, 4]);
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(pullX, pullY);
      ctx.stroke();
      ctx.setLineDash([]);

      const knobR = 7 + power * 3;
      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(pullX, pullY, knobR, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }

    // 2. DIRECTIONAL ARROW ORIGINATING FROM STRIKER (إرجاع السهم الذي يؤشر من المضرب)
    const dirX = Math.cos(angle);
    const dirY = Math.sin(angle);
    const normX = -dirY;
    const normY = dirX;

    const startDist = s.r + 2;
    const arrowLen = s.r + 74 + power * 34; // سهم أطول ومصقول ينطلق من المضرب
    const headLen = 22;
    const headWidth = 26;
    const shaftWidth = 12;
    const halfShaft = shaftWidth / 2;
    const neckDist = arrowLen - headLen;

    const tipX = s.x + dirX * arrowLen;
    const tipY = s.y + dirY * arrowLen;

    ctx.shadowColor = 'rgba(239, 68, 68, 0.55)';
    ctx.shadowBlur = 8;

    const arrowGrad = ctx.createLinearGradient(
      s.x + dirX * startDist, s.y + dirY * startDist,
      tipX, tipY
    );
    arrowGrad.addColorStop(0, '#f59e0b');
    arrowGrad.addColorStop(0.5, '#ea580c');
    arrowGrad.addColorStop(1, '#ef4444');

    ctx.beginPath();
    ctx.moveTo(s.x + dirX * startDist + normX * halfShaft, s.y + dirY * startDist + normY * halfShaft);
    ctx.lineTo(s.x + dirX * neckDist + normX * (halfShaft * 0.9), s.y + dirY * neckDist + normY * (halfShaft * 0.9));
    ctx.lineTo(s.x + dirX * neckDist + normX * (headWidth / 2), s.y + dirY * neckDist + normY * (headWidth / 2));
    ctx.lineTo(tipX, tipY);
    ctx.lineTo(s.x + dirX * neckDist - normX * (headWidth / 2), s.y + dirY * neckDist - normY * (headWidth / 2));
    ctx.lineTo(s.x + dirX * neckDist - normX * (halfShaft * 0.9), s.y + dirY * neckDist - normY * (halfShaft * 0.9));
    ctx.lineTo(s.x + dirX * startDist - normX * halfShaft, s.y + dirY * startDist - normY * halfShaft);
    ctx.closePath();

    ctx.fillStyle = arrowGrad;
    ctx.fill();

    ctx.shadowColor = 'transparent';
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 1.8;
    ctx.stroke();

    // White glowing center spine
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(s.x + dirX * (startDist + 4), s.y + dirY * (startDist + 4));
    ctx.lineTo(tipX - dirX * 4, tipY - dirY * 4);
    ctx.stroke();

    // 3. AIMING ASSIST DOTS IN FRONT OF ARROW (النقاط التي كانت تظهر أمام السهم)
    const numDots = 8;
    const dotSpacing = 13.0;
    const startDotDist = 12;

    for (let d = 1; d <= numDots; d++) {
      const dotX = tipX + dirX * (startDotDist + d * dotSpacing);
      const dotY = tipY + dirY * (startDotDist + d * dotSpacing);
      const dotR = 2.6;

      ctx.save();
      ctx.shadowColor = 'rgba(245, 158, 11, 0.8)';
      ctx.shadowBlur = 4;

      // Vivid Golden Core
      ctx.fillStyle = '#fef08a';
      ctx.beginPath();
      ctx.arc(dotX, dotY, dotR, 0, Math.PI * 2);
      ctx.fill();

      // Sharp Red Outer Border
      ctx.strokeStyle = '#b91c1c';
      ctx.lineWidth = 1.0;
      ctx.stroke();

      // Diamond highlight
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(dotX - 0.5, dotY - 0.5, 0.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }
};
