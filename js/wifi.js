/* ===== Quoridor Pro — Flexible Local Wi-Fi & Hotspot Multiplayer ===== */
const WiFi = {
  selectedGame: 'domino', // 'domino' | 'quoridor' | 'snakes'
  active: false,
  isHost: true,
  isClient: false,
  connected: false,
  port: 8888,
  localIp: '',
  targetIp: '',
  maxPlayers: 2,
  boardSize: 9,
  myPlayerIndex: 0,
  myName: '',
  players: [],
  clientCidMap: {}, // Host: map cid -> playerIndex
  colors: ['#22c55e', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6', '#06b6d4'],
  colorNamesAr: ['الأخضر', 'الأزرق', 'الأصفر', 'الوردي', 'البنفسجي', 'السماوي'],
  colorNamesEn: ['Green', 'Blue', 'Yellow', 'Pink', 'Purple', 'Cyan'],
  icons: ['🟢', '🔵', '🟡', '🌸', '🟣', '💎'],

  init() {
    let savedName = localStorage.getItem('qp_player_name');
    if (!savedName) {
      savedName = (App.lang === 'ar' ? 'لاعب ' + Math.floor(10 + Math.random() * 90) : 'Player ' + Math.floor(10 + Math.random() * 90));
      localStorage.setItem('qp_player_name', savedName);
    }
    WiFi.myName = savedName;
    WiFi.targetIp = ''; // Empty by default, no prefilled IP!
    WiFi.boardSize = +(localStorage.getItem('qp_board') || 9);

    // Global Callbacks invoked by Android Java Bridge
    window.__wifiHostStarted = (ip, port) => {
      WiFi.localIp = ip;
      WiFi.port = port;
      WiFi.connected = true;
      WiFi.ensureHostPlayer();
      WiFi.updateLobbyUI();
      // Only announce room ready when hotspot/network is verified active with a non-loopback IP
      if (ip && ip !== '127.0.0.1' && ip !== '...جاري التحقق') {
        toast(App.lang === 'ar' ? `📶 تم إنشاء الغرفة بنجاح! رمز الغرفة: ${WiFi.getRoomPin()}` : `📶 Room ready! Room PIN: ${WiFi.getRoomPin()}`);
      }
    };

    window.__wifiHostError = (err) => {
      if (!err || typeof err !== 'string' || err.toLowerCase().includes('socket closed') || err.toLowerCase().includes('interrupted')) {
        return;
      }
      toast(App.lang === 'ar' ? `⚠️ خطأ في إنشاء الغرفة: ${err}` : `⚠️ Host error: ${err}`);
      WiFi.stop();
    };

    window.__wifiOnClientConnected = (cid, ip) => {
      if (!WiFi.isHost) return;
      // Wait for JOIN message from client
    };

    window.__wifiOnClientDisconnected = (cid) => {
      if (!WiFi.isHost) return;
      const pIdx = WiFi.clientCidMap[cid];
      if (pIdx !== undefined) {
        if (typeof Domino !== 'undefined' && Domino.active) {
          // Domino Auto-Pilot: AI takes over disconnected player's turns
          Domino.botFlags[pIdx] = true;
          toast(App.lang === 'ar'
            ? `⚠️ انقطع اتصال ${Domino.names[pIdx]}! تولى مجيب اللعب مكانه تلقائياً.`
            : `⚠️ ${Domino.names[pIdx]} disconnected! Bot took over.`);
          if (Domino.turn === pIdx) {
            setTimeout(() => Domino.botAction(), 1000);
          }
          return;
        }
        if (typeof Uno !== 'undefined' && Uno.active) {
          // Uno Auto-Pilot: AI takes over disconnected player's turns
          Uno.botFlags[pIdx] = true;
          toast(App.lang === 'ar'
            ? `⚠️ انقطع اتصال ${Uno.names[pIdx]}! تولى مجيب اللعب مكانه تلقائياً.`
            : `⚠️ ${Uno.names[pIdx]} disconnected! Bot took over.`);
          if (Uno.turn === pIdx) {
            setTimeout(() => Uno.botAction(), 1000);
          }
          return;
        }
        delete WiFi.clientCidMap[cid];
        WiFi.players = WiFi.players.filter(p => p.playerIndex !== pIdx);
        WiFi.broadcastLobby();
        WiFi.updateLobbyUI();
        toast(App.lang === 'ar' ? '⚠️ غادر أحد اللاعبين الغرفة' : '⚠️ A player left the room');
      }
    };

    window.__wifiOnClientMsg = (cid, msgStr) => {
      if (!WiFi.isHost) return;
      try {
        const msg = typeof msgStr === 'string' ? JSON.parse(msgStr) : msgStr;
        WiFi.handleHostIncoming(cid, msg);
      } catch (e) {
        console.error('WiFi parse error from client:', e);
      }
    };

    window.__wifiOnConnectedToHost = () => {
      WiFi.connected = true;
      WiFi.sendToHost({
        type: 'JOIN',
        name: WiFi.myName,
        pin: (WiFi.enteredPin || '').trim()
      });
      toast(App.lang === 'ar' ? '📶 تم الاتصال بالغرفة بنجاح!' : '📶 Connected to room!');
      WiFi.updateLobbyUI();
    };

    window.__wifiOnConnectError = (err) => {
      WiFi.connected = false;
      toast(App.lang === 'ar' ? `⚠️ تعذر الاتصال: تأكد من تشغيل نقطة البث والاتصال بها` : `⚠️ Connection failed: Make sure Hotspot/Wi-Fi is connected`);
      WiFi.updateLobbyUI();
    };

    window.__wifiOnDisconnectedFromHost = () => {
      WiFi.connected = false;
      if (WiFi.active && App.mode === 'wifi') {
        showConfirm(
          App.lang === 'ar' ? 'انقطع الاتصال بمضيف الغرفة!' : 'Disconnected from room host!',
          App.t('back'),
          () => {
            WiFi.stop();
            switchScreen('home');
            App.buildHome();
          },
          false,
          null,
          '',
          App.lang === 'ar' ? 'انقطاع الاتصال' : 'Disconnected'
        );
      }
      WiFi.updateLobbyUI();
    };

    window.__wifiOnHostMsg = (msgStr) => {
      if (!WiFi.isClient) return;
      try {
        const msg = typeof msgStr === 'string' ? JSON.parse(msgStr) : msgStr;
        WiFi.handleClientIncoming(msg);
      } catch (e) {
        console.error('WiFi parse error from host:', e);
      }
    };
  },

  /* Dynamic Camera Rotation angle for each player in Wi-Fi match */
  getBoardRotationForPlayer(pIdx) {
    const idx = (pIdx !== undefined) ? pIdx : (WiFi.myPlayerIndex || 0);
    switch (idx) {
      case 0: return 0;       // Player 1 (Bottom): 0deg (normal)
      case 1: return 180;     // Player 2 (Top): 180deg (flipped so pawn at bottom)
      case 2: return 90;      // Player 3 (Right): 90deg (pawn at bottom)
      case 3: return -90;     // Player 4 (Left): -90deg (pawn at bottom)
      default: return 0;
    }
  },

  getCameraAngle() {
    if (App.mode !== 'wifi') return 0;
    return WiFi.getBoardRotationForPlayer(WiFi.myPlayerIndex || 0);
  },

  getRoomPin() {
    if (WiFi.customPin) return WiFi.customPin;
    const ip = WiFi.localIp || '192.168.43.1';
    const parts = ip.split('.');
    if (parts.length === 4) {
      if (ip === '192.168.43.1') return '431';
      return parts[3];
    }
    return '101';
  },

  changeRoomPin() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const newPin = Math.floor(10 + Math.random() * 89).toString();
    WiFi.customPin = newPin;
    if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
    WiFi.updateLobbyUI();
    toast(isAr ? `تم تغيير رمز الغرفة إلى: ${newPin}` : `Room PIN changed to: ${newPin}`);
  },

  ensureHostPlayer() {
    if (!WiFi.players.some(p => p.playerIndex === 0)) {
      WiFi.players.unshift({
        id: 0,
        playerIndex: 0,
        name: WiFi.myName || (App.lang === 'ar' ? 'المضيف (أنت)' : 'Host (You)'),
        isHost: true
      });
    }
  },

  /* Show the Wi-Fi Lobby Screen */
  
  openLobbyAsHost() {
    WiFi.active = true;
    WiFi.isClient = false;
    WiFi.isHost = true;
    WiFi.myPlayerIndex = 0;
    WiFi.ensureHostPlayer();

    const ov = document.getElementById('wifi-lobby-overlay') || document.createElement('div');
    ov.id = 'wifi-lobby-overlay';
    ov.className = 'overlay show';
    document.body.appendChild(ov);

    WiFi.startServer();
    WiFi.renderLobby();
  },

  openLobbyAsClient() {
    WiFi.active = true;
    WiFi.isHost = false;
    WiFi.isClient = true;

    const ov = document.getElementById('wifi-lobby-overlay') || document.createElement('div');
    ov.id = 'wifi-lobby-overlay';
    ov.className = 'overlay show';
    document.body.appendChild(ov);

    WiFi.renderLobby();
  },

  openLobby() {
    WiFi.active = true;
    WiFi.connected = false;
    WiFi.isHost = false;
    WiFi.isClient = false;
    WiFi.players = [];

    const ov = document.getElementById('wifi-lobby-overlay') || document.createElement('div');
    ov.id = 'wifi-lobby-overlay';
    ov.className = 'overlay show';
    document.body.appendChild(ov);

    WiFi.renderLobby();
  },

  startIpPolling() {
    if (WiFi._ipPollTimer) clearInterval(WiFi._ipPollTimer);
    WiFi._ipPollTimer = setInterval(() => {
      const ov = document.getElementById('wifi-lobby-overlay');
      if (!ov || !ov.classList.contains('show')) {
        clearInterval(WiFi._ipPollTimer);
        WiFi._ipPollTimer = null;
        return;
      }
      if (window.AndroidWiFi && window.AndroidWiFi.getLocalIpAddress) {
        try {
          const freshIp = window.AndroidWiFi.getLocalIpAddress();
          if (freshIp && freshIp !== '127.0.0.1' && freshIp !== WiFi.localIp) {
            WiFi.localIp = freshIp;
            WiFi.updateLobbyUI();
          }
        } catch (e) {}
      }
    }, 1500);
  },

  renderLobby() {
    const ov = document.getElementById('wifi-lobby-overlay');
    if (!ov) return;

    let localIpDisplay = '127.0.0.1';
    if (window.AndroidWiFi && window.AndroidWiFi.getLocalIpAddress) {
      try { localIpDisplay = window.AndroidWiFi.getLocalIpAddress(); } catch (e) {}
    }
    WiFi.localIp = localIpDisplay;
    WiFi.startIpPolling();

    ov.innerHTML = `
      <div class="wifi-modal-card unified-wifi-card">
        <!-- Compact Header -->
        <div class="wifi-modal-header unified-hdr">
          <div class="wifi-modal-title">
            <span class="wifi-title-icon">📶</span>
            <h2 class="wifi-title-small">${App.lang === 'ar' ? 'جماعي Wi-Fi' : 'Wi-Fi'}</h2>
          </div>
          <button class="icon-tool" id="wifi-close-btn">✕</button>
        </div>

        <div class="wifi-unified-body" id="wifi-tab-body">
          <!-- Dynamically rendered -->
        </div>
      </div>
      <div id="qr-modal-overlay" class="overlay"></div>
    `;

    ov.querySelector('#wifi-close-btn').onclick = () => {
      Snd.click();
      WiFi.stop();
      ov.classList.remove('show');
    };

    WiFi.updateLobbyUI();
  },

  updateLobbyUI() {
    const body = document.getElementById('wifi-tab-body');
    if (!body) return;

    const modal = document.querySelector('.wifi-modal-card');
    if (modal) modal.scrollTop = 0;

    WiFi.viewTab = WiFi.viewTab || 'create'; // 'create' | 'join'
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const isHotspotActive = (WiFi.localIp && WiFi.localIp !== '127.0.0.1' && WiFi.localIp !== '...جاري التحقق');

    // -------------------------------------------------------------
    // CASE 1: CLIENT CONNECTED TO ROOM
    // -------------------------------------------------------------
    if (WiFi.isClient && WiFi.connected) {
      body.innerHTML = `
        <div class="wifi-connected-pane">
          <div class="wifi-status-card connected">
            <div class="status-pulse"></div>
            <span>${isAr ? 'متصل بالغرفة! بانتظار المضيف لبدء اللعب...' : 'Connected! Waiting for host to start...'}</span>
          </div>

          <!-- Selected Game Indicator for Client -->
          <div style="margin: 8px 0; text-align:center; padding: 7px 10px; background: rgba(56,189,248,0.12); border: 1px solid rgba(56,189,248,0.3); border-radius: 10px;">
            <span style="font-size: 11px; color:#38bdf8; font-weight:700;">🎮 ${isAr ? 'اللعبة التي اختارها المضيف:' : 'Host Selected Game:'} </span>
            <span style="font-size: 12px; color:#fbbf24; font-weight:800;">${WiFi.getGameDisplayName(WiFi.selectedGame)}</span>
          </div>

          <div class="wifi-slots-section">
            <div class="slots-header">
              <span class="slots-count">👥 ${isAr ? 'متصلين: ' : 'Connected: '}${WiFi.players.length}</span>
            </div>
            <div class="wifi-players-slots">
              ${WiFi.renderPlayerSlots()}
            </div>
          </div>

          <button class="ghost-btn full-width" id="btn-leave-wifi" style="margin-top:12px; padding:8px 12px; font-size:13px;">
            🚪 ${isAr ? 'مغادرة الغرفة' : 'Leave Room'}
          </button>
        </div>
      `;

      body.querySelector('#btn-leave-wifi').onclick = () => {
        Snd.click();
        WiFi.stop();
        WiFi.isClient = false;
        WiFi.connected = false;
        WiFi.updateLobbyUI();
      };
      return;
    }

    // -------------------------------------------------------------
    // CASE 2: HOST CREATED ROOM
    // -------------------------------------------------------------
    if (WiFi.isHost) {
      WiFi.ensureHostPlayer();
      const roomPin = WiFi.getRoomPin();

      body.innerHTML = `
        <div class="wifi-host-pane">
          ${!isHotspotActive ? `
            <div class="wifi-hotspot-warning-box" style="padding:10px 12px; background:rgba(239,68,68,0.15); border:1.5px solid #ef4444; border-radius:12px; text-align:center; margin-bottom:10px;">
              <div class="hotspot-warn-text" style="color:#fca5a5; font-size:12px; font-weight:700; margin-bottom:6px;">
                ⚠️ ${isAr ? 'نقطة البث (Hotspot) غير مفعلة!' : 'Hotspot is OFF!'}
              </div>
              <button class="primary-btn hotspot-settings-btn" id="btn-open-hotspot" style="padding:7px 16px; font-size:12px;">
                📲 ${isAr ? 'تفعيل نقطة البث' : 'Enable Hotspot'}
              </button>
            </div>
          ` : `
            <!-- Compact Room Code / PIN Display with Change Button -->
            <div class="wifi-clean-pin-card compact-pin-box" style="padding:10px 14px; margin-bottom:10px; border-radius:14px; display:flex; align-items:center; justify-content:space-between; background:linear-gradient(135deg, rgba(245,158,11,0.15), rgba(15,23,42,0.8)); border:1.5px solid rgba(245,158,11,0.4);">
              <div style="text-align:right;">
                <span style="font-size:11px; color:#fbbf24; font-weight:700;">🔑 ${isAr ? 'رمز الغرفة:' : 'Room PIN:'}</span>
                <div class="pin-huge-number" style="font-size:32px; font-weight:900; line-height:1.1; color:#ffffff; letter-spacing:2px;">${roomPin}</div>
              </div>
              <button class="ghost-btn" id="btn-change-pin" style="padding:6px 10px; font-size:11px; border:1px solid rgba(251,191,36,0.5); border-radius:8px; color:#fbbf24;" title="${isAr ? 'تغيير الرمز' : 'Change PIN'}">
                🔄 ${isAr ? 'تغيير' : 'Change'}
              </button>
            </div>
          `}

          <!-- Host Game Picker (allows changing game anytime while keeping players connected!) -->
          <div class="wifi-field-group" style="margin-bottom:8px;">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
              <label class="wifi-label" style="font-size:11px; margin:0;">🎮 ${isAr ? 'اختر اللعبة للغرفة:' : 'Choose Room Game:'}</label>
              <span id="wifi-host-selected-badge" style="font-size:11px; font-weight:800; color:#fbbf24;">${WiFi.getGameDisplayName(WiFi.selectedGame)}</span>
            </div>
            <div class="wifi-games-grid-select" id="wifi-host-game-select-row">
              <div class="wifi-game-card ${WiFi.selectedGame === 'uno' ? 'selected' : ''}" data-game="uno">
                <div class="w-icon-box"><img src="img/uno_icon.jpg" alt="أونو" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'أونو' : 'UNO'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'domino' ? 'selected' : ''}" data-game="domino">
                <div class="w-icon-box"><img src="img/domino_icon.jpg" alt="دومينو" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'دومنة' : 'Dominoes'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'quoridor' ? 'selected' : ''}" data-game="quoridor">
                <div class="w-icon-box"><div class="w-vector-box">${App.quoridorCardLogoSVG ? App.quoridorCardLogoSVG(28) : App.logoSVG(28)}</div></div>
                <span class="w-game-name">${isAr ? 'كواتس برو' : 'Quoridor'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'snakes' ? 'selected' : ''}" data-game="snakes">
                <div class="w-icon-box"><img src="img/snakes_icon.jpg" alt="ثعبان وسلم" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'ثعبان وسلم' : 'Snakes'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'carrom' ? 'selected' : ''}" data-game="carrom">
                <div class="w-icon-box"><img src="img/carrom_icon.jpg" alt="كيرم" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'كيرم' : 'Carrom'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'ludo' ? 'selected' : ''}" data-game="ludo">
                <div class="w-icon-box"><img src="img/ludo_icon.jpg" alt="لودو" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'لودو' : 'Ludo'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'chess' ? 'selected' : ''}" data-game="chess">
                <div class="w-icon-box"><img src="img/chess_icon.jpg" alt="شطرنج" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'شطرنج' : 'Chess'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'dama' ? 'selected' : ''}" data-game="dama">
                <div class="w-icon-box"><img src="img/dama_icon.jpg" alt="داما" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'داما' : 'Checkers'}</span>
              </div>
            </div>
          </div>

          <!-- Connected Players Dynamic List -->
          <div class="wifi-slots-section">
            <div class="slots-header" style="margin-bottom:6px;">
              <span class="slots-count" style="font-size:12px; font-weight:700; color:#38bdf8;">👥 ${isAr ? 'متصلين: ' : 'Connected: '}${WiFi.players.length}</span>
            </div>
            <div class="wifi-players-slots">
              ${WiFi.renderPlayerSlots()}
            </div>
          </div>

          <!-- Start Game Button: "بدء" (Grey if < 2, Yellow if >= 2) -->
          <div class="wifi-host-actions" style="margin-top:12px;">
            <button class="primary-btn full-width ${WiFi.players.length >= 2 ? 'ready-pulse' : 'not-ready'}" id="btn-start-multi-game" style="${WiFi.players.length >= 2 ? 'background:linear-gradient(180deg, #fbbf24, #d97706); color:#0f172a; font-weight:800; box-shadow:0 4px 14px rgba(245,158,11,0.5);' : 'background:#475569; color:#cbd5e1; box-shadow:none; opacity:0.88;'} padding:10px 16px; font-size:15px; border-radius:12px;">
              <span>${isAr ? 'بدء' : 'Start'}</span>
            </button>
            <button class="ghost-btn full-width" id="btn-cancel-host" style="margin-top:8px; padding:8px 12px; font-size:12px; border-radius:10px;">
              ✕ ${isAr ? 'إلغاء الغرفة' : 'Cancel Room'}
            </button>
          </div>
        </div>
      `;

            // Host Game Selection clicks
      body.querySelectorAll('#wifi-host-game-select-row .wifi-game-card').forEach(card => {
        card.onclick = () => {
          if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
          WiFi.selectedGame = card.dataset.game;
          body.querySelectorAll('#wifi-host-game-select-row .wifi-game-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          const badge = body.querySelector('#wifi-host-selected-badge');
          if (badge) badge.textContent = WiFi.getGameDisplayName(WiFi.selectedGame);
          WiFi.broadcast({
            type: 'GAME_SELECTED',
            selectedGame: WiFi.selectedGame
          });
        };
      });

      const changePinBtn = body.querySelector('#btn-change-pin');
      if (changePinBtn) {
        changePinBtn.onclick = () => WiFi.changeRoomPin();
      }

      const openHotspotBtn = body.querySelector('#btn-open-hotspot');
      if (openHotspotBtn) {
        openHotspotBtn.onclick = () => {
          Snd.click();
          if (window.AndroidWiFi && window.AndroidWiFi.openHotspotSettings) {
            window.AndroidWiFi.openHotspotSettings();
          } else {
            toast(isAr ? 'يرجى تفعيل نقطة البث (Hotspot) من إعدادات الهاتف' : 'Please enable Hotspot in settings');
          }
        };
      }

      body.querySelector('#btn-cancel-host').onclick = () => {
        Snd.click();
        WiFi.stop();
        WiFi.isHost = false;
        WiFi.isClient = false;
        WiFi.updateLobbyUI();
      };

      const startBtn = body.querySelector('#btn-start-multi-game');
      if (startBtn) {
        startBtn.onclick = () => {
          Snd.click();
          if (WiFi.players.length < 2) {
            toast(isAr ? 'لم ينضم أحد بعد' : 'No one has joined yet');
            return;
          }
          if (WiFi.selectedGame === 'uno') {
            WiFi.launchUnoAsHost();
          } else if (WiFi.selectedGame === 'domino') {
            WiFi.launchDominoAsHost();
          } else if (WiFi.selectedGame === 'snakes') {
            WiFi.launchSnakesAsHost();
          } else if (WiFi.selectedGame === 'carrom') {
            WiFi.launchCarromAsHost();
          } else if (WiFi.selectedGame === 'ludo') {
            WiFi.launchLudoAsHost();
          } else if (WiFi.selectedGame === 'chess') {
            WiFi.launchChessAsHost();
          } else if (WiFi.selectedGame === 'dama') {
            WiFi.launchDamaAsHost();
          } else {
            WiFi.launchGameAsHost();
          }
        };
      }
      return;
    }

    // -------------------------------------------------------------
    // CASE 3: INITIAL UNIFIED CARD (Create or Join)
    // -------------------------------------------------------------
    const isJoinTab = (WiFi.viewTab === 'join');

    body.innerHTML = `
      <div class="wifi-unified-pane">
        <!-- 1. Player Name Input -->
        <div class="wifi-field-group" style="margin-bottom:8px;">
          <label class="wifi-label" style="font-size:11px; margin-bottom:3px;">👤 ${isAr ? 'اسمك:' : 'Name:'}</label>
          <input type="text" class="wifi-input" id="wifi-name-input" value="${WiFi.myName}" maxlength="14" placeholder="${isAr ? 'اسمك المستعار' : 'Nickname'}" style="padding:7px 10px; font-size:12px;" />
          ${isJoinTab ? `
            <div style="font-size:10px; color:#38bdf8; margin-top:4px; font-weight:600;">
              💡 ${isAr ? 'اتصل بنقطة الاتصال (Hotspot) التي أنشأها صديقك أولاً للانضمام' : 'Connect to your friend hotspot first to join'}
            </div>
          ` : ''}
        </div>

        <!-- 2. Game Selection (ONLY shown when Creating room!) -->
        ${!isJoinTab ? `
          <div class="wifi-field-group" id="wifi-game-picker-group" style="margin-bottom:8px;">
            <label class="wifi-label" style="font-size:11px; margin-bottom:3px;">🎮 ${isAr ? 'اختر اللعبة:' : 'Select Game:'}</label>
            <div class="wifi-games-grid-select" id="wifi-game-select-row">
              <div class="wifi-game-card ${WiFi.selectedGame === 'uno' ? 'selected' : ''}" data-game="uno">
                <div class="w-icon-box"><img src="img/uno_icon.jpg" alt="أونو" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'أونو' : 'UNO'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'domino' ? 'selected' : ''}" data-game="domino">
                <div class="w-icon-box"><img src="img/domino_icon.jpg" alt="دومينو" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'دومنة' : 'Dominoes'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'quoridor' ? 'selected' : ''}" data-game="quoridor">
                <div class="w-icon-box"><div class="w-vector-box">${App.quoridorCardLogoSVG ? App.quoridorCardLogoSVG(28) : App.logoSVG(28)}</div></div>
                <span class="w-game-name">${isAr ? 'كواتس برو' : 'Quoridor'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'snakes' ? 'selected' : ''}" data-game="snakes">
                <div class="w-icon-box"><img src="img/snakes_icon.jpg" alt="ثعبان وسلم" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'ثعبان وسلم' : 'Snakes'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'carrom' ? 'selected' : ''}" data-game="carrom">
                <div class="w-icon-box"><img src="img/carrom_icon.jpg" alt="كيرم" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'كيرم' : 'Carrom'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'ludo' ? 'selected' : ''}" data-game="ludo">
                <div class="w-icon-box"><img src="img/ludo_icon.jpg" alt="لودو" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'لودو' : 'Ludo'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'chess' ? 'selected' : ''}" data-game="chess">
                <div class="w-icon-box"><img src="img/chess_icon.jpg" alt="شطرنج" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'شطرنج' : 'Chess'}</span>
              </div>
              <div class="wifi-game-card ${WiFi.selectedGame === 'dama' ? 'selected' : ''}" data-game="dama">
                <div class="w-icon-box"><img src="img/dama_icon.jpg" alt="داما" class="w-game-img" /></div>
                <span class="w-game-name">${isAr ? 'داما' : 'Checkers'}</span>
              </div>
            </div>
          </div>
        ` : `
          <!-- When Joining: NO GAME SELECTION! Only Room PIN Input -->
          <div class="wifi-field-group" style="margin: 12px 0;">
            <label class="wifi-label" style="font-size:11px; margin-bottom:3px;">🔑 ${isAr ? 'أدخل رمز الغرفة للانضمام:' : 'Enter Room PIN:'}</label>
            <input type="text" class="wifi-input" id="wifi-room-code-input" value="${WiFi.enteredPin || ''}" placeholder="${isAr ? 'رمز الغرفة (مثال: 84)' : 'Room PIN'}" style="padding:9px 12px; font-size:14px; text-align:center; font-weight:700;" />
          </div>
        `}

        <!-- 3. Two Compact Action Buttons at Bottom: "إنشاء" and "انضمام" -->
        <div class="wifi-bottom-actions-row" style="display:flex; gap:10px; margin-top:12px;">
          <button class="primary-btn wifi-btn-half host-btn ${!isJoinTab ? 'active-tab' : 'inactive-tab'}" id="btn-act-host" style="flex:1; padding:10px 14px; font-size:14px; font-weight:800; border-radius:12px;">
            <span>${isAr ? 'إنشاء' : 'Create'}</span>
          </button>
          <button class="primary-btn wifi-btn-half join-btn ${isJoinTab ? 'active-tab' : 'inactive-tab'}" id="btn-act-join" style="flex:1; padding:10px 14px; font-size:14px; font-weight:800; border-radius:12px;">
            <span>${isAr ? 'انضمام' : 'Join'}</span>
          </button>
        </div>
      </div>
    `;

    // Persist Name Input
    const nameIn = body.querySelector('#wifi-name-input');
    if (nameIn) {
      nameIn.oninput = () => {
        WiFi.myName = nameIn.value.trim() || 'Player';
        localStorage.setItem('qp_player_name', WiFi.myName);
      };
    }

    // Room Code Input (Only in Join mode)
    const roomIn = body.querySelector('#wifi-room-code-input');
    if (roomIn) {
      roomIn.oninput = () => {
        WiFi.enteredPin = roomIn.value.trim();
        WiFi.targetIp = WiFi.enteredPin;
      };
    }

    // Game Selector Cards (Only in Create mode)
    body.querySelectorAll('.wifi-game-card').forEach(card => {
      card.onclick = () => {
        Snd.click();
        WiFi.selectedGame = card.dataset.game;
        body.querySelectorAll('.wifi-game-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
      };
    });

    // "إنشاء" Button Action
    body.querySelector('#btn-act-host').onclick = () => {
      Snd.click();
      if (WiFi.viewTab === 'join') {
        // Switch to Create mode
        WiFi.viewTab = 'create';
        WiFi.updateLobbyUI();
        return;
      }
      // Trigger Host Room Creation
      WiFi.isClient = false;
      WiFi.isHost = true;
      WiFi.myPlayerIndex = 0;
      WiFi.ensureHostPlayer();
      WiFi.startServer();
      WiFi.updateLobbyUI();
    };

    // "انضمام" Button Action
    body.querySelector('#btn-act-join').onclick = () => {
      Snd.click();
      if (WiFi.viewTab !== 'join') {
        // Switch to Join mode (hiding game selector grid)
        WiFi.viewTab = 'join';
        WiFi.updateLobbyUI();
        return;
      }
      // Execute Join connection without writing raw IP to input
      const code = (WiFi.enteredPin || '').trim();
      if (!code) {
        toast(isAr ? 'جاري الاتصال بغرفة المضيف...' : 'Connecting to host...');
        WiFi.connectToHost('192.168.43.1');
      } else {
        WiFi.connectByPinOrIp(code);
      }
    };
  },
  
  getGameDisplayName(g) {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const names = {
      uno: isAr ? 'أونو 🎴' : 'UNO 🎴',
      domino: isAr ? 'دومنة 🀱' : 'Dominoes 🀱',
      quoridor: isAr ? 'كواتس برو 🛡️' : 'Quoridor 🛡️',
      snakes: isAr ? 'ثعبان وسلم 🐍' : 'Snakes & Ladders 🐍',
      carrom: isAr ? 'كيرم 🎯' : 'Carrom 🎯',
      ludo: isAr ? 'لودو ✈️' : 'Ludo ✈️',
      chess: isAr ? 'شطرنج ♟️' : 'Chess ♟️',
      dama: isAr ? 'داما ⚪' : 'Checkers ⚪'
    };
    return names[g] || (isAr ? 'لعبة' : 'Game');
  },

  renderPlayerSlots() {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    const maxAllowed = (WiFi.selectedGame === 'chess' || WiFi.selectedGame === 'dama') ? 2 : 4;
    const nextSlotCount = Math.min(maxAllowed, Math.max(2, (WiFi.players || []).length + 1));
    let html = '';
    for (let i = 0; i < nextSlotCount; i++) {
      const p = (WiFi.players || []).find(pl => pl.playerIndex === i);
      const color = WiFi.colors[i % WiFi.colors.length];
      const icon = WiFi.icons[i % WiFi.icons.length];
      if (p) {
        const isMe = (p.playerIndex === WiFi.myPlayerIndex);
        const role = p.isHost ? (isAr ? '👑 المضيف' : '👑 Host') : (isAr ? '🎮 لاعب' : '🎮 Player');
        html += `
          <div class="player-slot-card filled" style="--slot-color:${color}; padding:6px 10px;">
            <div class="slot-avatar" style="background:${color}; color:#fff; width:28px; height:28px; font-size:14px;">${icon}</div>
            <div class="slot-details">
              <div class="slot-name" style="font-size:12.5px;">${p.name || (isAr ? 'لاعب ' + (i + 1) : 'Player ' + (i + 1))} ${isMe ? `(${isAr ? 'أنت' : 'You'})` : ''}</div>
              <div class="slot-color-tag" style="font-size:10px;">${role}</div>
            </div>
            <span class="slot-status ready" style="font-size:11px;">✓ ${isAr ? 'جاهز' : 'Ready'}</span>
          </div>
        `;
      } else {
        html += `
          <div class="player-slot-card empty" style="padding:6px 10px;">
            <div class="slot-avatar empty" style="color:var(--muted); width:28px; height:28px; font-size:12px;">${i + 1}</div>
            <div class="slot-details">
              <div class="slot-name" style="color:var(--muted); font-size:12.5px;">${isAr ? 'بانتظار لاعب آخر...' : 'Waiting for player...'}</div>
              <div class="slot-color-tag" style="font-size:10px;">${isAr ? 'مقعد شاغر' : 'Empty Slot'}</div>
            </div>
            <span class="slot-status waiting" style="font-size:12px;">⏳</span>
          </div>
        `;
      }
    }
    return html;
  },

  handleClientDisconnected(pIdx, name) {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    WiFi.players = WiFi.players.filter(p => p.playerIndex !== pIdx);
    toast(isAr ? `غادر ${name || 'اللاعب'} — سيتولى الذكاء الاصطناعي اللعب مكانه` : `${name || 'Player'} left — AI took over`);

    if (typeof Uno !== 'undefined' && Uno.active) {
      if (Uno.botFlags) Uno.botFlags[pIdx] = true;
      if (Uno.turn === pIdx) setTimeout(() => Uno.botAction(), 500);
    }
    if (typeof Domino !== 'undefined' && Domino.active) {
      if (Domino.botFlags) Domino.botFlags[pIdx] = true;
      if (Domino.turn === pIdx) setTimeout(() => Domino.botPlay(), 500);
    }
    if (typeof Ludo !== 'undefined' && Ludo.active) {
      if (Ludo.players && Ludo.players[pIdx]) Ludo.players[pIdx].isHuman = false;
      if (Ludo.turn === pIdx) setTimeout(() => Ludo.aiPlayTurn(), 600);
    }
    if (typeof Carrom !== 'undefined' && Carrom.on) {
      Carrom.mode = 'ai';
      if (Carrom.turn === pIdx) setTimeout(() => Carrom.aiPlayTurn(), 600);
    }
    if (typeof ChessGame !== 'undefined' && ChessGame.active) {
      ChessGame.mode = 'ai';
      if (ChessGame.turn === 'b') setTimeout(() => ChessGame.aiPlay(), 600);
    }
    if (typeof DamaGame !== 'undefined' && DamaGame.active) {
      DamaGame.mode = 'ai';
      if (DamaGame.turn === 'b') setTimeout(() => DamaGame.aiPlay(), 600);
    }
    if (typeof SL !== 'undefined' && SL.on) {
      SL.isBot = SL.isBot || [false, false, false, false];
      SL.isBot[pIdx] = true;
      if (SL.turn === pIdx && SL.rollBot) setTimeout(() => SL.rollBot(), 600);
    }
  },

  /* Dedicated 3-Choice Exit Modal for Host & Clean Exit for Client */
  requestQuitGame(gameName) {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';

    if (WiFi.isHost) {
      // 3 Choices: 1) Resume, 2) End match & Return everyone to lobby, 3) Quit room entirely
      let ov = document.getElementById('wifi-host-quit-modal');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'wifi-host-quit-modal';
        ov.className = 'overlay show';
        document.body.appendChild(ov);
      } else {
        ov.className = 'overlay show';
      }

      ov.innerHTML = `
        <div class="confirm-card" style="max-width:320px; border-radius:22px; padding:20px 16px; text-align:center; background:radial-gradient(circle at 50% 0%, #1e293b 0%, #0f172a 100%); border:1.5px solid rgba(245,158,11,0.5); box-shadow:0 20px 50px rgba(0,0,0,0.85);">
          <div style="font-size:32px; margin-bottom:6px;">🚪</div>
          <h2 style="font-size:18px; font-weight:800; color:#ffffff; margin:0 0 6px;">${isAr ? 'خيارات الخروج من اللعبة' : 'Match Exit Options'}</h2>
          <p style="font-size:12px; color:#cbd5e1; margin:0 0 16px; line-height:1.4;">
            ${isAr ? 'أنت مضيف الغرفة. يمكنك إنهاء اللعبة الحالية والعودة للغرفة لاختيار لعبة أخرى مع بقاء الجميع متصلين!' : 'You are the Host. You can end this match and return everyone to room lobby!'}
          </p>

          <div style="display:flex; flex-direction:column; gap:8px; width:100%;">
            <!-- Choice 1: End Game & Return All to Lobby (Keep all connected!) -->
            <button class="primary-btn" id="btn-hq-return-lobby" style="padding:10px 14px; font-size:13px; font-weight:800; background:linear-gradient(180deg, #38bdf8, #0284c7); color:#ffffff; border-radius:10px; box-shadow:0 4px 12px rgba(2,132,199,0.4);">
              🔄 ${isAr ? 'إنهاء اللعبة والعودة للغرفة للجميع' : 'End Match & Return All to Lobby'}
            </button>

            <!-- Choice 2: Resume Current Match -->
            <button class="primary-btn" id="btn-hq-resume" style="padding:10px 14px; font-size:13px; font-weight:800; background:linear-gradient(180deg, #22c55e, #16a34a); color:#ffffff; border-radius:10px;">
              ▶️ ${isAr ? 'متابعة اللعب الحالي' : 'Resume Play'}
            </button>

            <!-- Choice 3: Quit Room Completely -->
            <button class="ghost-btn" id="btn-hq-quit-room" style="padding:9px 12px; font-size:12px; color:#f87171; border:1px solid rgba(239,68,68,0.4); border-radius:10px;">
              ✕ ${isAr ? 'خروج نهائي وإغلاق الغرفة' : 'Quit Room Entirely'}
            </button>
          </div>
        </div>
      `;

      ov.querySelector('#btn-hq-resume').onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.classList.remove('show');
      };

      ov.querySelector('#btn-hq-return-lobby').onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.classList.remove('show');
        // Broadcast RETURN_TO_LOBBY to all clients
        WiFi.broadcast({
          type: 'RETURN_TO_LOBBY',
          hostName: WiFi.myName
        });
        WiFi.returnToLobby();
      };

      ov.querySelector('#btn-hq-quit-room').onclick = () => {
        if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
        ov.classList.remove('show');
        // Broadcast HOST_QUIT so clients know match ended
        WiFi.broadcast({
          type: 'HOST_QUIT',
          message: isAr ? 'أنهى المضيف الغرفة وأغلق اللعبة.' : 'Host closed the room.'
        });
        WiFi.stop();
        WiFi.cleanupAllGames();
        switchScreen('home');
        if (typeof App !== 'undefined' && App.buildHome) App.buildHome();
      };

    } else {
      // Client Exit Confirmation
      showConfirm(
        isAr ? 'هل تريد مغادرة الغرفة والعودة للقائمة الرئيسية؟\n(سيتولى الذكاء الاصطناعي اللعب بدلاً منك حتى نهاية الدور)' : 'Leave room?\n(AI will take over your turns until round ends)',
        isAr ? 'مغادرة' : 'Leave',
        () => {
          // Notify Host of client departure
          WiFi.sendToHost({
            type: 'CLIENT_LEAVE',
            playerIndex: WiFi.myPlayerIndex,
            name: WiFi.myName
          });
          WiFi.stop();
          WiFi.cleanupAllGames();
          switchScreen('home');
          if (typeof App !== 'undefined' && App.buildHome) App.buildHome();
        },
        false,
        null,
        isAr ? 'متابعة' : 'Resume',
        isAr ? 'الخروج من الغرفة' : 'Leave Room'
      );
    }
  },

  cleanupAllGames() {
    if (typeof Uno !== 'undefined') { Uno.active = false; clearInterval(Uno.timerId); }
    if (typeof Domino !== 'undefined') { Domino.active = false; clearInterval(Domino.timerId); }
    if (typeof Snakes !== 'undefined') { Snakes.active = false; }
    if (typeof SL !== 'undefined') { SL.on = false; SL.busy = false; if (SL.stopTimers) SL.stopTimers(); }
    if (typeof Carrom !== 'undefined') { Carrom.on = false; }
    if (typeof Ludo !== 'undefined') { Ludo.active = false; }
    if (typeof ChessGame !== 'undefined') { ChessGame.active = false; }
    if (typeof DamaGame !== 'undefined') { DamaGame.active = false; }
    WiFi.hideMultiplayerGameOver();
    if (typeof App !== 'undefined') {
      App.mode = 'home';
      if (App.stopBlitz) App.stopBlitz();
      if (App.stopHeartbeat) App.stopHeartbeat();
    }
  },

  returnToLobby() {
    WiFi.cleanupAllGames();
    switchScreen('home');
    if (typeof App !== 'undefined' && App.buildHome) App.buildHome();

    // Reopen Wi-Fi dialog preserving host status & connected players
    let ov = document.getElementById('wifi-lobby-overlay');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'wifi-lobby-overlay';
      document.body.appendChild(ov);
    }
    ov.className = 'overlay show';
    WiFi.renderLobby();
    toast((typeof App !== 'undefined' && App.lang === 'ar') ? '🔄 تم العودة للغرفة بنجاح! يمكنك تغيير اللعبة وبدء جولة جديدة' : 'Returned to lobby! Ready to choose game.');
  },

  /* Generate a crisp SVG QR Matrix */
  generateQRSVG(data) {
    // Generate a clean stylized 21x21 QR code matrix
    const size = 25;
    const modules = [];
    for (let r = 0; r < size; r++) {
      modules[r] = [];
      for (let c = 0; c < size; c++) {
        // Position detection patterns at corners
        const inTopLeft = (r < 7 && c < 7);
        const inTopRight = (r < 7 && c >= size - 7);
        const inBottomLeft = (r >= size - 7 && c < 7);
        if (inTopLeft) {
          modules[r][c] = (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
        } else if (inTopRight) {
          const cc = c - (size - 7);
          modules[r][c] = (r === 0 || r === 6 || cc === 0 || cc === 6 || (r >= 2 && r <= 4 && cc >= 2 && cc <= 4));
        } else if (inBottomLeft) {
          const rr = r - (size - 7);
          modules[r][c] = (rr === 0 || rr === 6 || c === 0 || c === 6 || (rr >= 2 && rr <= 4 && c >= 2 && c <= 4));
        } else {
          // Deterministic pattern from data string
          const hash = (data.charCodeAt((r * 7 + c) % data.length) * (r + 1) * (c + 3)) % 100;
          modules[r][c] = hash > 45;
        }
      }
    }

    let rects = '';
    const cellSize = 8;
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (modules[r][c]) {
          rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#0f172a" />`;
        }
      }
    }

    return `
      <svg width="200" height="200" viewBox="0 0 ${size * cellSize} ${size * cellSize}" class="qr-code-svg">
        <rect width="100%" height="100%" fill="#ffffff" rx="12" />
        <g transform="translate(0, 0)">${rects}</g>
      </svg>
    `;
  },

  /* Start Host Server */
  startServer() {
    WiFi.isHost = true;
    WiFi.isClient = false;
    WiFi.ensureHostPlayer();
    WiFi.clientCidMap = {};

    if (window.AndroidWiFi && window.AndroidWiFi.getLocalIpAddress) {
      try {
        const ip = window.AndroidWiFi.getLocalIpAddress();
        if (ip && ip !== '127.0.0.1') WiFi.localIp = ip;
      } catch (e) {}
    }

    if (window.AndroidWiFi && window.AndroidWiFi.startServer) {
      try {
        window.AndroidWiFi.startServer(WiFi.port || 8888);
      } catch (e) {
        console.error('startServer error:', e);
      }
    } else {
      // Mock Host for browser test
      WiFi.localIp = '192.168.43.1';
      WiFi.connected = true;
      WiFi.updateLobbyUI();
    }
  },

  /* Connect using PIN (e.g. "84") or full IP */
  connectByPinOrIp(input) {
    let clean = (input || '').trim();
    WiFi.enteredPin = clean;
    if (!clean) {
      toast(App.lang === 'ar' ? 'الرجاء إدخال رمز الغرفة أو عنوان الـ IP' : 'Please enter Room PIN or IP');
      return;
    }

    if (clean.includes('.')) {
      // Direct IP Address entered by user
      WiFi.connectToHost(clean);
      return;
    }

    // In Wi-Fi Hotspot mode, the host is ALWAYS at 192.168.43.1!
    let target = '192.168.43.1';
    if (WiFi.localIp && WiFi.localIp.includes('.')) {
      const parts = WiFi.localIp.split('.');
      if (parts.length === 4 && parts[0] === '192' && parts[1] === '168' && parts[2] !== '43') {
        if (clean.length <= 3 && parseInt(clean) > 1 && parseInt(clean) < 255 && !WiFi.customPin) {
          target = `${parts[0]}.${parts[1]}.${parts[2]}.${clean}`;
        }
      }
    }
    toast(App.lang === 'ar' ? 'جاري الاتصال بالغرفة...' : 'Connecting to room...');
    WiFi.connectToHost(target);
  },

  /* Auto-scan Subnet */
  autoScanSubnet() {
    toast(App.lang === 'ar' ? '🔍 جاري البحث عن الغرف في الشبكة...' : '🔍 Scanning for active rooms...');
    // Try Hotspot host first
    WiFi.connectToHost('192.168.43.1');
  },

  /* Connect to Host */
  connectToHost(ip) {
    WiFi.isClient = true;
    WiFi.isHost = false;
    WiFi.targetIp = ip;
    // Keep WiFi.enteredPin empty or unchanged so raw IP is never displayed in input!
    localStorage.setItem('qp_last_ip', ip);

    if (window.AndroidWiFi && window.AndroidWiFi.connectToServer) {
      try {
        window.AndroidWiFi.connectToServer(ip, WiFi.port);
      } catch (e) {
        toast('Connection error: ' + e);
      }
    } else {
      // Mock client
      setTimeout(() => {
        window.__wifiOnConnectedToHost();
      }, 300);
    }
  },

  /* Host Changes Player Count */
  setPlayerCount(np) {
    const limit = (WiFi.selectedGame === 'uno') ? 6 : 4;
    WiFi.maxPlayers = Math.max(2, Math.min(limit, np));
    WiFi.updateLobbyUI();
    WiFi.broadcastLobby();
  },

  /* Host Changes Board Size */
  setBoardSize(sz) {
    WiFi.boardSize = sz;
    localStorage.setItem('qp_board', sz);
    App.board = sz;
    if (WiFi.isHost) {
      WiFi.broadcastLobby();
    }
    WiFi.updateLobbyUI();
  },

  /* Send message to Host */
  sendToHost(msg) {
    const json = JSON.stringify(msg);
    if (window.AndroidWiFi && window.AndroidWiFi.sendToHost) {
      try { window.AndroidWiFi.sendToHost(json); } catch (e) {}
    }
  },

  /* Host broadcasts message to all connected clients; Client routes to Host */
  broadcast(msg) {
    if (!WiFi.isHost) {
      WiFi.sendToHost(msg);
      return;
    }
    const json = JSON.stringify(msg);
    if (window.AndroidWiFi && window.AndroidWiFi.broadcast) {
      try { window.AndroidWiFi.broadcast(json); } catch (e) {}
    }
  },

  /* Host sends updated lobby state */
  broadcastLobby() {
    WiFi.broadcast({
      type: 'LOBBY_UPDATE',
      selectedGame: WiFi.selectedGame,
      maxPlayers: WiFi.maxPlayers,
      boardSize: WiFi.boardSize,
      players: WiFi.players
    });
  },

  /* Host handles messages from Clients */
  handleHostIncoming(cid, msg) {
    if (msg.type === 'JOIN') {
      const expectedPin = (WiFi.getRoomPin() || '').trim();
      const enteredPin = (msg.pin || '').trim();
      if (expectedPin && enteredPin && enteredPin !== expectedPin) {
        if (window.AndroidWiFi && window.AndroidWiFi.sendToClient) {
          window.AndroidWiFi.sendToClient(cid, JSON.stringify({
            type: 'ERROR',
            message: (typeof App !== 'undefined' && App.lang === 'ar') ? '⚠️ رمز الغرفة غير صحيح! يرجى إدخال الرمز الصحيح.' : '⚠️ Incorrect Room PIN! Please check and try again.'
          }));
        }
        return;
      }

      // Find lowest available playerIndex >= 1
      let assignedIndex = -1;
      for (let i = 1; i < WiFi.maxPlayers; i++) {
        if (!WiFi.players.some(p => p.playerIndex === i)) {
          assignedIndex = i;
          break;
        }
      }

      if (assignedIndex === -1) {
        // Room full!
        if (window.AndroidWiFi && window.AndroidWiFi.sendToClient) {
          window.AndroidWiFi.sendToClient(cid, JSON.stringify({ type: 'ERROR', message: App.lang === 'ar' ? 'الغرفة ممتلئة!' : 'Room is full!' }));
        }
        return;
      }

      WiFi.clientCidMap[cid] = assignedIndex;
      WiFi.players.push({
        id: cid,
        playerIndex: assignedIndex,
        name: msg.name || `Player ${assignedIndex + 1}`,
        isHost: false
      });

      // Send WELCOME with assigned index to this specific client
      if (window.AndroidWiFi && window.AndroidWiFi.sendToClient) {
        window.AndroidWiFi.sendToClient(cid, JSON.stringify({
          type: 'WELCOME',
          playerIndex: assignedIndex,
          maxPlayers: WiFi.maxPlayers,
          boardSize: WiFi.boardSize,
          players: WiFi.players
        }));
      }

      WiFi.broadcastLobby();
      WiFi.updateLobbyUI();
      Snd.click();
    } else if (msg.type === 'MOVE_ACTION') {
      // Anti-Cheat: Validate that it is the sender's turn and valid move
      const s = App.state;
      if (!s || s.winner >= 0) return;
      const pIdx = WiFi.clientCidMap[cid];
      if (pIdx === undefined || pIdx !== msg.playerIndex || s.turn !== pIdx) {
        // Rejected cheat or out-of-turn action
        return;
      }

      let valid = false;
      if (msg.kind === 'move') {
        const legalMoves = Game.pawnMoves(s, pIdx);
        if (legalMoves.some(m => m.r === msg.r && m.c === msg.c)) {
          Game.movePawn(s, pIdx, msg.r, msg.c);
          valid = true;
          Snd.move();
        }
      } else if (msg.kind === 'wall') {
        if (Game.canPlaceWall(s, msg.o, msg.r, msg.c, pIdx)) {
          App.spawnWall(msg.o, msg.r, msg.c, pIdx);
          valid = true;
        }
      }

      if (valid) {
        Game.checkWin(s);
        s.turn = (s.turn + 1) % s.pawns.length;
        s.moveNo++;

        App.renderState();
        App.updateHUD();

        // Broadcast real-time RPC event to ALL clients
        if (msg.kind === 'wall') {
          WiFi.broadcast({
            type: 'WALL_PLACED',
            playerIndex: pIdx,
            o: msg.o,
            r: msg.r,
            c: msg.c,
            turn: s.turn,
            moveNo: s.moveNo,
            wallsLeft: s.wallsLeft
          });
        } else if (msg.kind === 'move') {
          WiFi.broadcast({
            type: 'PAWN_MOVED',
            playerIndex: pIdx,
            r: msg.r,
            c: msg.c,
            turn: s.turn,
            moveNo: s.moveNo
          });
        }

        // Broadcast authoritative state sync to everyone
        WiFi.broadcastStateSync();

        if (s.winner >= 0) {
          App.win(s.winner);
        }
      }
    } else if (msg.type === 'DOMINO_MOVE') {
      if (typeof Domino !== 'undefined' && Domino.active) {
        Domino.onNetworkMoveReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'DOMINO_DRAW') {
      if (typeof Domino !== 'undefined' && Domino.active) {
        Domino.onNetworkDrawReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'DOMINO_PASS') {
      if (typeof Domino !== 'undefined' && Domino.active) {
        Domino.onNetworkPassReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'CHESS_MOVE') {
      if (typeof ChessGame !== 'undefined' && ChessGame.active) {
        ChessGame.onNetworkMoveReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'CHESS_SELECT') {
      if (typeof ChessGame !== 'undefined' && ChessGame.active) {
        ChessGame.onNetworkSelectReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'DAMA_MOVE') {
      if (typeof DamaGame !== 'undefined' && DamaGame.active) {
        DamaGame.onNetworkMoveReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'UNO_MSG') {
      if (typeof Uno !== 'undefined' && Uno.active) {
        Uno.onNetworkMessageReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'CARROM_AIM') {
      if (typeof Carrom !== 'undefined' && Carrom.on) {
        Carrom.onNetworkAimReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'CARROM_SHOT') {
      if (typeof Carrom !== 'undefined' && Carrom.on) {
        Carrom.onNetworkShotReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'LUDO_ROLL') {
      if (typeof Ludo !== 'undefined' && Ludo.active) {
        Ludo.onNetworkRollReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'LUDO_MOVE') {
      if (typeof Ludo !== 'undefined' && Ludo.active) {
        Ludo.onNetworkMoveReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'SNAKES_ROLL') {
      if (typeof SL !== 'undefined' && SL.on) {
        SL.onNetworkRollReceived(msg);
        WiFi.broadcast(msg);
      }
    } else if (msg.type === 'PAWN_MOVED') {
      const s = App.state;
      if (s) {
        if (s.pawns[msg.playerIndex]) {
          s.pawns[msg.playerIndex].r = msg.r;
          s.pawns[msg.playerIndex].c = msg.c;
        }
        s.turn = msg.turn;
        s.moveNo = msg.moveNo;
        Snd.move();
        App.renderState();
        App.updateHUD();
        WiFi.broadcast(msg);
        WiFi.broadcastStateSync();
        if (s.turn === WiFi.myPlayerIndex) {
          Snd.ding();
          toast(App.lang === 'ar' ? '🔔 حان دورك الآن للعب!' : '🔔 It is your turn now!');
        }
      }
    } else if (msg.type === 'WALL_PLACED') {
      const s = App.state;
      if (s) {
        App.spawnWall(msg.o, msg.r, msg.c, msg.playerIndex);
        s.turn = msg.turn;
        s.moveNo = msg.moveNo;
        if (msg.wallsLeft) s.wallsLeft = msg.wallsLeft.slice();
        App.renderState();
        App.updateHUD();
        WiFi.broadcast(msg);
        WiFi.broadcastStateSync();
        if (s.turn === WiFi.myPlayerIndex) {
          Snd.ding();
          toast(App.lang === 'ar' ? '🔔 حان دورك الآن للعب!' : '🔔 It is your turn now!');
        }
      }
    } else if (msg.type === 'CLIENT_LEAVE') {
      WiFi.handleClientDisconnected(msg.playerIndex, msg.name);
    }
  },

  /* Client handles messages from Host */
  handleClientIncoming(msg) {
    if (msg.type === 'ERROR') {
      toast(msg.message || 'Error');
      WiFi.connected = false;
      WiFi.updateLobbyUI();
      return;
    }
    if (msg.type === 'RETURN_TO_LOBBY') {
      WiFi.cleanupAllGames();
      switchScreen('home');
      if (typeof App !== 'undefined' && App.buildHome) App.buildHome();
      let ov = document.getElementById('wifi-lobby-overlay');
      if (!ov) {
        ov = document.createElement('div');
        ov.id = 'wifi-lobby-overlay';
        document.body.appendChild(ov);
      }
      ov.className = 'overlay show';
      WiFi.renderLobby();
      WiFi.updateLobbyUI();
      toast((typeof App !== 'undefined' && App.lang === 'ar') ? '🔄 أعاد المضيف الجميع للغرفة لاختيار لعبة جديدة!' : 'Host returned everyone to lobby!');
      return;
    } else if (msg.type === 'HOST_QUIT') {
      WiFi.stop();
      WiFi.cleanupAllGames();
      switchScreen('home');
      if (typeof App !== 'undefined' && App.buildHome) App.buildHome();
      toast(msg.message || ((typeof App !== 'undefined' && App.lang === 'ar') ? 'أنهى المضيف الغرفة' : 'Host closed room'));
      return;
    }

    if (msg.type === 'WELCOME') {
      WiFi.myPlayerIndex = msg.playerIndex;
      if (msg.selectedGame) WiFi.selectedGame = msg.selectedGame;
      if (msg.selectedGame) WiFi.selectedGame = msg.selectedGame;
      WiFi.maxPlayers = msg.maxPlayers;
      WiFi.boardSize = msg.boardSize || 9;
      WiFi.players = msg.players;
      WiFi.updateLobbyUI();
    } else if (msg.type === 'LOBBY_UPDATE') {
      WiFi.maxPlayers = msg.maxPlayers;
      WiFi.boardSize = msg.boardSize || 9;
      WiFi.players = msg.players;
      WiFi.updateLobbyUI();
    } else if (msg.type === 'GAME_START') {
      WiFi.myPlayerIndex = msg.myPlayerIndex !== undefined ? msg.myPlayerIndex : WiFi.myPlayerIndex;
      WiFi.maxPlayers = msg.maxPlayers;
      WiFi.boardSize = msg.boardSize || 9;
      WiFi.launchGameAsClient(msg.state, msg.boardSize);
    } else if (msg.type === 'DOMINO_START') {
      const ov = document.getElementById('wifi-lobby-overlay');
      if (ov) ov.classList.remove('show');
      WiFi.maxPlayers = msg.maxPlayers;
      WiFi.myPlayerIndex = (WiFi.myPlayerIndex !== undefined && WiFi.myPlayerIndex !== 0) ? WiFi.myPlayerIndex : 1;
      if (typeof Domino !== 'undefined') {
        if (msg.hands && msg.boneyard) {
          Domino.launchWithSyncedState({
            mode: 'wifi',
            np: msg.maxPlayers,
            myPlayerIndex: WiFi.myPlayerIndex,
            target: msg.targetScore || 100,
            hands: msg.hands,
            boneyard: msg.boneyard,
            starter: msg.starter
          });
        } else {
          Domino.launch({ mode: 'wifi', np: msg.maxPlayers, target: msg.targetScore || 100 });
        }
      }
    } else if (msg.type === 'UNO_START') {
      const ov = document.getElementById('wifi-lobby-overlay');
      if (ov) ov.classList.remove('show');
      WiFi.maxPlayers = msg.maxPlayers;
      WiFi.myPlayerIndex = (WiFi.myPlayerIndex !== undefined && WiFi.myPlayerIndex !== 0) ? WiFi.myPlayerIndex : 1;
      if (typeof Uno !== 'undefined') {
        if (msg.hands && msg.drawPile && msg.firstCard) {
          Uno.launchWithSyncedState({
            mode: 'wifi',
            np: msg.maxPlayers,
            myPlayerIndex: WiFi.myPlayerIndex,
            target: msg.targetScore || 500,
            hands: msg.hands,
            drawPile: msg.drawPile,
            firstCard: msg.firstCard,
            starter: msg.starter || 0
          });
        } else {
          Uno.launch({ mode: 'wifi', np: msg.maxPlayers, target: msg.targetScore || 500 });
        }
      }
    } else if (msg.type === 'SNAKES_START') {
      const ov = document.getElementById('wifi-lobby-overlay');
      if (ov) ov.classList.remove('show');
      WiFi.maxPlayers = msg.maxPlayers || 2;
      WiFi.myPlayerIndex = (WiFi.myPlayerIndex !== undefined && WiFi.myPlayerIndex !== 0) ? WiFi.myPlayerIndex : 1;
      if (typeof SL !== 'undefined') {
        SL.mode = 'wifi';
        SL.myPlayerIndex = WiFi.myPlayerIndex;
        SL.start('wifi', msg.maxPlayers || 2);
      } else if (typeof Snakes !== 'undefined') {
        Snakes.mode = 'wifi';
        Snakes.myPlayerIndex = WiFi.myPlayerIndex;
        Snakes.start('wifi', msg.maxPlayers || 2);
      }
    } else if (msg.type === 'CARROM_START') {
      const ov = document.getElementById('wifi-lobby-overlay');
      if (ov) ov.classList.remove('show');
      WiFi.maxPlayers = 2;
      WiFi.myPlayerIndex = 1;
      if (typeof Carrom !== 'undefined') {
        Carrom.mode = 'wifi';
        Carrom.myPlayerIndex = 1;
        Carrom.launch({ mode: 'wifi', myPlayerIndex: 1 });
      }
    } else if (msg.type === 'LUDO_START') {
      const ov = document.getElementById('wifi-lobby-overlay');
      if (ov) ov.classList.remove('show');
      WiFi.maxPlayers = msg.maxPlayers || 2;
      WiFi.myPlayerIndex = (WiFi.myPlayerIndex !== undefined && WiFi.myPlayerIndex !== 0) ? WiFi.myPlayerIndex : 1;
      if (typeof Ludo !== 'undefined') {
        Ludo.mode = 'wifi';
        Ludo.np = msg.maxPlayers || 2;
        Ludo.myPlayerIndex = WiFi.myPlayerIndex;
        Ludo.startMatch();
      }
    } else if (msg.type === 'CARROM_SHOT') {
      if (typeof Carrom !== 'undefined' && Carrom.on) {
        Carrom.onNetworkShotReceived(msg);
      }
    } else if (msg.type === 'LUDO_ROLL') {
      if (typeof Ludo !== 'undefined' && Ludo.active) {
        Ludo.onNetworkRollReceived(msg);
      }
    } else if (msg.type === 'LUDO_MOVE') {
      if (typeof Ludo !== 'undefined' && Ludo.active) {
        Ludo.onNetworkMoveReceived(msg);
      }
    } else if (msg.type === 'SNAKES_ROLL') {
      if (typeof SL !== 'undefined' && SL.on) {
        SL.onNetworkRollReceived(msg);
      }
    } else if (msg.type === 'GAME_SELECTED') {
      WiFi.selectedGame = msg.selectedGame;
      WiFi.updateLobbyUI();
    } else if (msg.type === 'DAMA_START') {
      const ov = document.getElementById('wifi-lobby-overlay');
      if (ov) ov.classList.remove('show');
      if (typeof DamaGame !== 'undefined') {
        DamaGame.mode = 'wifi';
        DamaGame.playerColor = 'b'; // Client plays Black
        DamaGame.startMatch();
        toast(App.lang === 'ar' ? '🚀 بدأت مباراة الداما!' : '🚀 Dama match started!');
      }
      return;
    } else if (msg.type === 'CHESS_START') {
      const ov = document.getElementById('wifi-lobby-overlay');
      if (ov) ov.classList.remove('show');
      WiFi.maxPlayers = 2;
      if (typeof ChessGame !== 'undefined') {
        ChessGame.mode = 'wifi';
        ChessGame.playerColor = 'b';
        ChessGame.startMatch();
      }
    } else if (msg.type === 'DOMINO_MOVE') {
      if (typeof Domino !== 'undefined' && Domino.active) {
        Domino.onNetworkMoveReceived(msg);
      }
    } else if (msg.type === 'DOMINO_DRAW') {
      if (typeof Domino !== 'undefined' && Domino.active) {
        Domino.onNetworkDrawReceived(msg);
      }
    } else if (msg.type === 'DOMINO_SYNC') {
      if (typeof Domino !== 'undefined' && Domino.active) {
        Domino.onNetworkSyncReceived(msg);
      }
    } else if (msg.type === 'DOMINO_PASS') {
      if (typeof Domino !== 'undefined' && Domino.active) {
        Domino.onNetworkPassReceived(msg);
      }
    } else if (msg.type === 'CHESS_MOVE') {
      if (typeof ChessGame !== 'undefined' && ChessGame.active) {
        ChessGame.onNetworkMoveReceived(msg);
      }
    } else if (msg.type === 'CHESS_SELECT') {
      if (typeof ChessGame !== 'undefined' && ChessGame.active) {
        ChessGame.onNetworkSelectReceived(msg);
      }
    } else if (msg.type === 'CARROM_AIM') {
      if (typeof Carrom !== 'undefined' && Carrom.on) {
        Carrom.onNetworkAimReceived(msg);
      }
    } else if (msg.type === 'MP_GAME_OVER') {
      WiFi.showMultiplayerGameOver(msg.opts);
    } else if (msg.type === 'DAMA_MOVE') {
      if (typeof DamaGame !== 'undefined' && DamaGame.active) {
        DamaGame.onNetworkMoveReceived(msg);
      }
    } else if (msg.type === 'UNO_MSG') {
      if (typeof Uno !== 'undefined' && Uno.active) {
        Uno.onNetworkMessageReceived(msg);
      }
    } else if (msg.type === 'WALL_PLACED') {
      const s = App.state;
      if (s) {
        App.spawnWall(msg.o, msg.r, msg.c, msg.playerIndex);
        s.turn = msg.turn;
        s.moveNo = msg.moveNo;
        if (msg.wallsLeft) s.wallsLeft = msg.wallsLeft.slice();
        App.renderState();
        App.updateHUD();
        if (s.turn === WiFi.myPlayerIndex) {
          Snd.ding();
          toast(App.lang === 'ar' ? '🔔 حان دورك الآن للعب!' : '🔔 It is your turn now!');
        }
      }
    } else if (msg.type === 'PAWN_MOVED') {
      const s = App.state;
      if (s) {
        if (s.pawns[msg.playerIndex]) {
          s.pawns[msg.playerIndex].r = msg.r;
          s.pawns[msg.playerIndex].c = msg.c;
        }
        s.turn = msg.turn;
        s.moveNo = msg.moveNo;
        Snd.move();
        App.renderState();
        App.updateHUD();
        if (s.turn === WiFi.myPlayerIndex) {
          Snd.ding();
          toast(App.lang === 'ar' ? '🔔 حان دورك الآن للعب!' : '🔔 It is your turn now!');
        }
      }
    } else if (msg.type === 'STATE_SYNC') {
      WiFi.applySyncedState(msg.state);
    } else if (msg.type === 'ERROR') {
      toast(msg.message);
      WiFi.stop();
    }
  },

  /* Host Launches Game */

  /* ---------------- MULTIPLAYER GAME LAUNCHERS FOR HOST ---------------- */
  launchUnoAsHost() {
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    if (typeof Uno === 'undefined') return;
    Uno.mode = 'wifi';
    Uno.myPlayerIndex = 0;

    const deck = Uno.createFullDeck();
    const np = Math.max(2, Math.min(6, WiFi.maxPlayers || 2));
    const hands = Array.from({ length: np }, () => []);
    for (let i = 0; i < 7; i++) {
      for (let p = 0; p < np; p++) {
        if (deck.length > 0) hands[p].push(deck.pop());
      }
    }

    // Flip top card for discard pile (must not be wild4)
    let firstCard = deck.pop();
    while (firstCard && firstCard.type === 'wild4') {
      deck.unshift(firstCard);
      firstCard = deck.pop();
    }

    const starter = 0;

    // Broadcast to clients
    WiFi.broadcast({
      type: 'UNO_START',
      maxPlayers: np,
      targetScore: 500,
      hands: hands,
      drawPile: deck,
      firstCard: firstCard,
      starter: starter
    });

    // Launch on Host
    Uno.launchWithSyncedState({
      mode: 'wifi',
      np: np,
      myPlayerIndex: 0,
      target: 500,
      hands: hands,
      drawPile: deck,
      firstCard: firstCard,
      starter: starter
    });
  },

  launchDominoAsHost() {
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    if (typeof Domino === 'undefined') return;
    Domino.mode = 'wifi';
    Domino.myPlayerIndex = 0;

    const deck = Domino.shuffle(Domino.createFullDeck());
    const np = WiFi.maxPlayers || 2;
    const hands = Array.from({ length: np }, () => []);
    for (let i = 0; i < 7; i++) {
      for (let p = 0; p < np; p++) {
        if (deck.length > 0) hands[p].push(deck.pop());
      }
    }
    const boneyard = deck;

    let starter = 0;
    let bestDouble = -1;
    let bestTileSum = -1;
    for (let p = 0; p < np; p++) {
      for (const t of hands[p]) {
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

    WiFi.broadcast({
      type: 'DOMINO_START',
      maxPlayers: np,
      targetScore: 100,
      hands: hands,
      boneyard: boneyard,
      starter: starter
    });

    Domino.launchWithSyncedState({
      mode: 'wifi',
      np: np,
      myPlayerIndex: 0,
      target: 100,
      hands: hands,
      boneyard: boneyard,
      starter: starter
    });
  },

  launchSnakesAsHost() {
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    WiFi.broadcast({
      type: 'SNAKES_START',
      maxPlayers: WiFi.maxPlayers || 2
    });

    if (typeof SL !== 'undefined') {
      SL.mode = 'wifi';
      SL.myPlayerIndex = 0;
      SL.start('wifi', WiFi.maxPlayers || 2);
    } else if (typeof Snakes !== 'undefined') {
      Snakes.mode = 'wifi';
      Snakes.myPlayerIndex = 0;
      Snakes.start('wifi', WiFi.maxPlayers || 2);
    }
  },

  launchCarromAsHost() {
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    WiFi.broadcast({
      type: 'CARROM_START',
      maxPlayers: 2
    });

    if (typeof Carrom !== 'undefined') {
      Carrom.mode = 'wifi';
      Carrom.myPlayerIndex = 0;
      Carrom.launch({ mode: 'wifi', myPlayerIndex: 0 });
    }
  },

  launchLudoAsHost() {
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    WiFi.broadcast({
      type: 'LUDO_START',
      maxPlayers: WiFi.maxPlayers || 2
    });

    if (typeof Ludo !== 'undefined') {
      Ludo.mode = 'wifi';
      Ludo.np = WiFi.maxPlayers || 2;
      Ludo.myPlayerIndex = 0;
      Ludo.startMatch();
    }
  },

  launchChessAsHost() {
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    WiFi.broadcast({
      type: 'CHESS_START',
      maxPlayers: 2
    });

    if (typeof ChessGame !== 'undefined') {
      ChessGame.mode = 'wifi';
      ChessGame.playerColor = 'w';
      ChessGame.startMatch();
      toast(App.lang === 'ar' ? '🚀 بدأت مباراة الشطرنج! دورك (القطع البيضاء ⚪)' : '🚀 Chess match started! Your turn (White ⚪)');
    }
  },

  launchDamaAsHost() {
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    WiFi.broadcast({
      type: 'DAMA_START',
      maxPlayers: 2
    });

    if (typeof DamaGame !== 'undefined') {
      DamaGame.mode = 'wifi';
      DamaGame.playerColor = 'w';
      DamaGame.startMatch();
      toast(App.lang === 'ar' ? '🚀 بدأت مباراة الداما! دورك (القطع البيضاء ⚪)' : '🚀 Dama match started! Your turn (White ⚪)');
    }
  },

  launchGameAsHost() {
    if (WiFi.players.length < 2) return;
    WiFi.maxPlayers = Math.max(2, WiFi.players.length);

    App.mode = 'wifi';
    App.np = WiFi.maxPlayers;
    App.board = WiFi.boardSize || 9;

    // Names
    const names = [];
    for (let i = 0; i < WiFi.maxPlayers; i++) {
      const p = WiFi.players.find(x => x.playerIndex === i);
      names.push(p ? p.name : `Player ${i + 1}`);
    }
    App.names[WiFi.maxPlayers] = names;

    const skins = Array(WiFi.maxPlayers).fill('classic');
    App.state = Game.newState(App.board, 'classic', WiFi.maxPlayers, skins, { mode: 'wifi' });

    // Close lobby modal
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    // Broadcast GAME_START to all clients with serialized initial state and boardSize
    for (const [cidStr, pIdx] of Object.entries(WiFi.clientCidMap)) {
      const cid = +cidStr;
      if (window.AndroidWiFi && window.AndroidWiFi.sendToClient) {
        window.AndroidWiFi.sendToClient(cid, JSON.stringify({
          type: 'GAME_START',
          myPlayerIndex: pIdx,
          maxPlayers: WiFi.maxPlayers,
          boardSize: App.board,
          state: WiFi.serializeState(App.state)
        }));
      }
    }

    // Launch UI
    switchScreen('game');
    App.buildGameUI();
    App.layout();
    App.applyRotation();
    App.renderAll();
    App.layout();
    App.updateHUD();
    toast(App.lang === 'ar' ? '🎮 بدأت المباراة! دور البيدق الأخضر 🟢' : '🎮 Game started! Green player turn 🟢');
  },

  /* Client Launches Game */
  launchGameAsClient(serializedState, bSize) {
    App.mode = 'wifi';
    App.np = WiFi.maxPlayers;
    App.board = bSize || WiFi.boardSize || 9;

    // Names
    const names = [];
    for (let i = 0; i < WiFi.maxPlayers; i++) {
      const p = WiFi.players.find(x => x.playerIndex === i);
      names.push(p ? p.name : `Player ${i + 1}`);
    }
    App.names[WiFi.maxPlayers] = names;

    // Close lobby modal
    const ov = document.getElementById('wifi-lobby-overlay');
    if (ov) ov.classList.remove('show');

    // Create state mirroring host
    const skins = Array(WiFi.maxPlayers).fill('classic');
    App.state = Game.newState(App.board, 'classic', WiFi.maxPlayers, skins, { mode: 'wifi' });
    WiFi.deserializeInto(serializedState, App.state);

    switchScreen('game');
    App.buildGameUI();
    App.layout();
    App.applyRotation();
    App.renderAll();
    App.layout();
    App.updateHUD();

    const myColor = App.lang === 'ar' ? WiFi.colorNamesAr[WiFi.myPlayerIndex] : WiFi.colorNamesEn[WiFi.myPlayerIndex];
    toast(App.lang === 'ar' ? `🎮 أنت اللاعب ${myColor} ${WiFi.icons[WiFi.myPlayerIndex]}` : `🎮 You are ${myColor} ${WiFi.icons[WiFi.myPlayerIndex]}`);
  },

  /* Host broadcasts authoritative state */
  broadcastStateSync() {
    if (!WiFi.isHost) return;
    WiFi.broadcast({
      type: 'STATE_SYNC',
      state: WiFi.serializeState(App.state)
    });
  },

  /* Apply received state on client */
  applySyncedState(serializedState) {
    if (!App.state) return;
    const oldTurn = App.state.turn;
    WiFi.deserializeInto(serializedState, App.state);

    App.renderState();
    App.updateHUD();

    if (App.state.winner >= 0) {
      App.win(App.state.winner);
    } else {
      if (App.state.turn !== oldTurn) {
        if (App.state.turn === WiFi.myPlayerIndex) {
          Snd.ding();
          toast(App.lang === 'ar' ? '🔔 حان دورك الآن للعب!' : '🔔 It is your turn now!');
        }
      }
    }
  },

  serializeState(s) {
    return {
      turn: s.turn,
      moveNo: s.moveNo,
      winner: s.winner,
      pawns: s.pawns.map(p => ({ r: p.r, c: p.c })),
      vh: Array.from(s.vh),
      vv: Array.from(s.vv),
      owner: Object.assign({}, s.owner),
      wallsLeft: s.wallsLeft.slice()
    };
  },

  deserializeInto(src, dest) {
    dest.turn = src.turn;
    dest.moveNo = src.moveNo;
    dest.winner = src.winner;
    dest.pawns = src.pawns.map(p => ({ r: p.r, c: p.c }));
    dest.vh = new Set(src.vh);
    dest.vv = new Set(src.vv);
    dest.owner = Object.assign({}, src.owner);
    dest.wallsLeft = src.wallsLeft.slice();
  },

  /* Stop network & clean up */
  
  /* Confirmation Dialog before starting match as Host */
  showHostStartConfirmation(onConfirm) {
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    let ov = document.getElementById('wifi-confirm-start-modal');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'wifi-confirm-start-modal';
      ov.className = 'overlay show';
      document.body.appendChild(ov);
    } else {
      ov.className = 'overlay show';
    }

    ov.innerHTML = `
      <div class="confirm-card" style="max-width:310px; border-radius:22px; padding:22px 18px 20px; text-align:center; background:radial-gradient(circle at 50% 0%, #1e293b 0%, #0f172a 100%); border:1.5px solid rgba(245,158,11,0.5); box-shadow:0 20px 50px rgba(0,0,0,0.85);">
        <div style="font-size:36px; margin-bottom:8px;">🚀</div>
        <h2 style="font-size:20px; font-weight:800; color:#ffffff; margin:0 0 6px;">${isAr ? 'هل تريد البدء؟' : 'Ready to Start?'}</h2>
        <div style="font-size:13px; font-weight:700; color:#38bdf8; margin-bottom:18px;">
          ${isAr ? 'اللاعبون المنضمون: ' : 'Connected Players: '} (${WiFi.players.length} ${isAr ? 'لاعبين' : 'players'})
        </div>
        <div style="display:flex; gap:10px; width:100%;">
          <button class="primary-btn" id="btn-conf-start" style="flex:1; padding:10px 14px; font-size:13px; font-weight:800; background:linear-gradient(180deg, #fbbf24, #d97706); color:#0f172a; border-radius:10px;">
            <span>✓ ${isAr ? 'موافق' : 'Start'}</span>
          </button>
          <button class="ghost-btn" id="btn-conf-wait" style="flex:1; padding:10px 14px; font-size:13px; font-weight:700; border-radius:10px;">
            <span>⏳ ${isAr ? 'انتظار أكثر' : 'Wait More'}</span>
          </button>
        </div>
      </div>
    `;

    ov.querySelector('#btn-conf-start').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
      if (onConfirm) onConfirm();
    };

    ov.querySelector('#btn-conf-wait').onclick = () => {
      if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
      ov.classList.remove('show');
    };
  },

  showMultiplayerGameOver(opts) {
    if (!WiFi.active) return;
    const isAr = (typeof App !== 'undefined' ? App.lang : 'ar') === 'ar';
    let ov = document.getElementById('wifi-game-over-modal');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'wifi-game-over-modal';
      document.body.appendChild(ov);
    }
    ov.className = 'overlay show';
    ov.style.zIndex = '99999';

    // Broadcast to peer if host
    if (WiFi.isHost && !opts._fromPeer) {
      WiFi.broadcast({
        type: 'MP_GAME_OVER',
        opts: Object.assign({}, opts, {
          isWinner: !opts.isWinner && !opts.isDraw,
          _fromPeer: true
        })
      });
    }

    const isHost = WiFi.isHost;
    const isWinner = opts.isWinner;
    const isDraw = opts.isDraw;

    let icon = isDraw ? '🤝' : (isWinner ? '🏆' : '💔');
    let title = isDraw 
      ? (isAr ? 'تعادل رائع!' : 'It\'s a Draw!')
      : (isWinner ? (isAr ? 'مبروك الفوز!' : 'Victory!') : (isAr ? 'حظ أوفر!' : 'Defeat!'));
    let sub = isDraw
      ? (isAr ? 'انتهت المباراة بالتعادل بين الطرفين' : 'Match ended in a draw')
      : (isWinner ? (isAr ? 'أحسنت! حققت فوزاً مستحقاً' : 'Well played! You won the match') : (isAr ? `فاز اللاعب: ${opts.winnerName || ''}` : `Winner: ${opts.winnerName || ''}`));

    let contentHtml = `
      <div class="confirm-card" style="max-width:320px; border-radius:24px; padding:26px 20px 22px; text-align:center; background:radial-gradient(circle at 50% 0%, #1e293b 0%, #0b1120 100%); border:1.5px solid ${isWinner ? 'rgba(34,197,94,0.5)' : (isDraw ? 'rgba(56,189,248,0.5)' : 'rgba(239,68,68,0.4)')}; box-shadow:0 25px 60px rgba(0,0,0,0.9);">
        <div style="font-size:46px; margin-bottom:10px; filter:drop-shadow(0 4px 12px rgba(0,0,0,0.4));">${icon}</div>
        <h2 style="font-size:22px; font-weight:800; color:#ffffff; margin:0 0 6px;">${title}</h2>
        <p style="font-size:14px; font-weight:600; color:#94a3b8; margin:0 0 16px;">${sub}</p>
        ${opts.scoreText ? `<div style="font-size:13px; font-weight:700; color:#38bdf8; background:rgba(56,189,248,0.1); border:1px solid rgba(56,189,248,0.25); border-radius:12px; padding:8px 12px; margin-bottom:18px;">${opts.scoreText}</div>` : ''}
    `;

    if (isHost) {
      // Host has EXACTLY TWO buttons: Rematch and Choose Another Game
      contentHtml += `
        <div style="display:flex; flex-direction:column; gap:10px; width:100%;">
          <button class="primary-btn" id="btn-mp-rematch" style="width:100%; padding:12px 16px; font-size:14px; font-weight:800; background:linear-gradient(180deg, #22c55e, #16a34a); color:#ffffff; border-radius:12px; box-shadow:0 4px 14px rgba(34,197,94,0.35);">
            <span>🔄 ${isAr ? 'إعادة اللعب' : 'Rematch'}</span>
          </button>
          <button class="ghost-btn" id="btn-mp-lobby" style="width:100%; padding:11px 16px; font-size:13px; font-weight:700; border-radius:12px; background:rgba(255,255,255,0.06); border:1px solid rgba(255,255,255,0.15); color:#e2e8f0;">
            <span>🎮 ${isAr ? 'اختيار لعبة أخرى' : 'Choose Another Game'}</span>
          </button>
        </div>
      `;
    } else {
      // Client has ZERO action buttons!
      contentHtml += `
        <div style="padding:14px; border-radius:14px; background:rgba(255,255,255,0.04); border:1px dashed rgba(255,255,255,0.15);">
          <div style="display:inline-block; animation:spin 2s linear infinite; font-size:18px; margin-bottom:6px;">⏳</div>
          <div style="font-size:13px; font-weight:700; color:#f59e0b;">
            ${isAr ? 'بانتظار مضيف الغرفة...' : 'Waiting for room host...'}
          </div>
          <div style="font-size:11px; color:#64748b; margin-top:4px;">
            ${isAr ? '(المضيف يقرر إعادة اللعب أو اختيار لعبة أخرى)' : '(Host will choose rematch or lobby)'}
          </div>
        </div>
      `;
    }

    contentHtml += `</div>`;
    ov.innerHTML = contentHtml;

    if (isHost) {
      const rematchBtn = ov.querySelector('#btn-mp-rematch');
      if (rematchBtn) {
        rematchBtn.onclick = () => {
          if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
          WiFi.hideMultiplayerGameOver();
          const game = opts.gameKey || WiFi.selectedGame;
          if (game === 'uno') WiFi.launchUnoAsHost();
          else if (game === 'domino') WiFi.launchDominoAsHost();
          else if (game === 'snakes') WiFi.launchSnakesAsHost();
          else if (game === 'carrom') WiFi.launchCarromAsHost();
          else if (game === 'ludo') WiFi.launchLudoAsHost();
          else if (game === 'chess') WiFi.launchChessAsHost();
          else if (game === 'dama') WiFi.launchDamaAsHost();
          else WiFi.launchGameAsHost();
        };
      }
      const lobbyBtn = ov.querySelector('#btn-mp-lobby');
      if (lobbyBtn) {
        lobbyBtn.onclick = () => {
          if (typeof Snd !== 'undefined' && Snd.click) Snd.click();
          WiFi.hideMultiplayerGameOver();
          WiFi.broadcast({ type: 'RETURN_TO_LOBBY' });
          WiFi.returnToLobby();
        };
      }
    }
  },

  hideMultiplayerGameOver() {
    const ov = document.getElementById('wifi-game-over-modal');
    if (ov) ov.classList.remove('show');
  },

  stop() {
    if (WiFi._ipPollTimer) {
      clearInterval(WiFi._ipPollTimer);
      WiFi._ipPollTimer = null;
    }
    WiFi.active = false;
    WiFi.isHost = false;
    WiFi.isClient = false;
    WiFi.connected = false;
    WiFi.players = [];
    WiFi.clientCidMap = {};

    if (window.AndroidWiFi && window.AndroidWiFi.stopAll) {
      try { window.AndroidWiFi.stopAll(); } catch (e) {}
    }
  }
};

window.addEventListener('DOMContentLoaded', () => WiFi.init());
