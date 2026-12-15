/* ===== Quoridor Pro — Main App / UI Controller ===== */
const I18N = {
  ar: {
    title: 'كوريدور Pro', tagline: 'لعبة الاستراتيجية الفاخرة',
    vsAI: 'اللعب مع مجيب', local: 'لاعبان محليان', blitz: 'وضع السرعة (٥ ثوانٍ)',
    easy: 'سهل', medium: 'متوسط', hard: 'صعب', start: 'ابدأ المباراة',
    back: 'خروج', undo: 'تراجع', redo: 'إعادة', hint: 'تلميح', wallMode: 'وضع الحاجز',
    orientH: 'أفقي', orientV: 'عمودي', yourTurn: 'دورك', aiThinking: 'مجيب',
    p1Turn: 'دور اللاعب ١', p2Turn: 'دور اللاعب ٢', youWin: 'أنت الفائز! 🏆', aiWin: 'مجيب فاز! 🤖',
    p1Win: 'اللاعب ١ فاز! 🏆', p2Win: 'اللاعب ٢ فاز! 🏆', walls: 'حواجز', stats: 'الإحصاءات',
    played: 'مباريات', wins: 'انتصارات', losses: 'خسائر', winRate: 'نسبة الفوز',
    close: 'إغلاق', adHint: 'مشاهدة إعلان (+١)', noHints: 'لا توجد تلميحات — شاهد إعلاناً',
    hintShown: 'الخيار المقترح متوهج ✨', timed: 'انتهى الوقت!', hintFor: 'تلميح للاعب',
    wallTap: 'وضع الحاجز: اضغط على الخلية',
    noPlace: 'لا يمكن وضع الحاجز هنا', noWalls: 'لا حواجز متبقية!',
    moves: 'نقلات', newGame: 'لعبة جديدة',
    music: 'الموسيقى', boardSize: '📐 حجم اللوح',
    sfx: '🔊 صوت اللعبة', sfxOn: 'مفعّل', sfxOff: 'صامت 🔇',
    steps: '🚶 صوت التنقلات', stepsOn: 'مفعّل', stepsOff: 'صامت 🔇',
    passTurn: '🔒 لا حركة — تخطي الدور',
    slName: '🐍 ثعبان وسلم', slVs: '🤖 ضد مجيب', slLocal: '👥 لاعبان',
    slAgain: 'إعادة الرمي', slEscape: 'الهروب',
    confirmQuitTitle: 'الخروج من اللعبة؟', confirmQuitMsg: '', yesQuit: 'خروج', keepPlaying: 'متابعة',
    slSnake: '🐍 الثعبان ابتلع بيدقك!', slLadder: '🪜 سلّم ذهبي! صعدت',
    slExact: 'حجر نرد كبير! تحتاج رقماً دقيقاً للوصول إلى ١٠٠',
    adWatch: '🎬 إعلان مكافأة (اختباري)', adSee: 'شاهد الآن',
    adNotReady: '⏳ الإعلان غير جاهز — جرّب بعد لحظات', adWaiting: '⏳ جارٍ تجهيز الإعلان — سيُفتح تلقائياً بعد لحظات…',
    interKill: '📣 إعلان بيني (محاكاة — إعلانات حقيقية قريباً)',
    winRule: '🏁 شرط الفوز', ruleClassic: 'كلاسيكي', ruleCenter: 'المركز', ruleBlockade: 'الحصار',
    tilt: '🧭 شكل اللوح', tiltFlat: 'مسطّح', tiltTilt: 'مميّل 3D',
    tri3: '٣ لاعبين (مثلث)', quad4: '٤ لاعبين (مربع)',
    skin: '🎭 شكل البيدق', skinClassic: 'كلاسيكي', skinRobot: '🤖 روبوت', skinGhost: '👻 شبح', skinCrystal: '💎 كريستال', skinFire: '🔥 ناري',
    skinRobotD: 'حاجز إضافي', skinGhostD: 'يعبر حاجزاً مرة', skinCrystalD: 'يرى مسار الخصم', skinClassicD: 'توازن تام', skinFireD: 'يفجّر حاجز الخصم مرة',
    fireBoom: '🔥 فجّر حاجز الخصم!',
    p3Turn: 'دور اللاعب ٣', p4Turn: 'دور اللاعب ٤', p3Win: 'اللاعب ٣ فاز! 🏆', p4Win: 'اللاعب ٤ فاز! 🏆',
    you: 'أنت', mujib: 'مجيب', p1Name: 'اللاعب ١', p2Name: 'اللاعب ٢', p3Name: 'اللاعب ٣', p4Name: 'اللاعب ٤',
    playerNames: '✏️ أسماء اللاعبين', start: 'ابدأ',
    winSuffix: 'فاز! 🏆',
    ghostUse: 'أجّجت مقدرة الشبح! عبرت حاجزاً 👻 — لن يتكرر', ghostLeft: '👻×',
    zombieSpreads: '🧟 العدوى تنتشر!', zombieLaw: '🧟 انجُ إلى الصف المقابل قبل أن تُحاصَر!',
    zombieBadge: 'انجُ قبل العدوى', deadTitle: '🧟 أمسك بك العدوى!', winZombie: 'نجوت من العدوى! 🏆',
    puzzleWin: 'حللت المتاهة! 🏆', freezeCd: 'ستتاح مجدداً بعد دورات…', infectedN: '🧟:',
    zombie: '🧟 نجاة الزومبي', puzzle: '🌀 متاهة الألغاز',
    hazards: '⚠️ مناطق خطرة', hzOn: 'نشطة', hzOff: 'بدون',
    frozenMsg: '🧊 الفيروس مجمّد لدورين!', frozenNow: '🧊 مجمّد بالفعل',
    winTitle: 'فوز!'
  },
  en: {    title: 'Quoridor Pro', tagline: 'Premium Strategy Board',
    vsAI: 'Play vs Mujib', local: 'Local 2 Players', blitz: 'Blitz (5s per turn)',
    easy: 'Easy', medium: 'Medium', hard: 'Hard', start: 'Start Match',
    back: 'Quit', undo: 'Undo', redo: 'Redo', hint: 'Hint', wallMode: 'Wall Mode',
    orientH: 'Horizontal', orientV: 'Vertical', yourTurn: 'Your turn', aiThinking: 'Mujib is thinking…',
    p1Turn: "Player 1's turn", p2Turn: "Player 2's turn", youWin: 'You win! 🏆', aiWin: 'Mujib wins! 🤖',
    p1Win: 'Player 1 wins! 🏆', p2Win: 'Player 2 wins! 🏆', walls: 'Walls', stats: 'Stats',
    played: 'Played', wins: 'Wins', losses: 'Losses', winRate: 'Win rate',
    close: 'Close', adHint: 'Watch ad (+1)', noHints: 'No hints left — watch an ad',
    hintShown: 'Suggested move is glowing ✨', timed: "Time's up!", hintFor: 'Hint for player',
    wallTap: 'Wall mode: tap a cell',
    noPlace: 'Cannot place a wall here', noWalls: 'No walls left!',
    moves: 'Moves', newGame: 'New Game',
    music: 'Music', boardSize: '📐 Board size',
    sfx: '🔊 Game sounds', sfxOn: 'On', sfxOff: 'Muted 🔇',
    steps: '🚶 Move sounds', stepsOn: 'On', stepsOff: 'Muted 🔇',
    passTurn: '🔒 No move — turn skipped',
    slName: '🐍 Snakes & Ladders', slVs: '🤖 vs Mujib', slLocal: '👥 Local 2P',
    slAgain: 'Reroll', slEscape: 'Escape',
    confirmQuitTitle: 'Quit Game?', confirmQuitMsg: '', yesQuit: 'Quit', keepPlaying: 'Resume',
    slSnake: '🐍 A serpent swallowed your pawn!', slLadder: '🪜 Golden ladder! Up you go',
    slExact: 'Too big! You need the exact roll to reach 100',
    adWatch: '🎬 Rewarded ad (test)', adSee: 'Watch now',
    adNotReady: '⏳ Ad not ready — try in a moment', adWaiting: '⏳ Preparing the ad — it opens automatically in a moment…',
    interKill: '📣 Interstitial ad (simulated — real ads coming soon)',
    winRule: '🏁 Win rule', ruleClassic: 'Classic', ruleCenter: 'Center', ruleBlockade: 'Blockade',
    tilt: '🧭 Board view', tiltFlat: 'Flat', tiltTilt: 'Tilted 3D',
    tri3: '3 Players (Triangle)', quad4: '4 Players (Square)',
    skin: '🎭 Pawn style', skinClassic: 'Classic', skinRobot: '🤖 Robot', skinGhost: '👻 Ghost', skinCrystal: '💎 Crystal', skinFire: '🔥 Fire',
    skinRobotD: '+1 wall', skinGhostD: 'Pass a wall once', skinCrystalD: "See opponent's path", skinClassicD: 'Balanced', skinFireD: 'Blast an enemy wall once',
    fireBoom: '🔥 You blasted an enemy wall!',
    p3Turn: "Player 3's turn", p4Turn: "Player 4's turn", p3Win: 'Player 3 wins! 🏆', p4Win: 'Player 4 wins! 🏆',
    you: 'You', mujib: 'Mujib', p1Name: 'Player 1', p2Name: 'Player 2', p3Name: 'Player 3', p4Name: 'Player 4',
    playerNames: '✏️ Player names', start: 'Start',
    winSuffix: 'wins! 🏆',
    ghostUse: 'Ghost power used! You phased through a wall 👻 — only once', ghostLeft: '👻×',
    zombie: '🧟 Zombie Survival', puzzle: '🌀 Puzzle Labyrinth',
    hazards: '⚠️ Hazard tiles', hzOn: 'On', hzOff: 'Off',
    frozenMsg: '🧊 Virus frozen for 2 turns!', frozenNow: '🧊 Already frozen',
    zombieSpreads: '🧟 The infection spreads!', zombieLaw: '🧟 Escape to the opposite row before it seals you!',
    zombieBadge: 'Escape the infection', deadTitle: '🧟 The infection caught you!', winZombie: 'You survived the infection! 🏆',
    puzzleWin: 'Labyrinth solved! 🏆', freezeCd: 'Available again in a few turns…', infectedN: '🧟:',
    winTitle: 'Victory!'
  }
};

const App = {
  lang: localStorage.getItem('qp_lang') || 'ar',
  board: +(localStorage.getItem('qp_board') || 9),
  rule: localStorage.getItem('qp_rule') || 'classic',
  flat: localStorage.getItem('qp_flat') === '1',
  sfxMuted: localStorage.getItem('qp_sfx') === '0',
  stepsMuted: localStorage.getItem('qp_steps') === '0',
  names: (() => { try { return JSON.parse(localStorage.getItem('qp_names') || '{}'); } catch (e) { return {}; } })(),
  skinsBy: (() => { try { return JSON.parse(localStorage.getItem('qp_skins') || '{}'); } catch (e) { return {}; } })(),
  hz: localStorage.getItem('qp_hz') === '1',
  slMode: '',   // snakes & ladders sub-mode
  sndSync() { try { Snd.muted = App.sfxMuted; Snd.stepsMuted = App.stepsMuted; } catch (e) {} },
  np: 2,
  skin: localStorage.getItem('qp_skin') || 'classic',
  mode: 'ai', level: 2, blitz: false,
  state: null, history: [], future: [],
  wallMode: false, orient: 'h',
  hintsLeft: 3, busy: false, gameId: 1,
  timer: { id: null, left: 0 },
  stats: JSON.parse(localStorage.getItem('qp_stats') || '{"games":0,"wins":0,"losses":0}'),

  t(k) { return (I18N[App.lang] && I18N[App.lang][k]) || k; },
  isHuman(p) {
    if (App.mode === 'local' || App.mode === 'blitz' || App.mode === 'wifi') return true;
    return p === 0; // ai mode: player 0 human
  },

  init() {
    App.applyLang();
    App.sndSync();
    App.splash();
    App.buildHome();
    window.addEventListener('resize', () => App.layout());
    document.addEventListener('pointerdown', () => Snd.ensure(), { once: true });
    // stale carried-wall chip sweeper (finger lost to system gesture)
    document.addEventListener('pointerdown', () => {
      if (!App.dragging && App.dragChip) { App.dragChip.remove(); App.dragChip = null; }
      if (!App.dragging && App.ghost) { App.ghost.remove(); App.ghost = null; }
    }, { capture: true });
    const sweepChips = () => {
      if (App.dragging) return;
      document.querySelectorAll('.drag-tag').forEach(c => c.remove());
      if (App.dragChip) App.dragChip = null;
    };
    document.addEventListener('pointermove', sweepChips, { passive: true, capture: true });
    document.addEventListener('pointerup', sweepChips, { passive: true, capture: true });
  },

  /* splash: the signature loading screen */
  splash() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const d = document.createElement('div');
    d.id = 'splash';
    d.innerHTML = `
      <div class="sp-aurora"></div>
      <div class="sp-content-box" style="display:flex; flex-direction:column; align-items:center; justify-content:center; text-align:center; z-index:10;">
        <div class="sp-logo" style="margin-bottom:14px;">
          <img src="img/app_icon.png" alt="PlayHub" style="width:110px; height:110px; border-radius:50%; box-shadow:0 0 35px rgba(56,189,248,0.6), 0 10px 25px rgba(0,0,0,0.8); border:2.5px solid #38bdf8;" />
        </div>
        <h1 style="font-size:32px; font-weight:900; margin:0; letter-spacing:1px; background:linear-gradient(135deg, #ffffff, #38bdf8); -webkit-background-clip:text; -webkit-text-fill-color:transparent;">PlayHub</h1>
        <p style="font-size:13px; color:#cbd5e1; margin:6px 0 0; font-weight:600;">${isAr ? 'منصة الألعاب الجماعية والكلاسيكية' : 'Multiplayer & Classic Games Hub'}</p>
        <p class="sp-sub" style="font-size:13px; font-weight:700; color:#38bdf8; margin-top:28px; letter-spacing:0.5px;">${isAr ? 'برمجة وتطوير مجيب العباب' : 'Developed by Mujib Al-Abab'}</p>
      </div>
    `;
    document.body.appendChild(d);
    const hide = () => { d.classList.add('out'); setTimeout(() => d.remove(), 600); };
    setTimeout(hide, 1900);
    d.addEventListener('pointerdown', hide, { once: true });
  },

  /* the player's display name (AI is always 'مجيب') */
  nameFor(p) {
    const profs = App.getPlayerProfiles ? App.getPlayerProfiles() : null;
    if (App.mode === 'ai') {
      if (p === 0) return (profs && profs[0] && profs[0].name) || App.t('you');
      return App.np > 2 ? (App.t('mujib') + ' ' + p) : App.t('mujib');
    }
    if (profs && profs[p] && profs[p].name) return profs[p].name;
    const arr = App.names[App.np] || [];
    return (arr[p] || '').trim() || App.t('p' + (p + 1) + 'Name');
  },

  /* Unified Local Player Profiles (Players 1 to 4) */
  getPlayerProfiles() {
    try {
      const raw = localStorage.getItem('qp_player_profiles');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length >= 4) return parsed;
      }
    } catch (e) {}
    const isAr = (App.lang || 'ar') === 'ar';
    const legNames = App.names && App.names[4] ? App.names[4] : (App.names && App.names[2] ? App.names[2] : []);
    const legSkins = App.skinsBy && App.skinsBy[4] ? App.skinsBy[4] : (App.skinsBy && App.skinsBy[2] ? App.skinsBy[2] : []);
    const defaultSkins = ['classic', 'robot', 'fire', 'crystal'];
    return [0, 1, 2, 3].map(i => {
      const name = (legNames[i] && legNames[i].trim()) || (isAr ? `اللاعب ${i + 1}` : `Player ${i + 1}`);
      const skin = legSkins[i] || defaultSkins[i] || 'classic';
      return { name, skin };
    });
  },

  savePlayerProfiles(profiles) {
    try {
      localStorage.setItem('qp_player_profiles', JSON.stringify(profiles));
      if (!App.names) App.names = {};
      if (!App.skinsBy) App.skinsBy = {};
      const names = profiles.map(p => p.name);
      const skins = profiles.map(p => p.skin);
      App.names[2] = names.slice(0, 2);
      App.names[3] = names.slice(0, 3);
      App.names[4] = names.slice(0, 4);
      App.skinsBy[2] = skins.slice(0, 2);
      App.skinsBy[3] = skins.slice(0, 3);
      App.skinsBy[4] = skins.slice(0, 4);
      localStorage.setItem('qp_names', JSON.stringify(App.names));
      localStorage.setItem('qp_skins', JSON.stringify(App.skinsBy));
    } catch (e) {}
  },

  /* small dialog: every local player names himself AND picks his own pawn skin */
  SKINS_ALL: [ ['classic', '♟'], ['robot', '🤖'], ['ghost', '👻'], ['crystal', '💎'], ['fire', '🔥'],
               ['king', '👑'], ['wolf', '🐺'], ['ninja', '🥷'], ['dragon', '🐲'] ],
  showNameDialog(np) {
    return new Promise(resolve => {
      const ov = document.createElement('div');
      ov.className = 'overlay show';
      ov.id = 'name-overlay';
      const saved = App.names[np] || [];
      const savedSk = App.skinsBy[np] || [];
      const fields = [];
      for (let p = 0; p < np; p++) {
        const cur = savedSk[p] || (p === 0 ? App.skin : 'classic');
        const chips = App.SKINS_ALL.map(x =>
          `<button data-sk="${x[0]}" class="${cur === x[0] ? 'on' : ''}">${x[1]}</button>`).join('');
        fields.push(`<div class="name-line">
            <input class="name-input" id="name-in-${p}" placeholder="${App.t('p' + (p + 1) + 'Name')}" value="${(saved[p] || '').replace(/"/g, '&quot;')}" maxlength="12">
            <div class="skin-chips" id="sk-${p}">${chips}</div>
          </div>`);
      }
      ov.innerHTML = `<div class="confirm-card">
        <h3>${App.t('playerNames')}</h3>
        ${fields.join('')}
        <div class="confirm-actions">
          <button class="no-c" id="names-back">${App.t('back')}</button>
          <button class="yes-c" id="names-start">${App.t('start')}</button>
        </div>
      </div>`;
      document.body.appendChild(ov);
      for (let p = 0; p < np; p++) {
        const row = ov.querySelector('#sk-' + p);
        row.querySelectorAll('button').forEach(b => {
          b.onclick = e => {
            e.stopPropagation();
            row.querySelectorAll('button').forEach(x => x.classList.remove('on'));
            b.classList.add('on');
            Snd.click();
          };
        });
      }
      ov.querySelector('#names-back').onclick = () => { Snd.click(); ov.remove(); resolve(false); };
      ov.querySelector('#names-start').onclick = () => {
        const arr = [], sk = [];
        for (let p = 0; p < np; p++) {
          arr.push(ov.querySelector('#name-in-' + p).value.trim().slice(0, 12));
          const on = ov.querySelector('#sk-' + p + ' button.on');
          sk.push(on ? on.dataset.sk : 'classic');
        }
        App.names[np] = arr;
        App.skinsBy[np] = sk;
        localStorage.setItem('qp_names', JSON.stringify(App.names));
        localStorage.setItem('qp_skins', JSON.stringify(App.skinsBy));
        Snd.click();
        ov.remove();
        resolve(true);
      };
      setTimeout(() => { const f = ov.querySelector('#name-in-0'); if (f) f.focus(); }, 120);
    });
  },

  applyLang() {
    document.documentElement.lang = App.lang;
    document.documentElement.dir = App.lang === 'ar' ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = App.t(el.dataset.i18n); });
  },

  /* Language Switcher */
  setLang(l) {
    if (l !== 'ar' && l !== 'en') return;
    App.lang = l;
    localStorage.setItem('qp_lang', l);
    App.applyLang();
    App.buildHome();
  },

  /* Master App Icon Logo for Header & Brand (PlayHub) */
  logoSVG(size = 32) {
    return `<img src="img/app_icon.png" alt="PlayHub" class="app-official-logo" style="width:${size}px; height:${size}px; border-radius:${Math.round(size * 0.22)}px; object-fit:cover; display:inline-block; vertical-align:middle; box-shadow:0 2px 8px rgba(0,0,0,0.4);" />`;
  },

  /* Dedicated Quoridor Game Board & Pawn Logo (Board + Wall + Pawn) */
  quoridorCardLogoSVG(size = 46) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="qWoodBase" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#451a03" />
            <stop offset="50%" stop-color="#270f03" />
            <stop offset="100%" stop-color="#150801" />
          </linearGradient>
          <linearGradient id="qCellWood" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#78350f" />
            <stop offset="100%" stop-color="#451a03" />
          </linearGradient>
          <linearGradient id="qWallWood" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#fde047" />
            <stop offset="30%" stop-color="#d97706" />
            <stop offset="100%" stop-color="#92400e" />
          </linearGradient>
          <linearGradient id="qPawnGold" x1="0.2" y1="0" x2="0.8" y2="1">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="25%" stop-color="#fef08a" />
            <stop offset="60%" stop-color="#f59e0b" />
            <stop offset="100%" stop-color="#78350f" />
          </linearGradient>
        </defs>
        <!-- Wooden Board Outer Frame with 3D Bevel -->
        <rect x="5" y="5" width="90" height="90" rx="16" fill="url(#qWoodBase)" stroke="#92400e" stroke-width="2.5" />
        <!-- Grid of Wooden Cells with Grooves for Walls -->
        <g opacity="0.95">
          <rect x="13" y="13" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="32" y="13" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="51" y="13" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="70" y="13" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />

          <rect x="13" y="32" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="32" y="32" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="51" y="32" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="70" y="32" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />

          <rect x="13" y="51" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="32" y="51" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="51" y="51" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="70" y="51" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />

          <rect x="13" y="70" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="32" y="70" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="51" y="70" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
          <rect x="70" y="70" width="15" height="15" rx="2.5" fill="url(#qCellWood)" stroke="#270f03" stroke-width="1" />
        </g>
        <!-- Wooden Barrier Wall Placed Between Cells -->
        <rect x="29" y="30" width="4" height="38" rx="2" fill="url(#qWallWood)" stroke="#fef08a" stroke-width="0.8" />
        <!-- Iconic 3D Royal Quoridor Pawn on Board -->
        <g transform="translate(51, 35)">
          <ellipse cx="15" cy="37" rx="11" ry="3.5" fill="url(#qPawnGold)" stroke="#78350f" stroke-width="0.8" />
          <path d="M8,36 C10,24 11,18 12,16 L18,16 C19,18 20,24 22,36 Z" fill="url(#qPawnGold)" />
          <ellipse cx="15" cy="16" rx="5.5" ry="2.2" fill="url(#qPawnGold)" stroke="#d97706" stroke-width="0.6" />
          <circle cx="15" cy="8.5" r="7" fill="url(#qPawnGold)" stroke="#fbbf24" stroke-width="0.8" />
          <circle cx="13" cy="6.5" r="2" fill="#ffffff" opacity="0.75" />
        </g>
      </svg>
    `;
  },

  /* Dedicated Snakes & Ladders 3D Logo (Board + Snake + Ladder + Dice) */
  snakesCardLogoSVG(size = 46) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="snBoardBorder" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#047857" />
            <stop offset="100%" stop-color="#064e3b" />
          </linearGradient>
          <linearGradient id="snCellA" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a" />
            <stop offset="100%" stop-color="#facc15" />
          </linearGradient>
          <linearGradient id="snCellB" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38bdf8" />
            <stop offset="100%" stop-color="#0284c7" />
          </linearGradient>
          <linearGradient id="snCellC" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f87171" />
            <stop offset="100%" stop-color="#dc2626" />
          </linearGradient>
          <linearGradient id="snLadderWood" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#fef3c7" />
            <stop offset="50%" stop-color="#d97706" />
            <stop offset="100%" stop-color="#78350f" />
          </linearGradient>
          <linearGradient id="snSnakeSkin" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#86efac" />
            <stop offset="50%" stop-color="#22c55e" />
            <stop offset="100%" stop-color="#14532d" />
          </linearGradient>
          <linearGradient id="snDiceWhite" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="70%" stop-color="#f1f5f9" />
            <stop offset="100%" stop-color="#cbd5e1" />
          </linearGradient>
        </defs>
        <!-- Board Base -->
        <rect x="5" y="5" width="90" height="90" rx="16" fill="url(#snBoardBorder)" stroke="#10b981" stroke-width="2.5" />
        <!-- Checkered Tile Pattern -->
        <g transform="translate(12, 12)" opacity="0.9">
          <rect x="0" y="0" width="19" height="19" rx="3" fill="url(#snCellA)" />
          <rect x="19" y="0" width="19" height="19" rx="3" fill="url(#snCellB)" />
          <rect x="38" y="0" width="19" height="19" rx="3" fill="url(#snCellC)" />
          <rect x="57" y="0" width="19" height="19" rx="3" fill="url(#snCellA)" />

          <rect x="0" y="19" width="19" height="19" rx="3" fill="url(#snCellB)" />
          <rect x="19" y="19" width="19" height="19" rx="3" fill="url(#snCellC)" />
          <rect x="38" y="19" width="19" height="19" rx="3" fill="url(#snCellA)" />
          <rect x="57" y="19" width="19" height="19" rx="3" fill="url(#snCellB)" />

          <rect x="0" y="38" width="19" height="19" rx="3" fill="url(#snCellC)" />
          <rect x="19" y="38" width="19" height="19" rx="3" fill="url(#snCellA)" />
          <rect x="38" y="38" width="19" height="19" rx="3" fill="url(#snCellB)" />
          <rect x="57" y="38" width="19" height="19" rx="3" fill="url(#snCellC)" />

          <rect x="0" y="57" width="19" height="19" rx="3" fill="url(#snCellA)" />
          <rect x="19" y="57" width="19" height="19" rx="3" fill="url(#snCellB)" />
          <rect x="38" y="57" width="19" height="19" rx="3" fill="url(#snCellC)" />
          <rect x="57" y="57" width="19" height="19" rx="3" fill="url(#snCellA)" />
        </g>
        <!-- 3D Wooden Ladder -->
        <g transform="translate(16, 10) rotate(16)">
          <line x1="6" y1="4" x2="6" y2="74" stroke="url(#snLadderWood)" stroke-width="3.5" stroke-linecap="round" />
          <line x1="22" y1="4" x2="22" y2="74" stroke="url(#snLadderWood)" stroke-width="3.5" stroke-linecap="round" />
          <line x1="6" y1="15" x2="22" y2="15" stroke="url(#snLadderWood)" stroke-width="2.5" />
          <line x1="6" y1="28" x2="22" y2="28" stroke="url(#snLadderWood)" stroke-width="2.5" />
          <line x1="6" y1="41" x2="22" y2="41" stroke="url(#snLadderWood)" stroke-width="2.5" />
          <line x1="6" y1="54" x2="22" y2="54" stroke="url(#snLadderWood)" stroke-width="2.5" />
          <line x1="6" y1="67" x2="22" y2="67" stroke="url(#snLadderWood)" stroke-width="2.5" />
        </g>
        <!-- 3D Winding Snake -->
        <path d="M 74 16 C 60 22 45 18 47 36 C 49 52 82 46 76 66 C 70 82 48 80 40 82"
              fill="none" stroke="url(#snSnakeSkin)" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" />
        <!-- Snake Head & Eyes -->
        <circle cx="75" cy="16" r="6" fill="#22c55e" stroke="#14532d" stroke-width="1.2" />
        <circle cx="76.5" cy="14.5" r="2" fill="#ef4444" />
        <circle cx="77" cy="14" r="0.8" fill="#ffffff" />
        <!-- 3D Gaming Dice (حجر النرد) -->
        <g transform="translate(56, 54)">
          <rect x="0" y="0" width="28" height="28" rx="6" fill="url(#snDiceWhite)" stroke="#94a3b8" stroke-width="1" />
          <circle cx="8" cy="8" r="2.5" fill="#dc2626" />
          <circle cx="20" cy="20" r="2.5" fill="#dc2626" />
          <circle cx="14" cy="14" r="2.7" fill="#dc2626" />
          <circle cx="8" cy="20" r="2.5" fill="#1e293b" />
          <circle cx="20" cy="8" r="2.5" fill="#1e293b" />
        </g>
      </svg>
    `;
  },

  /* Dedicated Carrom Board Logo */
  carromCardLogoSVG(size = 46) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="crWood" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#b45309" />
            <stop offset="100%" stop-color="#78350f" />
          </linearGradient>
          <linearGradient id="crBed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef3c7" />
            <stop offset="100%" stop-color="#fde68a" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="88" height="88" rx="14" fill="url(#crWood)" stroke="#d97706" stroke-width="1.8" />
        <rect x="14" y="14" width="72" height="72" rx="8" fill="url(#crBed)" />
        <circle cx="20" cy="20" r="5" fill="#18181b" />
        <circle cx="80" cy="20" r="5" fill="#18181b" />
        <circle cx="20" cy="80" r="5" fill="#18181b" />
        <circle cx="80" cy="80" r="5" fill="#18181b" />
        <circle cx="50" cy="50" r="14" fill="none" stroke="#dc2626" stroke-width="1.5" />
        <circle cx="50" cy="50" r="8" fill="none" stroke="#2563eb" stroke-width="1" />
        <circle cx="50" cy="50" r="4.5" fill="#dc2626" stroke="#991b1b" stroke-width="0.8" />
        <circle cx="44" cy="46" r="3.5" fill="#ffffff" stroke="#9ca3af" stroke-width="0.6" />
        <circle cx="56" cy="54" r="3.5" fill="#18181b" stroke="#374151" stroke-width="0.6" />
        <circle cx="50" cy="74" r="6.5" fill="#f59e0b" stroke="#b45309" stroke-width="1.2" filter="drop-shadow(0 2px 3px rgba(0,0,0,0.4))" />
      </svg>
    `;
  },


  /* Dedicated Ludo Board Logo */
  ludoCardLogoSVG(size = 46) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="luBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e293b" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
          <linearGradient id="luRed" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f87171" />
            <stop offset="100%" stop-color="#dc2626" />
          </linearGradient>
          <linearGradient id="luGreen" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#4ade80" />
            <stop offset="100%" stop-color="#16a34a" />
          </linearGradient>
          <linearGradient id="luYellow" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fde047" />
            <stop offset="100%" stop-color="#ca8a04" />
          </linearGradient>
          <linearGradient id="luBlue" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#60a5fa" />
            <stop offset="100%" stop-color="#2563eb" />
          </linearGradient>
          <linearGradient id="luDie" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="100%" stop-color="#cbd5e1" />
          </linearGradient>
        </defs>
        <!-- Outer Board Base -->
        <rect x="6" y="6" width="88" height="88" rx="14" fill="url(#luBg)" stroke="#475569" stroke-width="2" />
        <!-- 4 Quadrants -->
        <!-- Red (Top-Left) -->
        <rect x="12" y="12" width="34" height="34" rx="8" fill="url(#luRed)" stroke="#b91c1c" stroke-width="1.2" />
        <circle cx="23" cy="23" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="35" cy="23" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="23" cy="35" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="35" cy="35" r="3.5" fill="#fff" opacity="0.9" />
        <!-- Green (Top-Right) -->
        <rect x="54" y="12" width="34" height="34" rx="8" fill="url(#luGreen)" stroke="#15803d" stroke-width="1.2" />
        <circle cx="65" cy="23" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="77" cy="23" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="65" cy="35" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="77" cy="35" r="3.5" fill="#fff" opacity="0.9" />
        <!-- Blue (Bottom-Left) -->
        <rect x="12" y="54" width="34" height="34" rx="8" fill="url(#luBlue)" stroke="#1d4ed8" stroke-width="1.2" />
        <circle cx="23" cy="65" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="35" cy="65" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="23" cy="77" r="3.5" fill="#fff" opacity="0.9" />
        <circle cx="35" cy="77" r="3.5" fill="#fff" opacity="0.9" />
        <!-- Yellow (Bottom-Right) -->
        <rect x="54" y="54" width="34" height="34" rx="8" fill="url(#luYellow)" stroke="#a16207" stroke-width="1.2" />
        <circle cx="65" cy="65" r="3.5" fill="#0f172a" opacity="0.8" />
        <circle cx="77" cy="65" r="3.5" fill="#0f172a" opacity="0.8" />
        <circle cx="65" cy="77" r="3.5" fill="#0f172a" opacity="0.8" />
        <circle cx="77" cy="77" r="3.5" fill="#0f172a" opacity="0.8" />
        <!-- Center 3D Die -->
        <g transform="translate(39, 39)" filter="drop-shadow(0 3px 6px rgba(0,0,0,0.7))">
          <rect x="0" y="0" width="22" height="22" rx="5" fill="url(#luDie)" stroke="#94a3b8" stroke-width="1" />
          <circle cx="6" cy="6" r="2" fill="#ef4444" />
          <circle cx="16" cy="16" r="2" fill="#ef4444" />
          <circle cx="11" cy="11" r="2.2" fill="#ef4444" />
        </g>
      </svg>
    `;
  },

  /* Dedicated Luxury 3D Chess Logo (Grand Imperial Golden King) */
  chessCardLogoSVG(size = 46) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100">
        <defs>
          <radialGradient id="chBaseGlow" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#1e1b4b" />
            <stop offset="50%" stop-color="#0f172a" />
            <stop offset="100%" stop-color="#020617" />
          </radialGradient>
          <linearGradient id="chGoldRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a" />
            <stop offset="35%" stop-color="#f59e0b" />
            <stop offset="75%" stop-color="#b45309" />
            <stop offset="100%" stop-color="#78350f" />
          </linearGradient>
          <linearGradient id="chKingBody" x1="0.2" y1="0.1" x2="0.8" y2="0.9">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="15%" stop-color="#fef08a" />
            <stop offset="45%" stop-color="#f59e0b" />
            <stop offset="80%" stop-color="#b45309" />
            <stop offset="100%" stop-color="#451a03" />
          </linearGradient>
          <radialGradient id="chAura" cx="50%" cy="35%" r="55%">
            <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.55" />
            <stop offset="60%" stop-color="#d97706" stop-opacity="0.18" />
            <stop offset="100%" stop-color="#000000" stop-opacity="0" />
          </radialGradient>
          <filter id="chKingShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="4" flood-color="#000000" flood-opacity="0.75" />
          </filter>
        </defs>

        <!-- Luxury Shield Medallion Background -->
        <rect x="5" y="5" width="90" height="90" rx="20" fill="url(#chBaseGlow)" stroke="url(#chGoldRim)" stroke-width="2.5" />
        <circle cx="50" cy="40" r="38" fill="url(#chAura)" />

        <!-- Checkered Royal Floor Grid Reflection -->
        <g opacity="0.20">
          <path d="M 20 80 L 35 80 L 33 87 L 18 87 Z" fill="#ffffff" />
          <path d="M 35 80 L 50 80 L 48 87 L 33 87 Z" fill="#64748b" />
          <path d="M 50 80 L 65 80 L 63 87 L 48 87 Z" fill="#ffffff" />
          <path d="M 65 80 L 80 80 L 78 87 L 63 87 Z" fill="#64748b" />
        </g>

        <!-- Grand 3D Imperial Golden King -->
        <g filter="url(#chKingShadow)">
          <!-- Tier 1 Heavy Base -->
          <path d="M 22 86 L 78 86 C 77 82 73 80 68 80 L 32 80 C 27 80 23 82 22 86 Z" fill="url(#chGoldRim)" stroke="#451a03" stroke-width="1" />
          <!-- Tier 2 Base Bevel Ring -->
          <rect x="27" y="76" width="46" height="4.5" rx="2" fill="url(#chGoldRim)" stroke="#451a03" stroke-width="0.8" />
          
          <!-- Flared Imperial Ermine Mantle -->
          <path d="M 30 76 L 70 76 C 68 64 64 54 58 46 L 42 46 C 36 54 32 64 30 76 Z" fill="url(#chKingBody)" stroke="#451a03" stroke-width="1.2" />

          <!-- Golden Jeweled Collar Ring -->
          <rect x="38" y="44" width="24" height="4" rx="2" fill="url(#chGoldRim)" stroke="#451a03" stroke-width="0.8" />
          <circle cx="43" cy="46" r="1.2" fill="#ef4444" />
          <circle cx="50" cy="46" r="1.4" fill="#38bdf8" />
          <circle cx="57" cy="46" r="1.2" fill="#ef4444" />

          <!-- Imperial Crown Dome with Velvet Arch -->
          <path d="M 36 44 C 36 28 64 28 64 44 Z" fill="url(#chKingBody)" stroke="#451a03" stroke-width="1.2" />

          <!-- 3D Arched Crown Ribs -->
          <path d="M 50 28 L 50 44" stroke="url(#chGoldRim)" stroke-width="2" stroke-linecap="round" />
          <path d="M 43 31 C 41 35 40 40 40 44" stroke="url(#chGoldRim)" stroke-width="1.8" fill="none" />
          <path d="M 57 31 C 59 35 60 40 60 44" stroke="url(#chGoldRim)" stroke-width="1.8" fill="none" />

          <!-- Sovereign Golden Cross Finial with Sparkling Ruby -->
          <g transform="translate(50, 20)">
            <rect x="-2" y="-10" width="4" height="18" rx="1.5" fill="url(#chGoldRim)" stroke="#451a03" stroke-width="0.8" />
            <rect x="-7" y="-5" width="14" height="4" rx="1.5" fill="url(#chGoldRim)" stroke="#451a03" stroke-width="0.8" />
            <circle cx="0" cy="-3" r="2.2" fill="#ef4444" stroke="#fef08a" stroke-width="0.8" />
            <circle cx="-0.6" cy="-3.6" r="0.8" fill="#ffffff" />
          </g>
        </g>

        <!-- Star Sparkles on Cross & Crown -->
        <g transform="translate(50, 10)">
          <path d="M 0 -4 L 0 4 M -4 0 L 4 0" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" />
          <circle cx="0" cy="0" r="1" fill="#ffffff" />
        </g>
        <g transform="translate(64, 28)">
          <path d="M 0 -3 L 0 3 M -3 0 L 3 0" stroke="#fef08a" stroke-width="1.2" stroke-linecap="round" />
        </g>
      </svg>
    `;
  },


  /* Dedicated Luxury 3D Dama Logo (Two Pieces on Dama Board - حجرين على ملعب الداما) */
  damaCardLogoSVG(size = 46) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100">
        <defs>
          <radialGradient id="dmBaseGlow" cx="50%" cy="40%" r="60%">
            <stop offset="0%" stop-color="#1e1b4b" />
            <stop offset="50%" stop-color="#0f172a" />
            <stop offset="100%" stop-color="#020617" />
          </radialGradient>
          <linearGradient id="dmGoldRim" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#fef08a" />
            <stop offset="35%" stop-color="#f59e0b" />
            <stop offset="75%" stop-color="#b45309" />
            <stop offset="100%" stop-color="#78350f" />
          </linearGradient>
          <linearGradient id="dmWoodDark" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#5c2a10" />
            <stop offset="50%" stop-color="#3d1a08" />
            <stop offset="100%" stop-color="#1c0a00" />
          </linearGradient>
          <linearGradient id="dmWoodLight" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#ffffff" />
            <stop offset="50%" stop-color="#f5ede0" />
            <stop offset="100%" stop-color="#cbd5e1" />
          </linearGradient>
          <filter id="dmDropShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="4" stdDeviation="3.5" flood-color="#000000" flood-opacity="0.8" />
          </filter>
        </defs>

        <!-- Luxury Shield Medallion Background -->
        <rect x="5" y="5" width="90" height="90" rx="20" fill="url(#dmBaseGlow)" stroke="url(#dmGoldRim)" stroke-width="2.5" />

        <!-- Checkered Dama Board in Perspective (ملعب الداما) -->
        <g transform="translate(14, 46)" opacity="0.95">
          <!-- Board Wood Bezel -->
          <polygon points="0,32 72,32 62,8 10,8" fill="#2d1508" stroke="url(#dmGoldRim)" stroke-width="1.2" />
          <!-- Row 1 -->
          <polygon points="10,8 23,8 20,16 6,16" fill="#f8fafc" />
          <polygon points="23,8 36,8 34,16 20,16" fill="#334155" />
          <polygon points="36,8 49,8 48,16 34,16" fill="#f8fafc" />
          <polygon points="49,8 62,8 62,16 48,16" fill="#334155" />
          <!-- Row 2 -->
          <polygon points="6,16 20,16 16,24 2,24" fill="#334155" />
          <polygon points="20,16 34,16 31,24 16,24" fill="#f8fafc" />
          <polygon points="34,16 48,16 46,24 31,24" fill="#334155" />
          <polygon points="48,16 62,16 61,24 46,24" fill="#f8fafc" />
          <!-- Row 3 -->
          <polygon points="2,24 16,24 12,32 0,32" fill="#f8fafc" />
          <polygon points="16,24 31,24 28,32 12,32" fill="#334155" />
          <polygon points="31,24 46,24 44,32 28,32" fill="#f8fafc" />
          <polygon points="46,24 61,24 60,32 44,32" fill="#334155" />
        </g>

        <!-- Two 3D Checkers Pieces on Board (حجرين على ملعب الداما) -->
        <g filter="url(#dmDropShadow)">
          <!-- 1. Dark Wooden Piece (Left) -->
          <g transform="translate(35, 48)">
            <!-- 3D Cylinder thickness -->
            <ellipse cx="0" cy="5" rx="15" ry="9" fill="#1c0a00" stroke="#000" stroke-width="0.8" />
            <!-- Top Disc face -->
            <ellipse cx="0" cy="0" rx="15" ry="9" fill="url(#dmWoodDark)" stroke="#f59e0b" stroke-width="1.2" />
            <ellipse cx="0" cy="0" rx="10" ry="6" fill="none" stroke="#f59e0b" stroke-width="1" />
            <ellipse cx="0" cy="0" rx="5" ry="3" fill="#3d1a08" stroke="#f59e0b" stroke-width="0.8" />
            <ellipse cx="-4" cy="-2.5" rx="3.5" ry="1.5" fill="#fef08a" opacity="0.6" />
          </g>

          <!-- 2. Light Wooden Piece (Right, foreground) -->
          <g transform="translate(63, 58)">
            <!-- 3D Cylinder thickness -->
            <ellipse cx="0" cy="5" rx="16" ry="9.5" fill="#94a3b8" stroke="#475569" stroke-width="0.8" />
            <!-- Top Disc face -->
            <ellipse cx="0" cy="0" rx="16" ry="9.5" fill="url(#dmWoodLight)" stroke="#f59e0b" stroke-width="1.4" />
            <ellipse cx="0" cy="0" rx="10.5" ry="6.2" fill="none" stroke="#f59e0b" stroke-width="1" />
            <ellipse cx="0" cy="0" rx="5.5" ry="3.2" fill="#f8fafc" stroke="#f59e0b" stroke-width="0.8" />
            <ellipse cx="-5" cy="-2.8" rx="4" ry="1.8" fill="#ffffff" opacity="0.9" />
          </g>
        </g>

        <!-- Floating Golden Crown on Dark Piece to indicate King Dama -->
        <g transform="translate(35, 34)" filter="url(#dmDropShadow)">
          <path d="M -9 4 L -8 -4 L -3 0 L 0 -8 L 3 0 L 8 -4 L 9 4 Z" fill="url(#dmGoldRim)" stroke="#451a03" stroke-width="0.8" />
          <circle cx="0" cy="-8" r="1.5" fill="#ef4444" />
          <circle cx="-8" cy="-4" r="1.2" fill="#fef08a" />
          <circle cx="8" cy="-4" r="1.2" fill="#fef08a" />
        </g>

        <!-- Star Sparkles -->
        <g transform="translate(70, 22)">
          <path d="M 0 -4 L 0 4 M -4 0 L 4 0" stroke="#ffffff" stroke-width="1.5" stroke-linecap="round" />
          <circle cx="0" cy="0" r="1" fill="#ffffff" />
        </g>
        <g transform="translate(24, 30)">
          <path d="M 0 -3 L 0 3 M -3 0 L 3 0" stroke="#fef08a" stroke-width="1.2" stroke-linecap="round" />
        </g>
      </svg>
    `;
  },

  /* Dedicated Wi-Fi Multiplayer Logo */
  wifiCardLogoSVG(size = 46) {
    return `
      <svg width="${size}" height="${size}" viewBox="0 0 100 100">
        <defs>
          <linearGradient id="wfBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1e1b4b" />
            <stop offset="100%" stop-color="#0f172a" />
          </linearGradient>
          <linearGradient id="wfWave" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#38bdf8" />
            <stop offset="100%" stop-color="#3b82f6" />
          </linearGradient>
          <linearGradient id="wfP1" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#60a5fa" />
            <stop offset="100%" stop-color="#2563eb" />
          </linearGradient>
          <linearGradient id="wfP2" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#f472b6" />
            <stop offset="100%" stop-color="#db2777" />
          </linearGradient>
        </defs>
        <rect x="6" y="6" width="88" height="88" rx="16" fill="url(#wfBg)" stroke="#38bdf8" stroke-width="2" />
        <path d="M26,38 C40,24 60,24 74,38" fill="none" stroke="url(#wfWave)" stroke-width="3.5" stroke-linecap="round" />
        <path d="M34,48 C43,38 57,38 66,48" fill="none" stroke="url(#wfWave)" stroke-width="3" stroke-linecap="round" />
        <circle cx="50" cy="56" r="3.5" fill="#38bdf8" />
        <g transform="translate(24, 58)">
          <circle cx="10" cy="8" r="5" fill="url(#wfP1)" />
          <path d="M2,26 C2,19 6,16 10,16 C14,16 18,19 18,26 Z" fill="url(#wfP1)" />
        </g>
        <g transform="translate(52, 58)">
          <circle cx="14" cy="8" r="5" fill="url(#wfP2)" />
          <path d="M6,26 C6,19 10,16 14,16 C18,16 22,19 22,26 Z" fill="url(#wfP2)" />
        </g>
      </svg>
    `;
  },

  /* 3-in-a-Row Deluxe Home Screen */
  buildHome() {
    document.querySelectorAll('.uno-flying-card, .uno-flying-card-3d, .uno-flying-card-opponent, .uno-drag-ghost, .drag-ghost-card, .flying-tile, [class*="flying"], [class*="drag-ghost"]').forEach(el => el.remove());
    const home = document.getElementById('screen-home');
    if (!home) return;

    const isAr = App.lang === 'ar';
    const currentLvlShort = App.level === 1 ? (isAr ? 'سهل' : 'Easy') :
                            (App.level === 2 ? (isAr ? 'متوسط' : 'Med') :
                            (isAr ? 'خبير' : 'Pro'));

    // Top Brand Navbar (Sleek, Clean, Only Logo + Title)
    const headerHtml = `
      <header class="home-navbar clean-brand-navbar">
        <div class="brand-chip center-brand" id="nav-brand-chip">
          <span class="brand-crown">${App.logoSVG(28)}</span>
          <span class="brand-name">PlayHub</span>
        </div>
      </header>
    `;

    // Bottom Navigation Bar — Strictly Fixed equal 3 buttons (raised well above gesture bar)
    const bottomNavHtml = `
      <nav class="bottom-nav-bar">
        <button class="bottom-nav-item active" id="bnav-home" type="button">
          <span class="bnav-icon">🏠</span>
          <span class="bnav-label">${isAr ? 'الرئيسية' : 'Home'}</span>
        </button>
        <button class="bottom-nav-item" id="bnav-wifi" type="button">
          <span class="bnav-icon">📡</span>
          <span class="bnav-label">${isAr ? 'لعب جماعي' : 'Multiplayer'}</span>
        </button>
        <button class="bottom-nav-item" id="bnav-settings" type="button">
          <span class="bnav-icon">⚙️</span>
          <span class="bnav-label">${isAr ? 'الإعدادات' : 'Settings'}</span>
        </button>
      </nav>
    `;

    // 6 Games in 3-per-row grid
    home.innerHTML = `
      ${headerHtml}

      <main class="home-content-container direct-games-container">
        <div class="deluxe-games-grid-3col">
          <!-- 1. UNO -->
          <div class="deluxe-game-card" data-game="uno">
            <div class="game-card-icon-box">
              <img src="img/uno_icon.jpg" alt="أونو" class="game-card-img" />
            </div>
            <span class="game-card-title">${isAr ? 'أونو' : 'UNO'}</span>
          </div>

          <!-- 2. Dominoes -->
          <div class="deluxe-game-card" data-game="domino">
            <div class="game-card-icon-box">
              <img src="img/domino_icon.jpg" alt="دومينو" class="game-card-img" />
            </div>
            <span class="game-card-title">${isAr ? 'دومينو' : 'Dominoes'}</span>
          </div>

          <!-- 3. Quoridor Pro (كواتس برو) -->
          <div class="deluxe-game-card" data-game="quoridor">
            <div class="game-card-icon-box">
              <img src="img/quoridor_icon.jpg" alt="كواتس برو" class="game-card-img" />
            </div>
            <span class="game-card-title">${isAr ? 'كواتس برو' : 'Quoridor Pro'}</span>
          </div>

          <!-- 4. Snakes & Ladders (ثعبان وسلم) -->
          <div class="deluxe-game-card" data-game="snakes">
            <div class="game-card-icon-box">
              <img src="img/snakes_icon.jpg" alt="ثعبان وسلم" class="game-card-img" />
            </div>
            <span class="game-card-title">${isAr ? 'ثعبان وسلم' : 'Snakes & Ladders'}</span>
          </div>

          <!-- 5. Carrom Pro -->
          <div class="deluxe-game-card" data-game="carrom">
            <div class="game-card-icon-box">
              <img src="img/carrom_icon.jpg" alt="كيرم" class="game-card-img" />
            </div>
            <span class="game-card-title">${isAr ? 'كيرم' : 'Carrom'}</span>
          </div>

          <!-- 6. Ludo -->
          <div class="deluxe-game-card" data-game="ludo">
            <div class="game-card-icon-box">
              <img src="img/ludo_icon.jpg" alt="لودو" class="game-card-img" />
            </div>
            <span class="game-card-title">${isAr ? 'لودو' : 'Ludo'}</span>
          </div>

          <!-- 7. Chess Pro -->
          <div class="deluxe-game-card" data-game="chess">
            <div class="game-card-icon-box">
              <img src="img/chess_icon.jpg" alt="شطرنج" class="game-card-img" />
            </div>
            <span class="game-card-title">${isAr ? 'شطرنج' : 'Chess'}</span>
          </div>

          <!-- 8. Dama Pro (الداما الملكية) -->
          <div class="deluxe-game-card" data-game="dama">
            <div class="game-card-icon-box">
              <img src="img/dama_icon.jpg" alt="داما" class="game-card-img" />
            </div>
            <span class="game-card-title">${isAr ? 'داما' : 'Dama'}</span>
          </div>

          <!-- 9. Suggestion & Contact Developer Card (اقتراحات وتواصل مع المطور) -->
          <div class="deluxe-game-card suggest-dev-card" id="card-suggest-dev" data-game="suggest">
            <div class="game-card-icon-box" style="background:radial-gradient(circle at 35% 35%, #0284c7 0%, #0369a1 40%, #082f49 100%);">
              <div class="game-card-vector-wrap">
                <svg width="42" height="42" viewBox="0 0 100 100">
                  <defs>
                    <linearGradient id="sugGoldGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stop-color="#fef08a" />
                      <stop offset="50%" stop-color="#f59e0b" />
                      <stop offset="100%" stop-color="#b45309" />
                    </linearGradient>
                  </defs>
                  <circle cx="50" cy="50" r="44" fill="none" stroke="url(#sugGoldGrad)" stroke-width="3" />
                  <!-- Idea Lightbulb -->
                  <path d="M 50 20 C 37 20 31 29 31 39 C 31 47 37 53 40 59 L 40 68 L 60 68 L 60 59 C 63 53 69 47 69 39 C 69 29 63 20 50 20 Z" fill="#fef08a" />
                  <rect x="42" y="70" width="16" height="4" rx="2" fill="#e2e8f0" />
                  <rect x="44" y="76" width="12" height="3" rx="1.5" fill="#94a3b8" />
                  <circle cx="50" cy="38" r="4.5" fill="#ffffff" />
                  <!-- Sparkles -->
                  <path d="M 23 26 L 27 30 M 77 26 L 73 30 M 50 12 L 50 16" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" />
                </svg>
              </div>
            </div>
            <span class="game-card-title">${isAr ? 'اقتراحات' : 'Feedback'}</span>
          </div>

        </div>
      </main>

      ${bottomNavHtml}

      <!-- AI Difficulty Modal Overlay -->
      <div id="ai-picker-modal">
        <div class="confirm-card ai-picker-card">
          <div class="settings-modal-header">
            <div class="settings-modal-title">
              <span class="icon">🤖</span>
              <span>${isAr ? 'اختر مستوى ذكاء مجيب' : 'Select AI Difficulty'}</span>
            </div>
            <button class="settings-modal-close" id="btn-close-ai-picker" type="button" aria-label="Close">✕</button>
          </div>
          <div class="ai-levels-list">
            <button class="ai-opt-btn ${App.level === 1 ? 'selected' : ''}" data-lvl="1" type="button">
              <span class="lvl-icon">🌱</span>
              <div class="lvl-info">
                <span class="lvl-title">${isAr ? 'سهل (مبتدئ)' : 'Easy (Beginner)'}</span>
                <span class="lvl-desc">${isAr ? 'حركات مرنة ومسلية لتعلم اللعبة' : 'Relaxed gameplay for learning'}</span>
              </div>
            </button>
            <button class="ai-opt-btn ${App.level === 2 ? 'selected' : ''}" data-lvl="2" type="button">
              <span class="lvl-icon">⚔️</span>
              <div class="lvl-info">
                <span class="lvl-title">${isAr ? 'متوسط (تحدي)' : 'Medium (Challenger)'}</span>
                <span class="lvl-desc">${isAr ? 'تكتيكات متوازنة وبناء جدران دفاعية' : 'Balanced tactics & smart defenses'}</span>
              </div>
            </button>
            <button class="ai-opt-btn ${App.level === 3 ? 'selected' : ''}" data-lvl="3" type="button">
              <span class="lvl-icon">👑</span>
              <div class="lvl-info">
                <span class="lvl-title">${isAr ? 'محترف مجيب (خبير)' : 'Pro Mujib (Master)'}</span>
                <span class="lvl-desc">${isAr ? 'أعلى درجات الذكاء والحصار المتقن' : 'Deep calculation & master traps'}</span>
              </div>
            </button>
          </div>
        </div>
      </div>
    `;

    // Instant Fast Game Launcher
    const launchGameById = (g) => {
      Snd.click();
      if (g === 'uno') {
        if (typeof Uno !== 'undefined') Uno.launch({ mode: 'ai', np: 2, level: App.level });
      } else if (g === 'domino') {
        if (typeof Domino !== 'undefined') Domino.launch({ mode: 'ai', np: 2, level: App.level });
      } else if (g === 'quoridor') {
        App.openQuoridorSetup();
      } else if (g === 'snakes') {
        if (typeof SL !== 'undefined') SL.launch();
        else if (typeof Snakes !== 'undefined') Snakes.launch();
      } else if (g === 'wifi') {
        if (typeof WiFi !== 'undefined') WiFi.openLobby();
      } else if (g === 'carrom') {
        if (typeof Carrom !== 'undefined') Carrom.openSetup();
      } else if (g === 'ludo') {
        if (typeof Ludo !== 'undefined') Ludo.openSetup();
      } else if (g === 'chess') {
        if (typeof ChessGame !== 'undefined') ChessGame.openSetup();
      } else if (g === 'dama') {
        if (typeof DamaGame !== 'undefined') DamaGame.openSetup();
      }
    };

    home.querySelectorAll('.deluxe-game-card').forEach(card => {
      const g = card.dataset.game;
      let lastTapTime = 0;
      card.onclick = (e) => {
        if (e) { e.preventDefault(); e.stopPropagation(); }
        const now = Date.now();
        if (now - lastTapTime < 400) return; // Prevent double-trigger
        lastTapTime = now;

        if (g === 'suggest') {
          if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
          App.openDeveloperContactModal();
        } else {
          launchGameById(g);
        }
      };
    });

    // Bottom Navigation Handlers
    home.querySelector('#bnav-home').onclick = (e) => {
      e.stopPropagation();
      Snd.click();
      App.buildHome();
    };

    const bnavWifi = home.querySelector('#bnav-wifi');
    if (bnavWifi) {
      bnavWifi.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        if (typeof WiFi !== 'undefined') WiFi.openLobby();
      };
    }

    // Open & Close AI Difficulty Modal
    const openAiPicker = (e) => {
      if (e) e.stopPropagation();
      Snd.click();
      const modal = document.getElementById('ai-picker-modal');
      if (modal) modal.classList.add('show');
    };

    const closeAiPicker = (e) => {
      if (e) e.stopPropagation();
      Snd.click();
      const modal = document.getElementById('ai-picker-modal');
      if (modal) modal.classList.remove('show');
    };

    const btnCloseAi = home.querySelector('#btn-close-ai-picker');
    if (btnCloseAi) {
      btnCloseAi.onclick = closeAiPicker;
    }

    const aiModal = home.querySelector('#ai-picker-modal');
    if (aiModal) {
      aiModal.onclick = (e) => {
        if (e.target === aiModal) closeAiPicker(e);
      };
    }

    home.querySelectorAll('.ai-opt-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        App.level = +btn.dataset.lvl;
        localStorage.setItem('qp_level', App.level);
        closeAiPicker();
        App.buildHome();
      };
    });

    home.querySelector('#bnav-settings').onclick = (e) => {
      e.stopPropagation();
      Snd.click();
      App.showSettings();
    };
  },

  /* Deluxe Settings Modal — Strictly Language, Board Style & Stats (No Audio Here) */
  showSettings() {
    let ov = document.getElementById('settings-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'settings-overlay';
      document.body.appendChild(ov);
    }

    const isAr = App.lang === 'ar';
    const profiles = App.getPlayerProfiles();

    ov.innerHTML = `
      <div class="confirm-card settings-modal-card">
        <div class="settings-modal-header">
          <div class="settings-modal-title">
            <span class="icon">⚙️</span>
            <span>${isAr ? 'الإعدادات العامة' : 'Settings'}</span>
          </div>
          <button class="settings-modal-close" id="btn-close-settings" type="button" aria-label="Close">✕</button>
        </div>

        <div class="settings-modal-body">
          <!-- 1. AI Difficulty: مستوى ذكاء مجيب -->
          <div class="settings-group">
            <div class="settings-group-label">🤖 ${isAr ? 'مستوى ذكاء مجيب' : 'Mujib AI Difficulty'}</div>
            <div class="segmented-control" id="modal-ai-diff-row">
              <button data-level="1" class="${(App.level || 2) === 1 ? 'on' : ''}" type="button">${isAr ? 'سهل' : 'Easy'}</button>
              <button data-level="2" class="${(App.level || 2) === 2 ? 'on' : ''}" type="button">${isAr ? 'متوسط' : 'Medium'}</button>
              <button data-level="3" class="${(App.level || 2) === 3 ? 'on' : ''}" type="button">${isAr ? 'محترف' : 'Pro'}</button>
            </div>
          </div>

          <!-- 2. Language Selection -->
          <div class="settings-group">
            <div class="settings-group-label">🌐 ${isAr ? 'لغة التطبيق' : 'App Language'}</div>
            <div class="segmented-control" id="modal-lang-row">
              <button data-lang="ar" class="${isAr ? 'on' : ''}" type="button">العربية 🇸🇦</button>
              <button data-lang="en" class="${!isAr ? 'on' : ''}" type="button">English 🇺🇸</button>
            </div>
          </div>

          <!-- 3. Quoridor Board Theme -->
          <div class="settings-group">
            <div class="settings-group-label">🎨 ${isAr ? 'شكل لوح كواتس برو' : 'Quoridor Board Style'}</div>
            <div class="segmented-control" id="modal-board-row">
              <button data-theme="walnut" class="${App.boardTheme === 'walnut' ? 'on' : ''}" type="button">${isAr ? 'خشب الجوز' : 'Walnut Wood'}</button>
              <button data-theme="emerald" class="${App.boardTheme === 'emerald' ? 'on' : ''}" type="button">${isAr ? 'الزمرد الملكي' : 'Royal Emerald'}</button>
              <button data-theme="obsidian" class="${App.boardTheme === 'obsidian' ? 'on' : ''}" type="button">${isAr ? 'الزجاج البركاني' : 'Obsidian Dark'}</button>
            </div>
          </div>

          <!-- 4. Unified Local Player Profiles (للألعاب الجماعية) -->
          <div class="settings-group">
            <div class="settings-group-label">👥 ${isAr ? 'أسماء وأشكال اللاعبين (للألعاب الجماعية)' : 'Player Profiles & Avatars (Local Games)'}</div>
            <div class="settings-profiles-container" id="modal-profiles-container">
              ${profiles.map((p, idx) => `
                <div class="profile-config-row" data-pindex="${idx}">
                  <div class="profile-cfg-header">
                    <span class="profile-cfg-badge">${isAr ? `اللاعب ${idx + 1}` : `Player ${idx + 1}`}</span>
                  </div>
                  <div class="profile-cfg-input-wrap">
                    <input type="text" class="profile-name-field" data-pindex="${idx}" value="${(p.name || '').replace(/"/g, '&quot;')}" maxlength="14" placeholder="${isAr ? `اسم اللاعب ${idx + 1}` : `Player ${idx + 1} Name`}" />
                  </div>
                  <div class="profile-skins-selector" data-pindex="${idx}">
                    ${App.SKINS_ALL.map(sk => `
                      <button type="button" class="cfg-skin-btn ${p.skin === sk[0] ? 'active' : ''}" data-skin="${sk[0]}" title="${sk[0]}">${sk[1]}</button>
                    `).join('')}
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
          
        </div>
      </div>
    `;

    ov.classList.add('show');

    // Close Handler
    const closeSettingsModal = (e) => {
      if (e) e.stopPropagation();
      Snd.click();
      ov.classList.remove('show');
    };

    const closeBtn = ov.querySelector('#btn-close-settings');
    if (closeBtn) {
      closeBtn.onclick = closeSettingsModal;
    }
    ov.onclick = (e) => {
      if (e.target === ov) {
        closeSettingsModal(e);
      }
    };

    // AI Difficulty Handler
    ov.querySelectorAll('#modal-ai-diff-row button').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        const lvl = parseInt(btn.dataset.level, 10);
        App.level = lvl;
        try { localStorage.setItem('quoridor_level', lvl); } catch (e) {}
        App.showSettings();
      };
    });

    // Instant Fast Language Switching
    ov.querySelectorAll('#modal-lang-row button').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        const l = btn.dataset.lang;
        App.setLang(l);
        App.showSettings(); // Re-render modal in new language
      };
    });

    // Board Theme
    ov.querySelectorAll('#modal-board-row button').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        App.boardTheme = btn.dataset.theme;
        document.body.dataset.boardTheme = App.boardTheme;
        localStorage.setItem('qp_theme', App.boardTheme);
        ov.querySelectorAll('#modal-board-row button').forEach(b => b.classList.remove('on'));
        btn.classList.add('on');
      };
    });

    // Player Profiles Handlers
    const profileInputs = ov.querySelectorAll('.profile-name-field');
    const updateProfiles = () => {
      const profs = App.getPlayerProfiles();
      profileInputs.forEach(inp => {
        const idx = parseInt(inp.dataset.pindex, 10);
        if (profs[idx]) {
          profs[idx].name = inp.value.trim() || (isAr ? `اللاعب ${idx + 1}` : `Player ${idx + 1}`);
        }
      });
      ov.querySelectorAll('.profile-skins-selector').forEach(sel => {
        const idx = parseInt(sel.dataset.pindex, 10);
        const active = sel.querySelector('.cfg-skin-btn.active');
        if (profs[idx] && active) {
          profs[idx].skin = active.dataset.skin;
        }
      });
      App.savePlayerProfiles(profs);
    };

    profileInputs.forEach(inp => {
      inp.oninput = updateProfiles;
      inp.onchange = updateProfiles;
    });

    ov.querySelectorAll('.cfg-skin-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        const parent = btn.closest('.profile-skins-selector');
        if (parent) {
          parent.querySelectorAll('.cfg-skin-btn').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          updateProfiles();
        }
      };
    });

    // Stats
    const statsBtn = ov.querySelector('#modal-btn-stats');
    if (statsBtn) {
      statsBtn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        closeSettingsModal(e);
        App.showStats();
      };
    }
  },


  openQuoridorSetup() {
    let ov = document.getElementById('quoridor-setup-modal');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'quoridor-setup-modal';
      document.body.appendChild(ov);
    }
    const isAr = App.lang === 'ar';
    let chosenMode = App.mode || 'ai';
    if (chosenMode !== 'ai' && chosenMode !== 'local') chosenMode = 'ai';
    let chosenNp = App.np || 2;
    if (chosenNp !== 2 && chosenNp !== 3 && chosenNp !== 4) chosenNp = 2;
    let chosenWinRule = App.winRule || App.rule || 'classic';
    if (chosenWinRule !== 'classic' && chosenWinRule !== 'center') chosenWinRule = 'classic';
    let chosenSkin = App.skin || localStorage.getItem('qp_skin') || 'classic';

    const skinLabelsAr = { classic: 'كلاسيكي', robot: 'روبوت', ghost: 'شبح', crystal: 'كريستال', fire: 'ناري', king: 'ملك', wolf: 'ذئب', ninja: 'نينجا', dragon: 'تنين' };
    const skinLabelsEn = { classic: 'Classic', robot: 'Robot', ghost: 'Ghost', crystal: 'Crystal', fire: 'Fire', king: 'King', wolf: 'Wolf', ninja: 'Ninja', dragon: 'Dragon' };

    ov.innerHTML = `
      <div class="confirm-card deluxe-setup-card">
        <div class="settings-modal-header setup-header">
          <div class="settings-modal-title setup-title">
            <span class="icon">♟️</span>
            <span>${isAr ? 'كواتس برو' : 'Quoridor Pro'}</span>
          </div>
          <button class="settings-modal-close setup-close" id="qp-setup-close" type="button" aria-label="Close">✕</button>
        </div>

        <!-- 1. Mode -->
        <div class="setup-section">
          <label class="setup-label">🎮 ${isAr ? 'طريقة اللعب' : 'Game Mode'}</label>
          <div class="setup-pills" id="qp-mode-pills">
            <button class="setup-pill ${chosenMode === 'ai' ? 'active' : ''}" data-mode="ai" type="button">🤖 ${isAr ? 'ضد مجيب' : 'vs AI'}</button>
            <button class="setup-pill ${chosenMode === 'local' ? 'active' : ''}" data-mode="local" type="button">👥 ${isAr ? 'جماعي' : 'Group'}</button>
          </div>
        </div>

        <!-- 2. Player Count: 2, 3, or 4 (Hidden in AI mode, strictly 1v1) -->
        <div class="setup-section" id="qp-np-section" style="${chosenMode === 'ai' ? 'display:none;' : ''}">
          <label class="setup-label">👥 ${isAr ? 'عدد اللاعبين' : 'Players'}</label>
          <div class="setup-pills" id="qp-np-pills">
            <button class="setup-pill ${chosenNp === 2 ? 'active' : ''}" data-np="2" type="button">2️⃣ ${isAr ? 'لاعبان' : '2P'}</button>
            <button class="setup-pill ${chosenNp === 3 ? 'active' : ''}" data-np="3" type="button">3️⃣ ${isAr ? '3 لاعبين' : '3P'}</button>
            <button class="setup-pill ${chosenNp === 4 ? 'active' : ''}" data-np="4" type="button">4️⃣ ${isAr ? '4 لاعبين' : '4P'}</button>
          </div>
        </div>

        

        <!-- 3. Pawn Skin Selection -->
        <div class="setup-section" id="qp-skin-section">
          <label class="setup-label">🎭 ${isAr ? 'شكل القطعة' : 'Piece Shape'}</label>
          <div class="setup-pills qp-skin-grid" id="qp-skin-pills" style="display:flex; flex-wrap:wrap; gap:6px;">
            ${App.SKINS_ALL.map(sk => `
              <button class="setup-pill ${chosenSkin === sk[0] ? 'active' : ''}" data-skin="${sk[0]}" type="button" style="padding: 5px 9px; font-size: 13px; display:inline-flex; align-items:center; gap:4px;">
                <span>${sk[1]}</span>
                <span style="font-size:11px;">${isAr ? (skinLabelsAr[sk[0]] || sk[0]) : (skinLabelsEn[sk[0]] || sk[0])}</span>
              </button>
            `).join('')}
          </div>
        </div>

        <div class="setup-actions">
          <button class="setup-start-btn" id="qp-start-btn" type="button">🚀 ${isAr ? 'ابدأ' : 'Start'}</button>
        </div>
      </div>
    `;

    ov.classList.add('show');

    const close = (e) => {
      if (e) e.stopPropagation();
      Snd.click();
      ov.classList.remove('show');
    };
    ov.querySelector('#qp-setup-close').onclick = close;
    ov.onclick = (e) => { if (e.target === ov) close(e); };

    ov.querySelectorAll('#qp-mode-pills .setup-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        ov.querySelectorAll('#qp-mode-pills .setup-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        chosenMode = btn.dataset.mode;
        const npSec = ov.querySelector('#qp-np-section');
        if (npSec) npSec.style.display = (chosenMode === 'ai') ? 'none' : '';
        if (chosenMode === 'ai') chosenNp = 2;
      };
    });

    ov.querySelectorAll('#qp-np-pills .setup-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        ov.querySelectorAll('#qp-np-pills .setup-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        chosenNp = parseInt(btn.dataset.np, 10);
      };
    });

    ov.querySelectorAll('#qp-skin-pills .setup-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        ov.querySelectorAll('#qp-skin-pills .setup-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        chosenSkin = btn.dataset.skin;
        App.skin = chosenSkin;
        try { localStorage.setItem('qp_skin', chosenSkin); } catch (e) {}
      };
    });

    ov.querySelectorAll('#qp-win-pills .setup-pill').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        Snd.click();
        ov.querySelectorAll('#qp-win-pills .setup-pill').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        chosenWinRule = btn.dataset.win;
      };
    });

    ov.querySelector('#qp-start-btn').onclick = (e) => {
      e.stopPropagation();
      Snd.click();
      ov.classList.remove('show');
      App.skin = chosenSkin;
      try { localStorage.setItem('qp_skin', chosenSkin); } catch (e) {}
      App.mode = chosenMode;
      App.np = chosenNp;
      App.rule = chosenWinRule;
      App.winRule = chosenWinRule;
      App.startGame();
    };
  },

  startGame() {
    let sk;
    if (App.mode === 'ai') {
      sk = Array(App.np).fill('classic');
      sk[0] = App.skin || 'classic';
    } else if (App.mode === 'zombie' || App.mode === 'puzzle') {
      sk = [App.skin];
    } else {
      const by = App.skinsBy[App.np];
      sk = (by && by.length === App.np) ? by.slice() : Array(App.np).fill(App.skin || 'classic');
    }
    App.state = Game.newState(App.board, App.winRule || App.rule || 'classic', App.np, sk, { mode: App.mode, hazards: App.hz });
    if (App.hz || App.mode === 'puzzle') Game.genHazards(App.state);   // the labyrinth also throws lava pits into the path
    if (App.mode === 'puzzle') Game.genMaze(App.state);
    App.history = []; App.future = [];
    App.wallMode = false; App.orient = 'h';
    App.hintsLeft = 3; App.busy = false;
    App.gameId = (Number.isFinite(App.gameId) ? App.gameId + 1 : 1);
    if (App.dragChip) { App.dragChip.remove(); App.dragChip = null; }
    switchScreen('game');
    App.buildGameUI();
    /* board keeps its FULL size for every player count — no gutters */
    const bwEl = document.getElementById('board-wrap');
    bwEl.style.paddingLeft = '';
    bwEl.style.paddingRight = '';
    App.applyRotation();
    App.renderAll();
    App.updateHUD();
    if (App.mode === 'zombie') { App.updateVignette(); App.startHeartbeat(); toast(App.t('zombieLaw')); }
    App.afterTurn();
  },
  stopHeartbeat() { if (App.heartTid) { clearInterval(App.heartTid); App.heartTid = null; } },
  startHeartbeat() {
    App.stopHeartbeat();
    const gid = App.gameId;
    App.heartTid = setInterval(() => {
      if (gid !== App.gameId || App.mode !== 'zombie') { App.stopHeartbeat(); return; }
      const s = App.state;
      if (!s || s.winner >= 0) return;
      if (Game.zombieDistance(s) <= 2) Snd.heart();   // it's close — you can feel it
    }, 950);
  },
  updateVignette() {
    const v = document.getElementById('viz');
    if (!v || !App.state) return;
    const d = Game.zombieDistance(App.state);
    const lvl = d <= 1 ? 1 : d === 2 ? 0.75 : d === 3 ? 0.45 : d === 4 ? 0.22 : 0;
    v.style.opacity = lvl;
    v.classList.toggle('pulse', d <= 2);
  },

  buildGameUI() {
    const g = document.getElementById('screen-game');
    const hintBtn = (App.mode === 'ai' || App.mode === 'puzzle') ? '<button class="ctl small" id="btn-hint">💡</button>' : '';
    const freezeBtn = App.mode === 'zombie' ? '<button class="ctl small" id="btn-freeze">🧊</button>' : '';
    g.innerHTML = `
      <div class="hud">
        <button class="ico" id="btn-quit" title="خروج">✕</button>
        <button class="ico" id="btn-qp-sfx" title="الصوت">${!Snd.muted ? "🔊" : "🔇"}</button>
        <button class="ico" id="btn-qp-music" title="الموسيقى">${Snd.musicOn ? "🎵" : "🔇"}</button>
        <div class="turn-badge" id="turn-badge"></div>
        <div class="walls-badge" id="walls-badge"></div>
      </div>
      ${App.blitz ? '<div class="blitz-bar"><div id="blitz-fill"></div></div>' : ''}
      <div class="board-wrap" id="board-wrap">
        <div class="board ${App.flat ? 'flat' : ''}" id="board"></div>
      </div>
      <div class="controls">
        <div class="grp" id="grp-play">
          <button class="ctl" id="btn-move">🚶</button>
          <button class="ctl" id="btn-wall">🧱</button>
          <button class="ctl small" id="btn-orient">⇅</button>
        </div>
        <div class="grp" id="grp-nav">
          <button class="ctl small" id="btn-undo">↩</button>
          <button class="ctl small" id="btn-redo">↪</button>
          ${hintBtn}${freezeBtn}
        </div>
      </div>
      <div class="mode-strip" id="mode-strip"></div>
      ${App.mode === 'zombie' ? '<div id="viz"></div>' : ''}`;
    const qpSfx = g.querySelector('#btn-qp-sfx');
    if (qpSfx) {
      qpSfx.onclick = (e) => {
        e.stopPropagation();
        Snd.setSfx(Snd.muted);
        qpSfx.textContent = !Snd.muted ? '🔊' : '🔇';
      };
    }
    const qpMusic = g.querySelector('#btn-qp-music');
    if (qpMusic) {
      qpMusic.onclick = (e) => {
        e.stopPropagation();
        Snd.setMusic(!Snd.musicOn);
        qpMusic.textContent = Snd.musicOn ? '🎵' : '🔇';
      };
    }
    g.querySelector('#btn-quit').onclick = () => { Snd.click(); App.confirmQuit(); };
    g.querySelector('#btn-move').onclick = () => { App.wallMode = false; App.refreshCtl(); Snd.click(); };
    const btnWall = g.querySelector('#btn-wall');
    // ---- shared drag session: ghost follows the finger; plays at the nearest line ----
    // ---- shared inverse projection (homography from real screen corners) ----
    const snapCell = (u, v) => {
      const N = App.state ? App.state.SIZE : 9, M = N - 2;
      if (App.orient === 'h') {
        return {
          r: Math.min(M, Math.max(0, Math.round(v) - 1)),
          c: Math.min(M, Math.max(0, Math.floor(u)))
        };
      }
      return {
        r: Math.min(M, Math.max(0, Math.floor(v))),
        c: Math.min(M, Math.max(0, Math.round(u) - 1))
      };
    };
    const lineFromPoint = (x, y) => {
      const b = document.getElementById('board');
      if (!b) return null;
      const N = App.state ? App.state.SIZE : 9;
      const g = App.gridFromPoint(x, y);
      if (g) {
        // forgiving edge: a fingertip hair outside the plane still snaps to the border row/col
        const TOL = 0.35;
        if (g.v <= -TOL || g.v >= N + TOL || g.u <= -TOL || g.u >= N + TOL) return null;
        const u = Math.min(N - 0.02, Math.max(0.02, g.u));
        const v = Math.min(N - 0.02, Math.max(0.02, g.v));
        return snapCell(u, v);
      }
      // fallback: linear (before first measurement)
      const bb = b.getBoundingClientRect();
      if (x < bb.left || x > bb.right || y < bb.top || y > bb.bottom) return null;
      return snapCell((x - bb.left) / bb.width * N, (y - bb.top) / bb.height * N);
    };
    const findPos = (x, y) => {
      const pos = lineFromPoint(x, y);
      if (pos) return pos;
      const el = document.elementFromPoint(x, y);
      if (el && el.classList && el.classList.contains('cell')) return { r: +el.dataset.r, c: +el.dataset.c };
      return null;
    };
    /* continuous (pre-snap) inverse projection — for the free-floating settle shadow */
    const lineFromPointCont = (x, y) => {
      const N = App.state ? App.state.SIZE : 9;
      const g = App.gridFromPoint(x, y);
      if (!g) return null;
      const TOL = 0.35;
      if (g.v <= -TOL || g.v >= N + TOL || g.u <= -TOL || g.u >= N + TOL) return null;
      return {
        fx: Math.min(N - 0.02, Math.max(0.02, g.u)),
        fy: Math.min(N - 0.02, Math.max(0.02, g.v))
      };
    };

    const startDrag = (ev, fromBtn) => {
      if (App.dragging) return;   // one session at a time (second finger: ignore)
      if (App.busy || !App.state || App.state.winner >= 0 || !App.isHuman(App.state.turn)) return;
      if (App.state.wallsLeft[App.state.turn] <= 0) {   // out of walls: straight to move mode
        App.wallMode = false; App.refreshCtl(); toast(App.t('noWalls'));
        return;
      }
      ev.preventDefault();
      App.dragging = true; App.dragMoved = false;
      document.body.classList.add('dragging');
      // the wall chip floats 1:1 above the fingertip (outside the 3D plane → exact tracking)
      if (App.dragChip) { App.dragChip.remove(); App.dragChip = null; }
      document.querySelectorAll('.drag-tag').forEach(c => c.remove());
      const chip = document.createElement('div');
      chip.className = 'drag-tag ' + App.orient + ' p' + App.state.turn;
      document.body.appendChild(chip);
      chip._set = (x, y, bad) => {
        chip.classList.toggle('bad', !!bad);
        // the chip is CENTERED on the fingertip: what you SEE is what maps/lands
        chip.style.left = Math.round(x - chip.offsetWidth / 2) + 'px';
        chip.style.top = Math.round(y - chip.offsetHeight / 2) + 'px';
      };
      chip._set(ev.clientX, ev.clientY, false);
      App.dragChip = chip;
      const cleanup = () => {
        window.removeEventListener('pointermove', moveEv);
        window.removeEventListener('pointerup', upEv);
        window.removeEventListener('pointercancel', cancelEv);
        window.removeEventListener('pointermove', touchReset);
        clearInterval(watchdog);
        document.body.classList.remove('dragging');
        App.dragging = false;
        if (App.dragChip) { App.dragChip.remove(); App.dragChip = null; }
        if (App.ghost) { App.ghost.remove(); App.ghost = null; }
      };
      const moveEv = ev => {
        App.dragMoved = true;
        lastEv = Date.now();
        const pos = findPos(ev.clientX, ev.clientY);
        const bad = !pos || !Game.canPlaceWall(App.state, App.orient, pos.r, pos.c, App.state.turn) || App.state.wallsLeft[App.state.turn] <= 0;
        if (App.dragChip) App.dragChip._set(ev.clientX, ev.clientY, bad);
        if (pos) App.onHover(pos.r, pos.c);
        // the gold settle-shadow glues to the fingertip CONTINUOUSLY (1:1 in board
        // space); it snaps into the exact line only on release
        const cont = lineFromPointCont(ev.clientX, ev.clientY);
        if (App.dragging && App.ghost && cont) {
          const gh = App.ghost;
          const N3 = 1000;   // 3-decimal precision for calc strings
          if (App.orient === 'h') {
            gh.style.top = `calc(var(--cs) * ${Math.round(cont.fy * N3) / N3} - var(--wt))`;
            gh.style.left = `calc(var(--cs) * ${Math.round((cont.fx - 1) * N3) / N3})`;
          } else {
            gh.style.left = `calc(var(--cs) * ${Math.round(cont.fx * N3) / N3} - var(--wt))`;
            gh.style.top = `calc(var(--cs) * ${Math.round((cont.fy - 1) * N3) / N3})`;
          }
        }
      };
      // finger can be "stolen" (edge pull / shade) without up/cancel events:
      // inactivity watchdog ends the session and clears the chip
      let lastEv = Date.now();
      const touchReset = () => { lastEv = Date.now(); };
      const watchdog = setInterval(() => { if (Date.now() - lastEv > 3000) cleanup(); }, 800);
      window.addEventListener('pointermove', touchReset, { passive: true });
      const cancelEv = () => cleanup();
      const upEv = ev => {
        cleanup();
        const pos = findPos(ev.clientX, ev.clientY);   // strict: only inside the board
        if (pos) {
          App.tryWall(pos.r, pos.c);
          if (fromBtn) { App.wallMode = false; }   // button-drag: back to move mode
          App.refreshCtl();                         // board-drag: wall mode stays ON for the next one
        } else if (fromBtn && !App.dragMoved) {
          App.wallMode = !App.wasWallOn;
          App.refreshCtl();
          if (App.wallMode) toast(App.t('wallTap'));
        }
      };
      window.addEventListener('pointermove', moveEv);
      window.addEventListener('pointerup', upEv);
      window.addEventListener('pointercancel', cancelEv);
    };
    btnWall.addEventListener('pointerdown', e => {
      if (App.busy || !App.state || App.state.winner >= 0 || !App.isHuman(App.state.turn)) return;
      if (App.state.wallsLeft[App.state.turn] <= 0) { Snd.ensure(); Snd.click(); toast(App.t('noWalls')); return; }
      Snd.ensure(); Snd.click();
      App.wasWallOn = App.wallMode;
      if (!App.wallMode) { App.wallMode = true; App.refreshCtl(); }
      startDrag(e, true);
    });
    // wall mode stays on: drag the finger ANYWHERE on the board to place (no need to hold the icon)
    document.getElementById('board').addEventListener('pointerdown', e => {
      if (!App.wallMode) return;
      startDrag(e, false);
    });
    g.querySelector('#btn-orient').onclick = () => { App.orient = App.orient === 'h' ? 'v' : 'h'; App.refreshCtl(); Snd.click(); };
    g.querySelector('#btn-undo').onclick = () => App.doUndo();
    g.querySelector('#btn-redo').onclick = () => App.doRedo();
    const hintEl = g.querySelector('#btn-hint');
    if (hintEl) hintEl.onclick = () => App.doHint();
    const frzEl = g.querySelector('#btn-freeze');
    if (frzEl) frzEl.onclick = () => App.doFreeze();
    App.refreshCtl();
  },

  /* zombie mode: freeze the infection for 2 of your turns (free power, no ads) */
  doFreeze() {
    const s = App.state;
    if (!s || !s.zombie || s.winner >= 0) return;
    if (s.zombie.frozen > 0) { toast(App.t('frozenNow')); return; }
    if (s.zombie.cd > 0) { toast('🧊 (' + s.zombie.cd + ') ' + App.t('freezeCd')); return; }
    s.zombie.frozen = 2; s.zombie.cd = 4;   // harsher: freeze recovers slower
    Snd.wall();
    if (navigator.vibrate) { try { navigator.vibrate(20); } catch (e) {} }
    toast(App.t('frozenMsg'));
    App.updateHUD(); App.updateVignette();
  },

  refreshCtl() {
    const g = document.getElementById('screen-game');
    if (!g.querySelector('#btn-wall')) return;
    g.querySelector('#btn-wall').classList.toggle('on', App.wallMode);
    g.querySelector('#btn-move').classList.toggle('on', !App.wallMode);
    g.querySelector('#btn-orient').textContent = App.orient === 'h' ? '━' : '┃';
    g.querySelector('#btn-orient').style.display = App.wallMode ? '' : 'none';
    if (!App.wallMode) {
      if (App.ghost) { App.ghost.remove(); App.ghost = null; }
      App.lastPreview = null;
    }
  },

  confirmQuit() {
    const isAr = App.lang === 'ar';
    showConfirm(
      '',
      isAr ? 'خروج' : 'Quit',
      () => {
        App.stopBlitz();
        App.stopHeartbeat();
        switchScreen('home');
        App.buildHome();
      },
      false,
      null,
      isAr ? 'متابعة' : 'Resume',
      isAr ? 'الخروج من كواتس برو؟' : 'Quit Quoridor Pro?'
    );
  },

  /* ---------- RENDER ---------- */
  layout() {
    const b = document.getElementById('board');
    if (!b) return;
    const wrap = document.getElementById('board-wrap');
    const size = Math.min(wrap.clientWidth || window.innerWidth - 24, window.innerHeight * 0.62, 480);
    b.style.width = size + 'px';
    b.style.height = size + 'px';
    b.style.setProperty('--cs', (size / (App.state ? App.state.SIZE : 9)) + 'px');
    App.measureBoard();
  },

  /* measure the ACTUAL projected grid: solve a homography from 4 real
     projected corners — exact under tilt(26deg), flat, or any board rotation */
  measureBoard() {
    const b = document.getElementById('board');
    if (!b || !App.state) return;
    const N = App.state.SIZE;
    const bw = b.getBoundingClientRect().width;
    const cs = bw / N;
    let probe = document.getElementById('proj-probe');
    if (!probe) {
      probe = document.createElement('div');
      probe.id = 'proj-probe';
      probe.style.cssText = 'position:absolute;width:0;height:0;pointer-events:none;';
      b.appendChild(probe);
    }
    const P = [];
    const corners = [ [0, 0], [N, 0], [N, N], [0, N] ];
    corners.forEach(([u, v]) => {
      probe.style.left = (u * cs) + 'px';
      probe.style.top = (v * cs) + 'px';
      const r = probe.getBoundingClientRect();
      P.push({ u, v, x: r.left + r.width / 2, y: r.top + r.height / 2 });
    });
    const H = App.solveHomography(P);
    if (H) {
      const I = App.inverse3x3(H);
      if (I) { App.hom = { N, H, I }; return; }
    }
    App.hom = null;   // fallback to linear mapping
  },

  /* DLT homography: maps grid coordinates (u,v) → screen (x,y) */
  solveHomography(P) {
    const A = [], B = [];
    P.forEach(pt => {
      A.push([pt.u, pt.v, 1, 0, 0, 0, -pt.u * pt.x, -pt.v * pt.x]); B.push(pt.x);
      A.push([0, 0, 0, pt.u, pt.v, 1, -pt.u * pt.y, -pt.v * pt.y]); B.push(pt.y);
    });
    const h = App.solveLin(A, B);
    if (!h) return null;
    return [ [ h[0], h[1], h[2] ], [ h[3], h[4], h[5] ], [ h[6], h[7], 1 ] ];
  },

  solveLin(A, B) {
    const n = B.length;
    const M = A.map((row, i) => row.concat([B[i]]));
    for (let c = 0; c < n; c++) {
      let pv = c;
      for (let r = c + 1; r < n; r++)
        if (Math.abs(M[r][c]) > Math.abs(M[pv][c])) pv = r;
      if (Math.abs(M[pv][c]) < 1e-12) return null;
      const t = M[c]; M[c] = M[pv]; M[pv] = t;
      for (let r = 0; r < n; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let cc = c; cc <= n; cc++) M[r][cc] -= f * M[c][cc];
      }
    }
    return M.map((row, i) => row[n] / row[i]);
  },

  inverse3x3(H) {
    const [a, b, c] = H[0], [d, e, f] = H[1], [g, h, i] = H[2];
    const A = e * i - f * h, B = -(d * i - f * g), C = d * h - e * g;
    const det = a * A + b * B + c * C;
    if (Math.abs(det) < 1e-15) return null;
    const k = 1 / det;
    return [
      [ A * k, (c * h - b * i) * k, (b * f - c * e) * k ],
      [ B * k, (a * i - c * g) * k, (c * d - a * f) * k ],
      [ C * k, (b * g - a * h) * k, (a * e - b * d) * k ]
    ];
  },

  /* screen point → grid coordinates via homography (null if outside the plane) */
  gridFromPoint(x, y) {
    const g = App.hom;
    if (!g) return null;
    const I = g.I;
    const den = I[2][0] * x + I[2][1] * y + I[2][2];
    if (Math.abs(den) < 1e-12) return null;
    const u = (I[0][0] * x + I[0][1] * y + I[0][2]) / den;
    const v = (I[1][0] * x + I[1][1] * y + I[1][2]) / den;
    return { u, v };
  },

  /* multiplayer UI: buttons flank the CURRENT player's edge — the two play
     buttons on his right-hand side, arrows on his left-hand side.
     The board area is CONSTANT for the whole game (gutters reserved once). */
  applyRotation() {
    const b = document.getElementById('board');
    if (!b) return;
    if (App.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.active) {
      const myIdx = WiFi.myPlayerIndex || 0;
      if (myIdx === 1) {
        b.style.transform = 'rotate(180deg)';
        b.classList.add('wifi-rotated-180');
      } else if (myIdx === 2) {
        b.style.transform = 'rotate(270deg)';
        b.classList.remove('wifi-rotated-180');
      } else if (myIdx === 3) {
        b.style.transform = 'rotate(90deg)';
        b.classList.remove('wifi-rotated-180');
      } else {
        b.style.transform = '';
        b.classList.remove('wifi-rotated-180');
      }
    } else {
      b.style.transform = '';
      b.classList.remove('wifi-rotated-180');
    }
    const c = document.querySelector('#screen-game .controls');
    if (c) c.classList.remove('side-top', 'side-left', 'side-right');
  },

  renderAll() {
    const b = document.getElementById('board');
    const s = App.state;
    b.innerHTML = '';
    // cells
    const N = s.SIZE;
    for (let r = 0; r < N; r++)
      for (let c = 0; c < N; c++) {
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.style.left = `calc(var(--cs) * ${c})`;
        cell.style.top = `calc(var(--cs) * ${r})`;
        cell.dataset.r = r; cell.dataset.c = c;
        cell.addEventListener('pointerup', e => App.onCell(e, +cell.dataset.r, +cell.dataset.c));
        cell.addEventListener('pointerenter', () => App.onHover(r, c));
        b.appendChild(cell);
      }
    // walls layer
    const wl = document.createElement('div');
    wl.className = 'walls';
    b.appendChild(wl);
    // pawns
    const SKIN_ICON = {};
    App.SKINS_ALL.forEach(x => { SKIN_ICON[x[0]] = x[1]; });
    SKIN_ICON.classic = '♟';
    for (let p = 0; p < App.state.pawns.length; p++) {
      const pawn = document.createElement('div');
      pawn.className = 'pawn pawn' + p;
      pawn.textContent = SKIN_ICON[s.skins[p]] || '♟';
      pawn.addEventListener('pointerup', e => { e.stopPropagation(); const q = App.state.pawns[p]; App.onCell(e, q.r, q.c); });
      b.appendChild(pawn);
    }
    App.renderState();
  },

  renderState() {
    const b = document.getElementById('board');
    if (!b || !App.state) return;
    const s = App.state, cs = 'var(--cs)';
    // wall elements (keyed, rebuild only wall layer)
    const wl = b.querySelector('.walls');
    wl.innerHTML = '';
    s.vh.forEach(k => {
      const [r, c] = k.split(',').map(Number);
      const d = document.createElement('div');
      d.className = 'wall h p' + (s.owner['h ' + k] || 0);
      d.style.top = `calc(${cs} * ${r + 1} - var(--wt))`;
      d.style.left = `calc(${cs} * ${c} + var(--gap) * 0.5)`;
      d.style.width = `calc(${cs} * 2 - var(--gap) * 0.5)`;
      wl.appendChild(d);
    });
    s.vv.forEach(k => {
      const [r, c] = k.split(',').map(Number);
      const d = document.createElement('div');
      d.className = 'wall v p' + (s.owner['v ' + k] || 0);
      d.style.left = `calc(${cs} * ${c + 1} - var(--wt))`;
      d.style.top = `calc(${cs} * ${r} + var(--gap) * 0.5)`;
      d.style.height = `calc(${cs} * 2 - var(--gap) * 0.5)`;
      wl.appendChild(d);
    });
    // pawns
    App.state.pawns.forEach((pn, p) => {
      const el = b.querySelector('.pawn' + p);
      el.style.left = `calc(${cs} * ${pn.c} + (${cs} - var(--pd)) / 2)`;
      el.style.top = `calc(${cs} * ${pn.r} + (${cs} - var(--pd)) / 2)`;
      el.classList.toggle('active', s.turn === p && s.winner < 0);
      el.classList.toggle('champ', s.winner === p);   // crowned winner
    });
    // goal rows/cols/cells + crystal path
    const cells = b.querySelectorAll('.cell');
    cells.forEach(cell => {
      const rr = +cell.dataset.r, cc = +cell.dataset.c;
      let goalClass = '';
      for (let p = 0; p < s.goals.length; p++) {
        const g = s.goals[p];
        const hit = (s.winRule || 'classic') === 'center'
          ? (rr === s.center.r && cc === s.center.c)
          : (g.t === 'row' ? rr === g.i : g.t === 'col' ? cc === g.i : (rr === g.r && cc === g.c));
        if (hit) goalClass = 'goal' + p;
      }
      cell.classList.remove('legal', 'hint', 'goal0', 'goal1', 'goal2', 'goal3', 'crystal', 'lp0', 'lp1', 'lp2', 'lp3', 'center-target', 'hazard', 'infected');
      if (goalClass) cell.classList.add(goalClass);
      // hazard tiles: scorched ground no pawn may cross
      if (s.hazards && s.hazards.has(rr + ',' + cc)) cell.classList.add('hazard');
      // zombie infection: creeping lava glow
      if (s.infected && s.infected.has(rr + ',' + cc)) cell.classList.add('infected');
      // centre mode: the contested square shines for everyone
      if ((s.winRule || 'classic') === 'center' && rr === s.center.r && cc === s.center.c)
        cell.classList.add('center-target');
    });
    // crystal: softly trace the opponent's shortest path (2 players)
    let crystalCells = [];
    if (s.skins[0] === 'crystal' && s.pawns.length === 2 && s.winner < 0) {
      crystalCells = Game.tracePath(s, 1 - s.turn).slice(1);
    }
    crystalCells.forEach(([rr, cc]) => {
      const cell = b.querySelector(`.cell[data-r="${rr}"][data-c="${cc}"]`);
      if (cell) cell.classList.add('crystal');
    });
    // highlight legal moves for human — always visible during their turn (even in wall mode)
    if (s.winner < 0 && App.isHuman(s.turn)) {
      Game.pawnMoves(s, s.turn).forEach(m => {
        const cell = b.querySelector(`.cell[data-r="${m.r}"][data-c="${m.c}"]`);
        if (cell) { cell.classList.add('legal'); cell.classList.add('lp' + (s.turn % 4)); }
      });
    }
    App.layout();
  },

  updateHUD() {
    const s = App.state;
    const badge = document.getElementById('turn-badge');
    if (s.winner >= 0) { App.win(s.winner); return; }
    if (App.mode === 'ai') {
      badge.textContent = s.turn === 0
        ? '🟢 ' + App.t('yourTurn')
        : ('🤖 ' + App.nameFor(s.turn));
    }
    else if (App.mode === 'zombie')
      badge.textContent = App.t('infectedN') + ' ' + s.infected.size + (s.zombie && s.zombie.frozen > 0 ? '  🧊' : '');
    else if (App.mode === 'puzzle')
      badge.textContent = '🌀 ' + App.t('puzzle');
    else {
      const cols = ['🟢', '🔵', '🟡', '🟣'];
      badge.textContent = cols[s.turn % 4] + ' دور ' + App.nameFor(s.turn);
    }
    const wl = s.pawns.length === 2
      ? `🧱 ${s.wallsLeft[0]} : ${s.wallsLeft[1]}` : '🧱 ' + s.wallsLeft.join(' : ');
    const wlEl = document.getElementById('walls-badge');
    let wlTxt = wl;

    if ((s.firePow || []).some(x => x > 0)) wlTxt += '  🔥×1';
    wlEl.textContent = wlTxt;
    wlEl.style.fontSize = s.wallsLeft.length > 2 ? '12px' : '';
  },

  /* ---------- INTERACTION ---------- */
  onCell(e, r, c) {
    if (App.busy || !App.state || App.state.winner >= 0) return;
    if (!App.isHuman(App.state.turn)) return;
    if (App.dragging) return;   // release of a real wall drag: handled by the drag session
    // instant "take back": tapping the cell the last-moved pawn CAME FROM returns it
    const h = App.history[App.history.length - 1];
    if (h && App.future.length === 0) {
      const pX = h.turn, from = h.pawns[pX], cur = App.state.pawns[pX];
      if (from && cur && (from.r !== cur.r || from.c !== cur.c) &&
          Math.abs(from.r - cur.r) + Math.abs(from.c - cur.c) === 1 &&
          from.r === r && from.c === c) {
        App.doUndo();
        return;
      }
    }
    if (App.wallMode) {
      // a lit legal cell tapped during wall mode = intended movement: switch and move
      const s = App.state, p = s.turn;
      if (Game.pawnMoves(s, p).some(m => m.r === r && m.c === c)) {
        App.wallMode = false;
        App.refreshCtl();
        App.tryMove(r, c);
      }
      return;   // non-lit taps stay in wall mode (drag a wall)
    }
    Snd.ensure();
    App.tryMove(r, c);
  },

  onHover(r, c) {
    // premium ghost preview for wall placement
    if (!App.wallMode || App.busy || !App.state || App.state.winner >= 0 || !App.isHuman(App.state.turn)) return;
    let ghost = App.ghost;
    if (!ghost) {
      ghost = document.createElement('div');
      ghost.className = 'wall ghost';
      document.getElementById('board').appendChild(ghost);
      App.ghost = ghost;
    }
    ghost.className = 'wall ghost ' + App.orient + ' p' + App.state.turn + (App.dragging ? ' settle' : '');
    if (App.orient === 'h') {
      ghost.style.top = `calc(var(--cs) * ${r + 1} - var(--wt))`;
      ghost.style.left = `calc(var(--cs) * ${c} + var(--gap) * 0.5)`;
      ghost.style.width = `calc(var(--cs) * 2 - var(--gap) * 0.5)`;
      ghost.style.height = '';
    } else {
      ghost.style.left = `calc(var(--cs) * ${c + 1} - var(--wt))`;
      ghost.style.top = `calc(var(--cs) * ${r} + var(--gap) * 0.5)`;
      ghost.style.height = `calc(var(--cs) * 2 - var(--gap) * 0.5)`;
      ghost.style.width = '';
    }
    ghost.classList.toggle('bad', !Game.canPlaceWall(App.state, App.orient, r, c, App.state.turn));
  },

  tryMove(r, c) {
    const s = App.state, p = s.turn;

    // Smart Jump Assist: if user clicked on adjacent opponent pawn to jump over him
    let targetR = r, targetC = c;
    const oppPawn = s.pawns.find((pn, idx) => idx !== p && pn.r === r && pn.c === c);
    if (oppPawn) {
      const dr = oppPawn.r - s.pawns[p].r;
      const dc = oppPawn.c - s.pawns[p].c;
      if (Math.abs(dr) + Math.abs(dc) === 1) {
        const straightJump = Game.pawnMoves(s, p).find(m => m.r === oppPawn.r + dr && m.c === oppPawn.c + dc);
        if (straightJump) {
          targetR = straightJump.r;
          targetC = straightJump.c;
        }
      }
    }

    const m = Game.pawnMoves(s, p).find(m => m.r === targetR && m.c === targetC);
    if (!m) return;

    // Wi-Fi Multiplayer client check
    if (App.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.active) {
      if (s.turn !== WiFi.myPlayerIndex) return;
    }

    App.pushHistory();
    Game.movePawn(s, p, targetR, targetC);

    Game.checkWin(s);
    s.turn = (s.turn + 1) % s.pawns.length; s.moveNo++;
    Snd.move();
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch (e) {} }

    // Wi-Fi move broadcast
    if (App.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.active) {
      const moveMsg = {
        type: 'PAWN_MOVED',
        playerIndex: p,
        r: targetR,
        c: targetC,
        turn: s.turn,
        moveNo: s.moveNo
      };
      if (WiFi.isHost) {
        WiFi.broadcast(moveMsg);
        WiFi.broadcastStateSync();
      } else {
        WiFi.sendToHost(moveMsg);
      }
    }

    App.postSolo();
    App.applyRotation();
    App.renderState();
    App.updateHUD();
    App.afterTurn();
  },

  tryWall(r, c) {
    const s = App.state, p = s.turn;
    const o = App.orient;
    if (App.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.active) {
      if (s.turn !== WiFi.myPlayerIndex) return;
    }
    if (s.wallsLeft[p] <= 0) { toast(App.t('noWalls')); return; }
    if (!Game.canPlaceWall(s, o, r, c, p)) { toast(App.t('noPlace')); return; }
    App.pushHistory();
    Game.placeWall(s, p, o, r, c);
    const boom = Game.fireDetonate(s, p, o, r, c);
    if (boom) {
      Snd.wall();
      toast(App.t('fireBoom'));
      if (navigator.vibrate) { try { navigator.vibrate([18, 30, 18]); } catch (e) {} }
    }
    s.turn = (s.turn + 1) % s.pawns.length; s.moveNo++;
    Snd.wall();
    if (App.ghost) { App.ghost.remove(); App.ghost = null; }
    // walls exhausted → move mode activates immediately
    if (s.wallsLeft[p] <= 0) { App.wallMode = false; App.refreshCtl(); toast(App.t('noWalls')); }

    // Wi-Fi wall broadcast
    if (App.mode === 'wifi' && typeof WiFi !== 'undefined' && WiFi.active) {
      const wallMsg = {
        type: 'WALL_PLACED',
        playerIndex: p,
        o: o,
        r: r,
        c: c,
        turn: s.turn,
        moveNo: s.moveNo,
        wallsLeft: s.wallsLeft
      };
      if (WiFi.isHost) {
        WiFi.broadcast(wallMsg);
        WiFi.broadcastStateSync();
      } else {
        WiFi.sendToHost(wallMsg);
      }
    }
    App.applyRotation();
    App.renderState();
    App.updateHUD();
    App.afterTurn();
  },

  /* wall mode is only valid while the player still has walls */
  syncWallMode() {
    const s = App.state;
    if (!s || !App.wallMode) return;
    if (s.wallsLeft[s.turn] <= 0) { App.wallMode = false; App.refreshCtl(); toast(App.t('noWalls')); }
  },

  pushHistory() {
    App.history.push(Game.clone(App.state));
    if (App.history.length > 200) App.history.shift();
    App.future = [];
  },
  doUndo() {
    if (App.busy || !App.history.length) return;
    Snd.click();
    let steps = 1;
    // In ai mode, undo AI reply + own move
    if (App.mode === 'ai' && App.isHuman(App.state.turn) && App.history.length >= 2) steps = 2;
    steps = Math.min(steps, App.history.length);
    App.future.push(Game.clone(App.state));
    for (let i = 0; i < steps; i++) {
      const st = App.history.pop();
      if (st) App.state = st;
    }
    App.stopBlitz();
    App.applyRotation();
    App.renderState();
    App.updateHUD();
    App.updateVignette();
    App.syncWallMode();
  },
  doRedo() {
    if (App.busy || !App.future.length) return;
    Snd.click();
    App.history.push(Game.clone(App.state));
    App.state = App.future.pop();
    App.applyRotation();
    App.renderState();
    App.updateHUD();
    App.syncWallMode();
    App.afterTurn();
  },

  doHint() {
    if (App.busy || !App.state || App.state.winner >= 0) return;
    /* puzzle labyrinth: the shortest path to the exit, always free */
    if (App.mode === 'puzzle') {
      const b = document.getElementById('board');
      const path = Game.tracePath(App.state, 0);
      if (path && path.length > 1) {
        const [nr, nc] = path[1];
        const cell = b.querySelector(`.cell[data-r="${nr}"][data-c="${nc}"]`);
        if (cell) { cell.classList.add('hint'); setTimeout(() => cell.classList.remove('hint'), 2600); }
      }
      toast(App.t('hintShown'));
      return;
    }
    if (App.hintsLeft <= 0) {
      Ads.watch(() => {
        App.hintsLeft++;   // rewarded via real AdMob (fallback: simulated stub)
        App.doHint();
      });
      return;
    }
    App.hintsLeft--;
    const s = App.state;
    const mv = AI.pick(s, s.turn, 3);
    if (!mv) return;
    const b = document.getElementById('board');
    if (mv.kind === AI.MOVE) {
      const cell = b.querySelector(`.cell[data-r="${mv.r}"][data-c="${mv.c}"]`);
      if (cell) { cell.classList.add('hint'); setTimeout(() => cell.classList.remove('hint'), 2600); }
    } else {
      const d = document.createElement('div');
      d.className = 'wall ghost ' + mv.o;
      if (mv.o === 'h') {
        d.style.top = `calc(var(--cs) * ${mv.r + 1} - var(--wt))`;
        d.style.left = `calc(var(--cs) * ${mv.c} + var(--gap) * 0.5)`;
        d.style.width = `calc(var(--cs) * 2 - var(--gap) * 0.5)`;
      } else {
        d.style.left = `calc(var(--cs) * ${mv.c + 1} - var(--wt))`;
        d.style.top = `calc(var(--cs) * ${mv.r} + var(--gap) * 0.5)`;
        d.style.height = `calc(var(--cs) * 2 - var(--gap) * 0.5)`;
      }
      b.querySelector('.walls').appendChild(d);
      setTimeout(() => d.remove(), 2600);
    }
    toast(App.t('hintShown'));
  },

  /* ---------- TURN FLOW ---------- */
  /* solo-mode end-of-move hook: infection ticks (from your 2nd move), draft vignette, sealing loss */
  postSolo() {
    const s = App.state;
    if (App.mode !== 'zombie' || !s || s.winner >= 0) return;
    const z = s.zombie;
    if (z.frozen > 0) z.frozen--;
    if (z.cd > 0) z.cd--;
    if (s.moveNo >= 2 && z.frozen <= 0) {
      const cell = Game.zombieSpread(s);
      // rubber band: while the virus trails too far behind it bursts twice per turn
      if (cell && Game.zombieDistance(s) > 3) Game.zombieSpread(s);
      if (cell) {
        Snd.heart();
        toast(App.t('zombieSpreads'));
        if (navigator.vibrate) { try { navigator.vibrate([10, 40, 10]); } catch (e) {} }
      }
    }
    App.updateVignette();
    /* sealed in by infection/walls/hazards = loss */
    if (Game.zombieLost(s)) { s.winner = 1; App.updateHUD(); }
  },

  /* someone completely sealed (movements + walls all dead) simply passes the turn */
  passIfStuck() {
    const s = App.state;
    if (!s || s.winner >= 0) return false;
    if (Game.pawnMoves(s, s.turn).length > 0) return false;
    if (s.wallsLeft[s.turn] > 0 && Game.listWallMoves(s).length > 0) return false;
    if ((App.passStreak || 0) >= s.pawns.length * 2 + 1) return false;   // no endless loops
    App.passStreak = (App.passStreak || 0) + 1;
    toast(App.t('passTurn'));
    Snd.click();
    s.turn = (s.turn + 1) % s.pawns.length; s.moveNo++;
    App.applyRotation();
    App.renderState();
    App.updateHUD();
    return true;
  },

  afterTurn() {
    if (App.state.winner >= 0) { App.updateHUD(); return; }
    if (App.passIfStuck()) { setTimeout(() => App.afterTurn(), 60); return; }
    App.passStreak = 0;
    App.startBlitzIfNeeded();
    App.maybeAI();
  },

  maybeAI() {
    const s = App.state;
    if (!s || s.winner >= 0 || App.isHuman(s.turn)) return;
    App.busy = true;
    const gid = App.gameId;
    App.stopBlitz();
    App.updateHUD();

    // Instant AI response (20ms for smooth UI update)
    setTimeout(() => {
      if (gid !== App.gameId) { App.busy = false; return; }
      let mv = null;
      const prev = App.history.length ? App.history[App.history.length - 1].pawns[s.turn] : null;
      try {
        mv = AI.pick(s, s.turn, App.level || 2, prev);
      } catch (err) {
        console.error('AI.pick error:', err);
      }

      // Fallback: pick legal pawn move if AI returned null or timed out
      if (!mv) {
        const moves = Game.pawnMoves(s, s.turn);
        if (moves.length) {
          mv = { kind: AI.MOVE, r: moves[0].r, c: moves[0].c };
        }
      }

      App.busy = false;
      if (!mv) {
        // Absolute fallback: pass turn so game never freezes
        s.turn = (s.turn + 1) % s.pawns.length;
        s.moveNo++;
        App.renderState();
        App.updateHUD();
        App.afterTurn();
        return;
      }

      App.pushHistory();
      if (mv.kind === AI.MOVE) Game.movePawn(s, s.turn, mv.r, mv.c);
      else Game.placeWall(s, s.turn, mv.o, mv.r, mv.c);
      Game.checkWin(s);
      s.turn = (s.turn + 1) % s.pawns.length;
      s.moveNo++;
      mv.kind === AI.MOVE ? Snd.move() : Snd.wall();
      App.applyRotation();
      App.renderState();
      App.updateHUD();
      App.afterTurn();
    }, 20);
  },

  /* ---------- BLITZ ---------- */
  startBlitzIfNeeded() {
    if (!App.blitz || App.state.winner >= 0) return;
    App.stopBlitz();
    App.timer.left = 5.0;
    const fill = document.getElementById('blitz-fill');
    if (!fill) return;
    App.timer.id = setInterval(() => {
      App.timer.left -= 0.1;
      fill.style.width = Math.max(0, (App.timer.left / 5) * 100) + '%';
      if (App.timer.left <= 0) {
        App.stopBlitz();
        toast(App.t('timed'));
        // random legal pawn move on timeout
        const s = App.state, p = s.turn;
        const mvs = Game.pawnMoves(s, p);
        if (mvs.length) {
          App.pushHistory();
          const m = mvs[Math.floor(Math.random() * mvs.length)];
          Game.movePawn(s, p, m.r, m.c);
          Game.checkWin(s);
          s.turn = (s.turn + 1) % s.pawns.length; s.moveNo++;
          Snd.move();
          App.applyRotation();
          App.renderState();
          App.updateHUD();
          App.afterTurn();
        } else {
          // sealed in: even the blitz clock passes his turn
          s.turn = (s.turn + 1) % s.pawns.length; s.moveNo++;
          App.renderState();
          App.updateHUD();
          App.afterTurn();
        }
      }
    }, 100);
  },
  stopBlitz() { if (App.timer.id) { clearInterval(App.timer.id); App.timer.id = null; } },

  /* ---------- WIN ---------- */
  win(p) {
    App.stopBlitz();
    Snd.win();
    if (navigator.vibrate) { try { navigator.vibrate([30, 40, 60]); } catch (e) {} }
    // stats
    App.stats.games++;
    const humanWon = App.isHuman(p);
    if (App.mode === 'ai' && App.state.pawns.length === 2) humanWon ? App.stats.wins++ : App.stats.losses++;
    if (App.mode === 'zombie') p === 0 ? App.stats.wins++ : App.stats.losses++;
    if (App.mode === 'puzzle') App.stats.wins++;
    localStorage.setItem('qp_stats', JSON.stringify(App.stats));

    if (App.mode === 'wifi') {
      const isWinner = (typeof WiFi !== 'undefined' && p === WiFi.myPlayerIndex);
      const winnerName = (typeof WiFi !== 'undefined' && WiFi.players)
        ? ((WiFi.players.find(x => x.playerIndex === p) || {}).name || `Player ${p + 1}`)
        : App.nameFor(p);
      if (typeof WiFi !== 'undefined' && WiFi.showMultiplayerGameOver) {
        WiFi.showMultiplayerGameOver({
          isWinner: isWinner,
          isDraw: false,
          winnerName: winnerName,
          scoreText: (App.lang === 'ar' ? 'وصول خط النهاية!' : 'Reached finish line!'),
          gameKey: 'quoridor'
        });
        return;
      }
    }

    const isAr = App.lang === 'ar';
    const isLoss = (App.mode === 'ai' && !humanWon) || (App.mode === 'zombie' && p !== 0);

    let icon = '👑';
    let title = '';
    let sub = '';

    if (App.mode === 'ai' && App.state.pawns.length === 2) {
      if (humanWon) {
        icon = '🏆';
        title = isAr ? 'أنت الفائز!' : 'You Win!';
        sub = isAr ? 'فوز مستحق وبراعة في التخطيط' : 'Outstanding strategy!';
      } else {
        icon = '💔';
        title = isAr ? 'حظاً أوفر!' : 'Game Over';
        sub = isAr ? 'مجيب فاز بالجولة' : 'Mujib won this round';
      }
    } else if (App.mode === 'zombie') {
      if (p === 0) {
        icon = '🛡️';
        title = App.t('winZombie');
        sub = isAr ? 'نجوت من العدوى بنجاح!' : 'You survived!';
      } else {
        icon = '🧟';
        title = App.t('deadTitle');
        sub = isAr ? 'تمت محاصرتك والتهامك!' : 'Infected!';
      }
    } else if (App.mode === 'puzzle') {
      icon = '🧩';
      title = App.t('puzzleWin');
      sub = isAr ? 'تم حل اللغز بنجاح!' : 'Puzzle solved!';
    } else {
      icon = '👑';
      title = isAr ? App.nameFor(p) + ' فاز!' : App.nameFor(p) + ' wins!';
      sub = '';
    }

    const cardClass = isLoss ? 'loss-card' : 'victory-card';
    const playBtnText = isLoss ? (isAr ? 'حاول مجدداً' : 'Try Again') : (isAr ? 'لعبة جديدة' : 'Play Again');
    const exitBtnText = isAr ? 'خروج' : 'Exit';

    const ov = document.getElementById('win-overlay');
    ov.innerHTML = `
      <div class="win-card ${cardClass}">
        <div class="win-card-emblem">${icon}</div>
        <h2 class="win-card-title">${title}</h2>
        ${sub ? `<div class="win-card-sub">${sub}</div>` : ''}
        
        <div class="win-actions-row">
          <button class="win-btn-play" id="btn-again">
            <span class="btn-icon">🔄</span>
            <span>${playBtnText}</span>
          </button>
          <button class="win-btn-home" id="btn-home">
            <span class="btn-icon">🏠</span>
            <span>${exitBtnText}</span>
          </button>
        </div>
      </div>`;
    ov.classList.add('show');
    if (!isLoss) confetti();
    ov.querySelector('#btn-again').onclick = () => { ov.classList.remove('show'); App.startGame(); };
    ov.querySelector('#btn-home').onclick = () => { ov.classList.remove('show'); switchScreen('home'); App.buildHome(); };
  },

  showStats() {
    const s = App.stats;
    const rate = s.games ? Math.round(100 * s.wins / s.games) : 0;
    showConfirm(
      `${App.t('stats')}\n${App.t('played')}: ${s.games} | ${App.t('wins')}: ${s.wins} | ${App.t('losses')}: ${s.losses} | ${App.t('winRate')}: ${rate}%`,
      App.t('close'), null, true
    );
  }
};

/* ---------- helpers ---------- */
function switchScreen(id) {
  // Universal Clean Exit: immediately halt inactive games, loops, card dealing, and animations
  if (id !== 'uno' && typeof Uno !== 'undefined' && Uno.active) {
    Uno.active = false;
    Uno.roundOver = true;
    Uno.matchOver = true;
    clearInterval(Uno.timerId);
    clearTimeout(Uno._dealTimer);
    clearTimeout(Uno.unoCatchTimer);
    clearTimeout(Uno._drawnChoiceTimer);
    document.querySelectorAll('.uno-flying-card, .uno-flying-card-3d, .uno-flying-card-opponent, .uno-drag-ghost, .drag-ghost-card, [class*="flying-card"], [class*="drag-ghost"]').forEach(el => el.remove());
  }
  if (id !== 'domino' && typeof Domino !== 'undefined' && Domino.active) {
    Domino.active = false;
    clearInterval(Domino.timerId);
    document.querySelectorAll('.domino-flying-tile, [class*="flying-tile"]').forEach(el => el.remove());
  }
  if (id !== 'snakes' && typeof SL !== 'undefined' && SL.on) {
    SL.on = false;
    SL.busy = false;
  }
  if (id !== 'ludo' && typeof Ludo !== 'undefined' && Ludo.active) {
    Ludo.active = false;
    if (Ludo.animId) cancelAnimationFrame(Ludo.animId);
    Ludo.clearChoiceBubbles();
  }
  if (id !== 'chess' && typeof ChessGame !== 'undefined' && ChessGame.active) {
    ChessGame.active = false;
    if (ChessGame.animId) cancelAnimationFrame(ChessGame.animId);
  }
  if (id !== 'carrom' && typeof Carrom !== 'undefined' && Carrom.active) {
    Carrom.active = false;
    if (Carrom.animId) cancelAnimationFrame(Carrom.animId);
  }
  if (id !== 'dama' && typeof DamaGame !== 'undefined' && DamaGame.active) {
    DamaGame.active = false;
    if (DamaGame.animId) cancelAnimationFrame(DamaGame.animId);
  }
  if (id !== 'game' && typeof App !== 'undefined') {
    App.stopBlitz();
    App.stopHeartbeat();
    App.busy = false;
  }
  document.querySelectorAll('.screen').forEach(x => x.classList.remove('active'));
  const target = document.getElementById('screen-' + id);
  if (target) target.classList.add('active');
}
function toast(msg) {
  let t = document.querySelector('.toast');
  if (!t) { t = document.createElement('div'); t.className = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.classList.add('show');
  setTimeout(() => t.classList.remove('show'), 1800);
}
function showConfirm(msg, okLabel, onOk, infoOnly, onMiss, cancelLabel, title) {
  const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
  let ov = document.getElementById('confirm-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'confirm-overlay';
    ov.className = 'overlay';
    document.body.appendChild(ov);
  }

  const dlgTitle = title || (isAr ? 'الخروج من اللعبة؟' : 'Quit Game?');
  const confirmBtnText = okLabel || (isAr ? 'خروج' : 'Quit');
  const cancelBtnText = cancelLabel || (isAr ? 'متابعة' : 'Resume');

  // As user requested: completely remove "هل تريد حقا انهاء الجولة" and generic prompt texts
  const isGenericQuitMsg = !msg || msg.includes('هل تريد') || msg.includes('confirmQuit') || msg.includes('Quit') || msg.includes('خروج');
  const showDesc = msg && !isGenericQuitMsg;

  ov.innerHTML = `
    <div class="confirm-card deluxe-confirm-card">
      <div class="confirm-header">
        <span class="confirm-icon">🚪</span>
        <h3 class="confirm-title">${dlgTitle}</h3>
      </div>
      ${showDesc ? `<p class="confirm-desc">${msg.replace(/\n/g, '<br>')}</p>` : ''}
      <div class="confirm-actions">
        ${infoOnly ? '' : `<button class="btn-confirm-cancel" id="c-no">${cancelBtnText}</button>`}
        <button class="btn-confirm-ok" id="c-ok">${confirmBtnText}</button>
      </div>
    </div>`;

  ov.classList.add('show');
  const okBtn = ov.querySelector('#c-ok');
  if (okBtn) {
    okBtn.onclick = () => {
      ov.classList.remove('show');
      if (typeof Snd !== 'undefined') Snd.click();
      if (onOk) onOk();
    };
  }
  const noBtn = ov.querySelector('#c-no');
  if (noBtn) {
    noBtn.onclick = () => {
      ov.classList.remove('show');
      if (typeof Snd !== 'undefined') Snd.click();
      if (onMiss) onMiss();
    };
  }
}

/* ---------------- DEVELOPER CONTACT & SUGGESTIONS MODAL ---------------- */
App.openDeveloperContactModal = function() {
  const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
  let ov = document.getElementById('contact-dev-overlay');
  if (!ov) {
    ov = document.createElement('div');
    ov.id = 'contact-dev-overlay';
    ov.className = 'overlay show';
    document.body.appendChild(ov);
  } else {
    ov.className = 'overlay show';
  }

  // Safety guard flag: disables accidental touch bleed-through for 350ms
  let canInteract = false;
  setTimeout(() => { canInteract = true; }, 350);

  ov.innerHTML = `
    <div class="confirm-card contact-modal-card" style="max-width:320px; border-radius:24px; padding:22px 18px 20px; text-align:center; background:radial-gradient(circle at 50% 0%, #1e293b 0%, #0f172a 100%); border:1.5px solid rgba(56,189,248,0.4); box-shadow:0 20px 50px rgba(0,0,0,0.85);">
      <div class="settings-modal-header" style="border:none; padding:0; margin-bottom:8px;">
        <div style="flex:1;"></div>
        <button class="settings-modal-close" id="btn-close-contact-modal" type="button" style="width:30px; height:30px; font-size:14px;">✕</button>
      </div>

      <div style="width:58px; height:58px; margin:0 auto 12px; border-radius:50%; background:linear-gradient(135deg, #0284c7, #38bdf8); display:flex; align-items:center; justify-content:center; box-shadow:0 0 20px rgba(56,189,248,0.5);">
        <span style="font-size:30px;">💡</span>
      </div>

      <h2 style="font-size:20px; font-weight:800; color:#ffffff; margin:0 0 6px;">${isAr ? 'تواصل مع المطور' : 'Contact Developer'}</h2>
      <p style="font-size:13px; color:#cbd5e1; line-height:1.5; margin:0 0 20px; font-weight:600;">
        ${isAr ? 'هل لديك فكرة للعبة أخرى أو اقتراح لتطوير التطبيق؟ يسعدنا تواصلك المباشر مع المطور!' : 'Have a new game idea or suggestion? We would love to hear from you directly!'}
      </p>

      <!-- Side-by-side WhatsApp and Gmail Buttons (Icons Only, No Text) -->
      <div style="display:flex; flex-direction:row; justify-content:center; align-items:center; gap:20px; width:100%; margin-bottom:4px;">
        <!-- WhatsApp Icon Button -->
        <button class="primary-btn contact-wa-btn" id="btn-open-wa" type="button" style="width:58px; height:58px; border-radius:18px; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, #25d366, #128c7e); box-shadow:0 8px 18px rgba(37,211,102,0.4); border:1.5px solid rgba(255,255,255,0.25); cursor:pointer; transition:transform 0.15s ease;" title="${isAr ? 'واتساب' : 'WhatsApp'}">
          <svg width="34" height="34" viewBox="0 0 24 24" fill="#ffffff" style="pointer-events:none;">
            <path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/>
          </svg>
        </button>

        <!-- Gmail Icon Button -->
        <button class="ghost-btn contact-mail-btn" id="btn-open-email" type="button" style="width:58px; height:58px; border-radius:18px; display:flex; align-items:center; justify-content:center; background:linear-gradient(135deg, #ffffff, #e2e8f0); box-shadow:0 8px 18px rgba(239,68,68,0.35); border:1.5px solid rgba(255,255,255,0.4); cursor:pointer; transition:transform 0.15s ease;" title="${isAr ? 'بريد إلكتروني' : 'Gmail'}">
          <svg width="34" height="34" viewBox="0 0 24 24" style="pointer-events:none;">
            <path fill="#4285F4" d="M22 6.5V18c0 1.1-.9 2-2 2h-3V11.2L22 6.5z"/>
            <path fill="#34A853" d="M2 18V6.5l5 4.7V20H4c-1.1 0-2-.9-2-2z"/>
            <path fill="#EA4335" d="M17 4H7l5 4.7L17 4z"/>
            <path fill="#FBBC04" d="M2 6.5L7 11.2V4h-3c-1.1 0-2 .9-2 2.5z"/>
            <path fill="#C5221F" d="M22 6.5c0-1.6-.9-2.5-2-2.5h-3v7.2l5-4.7z"/>
          </svg>
        </button>
      </div>
    </div>
  `;

  ov.querySelector('#btn-close-contact-modal').onclick = (e) => {
    e.stopPropagation();
    if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
    ov.classList.remove('show');
  };

  ov.querySelector('#btn-open-wa').onclick = (e) => {
    e.stopPropagation();
    if (!canInteract) return;
    if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
    window.open('https://wa.me/967781238648', '_system');
  };

  ov.querySelector('#btn-open-email').onclick = (e) => {
    e.stopPropagation();
    if (!canInteract) return;
    if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
    const mailto = 'mailto:mjyblwan0@gmail.com?subject=' + encodeURIComponent('اقتراح لتطبيق PlayHub');
    window.location.href = mailto;
  };
};

function confetti() {
  const colors = ['#eebbc3', '#f5d76e', '#7ea8ff', '#6be3a2', '#ff8fb1'];
  for (let i = 0; i < 70; i++) {
    const p = document.createElement('div');
    p.className = 'confetti';
    p.style.left = Math.random() * 100 + 'vw';
    p.style.background = colors[i % colors.length];
    p.style.animationDelay = Math.random() * 1.5 + 's';
    p.style.animationDuration = 2.5 + Math.random() * 2 + 's';
    p.style.transform = `rotate(${Math.random() * 360}deg)`;
    document.body.appendChild(p);
    setTimeout(() => p.remove(), 5000);
  }
}

document.addEventListener('DOMContentLoaded', App.init);
