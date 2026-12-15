/* ========================================================
   CHESS PRO (شطرنج أسطوري فاخر)
   - Luxury Obsidian & Ivory Board with Metallic Gold Frame.
   - Legendary 3D Sculptured Pieces with Specular Highlights & Rim Lighting.
   - Illuminated Target Squares (Glowing Cyan Beacons & Ruby Hazard Locks).
   - Full Standard Rules: Castling, En Passant, Pawn Promotion, Check, Checkmate, Stalemate.
   - Mujib AI Engine with Alpha-Beta Minimax & Piece-Square Positional Tables.
   ======================================================== */

const ChessGame = {
  // Config
  mode: 'ai',           // 'ai' | 'local' | 'wifi'
  level: 2,             // 1: Easy, 2: Medium, 3: Hard
  playerColor: 'w',     // Human color in AI mode: 'w' (White) | 'b' (Black)

  // Game State
  active: false,
  board: [],            // 8x8 array: 'wP', 'wN', 'wB', 'wR', 'wQ', 'wK', 'bP', ... or null
  turn: 'w',            // 'w' | 'b'
  selectedSquare: null, // { r, c }
  legalMoves: [],       // list of { r, c, isCapture, isCastle, isEnPassant, isPromotion }
  castling: { wK: true, wQ: true, bK: true, bQ: true },
  enPassant: null,      // { r, c } target square or null
  halfMoveClock: 0,
  fullMoveNumber: 1,
  history: [],          // array of executed moves
  captured: { w: [], b: [] }, // captured by White (black pieces), captured by Black (white pieces)
  dockedSidePieces: { w: [], b: [] }, // Pieces docked on side flanks: w (White casualties on left), b (Black casualties on right)
  flyingCapturedPieces: [],   // [{ piece, color, startX, startY, targetX, targetY, startTime, toppleDuration, flightDuration, totalDuration, tiltSign, landed }]
  checkState: { inCheck: false, kingSquare: null },
  winner: null,         // 'w' | 'b' | 'draw' | null
  endReason: '',        // 'checkmate' | 'stalemate' | 'insufficient' | 'resigned'

  // Animation & Rendering
  canvas: null,
  ctx: null,
  animId: null,
  animatingPiece: null, // { from: {r, c}, to: {r, c}, piece, startTime, duration }
  pulsePhase: 0,
  pendingPromotion: null, // { from, to, color }
  pieceImages: {},
  _imagesLoaded: false,

  loadPieceImages() {
    if (ChessGame._imagesLoaded) return;
    ChessGame._imagesLoaded = true;
    const pieces = ['wP', 'wN', 'wB', 'wR', 'wQ', 'wK', 'bP', 'bN', 'bB', 'bR', 'bQ', 'bK'];
    pieces.forEach(p => {
      const img = new Image();
      img.src = `img/chess/${p}.png`;
      ChessGame.pieceImages[p] = img;
    });
  },

  /* ---------------- PIECE VALUE CONSTANTS ---------------- */
  PIECE_VALS: { p: 100, n: 320, b: 330, r: 500, q: 900, k: 20000 },

  // Piece-Square Tables (PST) for Positional AI Evaluation
  PST_PAWN: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [50, 50, 50, 50, 50, 50, 50, 50],
    [10, 10, 20, 30, 30, 20, 10, 10],
    [5,  5, 10, 25, 25, 10,  5,  5],
    [0,  0,  0, 20, 20,  0,  0,  0],
    [5, -5,-10,  0,  0,-10, -5,  5],
    [5, 10, 10,-20,-20, 10, 10,  5],
    [0,  0,  0,  0,  0,  0,  0,  0]
  ],

  PST_KNIGHT: [
    [-50,-40,-30,-30,-30,-30,-40,-50],
    [-40,-20,  0,  0,  0,  0,-20,-40],
    [-30,  0, 10, 15, 15, 10,  0,-30],
    [-30,  5, 15, 20, 20, 15,  5,-30],
    [-30,  0, 15, 20, 20, 15,  0,-30],
    [-30,  5, 10, 15, 15, 10,  5,-30],
    [-40,-20,  0,  5,  5,  0,-20,-40],
    [-50,-40,-30,-30,-30,-30,-40,-50]
  ],

  PST_BISHOP: [
    [-20,-10,-10,-10,-10,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5, 10, 10,  5,  0,-10],
    [-10,  5,  5, 10, 10,  5,  5,-10],
    [-10,  0, 10, 10, 10, 10,  0,-10],
    [-10, 10, 10, 10, 10, 10, 10,-10],
    [-10,  5,  0,  0,  0,  0,  5,-10],
    [-20,-10,-10,-10,-10,-10,-10,-20]
  ],

  PST_ROOK: [
    [0,  0,  0,  0,  0,  0,  0,  0],
    [5, 10, 10, 10, 10, 10, 10,  5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [-5,  0,  0,  0,  0,  0,  0, -5],
    [0,  0,  0,  5,  5,  0,  0,  0]
  ],

  PST_QUEEN: [
    [-20,-10,-10, -5, -5,-10,-10,-20],
    [-10,  0,  0,  0,  0,  0,  0,-10],
    [-10,  0,  5,  5,  5,  5,  0,-10],
    [-5,  0,  5,  5,  5,  5,  0, -5],
    [0,  0,  5,  5,  5,  5,  0, -5],
    [-10,  5,  5,  5,  5,  5,  0,-10],
    [-10,  0,  5,  0,  0,  0,  0,-10],
    [-20,-10,-10, -5, -5,-10,-10,-20]
  ],

  PST_KING_MID: [
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-30,-40,-40,-50,-50,-40,-40,-30],
    [-20,-30,-30,-40,-40,-30,-30,-20],
    [-10,-20,-20,-20,-20,-20,-20,-10],
    [20, 20,  0,  0,  0,  0, 20, 20],
    [20, 30, 10,  0,  0, 10, 30, 20]
  ],

  /* ---------------- SETUP & MODAL ---------------- */
  openSetup() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const ov = document.getElementById('chess-setup-modal');
    if (!ov) return;

    ov.innerHTML = `
      <div class="confirm-card chess-setup-card dama-setup-card">
        <div class="settings-modal-header" style="border:none; padding-bottom:2px;">
          <div style="flex:1;"></div>
          <button class="settings-modal-close" id="chess-modal-close-btn" type="button">✕</button>
        </div>

        <!-- Royal Compact Hero Header -->
        <div class="dama-modal-hero">
          <div class="dama-modal-hero-icon" style="margin-bottom: 4px;">
            <img src="img/chess_icon.jpg" alt="شطرنج" style="width: 54px; height: 54px; border-radius: 14px; object-fit: cover; border: 1.5px solid #d97706; box-shadow: 0 4px 14px rgba(0,0,0,0.7);" />
          </div>
          <div class="dama-modal-title">${isAr ? 'شطرنج' : 'Chess'}</div>
        </div>

        <!-- Mode Selection: 2 Compact Modern Cards -->
        <div class="setup-field-group">
          <div class="dama-mode-grid" id="ch-mode-pills">
            <button class="dama-mode-btn ${ChessGame.mode === 'ai' ? 'active' : ''}" data-val="ai" type="button">
              <span class="dama-mode-ico">🤖</span>
              <span class="dama-mode-lbl">${isAr ? 'ضد مجيب' : 'vs Mujib'}</span>
            </button>
            <button class="dama-mode-btn ${ChessGame.mode === 'local' ? 'active' : ''}" data-val="local" type="button">
              <span class="dama-mode-ico">👥</span>
              <span class="dama-mode-lbl">${isAr ? 'محلي' : 'Local'}</span>
            </button>
          </div>
        </div>

        <!-- AI Difficulty (Compact Pills) -->
        <div class="setup-field-group" id="ch-diff-group" style="${ChessGame.mode === 'ai' ? '' : 'display:none;'}">
          <label class="setup-label" style="font-size:11px; margin-bottom:4px;">${isAr ? 'مستوى الذكاء:' : 'Difficulty:'}</label>
          <div class="dama-diff-row" id="ch-diff-pills">
            <button class="dama-diff-btn ${ChessGame.level === 1 ? 'active' : ''}" data-val="1" type="button">
              <span>🌱</span>
              <span>${isAr ? 'سهل' : 'Easy'}</span>
            </button>
            <button class="dama-diff-btn ${ChessGame.level === 2 ? 'active' : ''}" data-val="2" type="button">
              <span>⚔️</span>
              <span>${isAr ? 'متوسط' : 'Medium'}</span>
            </button>
            <button class="dama-diff-btn ${ChessGame.level === 3 ? 'active' : ''}" data-val="3" type="button">
              <span>👑</span>
              <span>${isAr ? 'خبير' : 'Pro'}</span>
            </button>
          </div>
        </div>

        <!-- Color Selector: Two Royal 3D Pieces (White & Black) -->
        <div class="setup-field-group" id="ch-color-group" style="${ChessGame.mode === 'ai' ? '' : 'display:none;'}">
          <label class="setup-label" style="font-size:11px; margin-bottom:4px;">${isAr ? 'اختر لون القطعة:' : 'Piece Color:'}</label>
          <div class="dama-color-tiles-row" id="ch-color-tiles">
            <!-- White Piece -->
            <button class="dama-color-tile white-wood-tile ${ChessGame.playerColor === 'w' ? 'active' : ''}" data-val="w" type="button" title="${isAr ? 'أبيض' : 'White'}">
              <svg width="34" height="34" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="#f8fafc" stroke="#cbd5e1" stroke-width="4"/>
                <circle cx="50" cy="50" r="26" fill="none" stroke="#e2e8f0" stroke-width="2"/>
                <path d="M 50 28 L 56 46 L 44 46 Z" fill="#64748b"/>
                <circle cx="50" cy="26" r="4" fill="#3b82f6"/>
              </svg>
            </button>
            <!-- Black Piece -->
            <button class="dama-color-tile dark-wood-tile ${ChessGame.playerColor === 'b' ? 'active' : ''}" data-val="b" type="button" title="${isAr ? 'أسود' : 'Black'}">
              <svg width="34" height="34" viewBox="0 0 100 100">
                <circle cx="50" cy="50" r="42" fill="#0f172a" stroke="#f59e0b" stroke-width="3"/>
                <circle cx="50" cy="50" r="26" fill="none" stroke="#334155" stroke-width="2"/>
                <path d="M 50 28 L 56 46 L 44 46 Z" fill="#f59e0b"/>
                <circle cx="50" cy="26" r="4" fill="#ef4444"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Launch Button -->
        <button class="primary-btn dama-launch-btn" id="ch-launch-btn" type="button" style="width:100%; min-width:220px; padding:11px 20px; font-size:14px; font-weight:800;">
          <span>${isAr ? 'بدء اللعب' : 'Start Match'}</span>
        </button>
      </div>
    `;

    ov.classList.add('show');

    // Close button
    ov.querySelector('#chess-modal-close-btn').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
    };

    // Mode buttons
    ov.querySelectorAll('#ch-mode-pills .dama-mode-btn').forEach(btn => {
      btn.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.querySelectorAll('#ch-mode-pills .dama-mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        ChessGame.mode = btn.dataset.val;

        const diffGroup = ov.querySelector('#ch-diff-group');
        const colorGroup = ov.querySelector('#ch-color-group');
        if (diffGroup) diffGroup.style.display = (ChessGame.mode === 'ai') ? '' : 'none';
        if (colorGroup) colorGroup.style.display = (ChessGame.mode === 'ai') ? '' : 'none';
      };
    });

    // Difficulty buttons
    ov.querySelectorAll('#ch-diff-pills .dama-diff-btn').forEach(btn => {
      btn.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.querySelectorAll('#ch-diff-pills .dama-diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        ChessGame.level = parseInt(btn.dataset.val, 10);
      };
    });

    // Color tiles
    ov.querySelectorAll('#ch-color-tiles .dama-color-tile').forEach(btn => {
      btn.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.querySelectorAll('#ch-color-tiles .dama-color-tile').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        ChessGame.playerColor = btn.dataset.val;
      };
    });

    ov.querySelector('#ch-launch-btn').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
      ChessGame.startMatch();
    };
  },

  /* ---------------- START MATCH ---------------- */
  startMatch() {
    ChessGame.active = true;
    ChessGame.turn = 'w';
    ChessGame.selectedSquare = null;
    ChessGame.legalMoves = [];
    ChessGame.castling = { wK: true, wQ: true, bK: true, bQ: true };
    ChessGame.enPassant = null;
    ChessGame.halfMoveClock = 0;
    ChessGame.fullMoveNumber = 1;
    ChessGame.history = [];
    ChessGame.captured = { w: [], b: [] };
    ChessGame.dockedSidePieces = { w: [], b: [] };
    ChessGame.flyingCapturedPieces = [];
    ChessGame.winner = null;
    ChessGame.endReason = '';
    ChessGame.animatingPiece = null;
    ChessGame.pendingPromotion = null;

    // Standard Chess Initial Board Setup (Row 0: Black back rank, Row 7: White back rank)
    ChessGame.board = [
      ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
      ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      [null, null, null, null, null, null, null, null],
      ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
      ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR']
    ];

    ChessGame.updateCheckStatus();
    ChessGame.buildUI();
    if (typeof switchScreen === 'function') switchScreen('chess');
    ChessGame.initCanvas();
    ChessGame.updateHUD();
    ChessGame.startAnimationLoop();

    // If human chose Black and playing AI, let AI make the first move!
    if (ChessGame.mode === 'ai' && ChessGame.playerColor === 'b') {
      setTimeout(() => ChessGame.aiPlay(), 650);
    }
  },

  /* ---------------- UI BUILDER ---------------- */
  buildUI() {
    const screen = document.getElementById('screen-chess');
    if (!screen) return;
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    const isAi = (ChessGame.mode === 'ai');
    const topColor = (isAi && ChessGame.playerColor === 'b') ? 'w' : 'b';
    const bottomColor = (topColor === 'b') ? 'w' : 'b';

    const topName = isAi ? (isAr ? 'مجيب' : 'Mujib') : (isAr ? 'اللاعب 2' : 'Player 2');
    const bottomName = isAi ? (isAr ? 'أنت' : 'You') : (isAr ? 'اللاعب 1' : 'Player 1');

    const topPawnSymbol = (topColor === 'w') ? '♙' : '♟';
    const bottomPawnSymbol = (bottomColor === 'w') ? '♙' : '♟';

    // Grandmaster AI Avatar (replacing generic robot emoji)
    const mujibAvatarSvg = `
      <svg viewBox="0 0 36 36" width="28" height="28">
        <defs>
          <linearGradient id="aiHelmGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38bdf8" />
            <stop offset="50%" stop-color="#1d4ed8" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
        </defs>
        <circle cx="18" cy="18" r="16" fill="url(#aiHelmGrad)" stroke="#fbbf24" stroke-width="1.6" />
        <path d="M 9 24 L 12 13 L 18 19 L 24 13 L 27 24 Z" fill="#fbbf24" stroke="#78350f" stroke-width="1" />
        <circle cx="12" cy="12" r="1.6" fill="#fef08a" />
        <circle cx="18" cy="18" r="1.6" fill="#fef08a" />
        <circle cx="24" cy="12" r="1.6" fill="#fef08a" />
        <ellipse cx="18" cy="23" rx="5.5" ry="1.8" fill="#38bdf8" />
      </svg>
    `;

    screen.innerHTML = `
      <!-- Top HUD Header -->
      <div class="chess-hud">
        <button class="icon-btn" id="btn-ch-back" title="${isAr ? 'رجوع' : 'Back'}" type="button">
          <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"></polyline>
          </svg>
        </button>

        <div class="ch-mode-badge" id="ch-hud-mode-pill">
          ${isAi ? (isAr ? 'ضد مجيب' : 'vs Mujib') : (isAr ? 'محلي' : 'Local')}
        </div>

        <div class="chess-sound-controls">
          <button class="icon-btn ch-sound-pill ${typeof Snd !== 'undefined' && Snd.muted ? 'muted' : ''}" id="btn-ch-sfx" title="${isAr ? 'مؤثرات اللعب' : 'SFX'}" type="button">
            ${typeof Snd !== 'undefined' && Snd.muted ? '🔇' : '🔊'}
          </button>
          <button class="icon-btn ch-sound-pill ${typeof Snd !== 'undefined' && Snd.musicOn ? 'active' : ''}" id="btn-ch-music" title="${isAr ? 'الموسيقى الهادئة' : 'Music'}" type="button">
            ${typeof Snd !== 'undefined' && Snd.musicOn ? '🎵' : '🎼'}
          </button>
          <button class="icon-btn" id="btn-ch-undo" title="${isAr ? 'تراجع عن النقلة' : 'Undo Move'}" type="button">
            ↩️
          </button>
        </div>
      </div>

      <!-- Chess Arena Wrap (Centered for Local 2-Player, Top-aligned for AI) -->
      <div class="chess-arena-wrap ${ChessGame.mode === 'local' ? 'mode-local' : 'mode-ai'}">
        <!-- Top Player Card -->
        <div class="chess-player-card pos-top" id="ch-player-top">
          <div class="ch-card-avatar" style="background: linear-gradient(135deg, #1e293b, #0f172a);">
            ${isAi ? mujibAvatarSvg : '👤'}
          </div>
          <div class="ch-card-info">
            <div class="ch-card-name-row">
              <span class="ch-card-name">${topName}</span>
              <span class="ch-pawn-badge ${topColor === 'w' ? 'pawn-white' : 'pawn-black'}">${topPawnSymbol}</span>
            </div>
            <!-- Captured Pieces directly underneath top player's name -->
            <div class="ch-captured-tray" id="ch-captured-top"></div>
          </div>
          <div class="ch-card-status" id="ch-status-top"></div>
        </div>

        <!-- Grand 3D Chess Board Wrap (Full Width Expanded) -->
        <div class="chess-board-container" id="ch-board-box">
          <canvas id="chess-canvas" width="600" height="600"></canvas>
          <div class="chess-board-overlay" id="ch-board-overlay"></div>
        </div>

        <!-- Bottom Player Card -->
        <div class="chess-player-card pos-bottom active-turn" id="ch-player-bottom">
          <div class="ch-card-avatar" style="background: linear-gradient(135deg, #fef08a, #eab308); color: #78350f;">
            👤
          </div>
          <div class="ch-card-info">
            <!-- Captured Pieces directly above bottom player's name -->
            <div class="ch-captured-tray" id="ch-captured-bottom"></div>
            <div class="ch-card-name-row">
              <span class="ch-card-name">${bottomName}</span>
              <span class="ch-pawn-badge ${bottomColor === 'w' ? 'pawn-white' : 'pawn-black'}">${bottomPawnSymbol}</span>
            </div>
          </div>
          <div class="ch-card-status" id="ch-status-bottom">
            <span class="ch-turn-beacon">⚡ ${isAr ? 'دورك للعب' : 'Your Turn'}</span>
          </div>
        </div>
      </div>
    `;

    // Hook HUD Buttons
    screen.querySelector('#btn-ch-back').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      if (ChessGame.mode === 'wifi') {
        if (typeof WiFi !== 'undefined' && WiFi.requestQuitGame) {
          WiFi.requestQuitGame('chess');
          return;
        }
      }
      if (typeof showConfirm === 'function') {
        showConfirm(
          isAr ? 'هل تريد الخروج من مباراة الشطرنج والعودة للرئيسية؟' : 'Quit current chess match and return home?',
          isAr ? 'خروج' : 'Quit',
          () => {
            ChessGame.active = false;
            if (ChessGame.animId) cancelAnimationFrame(ChessGame.animId);
            if (typeof switchScreen === 'function') switchScreen('home');
          }
        );
      } else {
        ChessGame.active = false;
        if (typeof switchScreen === 'function') switchScreen('home');
      }
    };

    // SFX toggle
    screen.querySelector('#btn-ch-sfx').onclick = () => {
      if (typeof Snd === 'undefined') return;
      Snd.muted = !Snd.muted;
      localStorage.setItem('qp_sound', Snd.muted ? '0' : '1');
      const btn = screen.querySelector('#btn-ch-sfx');
      btn.innerHTML = Snd.muted ? '🔇' : '🔊';
      btn.classList.toggle('muted', Snd.muted);
    };

    // Ambient music toggle
    screen.querySelector('#btn-ch-music').onclick = () => {
      if (typeof Snd === 'undefined') return;
      Snd.musicOn = !Snd.musicOn;
      localStorage.setItem('qp_music', Snd.musicOn ? '1' : '0');
      const btn = screen.querySelector('#btn-ch-music');
      btn.classList.toggle('active', Snd.musicOn);
      btn.innerHTML = Snd.musicOn ? '🎵' : '🎼';
      if (Snd.musicOn && Snd.startMusic) Snd.startMusic();
      else if (!Snd.musicOn && Snd.stopMusic) Snd.stopMusic();
    };

    // Undo Move
    screen.querySelector('#btn-ch-undo').onclick = () => {
      ChessGame.undoMove();
    };
  },

  /* ---------------- TOP & BOTTOM CAPTURED TRAYS SLOTS ---------------- */
  // Top Tray (Above Board) for Black casualties ('b')
  // Bottom Tray (Below Board) for White casualties ('w')
  // "وضع الاحجار على اليمين واليسار اجعله اعلى واسفل ووسع حجم اللوح"
  getCapturedSlotCoords(color, index) {
    const safeIdx = Math.min(15, Math.max(0, index));
    const x = 32 + safeIdx * 35.7;
    let y;
    if (color === 'b') {
      y = 22; // Top Tray above board
    } else {
      y = 578; // Bottom Tray below board
    }
    return { x, y };
  },

  /* ---------------- CANVAS INITIALIZATION ---------------- */
  initCanvas() {
    const canvas = document.getElementById('chess-canvas');
    if (!canvas) return;
    ChessGame.canvas = canvas;

    // Retina / High-DPI Scaling for crystal clear sharpness:
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = Math.round(600 * dpr);
    canvas.height = Math.round(600 * dpr);
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ChessGame.ctx = ctx;

    const handlePointerDown = (e) => {
      if (!ChessGame.active || ChessGame.winner) return;

      // In AI mode, prevent human from clicking on AI's turn
      const isHumanTurn = (ChessGame.mode === 'local') || (ChessGame.turn === ChessGame.playerColor);
      if (!isHumanTurn) return;

      const rect = canvas.getBoundingClientRect();
      const scaleX = 600 / rect.width;
      const scaleY = 600 / rect.height;
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;

      const clickX = (clientX - rect.left) * scaleX;
      const clickY = (clientY - rect.top) * scaleY;

      // Expanded Board: starts at x = 8, y = 8, sqSize = 73 (584px total width/height to screen edges)
      // "الان الشطرنج وسع اللوح ليصل الى طرف الشاشة واجعل حافة اللوح نحيفة جدا"
      const boardLeft = 8;
      const boardTop = 8;
      const sqSize = 73;

      const col = Math.floor((clickX - boardLeft) / sqSize);
      const row = Math.floor((clickY - boardTop) / sqSize);

      if (col < 0 || col >= 8 || row < 0 || row >= 8) {
        ChessGame.selectedSquare = null;
        ChessGame.legalMoves = [];
        ChessGame.drawBoard();
        ChessGame.drawPieces();
        return;
      }

      // Map display row/col to internal board coordinates
      const boardR = (ChessGame.playerColor === 'b') ? (7 - row) : row;
      const boardC = (ChessGame.playerColor === 'b') ? (7 - col) : col;

      ChessGame.onSquareClicked(boardR, boardC);
    };

    canvas.onmousedown = handlePointerDown;
    canvas.ontouchstart = (e) => {
      e.preventDefault();
      handlePointerDown(e);
    };
  },

  /* ---------------- INTERACTION & MOVE SELECTION ---------------- */
  onSquareClicked(r, c) {
    if (ChessGame.mode === 'wifi' && ChessGame.turn !== ChessGame.playerColor) {
      return;
    }
    const piece = ChessGame.board[r][c];
    const curColor = ChessGame.turn;

    // 1. If a piece is already selected, check if clicked square is a legal destination
    if (ChessGame.selectedSquare) {
      const matchMove = ChessGame.legalMoves.find(m => m.r === r && m.c === c);
      if (matchMove) {
        const fromSq = ChessGame.selectedSquare;
        ChessGame.selectedSquare = null;
        ChessGame.legalMoves = [];
        ChessGame.drawBoard();
        ChessGame.drawPieces();
        ChessGame.makeMove(fromSq, matchMove);
        return;
      }
    }

    // 2. Select a friendly piece - INSTANT 0ms visual feedback
    if (piece && piece[0] === curColor) {
      ChessGame.selectedSquare = { r, c };
      ChessGame.legalMoves = ChessGame.getLegalMoves(r, c, ChessGame.board, curColor);
      ChessGame.drawBoard();
      ChessGame.drawPieces();
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      if (navigator.vibrate) { try { navigator.vibrate(18); } catch (e) {} }
    } else {
      ChessGame.selectedSquare = null;
      ChessGame.legalMoves = [];
      ChessGame.drawBoard();
      ChessGame.drawPieces();
    }
  },

  /* ---------------- MAKE MOVE EXECUTION ---------------- */
  makeMove(from, toMove, isNetworkMove = false) {
    const fromPiece = ChessGame.board[from.r][from.c];
    const toPiece = ChessGame.board[toMove.r][toMove.c];
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    // Check for Pawn Promotion
    if (fromPiece[1] === 'P' && (toMove.r === 0 || toMove.r === 7)) {
      // If promotion is not yet chosen:
      if (!toMove.promotion) {
        const isHuman = (ChessGame.mode === 'local') || (fromPiece[0] === ChessGame.playerColor);
        if (isHuman) {
          ChessGame.openPromotionModal(from, toMove, fromPiece[0]);
          return;
        } else {
          toMove.promotion = 'Q';
        }
      }
    }

    // Animate Piece Slide
    ChessGame.animatingPiece = {
      from: { r: from.r, c: from.c },
      to: { r: toMove.r, c: toMove.c },
      piece: fromPiece,
      startTime: performance.now(),
      duration: 175
    };

    // Save history state for undo
    ChessGame.history.push({
      from: { r: from.r, c: from.c },
      to: { r: toMove.r, c: toMove.c },
      piece: fromPiece,
      captured: toPiece,
      castling: Object.assign({}, ChessGame.castling),
      enPassant: ChessGame.enPassant ? Object.assign({}, ChessGame.enPassant) : null,
      halfMoveClock: ChessGame.halfMoveClock,
      isEnPassant: toMove.isEnPassant,
      isCastle: toMove.isCastle,
      promotion: toMove.promotion
    });

    // Execute Move on Board
    ChessGame.board[from.r][from.c] = null;

    // Handle En Passant & Regular Captures + Topple & Flight Animation
    let capturedPiece = null;
    let victimR = null;
    let victimC = null;

    if (toMove.isEnPassant) {
      const capturedPawnRow = (fromPiece[0] === 'w') ? (toMove.r + 1) : (toMove.r - 1);
      capturedPiece = ChessGame.board[capturedPawnRow][toMove.c];
      victimR = capturedPawnRow;
      victimC = toMove.c;
      ChessGame.board[capturedPawnRow][toMove.c] = null;
      if (capturedPiece) ChessGame.captured[fromPiece[0]].push(capturedPiece);
    } else if (toPiece) {
      capturedPiece = toPiece;
      victimR = toMove.r;
      victimC = toMove.c;
      ChessGame.captured[fromPiece[0]].push(toPiece);
    }

    if (capturedPiece) {
      const victimColor = capturedPiece[0]; // 'w' (White casualty -> Bottom tray) | 'b' (Black casualty -> Top tray)
      const isFlipped = (ChessGame.playerColor === 'b');
      const victimDispR = isFlipped ? (7 - victimR) : victimR;
      const victimDispC = isFlipped ? (7 - victimC) : victimC;

      const startX = 44 + (victimDispC + 0.5) * 64;
      const startY = 44 + (victimDispR + 0.5) * 64;

      const currentCount = ChessGame.dockedSidePieces[victimColor].length +
        ChessGame.flyingCapturedPieces.filter(p => p.color === victimColor).length;

      const targetSlot = ChessGame.getCapturedSlotCoords(victimColor, currentCount);
      const tiltSign = (targetSlot.x < startX) ? -1 : 1;

      ChessGame.flyingCapturedPieces.push({
        piece: capturedPiece,
        color: victimColor,
        startX: startX,
        startY: startY,
        targetX: targetSlot.x,
        targetY: targetSlot.y,
        tiltSign: tiltSign,
        startTime: performance.now(),
        toppleDuration: 200,
        flightDuration: 520,
        totalDuration: 720,
        landed: false
      });
    }

    // Handle Castling Rook Transfer
    if (toMove.isCastle) {
      const row = from.r;
      if (toMove.c === 6) { // Kingside
        const rook = ChessGame.board[row][7];
        ChessGame.board[row][7] = null;
        ChessGame.board[row][5] = rook;
      } else if (toMove.c === 2) { // Queenside
        const rook = ChessGame.board[row][0];
        ChessGame.board[row][0] = null;
        ChessGame.board[row][3] = rook;
      }
      if (typeof Snd !== 'undefined' && Snd.chessCastle) Snd.chessCastle();
    } else if (toPiece || toMove.isEnPassant) {
      if (typeof Snd !== 'undefined' && Snd.chessCapture) Snd.chessCapture();
      if (navigator.vibrate) { try { navigator.vibrate([35, 45, 65]); } catch (e) {} }
    } else {
      if (typeof Snd !== 'undefined' && Snd.chessMove) Snd.chessMove();
      if (navigator.vibrate) { try { navigator.vibrate(22); } catch (e) {} }
    }

    // Set Final Piece (or promoted piece)
    if (toMove.promotion) {
      ChessGame.board[toMove.r][toMove.c] = fromPiece[0] + toMove.promotion;
    } else {
      ChessGame.board[toMove.r][toMove.c] = fromPiece;
    }

    // Update En Passant Availability
    if (fromPiece[1] === 'P' && Math.abs(toMove.r - from.r) === 2) {
      ChessGame.enPassant = {
        r: (from.r + toMove.r) / 2,
        c: from.c
      };
    } else {
      ChessGame.enPassant = null;
    }

    // Update Castling Rights
    if (fromPiece === 'wK') { ChessGame.castling.wK = false; ChessGame.castling.wQ = false; }
    if (fromPiece === 'bK') { ChessGame.castling.bK = false; ChessGame.castling.bQ = false; }
    if (fromPiece === 'wR' && from.r === 7 && from.c === 0) ChessGame.castling.wQ = false;
    if (fromPiece === 'wR' && from.r === 7 && from.c === 7) ChessGame.castling.wK = false;
    if (fromPiece === 'bR' && from.r === 0 && from.c === 0) ChessGame.castling.bQ = false;
    if (fromPiece === 'bR' && from.r === 0 && from.c === 7) ChessGame.castling.bK = false;

    // Switch Turn
    ChessGame.turn = (ChessGame.turn === 'w') ? 'b' : 'w';
    if (ChessGame.turn === 'w') ChessGame.fullMoveNumber++;

    // Check Status & Game Over Verification
    ChessGame.updateCheckStatus();
    ChessGame.updateHUD();

    if (ChessGame.checkState.inCheck) {
      if (typeof Snd !== 'undefined' && Snd.chessCheck) Snd.chessCheck();
      if (navigator.vibrate) { try { navigator.vibrate([40, 50, 90]); } catch (e) {} }
    }

    // Wi-Fi Multiplayer move broadcast
    if (ChessGame.mode === 'wifi' && !isNetworkMove) {
      ChessGame.broadcastMove(from, toMove);
    }

    const hasLegalMoves = ChessGame.hasAnyLegalMoves(ChessGame.turn, ChessGame.board);

    if (!hasLegalMoves) {
      if (ChessGame.checkState.inCheck) {
        // Checkmate!
        const winningColor = (ChessGame.turn === 'w') ? 'b' : 'w';
        ChessGame.winner = winningColor;
        ChessGame.endReason = 'checkmate';
        ChessGame.onGameOver();
      } else {
        // Stalemate (Draw)
        ChessGame.winner = 'draw';
        ChessGame.endReason = 'stalemate';
        ChessGame.onGameOver();
      }
      return;
    }

    // Trigger AI if it's AI's turn
    if (ChessGame.mode === 'ai' && ChessGame.turn !== ChessGame.playerColor && !ChessGame.winner) {
      setTimeout(() => ChessGame.aiPlay(), 450);
    }
  },

  /* Wi-Fi Move Broadcast & Receiver */
  broadcastMove(from, to) {
    if (typeof WiFi === 'undefined' || !WiFi.connected) return;
    const msg = {
      type: 'CHESS_MOVE',
      playerColor: ChessGame.playerColor,
      from: { r: from.r, c: from.c },
      to: { r: to.r, c: to.c, isCapture: to.isCapture, isCastle: to.isCastle, isEnPassant: to.isEnPassant, promotion: to.promotion }
    };
    if (WiFi.isHost) {
      WiFi.broadcast(msg);
    } else {
      WiFi.sendToHost(msg);
    }
  },

  onNetworkMoveReceived(msg) {
    if (!ChessGame.active) return;
    if (msg.playerColor && msg.playerColor === ChessGame.playerColor) return;
    ChessGame.makeMove(msg.from, msg.to, true);
  },

  onNetworkSelectReceived(msg) {
    if (!ChessGame.active) return;
    ChessGame.opponentSelectedSquare = msg.selectedSquare || null;
    ChessGame.opponentLegalMoves = msg.legalMoves || [];
    ChessGame.drawBoard();
    ChessGame.drawPieces();
  },

  /* ---------------- PAWN PROMOTION MODAL ---------------- */
  openPromotionModal(from, toMove, color) {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const overlay = document.getElementById('ch-board-overlay');
    if (!overlay) return;

    // Clean up any stale modal
    const existing = overlay.querySelector('.ch-promotion-modal');
    if (existing) existing.remove();

    const modal = document.createElement('div');
    modal.className = 'ch-promotion-modal';
    modal.innerHTML = `
      <div class="ch-prom-header">
        <div class="ch-prom-crown">👑</div>
        <div class="ch-prom-title">${isAr ? 'ترقية الجندي الملكي' : 'Pawn Promotion'}</div>
      </div>
      <div class="ch-prom-options">
        <!-- Queen (وزيرة) -->
        <button class="ch-prom-card prom-queen" data-piece="Q" type="button">
          <div class="ch-prom-ico">
            <img src="img/chess/${color}Q.png" alt="Queen" style="width:46px; height:46px; object-fit:contain; filter:drop-shadow(0 4px 8px rgba(0,0,0,0.6));" />
          </div>
          <span class="ch-prom-name">${isAr ? 'وزيرة' : 'Queen'}</span>
        </button>

        <!-- Knight (حصان) -->
        <button class="ch-prom-card prom-knight" data-piece="N" type="button">
          <div class="ch-prom-ico">
            <img src="img/chess/${color}N.png" alt="Knight" style="width:46px; height:46px; object-fit:contain; filter:drop-shadow(0 4px 8px rgba(0,0,0,0.6));" />
          </div>
          <span class="ch-prom-name">${isAr ? 'حصان' : 'Knight'}</span>
        </button>

        <!-- Rook (قلعة) -->
        <button class="ch-prom-card prom-rook" data-piece="R" type="button">
          <div class="ch-prom-ico">
            <img src="img/chess/${color}R.png" alt="Rook" style="width:46px; height:46px; object-fit:contain; filter:drop-shadow(0 4px 8px rgba(0,0,0,0.6));" />
          </div>
          <span class="ch-prom-name">${isAr ? 'قلعة' : 'Rook'}</span>
        </button>

        <!-- Bishop (ضابط / فيل) -->
        <button class="ch-prom-card prom-bishop" data-piece="B" type="button">
          <div class="ch-prom-ico">
            <img src="img/chess/${color}B.png" alt="Bishop" style="width:46px; height:46px; object-fit:contain; filter:drop-shadow(0 4px 8px rgba(0,0,0,0.6));" />
          </div>
          <span class="ch-prom-name">${isAr ? 'ضابط' : 'Bishop'}</span>
        </button>
      </div>
    `;

    modal.querySelectorAll('.ch-prom-card').forEach(btn => {
      btn.onclick = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const chosen = btn.dataset.piece;
        modal.remove();
        toMove.promotion = chosen;
        ChessGame.makeMove(from, toMove);
      };
    });

    overlay.appendChild(modal);
  },

  /* ---------------- UNDO MOVE ---------------- */
  undoMove() {
    if (!ChessGame.active || ChessGame.history.length === 0 || ChessGame.winner) return;

    // In AI mode, undo 2 plies (both AI move and player's move)
    const undoCount = (ChessGame.mode === 'ai' && ChessGame.history.length >= 2) ? 2 : 1;

    for (let u = 0; u < undoCount; u++) {
      const last = ChessGame.history.pop();
      if (!last) break;

      // Revert piece to original square
      ChessGame.board[last.from.r][last.from.c] = last.piece;

      // Restore captured piece or en passant
      if (last.isEnPassant) {
        ChessGame.board[last.to.r][last.to.c] = null;
        const capturedPawnRow = (last.piece[0] === 'w') ? (last.to.r + 1) : (last.to.r - 1);
        const oppColor = (last.piece[0] === 'w') ? 'b' : 'w';
        ChessGame.board[capturedPawnRow][last.to.c] = oppColor + 'P';
        ChessGame.captured[last.piece[0]].pop();
        if (ChessGame.dockedSidePieces[oppColor].length > 0) {
          ChessGame.dockedSidePieces[oppColor].pop();
        }
      } else {
        ChessGame.board[last.to.r][last.to.c] = last.captured;
        if (last.captured) {
          ChessGame.captured[last.piece[0]].pop();
          const oppColor = last.captured[0];
          if (ChessGame.dockedSidePieces[oppColor].length > 0) {
            ChessGame.dockedSidePieces[oppColor].pop();
          }
        }
      }
      ChessGame.flyingCapturedPieces = [];

      // Revert castling rook
      if (last.isCastle) {
        const row = last.from.r;
        if (last.to.c === 6) { // Kingside
          const rook = ChessGame.board[row][5];
          ChessGame.board[row][5] = null;
          ChessGame.board[row][7] = rook;
        } else if (last.to.c === 2) { // Queenside
          const rook = ChessGame.board[row][3];
          ChessGame.board[row][3] = null;
          ChessGame.board[row][0] = rook;
        }
      }

      // Restore flags
      ChessGame.castling = last.castling;
      ChessGame.enPassant = last.enPassant;
      ChessGame.halfMoveClock = last.halfMoveClock;
      ChessGame.turn = last.piece[0];
    }

    ChessGame.selectedSquare = null;
    ChessGame.legalMoves = [];
    ChessGame.updateCheckStatus();
    ChessGame.updateHUD();
    if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
  },

  /* ---------------- RULES & FAST MOVE GENERATION ---------------- */
  // Ultra-optimized in-place evaluation without garbage collection lag (<0.02ms)
  getLegalMoves(r, c, board, color) {
    const pseudo = ChessGame.getPseudoLegalMoves(r, c, board, color);
    const valid = [];
    const piece = board[r][c];

    for (let i = 0; i < pseudo.length; i++) {
      const m = pseudo[i];
      const destPiece = board[m.r][m.c];

      // Mutate board in-place
      board[r][c] = null;
      let enPawnRow = -1;
      let enPawn = null;
      if (m.isEnPassant) {
        enPawnRow = (color === 'w') ? (m.r + 1) : (m.r - 1);
        enPawn = board[enPawnRow][m.c];
        board[enPawnRow][m.c] = null;
      }
      board[m.r][m.c] = m.promotion ? (color + m.promotion) : piece;

      const inCheck = ChessGame.isKingInCheck(color, board);

      // Revert board in-place
      board[r][c] = piece;
      board[m.r][m.c] = destPiece;
      if (m.isEnPassant && enPawnRow >= 0) {
        board[enPawnRow][m.c] = enPawn;
      }

      if (!inCheck) {
        valid.push(m);
      }
    }

    return valid;
  },

  getPseudoLegalMoves(r, c, board, color) {
    const piece = board[r][c];
    if (!piece || piece[0] !== color) return [];
    const type = piece[1];
    const moves = [];

    const oppColor = (color === 'w') ? 'b' : 'w';

    // 1. PAWN (الجندي)
    if (type === 'P') {
      const fwd = (color === 'w') ? -1 : 1;
      const startRank = (color === 'w') ? 6 : 1;

      // 1 square forward
      const f1r = r + fwd;
      if (f1r >= 0 && f1r < 8 && !board[f1r][c]) {
        moves.push({ r: f1r, c: c, isCapture: false });

        // 2 squares forward from start rank
        const f2r = r + fwd * 2;
        if (r === startRank && !board[f2r][c]) {
          moves.push({ r: f2r, c: c, isCapture: false });
        }
      }

      // Diagonal Captures
      [-1, 1].forEach(dc => {
        const tr = r + fwd;
        const tc = c + dc;
        if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = board[tr][tc];
          if (target && target[0] === oppColor) {
            moves.push({ r: tr, c: tc, isCapture: true });
          }
          // En Passant
          if (ChessGame.enPassant && ChessGame.enPassant.r === tr && ChessGame.enPassant.c === tc) {
            moves.push({ r: tr, c: tc, isCapture: true, isEnPassant: true });
          }
        }
      });
    }

    // 2. KNIGHT (الحصان الأسطوري - قفزات L)
    else if (type === 'N') {
      const knightOffsets = [
        [-2, -1], [-2, 1], [-1, -2], [-1, 2],
        [1, -2],  [1, 2],  [2, -1],  [2, 1]
      ];
      knightOffsets.forEach(([dr, dc]) => {
        const tr = r + dr, tc = c + dc;
        if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = board[tr][tc];
          if (!target) {
            moves.push({ r: tr, c: tc, isCapture: false });
          } else if (target[0] === oppColor) {
            moves.push({ r: tr, c: tc, isCapture: true });
          }
        }
      });
    }

    // 3. BISHOP (الفيل - أقطار)
    else if (type === 'B') {
      const dirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
      dirs.forEach(([dr, dc]) => {
        let tr = r + dr, tc = c + dc;
        while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = board[tr][tc];
          if (!target) {
            moves.push({ r: tr, c: tc, isCapture: false });
          } else {
            if (target[0] === oppColor) moves.push({ r: tr, c: tc, isCapture: true });
            break;
          }
          tr += dr; tc += dc;
        }
      });
    }

    // 4. ROOK (القلعة - خطوط مستقيمة)
    else if (type === 'R') {
      const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
      dirs.forEach(([dr, dc]) => {
        let tr = r + dr, tc = c + dc;
        while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = board[tr][tc];
          if (!target) {
            moves.push({ r: tr, c: tc, isCapture: false });
          } else {
            if (target[0] === oppColor) moves.push({ r: tr, c: tc, isCapture: true });
            break;
          }
          tr += dr; tc += dc;
        }
      });
    }

    // 5. QUEEN (الوزيرة - 8 اتجاهات)
    else if (type === 'Q') {
      const dirs = [
        [-1, 0], [1, 0], [0, -1], [0, 1],
        [-1, -1], [-1, 1], [1, -1], [1, 1]
      ];
      dirs.forEach(([dr, dc]) => {
        let tr = r + dr, tc = c + dc;
        while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = board[tr][tc];
          if (!target) {
            moves.push({ r: tr, c: tc, isCapture: false });
          } else {
            if (target[0] === oppColor) moves.push({ r: tr, c: tc, isCapture: true });
            break;
          }
          tr += dr; tc += dc;
        }
      });
    }

    // 6. KING (الملك - خطوة في أي اتجاه + التبييت)
    else if (type === 'K') {
      const dirs = [
        [-1, 0], [1, 0], [0, -1], [0, 1],
        [-1, -1], [-1, 1], [1, -1], [1, 1]
      ];
      dirs.forEach(([dr, dc]) => {
        const tr = r + dr, tc = c + dc;
        if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          const target = board[tr][tc];
          if (!target) {
            moves.push({ r: tr, c: tc, isCapture: false });
          } else if (target[0] === oppColor) {
            moves.push({ r: tr, c: tc, isCapture: true });
          }
        }
      });

      // CASTLING (التبييت الملكي)
      const rank = (color === 'w') ? 7 : 0;
      if (r === rank && c === 4 && !ChessGame.isKingInCheck(color, board)) {
        // Kingside O-O
        const canCastleK = (color === 'w') ? ChessGame.castling.wK : ChessGame.castling.bK;
        if (canCastleK && !board[rank][5] && !board[rank][6] && board[rank][7] === color + 'R') {
          if (!ChessGame.isSquareAttacked(rank, 5, oppColor, board) && !ChessGame.isSquareAttacked(rank, 6, oppColor, board)) {
            moves.push({ r: rank, c: 6, isCapture: false, isCastle: true });
          }
        }

        // Queenside O-O-O
        const canCastleQ = (color === 'w') ? ChessGame.castling.wQ : ChessGame.castling.bQ;
        if (canCastleQ && !board[rank][1] && !board[rank][2] && !board[rank][3] && board[rank][0] === color + 'R') {
          if (!ChessGame.isSquareAttacked(rank, 3, oppColor, board) && !ChessGame.isSquareAttacked(rank, 2, oppColor, board)) {
            moves.push({ r: rank, c: 2, isCapture: false, isCastle: true });
          }
        }
      }
    }

    return moves;
  },

  /* ---------------- CHECK & ATTACK VALIDATION ---------------- */
  findKing(color, board) {
    const target = color + 'K';
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] === target) return { r, c };
      }
    }
    return null;
  },

  isKingInCheck(color, board) {
    const kingPos = ChessGame.findKing(color, board);
    if (!kingPos) return false;
    const oppColor = (color === 'w') ? 'b' : 'w';
    return ChessGame.isSquareAttacked(kingPos.r, kingPos.c, oppColor, board);
  },

  isSquareAttacked(r, c, byColor, board) {
    // 1. Attacked by Pawns
    const pawnFwd = (byColor === 'w') ? -1 : 1;
    // An attacking pawn must come from row (r - pawnFwd)
    const attackerPawnRow = r - pawnFwd;
    if (attackerPawnRow >= 0 && attackerPawnRow < 8) {
      if (c - 1 >= 0 && board[attackerPawnRow][c - 1] === byColor + 'P') return true;
      if (c + 1 < 8 && board[attackerPawnRow][c + 1] === byColor + 'P') return true;
    }

    // 2. Attacked by Knights
    const knightOffsets = [
      [-2, -1], [-2, 1], [-1, -2], [-1, 2],
      [1, -2],  [1, 2],  [2, -1],  [2, 1]
    ];
    for (const [dr, dc] of knightOffsets) {
      const tr = r + dr, tc = c + dc;
      if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
        if (board[tr][tc] === byColor + 'N') return true;
      }
    }

    // 3. Attacked by Bishops / Queens (Diagonals)
    const diagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];
    for (const [dr, dc] of diagDirs) {
      let tr = r + dr, tc = c + dc;
      while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
        const piece = board[tr][tc];
        if (piece) {
          if (piece === byColor + 'B' || piece === byColor + 'Q') return true;
          break;
        }
        tr += dr; tc += dc;
      }
    }

    // 4. Attacked by Rooks / Queens (Orthogonals)
    const orthoDirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (const [dr, dc] of orthoDirs) {
      let tr = r + dr, tc = c + dc;
      while (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
        const piece = board[tr][tc];
        if (piece) {
          if (piece === byColor + 'R' || piece === byColor + 'Q') return true;
          break;
        }
        tr += dr; tc += dc;
      }
    }

    // 5. Attacked by King (1 square adjacent)
    for (let dr = -1; dr <= 1; dr++) {
      for (let dc = -1; dc <= 1; dc++) {
        if (dr === 0 && dc === 0) continue;
        const tr = r + dr, tc = c + dc;
        if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
          if (board[tr][tc] === byColor + 'K') return true;
        }
      }
    }

    return false;
  },

  hasAnyLegalMoves(color, board) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] && board[r][c][0] === color) {
          const legal = ChessGame.getLegalMoves(r, c, board, color);
          if (legal.length > 0) return true;
        }
      }
    }
    return false;
  },

  updateCheckStatus() {
    const kingPos = ChessGame.findKing(ChessGame.turn, ChessGame.board);
    const inCheck = ChessGame.isKingInCheck(ChessGame.turn, ChessGame.board);
    ChessGame.checkState = {
      inCheck: inCheck,
      kingSquare: inCheck ? kingPos : null
    };
  },

  cloneBoard(board) {
    return board.map(row => row.slice());
  },

  /* ---------------- MUJIB AI ENGINE (ALPHA-BETA MINIMAX) ---------------- */
  aiPlay() {
    if (!ChessGame.active || ChessGame.winner) return;

    const aiColor = ChessGame.turn;
    const allMoves = [];

    // Collect all legal moves
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (ChessGame.board[r][c] && ChessGame.board[r][c][0] === aiColor) {
          const legal = ChessGame.getLegalMoves(r, c, ChessGame.board, aiColor);
          legal.forEach(m => allMoves.push({ from: { r, c }, to: m }));
        }
      }
    }

    if (allMoves.length === 0) return;

    // Move Ordering: Captures and Promotions first
    allMoves.sort((a, b) => {
      const scoreA = (a.to.isCapture ? 10 : 0) + (a.to.isPromotion ? 20 : 0);
      const scoreB = (b.to.isCapture ? 10 : 0) + (b.to.isPromotion ? 20 : 0);
      return scoreB - scoreA;
    });

    let bestMove = allMoves[0];

    // Difficulty Search Depth
    const depth = (ChessGame.level === 1) ? 1 : (ChessGame.level === 2 ? 2 : 3);

    let bestVal = -Infinity;
    for (const move of allMoves) {
      const nextBoard = ChessGame.cloneBoard(ChessGame.board);
      const piece = nextBoard[move.from.r][move.from.c];
      nextBoard[move.from.r][move.from.c] = null;
      nextBoard[move.to.r][move.to.c] = move.to.promotion ? (aiColor + move.to.promotion) : piece;

      const oppColor = (aiColor === 'w') ? 'b' : 'w';
      // Standard minimax evaluates from aiColor's perspective without inversion!
      const val = ChessGame.minimax(nextBoard, depth - 1, -Infinity, Infinity, oppColor, aiColor);

      // Add tactical bonus for check, captures, and checkmate
      let tacticalBonus = 0;
      if (move.to.isCapture) tacticalBonus += 15;
      if (move.to.promotion) tacticalBonus += 80;
      if (ChessGame.isKingInCheck(oppColor, nextBoard)) tacticalBonus += 25;

      // Jitter scaled by level: Level 1 has high noise (plays casually), Level 3 has pure optimal evaluation
      const jitter = (ChessGame.level === 1) ? (Math.random() * 90 - 45) : (ChessGame.level === 2 ? (Math.random() * 12 - 6) : 0);
      const totalScore = val + tacticalBonus + jitter;

      if (totalScore > bestVal) {
        bestVal = totalScore;
        bestMove = move;
      }
    }

    ChessGame.makeMove(bestMove.from, bestMove.to);
  },

  minimax(board, depth, alpha, beta, curTurn, maxColor) {
    if (depth <= 0) {
      return ChessGame.evaluateBoard(board, maxColor);
    }

    const allMoves = [];
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] && board[r][c][0] === curTurn) {
          const legal = ChessGame.getLegalMoves(r, c, board, curTurn);
          legal.forEach(m => allMoves.push({ from: { r, c }, to: m }));
        }
      }
    }

    if (allMoves.length === 0) {
      if (ChessGame.isKingInCheck(curTurn, board)) {
        return (curTurn === maxColor) ? -30000 : 30000; // Checkmate
      }
      return 0; // Stalemate
    }

    // Move Ordering
    allMoves.sort((a, b) => (b.to.isCapture ? 1 : 0) - (a.to.isCapture ? 1 : 0));

    if (curTurn === maxColor) {
      let maxEval = -Infinity;
      for (const m of allMoves) {
        const nextBoard = ChessGame.cloneBoard(board);
        const p = nextBoard[m.from.r][m.from.c];
        nextBoard[m.from.r][m.from.c] = null;
        nextBoard[m.to.r][m.to.c] = m.to.promotion ? (curTurn + 'Q') : p;

        const oppColor = (curTurn === 'w') ? 'b' : 'w';
        const evalVal = ChessGame.minimax(nextBoard, depth - 1, alpha, beta, oppColor, maxColor);
        maxEval = Math.max(maxEval, evalVal);
        alpha = Math.max(alpha, evalVal);
        if (beta <= alpha) break;
      }
      return maxEval;
    } else {
      let minEval = Infinity;
      for (const m of allMoves) {
        const nextBoard = ChessGame.cloneBoard(board);
        const p = nextBoard[m.from.r][m.from.c];
        nextBoard[m.from.r][m.from.c] = null;
        nextBoard[m.to.r][m.to.c] = m.to.promotion ? (curTurn + 'Q') : p;

        const oppColor = (curTurn === 'w') ? 'b' : 'w';
        const evalVal = ChessGame.minimax(nextBoard, depth - 1, alpha, beta, oppColor, maxColor);
        minEval = Math.min(minEval, evalVal);
        beta = Math.min(beta, evalVal);
        if (beta <= alpha) break;
      }
      return minEval;
    }
  },

  evaluateBoard(board, perspectiveColor) {
    let score = 0;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (!piece) continue;

        const color = piece[0];
        const type = piece[1].toLowerCase();
        let val = ChessGame.PIECE_VALS[type] || 0;

        // Piece-Square Positional Bonus
        const mapR = (color === 'w') ? r : (7 - r);
        let pstBonus = 0;
        if (type === 'p') pstBonus = ChessGame.PST_PAWN[mapR][c];
        else if (type === 'n') pstBonus = ChessGame.PST_KNIGHT[mapR][c];
        else if (type === 'b') pstBonus = ChessGame.PST_BISHOP[mapR][c];
        else if (type === 'r') pstBonus = ChessGame.PST_ROOK[mapR][c];
        else if (type === 'q') pstBonus = ChessGame.PST_QUEEN[mapR][c];
        else if (type === 'k') pstBonus = ChessGame.PST_KING_MID[mapR][c];

        val += pstBonus;

        if (color === 'w') score += val;
        else score -= val;
      }
    }

    return (perspectiveColor === 'w') ? score : -score;
  },

  /* ---------------- ANIMATION & RENDER LOOP ---------------- */
  startAnimationLoop() {
    if (ChessGame.animId) cancelAnimationFrame(ChessGame.animId);

    const render = () => {
      if (!ChessGame.active) return;
      ChessGame.pulsePhase += 0.055;

      ChessGame.drawBoard();
      ChessGame.drawPieces();

      ChessGame.animId = requestAnimationFrame(render);
    };

    ChessGame.animId = requestAnimationFrame(render);
  },

  /* ---------------- DRAW BOARD CANVAS ---------------- */
  drawBoard() {
    const ctx = ChessGame.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, 600, 600);

    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const isFlipped = (ChessGame.playerColor === 'b');

    // Expanded Board to screen edges: 584x584 with 73px squares and ultra-thin golden border!
    // "الان الشطرنج وسع اللوح ليصل الى طرف الشاشة واجعل حافة اللوح نحيفة جدا لكي يتوسع الملعب وتكبر الخلايا وكذلك القطع"
    const boardLeft = 8;
    const boardTop = 8;
    const boardArea = 584;
    const sqSize = 73; // 584 / 8 = 73px

    // 1. Sleek Outer Minimalist Bezel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 600, 600);

    // 2. Ultra-Thin Sleek Golden Border around 8x8 Chessboard
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.0;
    ctx.strokeRect(boardLeft - 1, boardTop - 1, boardArea + 2, boardArea + 2);

    // 3. 64 Squares (Obsidian & Pearl Ivory Tiles)
    const files = isFlipped
      ? ['H', 'G', 'F', 'E', 'D', 'C', 'B', 'A']
      : ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];

    const ranks = isFlipped
      ? ['1', '2', '3', '4', '5', '6', '7', '8']
      : ['8', '7', '6', '5', '4', '3', '2', '1'];

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isLight = (r + c) % 2 === 0;
        const x = boardLeft + c * sqSize;
        const y = boardTop + r * sqSize;

        const boardR = isFlipped ? (7 - r) : r;
        const boardC = isFlipped ? (7 - c) : c;

        // Base Tile Color (100% Black & 100% White as requested)
        ctx.fillStyle = isLight ? '#ffffff' : '#000000';
        ctx.fillRect(x, y, sqSize, sqSize);

        // Engrave Rank Number on column 0
        if (c === 0) {
          ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.75)' : 'rgba(255, 255, 255, 0.85)';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'left';
          ctx.textBaseline = 'top';
          ctx.fillText(ranks[r], x + 4, y + 4);
        }

        // Engrave File Letter on rank 7
        if (r === 7) {
          ctx.fillStyle = isLight ? 'rgba(0, 0, 0, 0.75)' : 'rgba(255, 255, 255, 0.85)';
          ctx.font = 'bold 11px sans-serif';
          ctx.textAlign = 'right';
          ctx.textBaseline = 'bottom';
          ctx.fillText(files[c], x + sqSize - 4, y + sqSize - 3);
        }

        // Highlight Last Move Squares
        if (ChessGame.history.length > 0) {
          const lastMove = ChessGame.history[ChessGame.history.length - 1];
          if ((lastMove.from.r === boardR && lastMove.from.c === boardC) ||
              (lastMove.to.r === boardR && lastMove.to.c === boardC)) {
            ctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
            ctx.fillRect(x, y, sqSize, sqSize);
          }
        }

        // Highlight Check on King Square (كش ملك!)
        if (ChessGame.checkState.inCheck && ChessGame.checkState.kingSquare) {
          if (ChessGame.checkState.kingSquare.r === boardR && ChessGame.checkState.kingSquare.c === boardC) {
            const pulse = (Math.sin(ChessGame.pulsePhase * 4) + 1) * 0.5;
            ctx.save();
            ctx.fillStyle = `rgba(239, 68, 68, ${0.45 + pulse * 0.35})`;
            ctx.fillRect(x, y, sqSize, sqSize);
            ctx.strokeStyle = '#ef4444';
            ctx.lineWidth = 3;
            ctx.strokeRect(x + 2, y + 2, sqSize - 4, sqSize - 4);
            ctx.restore();
          }
        }

        // Highlight Selected Piece Square
        if (ChessGame.selectedSquare && ChessGame.selectedSquare.r === boardR && ChessGame.selectedSquare.c === boardC) {
          const pSin = (Math.sin(ChessGame.pulsePhase * 3.5) + 1) * 0.5;
          ctx.save();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.fillRect(x, y, sqSize, sqSize);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.5 + pSin * 1.5;
          ctx.strokeRect(x + 2, y + 2, sqSize - 4, sqSize - 4);
          ctx.restore();
        }

        // Highlight Opponent Selected Piece Square in Wi-Fi
        if (ChessGame.opponentSelectedSquare && ChessGame.opponentSelectedSquare.r === boardR && ChessGame.opponentSelectedSquare.c === boardC) {
          const pSin = (Math.sin(ChessGame.pulsePhase * 3.5) + 1) * 0.5;
          ctx.save();
          ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.fillRect(x, y, sqSize, sqSize);
          ctx.strokeStyle = '#38bdf8';
          ctx.lineWidth = 2.5 + pSin * 1.5;
          ctx.strokeRect(x + 2, y + 2, sqSize - 4, sqSize - 4);
          ctx.restore();
        }
      }
    }

    // 6. Illuminated Destination Targets
    if (ChessGame.selectedSquare && ChessGame.legalMoves.length > 0) {
      ChessGame.drawIlluminatedTargets(ctx, boardLeft, boardTop, sqSize, ChessGame.legalMoves);
    } else if (ChessGame.opponentSelectedSquare && ChessGame.opponentLegalMoves && ChessGame.opponentLegalMoves.length > 0) {
      ChessGame.drawIlluminatedTargets(ctx, boardLeft, boardTop, sqSize, ChessGame.opponentLegalMoves);
    }
  },

  /* ---------------- ILLUMINATED TARGETS DRAWING (نقاط دائرية كأنها لؤلؤ) ---------------- */
  drawIlluminatedTargets(ctx, boardLeft, boardTop, sqSize, targetMoves = ChessGame.legalMoves) {
    const pulse = (Math.sin(ChessGame.pulsePhase * 4) + 1) * 0.5;
    const isFlipped = (ChessGame.playerColor === 'b');

    targetMoves.forEach(m => {
      const dispR = isFlipped ? (7 - m.r) : m.r;
      const dispC = isFlipped ? (7 - m.c) : m.c;

      const cx = boardLeft + (dispC + 0.5) * sqSize;
      const cy = boardTop + (dispR + 0.5) * sqSize;
      const x = boardLeft + dispC * sqSize;
      const y = boardTop + dispR * sqSize;

      ctx.save();

      if (m.isCapture) {
        // High-Voltage Ruby Hazard Lock for Captures with Ruby Pearl Bead
        ctx.fillStyle = `rgba(239, 68, 68, ${0.18 + pulse * 0.14})`;
        ctx.fillRect(x, y, sqSize, sqSize);

        // Spherical 3D Ruby Pearl Bead
        const pearlR = sqSize * 0.16;
        ctx.save();
        ctx.shadowColor = 'rgba(239, 68, 68, 0.65)';
        ctx.shadowBlur = 8 + pulse * 4;
        const rubyGrad = ctx.createRadialGradient(
          cx - pearlR * 0.35, cy - pearlR * 0.35, pearlR * 0.08,
          cx, cy, pearlR
        );
        rubyGrad.addColorStop(0, '#ffffff');
        rubyGrad.addColorStop(0.3, '#fca5a5');
        rubyGrad.addColorStop(0.7, '#dc2626');
        rubyGrad.addColorStop(1, '#7f1d1d');
        ctx.fillStyle = rubyGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, pearlR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Pulsing ruby ring & target corners
        ctx.strokeStyle = `rgba(244, 63, 94, ${0.7 + pulse * 0.3})`;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.arc(cx, cy, sqSize * 0.36 + pulse * 2, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = '#fda4af';
        ctx.lineWidth = 2.0;
        const bLen = 8;
        ctx.beginPath(); ctx.moveTo(x + 4, y + 4 + bLen); ctx.lineTo(x + 4, y + 4); ctx.lineTo(x + 4 + bLen, y + 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + sqSize - 4 - bLen, y + 4); ctx.lineTo(x + sqSize - 4, y + 4); ctx.lineTo(x + sqSize - 4, y + 4 + bLen); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + 4, y + sqSize - 4 - bLen); ctx.lineTo(x + 4, y + sqSize - 4); ctx.lineTo(x + 4 + bLen, y + sqSize - 4); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(x + sqSize - 4 - bLen, y + sqSize - 4); ctx.lineTo(x + sqSize - 4, y + sqSize - 4); ctx.lineTo(x + sqSize - 4, y + sqSize - 4 - bLen); ctx.stroke();
      } else if (m.isCastle) {
        // Emerald Castle Pearl
        const pearlR = sqSize * 0.16;
        ctx.fillStyle = `rgba(16, 185, 129, ${0.16 + pulse * 0.12})`;
        ctx.fillRect(x, y, sqSize, sqSize);

        ctx.save();
        ctx.shadowColor = 'rgba(16, 185, 129, 0.6)';
        ctx.shadowBlur = 8;
        const emeraldGrad = ctx.createRadialGradient(
          cx - pearlR * 0.35, cy - pearlR * 0.35, pearlR * 0.08,
          cx, cy, pearlR
        );
        emeraldGrad.addColorStop(0, '#ffffff');
        emeraldGrad.addColorStop(0.35, '#6ee7b7');
        emeraldGrad.addColorStop(0.75, '#059669');
        emeraldGrad.addColorStop(1, '#064e3b');
        ctx.fillStyle = emeraldGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, pearlR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 2.0;
        ctx.beginPath();
        ctx.arc(cx, cy, sqSize * 0.30, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        // LUSTROUS 3D PEARL BEAD (نقاط دائرية كأنها لؤلؤ فاخر)
        const pearlR = sqSize * 0.15; // ~11px exquisite pearl sphere

        // Subtle tile warmth
        ctx.fillStyle = `rgba(245, 158, 11, ${0.10 + pulse * 0.08})`;
        ctx.fillRect(x, y, sqSize, sqSize);

        // Soft ambient drop shadow underneath pearl
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.55)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 3;

        // Spherical Pearl 3D radial gradient
        const pearlGrad = ctx.createRadialGradient(
          cx - pearlR * 0.35, cy - pearlR * 0.35, pearlR * 0.08,
          cx, cy, pearlR
        );
        pearlGrad.addColorStop(0, '#ffffff');       // Specular glint
        pearlGrad.addColorStop(0.25, '#f8fafc');    // Lustrous sheen
        pearlGrad.addColorStop(0.60, '#e2e8f0');    // Pure ivory pearl body
        pearlGrad.addColorStop(0.88, '#cbd5e1');    // Shading contour
        pearlGrad.addColorStop(1, '#94a3b8');       // Iridescent rim

        ctx.fillStyle = pearlGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, pearlR, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Shimmering pearl rim
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
        ctx.lineWidth = 1.3;
        ctx.beginPath();
        ctx.arc(cx, cy, pearlR, 0, Math.PI * 2);
        ctx.stroke();

        // Pinpoint specular glint
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(cx - pearlR * 0.35, cy - pearlR * 0.35, pearlR * 0.22, 0, Math.PI * 2);
        ctx.fill();

        // Pulsing iridescent halo ring around pearl
        const haloR = pearlR + 5 + pulse * 3;
        ctx.strokeStyle = `rgba(254, 240, 138, ${0.45 + pulse * 0.35})`;
        ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.arc(cx, cy, haloR, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    });
  },

  /* ---------------- DRAW 3D LEGENDARY PIECES ---------------- */
  drawPieces() {
    const ctx = ChessGame.ctx;
    if (!ctx) return;

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    const boardLeft = 8;
    const boardTop = 8;
    const sqSize = 73;
    const isFlipped = (ChessGame.playerColor === 'b');

    // 1. Active Board Pieces
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = ChessGame.board[r][c];
        if (!piece) continue;

        // Skip drawing the piece if it is currently in sliding animation to this destination
        if (ChessGame.animatingPiece && ChessGame.animatingPiece.to.r === r && ChessGame.animatingPiece.to.c === c) {
          continue;
        }

        const dispR = isFlipped ? (7 - r) : r;
        const dispC = isFlipped ? (7 - c) : c;

        const cx = boardLeft + (dispC + 0.5) * sqSize;
        const cy = boardTop + (dispR + 0.5) * sqSize - 6;

        const isSelected = ChessGame.selectedSquare && (ChessGame.selectedSquare.r === r && ChessGame.selectedSquare.c === c);
        const hoverY = isSelected ? -6 : 0;

        // Glowing pulsating red aura if this piece is the King in Check!
        const isKingInDanger = (ChessGame.checkState.inCheck && ChessGame.checkState.kingSquare &&
          ChessGame.checkState.kingSquare.r === r && ChessGame.checkState.kingSquare.c === c);

        if (isKingInDanger) {
          const pulse = (Math.sin(ChessGame.pulsePhase * 5) + 1) * 0.5;
          ctx.save();
          const auraGrad = ctx.createRadialGradient(cx, cy, 6, cx, cy, sqSize * 0.75);
          auraGrad.addColorStop(0, `rgba(239, 68, 68, ${0.85 + pulse * 0.15})`);
          auraGrad.addColorStop(0.45, `rgba(220, 38, 38, ${0.5 + pulse * 0.3})`);
          auraGrad.addColorStop(1, 'rgba(239, 68, 68, 0)');
          ctx.fillStyle = auraGrad;
          ctx.beginPath();
          ctx.arc(cx, cy, sqSize * 0.75, 0, Math.PI * 2);
          ctx.fill();

          // High-visibility beacon ring
          ctx.strokeStyle = `rgba(255, 120, 120, ${0.75 + pulse * 0.25})`;
          ctx.lineWidth = 3.5;
          ctx.beginPath();
          ctx.arc(cx, cy, sqSize * (0.36 + pulse * 0.08), 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }

        ChessGame.render3DPiece(ctx, cx, cy + hoverY, 88, piece, isSelected, 0, isKingInDanger);
      }
    }

    // 2. Docked Flank Pieces (Black casualties in Top tray, White casualties in Bottom tray)
    for (let i = 0; i < ChessGame.dockedSidePieces.b.length; i++) {
      const p = ChessGame.dockedSidePieces.b[i];
      ChessGame.render3DPiece(ctx, p.x, p.y, 30, p.piece, false);
    }
    for (let i = 0; i < ChessGame.dockedSidePieces.w.length; i++) {
      const p = ChessGame.dockedSidePieces.w[i];
      ChessGame.render3DPiece(ctx, p.x, p.y, 30, p.piece, false);
    }

    // 3. Render Captured Pieces in Topple & Flight Animation
    // "عندما تقتل قطعة لاعب قطعة الخصم تنقلب على جنب ثم تطير الى جانب الشطرنج"
    const now = performance.now();
    for (let i = 0; i < ChessGame.flyingCapturedPieces.length; i++) {
      const item = ChessGame.flyingCapturedPieces[i];
      const elapsed = now - item.startTime;

      if (elapsed <= item.toppleDuration) {
        // Phase 1: Topple onto its side on the square (تنقلب على جنب)
        const p = Math.min(1, elapsed / item.toppleDuration);
        const easeFall = p * p;
        const toppleAngle = item.tiltSign * (Math.PI / 2) * easeFall;
        const sinkY = easeFall * 6;

        ChessGame.render3DPiece(ctx, item.startX, item.startY + sinkY, 80, item.piece, false, toppleAngle);
      } else if (elapsed < item.totalDuration) {
        // Phase 2: Soar in 3D arc to Top or Bottom Tray (ثم تطير الى جانب الشطرنج)
        const flightElapsed = elapsed - item.toppleDuration;
        const t = Math.min(1, flightElapsed / item.flightDuration);
        const smoothT = (1 - Math.cos(t * Math.PI)) * 0.5;

        const curX = item.startX + (item.targetX - item.startX) * smoothT;
        const curY = item.startY + (item.targetY - item.startY) * smoothT;
        const arcLift = -Math.sin(t * Math.PI) * 60;
        const curSize = 78 + (28 - 78) * smoothT;
        const rotAngle = item.tiltSign * (Math.PI / 2) * (1 - smoothT);

        // Ground shadow during flight
        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${0.45 * (1 - Math.sin(t * Math.PI) * 0.5)})`;
        ctx.beginPath();
        ctx.ellipse(curX, curY + 6, curSize * 0.35, curSize * 0.12, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        ChessGame.render3DPiece(ctx, curX, curY + arcLift, curSize, item.piece, true, rotAngle);
      } else {
        // Dock into final slot!
        item.landed = true;
        ChessGame.dockedSidePieces[item.color].push({
          piece: item.piece,
          x: item.targetX,
          y: item.targetY
        });
      }
    }
    ChessGame.flyingCapturedPieces = ChessGame.flyingCapturedPieces.filter(p => !p.landed);

    // 4. Render Attacking Piece Slide on Board
    if (ChessGame.animatingPiece) {
      const ap = ChessGame.animatingPiece;
      const elapsed = now - ap.startTime;
      const t = Math.min(1, elapsed / ap.duration);
      const smoothT = (1 - Math.cos(t * Math.PI)) * 0.5;

      const fromDispR = isFlipped ? (7 - ap.from.r) : ap.from.r;
      const fromDispC = isFlipped ? (7 - ap.from.c) : ap.from.c;
      const toDispR = isFlipped ? (7 - ap.to.r) : ap.to.r;
      const toDispC = isFlipped ? (7 - ap.to.c) : ap.to.c;

      const fromX = boardLeft + (fromDispC + 0.5) * sqSize;
      const fromY = boardTop + (fromDispR + 0.5) * sqSize;
      const toX = boardLeft + (toDispC + 0.5) * sqSize;
      const toY = boardTop + (toDispR + 0.5) * sqSize;

      const curX = fromX + (toX - fromX) * smoothT;
      const curY = fromY + (toY - fromY) * smoothT;
      const arcLift = -Math.sin(t * Math.PI) * 14;

      ChessGame.render3DPiece(ctx, curX, curY + arcLift, 104, ap.piece, true);

      if (t >= 1) {
        ChessGame.animatingPiece = null;
      }
    }
  },

  /* ---------------- 3D PIECE RENDERER (CUTOUT SPRITES) ---------------- */
  render3DPiece(ctx, x, y, size, pieceStr, isElevated, rotationAngle = 0, isDanger = false) {
    if (!pieceStr) return;
    ChessGame.loadPieceImages();
    ctx.save();
    ctx.translate(x, y);

    if (rotationAngle) {
      ctx.rotate(rotationAngle);
    }

    // 1. Soft Realistic Drop-Shadow Grounding the Piece Plinth
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.ellipse(0, size * 0.42, size * (isElevated ? 0.38 : 0.34), size * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. High-visibility Aura for Check Danger or Selected State
    if (isDanger) {
      const pSin = (Math.sin(ChessGame.pulsePhase * 5) + 1) * 0.5;
      ctx.shadowColor = '#ef4444';
      ctx.shadowBlur = 24 + pSin * 16;
    } else if (isElevated) {
      ctx.shadowColor = 'rgba(251, 191, 36, 0.75)';
      ctx.shadowBlur = 18;
    } else {
      ctx.shadowColor = 'transparent';
      ctx.shadowBlur = 0;
    }

    // 3. Draw Cutout 3D Piece Image
    const img = ChessGame.pieceImages[pieceStr];
    if (img && img.complete && img.naturalWidth > 0) {
      const lift = isElevated ? size * 0.08 : 0;
      // High-definition specular rim for black pieces on 100% black squares
      if (pieceStr[0] === 'b' && !isDanger && !isElevated) {
        ctx.save();
        ctx.shadowColor = 'rgba(255, 255, 255, 0.45)';
        ctx.shadowBlur = 3;
        ctx.drawImage(img, -size / 2, -size / 2 - lift, size, size);
        ctx.restore();
      }
      ctx.drawImage(img, -size / 2, -size / 2 - lift, size, size);
    } else {
      const symbols = {
        wK: '♔', wQ: '♕', wR: '♖', wB: '♗', wN: '♘', wP: '♙',
        bK: '♚', bQ: '♛', bR: '♜', bB: '♝', bN: '♞', bP: '♟'
      };
      ctx.font = 'bold ' + Math.round(size * 0.75) + 'px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = pieceStr[0] === 'w' ? '#f8fafc' : '#0f172a';
      ctx.fillText(symbols[pieceStr] || '', 0, 0);
    }

    // Always reset shadow before restoring canvas state!
    ctx.shadowColor = 'transparent';
    ctx.shadowBlur = 0;
    ctx.restore();
  },

  /* ---------------- HUD & STATUS UPDATE ---------------- */
  updateHUD() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    const pTop = document.getElementById('ch-player-top');
    const pBottom = document.getElementById('ch-player-bottom');
    if (!pTop || !pBottom) return;

    const isWhiteTurn = (ChessGame.turn === 'w');

    // Bottom card corresponds to White (unless human chose Black in AI mode)
    const bottomIsWhite = !(ChessGame.playerColor === 'b');
    const bottomActive = (isWhiteTurn === bottomIsWhite);

    pTop.classList.toggle('active-turn', !bottomActive);
    pBottom.classList.toggle('active-turn', bottomActive);

    const statusTop = document.getElementById('ch-status-top');
    const statusBottom = document.getElementById('ch-status-bottom');

    const checkMsg = ChessGame.checkState.inCheck ? ` ⚠️ ${isAr ? 'كش ملك!' : 'Check!'}` : '';

    // "كلمة يفكر احذفها" - Completely remove thinking text!
    if (bottomActive) {
      if (statusBottom) statusBottom.innerHTML = `<span class="ch-turn-beacon">⚡ ${isAr ? 'دورك للعب' : 'Your Turn'}${checkMsg}</span>`;
      if (statusTop) statusTop.innerHTML = '';
    } else {
      if (statusTop) statusTop.innerHTML = checkMsg ? `<span class="ch-turn-beacon" style="color:#ef4444">${checkMsg}</span>` : '';
      if (statusBottom) statusBottom.innerHTML = '';
    }

    // Render Captured Trays in Modal/HUD:
    // "القطع التي يتم اسقاطها من لعبة الشطرنج يجب ان توضع تحت اسم اللاعب الذي بالاعلى وفوق اسم اللاعب الذي بالاسفل"
    const isFlipped = (ChessGame.playerColor === 'b');
    const topColor = isFlipped ? 'w' : 'b';
    const bottomColor = isFlipped ? 'b' : 'w';

    const trayTop = document.getElementById('ch-captured-top');
    const trayBottom = document.getElementById('ch-captured-bottom');
    if (trayTop) {
      trayTop.innerHTML = (ChessGame.captured[topColor] || []).map(p => ChessGame.renderPieceMiniIcon(p)).join('');
    }
    if (trayBottom) {
      trayBottom.innerHTML = (ChessGame.captured[bottomColor] || []).map(p => ChessGame.renderPieceMiniIcon(p)).join('');
    }

    const trayWhite = document.getElementById('ch-captured-white');
    const trayBlack = document.getElementById('ch-captured-black');

    if (trayWhite) {
      trayWhite.innerHTML = ChessGame.captured.w.map(p => ChessGame.renderPieceMiniIcon(p)).join('');
    }
    if (trayBlack) {
      trayBlack.innerHTML = ChessGame.captured.b.map(p => ChessGame.renderPieceMiniIcon(p)).join('');
    }
  },

  renderPieceMiniIcon(pStr) {
    return `<img src="img/chess/${pStr}.png" class="ch-mini-captured" style="width:24px; height:24px; object-fit:contain; filter:drop-shadow(0 2px 4px rgba(0,0,0,0.6)); vertical-align:middle; margin:0 1px;" alt="${pStr}">`;
  },

  /* ---------------- GAME OVER MODAL ---------------- */
  onGameOver() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const isWin = (ChessGame.winner === ChessGame.playerColor);
    const isDraw = (ChessGame.winner === 'draw' || ChessGame.endReason === 'stalemate');
    const isLocal = (ChessGame.mode === 'local');

    if (ChessGame.mode === 'wifi') {
      const winnerName = isDraw ? '' : (isWin ? (typeof WiFi !== 'undefined' ? WiFi.myName : 'أنت') : ((typeof WiFi !== 'undefined' && WiFi.players.find(p => p.playerIndex !== WiFi.myPlayerIndex)) || {}).name || 'الخصم');
      if (typeof WiFi !== 'undefined' && WiFi.showMultiplayerGameOver) {
        WiFi.showMultiplayerGameOver({
          isWinner: isWin,
          isDraw: isDraw,
          winnerName: winnerName,
          scoreText: ChessGame.endReason === 'checkmate' ? (isAr ? 'كش ملك!' : 'Checkmate!') : (isAr ? 'تعادل (مات مخنوق أو نهاية)' : 'Stalemate / Draw'),
          gameKey: 'chess'
        });
        return;
      }
    }

    if (typeof Snd !== 'undefined') {
      if (isWin && Snd.win) Snd.win();
      else if (!isDraw && !isLocal && Snd.loss) Snd.loss();
      else if (Snd.click) Snd.click();
    }

    let ov = document.getElementById('chess-win-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'chess-win-overlay';
      ov.className = 'overlay show';
      document.body.appendChild(ov);
    } else {
      ov.className = 'overlay show';
    }

    let icon = '🏆';
    let title = '';
    let desc = '';
    let cardClass = 'victory-card';

    if (isDraw) {
      icon = '👑🔒';
      title = isAr ? 'اختناق الملك (تعادل)' : 'Stalemate (Draw)';
      desc = isAr ? 'اختنق الملك ولم يتبقَ أي حركة يمكن تحريكها!' : 'The King is cornered with no legal moves left!';
      cardClass = 'stalemate-card';
    } else if (isLocal) {
      const winnerName = (ChessGame.winner === 'w') ? (isAr ? 'الأبيض' : 'White') : (isAr ? 'الأسود' : 'Black');
      title = isAr ? `فوز ${winnerName}! 👑🎉` : `${winnerName} Won! 👑🎉`;
      desc = isAr ? 'كش مات! سقطت جميع دفاعات الملك.' : 'Checkmate! King defeated.';
    } else if (isWin) {
      icon = '👑🎉';
      title = isAr ? 'كش مات! فوز أسطوري' : 'Checkmate! Victory';
      desc = isAr ? 'تمت محاصرة الملك بنجاح وسقوط الدفاعات!' : 'Checkmate! King cornered.';
      cardClass = 'victory-card';
    } else {
      icon = '🛡️';
      title = isAr ? 'كش مات! خسارة الجولة' : 'Checkmate! Defeat';
      desc = isAr ? 'تمكن مجيب من محاصرة ملكك، حاول مرة أخرى!' : 'Mujib cornered your king, try again!';
      cardClass = 'loss-card';
    }

    ov.innerHTML = `
      <div class="win-card ${cardClass} compact-game-over-card">
        <div class="win-card-glow"></div>
        <div class="win-icon-wrapper">
          <div class="win-icon" style="font-size:42px;">${icon}</div>
        </div>
        <h2 class="win-title" style="font-size:20px; margin:8px 0 4px;">${title}</h2>
        <p class="win-subtitle" style="font-size:12px; margin-bottom:14px; opacity:0.85;">${desc}</p>
        <div class="win-actions-row" style="gap:8px; display:flex; width:100%;">
          <button class="primary-btn btn-3d-replay" id="btn-ch-again" type="button" style="flex:1; height:44px; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:800; border-radius:11px;">
            <span>🔄 ${isAr ? 'إعادة اللعب' : 'Play Again'}</span>
          </button>
          <button class="ghost-btn btn-3d-home" id="btn-ch-home" type="button" style="flex:1; height:44px; display:flex; align-items:center; justify-content:center; font-size:13px; font-weight:700; border-radius:11px;">
            <span>🏠 ${isAr ? 'الرئيسية' : 'Home'}</span>
          </button>
        </div>
      </div>
    `;

    ov.querySelector('#btn-ch-again').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
      ChessGame.startMatch();
    };
    ov.querySelector('#btn-ch-home').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
      ChessGame.active = false;
      if (typeof switchScreen === 'function') switchScreen('home');
    };
  }
};

window.ChessGame = ChessGame;
