/* ===== Dama Pro (الداما الملكية) — Deluxe 3D Checkers Engine =====
   - Concise, luxurious, modern UI (No filler text, no "يفكر")
   - Pure 3D realistic Draughts Discs & Crowned Kings
   - High-contrast Champagne Ivory Top/Bottom trays for casualties
   - Instant 0ms tactile response & multi-jump combo chains
   - Powerful Minimax AI Engine (3 Difficulty Levels)
   - Local 2-Player & Wi-Fi Ready
================================================================ */

const DamaGame = {
  active: false,
  mode: 'ai',           // 'ai' | 'local' | 'wifi'
  playerColor: 'w',     // Human color in AI mode: 'w' (White) | 'b' (Black)
  level: 2,             // AI Difficulty: 1 (Easy), 2 (Medium), 3 (Master)
  turn: 'w',            // Current turn: 'w' | 'b'
  board: [],            // 8x8 board: null | 'w' | 'wK' | 'b' | 'bK'
  selectedSquare: null, // { r, c }
  legalMoves: [],       // Array of valid destination objects
  mustJumpWith: null,   // During multi-jump sequence: { r, c }
  history: [],          // Undo stack
  captured: { w: [], b: [] },       // Casualties
  dockedSidePieces: { w: [], b: [] },
  flyingCapturedPieces: [],
  animatingPiece: null,
  aiTimeout: null,
  winner: null,
  endReason: null,

  // Render & Timing
  ctx: null,
  canvas: null,
  animId: null,
  pulsePhase: 0,

  /* ---------------- INITIALIZATION & COMPACT SETUP MODAL ---------------- */
  openSetup() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const ov = document.getElementById('dama-setup-modal');
    if (!ov) return;

    ov.innerHTML = `
      <div class="confirm-card dama-setup-card">
        <div class="settings-modal-header" style="border:none; padding-bottom:2px;">
          <div style="flex:1;"></div>
          <button class="settings-modal-close" id="dama-modal-close-btn" type="button">✕</button>
        </div>

        <!-- Royal Compact Hero Header -->
        <div class="dama-modal-hero">
          <div class="dama-modal-title">${isAr ? 'داما' : 'Checkers'}</div>
        </div>

        <!-- Mode Selection: 2 Compact Modern Cards -->
        <div class="setup-field-group">
          <div class="dama-mode-grid" id="dm-mode-pills">
            <button class="dama-mode-btn ${DamaGame.mode === 'ai' ? 'active' : ''}" data-val="ai" type="button">
              <span class="dama-mode-ico">🤖</span>
              <span class="dama-mode-lbl">${isAr ? 'ضد مجيب' : 'vs Mujib'}</span>
            </button>
            <button class="dama-mode-btn ${DamaGame.mode === 'local' ? 'active' : ''}" data-val="local" type="button">
              <span class="dama-mode-ico">👥</span>
              <span class="dama-mode-lbl">${isAr ? 'محلي' : 'Local'}</span>
            </button>
          </div>
        </div>

        <!-- AI Difficulty (Compact Pills) -->
        <div class="setup-field-group" id="dm-diff-group" style="${DamaGame.mode === 'ai' ? '' : 'display:none;'}">
          <label class="setup-label" style="font-size:11px; margin-bottom:4px;">${isAr ? 'مستوى الذكاء:' : 'Difficulty:'}</label>
          <div class="dama-diff-row" id="dm-diff-pills">
            <button class="dama-diff-btn ${DamaGame.level === 1 ? 'active' : ''}" data-val="1" type="button">
              <span>🌱</span>
              <span>${isAr ? 'سهل' : 'Easy'}</span>
            </button>
            <button class="dama-diff-btn ${DamaGame.level === 2 ? 'active' : ''}" data-val="2" type="button">
              <span>⚔️</span>
              <span>${isAr ? 'متوسط' : 'Medium'}</span>
            </button>
            <button class="dama-diff-btn ${DamaGame.level === 3 ? 'active' : ''}" data-val="3" type="button">
              <span>👑</span>
              <span>${isAr ? 'خبير' : 'Pro'}</span>
            </button>
          </div>
        </div>

        <!-- Color Selector: Two Authentic 3D Wooden Pieces (Dark Walnut & Light Maple) -->
        <div class="setup-field-group" id="dm-color-group" style="${DamaGame.mode === 'ai' ? '' : 'display:none;'}">
          <label class="setup-label" style="font-size:11px; margin-bottom:4px;">${isAr ? 'اختر لون القطعة:' : 'Piece Color:'}</label>
          <div class="dama-color-tiles-row" id="dm-color-tiles">
            <!-- Light Wooden Piece (قطعة خشبية بيضاء) -->
            <button class="dama-color-tile white-wood-tile ${DamaGame.playerColor === 'w' ? 'active' : ''}" data-val="w" type="button" title="${isAr ? 'خشبية بيضاء' : 'Light Wood'}">
              <svg width="36" height="36" viewBox="0 0 100 100">
                <defs>
                  <radialGradient id="wtWoodLight" cx="40%" cy="35%" r="60%">
                    <stop offset="0%" stop-color="#ffffff"/>
                    <stop offset="45%" stop-color="#f5ede0"/>
                    <stop offset="85%" stop-color="#e2d5c3"/>
                    <stop offset="100%" stop-color="#b8a892"/>
                  </radialGradient>
                </defs>
                <circle cx="50" cy="53" r="42" fill="#8c7a65"/>
                <circle cx="50" cy="49" r="42" fill="url(#wtWoodLight)" stroke="#d4c2a5" stroke-width="2.5"/>
                <circle cx="50" cy="49" r="28" fill="none" stroke="#d4c2a5" stroke-width="2"/>
                <circle cx="50" cy="49" r="14" fill="#fdfbf7" stroke="#d4c2a5" stroke-width="1.8"/>
                <circle cx="50" cy="49" r="5" fill="#f59e0b"/>
                <ellipse cx="42" cy="40" rx="8" ry="4" fill="#ffffff" opacity="0.9"/>
              </svg>
            </button>

            <!-- Dark Wooden Piece (قطعة خشبية داكنة) -->
            <button class="dama-color-tile dark-wood-tile ${DamaGame.playerColor === 'b' ? 'active' : ''}" data-val="b" type="button" title="${isAr ? 'خشبية داكنة' : 'Dark Wood'}">
              <svg width="36" height="36" viewBox="0 0 100 100">
                <defs>
                  <radialGradient id="wtWoodDark" cx="40%" cy="35%" r="60%">
                    <stop offset="0%" stop-color="#6b3419"/>
                    <stop offset="45%" stop-color="#451a03"/>
                    <stop offset="85%" stop-color="#2c1002"/>
                    <stop offset="100%" stop-color="#140701"/>
                  </radialGradient>
                </defs>
                <circle cx="50" cy="53" r="42" fill="#0f0501"/>
                <circle cx="50" cy="49" r="42" fill="url(#wtWoodDark)" stroke="#854d0e" stroke-width="2.5"/>
                <circle cx="50" cy="49" r="28" fill="none" stroke="#a16207" stroke-width="2"/>
                <circle cx="50" cy="49" r="14" fill="#331405" stroke="#854d0e" stroke-width="1.8"/>
                <circle cx="50" cy="49" r="5" fill="#f59e0b"/>
                <ellipse cx="42" cy="40" rx="8" ry="4" fill="#fef08a" opacity="0.6"/>
              </svg>
            </button>
          </div>
        </div>

        <!-- Start Button -->
        <button class="primary-btn dama-btn-start" id="dm-launch-btn" type="button">
          ${isAr ? 'بدء' : 'Start'}
        </button>
      </div>
    `;

    ov.classList.add('show');

    // Close button
    ov.querySelector('#dama-modal-close-btn').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
    };

    // Mode buttons
    ov.querySelectorAll('#dm-mode-pills .dama-mode-btn').forEach(btn => {
      btn.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.querySelectorAll('#dm-mode-pills .dama-mode-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        DamaGame.mode = btn.dataset.val;

        const diffGroup = ov.querySelector('#dm-diff-group');
        const colorGroup = ov.querySelector('#dm-color-group');
        if (diffGroup) diffGroup.style.display = (DamaGame.mode === 'ai') ? '' : 'none';
        if (colorGroup) colorGroup.style.display = (DamaGame.mode === 'ai') ? '' : 'none';
      };
    });

    // Difficulty buttons
    ov.querySelectorAll('#dm-diff-pills .dama-diff-btn').forEach(btn => {
      btn.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.querySelectorAll('#dm-diff-pills .dama-diff-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        DamaGame.level = parseInt(btn.dataset.val, 10);
      };
    });

    // Color tiles
    ov.querySelectorAll('#dm-color-tiles .dama-color-tile').forEach(btn => {
      btn.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.querySelectorAll('#dm-color-tiles .dama-color-tile').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        DamaGame.playerColor = btn.dataset.val;
      };
    });

    // Launch
    ov.querySelector('#dm-launch-btn').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
      DamaGame.startMatch();
    };
  },

  /* ---------------- START MATCH ---------------- */
  startMatch() {
    DamaGame.active = true;
    DamaGame.turn = 'w'; // White starts first in Checkers
    DamaGame.selectedSquare = null;
    DamaGame.legalMoves = [];
    DamaGame.mustJumpWith = null;
    DamaGame.history = [];
    DamaGame.captured = { w: [], b: [] };
    DamaGame.dockedSidePieces = { w: [], b: [] };
    DamaGame.flyingCapturedPieces = [];
    DamaGame.animatingPiece = null;
    DamaGame.winner = null;
    DamaGame.endReason = null;

    DamaGame.initBoard();
    DamaGame.buildUI();
    DamaGame.initCanvas();
    DamaGame.updateHUD();

    if (typeof switchScreen === 'function') {
      switchScreen('dama');
    }

    if (DamaGame.aiTimeout) {
      clearTimeout(DamaGame.aiTimeout);
      DamaGame.aiTimeout = null;
    }

    // If human selected Black in AI mode, Mujib moves first!
    if (DamaGame.mode === 'ai' && DamaGame.playerColor === 'b') {
      DamaGame.aiTimeout = setTimeout(() => {
        DamaGame.aiTimeout = null;
        DamaGame.aiPlay();
      }, 600);
    }
  },

  /* ---------------- BOARD INITIALIZATION ---------------- */
  // 8x8 Board, pieces only on dark squares where (r + c) % 2 === 1
  initBoard() {
    const b = [];
    for (let r = 0; r < 8; r++) {
      b[r] = [];
      for (let c = 0; c < 8; c++) {
        if ((r + c) % 2 === 1) {
          if (r < 3) {
            b[r][c] = 'b'; // Black regular disc
          } else if (r > 4) {
            b[r][c] = 'w'; // White regular disc
          } else {
            b[r][c] = null;
          }
        } else {
          b[r][c] = null;
        }
      }
    }
    DamaGame.board = b;
  },

  /* ---------------- BUILD GAME SCREEN UI ---------------- */
  buildUI() {
    const screen = document.getElementById('screen-dama');
    if (!screen) return;

    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const isLocal = (DamaGame.mode === 'local');
    const isWifi = (DamaGame.mode === 'wifi');

    // Player Labels & Badges
    let topName = isLocal
      ? (isAr ? 'اللاعب 2' : 'Player 2')
      : (isAr ? 'مجيب' : 'Mujib');

    let bottomName = isLocal
      ? (isAr ? 'اللاعب 1' : 'Player 1')
      : (isAr ? 'أنت' : 'You');

    if (isWifi) {
      bottomName = isAr ? 'أنت' : 'You';
      let oppName = '';
      if (typeof WiFi !== 'undefined' && WiFi.players) {
        const opp = WiFi.players.find(p => p.playerIndex !== WiFi.myPlayerIndex);
        if (opp && opp.name) oppName = opp.name;
      }
      topName = oppName || (isAr ? 'الخصم' : 'Opponent');
    }

    const topPieceClass = (DamaGame.playerColor === 'b') ? 'disc-white' : 'disc-black';
    const bottomPieceClass = (DamaGame.playerColor === 'b') ? 'disc-black' : 'disc-white';

    const grandmasterAvatarSVG = `
      <svg width="26" height="26" viewBox="0 0 100 100">
        <circle cx="50" cy="50" r="46" fill="#0f172a" stroke="#f59e0b" stroke-width="4"/>
        <path d="M 24 72 L 76 72 L 72 56 L 28 56 Z" fill="#f59e0b"/>
        <path d="M 28 56 L 22 36 L 38 46 L 50 24 L 62 46 L 78 36 L 72 56 Z" fill="#fbbf24"/>
        <circle cx="22" cy="34" r="4" fill="#ffffff"/>
        <circle cx="50" cy="22" r="5" fill="#ef4444"/>
        <circle cx="78" cy="34" r="4" fill="#ffffff"/>
        <circle cx="50" cy="64" r="3" fill="#38bdf8"/>
      </svg>
    `;

    screen.innerHTML = `
      <div class="dama-screen-wrap">
        <!-- Top Navigation Header -->
        <header class="game-hdr dama-hdr">
          <div class="hdr-left">
            <button class="icon-tool" id="dm-btn-music" title="${isAr ? 'الموسيقى' : 'Music'}">🎵</button>
            <button class="icon-tool" id="dm-btn-sfx" title="${isAr ? 'المؤثرات' : 'Sound'}">🔊</button>
            <button class="icon-tool" id="dm-btn-undo" title="${isAr ? 'تراجع' : 'Undo'}">↩️</button>
          </div>

          <div class="hdr-center">
            <div class="dama-mode-badge">${isWifi ? (isAr ? 'واي فاي' : 'Wi-Fi') : (isLocal ? (isAr ? 'محلي' : 'Local') : (isAr ? 'ضد مجيب' : 'vs Mujib'))}</div>
          </div>

          <div class="hdr-right">
            <button class="icon-tool" id="dm-btn-back" title="${isAr ? 'خروج فوري' : 'Exit'}">❮</button>
          </div>
        </header>

        <!-- Main Arena Container -->
        <main class="dama-arena-wrap ${isLocal ? 'mode-local' : 'mode-ai'}">
          <!-- Top Player Card -->
          <div class="dama-player-card" id="dm-player-top">
            <div class="dm-card-avatar" style="background:#1e1b4b; border:1.5px solid #6366f1;">
              ${isLocal ? '👤' : grandmasterAvatarSVG}
            </div>
            <div class="dm-card-info">
              <div class="dm-card-name-row">
                <span class="dm-card-name">${topName}</span>
                <span class="dm-disc-badge ${topPieceClass}">●</span>
              </div>
              <div class="dm-captured-tray" id="dm-captured-top"></div>
            </div>
            <div class="dm-card-status" id="dm-status-top"></div>
          </div>

          <!-- 8x8 Dama Board Container -->
          <div class="dama-board-container" id="dm-board-container">
            <canvas id="dama-canvas" width="600" height="600"></canvas>
            <div class="dama-board-overlay" id="dm-board-overlay"></div>
          </div>

          <!-- Bottom Player Card -->
          <div class="dama-player-card active-turn" id="dm-player-bottom">
            <div class="dm-card-avatar" style="background:#0284c7; border:1.5px solid #38bdf8;">
              👤
            </div>
            <div class="dm-card-info">
              <div class="dm-captured-tray" id="dm-captured-bottom"></div>
              <div class="dm-card-name-row">
                <span class="dm-card-name">${bottomName}</span>
                <span class="dm-disc-badge ${bottomPieceClass}">●</span>
              </div>
            </div>
            <div class="dm-card-status" id="dm-status-bottom">
              <span class="dm-turn-beacon">⚡ ${isAr ? 'دورك للعب' : 'Your Turn'}</span>
            </div>
          </div>
        </main>
      </div>
    `;

    // Audio Buttons
    const btnMusic = screen.querySelector('#dm-btn-music');
    if (btnMusic) {
      btnMusic.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.setMusic) {
          Snd.setMusic(!Snd.musicOn);
          btnMusic.style.opacity = Snd.musicOn ? '1' : '0.45';
        }
      };
    }

    const btnSfx = screen.querySelector('#dm-btn-sfx');
    if (btnSfx) {
      btnSfx.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.setSfx) {
          Snd.setSfx(Snd.muted);
          btnSfx.style.opacity = !Snd.muted ? '1' : '0.45';
        }
      };
    }

    // Back Button (Immediate 0ms Exit - يخرج فورا بدون تعليق)
    const btnBack = screen.querySelector('#dm-btn-back');
    if (btnBack) {
      const doImmediateExit = (e) => {
        if (e) {
          e.preventDefault();
          e.stopPropagation();
        }
        if (DamaGame.mode === 'wifi') {
          if (typeof WiFi !== 'undefined' && WiFi.requestQuitGame) {
            WiFi.requestQuitGame('dama');
            return;
          }
        }
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        DamaGame.active = false;
        if (DamaGame.animId) cancelAnimationFrame(DamaGame.animId);
        if (typeof switchScreen === 'function') switchScreen('home');
        if (typeof App !== 'undefined' && App.buildHome) App.buildHome();
      };
      btnBack.addEventListener('pointerdown', doImmediateExit, { passive: false });
      btnBack.onclick = doImmediateExit;
    }

    // Undo Button
    const btnUndo = screen.querySelector('#dm-btn-undo');
    if (btnUndo) {
      btnUndo.onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        DamaGame.undoMove();
      };
    }
  },

  /* ---------------- DOCKED CASUALTIES COORD CALCULATOR ---------------- */
  // Top Wooden Rail (y=20) for Black casualties, Bottom Wooden Rail (y=580) for White casualties
  getCapturedSlotCoords(color, index) {
    const slotIdx = Math.min(11, index);
    const x = 38 + slotIdx * 47.6;
    const y = (color === 'b') ? 20 : 580;
    return { x, y };
  },

  /* ---------------- CANVAS INITIALIZATION ---------------- */
  initCanvas() {
    const canvas = document.getElementById('dama-canvas');
    if (!canvas) return;
    DamaGame.canvas = canvas;
    DamaGame.ctx = canvas.getContext('2d');

    const boardLeft = 12;
    const boardTop = 12;
    const boardArea = 576;
    const sqSize = 72; // 576 / 8 = 72px (Symmetrically Centered Edge-to-Edge Board)

    // Touch & Pointer Down Handler (0ms instant response)
    const handlePointerDown = (clientX, clientY) => {
      if (!DamaGame.active || DamaGame.winner) return;

      // Block input when it's not the player's turn
      if (DamaGame.mode === 'ai' && DamaGame.turn !== DamaGame.playerColor) return;
      if (DamaGame.mode === 'wifi' && DamaGame.turn !== DamaGame.playerColor) return;

      const rect = canvas.getBoundingClientRect();
      const scaleX = 600 / rect.width;
      const scaleY = 600 / rect.height;

      const px = (clientX - rect.left) * scaleX;
      const py = (clientY - rect.top) * scaleY;

      // Verify click is inside the 576x576 board
      if (px < boardLeft || px > boardLeft + boardArea || py < boardTop || py > boardTop + boardArea) {
        return;
      }

      const isFlipped = (DamaGame.playerColor === 'b');
      const clickCol = Math.floor((px - boardLeft) / sqSize);
      const clickRow = Math.floor((py - boardTop) / sqSize);

      const r = isFlipped ? (7 - clickRow) : clickRow;
      const c = isFlipped ? (7 - clickCol) : clickCol;

      DamaGame.onSquareClicked(r, c);
    };

    canvas.onpointerdown = (e) => {
      e.preventDefault();
      handlePointerDown(e.clientX, e.clientY);
    };

    // Main 60fps Render Loop
    if (DamaGame.animId) cancelAnimationFrame(DamaGame.animId);

    const render = () => {
      if (!DamaGame.active) return;
      DamaGame.pulsePhase += 0.055;

      DamaGame.drawBoard();
      DamaGame.drawPieces();

      DamaGame.animId = requestAnimationFrame(render);
    };

    DamaGame.animId = requestAnimationFrame(render);
  },

  /* ---------------- SQUARE CLICK & SELECTION LOGIC ---------------- */
  onSquareClicked(r, c) {
    if (DamaGame.mode === 'wifi' && DamaGame.turn !== DamaGame.playerColor) {
      return;
    }
    const curColor = DamaGame.turn;
    const piece = DamaGame.board[r][c];

    // If currently in a multi-jump chain, player MUST continue with the same piece!
    if (DamaGame.mustJumpWith) {
      const mj = DamaGame.mustJumpWith;
      if (r === mj.r && c === mj.c) {
        // Already selected
        return;
      }
      // Check if clicked square is a destination of the multi-jump
      const matchJump = DamaGame.legalMoves.find(m => m.r === r && m.c === c);
      if (matchJump) {
        const fromSq = { r: mj.r, c: mj.c };
        DamaGame.legalMoves = [];
        DamaGame.drawBoard();
        DamaGame.drawPieces();
        DamaGame.makeMove(fromSq, matchJump);
      }
      return;
    }

    // 1. Move selected piece to destination
    if (DamaGame.selectedSquare) {
      const matchMove = DamaGame.legalMoves.find(m => m.r === r && m.c === c);
      if (matchMove) {
        const fromSq = { r: DamaGame.selectedSquare.r, c: DamaGame.selectedSquare.c };
        DamaGame.selectedSquare = null;
        DamaGame.legalMoves = [];
        DamaGame.drawBoard();
        DamaGame.drawPieces();
        DamaGame.makeMove(fromSq, matchMove);
        return;
      }
    }

    // 2. Select friendly piece - INSTANT 0ms visual feedback
    if (piece && piece[0] === curColor) {
      DamaGame.selectedSquare = { r, c };
      DamaGame.legalMoves = DamaGame.getLegalMoves(r, c, DamaGame.board, curColor);
      DamaGame.drawBoard();
      DamaGame.drawPieces();
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      if (navigator.vibrate) { try { navigator.vibrate(18); } catch (e) {} }
    } else {
      DamaGame.selectedSquare = null;
      DamaGame.legalMoves = [];
      DamaGame.drawBoard();
      DamaGame.drawPieces();
    }
  },

  /* ---------------- LEGAL MOVES GENERATION ---------------- */
  // Supports single diagonal steps, captures (jumps) in 4 directions, and King moves
  getLegalMoves(r, c, board, color, jumpsOnly = false) {
    const piece = board[r][c];
    if (!piece || piece[0] !== color) return [];

    const isKing = piece.endsWith('K');
    const oppColor = (color === 'w') ? 'b' : 'w';
    const moves = [];

    // Forward direction for regular men: White moves UP (-1), Black moves DOWN (+1)
    const forwardDirs = (color === 'w')
      ? [[-1, -1], [-1, 1]]
      : [[1, -1], [1, 1]];

    const allDiagDirs = [[-1, -1], [-1, 1], [1, -1], [1, 1]];

    // 1. Check Captures (Jumps) first (men jump in all 4 diagonals if enemy adjacent with space beyond)
    allDiagDirs.forEach(([dr, dc]) => {
      const midR = r + dr, midC = c + dc;
      const landR = r + 2 * dr, landC = c + 2 * dc;

      if (landR >= 0 && landR < 8 && landC >= 0 && landC < 8) {
        const midPiece = board[midR][midC];
        const landPiece = board[landR][landC];

        if (midPiece && midPiece[0] === oppColor && !landPiece) {
          moves.push({
            r: landR,
            c: landC,
            isCapture: true,
            capturedR: midR,
            capturedC: midC,
            capturedPiece: midPiece
          });
        }
      }
    });

    // If jumpsOnly is requested, return jumps only
    if (jumpsOnly || moves.length > 0) {
      // In standard Checkers, if a jump is available, it takes precedence
      return moves;
    }

    // 2. Regular non-capture diagonal moves (1 square)
    const stepDirs = isKing ? allDiagDirs : forwardDirs;
    stepDirs.forEach(([dr, dc]) => {
      const tr = r + dr, tc = c + dc;
      if (tr >= 0 && tr < 8 && tc >= 0 && tc < 8) {
        if (!board[tr][tc]) {
          moves.push({
            r: tr,
            c: tc,
            isCapture: false
          });
        }
      }
    });

    return moves;
  },

  /* ---------------- MAKE MOVE EXECUTION ---------------- */
  makeMove(from, toMove, isNetworkMove = false) {
    const fromPiece = DamaGame.board[from.r][from.c];
    if (!fromPiece) return;
    const isWhite = (fromPiece[0] === 'w');

    // 1. Animate Piece Slide
    DamaGame.animatingPiece = {
      from: { r: from.r, c: from.c },
      to: { r: toMove.r, c: toMove.c },
      piece: fromPiece,
      startTime: performance.now(),
      duration: 160
    };

    // 2. Save state to history for undo
    DamaGame.history.push({
      from: { r: from.r, c: from.c },
      to: { r: toMove.r, c: toMove.c },
      piece: fromPiece,
      captured: toMove.isCapture ? { r: toMove.capturedR, c: toMove.capturedC, piece: toMove.capturedPiece } : null,
      wasKingBefore: fromPiece.endsWith('K')
    });

    // 3. Move piece on board
    DamaGame.board[from.r][from.c] = null;
    let finalPiece = fromPiece;

    // Check for King Crowning (التتويج إلى داما ملكية)
    let crownedNow = false;
    if (!fromPiece.endsWith('K')) {
      if ((isWhite && toMove.r === 0) || (!isWhite && toMove.r === 7)) {
        finalPiece = fromPiece + 'K';
        crownedNow = true;
      }
    }

    DamaGame.board[toMove.r][toMove.c] = finalPiece;

    // 4. Handle Capture Animations & Trays
    if (toMove.isCapture) {
      const victimR = toMove.capturedR;
      const victimC = toMove.capturedC;
      const victimPiece = toMove.capturedPiece || DamaGame.board[victimR][victimC] || (isWhite ? 'bP' : 'wP');
      const victimColor = victimPiece[0];

      DamaGame.board[victimR][victimC] = null;
      DamaGame.captured[victimColor].push(victimPiece);

      if (typeof Snd !== 'undefined' && Snd.damaCapture) Snd.damaCapture();
      if (navigator.vibrate) { try { navigator.vibrate([35, 45, 60]); } catch (e) {} }

      // 3D Topple & Fly to champagne tray
      const isFlipped = (DamaGame.playerColor === 'b');
      const startDispR = isFlipped ? (7 - victimR) : victimR;
      const startDispC = isFlipped ? (7 - victimC) : victimC;
      const startX = 40 + (startDispC + 0.5) * 65;
      const startY = 40 + (startDispR + 0.5) * 65;

      const currentCount = DamaGame.captured[victimColor].length - 1;
      const targetSlot = DamaGame.getCapturedSlotCoords(victimColor, currentCount);
      const tiltSign = (targetSlot.x < startX) ? -1 : 1;

      DamaGame.flyingCapturedPieces.push({
        piece: victimPiece,
        color: victimColor,
        startX: startX,
        startY: startY,
        targetX: targetSlot.x,
        targetY: targetSlot.y,
        tiltSign: tiltSign,
        startTime: performance.now(),
        toppleDuration: 190,
        flightDuration: 500,
        totalDuration: 690,
        landed: false
      });
    } else {
      if (typeof Snd !== 'undefined' && Snd.damaMove) Snd.damaMove();
      if (navigator.vibrate) { try { navigator.vibrate(20); } catch (e) {} }
    }

    // Play Kinging fanfare if crowned
    if (crownedNow) {
      if (typeof Snd !== 'undefined' && Snd.damaKing) Snd.damaKing();
      if (navigator.vibrate) { try { navigator.vibrate([50, 70, 110]); } catch (e) {} }
    }

    // Wi-Fi Multiplayer move broadcast (broadcast every single hop/jump)
    if (DamaGame.mode === 'wifi' && !isNetworkMove) {
      DamaGame.broadcastMove(from, toMove);
    }

    // 5. Check Multi-Jump Continuation
    if (toMove.isCapture && !crownedNow) {
      const followUpJumps = DamaGame.getLegalMoves(toMove.r, toMove.c, DamaGame.board, DamaGame.turn, true);
      if (followUpJumps.length > 0) {
        // Multi-jump combo! Keep turn with current piece
        DamaGame.mustJumpWith = { r: toMove.r, c: toMove.c };
        DamaGame.selectedSquare = { r: toMove.r, c: toMove.c };
        DamaGame.legalMoves = followUpJumps;
        DamaGame.updateHUD();

        // If AI multi-jump, execute next jump after short delay
        if (DamaGame.mode === 'ai' && DamaGame.turn !== DamaGame.playerColor) {
          if (DamaGame.aiTimeout) clearTimeout(DamaGame.aiTimeout);
          DamaGame.aiTimeout = setTimeout(() => {
            DamaGame.aiTimeout = null;
            DamaGame.aiPlay();
          }, 450);
        }
        return;
      }
    }

    DamaGame.mustJumpWith = null;
    DamaGame.selectedSquare = null;
    DamaGame.legalMoves = [];

    // 6. Switch Turn
    DamaGame.turn = (DamaGame.turn === 'w') ? 'b' : 'w';
    DamaGame.updateHUD();

    // 7. Check Game Over
    const hasMoves = DamaGame.hasAnyLegalMoves(DamaGame.turn, DamaGame.board);
    const pieceCount = DamaGame.countPieces(DamaGame.turn, DamaGame.board);

    if (!hasMoves || pieceCount === 0) {
      const winningColor = (DamaGame.turn === 'w') ? 'b' : 'w';
      DamaGame.winner = winningColor;
      DamaGame.endReason = (pieceCount === 0) ? 'elimination' : 'blocked';
      DamaGame.onGameOver();
      return;
    }

    // 8. Trigger AI if AI's turn
    if (DamaGame.mode === 'ai' && DamaGame.turn !== DamaGame.playerColor && !DamaGame.winner) {
      if (DamaGame.aiTimeout) clearTimeout(DamaGame.aiTimeout);
      DamaGame.aiTimeout = setTimeout(() => {
        DamaGame.aiTimeout = null;
        DamaGame.aiPlay();
      }, 480);
    }
  },

  /* Wi-Fi Move Broadcast & Receiver */
  broadcastMove(from, to) {
    if (typeof WiFi === 'undefined' || !WiFi.connected) return;
    const msg = {
      type: 'DAMA_MOVE',
      playerColor: DamaGame.playerColor,
      from: { r: from.r, c: from.c },
      to: { r: to.r, c: to.c, isCapture: to.isCapture, capturedR: to.capturedR, capturedC: to.capturedC }
    };
    if (WiFi.isHost) {
      WiFi.broadcast(msg);
    } else {
      WiFi.sendToHost(msg);
    }
  },

  onNetworkMoveReceived(msg) {
    if (!DamaGame.active) return;
    if (msg.playerColor && msg.playerColor === DamaGame.playerColor) return;
    DamaGame.makeMove(msg.from, msg.to, true);
  },

  hasAnyLegalMoves(color, board) {
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] && board[r][c][0] === color) {
          const m = DamaGame.getLegalMoves(r, c, board, color);
          if (m.length > 0) return true;
        }
      }
    }
    return false;
  },

  countPieces(color, board) {
    let count = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] && board[r][c][0] === color) count++;
      }
    }
    return count;
  },

  /* ---------------- UNDO MOVE ---------------- */
  undoMove() {
    if (!DamaGame.active || DamaGame.history.length === 0 || DamaGame.winner) return;

    // 1. Cancel any pending AI computation immediately
    if (DamaGame.aiTimeout) {
      clearTimeout(DamaGame.aiTimeout);
      DamaGame.aiTimeout = null;
    }

    // 2. Stop in-flight piece animations
    DamaGame.animatingPiece = null;
    DamaGame.flyingCapturedPieces = [];

    const revertSingleMove = (last) => {
      if (!last) return;
      // Restore moving piece
      DamaGame.board[last.from.r][last.from.c] = last.piece;
      DamaGame.board[last.to.r][last.to.c] = null;

      // Restore captured piece if any
      if (last.captured) {
        DamaGame.board[last.captured.r][last.captured.c] = last.captured.piece;
        const vCol = last.captured.piece[0];
        if (DamaGame.captured[vCol] && DamaGame.captured[vCol].length > 0) {
          DamaGame.captured[vCol].pop();
        }
        if (DamaGame.dockedSidePieces[vCol] && DamaGame.dockedSidePieces[vCol].length > 0) {
          DamaGame.dockedSidePieces[vCol].pop();
        }
      }
    };

    if (DamaGame.mode === 'ai') {
      // Revert all AI moves/jumps currently at the top of history
      while (DamaGame.history.length > 0 && DamaGame.history[DamaGame.history.length - 1].piece[0] !== DamaGame.playerColor) {
        const aiMove = DamaGame.history.pop();
        revertSingleMove(aiMove);
      }
      // Revert the player's last move
      if (DamaGame.history.length > 0) {
        const playerMove = DamaGame.history.pop();
        revertSingleMove(playerMove);
      }
      // Always guarantee turn returns to human player!
      DamaGame.turn = DamaGame.playerColor;
    } else {
      // Local 2-player mode: revert the last move
      const last = DamaGame.history.pop();
      revertSingleMove(last);
      if (last) {
        DamaGame.turn = last.piece[0];
      }
    }

    // 3. Clear selections & jump locks
    DamaGame.mustJumpWith = null;
    DamaGame.selectedSquare = null;
    DamaGame.legalMoves = [];
    DamaGame.winner = null;
    DamaGame.endReason = null;

    // 4. Instant UI & Canvas Refresh
    DamaGame.updateHUD();
    DamaGame.drawBoard();
    DamaGame.drawPieces();
  },

  /* ---------------- MUJIB AI ENGINE (ALPHA-BETA MINIMAX) ---------------- */
  aiPlay() {
    if (!DamaGame.active || DamaGame.winner) return;

    const aiColor = DamaGame.turn;
    const allMoves = [];

    // If multi-jump is active, only search jumps from that specific piece
    if (DamaGame.mustJumpWith) {
      const mj = DamaGame.mustJumpWith;
      const legal = DamaGame.getLegalMoves(mj.r, mj.c, DamaGame.board, aiColor, true);
      legal.forEach(m => allMoves.push({ from: { r: mj.r, c: mj.c }, to: m }));
    } else {
      // Check if any captures exist on the board (jumps take precedence)
      let capturesExist = false;
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (DamaGame.board[r][c] && DamaGame.board[r][c][0] === aiColor) {
            const jumps = DamaGame.getLegalMoves(r, c, DamaGame.board, aiColor, true);
            if (jumps.length > 0) {
              capturesExist = true;
              jumps.forEach(m => allMoves.push({ from: { r, c }, to: m }));
            }
          }
        }
      }

      if (!capturesExist) {
        for (let r = 0; r < 8; r++) {
          for (let c = 0; c < 8; c++) {
            if (DamaGame.board[r][c] && DamaGame.board[r][c][0] === aiColor) {
              const legal = DamaGame.getLegalMoves(r, c, DamaGame.board, aiColor, false);
              legal.forEach(m => allMoves.push({ from: { r, c }, to: m }));
            }
          }
        }
      }
    }

    if (allMoves.length === 0) return;

    // Search Depth based on level
    const depth = (DamaGame.level === 1) ? 1 : (DamaGame.level === 2 ? 3 : 5);

    let bestMove = allMoves[0];
    let bestVal = -Infinity;

    for (const move of allMoves) {
      const nextBoard = DamaGame.cloneBoard(DamaGame.board);
      const piece = nextBoard[move.from.r][move.from.c];
      nextBoard[move.from.r][move.from.c] = null;

      let nextPiece = piece;
      if (!piece.endsWith('K')) {
        if ((aiColor === 'w' && move.to.r === 0) || (aiColor === 'b' && move.to.r === 7)) {
          nextPiece = piece + 'K';
        }
      }
      nextBoard[move.to.r][move.to.c] = nextPiece;

      if (move.to.isCapture) {
        nextBoard[move.to.capturedR][move.to.capturedC] = null;
      }

      const oppColor = (aiColor === 'w') ? 'b' : 'w';
      const val = -DamaGame.minimax(nextBoard, depth - 1, -Infinity, Infinity, oppColor, aiColor);

      const jitter = (DamaGame.level === 1) ? (Math.random() * 30 - 15) : (Math.random() * 6 - 3);
      if (val + jitter > bestVal) {
        bestVal = val + jitter;
        bestMove = move;
      }
    }

    DamaGame.makeMove(bestMove.from, bestMove.to);
  },

  minimax(board, depth, alpha, beta, color, maximizingColor) {
    if (depth <= 0) {
      return DamaGame.evaluateBoard(board, color, maximizingColor);
    }

    const moves = [];
    let capturesExist = false;

    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        if (board[r][c] && board[r][c][0] === color) {
          const jumps = DamaGame.getLegalMoves(r, c, board, color, true);
          if (jumps.length > 0) {
            capturesExist = true;
            jumps.forEach(m => moves.push({ from: { r, c }, to: m }));
          }
        }
      }
    }

    if (!capturesExist) {
      for (let r = 0; r < 8; r++) {
        for (let c = 0; c < 8; c++) {
          if (board[r][c] && board[r][c][0] === color) {
            const legal = DamaGame.getLegalMoves(r, c, board, color, false);
            legal.forEach(m => moves.push({ from: { r, c }, to: m }));
          }
        }
      }
    }

    if (moves.length === 0) {
      return -10000; // No moves left, lost!
    }

    let maxEval = -Infinity;
    for (const move of moves) {
      const nextBoard = DamaGame.cloneBoard(board);
      const piece = nextBoard[move.from.r][move.from.c];
      nextBoard[move.from.r][move.from.c] = null;

      let nextPiece = piece;
      if (!piece.endsWith('K')) {
        if ((color === 'w' && move.to.r === 0) || (color === 'b' && move.to.r === 7)) {
          nextPiece = piece + 'K';
        }
      }
      nextBoard[move.to.r][move.to.c] = nextPiece;

      if (move.to.isCapture) {
        nextBoard[move.to.capturedR][move.to.capturedC] = null;
      }

      const oppColor = (color === 'w') ? 'b' : 'w';
      const score = -DamaGame.minimax(nextBoard, depth - 1, -beta, -alpha, oppColor, maximizingColor);

      if (score > maxEval) maxEval = score;
      if (maxEval > alpha) alpha = maxEval;
      if (alpha >= beta) break; // Alpha-beta cutoff
    }

    return maxEval;
  },

  evaluateBoard(board, currentTurnColor, maximizingColor) {
    let score = 0;
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = board[r][c];
        if (!piece) continue;

        const isWhite = (piece[0] === 'w');
        const isKing = piece.endsWith('K');
        let pieceVal = isKing ? 260 : 100;

        // Positional bonus: advance towards king row
        if (!isKing) {
          const advancement = isWhite ? (7 - r) : r;
          pieceVal += advancement * 6;
        }

        // Center control bonus
        if ((r >= 2 && r <= 5) && (c >= 2 && c <= 5)) {
          pieceVal += 12;
        }

        if (piece[0] === maximizingColor) {
          score += pieceVal;
        } else {
          score -= pieceVal;
        }
      }
    }

    return (currentTurnColor === maximizingColor) ? score : -score;
  },

  cloneBoard(board) {
    return board.map(row => row.slice());
  },

  /* ---------------- DRAW BOARD CANVAS ---------------- */
  drawBoard() {
    const ctx = DamaGame.ctx;
    if (!ctx) return;

    ctx.clearRect(0, 0, 600, 600);

    const isFlipped = (DamaGame.playerColor === 'b');
    // Expanded Board: 576x576 with 72px squares and ultra-thin golden border (Centered symmetrically!)
    // "الان نفس التعديلات على الداما: وسع اللوح واجعل حافة اللوح نحيفة جدا"
    const boardLeft = 12;
    const boardTop = 12;
    const boardArea = 576;
    const sqSize = 72; // 576 / 8 = 72px (Perfect Symmetrical Centering)

    // 1. Deep Walnut Wood Backdrop
    ctx.fillStyle = '#0b0f19';
    ctx.fillRect(0, 0, 600, 600);

    // 2. Ultra-Thin Sleek Golden Border around 8x8 Board
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.0;
    ctx.strokeRect(boardLeft - 1, boardTop - 1, boardArea + 2, boardArea + 2);

    // 3. 64 Squares (Dark Walnut & Ivory Maple Tiles)
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const isDark = (r + c) % 2 === 1;
        const x = boardLeft + c * sqSize;
        const y = boardTop + r * sqSize;

        const boardR = isFlipped ? (7 - r) : r;
        const boardC = isFlipped ? (7 - c) : c;

        if (isDark) {
          // Dark Rich Walnut Wood Tile
          const darkGrad = ctx.createLinearGradient(x, y, x + sqSize, y + sqSize);
          darkGrad.addColorStop(0, '#381c0d');
          darkGrad.addColorStop(0.5, '#291307');
          darkGrad.addColorStop(1, '#1e0c03');
          ctx.fillStyle = darkGrad;
        } else {
          // Light Maple / Ivory Pearl Tile
          const lightGrad = ctx.createLinearGradient(x, y, x + sqSize, y + sqSize);
          lightGrad.addColorStop(0, '#fdfbf7');
          lightGrad.addColorStop(0.6, '#f3ede2');
          lightGrad.addColorStop(1, '#e5dacf');
          ctx.fillStyle = lightGrad;
        }
        ctx.fillRect(x, y, sqSize, sqSize);

        // Highlight Selected Piece Square
        if (DamaGame.selectedSquare && DamaGame.selectedSquare.r === boardR && DamaGame.selectedSquare.c === boardC) {
          const pSin = (Math.sin(DamaGame.pulsePhase * 3.5) + 1) * 0.5;
          ctx.save();
          ctx.fillStyle = 'rgba(251, 191, 36, 0.35)';
          ctx.fillRect(x, y, sqSize, sqSize);
          ctx.strokeStyle = '#fbbf24';
          ctx.lineWidth = 2.5 + pSin * 1.5;
          ctx.strokeRect(x + 2, y + 2, sqSize - 4, sqSize - 4);
          ctx.restore();
        }
      }
    }

    // 6. Illuminated Destination Targets
    if (DamaGame.selectedSquare && DamaGame.legalMoves.length > 0) {
      DamaGame.drawIlluminatedTargets(ctx, boardLeft, boardTop, sqSize);
    }
  },

  /* ---------------- ILLUMINATED TARGETS DRAWING (نقاط دائرية كأنها لؤلؤ) ---------------- */
  drawIlluminatedTargets(ctx, boardLeft, boardTop, sqSize) {
    const pulse = (Math.sin(DamaGame.pulsePhase * 4) + 1) * 0.5;
    const isFlipped = (DamaGame.playerColor === 'b');

    DamaGame.legalMoves.forEach(m => {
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

  /* ---------------- DRAW 3D REALISTIC PIECES ---------------- */
  drawPieces() {
    const ctx = DamaGame.ctx;
    if (!ctx) return;

    const boardLeft = 12;
    const boardTop = 12;
    const sqSize = 72;
    const isFlipped = (DamaGame.playerColor === 'b');

    // 1. Active Board Discs
    for (let r = 0; r < 8; r++) {
      for (let c = 0; c < 8; c++) {
        const piece = DamaGame.board[r][c];
        if (!piece) continue;

        if (DamaGame.animatingPiece && DamaGame.animatingPiece.to.r === r && DamaGame.animatingPiece.to.c === c) {
          continue;
        }

        const dispR = isFlipped ? (7 - r) : r;
        const dispC = isFlipped ? (7 - c) : c;

        const cx = boardLeft + (dispC + 0.5) * sqSize;
        const cy = boardTop + (dispR + 0.5) * sqSize;

        const isSelected = DamaGame.selectedSquare && (DamaGame.selectedSquare.r === r && DamaGame.selectedSquare.c === c);
        const hoverY = isSelected ? -5 : 0;

        DamaGame.render3DDisc(ctx, cx, cy + hoverY, 65, piece, isSelected);
      }
    }

    // 2. Captured Discs are now rendered cleanly in the HUD outside the board frame!
    // ("والقطع التي يتم اخرجها يتم رصها على اللوح يجب ان تكون خارج الاطار")

    // 3. Render Captured Discs in Topple & Flight Animation
    const now = performance.now();
    for (let i = 0; i < DamaGame.flyingCapturedPieces.length; i++) {
      const item = DamaGame.flyingCapturedPieces[i];
      const elapsed = now - item.startTime;

      if (elapsed <= item.toppleDuration) {
        const p = Math.min(1, elapsed / item.toppleDuration);
        const easeFall = p * p;
        const toppleAngle = item.tiltSign * (Math.PI / 2) * easeFall;
        const sinkY = easeFall * 6;

        DamaGame.render3DDisc(ctx, item.startX, item.startY + sinkY, 56, item.piece, false, toppleAngle);
      } else if (elapsed < item.totalDuration) {
        const flightElapsed = elapsed - item.toppleDuration;
        const t = Math.min(1, flightElapsed / item.flightDuration);
        const smoothT = (1 - Math.cos(t * Math.PI)) * 0.5;

        const curX = item.startX + (item.targetX - item.startX) * smoothT;
        const curY = item.startY + (item.targetY - item.startY) * smoothT;
        const arcLift = -Math.sin(t * Math.PI) * 60;
        const curSize = 56 + (24 - 56) * smoothT;
        const rotAngle = item.tiltSign * (Math.PI / 2) * (1 - smoothT);

        // Ground shadow during flight
        ctx.save();
        ctx.fillStyle = `rgba(0, 0, 0, ${0.45 * (1 - Math.sin(t * Math.PI) * 0.5)})`;
        ctx.beginPath();
        ctx.arc(curX, curY + 6, curSize * 0.40, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        DamaGame.render3DDisc(ctx, curX, curY + arcLift, curSize, item.piece, true, rotAngle);
      } else {
        item.landed = true;
        DamaGame.dockedSidePieces[item.color].push({
          piece: item.piece,
          x: item.targetX,
          y: item.targetY
        });
      }
    }
    DamaGame.flyingCapturedPieces = DamaGame.flyingCapturedPieces.filter(p => !p.landed);

    // 4. Render Sliding Moving Piece
    if (DamaGame.animatingPiece) {
      const ap = DamaGame.animatingPiece;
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
      const arcLift = -Math.sin(t * Math.PI) * 12;

      DamaGame.render3DDisc(ctx, curX, curY + arcLift, 68, ap.piece, true);

      if (t >= 1) {
        DamaGame.animatingPiece = null;
      }
    }
  },

  /* ---------------- PROCEDURAL 3D SOLID DRAUGHTS PIECE RENDERER ---------------- */
  // Perfectly Round 3D Solid Checkers Discs with Cylindrical Depth & Stepped Grooves (NO Slanted Ovals!)
  render3DDisc(ctx, x, y, size, pieceStr, isElevated, rotationAngle = 0) {
    ctx.save();
    ctx.translate(x, y);
    if (rotationAngle) {
      ctx.rotate(rotationAngle);
    }

    const isWhite = (pieceStr[0] === 'w');
    const isKing = pieceStr.endsWith('K');
    const r = size * 0.43; // Full round circular radius!

    // 1. Soft Realistic Radial Drop Shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0, 0, 0, 0.55)';
    ctx.beginPath();
    ctx.arc(0, 4, r * 1.02, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // 2. Volumetric Wood Palettes
    let topGrad, sideColor, rimColor, ringColor, centerColor, sheenColor;
    if (isWhite) {
      // Light Maple / Birch Wood Piece (قطعة خشبية بيضاء عاجية)
      topGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
      topGrad.addColorStop(0, '#ffffff');
      topGrad.addColorStop(0.4, '#faf6ee');
      topGrad.addColorStop(0.8, '#ede3d2');
      topGrad.addColorStop(1, '#d5c4aa');

      sideColor = '#9e8c72';
      rimColor = '#f59e0b';
      ringColor = '#c4b299';
      centerColor = '#f5ede0';
      sheenColor = 'rgba(255, 255, 255, 0.9)';
    } else {
      // Dark Walnut / Rosewood Piece (قطعة خشبية داكنة فاخرة)
      topGrad = ctx.createRadialGradient(-r * 0.35, -r * 0.35, r * 0.1, 0, 0, r);
      topGrad.addColorStop(0, '#5c2a10');
      topGrad.addColorStop(0.35, '#3d1a08');
      topGrad.addColorStop(0.75, '#240f04');
      topGrad.addColorStop(1, '#120701');

      sideColor = '#0d0401';
      rimColor = '#f59e0b';
      ringColor = '#78350f';
      centerColor = '#2d1406';
      sheenColor = 'rgba(251, 191, 36, 0.55)';
    }

    // 3. 3D Cylindrical Side Edge (Height / Thickness)
    const discHeight = isKing ? 7 : 4;
    ctx.fillStyle = sideColor;
    ctx.beginPath();
    ctx.arc(0, discHeight, r, 0, Math.PI * 2);
    ctx.fill();

    // Side Bevel Rim Connectors
    ctx.fillRect(-r, 0, r * 2, discHeight);

    // If King: Double-stacked Disc tier line
    if (isKing) {
      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(0, discHeight * 0.5, r * 0.98, 0, Math.PI);
      ctx.stroke();
    }

    // 4. Main Circular Top Face
    ctx.fillStyle = topGrad;
    ctx.strokeStyle = sideColor;
    ctx.lineWidth = Math.max(1.4, size * 0.035);
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 5. Outer Beveled Metallic/Gold Rim
    ctx.strokeStyle = rimColor;
    ctx.lineWidth = Math.max(1.4, size * 0.035);
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2);
    ctx.stroke();

    // 6. Stepped Concentric Carved Wood Grooves
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.65, 0, Math.PI * 2);
    ctx.stroke();

    // 7. Center Recessed Medallion
    ctx.fillStyle = centerColor;
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // 8. Specular Gloss / Catchlight
    ctx.fillStyle = sheenColor;
    ctx.beginPath();
    ctx.ellipse(-r * 0.32, -r * 0.32, r * 0.22, r * 0.12, -0.6, 0, Math.PI * 2);
    ctx.fill();

    // 9. KING EMBLEM: Majestic Royal Crown (👑)
    if (isKing) {
      ctx.save();
      ctx.shadowColor = '#f59e0b';
      ctx.shadowBlur = 12;

      ctx.fillStyle = '#fef08a';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.4;

      ctx.beginPath();
      const cw = r * 0.44;
      const ch = r * 0.36;
      ctx.moveTo(-cw, ch * 0.5);
      ctx.lineTo(-cw * 0.85, -ch * 0.6);
      ctx.lineTo(-cw * 0.3, 0);
      ctx.lineTo(0, -ch * 0.95);
      ctx.lineTo(cw * 0.3, 0);
      ctx.lineTo(cw * 0.85, -ch * 0.6);
      ctx.lineTo(cw, ch * 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Sparkling Crown Jewels
      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -ch * 0.95, 2.4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(-cw * 0.85, -ch * 0.6, 1.8, 0, Math.PI * 2);
      ctx.arc(cw * 0.85, -ch * 0.6, 1.8, 0, Math.PI * 2);
      ctx.fill();

      ctx.restore();
    } else {
      // Regular Piece Golden Core Dot
      ctx.fillStyle = rimColor;
      ctx.beginPath();
      ctx.arc(0, 0, r * 0.12, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  },

  /* ---------------- HUD & STATUS UPDATE ---------------- */
  updateHUD() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    const pTop = document.getElementById('dm-player-top');
    const pBottom = document.getElementById('dm-player-bottom');
    if (!pTop || !pBottom) return;

    const isWhiteTurn = (DamaGame.turn === 'w');
    const bottomIsWhite = !(DamaGame.playerColor === 'b');
    const bottomActive = (isWhiteTurn === bottomIsWhite);

    pTop.classList.toggle('active-turn', !bottomActive);
    pBottom.classList.toggle('active-turn', bottomActive);

    const statusTop = document.getElementById('dm-status-top');
    const statusBottom = document.getElementById('dm-status-bottom');

    const multiJumpMsg = DamaGame.mustJumpWith ? ` 🔥 ${isAr ? 'أكمل القفز!' : 'Jump again!'}` : '';

    if (bottomActive) {
      if (statusBottom) statusBottom.innerHTML = `<span class="dm-turn-beacon">⚡ ${isAr ? 'دورك للعب' : 'Your Turn'}${multiJumpMsg}</span>`;
      if (statusTop) statusTop.innerHTML = '';
    } else {
      // Absolutely NO "يفكر" text!
      if (statusTop) statusTop.innerHTML = multiJumpMsg ? `<span class="dm-turn-beacon" style="color:#ef4444">${multiJumpMsg}</span>` : '';
      if (statusBottom) statusBottom.innerHTML = '';
    }

    // Render Captured Discs outside the board frame in HUD
    const isFlipped = (DamaGame.playerColor === 'b');
    const topColor = isFlipped ? 'w' : 'b';
    const bottomColor = isFlipped ? 'b' : 'w';
    const trayTop = document.getElementById('dm-captured-top');
    const trayBottom = document.getElementById('dm-captured-bottom');
    if (trayTop) {
      trayTop.innerHTML = (DamaGame.captured[topColor] || []).map(p => `<span class="dm-mini-captured ${p[0] === 'w' ? 'mini-white' : 'mini-black'}">●</span>`).join('');
    }
    if (trayBottom) {
      trayBottom.innerHTML = (DamaGame.captured[bottomColor] || []).map(p => `<span class="dm-mini-captured ${p[0] === 'w' ? 'mini-white' : 'mini-black'}">●</span>`).join('');
    }
  },

  /* ---------------- GAME OVER MODAL ---------------- */
  onGameOver() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const isWin = (DamaGame.winner === DamaGame.playerColor);
    const isLocal = (DamaGame.mode === 'local');

    if (DamaGame.mode === 'wifi') {
      const winnerName = isWin ? (typeof WiFi !== 'undefined' ? WiFi.myName : 'أنت') : ((typeof WiFi !== 'undefined' && WiFi.players.find(p => p.playerIndex !== WiFi.myPlayerIndex)) || {}).name || 'الخصم';
      if (typeof WiFi !== 'undefined' && WiFi.showMultiplayerGameOver) {
        WiFi.showMultiplayerGameOver({
          isWinner: isWin,
          isDraw: false,
          winnerName: winnerName,
          scoreText: (isAr ? 'تم أسر جميع قطع الخصم!' : 'Captured all enemy pieces!'),
          gameKey: 'dama'
        });
        return;
      }
    }

    if (typeof Snd !== 'undefined') {
      if (isWin && Snd.win) Snd.win();
      else if (!isLocal && Snd.loss) Snd.loss();
      else if (Snd.win) Snd.win();
    }

    let ov = document.getElementById('dama-win-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'dama-win-overlay';
      ov.className = 'overlay show';
      document.body.appendChild(ov);
    } else {
      ov.className = 'overlay show';
    }

    let icon = '🏆';
    let title = '';
    let desc = '';
    let cardClass = 'victory-card';

    if (isLocal) {
      const winnerName = (DamaGame.winner === 'w') ? (isAr ? 'اللاعب 1' : 'Player 1') : (isAr ? 'اللاعب 2' : 'Player 2');
      title = isAr ? `فوز ${winnerName} بالداما! 👑🎉` : `${winnerName} Won! 👑🎉`;
      desc = isAr ? 'تم حسم معركة الداما بذكاء وتكتيك رائع!' : 'Magnificent tactical Draughts victory!';
    } else if (isWin) {
      icon = '👑🎉';
      title = isAr ? 'فوز ملكي بالداما!' : 'Victory!';
      desc = isAr ? 'تمت السيطرة الكاملة على اللوح وسقوط جميع دفاعات الخصم!' : 'All opponent pieces cleared!';
      cardClass = 'victory-card';
    } else {
      icon = '🛡️';
      title = isAr ? 'خسارة الجولة' : 'Defeat';
      desc = isAr ? 'تفوق مجيب في هذه الجولة، حاول مرة أخرى!' : 'Mujib took control this match, try again!';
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
          <button class="primary-btn btn-3d-replay" id="btn-dm-again" type="button" style="flex:1; padding:9px 12px; font-size:13px;">
            <span>🔄 ${isAr ? 'إعادة اللعب' : 'Play Again'}</span>
          </button>
          <button class="ghost-btn btn-3d-home" id="btn-dm-home" type="button" style="flex:1; padding:9px 12px; font-size:13px;">
            <span>🏠 ${isAr ? 'الرئيسية' : 'Home'}</span>
          </button>
        </div>
      </div>
    `;

    ov.querySelector('#btn-dm-again').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
      DamaGame.startMatch();
    };
    ov.querySelector('#btn-dm-home').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
      DamaGame.active = false;
      if (typeof switchScreen === 'function') switchScreen('home');
    };
  }
};

window.DamaGame = DamaGame;
