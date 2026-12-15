/* ===== Quoridor Pro — Deluxe Pro UNO (أونو المحترفين) ===== */

const Uno = {
  active: false,
  mode: 'ai', // 'ai' | 'local' | 'wifi'
  numPlayers: 2,
  targetScore: 500,
  roundNumber: 1,
  scores: [0, 0, 0, 0, 0, 0],

  // Round State
  hands: [[], [], [], [], [], []],
  drawPile: [],
  discardPile: [],
  currentColor: 'red', // 'red' | 'green' | 'blue' | 'yellow'
  currentValue: '0',
  colorBeforeWild: 'red',
  turn: 0,
  direction: 1, // 1: clockwise, -1: counter-clockwise
  roundOver: false,
  matchOver: false,

  // UNO Call / Catch states
  unoCalled: [false, false, false, false, false, false],
  unoCatchTimer: null,
  unoCatchable: [false, false, false, false, false, false],
  inspectedCardId: null,
  hasDrawnThisTurn: false,

  // Names & Bot flags
  names: ['أنت', 'مجيب (AI)'],
  botFlags: [false, true],
  myPlayerIndex: 0,

  // 5-second circular turn timer
  timerSec: 10,
  timerLeft: 10,
  timerId: null,

  // Colors config
  COLORS: {
    red:    { name: 'أحمر',   hex: '#ff334b', top: '#ff5c72', dark: '#d9142e', deep: '#990017', glow: 'rgba(255, 51, 75, 0.65)' },
    green:  { name: 'أخضر',  hex: '#00cc66', top: '#33dd85', dark: '#009944', deep: '#00662d', glow: 'rgba(0, 204, 102, 0.65)' },
    blue:   { name: 'أزرق',  hex: '#0088ff', top: '#33a3ff', dark: '#0066cc', deep: '#004488', glow: 'rgba(0, 136, 255, 0.65)' },
    yellow: { name: 'أصفر',  hex: '#ffbb00', top: '#ffcc33', dark: '#e69900', deep: '#996600', glow: 'rgba(255, 187, 0, 0.65)' }
  },

  /* -------------------------------------------------------------
     INITIALIZATION & LAUNCH
  ------------------------------------------------------------- */
  launch(options = {}) {
    if (options.mode === 'local') options.mode = 'ai';
    Uno.active = true;
    Uno.mode = options.mode || 'ai';

    if (Uno.mode === 'ai') {
      // AI Mode is STRICTLY 1v1 (ثنائي فقط 1 ضد 1)
      Uno.numPlayers = 2;
      Uno.myPlayerIndex = 0;
      Uno.names = [App.lang === 'ar' ? 'أنت' : 'You', App.lang === 'ar' ? 'مجيب' : 'Bot'];
      Uno.botFlags = [false, true];
    } else if (Uno.mode === 'wifi') {
      // Wi-Fi Mode supports up to 6 players
      Uno.numPlayers = Math.max(2, Math.min(6, options.np || (typeof WiFi !== 'undefined' ? WiFi.maxPlayers : 2)));
      Uno.myPlayerIndex = (typeof WiFi !== 'undefined' && WiFi.myPlayerIndex !== undefined) ? WiFi.myPlayerIndex : 0;
      Uno.names = Array(Uno.numPlayers).fill('').map((_, i) => {
        if (i === Uno.myPlayerIndex) return (App.lang === 'ar' ? 'أنت' : 'You');
        if (typeof WiFi !== 'undefined' && WiFi.players) {
          const p = WiFi.players.find(x => x.playerIndex === i);
          if (p && p.name) return p.name;
        }
        return (App.lang === 'ar' ? `لاعب ${i + 1}` : `Player ${i + 1}`);
      });
      Uno.botFlags = Array(Uno.numPlayers).fill(false);
    } else {
      // Local Pass & Play: 2 to 4 players max
      Uno.numPlayers = Math.max(2, Math.min(4, options.np || App.np || 2));
      Uno.myPlayerIndex = 0;
      const profs = (typeof App !== 'undefined' && App.getPlayerProfiles) ? App.getPlayerProfiles() : null;
      Uno.names = [0, 1, 2, 3].map(i => (profs && profs[i] && profs[i].name) ? profs[i].name : (App.lang === 'ar' ? `لاعب ${i + 1}` : `P${i + 1}`)).slice(0, Uno.numPlayers);
      Uno.botFlags = Array(Uno.numPlayers).fill(false);
    }

    Uno.targetScore = options.target || 500;
    Uno.roundNumber = 1;
    Uno.scores = Array(Uno.numPlayers).fill(0);
    Uno.matchOver = false;

    switchScreen('uno');
    Uno.buildUI();
    // Deliberate 320ms pause so screen is fully open and visible before cards deal
    setTimeout(() => {
      if (Uno.active) Uno.startNewRound();
    }, 320);
  },

  
  /* Synchronized Launch for Wi-Fi Multiplayer (Authoritative Deck & Hands) */
  launchWithSyncedState(options = {}) {
    Uno.active = true;
    Uno.mode = 'wifi';
    Uno.numPlayers = Math.max(2, Math.min(6, options.np || 2));
    Uno.myPlayerIndex = (options.myPlayerIndex !== undefined) ? options.myPlayerIndex : 0;
    Uno.targetScore = options.target || 500;
    Uno.roundNumber = 1;
    Uno.scores = Array(Uno.numPlayers).fill(0);
    Uno.matchOver = false;
    Uno.roundOver = false;
    clearInterval(Uno.timerId);
    Uno.direction = 1;
    Uno.turn = options.starter || 0;
    Uno.hasDrawnThisTurn = false;

    Uno.names = Array(Uno.numPlayers).fill('').map((_, i) => {
      if (i === Uno.myPlayerIndex) return (App.lang === 'ar' ? 'أنت' : 'You');
      if (typeof WiFi !== 'undefined' && WiFi.players) {
        const p = WiFi.players.find(x => x.playerIndex === i);
        if (p && p.name) return p.name;
      }
      return (App.lang === 'ar' ? `لاعب ${i + 1}` : `Player ${i + 1}`);
    });
    Uno.botFlags = Array(Uno.numPlayers).fill(false);

    // Apply authoritative hands and piles from Host
    Uno.hands = options.hands.map(h => h.slice());
    Uno.drawPile = options.drawPile.slice();
    const firstCard = options.firstCard;
    firstCard.jitterRot = (Math.random() * 8) - 4;
    firstCard.jitterX = 0;
    firstCard.jitterY = 0;
    Uno.discardPile = [firstCard];
    Uno.currentColor = firstCard.color;
    Uno.currentValue = firstCard.value;
    Uno.colorBeforeWild = firstCard.color;

    Uno.unoCalled = Array(Uno.numPlayers).fill(false);
    Uno.unoCatchable = Array(Uno.numPlayers).fill(false);
    clearTimeout(Uno.unoCatchTimer);

    switchScreen('uno');
    Uno.buildUI();
    Uno.renderTableCards();
    Uno.renderPlayerHand();
    Uno.updateHUD();
    Uno.updateUnoButtonState();
    Uno.startTurnTimer();
  },

  /* -------------------------------------------------------------
     DECK CREATION & SHUFFLING
  ------------------------------------------------------------- */
  buildDeck() { return Uno.createFullDeck(); },
  createFullDeck() {
    const deck = [];
    const colors = ['red', 'green', 'blue', 'yellow'];
    let idCounter = 1;

    colors.forEach(col => {
      // One '0' per color
      deck.push({ id: `c_${idCounter++}`, color: col, type: 'number', value: '0', score: 0 });

      // Two of '1' through '9'
      for (let n = 1; n <= 9; n++) {
        deck.push({ id: `c_${idCounter++}`, color: col, type: 'number', value: String(n), score: n });
        deck.push({ id: `c_${idCounter++}`, color: col, type: 'number', value: String(n), score: n });
      }

      // Two Skip, Reverse, Draw 2 per color
      for (let i = 0; i < 2; i++) {
        deck.push({ id: `c_${idCounter++}`, color: col, type: 'skip', value: 'skip', score: 20 });
        deck.push({ id: `c_${idCounter++}`, color: col, type: 'reverse', value: 'reverse', score: 20 });
        deck.push({ id: `c_${idCounter++}`, color: col, type: 'draw2', value: 'draw2', score: 20 });
      }
    });

    // 4 Wild and 4 Wild Draw 4
    for (let i = 0; i < 4; i++) {
      deck.push({ id: `c_${idCounter++}`, color: 'wild', type: 'wild', value: 'wild', score: 50 });
      deck.push({ id: `c_${idCounter++}`, color: 'wild', type: 'wild4', value: 'wild4', score: 50 });
    }

    return Uno.shuffle(deck);
  },

  shuffle(array) {
    const a = array.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  },

  /* -------------------------------------------------------------
     START NEW ROUND
  ------------------------------------------------------------- */
  
  spawnFlyingCard(targetRect, onComplete, cardData = null) {
    const bankEl = document.getElementById('uno-draw-pile');
    let startRect = null;
    if (bankEl) {
      const r = bankEl.getBoundingClientRect();
      if (r && r.width > 0 && r.height > 0 && r.top > 0) {
        startRect = r;
      }
    }
    if (!startRect) {
      startRect = { left: 18, top: 120, width: 44, height: 62 };
    }

    const startX = Math.round(startRect.left + startRect.width / 2 - 24);
    const startY = Math.round(startRect.top + startRect.height / 2 - 36);
    const destX = Math.round(targetRect.left + targetRect.width / 2 - 24);
    const destY = Math.round(targetRect.top + targetRect.height / 2 - 36);
    const deltaX = destX - startX;
    const deltaY = destY - startY;

    const flyer = document.createElement('div');
    flyer.className = 'uno-flying-card-3d';
    flyer.style.cssText = `
      position: fixed !important;
      z-index: 999999 !important;
      pointer-events: none !important;
      width: 48px !important;
      height: 72px !important;
      perspective: 900px !important;
      left: ${startX}px !important;
      top: ${startY}px !important;
      will-change: transform !important;
      transform: translate3d(0, 0, 0) scale(0.9) !important;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.6) !important;
    `;

    const inner = document.createElement('div');
    inner.className = 'uno-card-flipper';
    inner.style.cssText = `
      width: 100% !important;
      height: 100% !important;
      position: relative !important;
      transform-style: preserve-3d !important;
      will-change: transform !important;
    `;

    const backFace = document.createElement('div');
    backFace.className = 'uno-card-face-back';
    backFace.innerHTML = `<span class="uno-brand-text">UNO</span>`;
    backFace.style.cssText = `
      position: absolute !important;
      inset: 0 !important;
      backface-visibility: hidden !important;
      -webkit-backface-visibility: hidden !important;
    `;

    const frontFace = document.createElement('div');
    frontFace.className = 'uno-card-face-front';
    try {
      if (cardData && typeof Uno.renderCardSVG === 'function') {
        frontFace.innerHTML = Uno.renderCardSVG(cardData, 48, 72, false);
      } else {
        frontFace.innerHTML = `<div class="uno-card-face-back"><span class="uno-brand-text">UNO</span></div>`;
      }
    } catch (_) {
      frontFace.innerHTML = `<div class="uno-card-face-back"><span class="uno-brand-text">UNO</span></div>`;
    }
    frontFace.style.cssText = `
      position: absolute !important;
      inset: 0 !important;
      backface-visibility: hidden !important;
      -webkit-backface-visibility: hidden !important;
      transform: rotateY(180deg) !important;
    `;

    inner.appendChild(backFace);
    inner.appendChild(frontFace);
    flyer.appendChild(inner);
    document.body.appendChild(flyer);

    // CRITICAL FIX: Force layout reflow so browser commits initial position at the Bank
    void flyer.offsetWidth;

    try { if (Snd.cardDraw) Snd.cardDraw(); } catch (_) {}

    // Double requestAnimationFrame ensures browser paints frame 0 at the Bank before transitioning
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        flyer.style.transition = 'transform 0.40s cubic-bezier(0.22, 1, 0.36, 1)';
        const tilt = (deltaX >= 0 ? 8 : -8);
        flyer.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) rotate(${tilt}deg) scale(1.05)`;

        setTimeout(() => {
          if (cardData) {
            // Player's card: 3D flip 180 deg to show real face
            inner.style.transition = 'transform 0.24s cubic-bezier(0.34, 1.56, 0.64, 1)';
            inner.style.transform = 'rotateY(180deg)';

            setTimeout(() => {
              flyer.remove();
              if (onComplete) onComplete();
            }, 250);
          } else {
            // Opponent's card: smooth shrink pop into avatar badge
            flyer.style.transition = 'transform 0.18s ease, opacity 0.18s ease';
            flyer.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(0.55)`;
            flyer.style.opacity = '0';

            setTimeout(() => {
              flyer.remove();
              if (onComplete) onComplete();
            }, 180);
          }
        }, 400);
      });
    });
  },

  startDealingAnimation(callback) {
    Uno.hands = Array.from({ length: Uno.numPlayers }, () => []);
    Uno.renderPlayerHand();
    Uno.updateHUD();

    const totalCardsPerPlayer = 7;
    let cardIdx = 0;
    const totalDeal = totalCardsPerPlayer * Uno.numPlayers;
    let completed = 0;

    const dealNext = () => {
      if (!Uno.active || Uno.roundOver || Uno.matchOver) return;
      if (cardIdx >= totalDeal) return;

      const p = cardIdx % Uno.numPlayers;
      cardIdx++;

      let targetRect;
      if (p === Uno.myPlayerIndex) {
        const rackEl = document.getElementById('uno-cards-rack');
        targetRect = rackEl ? rackEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 130, width: 220, height: 80 };
      } else {
        const seatEl = document.getElementById(`uno-seat-${p}`) || document.querySelector(`.uno-circle-seat[data-player-idx="${p}"]`);
        if (seatEl) {
          const avatar = seatEl.querySelector('.seat-avatar-wrap') || seatEl;
          targetRect = avatar.getBoundingClientRect();
        } else {
          targetRect = { left: window.innerWidth / 2, top: 60, width: 60, height: 60 };
        }
      }

      const card = Uno.drawCardFromPile();
      Uno.spawnFlyingCard(targetRect, () => {
        if (!Uno.active || Uno.roundOver) return;
        Uno.hands[p].push(card);
        Uno.updateHUD();
        if (p === Uno.myPlayerIndex) Uno.renderPlayerHand();
        completed++;
        if (completed === totalDeal) {
          if (callback && Uno.active) callback();
        }
      }, (p === Uno.myPlayerIndex ? card : null));

      if (cardIdx < totalDeal && Uno.active && !Uno.roundOver) {
        clearTimeout(Uno._dealTimer);
        Uno._dealTimer = setTimeout(dealNext, 210);
      }
    };

    dealNext();
  },

  startNewRound() {
    Uno.roundOver = false;
    clearInterval(Uno.timerId);
    Uno.direction = 1;
    Uno.currentColor = null;
    Uno.currentValue = null;
    Uno.pendingWild = null;
    Uno.hasDrawnThisTurn = false;

    // Fresh deck
    Uno.drawPile = Uno.buildDeck();
    Uno.discardPile = [];
    Uno.unoCalled = Array(Uno.numPlayers).fill(false);
    Uno.unoCatchable = Array(Uno.numPlayers).fill(false);
    clearTimeout(Uno.unoCatchTimer);

    // Initial cinematic flying deal: each player starts with 0 and cards fly from bank!
    Uno.startDealingAnimation(() => {
      // Flip first card (must be a number card)
      let firstCard = Uno.drawCardFromPile();
      while (firstCard.color === 'wild' || firstCard.type !== 'number') {
        Uno.drawPile.unshift(firstCard);
        firstCard = Uno.drawCardFromPile();
      }

      firstCard.jitterRot = (Math.random() * 8) - 4;
      firstCard.jitterX = 0;
      firstCard.jitterY = 0;

      Uno.discardPile.push(firstCard);
      Uno.currentColor = firstCard.color;
      Uno.currentValue = firstCard.value;
      Uno.colorBeforeWild = firstCard.color;

      Uno.renderTableCards();
      Uno.renderPlayerHand();
      Uno.updateHUD();
      Uno.updateUnoButtonState();
      Uno.startTurnTimer();

      if (Uno.isBot(Uno.turn)) {
        setTimeout(() => Uno.botAction(), 320);
      }
    });
  },

  isBot(playerIndex) {
    if (Uno.mode === 'ai') return playerIndex !== 0;
    if (Uno.mode === 'wifi') return Uno.botFlags[playerIndex] === true;
    return false;
  },

  /* -------------------------------------------------------------
     UI BUILDER
  ------------------------------------------------------------- */
  buildUI() {
    const scr = document.getElementById('screen-uno');
    if (!scr) return;

    scr.innerHTML = `
      <div class="uno-header">
        <div class="uno-hdr-left">
          <button class="uno-glass-btn" id="uno-btn-quit" title="${App.t('back')}">✕</button>
          <button class="uno-glass-btn" id="uno-btn-settings" title="الإعدادات">⚙️</button>
        </div>

        <div class="uno-hdr-center">
          <span class="uno-clean-turn-badge" id="uno-turn-label">${App.lang === 'ar' ? '⚡ دورك للعب' : '⚡ Your Turn'}</span>
        </div>

        <div class="uno-hdr-right">
          <!-- 5-Second Circular Turn Timer -->
          <div class="uno-timer-pill" id="uno-timer-pill">
            <svg class="uno-timer-svg" width="28" height="28" viewBox="0 0 28 28">
              <circle class="timer-circle-bg" cx="14" cy="14" r="11" fill="none" stroke="rgba(255,255,255,0.15)" stroke-width="3"/>
              <circle class="timer-circle-prog" id="uno-timer-circle" cx="14" cy="14" r="11" fill="none" stroke="#38bdf8" stroke-width="3" stroke-dasharray="69.1" stroke-dashoffset="0"/>
            </svg>
            <span id="uno-timer-text">10</span>s
          </div>
        </div>
      </div>

      <!-- Main Game Arena / Table (Occupies Upper 50vh) -->
      <div class="uno-table-arena" id="uno-table-arena">
        <!-- Circular Ring of Opponents Around the Center Piles -->
        <div class="uno-circular-ring" id="uno-circular-ring"></div>

        <!-- Mini Bank Deck in Top-Left of Arena -->
        <div class="uno-bank-deck" id="uno-draw-pile" title="${App.lang === 'ar' ? 'سحب بطاقة' : 'Draw Card'}">
          <!-- Bouncing Indicator Arrow when no playable cards are in hand -->
          <div class="uno-bank-hint-arrow" id="uno-bank-arrow">
            <span class="hint-arrow-icon">⬇️</span>
            <span class="hint-arrow-text">${App.lang === 'ar' ? 'اسحب' : 'Draw'}</span>
          </div>

          <div class="deck-cards-mini">
            <div class="deck-layer dl3"></div>
            <div class="deck-layer dl2"></div>
            <div class="deck-layer dl1">
              <span class="deck-logo">UNO</span>
            </div>
          </div>
          <span class="deck-label">${App.lang === 'ar' ? 'البنك' : 'Bank'}</span>
        </div>

        <!-- Center Drop Target for Drag & Drop + Discard Pile Stacking -->
        <div class="uno-drop-target" id="uno-drop-target">
          <div class="uno-color-aura" id="uno-color-aura"></div>
          <div class="uno-discard-stack" id="uno-discard-stack">
            <!-- Physical Stacked Cards -->
          </div>
          <span class="active-color-name" id="uno-active-color-label"></span>
        </div>

        <!-- Small 4-Quadrant Color Circle placed directly in Arena (outside drop-target for instant touch response) -->
        <div class="uno-mini-color-circle" id="uno-color-circle-picker">
          <div class="color-circle-quad quad-red" data-col="red" title="أحمر"></div>
          <div class="color-circle-quad quad-green" data-col="green" title="أخضر"></div>
          <div class="color-circle-quad quad-blue" data-col="blue" title="أزرق"></div>
          <div class="color-circle-quad quad-yellow" data-col="yellow" title="أصفر"></div>
        </div>
      </div>

      <!-- Circular Red UNO Action Button at Dividing Line -->
      <div class="uno-round-btn-wrap">
        <button class="uno-circle-action-btn" id="btn-uno-round" title="UNO">
          <div class="circle-btn-glow"></div>
          <span class="circle-btn-text">UNO</span>
        </button>
      </div>

      <!-- 1-Second Hint Toast -->
      <div class="uno-toast-hint" id="uno-toast-hint"></div>

      <!-- 1-Second "دورك" Turn Announcer Banner -->
      <div class="uno-turn-announcer" id="uno-turn-announcer">
        <span class="turn-announcer-text">${App.lang === 'ar' ? '⚡ دورك للعب' : '⚡ Your Turn'}</span>
      </div>

      <!-- Challenge Result Text Banner (نجحت المجاراة / فشلت المجاراة) -->
      <div class="uno-challenge-result-banner" id="uno-challenge-banner"></div>

      <!-- Player Hand Section at Bottom (Fixed Edge-to-Edge with 3D Luxury Emblem) -->
      <div class="uno-player-section">
        <div class="uno-cards-rack" id="uno-cards-rack">
          <!-- Rendered dynamically with curved arc -->
        </div>
        <div class="uno-hand-ornament">
          <div class="uno-3d-emblem-container">
            <div class="uno-3d-floating-coin">
              <div class="coin-rim-3d"></div>
              <div class="coin-face-3d">
                <span class="coin-crown">👑</span>
                <span class="coin-text">UNO PRO</span>
                <span class="coin-stars">✦ ✦ ✦</span>
              </div>
            </div>
            <div class="ornament-details">
              <span class="ornament-title">${App.lang === 'ar' ? '⚜️ النسخة الاحترافية الملكية ⚜️' : '⚜️ Royal Championship Edition ⚜️'}</span>
              <span class="ornament-subtitle">ROYAL DELUXE EDITION • 3D PRO</span>
            </div>
          </div>
        </div>
      </div>

      <!-- 4-Quadrant Color Picker Modal for Wild Cards -->
      <div class="overlay" id="uno-color-wheel-modal">
        <div class="uno-color-wheel-card">
          <h3 id="wheel-title">${App.lang === 'ar' ? 'اختر اللون الجديد' : 'Choose New Color'}</h3>
          <div class="color-wheel-circle">
            <button class="wheel-quad red" data-col="red" title="أحمر"></button>
            <button class="wheel-quad green" data-col="green" title="أخضر"></button>
            <button class="wheel-quad blue" data-col="blue" title="أزرق"></button>
            <button class="wheel-quad yellow" data-col="yellow" title="أصفر"></button>
          </div>
        </div>
      </div>

      <!-- Mini Challenge UI for Wild Draw 4 (صغيرة جداً بدون صورة بطاقة) -->
      <div class="uno-mini-challenge-overlay" id="uno-challenge-modal">
        <div class="uno-mini-challenge-bar">
          <span class="mini-challenge-title">${App.lang === 'ar' ? 'سحب 4 (+4) من الخصم:' : 'Opponent played +4!'}</span>
          <div class="mini-challenge-actions">
            <button class="mini-act-btn btn-challenge" id="btn-uno-do-challenge">
              ⚔️ ${App.lang === 'ar' ? 'تحدي' : 'Challenge'}
            </button>
            <button class="mini-act-btn btn-accept" id="btn-uno-accept">
              ✅ ${App.lang === 'ar' ? 'قبول' : 'Accept'}
            </button>
          </div>
        </div>
      </div>

      <!-- Suspended Drawn Card Overlay (خيار لعب أو احتفظ) -->
      <div class="uno-drawn-choice-overlay" id="uno-drawn-choice-overlay">
        <div class="uno-drawn-choice-card">
          <div class="drawn-card-wrapper" id="uno-drawn-card-wrapper"></div>
          <div class="drawn-actions-row">
            <button class="drawn-act-btn btn-play" id="btn-drawn-play">
              <span>▶️ ${App.lang === 'ar' ? 'لعب' : 'Play'}</span>
            </button>
            <button class="drawn-act-btn btn-keep" id="btn-drawn-keep">
              <span>📥 ${App.lang === 'ar' ? 'احتفظ' : 'Keep'}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Settings Modal -->
      <div class="overlay" id="uno-settings-modal">
        <div class="uno-settings-card">
          <h3>⚙️ ${App.lang === 'ar' ? 'إعدادات اللعبة' : 'Game Settings'}</h3>
          <div class="settings-toggles">
            <label class="toggle-row">
              <span>🎵 ${App.lang === 'ar' ? 'الموسيقى الخلفية' : 'Music'}</span>
              <input type="checkbox" id="uno-opt-music" ${App.music ? 'checked' : ''}>
            </label>
            <label class="toggle-row">
              <span>🔊 ${App.lang === 'ar' ? 'المؤثرات الصوتية' : 'Sound Effects'}</span>
              <input type="checkbox" id="uno-opt-sfx" ${App.sfx ? 'checked' : ''}>
            </label>
            <label class="toggle-row">
              <span>📳 ${App.lang === 'ar' ? 'الاهتزاز (Haptics)' : 'Vibration'}</span>
              <input type="checkbox" id="uno-opt-haptics" ${App.haptics ? 'checked' : ''}>
            </label>
          </div>
          <button class="uno-glass-act-btn" id="btn-close-uno-settings">${App.lang === 'ar' ? 'إغلاق' : 'Close'}</button>
        </div>
      </div>

      <!-- Deluxe Victory Overlay -->
      <div class="overlay" id="uno-round-win-modal">
        <div class="uno-win-card deluxe-victory-card">
          <div class="victory-trophy-wrap">
            <span class="victory-trophy-icon">🏆</span>
            <div class="victory-radiance"></div>
          </div>
          <h2 id="uno-round-win-title" class="victory-title">${App.lang === 'ar' ? '👑 فوز أسطوري!' : '👑 Legendary Victory!'}</h2>
          <p id="uno-round-win-sub" class="victory-sub">${App.lang === 'ar' ? 'تخلصت من جميع أوراقك ببراعة واحترافية!' : 'Cleared all cards with mastery!'}</p>
          <div class="victory-actions-col">
            <button class="uno-cta-btn btn-victory-restart" id="btn-uno-next-round">
              <span>🔄 ${App.lang === 'ar' ? 'جولة جديدة' : 'Play Again'}</span>
            </button>
            <button class="uno-glass-act-btn btn-victory-quit" id="btn-uno-win-quit">
              <span>🏠 ${App.lang === 'ar' ? 'خروج' : 'Exit'}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Match Win Overlay -->
      <div class="overlay" id="uno-match-win-modal">
        <div class="uno-win-card grand">
          <div class="win-trophy">🏆</div>
          <h2 id="uno-match-win-title">${App.lang === 'ar' ? 'بطل المباراة!' : 'Match Champion!'}</h2>
          <p id="uno-match-win-desc"></p>
          <div class="win-scoreboard" id="uno-match-scoreboard"></div>
          <div class="victory-actions-col">
            <button class="uno-cta-btn" id="btn-uno-restart-match"><span>🔄 ${App.lang === 'ar' ? 'مباراة جديدة' : 'New Match'}</span></button>
            <button class="uno-glass-act-btn" id="btn-uno-match-quit"><span>🏠 ${App.lang === 'ar' ? 'خروج' : 'Exit'}</span></button>
          </div>
        </div>
      </div>
    `;

    Uno.attachEvents();
  },

  /* -------------------------------------------------------------
     ATTACH EVENTS
  ------------------------------------------------------------- */
  attachEvents() {
    const scr = document.getElementById('screen-uno');
    if (!scr) return;

    scr.querySelector('#uno-btn-quit').onclick = () => {
      Snd.click();
      Uno.confirmQuit();
    };

    scr.querySelector('#uno-btn-settings').onclick = () => {
      Snd.click();
      const modal = document.getElementById('uno-settings-modal');
      if (modal) modal.classList.add('show');
    };

    scr.querySelector('#btn-close-uno-settings').onclick = () => {
      Snd.click();
      const modal = document.getElementById('uno-settings-modal');
      if (modal) modal.classList.remove('show');
    };

    // Toggle options
    const mOpt = scr.querySelector('#uno-opt-music');
    if (mOpt) mOpt.onchange = (e) => { App.music = e.target.checked; if (!App.music) Snd.stopMusic(); };
    const sOpt = scr.querySelector('#uno-opt-sfx');
    if (sOpt) {
      sOpt.checked = !Snd.muted;
      sOpt.onchange = (e) => { Snd.setSfx(e.target.checked); };
    }
    const hOpt = scr.querySelector('#uno-opt-haptics');
    if (hOpt) hOpt.onchange = (e) => { App.haptics = e.target.checked; };

    // Tapping the Mini Bank Deck in top-left -> Draws 1 card and passes turn
    const bankEl = scr.querySelector('#uno-draw-pile');
    if (bankEl) {
      bankEl.onclick = () => {
        if (Uno.busy || Uno.turn !== Uno.myPlayerIndex || Uno.roundOver) {
          
          Snd.vibrate(20);
          return;
        }
        if (Uno.hasDrawnThisTurn) {
          
          return;
        }
        Uno.hasDrawnThisTurn = true;
        Uno.playerDrawOneAction();
      };
    }

    // Circular Red UNO Action Button
    const roundBtn = scr.querySelector('#btn-uno-round');
    if (roundBtn) {
      roundBtn.onclick = () => {
        Uno.handleUnoRoundButtonClick();
      };
    }

    // Color Wheel Quadrants
    scr.querySelectorAll('.wheel-quad, .color-circle-quad').forEach(btn => {
      const chooseCol = (e) => {
        if (e) { e.stopPropagation(); e.preventDefault(); }
        const col = btn.dataset.col;
        if (col) Uno.applyChosenColor(col);
      };
      btn.onclick = chooseCol;
      btn.onpointerdown = chooseCol;
    });

    // Next Round & Restart Match & Main Menu Quit
    const nrBtn = scr.querySelector('#btn-uno-next-round');
    if (nrBtn) nrBtn.onclick = () => {
      document.getElementById('uno-round-win-modal').classList.remove('show');
      Uno.roundNumber++;
      Uno.startNewRound();
    };

    const rmBtn = scr.querySelector('#btn-uno-restart-match');
    if (rmBtn) rmBtn.onclick = () => {
      document.getElementById('uno-match-win-modal').classList.remove('show');
      Uno.scores = Array(Uno.numPlayers).fill(0);
      Uno.roundNumber = 1;
      Uno.startNewRound();
    };

    const quitWinHandler = () => {
      Snd.click();
      const m1 = document.getElementById('uno-round-win-modal');
      if (m1) m1.classList.remove('show');
      const m2 = document.getElementById('uno-match-win-modal');
      if (m2) m2.classList.remove('show');
      Uno.quitMatch();
    };

    const wqBtn1 = scr.querySelector('#btn-uno-win-quit');
    if (wqBtn1) wqBtn1.onclick = quitWinHandler;

    const wqBtn2 = scr.querySelector('#btn-uno-match-quit');
    if (wqBtn2) wqBtn2.onclick = quitWinHandler;
  },

  /* -------------------------------------------------------------
     UNO BUTTON LOGIC & 1-SECOND HINT TOAST
  ------------------------------------------------------------- */
  handleUnoRoundButtonClick() {
    Snd.click();

    // 1. Check if catching an opponent who played down to 1 card and forgot to call UNO
    const catchTarget = Uno.unoCatchable.findIndex((c, i) => c === true && i !== Uno.myPlayerIndex);
    if (catchTarget !== -1) {
      Uno.playerCatchUno(Uno.myPlayerIndex, catchTarget);
      return;
    }

    // 2. If player already declared UNO successfully for this state, ignore silently (no error shake or hint)
    if (Uno.unoCalled[Uno.myPlayerIndex]) {
      return;
    }

    // 3. Check if local player is validly declaring UNO:
    const myHand = Uno.hands[Uno.myPlayerIndex] || [];
    const isMyTurn = (Uno.turn === Uno.myPlayerIndex) && !Uno.roundOver;
    const hasPlayableCard = myHand.some(c => Uno.canPlayCard(c));

    if (isMyTurn && myHand.length === 2) {
      if (!hasPlayableCard) {
        // Neither card can be played -> Cannot declare UNO! Must draw from bank!
        Uno.triggerButtonShake();
        Uno.showUnoHintToast(App.lang === 'ar'
          ? 'لا يمكنك إعلان أونو لعدم وجود بطاقة قابلة للعب لديك، اسحب من البنك!'
          : 'Cannot declare UNO without a playable card, draw from bank!');
        return;
      }

      // Valid UNO declaration!
      Uno.unoCalled[Uno.myPlayerIndex] = true;
      Snd.uno();
      Snd.vibrate([40, 50, 40]);
      Uno.spawnParticles('#f59e0b');

      const btn = document.getElementById('btn-uno-round');
      if (btn) {
        btn.classList.add('called-active');
      }
      return;
    }

    // 4. Invalid press (only when not holding 2 cards):
    Uno.triggerButtonShake();
    Uno.showUnoHintToast(App.lang === 'ar'
      ? 'لا يمكنك الضغط حتى تلعب البطاقة قبل الأخيرة'
      : 'You cannot press until you play your penultimate card');
  },

  showUnoHintToast(msg) {
    const hint = document.getElementById('uno-toast-hint');
    if (!hint) return;
    hint.textContent = msg;
    hint.classList.add('show');
    clearTimeout(Uno._hintTimer);
    Uno._hintTimer = setTimeout(() => {
      hint.classList.remove('show');
    }, 1000); // Disappears exactly after 1 second
  },

  triggerButtonShake() {
    const btn = document.getElementById('btn-uno-round');
    if (!btn) return;
    btn.classList.remove('btn-shake-error');
    void btn.offsetWidth; // force reflow
    btn.classList.add('btn-shake-error');
    Snd.vibrate(30);
  },

  /* -------------------------------------------------------------
     PLAYER MANUAL DRAW (1 CARD)
  ------------------------------------------------------------- */
  playerDrawOneAction() {
    if (Uno.turn !== Uno.myPlayerIndex || Uno.roundOver) return;

    // Check if player was already in valid UNO state before drawing
    const hadUnoOnOneCard = (Uno.hands[Uno.myPlayerIndex].length === 1 && Uno.unoCalled[Uno.myPlayerIndex] === true);

    // 1. Draw 1 card from bank with flying card animation and 3D reveal into hand
    const drawn = Uno.drawCardFromPile();
    const rackEl = document.getElementById('uno-cards-rack');
    const targetRect = rackEl ? rackEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 130, width: 220, height: 80 };

    Uno.spawnFlyingCard(targetRect, () => {
      Uno.hands[Uno.myPlayerIndex].push(drawn);
      Uno.updateHUD();
      Uno.renderPlayerHand();

      // 2. Check if the drawn card can be played immediately
      const canPlay = Uno.canPlayCard(drawn);

      if (canPlay) {
        const overlay = document.getElementById('uno-drawn-choice-overlay');
        const preview = document.getElementById('uno-drawn-card-wrapper');
        if (overlay && preview) {
          preview.innerHTML = Uno.renderCardSVG(drawn, 64, 96, false);
          overlay.classList.add('show');

          // Play Option:
          document.getElementById('btn-drawn-play').onclick = () => {
            overlay.classList.remove('show');
            if (hadUnoOnOneCard) {
              // PRESERVE UNO STATE: Player was already UNO, so playing the drawn card leaves them safely in UNO!
              Uno.unoCalled[Uno.myPlayerIndex] = true;
            }
            Uno.playCard(Uno.myPlayerIndex, drawn);
          };

          // Keep Option:
          document.getElementById('btn-drawn-keep').onclick = () => {
            overlay.classList.remove('show');
            Uno.unoCalled[Uno.myPlayerIndex] = false;
            Uno.unoCatchable[Uno.myPlayerIndex] = false;
            Uno.updateUnoButtonState();
            Uno.advanceTurn(1);
          };

          clearTimeout(Uno._drawnChoiceTimer);
          Uno._drawnChoiceTimer = setTimeout(() => {
            if (overlay.classList.contains('show')) {
              overlay.classList.remove('show');
              Uno.unoCalled[Uno.myPlayerIndex] = false;
              Uno.unoCatchable[Uno.myPlayerIndex] = false;
              Uno.updateUnoButtonState();
              Uno.advanceTurn(1);
            }
          }, 6000);
          return;
        }
      }

      // Cannot play -> Card remains in hand and pass turn cleanly (NO NOISY TOASTS)
      Uno.unoCalled[Uno.myPlayerIndex] = false;
      Uno.unoCatchable[Uno.myPlayerIndex] = false;
      Uno.updateUnoButtonState();

      if (Uno.mode === 'wifi') {
        Uno.broadcast({
          type: 'UNO_MSG',
          action: 'DRAW1',
          playerIndex: Uno.myPlayerIndex,
          cardDrawn: drawn,
          passed: !canPlay,
          newHandCount: Uno.hands[Uno.myPlayerIndex].length
        });
      }

      setTimeout(() => {
        Uno.advanceTurn(1);
      }, 450);
    });
  },

  drawCardFromPile() {
    if (Uno.drawPile.length === 0) {
      if (Uno.discardPile.length <= 1) {
        return { id: `c_empty_${Date.now()}`, color: 'red', type: 'number', value: '0', score: 0 };
      }
      const top = Uno.discardPile.pop();
      Uno.drawPile = Uno.shuffle(Uno.discardPile);
      Uno.discardPile = [top];
    }
    return Uno.drawPile.pop();
  },

  
  /* -------------------------------------------------------------
     HAND AUTO-SORTING (GREEN -> BLUE -> YELLOW -> RED -> WILD)
  ------------------------------------------------------------- */
  sortHand(hand) {
    if (!hand || !Array.isArray(hand)) return hand;
    const colorOrder = { green: 0, blue: 1, yellow: 2, red: 3, wild: 4 };
    const valOrder = {
      '0': 0, '1': 1, '2': 2, '3': 3, '4': 4, '5': 5, '6': 6, '7': 7, '8': 8, '9': 9,
      'skip': 10, 'reverse': 11, 'draw2': 12, 'wild': 13, 'wild4': 14
    };
    return hand.sort((a, b) => {
      const colA = colorOrder[a.color] !== undefined ? colorOrder[a.color] : 99;
      const colB = colorOrder[b.color] !== undefined ? colorOrder[b.color] : 99;
      if (colA !== colB) return colA - colB;
      const valA = valOrder[a.value] !== undefined ? valOrder[a.value] : 99;
      const valB = valOrder[b.value] !== undefined ? valOrder[b.value] : 99;
      return valA - valB;
    });
  },

  /* -------------------------------------------------------------
     CARD PLAY VALIDATION
  ------------------------------------------------------------- */
  canPlayCard(card) {
    if (!card) return false;
    if (card.color === 'wild') return true;
    if (card.color === Uno.currentColor) return true;
    if (card.value === Uno.currentValue) return true;
    return false;
  },

  getPlayableCards(hand) {
    return hand.filter(c => Uno.canPlayCard(c));
  },

  /* -------------------------------------------------------------
     PLAYING A CARD
  ------------------------------------------------------------- */
  playCard(playerIndex, card, isNetworkMove = false) {
    if (!isNetworkMove) {
      if (Uno.busy || Uno.turn !== playerIndex || Uno.roundOver) return false;
      if (!Uno.canPlayCard(card)) {
        Uno.showUnoHintToast(App.lang === 'ar' ? '⚠️ هذه البطاقة لا تطابق اللون أو الرمز الحالي!' : '⚠️ Card does not match!');
        return false;
      }
    }

    Uno.busy = true;

    const hand = Uno.hands[playerIndex] || [];
    let idx = hand.findIndex(c => c.id === card.id);
    if (idx === -1) {
      idx = hand.findIndex(c => c.color === card.color && c.value === card.value);
      if (idx === -1 && hand.length > 0) idx = 0;
    }

    // Check if player had matching color before playing Wild 4 (for Challenge rule)
    const heldColorBeforeWild = hand.some(c => c.id !== card.id && c.color === Uno.currentColor);

    // Remove from hand
    hand.splice(idx, 1);

    // Split into commitCardPlay so opponent play shows visible flight to table
    const commitCardPlay = () => {
      card.jitterRot = (Math.random() * 16) - 8;
      card.jitterX = (Math.random() * 8) - 4;
      card.jitterY = (Math.random() * 8) - 4;
      Uno.discardPile.push(card);

      if (card.type === 'action' || card.type === 'wild') {
        if (Snd.cardSpecial) Snd.cardSpecial();
        else Snd.cardPlay();
      } else {
        Snd.cardPlay();
      }
      Snd.vibrate(25);

    // Update current card attributes
    Uno.colorBeforeWild = Uno.currentColor;
    if (card.color !== 'wild') {
      Uno.currentColor = card.color;
    }
    Uno.currentValue = card.value;

    // Particle FX
    Uno.spawnParticles(card.color === 'wild' ? '#f59e0b' : Uno.COLORS[card.color].hex);

    // Check UNO state:
    // If player had 2 cards and now has 1 card:
    if (hand.length === 1) {
      if (!Uno.unoCalled[playerIndex]) {
        // Player FORGOT to call UNO!
        // Start 2-second grace window where an opponent can catch them
        Uno.unoCatchable[playerIndex] = true;
        Uno.updateUnoButtonState();

        clearTimeout(Uno.unoCatchTimer);
        Uno.unoCatchTimer = setTimeout(() => {
          Uno.unoCatchable[playerIndex] = false;
          Uno.updateUnoButtonState();
        }, 2000); // Strictly 2 seconds as requested!

        // If human forgot in 1v1 against AI:
        if (playerIndex === Uno.myPlayerIndex && Uno.isBot(1)) {
          // AI has 75% chance to catch human within 900ms - 1300ms
          setTimeout(() => {
            if (Uno.unoCatchable[Uno.myPlayerIndex]) {
              Uno.playerCatchUno(1, Uno.myPlayerIndex);
            }
          }, 900 + Math.random() * 400);
        }
      }
    } else {
      Uno.unoCalled[playerIndex] = false;
      Uno.unoCatchable[playerIndex] = false;
      Uno.updateUnoButtonState();
    }

    // Check Round Win
    if (hand.length === 0) {
      Uno.renderTableCards();
      Uno.renderPlayerHand();
      Uno.handleRoundWin(playerIndex);
      return true;
    }

    // Broadcast move in Wi-Fi
    if (Uno.mode === 'wifi' && playerIndex === Uno.myPlayerIndex && !isNetworkMove) {
      let projectedDir = Uno.direction;
      let projectedNextTurn = Uno.getNextPlayerIndex(1);
      if (card.value === 'skip' || card.value === 'draw2') {
        projectedNextTurn = Uno.getNextPlayerIndex(2);
      } else if (card.value === 'reverse') {
        if (Uno.numPlayers === 2) {
          projectedNextTurn = Uno.getNextPlayerIndex(1);
        } else {
          projectedDir = Uno.direction * -1;
          projectedNextTurn = (playerIndex + projectedDir + Uno.numPlayers) % Uno.numPlayers;
        }
      }
      Uno.broadcast({
        type: 'UNO_MSG',
        action: 'PLAY',
        playerIndex: playerIndex,
        card: card,
        newHandCount: hand.length,
        direction: projectedDir,
        nextTurn: projectedNextTurn,
        currentColor: Uno.currentColor,
        currentValue: Uno.currentValue
      });
    }

    Uno.renderTableCards();
    Uno.renderPlayerHand();
    Uno.updateHUD();

    // Handle Action Cards
    if (card.color === 'wild') {
      Uno.handleWildCard(playerIndex, card, heldColorBeforeWild);
    } else if (card.value === 'skip') {
      const skippedPlayer = Uno.getNextPlayerIndex(1);
      // Toast removed
      setTimeout(() => Uno.advanceTurn(2), 650);
    } else if (card.value === 'reverse') {
      if (Uno.numPlayers === 2) {
        // In 2-player game, Reverse passes turn to opponent smoothly
        setTimeout(() => Uno.advanceTurn(1), 650);
      } else {
        Uno.direction *= -1;
        Uno.updateDirectionUI();
        setTimeout(() => Uno.advanceTurn(1), 650);
      }
    } else if (card.value === 'draw2') {
      // RULE: Draw 2 card -> next player AUTOMATICALLY draws 2 cards visually and loses turn!
      const victim = Uno.getNextPlayerIndex(1);
      // Toast removed
      Uno.animateMultiDraw(victim, 2, () => {
        setTimeout(() => Uno.advanceTurn(2), 500);
      });
    } else {
      setTimeout(() => Uno.advanceTurn(1), 500);
    }
    };

    if (playerIndex !== Uno.myPlayerIndex) {
      Uno.animateOpponentCardFlight(playerIndex, card, commitCardPlay);
    } else {
      commitCardPlay();
    }

    return true;
  },

  /* -------------------------------------------------------------
     WILD CARDS & COLOR SELECTION
  ------------------------------------------------------------- */
  handleWildCard(playerIndex, card, heldColorBeforeWild) {
    clearInterval(Uno.timerId);

    if (playerIndex === Uno.myPlayerIndex) {
      // Show ONLY the small 4-quadrant circle directly above the center cards!
      const circle = document.getElementById('uno-color-circle-picker');
      if (circle) circle.classList.add('show');
      Uno.pendingWild = { playerIndex, card, heldColorBeforeWild };
    } else if (Uno.mode === 'wifi') {
      // Human opponent in Wi-Fi mode chooses color; wait for network message
      Uno.pendingWild = { playerIndex, card, heldColorBeforeWild };
    } else {
      // Bot chooses optimal color
      const hand = Uno.hands[playerIndex];
      const counts = { red: 0, green: 0, blue: 0, yellow: 0 };
      hand.forEach(c => { if (c.color !== 'wild') counts[c.color]++; });
      let bestCol = 'red';
      let maxC = -1;
      for (const [col, cnt] of Object.entries(counts)) {
        if (cnt > maxC) { maxC = cnt; bestCol = col; }
      }
      Uno.pendingWild = { playerIndex, card, heldColorBeforeWild };
      setTimeout(() => Uno.applyChosenColor(bestCol), 600);
    }
  },

  applyChosenColor(color, isNetworkMove = false) {
    try {
      const wildData = Uno.pendingWild;
      const circle = document.getElementById('uno-color-circle-picker');
      if (circle) circle.classList.remove('show');
      const modal = document.getElementById('uno-color-wheel-modal');
      if (modal) modal.classList.remove('show');

      Uno.currentColor = color || 'red';

      // Immediately set chosenColor on top card so it displays the chosen color on the table
      if (Uno.discardPile.length > 0) {
        const topCard = Uno.discardPile[Uno.discardPile.length - 1];
        topCard.chosenColor = Uno.currentColor;
      }

      try { if (Snd.colorSelect) Snd.colorSelect(); } catch (_) {}
      try { Uno.spawnParticles(Uno.COLORS[Uno.currentColor].hex); } catch (_) {}

      // Immediate table and HUD re-render
      Uno.renderTableCards();
      Uno.updateHUD();

      // Toast removed

      if (Uno.mode === 'wifi' && !isNetworkMove && wildData && wildData.playerIndex === Uno.myPlayerIndex) {
        Uno.broadcast({
          type: 'UNO_MSG',
          action: 'CHOOSE_COLOR',
          color: Uno.currentColor
        });
      }

      if (wildData && wildData.card && wildData.card.value === 'wild4') {
        Uno.triggerWild4Challenge();
      } else {
        Uno.pendingWild = null;
        Uno.advanceTurn(1);
      }
    } catch (err) {
      console.error('Error in applyChosenColor:', err);
      Uno.pendingWild = null;
      Uno.advanceTurn(1);
    }
  },

  /* -------------------------------------------------------------
     WILD DRAW 4 MINI CHALLENGE UI & RESOLUTION
  ------------------------------------------------------------- */
  triggerWild4Challenge() {
    const victim = Uno.getNextPlayerIndex(1);
    const wildData = Uno.pendingWild;

    if (victim === Uno.myPlayerIndex) {
      // Present Mini Challenge Overlay to local human player
      const overlay = document.getElementById('uno-challenge-modal');
      if (overlay) {
        overlay.classList.add('show');
        overlay.querySelector('#btn-uno-do-challenge').onclick = () => {
          overlay.classList.remove('show');
          Uno.resolveChallenge(victim, wildData, true);
        };
        overlay.querySelector('#btn-uno-accept').onclick = () => {
          overlay.classList.remove('show');
          Uno.resolveChallenge(victim, wildData, false);
        };
      }
    } else if (Uno.isBot(victim)) {
      // RULE: Bot ALWAYS chooses عدم مجاراة (Accept) every single time without stalling!
      setTimeout(() => {
        Uno.resolveChallenge(victim, wildData, false);
      }, 500);
    }
  },

  
  /* -------------------------------------------------------------
     MULTI-CARD FLYING ANIMATION (From Bank to Profile)
  ------------------------------------------------------------- */
  animateMultiDraw(victim, count, callback) {
    let targetRect;
    if (victim === Uno.myPlayerIndex) {
      const rackEl = document.getElementById('uno-cards-rack');
      targetRect = rackEl ? rackEl.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 130, width: 220, height: 80 };
    } else {
      const seatEl = document.getElementById(`uno-seat-${victim}`) || document.querySelector(`.uno-circle-seat[data-player-idx="${victim}"]`);
      if (seatEl) {
        const avatar = seatEl.querySelector('.seat-avatar-wrap') || seatEl;
        targetRect = avatar.getBoundingClientRect();
      } else {
        targetRect = { left: window.innerWidth / 2, top: 60, width: 60, height: 60 };
      }
    }

    let drawn = 0;
    let completed = 0;
    const intervalMs = 210;

    const stepDraw = () => {
      if (drawn >= count) return;
      drawn++;

      const card = Uno.drawCardFromPile();
      Uno.spawnFlyingCard(targetRect, () => {
        Uno.hands[victim].push(card);
        Uno.updateHUD();
        if (victim === Uno.myPlayerIndex) Uno.renderPlayerHand();
        completed++;
        if (completed === count) {
          if (callback) callback();
        }
      }, (victim === Uno.myPlayerIndex ? card : null));

      if (drawn < count) {
        setTimeout(stepDraw, intervalMs);
      }
    };

    stepDraw();
  },

  resolveChallenge(victim, wildData, didChallenge) {
    const wildPlayer = wildData.playerIndex;
    Uno.pendingWild = null;

    if (!didChallenge) {
      // Accept: Victim draws 4 cards visually and loses turn
      Uno.animateMultiDraw(victim, 4, () => {
        toast(App.lang === 'ar'
          ? `✅ سحب ${Uno.names[victim]} 4 أوراق (+4) وتخطى دوره.`
          : `✅ ${Uno.names[victim]} accepted (+4) and lost turn.`);
        Uno.updateHUD();
        setTimeout(() => {
          Uno.advanceTurn(2);
        }, 500);
      });
      return;
    }

    // CHALLENGE TRIGGERED:
    // User Rules:
    // If wild player held a card of colorBeforeWild -> Challenge succeeds!
    // Wild player draws 6 cards penalty, play continues with chosen color!
    // If wild player did not hold that color -> Challenge fails!
    // Challenger draws 6 cards penalty and loses turn!
    const cheated = wildData.heldColorBeforeWild;

    if (cheated) {
      // SUCCESS!
      Uno.triggerSlowMotionEffect();
      Uno.showChallengeBanner(true);
      Snd.win();
      Uno.spawnParticles('#10b981');

      // 6 cards fly to wildPlayer rapidly!
      Uno.animateMultiDraw(wildPlayer, 6, () => {
        setTimeout(() => Uno.advanceTurn(1), 300);
      });
    } else {
      // FAILURE!
      Uno.triggerRedFlashEffect();
      Uno.showChallengeBanner(false);
      Snd.lose();
      Uno.spawnParticles('#ef4444');

      // 6 cards fly to victim rapidly!
      Uno.animateMultiDraw(victim, 6, () => {
        setTimeout(() => Uno.advanceTurn(2), 300);
      });
    }
  },

  showChallengeBanner(success) {
    const banner = document.getElementById('uno-challenge-banner');
    if (!banner) return;
    banner.className = 'uno-challenge-result-banner show ' + (success ? 'success' : 'failed');
    banner.innerHTML = success
      ? '<span>🎉 (نجحت المجاراة!)</span>'
      : '<span>💥 (فشلت المجاراة!)</span>';

    setTimeout(() => {
      banner.classList.remove('show');
    }, 2200);
  },

  /* -------------------------------------------------------------
     CATCHING UNO
  ------------------------------------------------------------- */
  playerCatchUno(catcherIndex, targetIndex) {
    if (!Uno.unoCatchable[targetIndex]) return;

    // Reset catchable state immediately
    Uno.unoCatchable[targetIndex] = false;
    clearTimeout(Uno.unoCatchTimer);

    // Victim draws 2 cards penalty automatically
    Uno.hands[targetIndex].push(Uno.drawCardFromPile(), Uno.drawCardFromPile());

    Snd.lose();
    Snd.vibrate([60, 80, 60]);
    Uno.triggerRedFlashEffect();

    toast(App.lang === 'ar'
      ? `🚨 تم صيد ${Uno.names[targetIndex]} لنسيانه زر أونو! سحب ورقتين كعقوبة.`
      : `🚨 Caught ${Uno.names[targetIndex]}! Drew 2 penalty cards.`);

    Uno.updateUnoButtonState();
    Uno.renderPlayerHand();
    Uno.updateHUD();
  },

  updateUnoButtonState() {
    const btn = document.getElementById('btn-uno-round');
    if (!btn) return;

    // Reset unoCalled state for any player whose hand has more than 1 card (e.g. after drawing cards)
    for (let p = 0; p < Uno.numPlayers; p++) {
      if ((Uno.hands[p] || []).length > 1) {
        Uno.unoCalled[p] = false;
        Uno.unoCatchable[p] = false;
      }
    }

    const anyCatchable = Uno.unoCatchable.some((c, i) => c === true && i !== Uno.myPlayerIndex);
    const hasCalledUno = Uno.unoCalled[Uno.myPlayerIndex];

    btn.classList.toggle('catch-active', anyCatchable);
    btn.classList.toggle('called-active', hasCalledUno);
  },

  /* -------------------------------------------------------------
     TURN MANAGEMENT & 5-SECOND CIRCULAR TIMER
  ------------------------------------------------------------- */
  getNextPlayerIndex(steps = 1) {
    let p = Uno.turn;
    for (let s = 0; s < steps; s++) {
      p = (p + Uno.direction + Uno.numPlayers) % Uno.numPlayers;
    }
    return p;
  },

  advanceTurn(steps = 1) {
    if (Uno.roundOver || Uno.matchOver) {
      Uno.busy = false;
      return;
    }

    Uno.busy = false;
    Uno.hasDrawnThisTurn = false;
    Uno.turn = Uno.getNextPlayerIndex(steps);
    Uno.updateHUD();
    Uno.renderPlayerHand();
    Uno.updateUnoButtonState();
    Uno.startTurnTimer();

    if (Uno.turn === Uno.myPlayerIndex) {
      if (Snd.turnAlert) Snd.turnAlert();
      Uno.showTurnAnnouncer();
    } else if (Uno.isBot(Uno.turn)) {
      setTimeout(() => {
        if (!Uno.roundOver && Uno.isBot(Uno.turn)) {
          Uno.botAction();
        }
      }, 1000);
    }
  },

  showTurnAnnouncer() {
    const el = document.getElementById('uno-turn-announcer');
    if (!el) return;
    el.classList.remove('show');
    void el.offsetWidth;
    el.classList.add('show');
    Snd.vibrate(25);
    clearTimeout(Uno._turnAnnounceTimer);
    Uno._turnAnnounceTimer = setTimeout(() => {
      el.classList.remove('show');
    }, 1000); // Disappears exactly after 1 second
  },

  startTurnTimer() {
    clearInterval(Uno.timerId);

    const isHuman = (Uno.turn === Uno.myPlayerIndex);
    Uno.timerSec = isHuman ? 10 : 5; // User requirement: Bot = 5s, Human = 10s
    Uno.timerLeft = Uno.timerSec;

    const txt = document.getElementById('uno-timer-text');
    const pill = document.getElementById('uno-timer-pill');
    const circle = document.getElementById('uno-timer-circle');

    if (txt) txt.textContent = Uno.timerLeft;
    if (pill) pill.classList.remove('urgent');

    const totalDash = 69.1; // 2 * pi * 11
    if (circle) circle.style.strokeDashoffset = '0';

    try { Uno.updateProfileTimerRings(); } catch (_) {}

    Uno.timerId = setInterval(() => {
      try {
        Uno.timerLeft--;
        if (txt) txt.textContent = Math.max(0, Uno.timerLeft);

        if (circle) {
          const offset = totalDash * (1 - (Math.max(0, Uno.timerLeft) / Uno.timerSec));
          circle.style.strokeDashoffset = String(offset);
        }

        try { Uno.updateProfileTimerRings(); } catch (_) {}

        if (pill && Uno.timerLeft <= (isHuman ? 3 : 1)) pill.classList.add('urgent');

        if (Uno.timerLeft <= 0) {
          clearInterval(Uno.timerId);

          // If Wild color picker is open: auto-pick random color!
          if (Uno.pendingWild) {
            const colors = ['red', 'green', 'blue', 'yellow'];
            const randomCol = colors[Math.floor(Math.random() * colors.length)];
            Uno.applyChosenColor(randomCol);
            return;
          }

          if (Uno.isBot(Uno.turn)) {
            // Bot timeout reached: Bot plays!
            Uno.botAction();
          } else {
            // Human timeout reached (after 10 seconds):
            const activeHand = Uno.hands[Uno.myPlayerIndex] || [];
            const playable = Uno.getPlayableCards(activeHand);

            if (playable.length > 0) {
              const randomCard = playable[Math.floor(Math.random() * playable.length)];
              // Toast removed as requested
              Uno.playCard(Uno.myPlayerIndex, randomCard);
            } else {
              const drawn = Uno.drawCardFromPile();
              Uno.hands[Uno.myPlayerIndex].push(drawn);
              try { if (Snd.cardDraw) Snd.cardDraw(); } catch (_) {}
              Uno.spawnCardDrawAnimation();
              // Toast removed as requested
              Uno.updateHUD();
              Uno.renderPlayerHand();
              setTimeout(() => Uno.advanceTurn(1), 500);
            }
          }
        }
      } catch (err) {
        console.error('Timer interval error:', err);
      }
    }, 1000);
  },

  
  updateProfileTimerRings() {
    const totalDash = 138.2; // 2 * pi * 22
    const progress = Math.max(0, Uno.timerLeft / Uno.timerSec);
    const offset = totalDash * (1 - progress);

    for (let p = 0; p < Uno.numPlayers; p++) {
      const ringCircle = document.getElementById(`seat-timer-${p}`);
      if (ringCircle) {
        if (p === Uno.turn) {
          ringCircle.style.strokeDashoffset = String(offset);
          ringCircle.style.opacity = String(Math.max(0.2, progress));
        } else {
          ringCircle.style.strokeDashoffset = String(totalDash);
          ringCircle.style.opacity = '0';
        }
      }
    }
  },

  /* -------------------------------------------------------------
     FAST & SMART BOT (AI) ACTION (<= 1.5 Seconds)
  ------------------------------------------------------------- */
  botAction() {
    if (Uno.roundOver || Uno.matchOver) return;
    const botIdx = Uno.turn;
    if (!Uno.isBot(botIdx)) return;
    try {
      const hand = Uno.hands[botIdx] || [];

      // Bot UNO declaration rule:
      // If bot has 2 cards and at least one is playable, 85% chance it calls UNO!
      const playable = Uno.getPlayableCards(hand);
      if (hand.length === 2 && playable.length > 0 && Math.random() < 0.85) {
        Uno.unoCalled[botIdx] = true;
        try { if (Snd.uno) Snd.uno(); } catch (_) {}
        
      }

      if (playable.length > 0) {
        // Smart AI sorting:
        // Keep Wilds for when opponent has <= 2 cards or when no same-color card matches
        const nonWild = playable.filter(c => c.color !== 'wild');
        let chosen;
        if (nonWild.length > 0) {
          // Play action card or highest number matching color
          nonWild.sort((a, b) => b.score - a.score);
          chosen = nonWild[0];
        } else {
          // Only wild cards available
          chosen = playable[0];
        }
        const played = Uno.playCard(botIdx, chosen);
        if (!played) {
          // If play failed, draw from bank and pass to prevent freezing!
          Uno.hands[botIdx].push(Uno.drawCardFromPile());
          Uno.updateHUD();
          setTimeout(() => Uno.advanceTurn(1), 500);
        }
      } else {
        // No playable cards -> Bot draws 1 card from bank and passes
        Uno.hands[botIdx].push(Uno.drawCardFromPile());
        try { if (Snd.cardDraw) Snd.cardDraw(); } catch (_) {}
        // Toast removed as requested
        Uno.updateHUD();
        setTimeout(() => Uno.advanceTurn(1), 500);
      }
    } catch (err) {
      console.error('Error in botAction:', err);
      setTimeout(() => Uno.advanceTurn(1), 400);
    }
  },

  /* -------------------------------------------------------------
     ROUND & MATCH SCORING
  ------------------------------------------------------------- */
  handleRoundWin(winnerIndex) {
    Uno.roundOver = true;
    clearInterval(Uno.timerId);

    const isWinner = (winnerIndex === Uno.myPlayerIndex);
    if (isWinner) {
      Snd.win();
      confetti();
    } else {
      Snd.lose();
    }

    if (Uno.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.active) {
      const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
      const winnerName = isWinner
        ? (isAr ? 'أنت' : 'You')
        : ((WiFi.players.find(pl => pl.playerIndex === winnerIndex) || {}).name || Uno.names[winnerIndex] || (isAr ? 'الخصم' : 'Opponent'));
      if (WiFi.showMultiplayerGameOver) {
        WiFi.showMultiplayerGameOver({
          isWinner: isWinner,
          isDraw: false,
          winnerName: winnerName,
          statsHtml: `<span>🎴 ${isAr ? 'أونو' : 'UNO'}</span>`,
          gameKey: 'uno'
        });
      }
      return;
    }

    const modal = document.getElementById('uno-round-win-modal');
    if (modal) {
      const title = modal.querySelector('#uno-round-win-title');
      const sub = modal.querySelector('#uno-round-win-sub');
      if (title) {
        title.textContent = isWinner
          ? (App.lang === 'ar' ? '👑 فوز أسطوري ساحق!' : '👑 Legendary Victory!')
          : (App.lang === 'ar' ? `🏆 فاز ${Uno.names[winnerIndex]} بالجولة!` : `🏆 ${Uno.names[winnerIndex]} Won!`);
      }
      if (sub) {
        sub.textContent = isWinner
          ? (App.lang === 'ar' ? '🎉 أحسنت! تخلصت من جميع أوراقك ببراعة واحترافية.' : '🎉 Cleared all cards with mastery!')
          : (App.lang === 'ar' ? `حظاً أوفر، انتهت أوراق ${Uno.names[winnerIndex]} أولاً.` : 'Better luck next round!');
      }
      modal.classList.add('show');
    }
  },

  showMatchWinOverlay(winnerIndex, roundPoints) {
    const modal = document.getElementById('uno-match-win-modal');
    if (!modal) return;

    modal.querySelector('#uno-match-win-title').textContent = (winnerIndex === Uno.myPlayerIndex)
      ? (App.lang === 'ar' ? '👑 بطل المباراة الأسطوري!' : '👑 Legendary Match Champion!')
      : (App.lang === 'ar' ? `👑 بطل المباراة: ${Uno.names[winnerIndex]}!` : `👑 Champion: ${Uno.names[winnerIndex]}!`);

    modal.querySelector('#uno-match-win-desc').textContent = App.lang === 'ar'
      ? `وصل إلى ${Uno.scores[winnerIndex]} نقطة متجاوزاً الهدف (${Uno.targetScore})!`
      : `Reached ${Uno.scores[winnerIndex]} pts, exceeding target (${Uno.targetScore})!`;

    const sb = modal.querySelector('#uno-match-scoreboard');
    sb.innerHTML = Uno.names.map((n, i) => `
      <div class="score-row ${i === winnerIndex ? 'grand-winner' : ''}">
        <span class="player-name">${n}</span>
        <span class="player-score"><strong>${Uno.scores[i]}</strong> pts</span>
      </div>
    `).join('');

    modal.classList.add('show');
  },

  /* -------------------------------------------------------------
     TABLE RENDERING & REALISTIC CARD STACKING
  ------------------------------------------------------------- */
  renderTableCards() {
    const stackEl = document.getElementById('uno-discard-stack');
    const auraEl = document.getElementById('uno-color-aura');
    const colorLabel = document.getElementById('uno-active-color-label');
    if (!stackEl || Uno.discardPile.length === 0) return;

    stackEl.innerHTML = '';

    // Render top 4 cards stacked with physical jitter
    const total = Uno.discardPile.length;
    const startIdx = Math.max(0, total - 4);

    for (let i = startIdx; i < total; i++) {
      const card = Uno.discardPile[i];
      const isTop = (i === total - 1);

      const cardEl = document.createElement('div');
      cardEl.className = `uno-stacked-card ${isTop ? 'top-card' : 'under-card'}`;
      cardEl.style.transform = `translate(${card.jitterX || 0}px, ${card.jitterY || 0}px) rotate(${card.jitterRot || 0}deg)`;

      // Top card is rendered with isTableCard = true
      cardEl.innerHTML = Uno.renderCardSVG(card, 58, 86, isTop);
      stackEl.appendChild(cardEl);
    }

    const activeCol = Uno.COLORS[Uno.currentColor];
    if (auraEl && activeCol) {
      auraEl.style.boxShadow = `0 0 50px ${activeCol.glow}`;
      auraEl.style.borderColor = activeCol.hex;
    }
    if (colorLabel && activeCol) {
      colorLabel.textContent = activeCol.name;
      colorLabel.style.color = activeCol.hex;
    }
  },

    /* -------------------------------------------------------------
     PLAYER HAND UI: AUTO-SORTED, OVERLAPPING & TAP-TO-ELEVATE
  ------------------------------------------------------------- */
  renderPlayerHand() {
    const rack = document.getElementById('uno-cards-rack');
    if (!rack) return;

    // 1. Auto-sort hand: Green -> Blue -> Yellow -> Red -> Wild (numbers ascending)
    const hand = Uno.sortHand(Uno.hands[Uno.myPlayerIndex] || []);
    Uno.hands[Uno.myPlayerIndex] = hand;

    const isMyTurn = (Uno.turn === Uno.myPlayerIndex) && !Uno.roundOver;
    rack.innerHTML = '';

    const total = hand.length;
    if (total === 0) return;

    // Calculate overlap margin so last card is completely visible in the front
    // and preceding cards only expose their left edge with color & number:
    const cardWidth = 54;
    let step = 22;
    if (total > 10) {
      step = 15;
    } else if (total > 6) {
      step = 18;
    } else if (total > 3) {
      step = 22;
    } else {
      step = 28;
    }
    const overlapMargin = -Math.round(cardWidth - step);

    hand.forEach((card, idx) => {
      const playable = isMyTurn && Uno.canPlayCard(card);
      const isInspected = (Uno.inspectedCardId === card.id);
      const isLast = (idx === total - 1);

      const cardEl = document.createElement('div');
      cardEl.className = `uno-hand-card ${playable ? 'playable' : 'dimmed'} ${isInspected ? 'is-elevated' : ''} ${isLast ? 'is-last-top' : ''}`;
      cardEl.dataset.cardId = card.id;

      // Z-Index: ascending left to right so subsequent cards overlap preceding ones;
      // Inspected card gets top z-index 1000!
      cardEl.style.zIndex = isInspected ? '1000' : String(idx + 10);

      // Overlap margin
      if (!isLast) {
        cardEl.style.marginRight = `${overlapMargin}px`;
      } else {
        cardEl.style.marginRight = '0px';
      }

      // Elevation rules:
      // Tap (Inspected): elevates high (-26px) with 1.14 scale to be viewed fully!
      // Valid playable: elevates slightly (-10px) with pulsing glow!
      // Inactive: at 0 translateY
      if (isInspected) {
        cardEl.style.transform = 'translateY(-26px) scale(1.14)';
      } else if (playable) {
        cardEl.style.transform = 'translateY(-10px)';
      } else {
        cardEl.style.transform = 'translateY(0)';
      }

      // Render card SVG
      cardEl.innerHTML = Uno.renderCardSVG(card, 54, 82, false);

      // Setup pointer drag & tap
      Uno.setupCardDrag(cardEl, card, playable);

      rack.appendChild(cardEl);
    });

    // Show bouncing arrow over Bank if it is player's turn and they have NO playable cards!
    const bankArrow = document.getElementById('uno-bank-arrow');
    if (bankArrow) {
      const playableCards = Uno.getPlayableCards(hand);
      const shouldShowArrow = isMyTurn && playableCards.length === 0;
      bankArrow.classList.toggle('show', shouldShowArrow);
    }

    // Dismiss elevated card when clicking empty area of rack
    rack.onpointerdown = (e) => {
      if (e.target === rack) {
        if (Uno.inspectedCardId) {
          Uno.inspectedCardId = null;
          Uno.renderPlayerHand();
        }
      }
    };
  },

  /* -------------------------------------------------------------
     POINTER DRAG-AND-DROP + TAP-TO-ELEVATE (0.15s DOTween Animation)
  ------------------------------------------------------------- */
  cleanupGhosts() {
    try {
      document.querySelectorAll('.uno-drag-ghost, .drag-ghost-card, .uno-flying-card, .uno-flying-card-3d, .uno-flying-card-opponent, [class*="flying-card"], [class*="drag-ghost"]').forEach(el => el.remove());
    } catch (_) {}
  },

  setupCardDrag(cardEl, card, playable) {
    let isDragging = false;
    let ghost = null;

    const onPointerDown = (e) => {
      if (Uno.busy || Uno.turn !== Uno.myPlayerIndex || Uno.roundOver) return;

      const startX = e.clientX;
      const startY = e.clientY;
      isDragging = false;
      ghost = null;

      try { cardEl.setPointerCapture(e.pointerId); } catch (_) {}

      const moveHandler = (ev) => {
        const dx = ev.clientX - startX;
        const dy = ev.clientY - startY;

        if (!isDragging && (Math.hypot(dx, dy) > 8)) {
          isDragging = true;
          Uno.cleanupGhosts();
          cardEl.style.opacity = '0.15';
          cardEl.classList.add('is-dragging');

          // Fixed floating Drag Ghost directly centered under finger with zero lag and high z-index
          ghost = document.createElement('div');
          ghost.className = 'uno-drag-ghost';
          ghost.innerHTML = Uno.renderCardSVG(card, 68, 102, false);
          ghost.style.position = 'fixed';
          ghost.style.zIndex = '999999';
          ghost.style.pointerEvents = 'none';
          ghost.style.transition = 'none';
          ghost.style.transform = 'translate(-50%, -50%) scale(1.15)';
          ghost.style.left = ev.clientX + 'px';
          ghost.style.top = ev.clientY + 'px';
          document.body.appendChild(ghost);
        }

        if (isDragging && ghost) {
          ghost.style.left = ev.clientX + 'px';
          ghost.style.top = ev.clientY + 'px';

          const dropTarget = document.getElementById('uno-drop-target');
          if (dropTarget) {
            const rect = dropTarget.getBoundingClientRect();
            const isOver = (ev.clientX >= rect.left - 40 && ev.clientX <= rect.right + 40 &&
                            ev.clientY >= rect.top - 40 && ev.clientY <= rect.bottom + 60);
            dropTarget.classList.toggle('drop-hover', isOver);
          }
        }
      };

      const removeListeners = () => {
        cardEl.removeEventListener('pointermove', moveHandler);
        cardEl.removeEventListener('pointerup', upHandler);
        cardEl.removeEventListener('pointercancel', cancelHandler);
        window.removeEventListener('pointermove', moveHandler);
        window.removeEventListener('pointerup', upHandler);
        window.removeEventListener('pointercancel', cancelHandler);
        try { cardEl.releasePointerCapture(e.pointerId); } catch (_) {}
      };

      const upHandler = (ev) => {
        removeListeners();

        const dropTarget = document.getElementById('uno-drop-target');
        if (dropTarget) dropTarget.classList.remove('drop-hover');

        cardEl.style.opacity = '';
        cardEl.classList.remove('is-dragging');
        if (ghost) {
          ghost.remove();
          ghost = null;
        }
        Uno.cleanupGhosts();

        if (!isDragging) {
          // TAP: toggle elevate card
          if (Uno.inspectedCardId === card.id) {
            Uno.inspectedCardId = null;
          } else {
            Uno.inspectedCardId = card.id;
            Snd.click();
            Snd.vibrate(15);
          }
          Uno.renderPlayerHand();
          return;
        }

        // Dropped: check if dropped onto table / drop target
        const arena = document.getElementById('uno-table-arena');
        const arenaRect = arena ? arena.getBoundingClientRect() : null;
        const tableBottomY = arenaRect ? (arenaRect.bottom + 25) : (window.innerHeight * 0.55);

        const droppedOnTable = (ev.clientY <= tableBottomY);

        if (droppedOnTable && playable) {
          Uno.inspectedCardId = null;
          Uno.playCard(Uno.myPlayerIndex, card);
        } else {
          Snd.click();
          Uno.renderPlayerHand();
        }
      };

      const cancelHandler = (ev) => {
        removeListeners();
        cardEl.style.opacity = '';
        cardEl.classList.remove('is-dragging');
        if (ghost) {
          ghost.remove();
          ghost = null;
        }
        Uno.cleanupGhosts();
        Uno.renderPlayerHand();
      };

      cardEl.addEventListener('pointermove', moveHandler);
      cardEl.addEventListener('pointerup', upHandler);
      cardEl.addEventListener('pointercancel', cancelHandler);
      window.addEventListener('pointermove', moveHandler);
      window.addEventListener('pointerup', upHandler);
      window.addEventListener('pointercancel', cancelHandler);
    };

    cardEl.addEventListener('pointerdown', onPointerDown);
  },

  /* -------------------------------------------------------------
     PARABOLIC FLIGHT & BOUNCE ANIMATION (DOTween Style)
  ------------------------------------------------------------- */
    /* -------------------------------------------------------------
     OPPONENT CARD FLIGHT ANIMATION (طيران ورقة الخصم إلى الطاولة)
  ------------------------------------------------------------- */
  animateOpponentCardFlight(playerIndex, card, onComplete) {
    const seatEl = document.getElementById(`uno-seat-${playerIndex}`) || document.querySelector(`.uno-circle-seat[data-player-idx="${playerIndex}"]`);
    let startRect = null;
    if (seatEl) {
      const avatar = seatEl.querySelector('.seat-avatar-wrap') || seatEl;
      startRect = avatar.getBoundingClientRect();
    }
    if (!startRect || startRect.width === 0) {
      startRect = { left: window.innerWidth / 2 - 25, top: 50, width: 50, height: 50 };
    }

    const dropTarget = document.getElementById('uno-drop-target') || document.getElementById('uno-discard-stack');
    const targetRect = dropTarget ? dropTarget.getBoundingClientRect() : {
      left: window.innerWidth / 2 - 29,
      top: window.innerHeight / 2 - 43,
      width: 58,
      height: 86
    };

    const startX = Math.round(startRect.left + (startRect.width / 2) - 29);
    const startY = Math.round(startRect.top + (startRect.height / 2) - 43);
    const destX = Math.round(targetRect.left + (targetRect.width / 2) - 29);
    const destY = Math.round(targetRect.top + (targetRect.height / 2) - 43);
    const deltaX = destX - startX;
    const deltaY = destY - startY;

    const flyer = document.createElement('div');
    flyer.className = 'uno-flying-card-opponent';
    flyer.innerHTML = Uno.renderCardSVG(card, 58, 86, true);
    flyer.style.cssText = `
      position: fixed !important;
      z-index: 999999 !important;
      pointer-events: none !important;
      width: 58px !important;
      height: 86px !important;
      perspective: 900px !important;
      left: ${startX}px !important;
      top: ${startY}px !important;
      will-change: transform !important;
      transform: translate3d(0, 0, 0) scale(0.65) rotate(0deg);
      filter: drop-shadow(0 14px 22px rgba(0,0,0,0.55));
      transition: transform 0.36s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.36s ease !important;
    `;
    document.body.appendChild(flyer);

    // Force layout reflow to guarantee CSS transition triggers
    void flyer.offsetWidth;

    const endRot = Math.round((Math.random() * 20) - 10);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        flyer.style.transform = `translate3d(${deltaX}px, ${deltaY}px, 0) scale(1) rotate(${endRot}deg)`;
        setTimeout(() => {
          flyer.remove();
          if (onComplete) onComplete();
        }, 365);
      });
    });
  },

  animateParabolicDrop(cardEl, card, callback) {
    const dropTarget = document.getElementById('uno-drop-target');
    if (!dropTarget) {
      if (callback) callback();
      return;
    }

    const startRect = cardEl.getBoundingClientRect();
    const targetRect = dropTarget.getBoundingClientRect();

    const targetX = targetRect.left + (targetRect.width / 2) - 29;
    const targetY = targetRect.top + (targetRect.height / 2) - 43;

    // Clone element for smooth flight
    const flyer = document.createElement('div');
    flyer.className = 'uno-flying-card';
    flyer.innerHTML = Uno.renderCardSVG(card, 58, 86, true);
    flyer.style.left = `${startRect.left}px`;
    flyer.style.top = `${startRect.top}px`;
    flyer.style.width = '58px';
    flyer.style.height = '86px';
    document.body.appendChild(flyer);

    // Hide original card
    cardEl.style.visibility = 'hidden';

    // Execute flight trajectory
    requestAnimationFrame(() => {
      flyer.style.transition = 'all 0.36s cubic-bezier(0.22, 1, 0.36, 1)';
      flyer.style.left = `${targetX}px`;
      flyer.style.top = `${targetY}px`;
      flyer.style.transform = `rotate(${(Math.random() * 16) - 8}deg) scale(1)`;
    });

    setTimeout(() => {
      flyer.remove();
      if (callback) callback();
    }, 370);
  },

  /* -------------------------------------------------------------
     CARD SVG RENDERER (DELUXE 3D GLASS STYLE & EMBOSSED DIGITS)
  ------------------------------------------------------------- */
  renderCardSVG(card, w = 58, h = 86, isTableCard = false) {
    const isWild = (card.color === 'wild');
    const activeColorKey = isWild ? (card.chosenColor || Uno.currentColor || 'red') : card.color;
    const colCfg = Uno.COLORS[activeColorKey] || Uno.COLORS['red'];

    const topCol = isWild ? (isTableCard ? colCfg.top : '#475569') : colCfg.top;
    const midCol = isWild ? (isTableCard ? colCfg.hex : '#1e293b') : colCfg.hex;
    const botCol = isWild ? (isTableCard ? colCfg.dark : '#0f172a') : colCfg.dark;
    const centerCol = isWild ? (isTableCard ? colCfg.dark : '#1e293b') : colCfg.dark;

    const val = card.value;
    let symbolMarkup = '';
    let cornerSymbol = val;

    if (val === 'skip') {
      cornerSymbol = '⊘';
      symbolMarkup = `
        <g filter="url(#text3d_${card.id})">
          <circle cx="${w/2}" cy="${h/2}" r="${w*0.26}" fill="none" stroke="${centerCol}" stroke-width="${Math.max(3, w*0.07)}" stroke-linecap="round"/>
          <line x1="${w/2 - w*0.18}" y1="${h/2 - w*0.18}" x2="${w/2 + w*0.18}" y2="${h/2 + w*0.18}" stroke="${centerCol}" stroke-width="${Math.max(3, w*0.07)}" stroke-linecap="round"/>
        </g>
      `;
    } else if (val === 'reverse') {
      cornerSymbol = '⇄';
      symbolMarkup = `
        <text x="${w/2}" y="${h/2 + w*0.15}" fill="${centerCol}" stroke="#ffffff" stroke-width="1.2" font-size="${w*0.48}" font-weight="900" text-anchor="middle" font-family="'Cairo', sans-serif" filter="url(#text3d_${card.id})">⇄</text>
      `;
    } else if (val === 'draw2') {
      cornerSymbol = '+2';
      symbolMarkup = `
        <text x="${w/2}" y="${h/2 + w*0.16}" fill="${centerCol}" stroke="#ffffff" stroke-width="1.4" font-size="${w*0.46}" font-weight="900" text-anchor="middle" font-family="'Cairo', sans-serif" font-style="italic" filter="url(#text3d_${card.id})">+2</text>
      `;
    } else if (val === 'wild') {
      cornerSymbol = '★';
      const rad = w * 0.28;
      symbolMarkup = `
        <g transform="translate(${w/2}, ${h/2}) rotate(-22)" filter="url(#text3d_${card.id})">
          <path d="M0 0 L0 -${rad} A${rad} ${rad} 0 0 1 ${rad} 0 Z" fill="#ff334b"/>
          <path d="M0 0 L${rad} 0 A${rad} ${rad} 0 0 1 0 ${rad} Z" fill="#0088ff"/>
          <path d="M0 0 L0 ${rad} A${rad} ${rad} 0 0 1 -${rad} 0 Z" fill="#ffbb00"/>
          <path d="M0 0 L-${rad} 0 A${rad} ${rad} 0 0 1 0 -${rad} Z" fill="#00cc66"/>
          <circle cx="0" cy="0" r="${rad*0.35}" fill="#ffffff" stroke="rgba(0,0,0,0.15)" stroke-width="1"/>
        </g>
      `;
    } else if (val === 'wild4') {
      cornerSymbol = '+4';
      const rad = w * 0.30;
      symbolMarkup = `
        <g transform="translate(${w/2}, ${h/2}) rotate(-22)" filter="url(#text3d_${card.id})">
          <path d="M0 0 L0 -${rad} A${rad} ${rad} 0 0 1 ${rad} 0 Z" fill="#ff334b"/>
          <path d="M0 0 L${rad} 0 A${rad} ${rad} 0 0 1 0 ${rad} Z" fill="#0088ff"/>
          <path d="M0 0 L0 ${rad} A${rad} ${rad} 0 0 1 -${rad} 0 Z" fill="#ffbb00"/>
          <path d="M0 0 L-${rad} 0 A${rad} ${rad} 0 0 1 0 -${rad} Z" fill="#00cc66"/>
          <circle cx="0" cy="0" r="${rad*0.48}" fill="rgba(15,23,42,0.85)" stroke="#ffffff" stroke-width="1.5"/>
          <text x="0" y="${rad*0.22}" fill="#ffffff" font-size="${w*0.34}" font-weight="900" text-anchor="middle" font-family="'Cairo', sans-serif" font-style="italic">+4</text>
        </g>
      `;
    } else {
      symbolMarkup = `
        <text x="${w/2}" y="${h/2 + w*0.19}" fill="${centerCol}" stroke="#ffffff" stroke-width="${Math.max(1.2, w*0.025)}" font-size="${w*0.52}" font-weight="900" font-family="'Cairo', sans-serif" font-style="italic" text-anchor="middle" filter="url(#text3d_${card.id})">${val}</text>
      `;
    }

    return `
      <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" class="card-svg" style="border-radius: 10px; overflow: hidden; display: block;">
        <defs>
          <linearGradient id="bodyGrad_${card.id}" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stop-color="${topCol}"/>
            <stop offset="50%" stop-color="${midCol}"/>
            <stop offset="100%" stop-color="${botCol}"/>
          </linearGradient>

          <linearGradient id="rimGrad_${card.id}" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.85"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.25"/>
          </linearGradient>

          <radialGradient id="ovalGrad_${card.id}" cx="50%" cy="40%" r="65%">
            <stop offset="0%" stop-color="#ffffff"/>
            <stop offset="70%" stop-color="#f8fafc"/>
            <stop offset="100%" stop-color="#e2e8f0"/>
          </radialGradient>

          <filter id="drop3d_${card.id}" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2.5" stdDeviation="1.5" flood-color="rgba(0,0,0,0.30)"/>
          </filter>
          <filter id="text3d_${card.id}" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0.5" dy="2" stdDeviation="1" flood-color="rgba(0,0,0,0.40)"/>
          </filter>
        </defs>

        <!-- 3D Bottom Depth Extrusion (Card Thickness) -->
        <rect x="1" y="${h - 3}" width="${w - 2}" height="3" rx="8" fill="rgba(0,0,0,0.35)"/>

        <!-- Main Card Body Shell -->
        <rect x="0" y="0" width="${w}" height="${h - 1.5}" rx="10" fill="url(#bodyGrad_${card.id})"/>

        <!-- 3D Beveled Outer Highlight Edge -->
        <rect x="0.75" y="0.75" width="${w - 1.5}" height="${h - 3}" rx="9.5" fill="none" stroke="url(#rimGrad_${card.id})" stroke-width="1.2"/>

        <!-- Crisp White Inner Frame (Authentic 3D UNO Border) -->
        <rect x="3.5" y="3.5" width="${w - 7}" height="${h - 8.5}" rx="7" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-opacity="0.95"/>

        <!-- Tilted 3D Center Oval Badge -->
        <g transform="rotate(-23 ${w/2} ${h/2})">
          <ellipse cx="${w/2}" cy="${h/2}" rx="${w*0.37}" ry="${h*0.30}" fill="url(#ovalGrad_${card.id})" filter="url(#drop3d_${card.id})"/>
          <ellipse cx="${w/2}" cy="${h/2}" rx="${w*0.37}" ry="${h*0.30}" fill="none" stroke="#ffffff" stroke-width="1.8"/>
        </g>

        <!-- 3D Glossy Reflection Sweep -->
        <path d="M1 1 L${w-1} 1 C${w-1} ${h*0.35} ${w*0.38} ${h*0.44} 1 ${h*0.35} Z" fill="#ffffff" fill-opacity="0.22"/>

        <!-- Corner Symbols with 3D drop shadow -->
        <text x="8" y="16" fill="#ffffff" font-size="${Math.max(9, w*0.19)}" font-weight="900" font-family="'Cairo', sans-serif" filter="url(#text3d_${card.id})">${cornerSymbol}</text>
        <text x="${w - 8}" y="${h - 7}" fill="#ffffff" font-size="${Math.max(9, w*0.19)}" font-weight="900" font-family="'Cairo', sans-serif" text-anchor="end" filter="url(#text3d_${card.id})">${cornerSymbol}</text>

        <!-- Center 3D Symbol / Digit -->
        ${symbolMarkup}
      </svg>
    `;
  },

  /* -------------------------------------------------------------
     HUD & CIRCULAR SEATS AROUND ARENA
  ------------------------------------------------------------- */
  getSeatPosClass(seatIndex, totalOpponents) {
    if (totalOpponents === 1) return 'pos-top-mid';
    if (totalOpponents === 2) return seatIndex === 0 ? 'pos-top-left' : 'pos-top-right';
    if (totalOpponents === 3) {
      if (seatIndex === 0) return 'pos-mid-left';
      if (seatIndex === 1) return 'pos-top-mid';
      return 'pos-mid-right';
    }
    if (totalOpponents === 4) {
      if (seatIndex === 0) return 'pos-low-left';
      if (seatIndex === 1) return 'pos-top-left';
      if (seatIndex === 2) return 'pos-top-right';
      return 'pos-low-right';
    }
    if (totalOpponents === 5) {
      if (seatIndex === 0) return 'pos-low-left';
      if (seatIndex === 1) return 'pos-top-left';
      if (seatIndex === 2) return 'pos-top-mid';
      if (seatIndex === 3) return 'pos-top-right';
      return 'pos-low-right';
    }
    return 'pos-top-mid';
  },

  updateHUD() {
    const turnLabel = document.getElementById('uno-turn-label');
    const isMyTurn = (Uno.turn === Uno.myPlayerIndex);

    if (turnLabel) {
      turnLabel.textContent = isMyTurn
        ? (App.lang === 'ar' ? '⚡ دورك للعب' : '⚡ Your Turn')
        : (App.lang === 'ar' ? `دور ${Uno.names[Uno.turn]}` : `${Uno.names[Uno.turn]}'s Turn`);
      turnLabel.className = 'uno-clean-turn-badge ' + (isMyTurn ? 'my-turn' : 'opp-turn');
    }

    // Circular Seats around the table arena:
    // Player 0 (You) is at the bottom (pos-bottom-mid).
    // Opponent (AI) is at the top (pos-top-mid) directly opposite!
    // Additional opponents distributed circularly on sides.
    const ring = document.getElementById('uno-circular-ring');
    const icons = ['🟢', '🔵', '🟡', '🌸', '🟣', '💎'];
    const colors = ['#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'];

    if (ring) {
      let html = '';
      for (let p = 0; p < Uno.numPlayers; p++) {
        const cnt = (Uno.hands[p] || []).length;
        const isCurrent = (Uno.turn === p);
        const calledUno = Uno.unoCalled[p];
        const isCatchable = Uno.unoCatchable[p];
        const pColor = colors[p % colors.length];

        const relSeat = (p - Uno.myPlayerIndex + Uno.numPlayers) % Uno.numPlayers;
        let posClass = 'pos-bottom-mid';
        if (Uno.numPlayers === 2) {
          posClass = (relSeat === 0) ? 'pos-bottom-mid' : 'pos-top-mid';
        } else {
          if (relSeat === 0) posClass = 'pos-bottom-mid';
          else posClass = Uno.getSeatPosClass(relSeat - 1, Uno.numPlayers - 1);
        }

        html += `
          <div class="uno-circle-seat ${isCurrent ? 'active' : ''} ${calledUno ? 'called-uno' : ''} ${isCatchable ? 'catchable-warn' : ''} ${posClass}" id="uno-seat-${p}" data-player-idx="${p}" style="--seat-color:${pColor};">
            <div class="seat-avatar-wrap ${isCurrent ? 'turn-glowing' : ''}">
              <!-- Circular Timer Ring around profile avatar that fades with time -->
              <svg class="seat-timer-svg" width="50" height="50" viewBox="0 0 50 50">
                <circle cx="25" cy="25" r="22" fill="none" stroke="rgba(255,255,255,0.12)" stroke-width="2.5"/>
                <circle id="seat-timer-${p}" class="seat-timer-prog" cx="25" cy="25" r="22" fill="none" stroke="${pColor}" stroke-width="2.8" stroke-dasharray="138.2" stroke-dashoffset="0"/>
              </svg>
              <span class="seat-avatar-icon">${icons[p % icons.length]}</span>
              <span class="seat-cards-badge">🎴 ${cnt}</span>
              ${calledUno ? '<span class="seat-uno-pill">UNO!</span>' : ''}
              ${isCatchable ? '<span class="seat-warn-pill">!</span>' : ''}
            </div>
            <span class="seat-player-name">${Uno.names[p]}</span>
          </div>
        `;
      }
      ring.innerHTML = html;
    }
  },

  updateDirectionUI() {
    const dirIcon = document.querySelector('#uno-direction-indicator .dir-icon');
    if (dirIcon) {
      dirIcon.style.transform = Uno.direction === 1 ? 'rotate(0deg)' : 'rotate(180deg)';
    }
  },

  /* -------------------------------------------------------------
     VISUAL EFFECTS & PARTICLES
  ------------------------------------------------------------- */
  triggerSlowMotionEffect() {
    const arena = document.getElementById('uno-table-arena');
    if (!arena) return;
    arena.classList.add('slow-motion-active');
    setTimeout(() => arena.classList.remove('slow-motion-active'), 1200);
  },

  triggerRedFlashEffect() {
    const scr = document.getElementById('screen-uno');
    if (!scr) return;
    scr.classList.add('red-flash-active');
    setTimeout(() => scr.classList.remove('red-flash-active'), 600);
  },

  spawnParticles(colorHex) {
    const arena = document.getElementById('uno-table-arena');
    if (!arena) return;

    for (let i = 0; i < 14; i++) {
      const p = document.createElement('div');
      p.className = 'uno-burst-particle';
      p.style.backgroundColor = colorHex;
      p.style.left = '50%';
      p.style.top = '50%';

      const angle = (i / 14) * 2 * Math.PI;
      const dist = 50 + Math.random() * 65;
      const tx = Math.cos(angle) * dist;
      const ty = Math.sin(angle) * dist;
      p.style.setProperty('--tx', `${tx}px`);
      p.style.setProperty('--ty', `${ty}px`);

      arena.appendChild(p);
      setTimeout(() => p.remove(), 700);
    }
  },

  spawnCardDrawAnimation() {
    // Subtle draw glow
    const bank = document.getElementById('uno-draw-pile');
    if (bank) {
      bank.classList.add('draw-flash');
      setTimeout(() => bank.classList.remove('draw-flash'), 300);
    }
  },

  /* -------------------------------------------------------------
     WI-FI MULTIPLAYER NETWORKING & BROADCASTING
  ------------------------------------------------------------- */
  broadcast(data) {
    if (typeof WiFi !== 'undefined' && WiFi.broadcast) {
      WiFi.broadcast(data);
    }
  },

  onNetworkMessageReceived(msg) {
    if (!Uno.active || !msg) return;

    if (msg.action === 'PLAY') {
      if (msg.direction !== undefined) {
        Uno.direction = msg.direction;
        Uno.updateDirectionUI();
      }
      Uno.playCard(msg.playerIndex, msg.card, true);
    } else if (msg.action === 'CHOOSE_COLOR') {
      Uno.applyChosenColor(msg.color, true);
    } else if (msg.action === 'DRAW1') {
      if (msg.cardDrawn && Uno.hands[msg.playerIndex]) {
        Uno.hands[msg.playerIndex].push(msg.cardDrawn);
      }
      Uno.updateHUD();
      if (msg.passed) {
        Uno.advanceTurn(1);
      }
    } else if (msg.action === 'CALL_UNO') {
      Uno.unoCalled[msg.playerIndex] = true;
      Uno.updateUnoButtonState();
      Uno.updateHUD();
    }
  },

  /* -------------------------------------------------------------
     QUIT & EXIT MATCH
  ------------------------------------------------------------- */
  confirmQuit() {
    if (Uno.mode === 'wifi') {
      if (typeof WiFi !== 'undefined' && WiFi.requestQuitGame) {
        WiFi.requestQuitGame('uno');
        return;
      }
    }
    const isAr = App.lang === 'ar';
    showConfirm(
      '',
      isAr ? 'خروج' : 'Quit',
      () => Uno.quitMatch(),
      false,
      null,
      isAr ? 'متابعة' : 'Resume',
      isAr ? 'الخروج من لعبة أونو؟' : 'Quit UNO?'
    );
  },

  quitMatch() {
    Uno.cleanupGhosts();
    document.querySelectorAll('.uno-flying-card, .uno-flying-card-3d, .uno-flying-card-opponent, .uno-drag-ghost, .drag-ghost-card, [class*="flying-card"], [class*="drag-ghost"]').forEach(el => el.remove());
    Uno.active = false;
    Uno.roundOver = true;
    Uno.matchOver = true;
    clearInterval(Uno.timerId);
    clearTimeout(Uno._dealTimer);
    clearTimeout(Uno.unoCatchTimer);
    clearTimeout(Uno._drawnChoiceTimer);
    clearTimeout(Uno._hintTimer);
    Uno.hands = Array.from({ length: Uno.numPlayers }, () => []);
    Uno.drawPile = [];
    Uno.discardPile = [];
    Uno.currentColor = null;
    Uno.currentValue = null;
    Uno.pendingWild = null;

    if (Uno.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.requestQuitGame) {
      WiFi.requestQuitGame();
      return;
    }

    switchScreen('home');
    App.buildHome();
  }
};
window.Uno = Uno;

