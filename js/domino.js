/* ===== Quoridor Pro — Deluxe 3D Dominoes (دومينو المحترفين) ===== */

const Domino = {
  // Config & State
  active: false,
  mode: 'ai', // 'ai' | 'local' | 'wifi'
  numPlayers: 2,
  targetScore: 100,
  turnTimerSec: 25,
  timerId: null,
  timerLeft: 25,
  theme: 'ivory', // 'ivory' | 'obsidian' | 'emerald' | 'sapphire'

  // Match State
  roundNumber: 1,
  lastWinningTeam: null, // Track consecutive wins for target conversion rule
  scores: [0, 0, 0, 0],
  teamScores: { 0: 0, 1: 0 }, // Team 0 (P0 + P2) vs Team 1 (P1 + P3)

  // Current Round State
  boneyard: [],
  hands: [[], [], [], []],
  boardChain: [], // Tiles laid on table from Head (index 0) to Tail (index length-1)
  openEnds: { head: null, tail: null },
  turn: 0,
  starterPlayer: 0,
  isBlocked: false,
  roundOver: false,
  matchOver: false,
  consecutivePasses: 0,

  // Player Names & AI state
  names: ['أنت', 'مجيب', 'لاعب 3', 'لاعب 4'],
  botFlags: [false, true, true, true],
  myPlayerIndex: 0,

  // Drag & Drop Session State
  draggingTile: null,
  dragGhost: null,
  dragTargetEnd: null,

  // Tile dimensions on table (fixed, crisp, touch-friendly)
  TILE_W: 56,
  TILE_H: 28,

  // Pip coordinates (normalized 0..1 inside half-tile square)
  PIP_PATTERNS: {
    0: [],
    1: [[0.5, 0.5]],
    2: [[0.28, 0.28], [0.72, 0.72]],
    3: [[0.26, 0.26], [0.5, 0.5], [0.74, 0.74]],
    4: [[0.28, 0.28], [0.72, 0.28], [0.28, 0.72], [0.72, 0.72]],
    5: [[0.26, 0.26], [0.74, 0.26], [0.5, 0.5], [0.26, 0.74], [0.74, 0.74]],
    6: [[0.28, 0.22], [0.28, 0.5], [0.28, 0.78], [0.72, 0.22], [0.72, 0.5], [0.72, 0.78]]
  },

  /* Generate the classic Double-6 set (28 tiles) */
  createFullDeck() {
    const deck = [];
    let id = 0;
    for (let i = 0; i <= 6; i++) {
      for (let j = i; j <= 6; j++) {
        deck.push({
          id: id++,
          left: i,
          right: j,
          isDouble: (i === j),
          pipSum: i + j
        });
      }
    }
    return deck;
  },

  /* Shuffle array in-place */
  shuffle(arr) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  },

  /* Launch Domino Screen from home or Wi-Fi */
  launch(opts = {}) {
    Domino.active = true;
    Domino.mode = opts.mode || (App.mode === 'wifi' ? 'wifi' : (App.mode === 'ai' ? 'ai' : 'local'));
    Domino.numPlayers = opts.np || (Domino.mode === 'ai' ? 2 : (App.np || 2));
    Domino.targetScore = opts.target || +(localStorage.getItem('qp_domino_target') || 100);
    Domino.theme = localStorage.getItem('qp_domino_theme') || 'ivory';

    // Player Names
    if (Domino.mode === 'ai') {
      Domino.names = [
        App.lang === 'ar' ? 'أنت' : 'You',
        App.lang === 'ar' ? 'مجيب 🤖' : 'Mujeeb 🤖'
      ];
      Domino.botFlags = [false, true];
      Domino.myPlayerIndex = 0;
    } else if (Domino.mode === 'wifi') {
      Domino.numPlayers = WiFi.maxPlayers || 2;
      Domino.names = [];
      Domino.botFlags = [];
      for (let i = 0; i < Domino.numPlayers; i++) {
        const p = (WiFi.players || []).find(x => x.playerIndex === i);
        Domino.names.push(p ? p.name : `Player ${i + 1}`);
        Domino.botFlags.push(false);
      }
      Domino.myPlayerIndex = WiFi.myPlayerIndex || 0;
    } else {
      Domino.names = [];
      Domino.botFlags = [];
      for (let i = 0; i < Domino.numPlayers; i++) {
        Domino.names.push(App.nameFor ? App.nameFor(i) : `لاعب ${i + 1}`);
        Domino.botFlags.push(false);
      }
      Domino.myPlayerIndex = 0;
    }

    Domino.roundNumber = 1;
    Domino.lastWinningTeam = null;
    Domino.scores = Array(Domino.numPlayers).fill(0);
    Domino.teamScores = { 0: 0, 1: 0 };
    Domino.matchOver = false;

    switchScreen('domino');
    Domino.buildUI();
    // Deliberate 320ms pause so screen is fully open and visible before tiles deal
    setTimeout(() => {
      if (Domino.active) Domino.startNewRound();
    }, 320);
  },

  /* Start a fresh round */
  
  startDealingAnimation(callback) {
    Domino.hands = Array.from({ length: Domino.numPlayers }, () => []);
    Domino.renderHand();
    Domino.renderOpponents();
    Domino.updateHUD();

    const tilesPerPlayer = 7;
    let tileIdx = 0;
    const totalDeal = tilesPerPlayer * Domino.numPlayers;
    let completed = 0;

    const dealNext = () => {
      if (tileIdx >= totalDeal) return;

      const p = tileIdx % Domino.numPlayers;
      tileIdx++;

      let targetRect;
      if (p === Domino.myPlayerIndex) {
        const rackEl = document.getElementById('domino-hand-rack');
        targetRect = rackEl ? rackEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 80, width: 220, height: 80 };
      } else {
        const oppEl = document.querySelector('.domino-opp-chip') || document.getElementById('domino-opponents-bar');
        targetRect = oppEl ? oppEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: 40, width: 80, height: 30 };
      }

      if (Domino.boneyard.length > 0) {
        const t = Domino.boneyard.pop();
        Domino.spawnFlyingTile(targetRect, () => {
          Domino.hands[p].push(t);
          Domino.updateHUD();
          if (p === Domino.myPlayerIndex) Domino.renderHand();
          else Domino.renderOpponents();
          completed++;
          if (completed === totalDeal) {
            if (callback) callback();
          }
        });
      } else {
        completed++;
        if (completed === totalDeal && callback) callback();
      }

      if (tileIdx < totalDeal) {
        setTimeout(dealNext, 110);
      }
    };

    dealNext();
  },

  startNewRound() {
    Domino.roundOver = false;
    Domino.isBlocked = false;
    Domino.consecutivePasses = 0;
    Domino.boardChain = [];
    Domino.openEnds = { head: null, tail: null };

    // 1. Deck & Dealing: 7 tiles per player
    Domino.boneyard = Domino.shuffle(Domino.createFullDeck());
    Domino.hands = Array.from({ length: Domino.numPlayers }, () => []);

    Domino.renderTable();
    Domino.renderHand();
    Domino.renderOpponents();
    Domino.updateHUD();

    Domino.startDealingAnimation(() => {
      // 2. Determine Starter Player:
      // Highest double (6-6 down to 0-0), or highest single tile
      let starter = 0;
      let bestDouble = -1;
      let bestTileSum = -1;

      for (let p = 0; p < Domino.numPlayers; p++) {
        for (const t of Domino.hands[p]) {
          if (t.isDouble && t.left > bestDouble) {
            bestDouble = t.left;
            starter = p;
          }
          if (bestDouble === -1 && t.pipSum > bestTileSum) {
            bestTileSum = t.pipSum;
            starter = p;
          }
        }
      }

      Domino.starterPlayer = starter;
      Domino.turn = starter;

      const starterName = Domino.names[starter];
      // Toast removed

      Domino.renderTable();
      Domino.updateHUD();
      Domino.startTurnTimer();

      if (Domino.turn === Domino.myPlayerIndex) {
        if (Snd.turnAlert) Snd.turnAlert();
      } else if (Domino.isBot(Domino.turn)) {
        setTimeout(() => Domino.botAction(), 350);
      }
    });
  },

  isBot(playerIndex) {
    if (Domino.mode === 'ai') return playerIndex !== 0;
    if (Domino.mode === 'wifi') return Domino.botFlags[playerIndex] === true;
    return false;
  },

  /* Build main UI layout for Domino screen */
  buildUI() {
    const scr = document.getElementById('screen-domino');
    if (!scr) return;

    scr.innerHTML = `
      <div class="domino-header">
        <div class="domino-hdr-left">
          <button class="domino-ico-btn" id="domino-btn-quit" title="${App.t('back')}">✕</button>
          <button class="domino-ico-btn" id="domino-btn-settings" title="الإعدادات">⚙️</button>
          <button class="domino-theme-picker" id="domino-theme-btn" title="تغيير المظهر">🎨</button>
          <button class="domino-target-btn" id="domino-target-btn" title="${App.lang === 'ar' ? 'تحديد نقاط الفوز' : 'Target Score'}">🎯 <span id="domino-target-label">${Domino.targetScore}</span></button>
        </div>

        <div class="domino-hdr-center">
          <span class="domino-clean-turn-badge" id="domino-turn-badge" style="display:none;">⚡ ${App.lang === 'ar' ? 'دورك' : 'Your Turn'}</span>
        </div>

        <div class="domino-hdr-right">
          <div class="domino-timer-pill" id="domino-timer-pill">
            <span class="timer-num" id="domino-timer-text">10</span>s
          </div>
        </div>
      </div>

      <!-- Opponent Hands Info Indicators (At Top Above Table) -->
      <div class="domino-opponents-bar" id="domino-opponents-bar">
        <!-- Rendered dynamically -->
      </div>

      <!-- Main Domino Table (Fixed Size, Square aspect-ratio matching other boards) -->
      <div class="domino-table-wrapper" id="domino-table-wrapper">
        <div class="domino-table ${Domino.theme}" id="domino-table">
          <!-- Fixed Coordinate Surface for Snake Layout -->
          <div class="domino-surface" id="domino-surface"></div>

          <!-- Boneyard Deck Box in Corner (Top z-index, Touch & Drag) -->
          <div class="domino-boneyard-box" id="domino-boneyard-box" title="${App.lang === 'ar' ? 'اسحب' : 'Draw'}">
            <div class="uno-bank-arrow" id="domino-bank-arrow">
              <div class="arrow-down-icon">⬇</div>
              <div class="arrow-pulse-glow"></div>
            </div>
            <div class="boneyard-tiles-stack">
              <div class="boneyard-tile-back t3"></div>
              <div class="boneyard-tile-back t2"></div>
              <div class="boneyard-tile-back t1">
                <span class="boneyard-brand">🀄</span>
                <span class="boneyard-count" id="domino-bank-count">14</span>
              </div>
            </div>
            <span class="boneyard-title">${App.lang === 'ar' ? 'اسحب' : 'Draw'}</span>
          </div>

          <!-- Glowing Snap Dropzones at Head & Tail -->
          <div class="domino-dropzone head-zone" id="zone-head" style="display:none;">
            <div class="dropzone-snap-ring"></div>
            <span class="dropzone-text">◀ الطرف الأول (<strong id="lbl-head-val">?</strong>)</span>
          </div>
          <div class="domino-dropzone tail-zone" id="zone-tail" style="display:none;">
            <div class="dropzone-snap-ring"></div>
            <span class="dropzone-text">الطرف الثاني (<strong id="lbl-tail-val">?</strong>) ▶</span>
          </div>
        </div>
      </div>

      <!-- Player Tile Rack (Hand) at Bottom of Screen -->
      <div class="domino-hand-section">
        <div class="domino-tiles-rack" id="domino-hand-rack">
          <!-- Tiles rendered dynamically with Drag & Drop -->
        </div>
      </div>

      
      <!-- Domino Settings Modal -->
      <div class="overlay" id="domino-settings-modal">
        <div class="uno-settings-card">
          <h3>⚙️ ${App.lang === 'ar' ? 'إعدادات اللعبة' : 'Game Settings'}</h3>
          <div class="settings-toggles">
            <label class="toggle-row">
              <span>🎵 ${App.lang === 'ar' ? 'الموسيقى' : 'Music'}</span>
              <input type="checkbox" id="domino-opt-music" ${Snd.musicOn ? 'checked' : ''}>
            </label>
            <label class="toggle-row">
              <span>🔊 ${App.lang === 'ar' ? 'المؤثرات الصوتية' : 'Sound Effects'}</span>
              <input type="checkbox" id="domino-opt-sfx" ${!Snd.muted ? 'checked' : ''}>
            </label>
            <label class="toggle-row">
              <span>📳 ${App.lang === 'ar' ? 'الاهتزاز (Haptics)' : 'Vibration'}</span>
              <input type="checkbox" id="domino-opt-haptics" ${App.haptics !== false ? 'checked' : ''}>
            </label>
          </div>
          <button class="uno-glass-act-btn" id="btn-close-domino-settings">${App.lang === 'ar' ? 'إغلاق' : 'Close'}</button>
        </div>
      </div>

      <!-- End-Choice Modal (fallback for tap on dual-matching tile) -->
      <div class="overlay" id="domino-choice-modal">
        <div class="domino-choice-card">
          <h3>${App.lang === 'ar' ? 'اختر الطرف لوضع القطعة' : 'Choose which end to place tile'}</h3>
          <div class="domino-choice-row">
            <button class="primary-btn" id="choice-btn-head">◀ الطرف الأول</button>
            <button class="primary-btn" id="choice-btn-tail">الطرف الثاني ▶</button>
          </div>
          <button class="ghost-btn" id="choice-btn-cancel">${App.lang === 'ar' ? 'إلغاء' : 'Cancel'}</button>
        </div>
      </div>
    `;

    // Hook listeners
    
    const domSetBtn = scr.querySelector('#domino-btn-settings');
    const domSetModal = document.getElementById('domino-settings-modal');
    if (domSetBtn && domSetModal) {
      domSetBtn.onclick = () => { Snd.click(); domSetModal.classList.add('show'); };
    domSetModal.onclick = (e) => { if (e.target === domSetModal) { Snd.click(); domSetModal.classList.remove('show'); } };
    }
    const domCloseBtn = scr.querySelector('#btn-close-domino-settings');
    if (domCloseBtn && domSetModal) {
      domCloseBtn.onclick = () => { Snd.click(); domSetModal.classList.remove('show'); };
    }

    const dMus = scr.querySelector('#domino-opt-music');
    if (dMus) dMus.onchange = (e) => { Snd.setMusic(e.target.checked); };
    const dSfx = scr.querySelector('#domino-opt-sfx');
    if (dSfx) dSfx.onchange = (e) => { Snd.setSfx(e.target.checked); };
    const dHap = scr.querySelector('#domino-opt-haptics');
    if (dHap) dHap.onchange = (e) => { App.haptics = e.target.checked; localStorage.setItem('qp_haptics', e.target.checked ? '1' : '0'); };

    scr.querySelector('#domino-btn-quit').onclick = () => {
      Snd.click();
      Domino.confirmQuit();
    };

    scr.querySelector('#domino-theme-btn').onclick = () => {
      Snd.click();
      Domino.cycleTheme();
    };

    const targetBtn = scr.querySelector('#domino-target-btn');
    if (targetBtn) {
      targetBtn.onclick = () => {
        Snd.click();
        Domino.cycleTargetScore();
      };
    }

    // Draw & Reward buttons removed as requested

    // Boneyard Touch / Click
    const boneyardBox = scr.querySelector('#domino-boneyard-box');
    boneyardBox.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      Snd.click();
      Domino.playerDrawAction();
    });

    // Dropzone Tap fallbacks
    scr.querySelector('#zone-head').onclick = () => {
      if (Domino.selectedTile) Domino.executePlay(Domino.selectedTile, 'head');
    };
    scr.querySelector('#zone-tail').onclick = () => {
      if (Domino.selectedTile) Domino.executePlay(Domino.selectedTile, 'tail');
    };

    Domino.applyCamera();
  },

  /* Cycle target winning score (50, 100, 150, 200, 250) */
  cycleTargetScore() {
    const scores = [50, 100, 150, 200, 250];
    let curIdx = scores.indexOf(Domino.targetScore);
    if (curIdx === -1) curIdx = 1;
    const nextScore = scores[(curIdx + 1) % scores.length];
    Domino.setTargetScore(nextScore);
  },

  setTargetScore(score) {
    Domino.targetScore = score;
    try { localStorage.setItem('qp_domino_target_score', score); } catch (_) {}
    const lbl = document.getElementById('domino-target-label');
    if (lbl) lbl.textContent = score;
    Domino.updateHUD();
    toast(App.lang === 'ar' ? `🎯 نقاط الفوز: ${score} نقطة` : `🎯 Target Score: ${score} pts`);
  },

  /* Cycle visual themes */
  cycleTheme() {
    const themes = ['ivory', 'obsidian', 'emerald', 'sapphire'];
    const curIdx = themes.indexOf(Domino.theme);
    Domino.theme = themes[(curIdx + 1) % themes.length];
    localStorage.setItem('qp_domino_theme', Domino.theme);
    const tbl = document.getElementById('domino-table');
    if (tbl) tbl.className = `domino-table ${Domino.theme}`;
    Domino.renderTable();
    Domino.renderHand();
    toast(App.lang === 'ar' ? `🎨 المظهر: ${Domino.theme}` : `🎨 Theme: ${Domino.theme}`);
  },

  /* Camera perspective rotation in Wi-Fi match */
  applyCamera() {
    const wrapper = document.getElementById('domino-table');
    if (!wrapper) return;
    wrapper.style.transform = '';
    wrapper.dataset.rotation = '0';
  },

  /* Turn Timer (25s countdown) */
  startTurnTimer() {
    clearInterval(Domino.timerId);
    const isBot = Domino.isBot(Domino.turn);
    Domino.turnTimerSec = isBot ? 5 : 10; // User requirement: 10s for human, 5s for AI
    Domino.timerLeft = Domino.turnTimerSec;
    const txt = document.getElementById('domino-timer-text');
    const pill = document.getElementById('domino-timer-pill');
    if (txt) txt.textContent = Domino.timerLeft;
    if (pill) pill.classList.remove('urgent');

    Domino.timerId = setInterval(() => {
      if (Domino.roundOver || Domino.matchOver) {
        clearInterval(Domino.timerId);
        return;
      }
      Domino.timerLeft--;
      if (txt) txt.textContent = Math.max(0, Domino.timerLeft);

      if (Domino.timerLeft <= (isBot ? 2 : 3)) {
        if (pill) pill.classList.add('urgent');
        Snd.blip(600, 0.05, 'sine', 0.08);
      }

      if (Domino.timerLeft <= 0) {
        clearInterval(Domino.timerId);
        if (isBot) {
          Domino.botAction();
        } else {
          // Human timeout reached (after 10s)
          const hand = Domino.hands[Domino.myPlayerIndex] || [];
          const playable = Domino.getPlayableTiles(hand);
          if (playable.length > 0) {
            toast(App.lang === 'ar' ? '⏰ انتهى الوقت! تم لعب حجر تلقائياً.' : '⏰ Time out! Tile played.');
            const p = playable[0];
            Domino.executePlay(p.tile, (p.end === 'head') ? 'head' : 'tail');
          } else if (Domino.boneyard.length > 0) {
            toast(App.lang === 'ar' ? '⏰ انتهى الوقت! تم السحب تلقائياً.' : '⏰ Time out! Drawing tile.');
            Domino.playerDrawAction();
          } else {
            toast(App.lang === 'ar' ? '⏰ انتهى الوقت! تم تمرير الدور.' : '⏰ Time out! Turn passed.');
            Domino.playerPassAction();
          }
        }
      }
    }, 1000);
  },

  /* Update Scoreboard & HUD */
  updateHUD() {
    const isMyTurn = (Domino.turn === Domino.myPlayerIndex) && !Domino.roundOver;
    const myHand = Domino.hands[Domino.myPlayerIndex] || [];
    const playable = Domino.getPlayableTiles(myHand);

    // 1. Update Turn Badge (دورك فقط)
    const turnBadge = document.getElementById('domino-turn-badge');
    if (turnBadge) {
      if (isMyTurn) {
        turnBadge.style.display = 'inline-flex';
        turnBadge.textContent = App.lang === 'ar' ? '⚡ دورك' : '⚡ Your Turn';
      } else {
        turnBadge.style.display = 'none';
      }
    }

    // 2. Update Bank Count & Glow / Bobbing Arrow
    const bCount = document.getElementById('domino-bank-count');
    if (bCount) bCount.textContent = Domino.boneyard.length;

    const bankBox = document.getElementById('domino-boneyard-box');
    const bankArrow = document.getElementById('domino-bank-arrow');

    if (isMyTurn && playable.length === 0) {
      if (Domino.boneyard.length > 0) {
        if (bankBox) bankBox.classList.add('must-draw');
        if (bankArrow) bankArrow.style.display = 'block';
      } else {
        if (bankBox) bankBox.classList.remove('must-draw');
        if (bankArrow) bankArrow.style.display = 'none';
        // Auto pass when player has no tiles to play and bank is empty
        setTimeout(() => {
          if (Domino.turn === Domino.myPlayerIndex && !Domino.roundOver) {
            Domino.playerPassAction();
          }
        }, 400);
      }
    } else {
      if (bankBox) bankBox.classList.remove('must-draw');
      if (bankArrow) bankArrow.style.display = 'none';
    }

    // 3. Render Hand, Opponents & Dropzones reliably
    Domino.renderHand();
    Domino.renderOpponents();
    Domino.updateDropzones();
  },

  /* Update Draw & Pass buttons visibility */
  updateActionButtons() {
    const isMyTurn = (Domino.turn === Domino.myPlayerIndex) && !Domino.roundOver;
    const drawBtn = document.getElementById('btn-domino-draw');
    const passBtn = document.getElementById('btn-domino-pass');
    const bankBox = document.getElementById('domino-boneyard-box');
    if (!drawBtn || !passBtn) return;

    if (!isMyTurn) {
      drawBtn.style.display = 'none';
      passBtn.style.display = 'none';
      if (bankBox) bankBox.classList.remove('must-draw');
      return;
    }

    const myHand = Domino.hands[Domino.myPlayerIndex] || [];
    const playable = Domino.getPlayableTiles(myHand);

    if (playable.length > 0) {
      drawBtn.style.display = 'none';
      passBtn.style.display = 'none';
      if (bankBox) bankBox.classList.remove('must-draw');
    } else {
      if (Domino.boneyard.length > 0) {
        drawBtn.style.display = 'inline-flex';
        drawBtn.innerHTML = `📥 ${App.lang === 'ar' ? 'اسحب من البنك' : 'Draw'}`;
        passBtn.style.display = 'none';
        if (bankBox) bankBox.classList.add('must-draw');
        
      } else {
        // User rule: إذا لم يكن لدى اللاعب حجر يلعبها ونفذت الاحجار من البنك فانه يمرر اللعب للاعب الاخر تلقائيا
        drawBtn.style.display = 'none';
        passBtn.style.display = 'none';
        if (bankBox) bankBox.classList.remove('must-draw');
        toast(App.lang === 'ar' ? '⏭️ لا توجد قطع صالحة ونفد البنك، تم تمرير الدور تلقائياً!' : '⏭️ No moves & Bank empty, passing turn automatically!');
        setTimeout(() => {
          if (Domino.turn === Domino.myPlayerIndex && !Domino.roundOver) {
            Domino.playerPassAction();
          }
        }, 600);
      }
    }
  },

  /* Render opponents tile indicators around table */
  renderOpponents() {
    const bar = document.getElementById('domino-opponents-bar');
    if (!bar) return;
    let html = '';
    const icons = ['🟢', '🤖', '🟡', '🟣'];

    for (let p = 0; p < Domino.numPlayers; p++) {
      if (p === Domino.myPlayerIndex) continue;
      const cnt = (Domino.hands[p] || []).length;
      const isCurrent = (Domino.turn === p);
      html += `
        <div class="domino-opp-chip ${isCurrent ? 'active-turn' : ''}">
          <span class="opp-avatar">${icons[p % icons.length]}</span>
          <span class="opp-name">${Domino.names[p]}</span>
          <span class="opp-tile-badge">🀄 ${cnt} ${App.lang === 'ar' ? 'أحجار' : 'tiles'}</span>
        </div>
      `;
    }
    bar.innerHTML = html;
  },

  /* Generate 3D SVG markup for a single Domino tile (دستور لعبة الدومينو - التصميم العاجي الفاخر) */
  renderTileSVG(left, right, isVertical = true, width = 42, height = 84) {
    const w = isVertical ? width : height;
    const h = isVertical ? height : width;
    const half = isVertical ? h / 2 : w / 2;
    const pipFill = '#0a0a0c'; // Pure deep black pips
    const dividerColor = '#18181b'; // Black divider ending before edges

    const renderHalfPips = (count, offsetX, offsetY, boxW, boxH) => {
      const coords = Domino.PIP_PATTERNS[count] || [];
      const r = Math.max(2.2, Math.min(boxW, boxH) * 0.088);
      return coords.map(([nx, ny]) => {
        const cx = Math.round(offsetX + nx * boxW);
        const cy = Math.round(offsetY + ny * boxH);
        return `
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="${pipFill}" />
          <circle cx="${cx - r * 0.22}" cy="${cy - r * 0.22}" r="${r * 0.35}" fill="#ffffff" opacity="0.35" />
          <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="rgba(0,0,0,0.6)" stroke-width="0.5" />
        `;
      }).join('');
    };

    let pipsA = '', pipsB = '', divider = '';

    if (isVertical) {
      pipsA = renderHalfPips(left, 0, 0, w, half);
      pipsB = renderHalfPips(right, 0, half, w, half);
      divider = `<line x1="${w * 0.12}" y1="${half}" x2="${w * 0.88}" y2="${half}" stroke="${dividerColor}" stroke-width="1.8" stroke-linecap="round" />`;
    } else {
      pipsA = renderHalfPips(left, 0, 0, half, h);
      pipsB = renderHalfPips(right, half, 0, half, h);
      divider = `<line x1="${half}" y1="${h * 0.12}" x2="${half}" y2="${h * 0.88}" stroke="${dividerColor}" stroke-width="1.8" stroke-linecap="round" />`;
    }

    return `
      <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="domino-tile-svg">
        <defs>
          <linearGradient id="pureWhiteGrad-${left}-${right}-${isVertical ? 'v' : 'h'}" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="30%" stop-color="#ffffff" />
            <stop offset="75%" stop-color="#f8f8fa" />
            <stop offset="100%" stop-color="#ebecee" />
          </linearGradient>
          <filter id="tileBevelShadow" x="-15%" y="-15%" width="130%" height="130%">
            <feDropShadow dx="1" dy="2.5" stdDeviation="2.2" flood-color="rgba(0,0,0,0.48)" />
          </filter>
        </defs>
        <!-- Pure White Luxury 3D Tile with Shadow -->
        <rect x="1.5" y="1.5" width="${w - 3}" height="${h - 3}" rx="6" fill="url(#pureWhiteGrad-${left}-${right}-${isVertical ? 'v' : 'h'})" stroke="#d1d5db" stroke-width="1.2" filter="url(#tileBevelShadow)" />
        <!-- Inner Specular Highlight Line -->
        <rect x="2.5" y="2.5" width="${w - 5}" height="${h - 5}" rx="5" fill="none" stroke="rgba(255,255,255,0.95)" stroke-width="1" />
        ${divider}
        ${pipsA}
        ${pipsB}
      </svg>
    `;
  },

  /* -------------------------------------------------------------
     STRICT MATCHING LOGIC (BUG 1 FIX)
  ------------------------------------------------------------- */
  checkValidMove(tile, targetEnd) {
    if (!tile) return false;
    if (Domino.boardChain.length === 0) return true; // Initial tile is always valid
    const { head, tail } = Domino.openEnds;

    if (targetEnd === 'head') {
      return (tile.left === head || tile.right === head);
    }
    if (targetEnd === 'tail') {
      return (tile.left === tail || tile.right === tail);
    }
    if (targetEnd === 'any' || !targetEnd) {
      return (tile.left === head || tile.right === head || tile.left === tail || tile.right === tail);
    }
    return false;
  },

  /* Get list of playable tiles in hand against current board chain */
  getPlayableTiles(hand) {
    if (!hand || !hand.length) return [];
    if (Domino.boardChain.length === 0) {
      // First tile of round: if starter player holds high double, must play it
      if (Domino.roundNumber === 1) {
        let bestDouble = -1;
        hand.forEach(t => { if (t.isDouble && t.left > bestDouble) bestDouble = t.left; });
        if (bestDouble !== -1) {
          return hand.filter(t => t.isDouble && t.left === bestDouble).map(t => ({ tile: t, end: 'start' }));
        }
      }
      return hand.map(t => ({ tile: t, end: 'start' }));
    }

    const { head, tail } = Domino.openEnds;
    const matches = [];

    hand.forEach(tile => {
      const matchHead = (tile.left === head || tile.right === head);
      const matchTail = (tile.left === tail || tile.right === tail);

      if (matchHead && matchTail) {
        matches.push({ tile, end: 'both' });
      } else if (matchHead) {
        matches.push({ tile, end: 'head' });
      } else if (matchTail) {
        matches.push({ tile, end: 'tail' });
      }
    });

    return matches;
  },

  /* -------------------------------------------------------------
     DRAG AND DROP INPUT SYSTEM & ARCHED FAN HAND (دستور لعبة الدومينو 5)
  ------------------------------------------------------------- */
  renderHand() {
    const rack = document.getElementById('domino-hand-rack');
    const handSec = document.querySelector('.domino-hand-section');
    if (!rack) return;

    const hand = Domino.hands[Domino.myPlayerIndex] || [];
    const playable = Domino.getPlayableTiles(hand);
    const isMyTurn = (Domino.turn === Domino.myPlayerIndex) && !Domino.roundOver;
    const total = hand.length;

    rack.style.pointerEvents = isMyTurn ? 'auto' : 'none';
    rack.style.opacity = isMyTurn ? '1' : '0.65';
    rack.innerHTML = '';

    const screenW = window.innerWidth || 360;
    const maxRackW = Math.min(screenW - 14, 420);

    // Exact tile width calibrated so up to 8 tiles crowd comfortably across the mobile screen
    const tileW = Math.max(32, Math.min(40, Math.floor((maxRackW - 28) / 8)));
    const tileH = tileW * 2;

    const isTwoRows = total > 8;
    if (handSec) {
      handSec.classList.toggle('two-rows', isTwoRows);
    }

    const createTileElement = (tile, idx) => {
      const canPlay = isMyTurn && playable.some(p => p.tile.id === tile.id);
      const div = document.createElement('div');
      div.className = `domino-hand-tile ${canPlay ? 'playable' : 'dimmed'}`;
      div.dataset.tileId = tile.id;
      div.style.width = tileW + 'px';
      div.style.height = tileH + 'px';
      div.style.transform = canPlay ? 'translateY(-10px)' : 'translateY(0px)';
      div.innerHTML = Domino.renderTileSVG(tile.left, tile.right, true, tileW, tileH);

      if (canPlay) {
        div.addEventListener('pointerdown', (e) => {
          Domino.startTileDrag(e, tile, div);
        });
      }
      return div;
    };

    if (!isTwoRows) {
      // Single Row: up to 8 tiles crowded together without disappearing
      const rowDiv = document.createElement('div');
      rowDiv.className = 'domino-tiles-row row-bottom';
      const gap = total <= 1 ? 0 : Math.max(2, Math.min(8, Math.floor((maxRackW - (total * tileW)) / Math.max(1, total - 1))));
      rowDiv.style.gap = gap + 'px';

      hand.forEach((tile, idx) => {
        rowDiv.appendChild(createTileElement(tile, idx));
      });
      rack.appendChild(rowDiv);
    } else {
      // Two Rows:
      // Bottom row (front) holds 8 tiles crowded
      // Top row (above) holds remaining tiles with exact same tile size
      const bottomTiles = hand.slice(0, 8);
      const topTiles = hand.slice(8);

      const topRowDiv = document.createElement('div');
      topRowDiv.className = 'domino-tiles-row row-top';
      const topGap = topTiles.length <= 1 ? 0 : Math.max(2, Math.min(8, Math.floor((maxRackW - (topTiles.length * tileW)) / Math.max(1, topTiles.length - 1))));
      topRowDiv.style.gap = topGap + 'px';

      topTiles.forEach((tile, idx) => {
        topRowDiv.appendChild(createTileElement(tile, idx + 8));
      });

      const bottomRowDiv = document.createElement('div');
      bottomRowDiv.className = 'domino-tiles-row row-bottom';
      const bottomGap = Math.max(2, Math.min(8, Math.floor((maxRackW - (8 * tileW)) / 7)));
      bottomRowDiv.style.gap = bottomGap + 'px';

      bottomTiles.forEach((tile, idx) => {
        bottomRowDiv.appendChild(createTileElement(tile, idx));
      });

      rack.appendChild(topRowDiv);
      rack.appendChild(bottomRowDiv);
    }
  },

  startTileDrag(ev, tile, tileEl) {
    if (Domino.turn !== Domino.myPlayerIndex || Domino.roundOver) return;
    ev.preventDefault();
    ev.stopPropagation();

    Domino.draggingTile = tile;
    Domino.selectedTile = tile;
    Domino.dragTargetEnd = null;

    try {
      tileEl.setPointerCapture(ev.pointerId);
    } catch (_) {}

    tileEl.style.opacity = '0.2';
    tileEl.classList.add('is-dragging');

    Domino.updateDropzones(true, tile);

    const ghost = document.createElement('div');
    ghost.className = 'domino-drag-ghost';
    ghost.innerHTML = Domino.renderTileSVG(tile.left, tile.right, true, 42, 84);
    ghost.style.position = 'fixed';
    ghost.style.zIndex = '99999';
    ghost.style.pointerEvents = 'none';
    ghost.style.transition = 'none';
    ghost.style.touchAction = 'none';
    ghost.style.transform = 'translate(-50%, -50%) scale(1.08)';
    ghost.style.left = ev.clientX + 'px';
    ghost.style.top = ev.clientY + 'px';
    document.body.appendChild(ghost);
    Domino.dragGhost = ghost;

    const cleanUp = () => {
      try {
        tileEl.releasePointerCapture(ev.pointerId);
      } catch (_) {}
      window.removeEventListener('pointermove', moveHandler);
      window.removeEventListener('pointerup', upHandler);
      window.removeEventListener('pointercancel', cancelHandler);

      tileEl.style.opacity = '';
      tileEl.classList.remove('is-dragging');
      if (Domino.dragGhost) {
        Domino.dragGhost.remove();
        Domino.dragGhost = null;
      }
      Domino.updateDropzones(false);
    };

    const moveHandler = (e) => {
      e.preventDefault();
      ghost.style.left = e.clientX + 'px';
      ghost.style.top = e.clientY + 'px';
      Domino.checkDropzoneSnap(e.clientX, e.clientY, tile);
    };

    const cancelHandler = (e) => {
      cleanUp();
      Domino.draggingTile = null;
      Domino.dragTargetEnd = null;
    };

    const upHandler = (e) => {
      const dropX = e.clientX;
      const dropY = e.clientY;
      const distMoved = Math.hypot(dropX - ev.clientX, dropY - ev.clientY);

      const tableEl = document.getElementById('domino-table');
      const tableRect = tableEl ? tableEl.getBoundingClientRect() : null;

      const headTile = document.getElementById('domino-tile-head');
      const tailTile = document.getElementById('domino-tile-tail') || headTile;

      let headCX = 0, headCY = 0, tailCX = 0, tailCY = 0;
      let hasTargets = false;

      if (headTile) {
        const hr = headTile.getBoundingClientRect();
        const tr = tailTile ? tailTile.getBoundingClientRect() : hr;
        hasTargets = true;

        if (headTile === tailTile) {
          if (hr.width >= hr.height) {
            headCX = hr.left + hr.width * 0.25;
            headCY = hr.top + hr.height * 0.5;
            tailCX = hr.left + hr.width * 0.75;
            tailCY = hr.top + hr.height * 0.5;
          } else {
            headCX = hr.left + hr.width * 0.5;
            headCY = hr.top + hr.height * 0.25;
            tailCX = tr.left + tr.width * 0.5;
            tailCY = tr.top + tr.height * 0.75;
          }
        } else {
          headCX = hr.left + hr.width / 2;
          headCY = hr.top + hr.height / 2;
          tailCX = tr.left + tr.width / 2;
          tailCY = tr.top + tr.height / 2;
        }
      } else if (Domino.headScreenPoint && Domino.tailScreenPoint) {
        headCX = Domino.headScreenPoint.x;
        headCY = Domino.headScreenPoint.y;
        tailCX = Domino.tailScreenPoint.x;
        tailCY = Domino.tailScreenPoint.y;
        hasTargets = true;
      }

      const distHead = hasTargets ? Math.hypot(dropX - headCX, dropY - headCY) : Infinity;
      const distTail = hasTargets ? Math.hypot(dropX - tailCX, dropY - tailCY) : Infinity;

      const isOverTable = tableRect &&
        dropX >= tableRect.left - 45 &&
        dropX <= tableRect.right + 45 &&
        dropY >= tableRect.top - 45 &&
        dropY <= tableRect.bottom + 45;

      const isNearEnd = distHead < 160 || distTail < 160;

      // Tap-to-play support: if player tapped without dragging, play immediately
      if (distMoved <= 35) {
        cleanUp();
        if (Domino.boardChain.length === 0) {
          Domino.executePlay(tile, 'start');
        } else {
          const canHead = Domino.checkValidMove(tile, 'head');
          const canTail = Domino.checkValidMove(tile, 'tail');
          if (canHead && canTail) {
            Domino.showChoiceModal(tile);
          } else if (canHead) {
            Domino.executePlay(tile, 'head');
          } else if (canTail) {
            Domino.executePlay(tile, 'tail');
          }
        }
        return;
      }

      // Drag and drop release:
      if (isOverTable || isNearEnd) {
        if (Domino.boardChain.length === 0) {
          cleanUp();
          Domino.executePlay(tile, 'start');
        } else {
          const canHead = Domino.checkValidMove(tile, 'head');
          const canTail = Domino.checkValidMove(tile, 'tail');

          if (canHead && canTail) {
            // Player dropped near one specific end:
            // Compare distance to head vs distance to tail accurately
            const chosen = (distHead <= distTail) ? 'head' : 'tail';
            cleanUp();
            Domino.executePlay(tile, chosen);
          } else if (canHead) {
            cleanUp();
            Domino.executePlay(tile, 'head');
          } else if (canTail) {
            cleanUp();
            Domino.executePlay(tile, 'tail');
          } else {
            cleanUp();
            Snd.click();
          }
        }
      } else {
        cleanUp();
        Snd.click();
      }

      Domino.draggingTile = null;
      Domino.dragTargetEnd = null;
    };

    window.addEventListener('pointermove', moveHandler, { passive: false });
    window.addEventListener('pointerup', upHandler);
    window.addEventListener('pointercancel', cancelHandler);
  },

  /* Check magnet snap distance to Dropzones */
  checkDropzoneSnap(clientX, clientY, tile) {
    Domino.dragTargetEnd = null;
    if (Domino.boardChain.length === 0) return;

    const headTile = document.getElementById('domino-tile-head');
    const tailTile = document.getElementById('domino-tile-tail') || headTile;
    if (!headTile) return;

    const hr = headTile.getBoundingClientRect();
    const tr = tailTile ? tailTile.getBoundingClientRect() : hr;

    let headCX = hr.left + hr.width / 2;
    let headCY = hr.top + hr.height / 2;
    let tailCX = tr.left + tr.width / 2;
    let tailCY = tr.top + tr.height / 2;

    if (headTile === tailTile) {
      if (hr.width >= hr.height) {
        headCX = hr.left + hr.width * 0.25;
        tailCX = hr.left + hr.width * 0.75;
      } else {
        headCY = hr.top + hr.height * 0.25;
        tailCY = hr.top + hr.height * 0.75;
      }
    }

    const distHead = Math.hypot(clientX - headCX, clientY - headCY);
    const distTail = Math.hypot(clientX - tailCX, clientY - tailCY);

    const canHead = Domino.checkValidMove(tile, 'head');
    const canTail = Domino.checkValidMove(tile, 'tail');

    const zoneHead = document.getElementById('zone-head');
    const zoneTail = document.getElementById('zone-tail');

    const snapThreshold = 110;
    let snappedHead = false;
    let snappedTail = false;

    if (canHead && canTail) {
      if (distHead <= distTail && distHead < snapThreshold) {
        snappedHead = true;
        Domino.dragTargetEnd = 'head';
      } else if (distTail < distHead && distTail < snapThreshold) {
        snappedTail = true;
        Domino.dragTargetEnd = 'tail';
      }
    } else if (canHead && distHead < snapThreshold) {
      snappedHead = true;
      Domino.dragTargetEnd = 'head';
    } else if (canTail && distTail < snapThreshold) {
      snappedTail = true;
      Domino.dragTargetEnd = 'tail';
    }

    if (zoneHead) zoneHead.classList.toggle('snapped', snappedHead);
    if (zoneTail) zoneTail.classList.toggle('snapped', snappedTail);
    if (headTile) headTile.classList.toggle('end-match-glow', snappedHead || canHead);
    if (tailTile) tailTile.classList.toggle('end-match-glow', snappedTail || canTail);
  },

  /* Update visual Dropzones on the table */
  updateDropzones(activeDrag = false, tile = null) {
    const zoneHead = document.getElementById('zone-head');
    const zoneTail = document.getElementById('zone-tail');
    const headTileEl = document.getElementById('domino-tile-head');
    const tailTileEl = document.getElementById('domino-tile-tail') || (headTileEl && headTileEl.classList.contains('is-head-and-tail') ? headTileEl : null);

    if (!zoneHead || !zoneTail) return;

    if (!activeDrag || Domino.boardChain.length === 0) {
      zoneHead.style.display = 'none';
      zoneTail.style.display = 'none';
      zoneHead.classList.remove('active-drag', 'snapped');
      zoneTail.classList.remove('active-drag', 'snapped');
      if (headTileEl) headTileEl.classList.remove('end-match-glow');
      if (tailTileEl) tailTileEl.classList.remove('end-match-glow');
      return;
    }

    const { head, tail } = Domino.openEnds;
    const canHead = Domino.checkValidMove(tile, 'head');
    const canTail = Domino.checkValidMove(tile, 'tail');

    const lblHead = document.getElementById('lbl-head-val');
    const lblTail = document.getElementById('lbl-tail-val');
    if (lblHead) lblHead.textContent = head;
    if (lblTail) lblTail.textContent = tail;

    zoneHead.style.display = canHead ? 'flex' : 'none';
    zoneTail.style.display = canTail ? 'flex' : 'none';
    if (canHead) zoneHead.classList.add('active-drag');
    if (canTail) zoneTail.classList.add('active-drag');

    // GLOW MATCHING BOARD END TILES:
    if (headTileEl) headTileEl.classList.toggle('end-match-glow', canHead);
    if (tailTileEl) tailTileEl.classList.toggle('end-match-glow', canTail);
  },

  handleTileTap(tile) {
    if (Domino.boardChain.length === 0) {
      Domino.executePlay(tile, 'start');
      return;
    }
    const playable = Domino.getPlayableTiles([tile]);
    if (!playable.length) return;
    const info = playable[0];

    if (info.end === 'both' && Domino.openEnds.head !== Domino.openEnds.tail) {
      // If tapped, place on tail or show choice
      Domino.executePlay(tile, 'tail');
    } else if (info.end === 'head') {
      Domino.executePlay(tile, 'head');
    } else {
      Domino.executePlay(tile, 'tail');
    }
  },

  showChoiceModal(tile) {
    const modal = document.getElementById('domino-choice-modal');
    if (!modal) return;
    modal.classList.add('show');

    modal.querySelector('#choice-btn-head').onclick = () => {
      modal.classList.remove('show');
      Domino.executePlay(tile, 'head');
    };
    modal.querySelector('#choice-btn-tail').onclick = () => {
      modal.classList.remove('show');
      Domino.executePlay(tile, 'tail');
    };
    modal.querySelector('#choice-btn-cancel').onclick = () => {
      modal.classList.remove('show');
    };
  },

  /* -------------------------------------------------------------
     EXECUTE PLAY WITH STRICT MATCHING & SNAP SOUND
  ------------------------------------------------------------- */
    /* -------------------------------------------------------------
     OPPONENT TILE FLIGHT ANIMATION (طيران حجر الخصم إلى الطاولة)
  ------------------------------------------------------------- */
  animateOpponentTileFlight(playerIndex, tile, chosenEnd, onComplete) {
    const oppChips = document.querySelectorAll('.domino-opp-chip');
    let chip = null;
    if (oppChips && oppChips.length > 0) {
      const idx = Math.max(0, playerIndex - 1);
      chip = oppChips[idx] || oppChips[0];
    }
    if (!chip) chip = document.getElementById('domino-opponents-bar');
    const startRect = chip ? chip.getBoundingClientRect() : { left: window.innerWidth / 2 - 40, top: 35, width: 80, height: 32 };

    let targetRect = null;
    if (Domino.boardChain.length === 0) {
      const surf = document.getElementById('domino-surface');
      targetRect = surf ? surf.getBoundingClientRect() : { left: window.innerWidth / 2 - 28, top: window.innerHeight / 2 - 14, width: 56, height: 28 };
    } else if (chosenEnd === 'head') {
      const headEl = document.getElementById('domino-tile-head');
      targetRect = headEl ? headEl.getBoundingClientRect() : null;
    } else {
      const tailEl = document.getElementById('domino-tile-tail') || document.getElementById('domino-tile-head');
      targetRect = tailEl ? tailEl.getBoundingClientRect() : null;
    }

    if (!targetRect || targetRect.width === 0) {
      const surf = document.getElementById('domino-surface');
      targetRect = surf ? surf.getBoundingClientRect() : { left: window.innerWidth / 2 - 28, top: window.innerHeight / 2 - 14, width: 56, height: 28 };
    }

    const isDouble = (tile.left === tile.right);
    const tileW = isDouble ? 28 : 56;
    const tileH = isDouble ? 56 : 28;

    const startX = Math.round(startRect.left + (startRect.width / 2) - (tileW / 2));
    const startY = Math.round(startRect.top + (startRect.height / 2) - (tileH / 2));
    const destX = Math.round(targetRect.left + (targetRect.width / 2) - (tileW / 2));
    const destY = Math.round(targetRect.top + (targetRect.height / 2) - (tileH / 2));
    const deltaX = destX - startX;
    const deltaY = destY - startY;

    const flyer = document.createElement('div');
    flyer.className = 'domino-flying-tile-play';
    flyer.innerHTML = Domino.renderTileSVG(tile.left, tile.right, isDouble, tileW, tileH);
    flyer.style.cssText = `
      position: fixed !important;
      z-index: 999999 !important;
      pointer-events: none !important;
      width: ${tileW}px !important;
      height: ${tileH}px !important;
      left: ${startX}px !important;
      top: ${startY}px !important;
      will-change: transform !important;
      transform: translate3d(0, 0, 0) scale(0.7);
      filter: drop-shadow(0 14px 22px rgba(0,0,0,0.55));
      transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease !important;
    `;
    document.body.appendChild(flyer);

    // Force layout reflow
    void flyer.offsetWidth;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        flyer.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(1)`;
        setTimeout(() => {
          flyer.remove();
          if (onComplete) onComplete();
        }, 365);
      });
    });
  },

  executePlay(tile, chosenEnd = 'tail', isNetworkMove = false) {
    if (!tile) return false;

    // Strict validation
    if (Domino.boardChain.length > 0) {
      if (!Domino.checkValidMove(tile, chosenEnd)) {
        const otherEnd = (chosenEnd === 'head') ? 'tail' : 'head';
        if (Domino.checkValidMove(tile, otherEnd)) {
          chosenEnd = otherEnd;
        } else {
          toast(App.lang === 'ar' ? '⚠️ القطعة غير مطابقة لأطراف السلسلة!' : '⚠️ Tile does not match open ends!');
          return false;
        }
      }
    }

    const p = Domino.turn;
    const hand = Domino.hands[p] || [];
    let idx = hand.findIndex(t => t.id === tile.id);
    if (idx === -1) {
      idx = hand.findIndex(t => (t.left === tile.left && t.right === tile.right) || (t.left === tile.right && t.right === tile.left));
    }
    if (idx !== -1) {
      hand.splice(idx, 1);
    }
    Domino.selectedTile = null;
    Domino.draggingTile = null;
    Domino.renderOpponents();
    Domino.updateHUD();

    const commitDominoPlay = () => {
      if (Domino.boardChain.length === 0) {
      Domino.openEnds = { head: tile.left, tail: tile.right };
      Domino.boardChain.push({
        tile,
        placedEnd: 'start',
        leftVal: tile.left,
        rightVal: tile.right,
        isDouble: tile.isDouble
      });
    } else if (chosenEnd === 'head') {
      const currentHead = Domino.openEnds.head;
      let newHead, innerVal;
      if (tile.right === currentHead) {
        newHead = tile.left;
        innerVal = tile.right;
      } else {
        newHead = tile.right;
        innerVal = tile.left;
      }
      Domino.openEnds.head = newHead;
      Domino.boardChain.unshift({
        tile,
        placedEnd: 'head',
        leftVal: newHead,
        rightVal: innerVal,
        isDouble: tile.isDouble
      });
    } else {
      const currentTail = Domino.openEnds.tail;
      let innerVal, newTail;
      if (tile.left === currentTail) {
        innerVal = tile.left;
        newTail = tile.right;
      } else {
        innerVal = tile.right;
        newTail = tile.left;
      }
      Domino.openEnds.tail = newTail;
      Domino.boardChain.push({
        tile,
        placedEnd: 'tail',
        leftVal: innerVal,
        rightVal: newTail,
        isDouble: tile.isDouble
      });
    }

    Domino.consecutivePasses = 0;
    Snd.domino();
    if (navigator.vibrate) { try { navigator.vibrate(22); } catch (e) {} }

    // Only broadcast local human moves; never echo a move received from network!
    if (Domino.mode === 'wifi' && p === Domino.myPlayerIndex && !isNetworkMove) {
      Domino.broadcastMove(tile, chosenEnd);
    }

    Domino.renderTable();
    Domino.renderHand();
    Domino.renderOpponents();
    Domino.updateHUD();
    Domino.checkRoundEnd();
    };

    if (p !== Domino.myPlayerIndex) {
      Domino.animateOpponentTileFlight(p, tile, chosenEnd, commitDominoPlay);
    } else {
      commitDominoPlay();
    }

    return true;
  },

  /* Check if round is over (Domino or Blocked) */
  checkRoundEnd() {
    if (Domino.hands[Domino.turn].length === 0) {
      Domino.handleRoundWin(Domino.turn, 'domino');
      return;
    }
    Domino.advanceTurn();
  },

  advanceTurn() {
    Domino.turn = (Domino.turn + 1) % Domino.numPlayers;
    Domino.updateHUD();
    Domino.startTurnTimer();

    if (Domino.turn === Domino.myPlayerIndex) {
      if (Snd.turnAlert) Snd.turnAlert();
    } else if (Domino.isBot(Domino.turn)) {
      setTimeout(() => Domino.botAction(), 340);
    }
  },

  /* -------------------------------------------------------------
     AUTOMATIC SEQUENTIAL DRAW (سحب الحجر التلقائي حتى توفر حركة صالحة)
  ------------------------------------------------------------- */
  playerDrawAction() {
    if (Domino.turn !== Domino.myPlayerIndex || Domino.roundOver) return;

    if (Domino.boneyard.length === 0) {
      const drawBtn = document.getElementById('btn-domino-draw');
      if (drawBtn) drawBtn.disabled = false;
      Domino.updateActionButtons();
      setTimeout(() => {
        if (Domino.turn === Domino.myPlayerIndex && !Domino.roundOver) {
          Domino.playerPassAction();
        }
      }, 300);
      return;
    }

    const drawBtn = document.getElementById('btn-domino-draw');
    if (drawBtn) drawBtn.disabled = true;

    const performStepDraw = () => {
      if (Domino.boneyard.length === 0) {
        if (drawBtn) drawBtn.disabled = false;
        Domino.updateActionButtons();
        return;
      }

      const rackEl = document.getElementById('domino-hand-rack');
      const targetRect = rackEl ? rackEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 80, width: 220, height: 80 };

      Domino.spawnFlyingTile(targetRect, () => {
        if (Domino.boneyard.length > 0) {
          const drawn = Domino.boneyard.pop();
          Domino.hands[Domino.myPlayerIndex].push(drawn);
          if (Domino.mode === 'wifi') {
            Domino.broadcastDraw(drawn);
          }
          Domino.updateHUD();
          Domino.renderHand();

          // Check if player now has any playable tile
          const playable = Domino.getPlayableTiles(Domino.hands[Domino.myPlayerIndex]);
          if (playable.length > 0) {
            if (drawBtn) drawBtn.disabled = false;
            Domino.updateActionButtons();
            try { if (Snd.tileSnap) Snd.tileSnap(); } catch (_) {}
          } else {
            // Automatically draw next tile with flying animation
            setTimeout(() => {
              if (Domino.active && Domino.turn === Domino.myPlayerIndex && !Domino.roundOver) {
                performStepDraw();
              }
            }, 90);
          }
        }
      });
    };

    performStepDraw();
  },

  /* Player passes turn */
  playerPassAction() {
    if (Domino.turn !== Domino.myPlayerIndex || Domino.roundOver) return;
    Domino.consecutivePasses++;

    if (Domino.mode === 'wifi') {
      Domino.broadcastPass();
    }

    if (Domino.consecutivePasses >= Domino.numPlayers) {
      Domino.handleBlockedGame();
    } else {
      Domino.advanceTurn();
    }
  },

  broadcastPass() {
    if (typeof WiFi === 'undefined' || !WiFi.connected) return;
    const msg = {
      type: 'DOMINO_PASS',
      playerIndex: Domino.myPlayerIndex
    };
    if (WiFi.isHost) WiFi.broadcast(msg);
    else WiFi.sendToHost(msg);
  },

  /* AI Bot logic */
  
  spawnFlyingTile(targetRect, onComplete) {
    const bankEl = document.getElementById('domino-boneyard-box');
    const startRect = bankEl ? bankEl.getBoundingClientRect() : { left: 40, top: 80, width: 44, height: 60 };

    const flyer = document.createElement('div');
    flyer.className = 'domino-flying-tile';
    flyer.innerHTML = `<div class="boneyard-tile-back t1"><span class="boneyard-brand">🀄</span></div>`;
    flyer.style.position = 'fixed';
    flyer.style.zIndex = '999999';
    flyer.style.pointerEvents = 'none';
    const startX = (startRect.left + startRect.width / 2 - 16);
    const startY = (startRect.top + startRect.height / 2 - 24);
    flyer.style.left = startX + 'px';
    flyer.style.top = startY + 'px';
    flyer.style.width = '32px';
    flyer.style.height = '48px';
    flyer.style.transform = 'translate3d(0, 0, 0) scale(0.85) rotate(-6deg)';
    flyer.style.opacity = '0.7';
    flyer.style.transition = 'transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease-out';
    document.body.appendChild(flyer);

    try { Snd.ensure(); if (Snd.tileDraw) Snd.tileDraw(); else if (Snd.cardDraw) Snd.cardDraw(); } catch (_) {}

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const destX = (targetRect.left + targetRect.width / 2 - 16);
        const destY = (targetRect.top + targetRect.height / 2 - 24);
        const deltaX = destX - startX;
        const deltaY = destY - startY;

        flyer.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(1) rotate(0deg)`;
        flyer.style.opacity = '1';

        setTimeout(() => {
          flyer.remove();
          if (onComplete) onComplete();
        }, 365);
      });
    });
  },

  botAction(isTimeout = false) {
    if (Domino.roundOver || Domino.matchOver) return;
    const botIdx = Domino.turn;
    const hand = Domino.hands[botIdx] || [];

    const stepBot = () => {
      if (Domino.roundOver || Domino.matchOver || Domino.turn !== botIdx) return;
      let playable = Domino.getPlayableTiles(hand);

      if (playable.length > 0) {
        playable.sort((a, b) => b.tile.pipSum - a.tile.pipSum);
        const best = playable[0];
        const endToPlay = (best.end === 'both') ? 'tail' : best.end;
        setTimeout(() => {
          if (!Domino.roundOver && Domino.turn === botIdx) {
            Domino.executePlay(best.tile, endToPlay);
          }
        }, 320);
        return;
      }

      // No playable tile -> must draw from bank if available
      if (Domino.boneyard.length > 0) {
        const oppEl = document.querySelector('.domino-opp-chip') || document.getElementById('domino-opponents-bar');
        const targetRect = oppEl ? oppEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: 40, width: 80, height: 30 };

        Domino.spawnFlyingTile(targetRect, () => {
          if (Domino.boneyard.length > 0) {
            const drawn = Domino.boneyard.pop();
            hand.push(drawn);
            Domino.updateHUD();
            Domino.renderOpponents();
          }
          // Rapidly continue drawing after short pause
          setTimeout(stepBot, 100);
        });
        return;
      }

      // Bank empty and no playable tiles -> Bot passes
      Domino.consecutivePasses++;
      toast(App.lang === 'ar' ? `مر ${Domino.names[botIdx]}` : `${Domino.names[botIdx]} passed`);
      if (Domino.consecutivePasses >= Domino.numPlayers) {
        Domino.handleBlockedGame();
      } else {
        Domino.advanceTurn();
      }
    };

    stepBot();
  },

  /* Handle Blocked Game (قفل) */
  handleBlockedGame() {
    Domino.roundOver = true;
    clearInterval(Domino.timerId);

    const pipSums = Domino.hands.map(h => h.reduce((s, t) => s + t.pipSum, 0));
    let winner = 0;

    if (Domino.numPlayers === 4) {
      const t0 = pipSums[0] + pipSums[2];
      const t1 = pipSums[1] + pipSums[3];
      winner = (t0 <= t1) ? 0 : 1;
      Domino.handleRoundWin(winner, 'blocked', true);
    } else {
      let minPips = Infinity;
      for (let p = 0; p < Domino.numPlayers; p++) {
        if (pipSums[p] < minPips) {
          minPips = pipSums[p];
          winner = p;
        }
      }
      Domino.handleRoundWin(winner, 'blocked', false);
    }
  },

  /* Handle Round Win & Apply Target Conversion Rule */
  handleRoundWin(winningPlayerIndex, reason = 'domino', isTeamMode = false) {
    Domino.roundOver = true;
    clearInterval(Domino.timerId);

    const is4p = (Domino.numPlayers === 4);
    const winningTeam = is4p ? (winningPlayerIndex % 2) : winningPlayerIndex;

    let totalOpponentPips = 0;
    if (is4p) {
      const oppTeam = 1 - winningTeam;
      totalOpponentPips += (Domino.hands[oppTeam] || []).reduce((s, t) => s + t.pipSum, 0);
      totalOpponentPips += (Domino.hands[oppTeam + 2] || []).reduce((s, t) => s + t.pipSum, 0);
    } else {
      for (let p = 0; p < Domino.numPlayers; p++) {
        if (p !== winningPlayerIndex) {
          totalOpponentPips += (Domino.hands[p] || []).reduce((s, t) => s + t.pipSum, 0);
        }
      }
    }

    let pointsToAdd = totalOpponentPips;
    let converted = false;

    if (Domino.roundNumber > 1 && Domino.lastWinningTeam === winningTeam) {
      pointsToAdd = Math.max(1, Math.floor(totalOpponentPips / 10));
      converted = true;
    }

    if (is4p) {
      Domino.teamScores[winningTeam] += pointsToAdd;
    } else {
      Domino.scores[winningPlayerIndex] += pointsToAdd;
    }

    Domino.lastWinningTeam = winningTeam;
    Domino.roundNumber++;

    const curTotal = is4p ? Domino.teamScores[winningTeam] : Domino.scores[winningPlayerIndex];
    if (curTotal >= Domino.targetScore) {
      Domino.matchOver = true;
    }

    Snd.win();
    Domino.showRoundEndOverlay(winningPlayerIndex, reason, totalOpponentPips, pointsToAdd, converted, is4p);
  },

  showRoundEndOverlay(winner, reason, rawPips, pointsAdded, converted, is4p) {
    const ov = document.getElementById('win-overlay');
    if (!ov) return;

    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const isHumanWinner = is4p
      ? (Domino.myPlayerIndex % 2 === winner)
      : (winner === Domino.myPlayerIndex);

    const winnerName = is4p
      ? (winner === 0 ? (isAr ? 'فريق 🔵 (أ)' : 'Team 🔵 (A)') : (isAr ? 'فريق 🔴 (ب)' : 'Team 🔴 (B)'))
      : Domino.names[winner];

    let title = '';
    let icon = '🀄';
    if (Domino.matchOver) {
      if (isHumanWinner) {
        title = isAr ? '🏆 فوز ساحق بالمباراة!' : '🏆 Champion Victory!';
        icon = '🏆';
      } else {
        title = isAr ? '💔 انتهت المباراة — حظاً أوفر!' : '💔 Match Over — Good Game!';
        icon = '💔';
      }
    } else {
      if (isHumanWinner) {
        title = reason === 'domino' ? (isAr ? '🎉 دومينو! فوز رائع' : '🎉 Domino Victory!') : (isAr ? '🔒 قفل اللعب! فوز بأقل النقاط' : '🔒 Blocked Game Victory!');
        icon = '🀄';
      } else {
        title = reason === 'domino' ? (isAr ? '⚡ دومينو للخصم' : '⚡ Opponent Domino') : (isAr ? '🔒 فاز الخصم بأقل النقاط' : '🔒 Opponent Block Victory');
        icon = '🛡️';
      }
    }

    const conversionNotice = converted
      ? `<div class="domino-conv-note">⚡ ${isAr ? `فوز متتالي: تم تحويل ${rawPips} نقطة ➔ <strong>${pointsAdded}</strong> نقطة!` : `Streak: Converted ${rawPips} pips ➔ <strong>${pointsAdded}</strong> pts!`}</div>`
      : `<div class="domino-conv-note">🌟 ${isAr ? `نقاط الجولة: <strong>+${pointsAdded}</strong> نقطة!` : `Round points: <strong>+${pointsAdded}</strong> pts!`}</div>`;

    // Match Scoreboard Summary
    const myScore = is4p ? Domino.teamScores[Domino.myPlayerIndex % 2] : Domino.scores[Domino.myPlayerIndex];
    const oppScore = is4p ? Domino.teamScores[1 - (Domino.myPlayerIndex % 2)] : Domino.scores[1 - Domino.myPlayerIndex];
    const target = Domino.targetScore || 100;

    if (Domino.mode === 'wifi') {
      const isWinner = isHumanWinner;
      const wName = (typeof WiFi !== 'undefined' && WiFi.players)
        ? ((WiFi.players.find(x => x.playerIndex === winner) || {}).name || winnerName)
        : winnerName;
      if (typeof WiFi !== 'undefined' && WiFi.showMultiplayerGameOver) {
        WiFi.showMultiplayerGameOver({
          isWinner: isWinner,
          isDraw: false,
          winnerName: wName,
          scoreText: `${isAr ? 'نقاط الجولة' : 'Round Score'}: ${myScore} - ${oppScore} (🎯 ${target})`,
          gameKey: 'domino'
        });
        return;
      }
    }

    ov.innerHTML = `
      <div class="card win-card domino-win-card ${isHumanWinner ? 'is-victory' : 'is-defeat'}">
        <div class="card-icon ${isHumanWinner ? 'victory-glow' : 'defeat-glow'}">${icon}</div>
        <div class="card-title">${title}</div>
        <div class="domino-winner-badge">
          <span>${isAr ? 'الفائز بالجولة:' : 'Round Winner:'}</span>
          <strong>${winnerName}</strong>
        </div>
        ${conversionNotice}
        <div class="domino-score-progress-box">
          <div class="domino-score-row">
            <span class="score-team ${isHumanWinner ? 'lead' : ''}">${isAr ? 'أنت / فريقك' : 'You'}: <strong>${myScore}</strong></span>
            <span class="score-target">🎯 ${target}</span>
            <span class="score-team ${!isHumanWinner ? 'lead' : ''}">${isAr ? 'المنافس' : 'Opponent'}: <strong>${oppScore}</strong></span>
          </div>
          <div class="domino-bar-track">
            <div class="domino-bar-fill my-fill" style="width:${Math.min(100, (myScore / target) * 100)}%;"></div>
            <div class="domino-bar-fill opp-fill" style="width:${Math.min(100, (oppScore / target) * 100)}%;"></div>
          </div>
        </div>
        <div class="card-btns">
          ${Domino.matchOver ? `
            <button class="primary-btn domino-action-btn" id="btn-domino-new-match">🔄 ${isAr ? 'مباراة جديدة' : 'New Match'}</button>
          ` : `
            <button class="primary-btn domino-action-btn" id="btn-domino-next-round">▶️ ${isAr ? 'الجولة التالية' : 'Next Round'}</button>
          `}
          <button class="ghost-btn domino-home-btn" id="btn-domino-home">🏠 ${App.t('home')}</button>
        </div>
      </div>
    `;
    ov.classList.add('show');
    if (isHumanWinner) {
      if (typeof confetti === 'function') confetti();
      if (typeof Snd !== 'undefined' && Snd.win) Snd.win();
    } else {
      if (typeof Snd !== 'undefined' && Snd.bite) Snd.bite();
    }

    const nxtBtn = ov.querySelector('#btn-domino-next-round');
    if (nxtBtn) {
      nxtBtn.onclick = () => {
        ov.classList.remove('show');
        Domino.startNewRound();
      };
    }

    const newBtn = ov.querySelector('#btn-domino-new-match');
    if (newBtn) {
      newBtn.onclick = () => {
        ov.classList.remove('show');
        Domino.launch();
      };
    }

    ov.querySelector('#btn-domino-home').onclick = () => {
      ov.classList.remove('show');
      Domino.active = false;
      clearInterval(Domino.timerId);
      switchScreen('home');
      App.buildHome();
    };
  },

  /* -------------------------------------------------------------
     FIXED 2D SNAKE / SPIRAL LAYOUT (BEAUTIFUL SEQUENTIAL WINDING)
  ------------------------------------------------------------- */
  /* -------------------------------------------------------------
     DELUXE SNAKE GRID LAYOUT & ANTI-COLLISION (دستور لعبة الدومينو 2 & 3)
     - S-Pattern Serpentine Winding
     - Doubles placed perpendicular (90 deg) and strictly centered on chain
     - Zero overlaps, zero gaps, exact 2px spacing
     - Perfect dynamic centering on the table felt
  ------------------------------------------------------------- */
  computeSnakeLayout(chain, surfaceW, surfaceH) {
    if (!chain || chain.length === 0) return [];

    const tileL = 44; // Domino length
    const tileW = 22; // Domino width (exact half length)
    const maxRowW = Math.max(220, surfaceW - 36);
    const coords = [];

    let curX = 20, curY = 20;
    let heading = 1; // 1 = East (+X), -1 = West (-X)

    for (let i = 0; i < chain.length; i++) {
      const isDub = chain[i].isDouble;

      if (heading === 1) {
        const len = isDub ? tileW : tileL;
        if (curX + len > maxRowW) {
          // Right turn downwards with 0 gap
          const tx = curX - tileW;
          const ty = curY + tileW;
          coords[i] = { x: tx, y: ty, isVert: true, w: tileW, h: tileL, heading: 0 };
          curY = ty + tileL - tileW;
          curX = tx;
          heading = -1;
        } else {
          coords[i] = {
            x: curX,
            y: isDub ? curY - (tileL - tileW) / 2 : curY,
            isVert: isDub,
            w: isDub ? tileW : tileL,
            h: isDub ? tileL : tileW,
            heading: 1
          };
          curX += len;
        }
      } else { // heading === -1
        const len = isDub ? tileW : tileL;
        if (curX - len < 20) {
          // Left turn downwards with 0 gap
          const tx = curX - tileW;
          const ty = curY + tileW;
          coords[i] = { x: tx, y: ty, isVert: true, w: tileW, h: tileL, heading: 0 };
          curY = ty + tileL - tileW;
          curX = tx + tileW;
          heading = 1;
        } else {
          curX -= len;
          coords[i] = {
            x: curX,
            y: isDub ? curY - (tileL - tileW) / 2 : curY,
            isVert: isDub,
            w: isDub ? tileW : tileL,
            h: isDub ? tileL : tileW,
            heading: -1
          };
        }
      }
    }

    // Global bounding box & Auto-Centering
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    coords.forEach(c => {
      minX = Math.min(minX, c.x);
      maxX = Math.max(maxX, c.x + c.w);
      minY = Math.min(minY, c.y);
      maxY = Math.max(maxY, c.y + c.h);
    });

    const totalW = maxX - minX;
    const totalH = maxY - minY;

    let scale = 1;
    const availW = surfaceW - 24;
    const availH = surfaceH - 24;
    if (totalW > availW || totalH > availH) {
      scale = Math.min(availW / Math.max(1, totalW), availH / Math.max(1, totalH), 1);
    }

    const shiftX = Math.round((surfaceW - totalW * scale) / 2 - minX * scale);
    const shiftY = Math.round((surfaceH - totalH * scale) / 2 - minY * scale);

    coords.forEach(c => {
      c.x = Math.round(c.x * scale + shiftX);
      c.y = Math.round(c.y * scale + shiftY);
      c.w = Math.round(c.w * scale);
      c.h = Math.round(c.h * scale);
      c.scale = scale;
    });

    return coords;
  },

  renderTable() {
    const surface = document.getElementById('domino-surface');
    if (!surface) return;
    surface.innerHTML = '';

    const chainLen = Domino.boardChain.length;
    if (chainLen === 0) return;

    const surfaceW = surface.clientWidth || 340;
    const surfaceH = surface.clientHeight || 340;
    const surfaceRect = surface.getBoundingClientRect();

    const coords = Domino.computeSnakeLayout(Domino.boardChain, surfaceW, surfaceH);

    Domino.boardChain.forEach((node, i) => {
      const c = coords[i];
      if (!c) return;
      const div = document.createElement('div');
      const isNewest = (i === chainLen - 1 || i === 0);
      div.className = `domino-placed-tile ${node.isDouble ? 'is-double' : ''} ${isNewest ? 'snap-bounce' : ''}`;
      if (i === 0) div.id = 'domino-tile-head';
      if (i === chainLen - 1) {
        if (i === 0) div.classList.add('is-head-and-tail');
        else div.id = 'domino-tile-tail';
      }
      div.style.left = c.x + 'px';
      div.style.top = c.y + 'px';
      div.style.width = c.w + 'px';
      div.style.height = c.h + 'px';

      // CRITICAL FIX: Matching number orientation
      // If moving West (heading === -1) and horizontal:
      // The incoming connection is on the physical right, and outgoing is on the physical left!
      // Therefore, draw node.rightVal on physical left and node.leftVal on physical right!
      // This ensures identical numbers 100% touch each other (4 meets 4, 2 meets 2, 0 meets 0).
      let drawA = node.leftVal;
      let drawB = node.rightVal;
      if (c.heading === -1 && !c.isVert) {
        drawA = node.rightVal;
        drawB = node.leftVal;
      }

      div.innerHTML = Domino.renderTileSVG(drawA, drawB, c.isVert, Math.round(22 * (c.scale || 1)), Math.round(44 * (c.scale || 1)));
      surface.appendChild(div);
    });

    // Record accurate screen coordinates for Head and Tail drop snapping
    const headCoord = coords[0];
    const tailCoord = coords[chainLen - 1];

    if (headCoord && surfaceRect) {
      Domino.headScreenPoint = {
        x: surfaceRect.left + headCoord.x + (headCoord.w / 2),
        y: surfaceRect.top + headCoord.y + (headCoord.h / 2)
      };
    }
    if (tailCoord && surfaceRect) {
      Domino.tailScreenPoint = {
        x: surfaceRect.left + tailCoord.x + (tailCoord.w / 2),
        y: surfaceRect.top + tailCoord.y + (tailCoord.h / 2)
      };
    }

    const zoneHead = document.getElementById('zone-head');
    const zoneTail = document.getElementById('zone-tail');

    if (zoneHead && headCoord) {
      let hx = headCoord.x + (headCoord.w / 2);
      let hy = headCoord.y + (headCoord.h / 2);
      if (chainLen === 1) {
        hx = headCoord.x - 22;
      }
      zoneHead.style.left = Math.max(16, Math.min(surfaceW - 16, hx)) + 'px';
      zoneHead.style.top = Math.max(16, Math.min(surfaceH - 16, hy)) + 'px';
    }
    if (zoneTail && tailCoord) {
      let tx = tailCoord.x + (tailCoord.w / 2);
      let ty = tailCoord.y + (tailCoord.h / 2);
      if (chainLen === 1) {
        tx = tailCoord.x + tailCoord.w + 22;
      }
      zoneTail.style.left = Math.max(16, Math.min(surfaceW - 16, tx)) + 'px';
      zoneTail.style.top = Math.max(16, Math.min(surfaceH - 16, ty)) + 'px';
    }
  },

    rewardedSwapAction() {
    if (Domino.turn !== Domino.myPlayerIndex || Domino.roundOver) return;
    if (Domino.boneyard.length === 0) {
      toast(App.lang === 'ar' ? 'البنك فارغ، لا توجد قطع للاستبدال!' : 'Boneyard empty, cannot swap!');
      return;
    }

    Ads.watch(() => {
      const hand = Domino.hands[Domino.myPlayerIndex];
      const playable = Domino.getPlayableTiles(hand);
      const unplayable = hand.filter(t => !playable.some(p => p.tile.id === t.id));
      const toSwap = unplayable.length ? unplayable[0] : hand[0];

      const swapIdx = hand.findIndex(t => t.id === toSwap.id);
      if (swapIdx !== -1) {
        const newTile = Domino.boneyard.pop();
        Domino.boneyard.unshift(hand[swapIdx]);
        hand[swapIdx] = newTile;
        Domino.updateHUD();
        toast(App.lang === 'ar' ? `🎁 تم استبدال القطعة بنجاح! حصلت على [${newTile.left}-${newTile.right}]` : `🎁 Swapped tile! Got [${newTile.left}-${newTile.right}]`);
      }
    }, () => {
      toast(App.lang === 'ar' ? 'لم تكتمل مشاهدة الإعلان' : 'Ad not finished');
    });
  },

  quitMatch() {
    Domino.active = false;
    Domino.roundOver = true;
    Domino.matchOver = true;
    clearInterval(Domino.timerId);
    Domino.boardChain = [];
    Domino.hands = [];
    Domino.boneyard = [];
    switchScreen('home');
    App.buildHome();
  },

  confirmQuit() {
    if (Domino.mode === 'wifi' && typeof WiFi !== 'undefined') {
      WiFi.requestQuitGame('domino');
      return;
    }
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    showConfirm(
      '',
      isAr ? 'خروج' : 'Quit',
      () => {
        Domino.active = false;
        clearInterval(Domino.timerId);
        switchScreen('home');
        App.buildHome();
      },
      false,
      null,
      isAr ? 'متابعة' : 'Resume',
      isAr ? 'الخروج من لعبة الدومينو؟' : 'Quit Dominoes?'
    );
  },

  /* Wi-Fi Network Message Handlers */
  broadcastMove(tile, end) {
    if (typeof WiFi === 'undefined' || !WiFi.connected) return;
    const msg = {
      type: 'DOMINO_MOVE',
      playerIndex: Domino.myPlayerIndex,
      tileId: tile.id,
      left: tile.left,
      right: tile.right,
      end
    };
    if (WiFi.isHost) {
      WiFi.broadcast(msg);
    } else {
      WiFi.sendToHost(msg);
    }
  },

  onNetworkMoveReceived(msg) {
    if (!Domino.active) return;
    const tile = {
      id: msg.tileId,
      left: msg.left,
      right: msg.right,
      isDouble: msg.left === msg.right,
      pipSum: msg.left + msg.right
    };
    // Crucial: Pass true for isNetworkMove so it does NOT broadcast back to sender
    Domino.executePlay(tile, msg.end, true);
    if (typeof WiFi !== 'undefined' && WiFi.isHost) {
      Domino.broadcastSync();
    }
  },

  broadcastDraw(tile) {
    if (typeof WiFi === 'undefined' || !WiFi.connected) return;
    const msg = {
      type: 'DOMINO_DRAW',
      playerIndex: Domino.myPlayerIndex,
      tileId: tile.id,
      left: tile.left,
      right: tile.right
    };
    if (WiFi.isHost) WiFi.broadcast(msg);
    else WiFi.sendToHost(msg);
  },

  onNetworkDrawReceived(msg) {
    if (!Domino.active) return;
    let drawn = null;
    if (Domino.boneyard.length > 0) {
      const idx = Domino.boneyard.findIndex(t => t.id === msg.tileId);
      if (idx !== -1) {
        drawn = Domino.boneyard.splice(idx, 1)[0];
      } else {
        drawn = Domino.boneyard.pop();
      }
    }
    if (!drawn) {
      drawn = { id: msg.tileId, left: msg.left, right: msg.right, isDouble: msg.left === msg.right, pipSum: msg.left + msg.right };
    }
    if (!Domino.hands[msg.playerIndex]) Domino.hands[msg.playerIndex] = [];
    Domino.hands[msg.playerIndex].push(drawn);
    Domino.updateHUD();
    Domino.renderOpponents();
  },

  broadcastSync() {
    if (typeof WiFi === 'undefined' || !WiFi.isHost) return;
    WiFi.broadcast({
      type: 'DOMINO_SYNC',
      boardChain: Domino.boardChain,
      openEnds: Domino.openEnds,
      turn: Domino.turn,
      scores: Domino.scores,
      boneyardCount: Domino.boneyard.length
    });
  },

  onNetworkSyncReceived(msg) {
    if (!Domino.active || Domino.mode !== 'wifi' || (typeof WiFi !== 'undefined' && WiFi.isHost)) return;
    Domino.boardChain = msg.boardChain;
    Domino.openEnds = msg.openEnds;
    Domino.turn = msg.turn;
    Domino.scores = msg.scores;
    Domino.renderTable();
    Domino.updateHUD();
    Domino.renderOpponents();
  },

  onNetworkPassReceived(msg) {
    if (!Domino.active) return;
    Domino.consecutivePasses++;
    if (Domino.consecutivePasses >= Domino.numPlayers) {
      Domino.handleBlockedGame();
    } else {
      Domino.advanceTurn();
    }
  },

  /* Launch Domino with synchronized deck & hands from Host */
  launchWithSyncedState(opts) {
    Domino.active = true;
    Domino.mode = opts.mode || 'wifi';
    Domino.numPlayers = opts.np || 2;
    Domino.targetScore = opts.target || 100;
    Domino.myPlayerIndex = (opts.myPlayerIndex !== undefined) ? opts.myPlayerIndex : 0;
    Domino.theme = localStorage.getItem('qp_domino_theme') || 'ivory';

    // Player Names from Wi-Fi Lobby
    Domino.names = [];
    Domino.botFlags = [];
    for (let i = 0; i < Domino.numPlayers; i++) {
      const p = (WiFi.players || []).find(x => x.playerIndex === i);
      Domino.names.push(p ? p.name : `Player ${i + 1}`);
      Domino.botFlags.push(false);
    }

    Domino.roundNumber = 1;
    Domino.scores = Array(Domino.numPlayers).fill(0);
    Domino.teamScores = { 0: 0, 1: 0 };
    Domino.matchOver = false;

    // Apply Authoritative State
    Domino.roundOver = false;
    Domino.isBlocked = false;
    Domino.consecutivePasses = 0;
    Domino.boardChain = [];
    Domino.openEnds = { head: null, tail: null };
    Domino.hands = opts.hands;
    Domino.boneyard = opts.boneyard;
    Domino.starterPlayer = opts.starter;
    Domino.turn = opts.starter;

    switchScreen('domino');
    Domino.buildUI();
    Domino.applyCamera();

    setTimeout(() => {
      Domino.renderTable();
      Domino.renderHand();
      Domino.renderOpponents();
      Domino.updateHUD();
      Domino.startTurnTimer();
      Domino.applyCamera();
    }, 280);
  }
};
window.Domino = Domino;

