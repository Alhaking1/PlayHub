/* ===== Quoridor Pro — Deluxe Audio Engine =====
   Soothing, gentle, organic WebAudio synthesis with warm filters.
   Zero ear fatigue. Tailored sound profiles for Quoridor, UNO, Dominoes, and Snakes & Ladders.
*/
const Snd = {
  ctx: null,
  musicOn: localStorage.getItem('qp_music') !== '0',
  muted: localStorage.getItem('qp_sfx') === '0',
  stepsMuted: false,
  musicGain: null,
  musicFilter: null,
  _musicTimer: null,
  _osc: [],

  setSfx(val) {
    Snd.muted = !val;
    localStorage.setItem('qp_sfx', val ? '1' : '0');
    if (typeof App !== 'undefined') App.sfxMuted = !val;
    Snd.ensure();
    if (val) Snd.click();
  },

  setMusic(val) {
    Snd.musicOn = !!val;
    localStorage.setItem('qp_music', Snd.musicOn ? '1' : '0');
    Snd.ensure();
    if (Snd.musicGain) {
      Snd.musicGain.gain.setValueAtTime(Snd.musicOn ? 0.045 : 0, (Snd.ctx ? Snd.ctx.currentTime : 0));
    }
    if (!Snd.musicOn) {
      if (Snd._osc) {
        Snd._osc.forEach(o => { try { o.stop(); } catch (e) {} });
        Snd._osc = [];
      }
    } else {
      Snd.startMusic();
    }
  },

  init() { return Snd.ensure(); },

  ensure() {
    if (!Snd.ctx) {
      try {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          Snd.ctx = new AudioCtx();

          // Warm master lowpass filter to eliminate any piercing highs
          Snd.musicFilter = Snd.ctx.createBiquadFilter();
          Snd.musicFilter.type = 'lowpass';
          Snd.musicFilter.frequency.value = 680;
          Snd.musicFilter.Q.value = 0.9;

          Snd.musicGain = Snd.ctx.createGain();
          Snd.musicGain.gain.value = Snd.musicOn ? 0.045 : 0;

          Snd.musicFilter.connect(Snd.musicGain);
          Snd.musicGain.connect(Snd.ctx.destination);

          if (Snd.musicOn) Snd.startMusic();
        }
      } catch (e) {}
    }
    if (Snd.ctx && Snd.ctx.state === 'suspended') {
      try { Snd.ctx.resume(); } catch (_) {}
    }
    return Snd.ctx;
  },

  /* Gentle, soothing sine tone with soft cosine envelope */
  blip(freq, dur, type = 'sine', vol = 0.08) {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx;
      const now = c.currentTime;
      const o = c.createOscillator();
      const g = c.createGain();

      o.type = type;
      o.frequency.setValueAtTime(freq, now);

      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(vol, now + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      o.connect(g);
      g.connect(c.destination);

      o.start(now);
      o.stop(now + dur + 0.05);
    } catch (e) {}
  },

  blipAt(freq, dur, type, vol, when) {
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx;
      const o = c.createOscillator();
      const g = c.createGain();

      o.type = type || 'sine';
      o.frequency.setValueAtTime(freq, when);

      g.gain.setValueAtTime(0.0001, when);
      g.gain.linearRampToValueAtTime(vol || 0.08, when + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

      o.connect(g);
      g.connect(c.destination);

      o.start(when);
      o.stop(when + dur + 0.05);
    } catch (e) {}
  },

  /* Soft filtered noise burst for cards, dice, tiles */
  burst(when, dur, f0, f1, vol = 0.08, Q = 3) {
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx;
      const n = Math.max(64, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, n, c.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.4));

      const src = c.createBufferSource();
      src.buffer = buf;

      const bp = c.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = Q;
      bp.frequency.setValueAtTime(f0, when);
      bp.frequency.exponentialRampToValueAtTime(Math.max(60, f1), when + dur);

      const g = c.createGain();
      g.gain.setValueAtTime(vol, when);
      g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

      src.connect(bp);
      bp.connect(g);
      g.connect(c.destination);

      src.start(when);
      src.stop(when + dur + 0.02);
    } catch (e) {}
  },

  /* ========================================================
     1. QUORIDOR SFX: Warm Acoustic Wood & Golden Chimes
     ======================================================== */
  // Pawn Movement: Gentle wooden pawn tap on board
  move() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.07);

      gain.gain.setValueAtTime(0.07, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);

      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.08);
    } catch (e) {}
  },

  // Wall Placement: Solid, warm wooden barrier thud
  wall() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx;
      const t = c.currentTime;
      // Soft wood snap
      Snd.burst(t, 0.04, 600, 200, 0.08, 2);
      // Low warm wood thud
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(80, t + 0.11);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.12);
    } catch (e) {}
  },

  // UI Tap / Click: Soft muted tap
  click() {
    Snd.blip(540, 0.035, 'sine', 0.05);
  },

  // Victory: Calm, majestic golden harp arpeggio
  win() {
    if (!Snd.ctx || Snd.muted) return;
    const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
    notes.forEach((f, i) => {
      setTimeout(() => Snd.blip(f, 0.35, 'sine', 0.07), i * 140);
    });
  },

  // Defeat / Loss: Gentle mellow descending chime (never harsh)
  lose() {
    if (!Snd.ctx || Snd.muted) return;
    const notes = [440, 392, 330];
    notes.forEach((f, i) => {
      setTimeout(() => Snd.blip(f, 0.35, 'sine', 0.06), i * 160);
    });
  },

  heart() {
    Snd.blip(55, 0.12, 'sine', 0.15);
    setTimeout(() => Snd.blip(45, 0.15, 'sine', 0.12), 160);
  },

  /* ========================================================
     2. UNO SFX: Smooth Paper Card Flicks & Gentle Bells
     ======================================================== */
  cardDraw() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const t = Snd.ctx.currentTime;
      // Satisfying fast aerodynamic whoosh + crisp card flick
      Snd.burst(t, 0.07, 2400, 500, 0.15, 2.2);
      Snd.blipAt(720, 0.035, 'triangle', 0.18, t + 0.015);
      Snd.blipAt(1200, 0.02, 'sine', 0.10, t + 0.03);
    } catch (_) {}
  },

  cardPlay() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const t = Snd.ctx.currentTime;
      // Punchy 3D table impact slap + resonant tactile thud + bright pop
      Snd.burst(t, 0.045, 3200, 360, 0.22, 2.0);
      Snd.blipAt(190, 0.06, 'triangle', 0.24, t);
      Snd.blipAt(520, 0.07, 'sine', 0.14, t + 0.015);
      Snd.blipAt(880, 0.05, 'sine', 0.08, t + 0.03);
    } catch (_) {}
  },

  cardSpecial() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const t = Snd.ctx.currentTime;
      // Power-up action chime for Skip, Reverse, Draw2, Wild4
      Snd.blipAt(587.33, 0.10, 'triangle', 0.18, t);
      Snd.blipAt(880.00, 0.15, 'sine', 0.20, t + 0.05);
      Snd.blipAt(1174.66, 0.22, 'sine', 0.16, t + 0.11);
    } catch (_) {}
  },

  unoCall() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const t = Snd.ctx.currentTime;
      // Triumphant energetic brassy fanfare [C5, E5, G5, C6]
      const fanfare = [
        { f: 523.25, d: 0.12, del: 0.00, vol: 0.22 },
        { f: 659.25, d: 0.12, del: 0.08, vol: 0.24 },
        { f: 783.99, d: 0.14, del: 0.16, vol: 0.26 },
        { f: 1046.50, d: 0.38, del: 0.24, vol: 0.30 }
      ];
      fanfare.forEach(n => {
        Snd.blipAt(n.f, n.d, 'triangle', n.vol, t + n.del);
        Snd.blipAt(n.f * 1.5, n.d * 0.7, 'sine', n.vol * 0.45, t + n.del);
      });
    } catch (_) {}
  },

  challengeSuccess() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const t = Snd.ctx.currentTime;
      const fanfare = [523.25, 659.25, 783.99, 1046.50, 1318.51];
      fanfare.forEach((f, i) => {
        Snd.blipAt(f, 0.20, 'sine', 0.18, t + i * 0.07);
      });
    } catch (_) {}
  },

  challengeFail() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const t = Snd.ctx.currentTime;
      const notes = [330, 293.66, 246.94, 220];
      notes.forEach((f, i) => {
        Snd.blipAt(f, 0.18, 'sawtooth', 0.10, t + i * 0.08);
      });
    } catch (_) {}
  },

  wildColor() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const t = Snd.ctx.currentTime;
      // Magical sparkling prismatic crystal chimes
      const chimes = [659.25, 830.61, 987.77, 1318.51, 1661.22];
      chimes.forEach((f, i) => {
        Snd.blipAt(f, 0.18, 'sine', 0.16, t + i * 0.045);
        Snd.blipAt(f * 2, 0.12, 'sine', 0.08, t + i * 0.045 + 0.01);
      });
    } catch (_) {}
  },

  colorSelect() { Snd.wildColor(); },
  uno() { Snd.unoCall(); },

  /* ========================================================
     3. DOMINOES SFX: Authentic Ceramic / Ivory Tile Clacks
     ======================================================== */
  domino() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx;
      const t = c.currentTime + 0.003;

      // Authentic double-tap ceramic click
      Snd.burst(t, 0.02, 1400, 700, 0.09, 4);
      Snd.burst(t + 0.025, 0.022, 1100, 500, 0.07, 3);

      // Low table bone resonance
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.06);
      g.gain.setValueAtTime(0.08, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      osc.connect(g);
      g.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.07);
    } catch (e) {}
  },

  tileSnap() { Snd.domino(); },

  tileDraw() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    const t = Snd.ctx.currentTime;
    Snd.burst(t, 0.08, 900, 350, 0.07, 2);
  },

  turnAlert() {
    Snd.blip(587.33, 0.08, 'sine', 0.06);
  },

  /* ========================================================
     4. SNAKES & LADDERS SFX: Woody Tumbling & Kalimba
     ======================================================== */
  // Natural tumbling dice on wood
  dice() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    const c = Snd.ctx;
    const now = c.currentTime + 0.005;
    const cadence = [0, 0.05, 0.11, 0.19, 0.29];
    cadence.forEach((delay, idx) => {
      const at = now + delay;
      const vol = Math.max(0.03, 0.08 - idx * 0.012);
      Snd.burst(at, 0.018, 1200 + Math.random() * 300, 400, vol, 3);
      Snd.blipAt(180 + Math.random() * 40, 0.03, 'sine', vol * 0.7, at);
    });
  },

  // Ladder: Calming ascending kalimba chimes
  ladder() {
    if (!Snd.ctx || Snd.muted) return;
    const notes = [392, 493.88, 587.33, 783.99]; // G4, B4, D5, G5
    notes.forEach((f, i) => {
      setTimeout(() => Snd.blip(f, 0.24, 'sine', 0.07), i * 90);
    });
  },

  // Snake Slide: Soft, playful, friendly descending slide (never harsh!)
  bite() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx;
      const t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.28);

      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);

      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.3);
    } catch (e) {}
  },

  glide() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    const t = Snd.ctx.currentTime;
    Snd.burst(t, 0.16, 500, 200, 0.05, 2);
  },

  vibrate(pattern = 25) {
    if (navigator.vibrate) {
      try { navigator.vibrate(pattern); } catch (e) {}
    }
  },

  /* ========================================================
     5. CARROM SFX: Authentic Wooden Snaps, Clacks & Pocket Drops
     ======================================================== */
  carromStrike(power = 1) {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      const baseFreq = 340 * (0.85 + 0.3 * Math.min(1.5, power));
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(90, t + 0.08);
      gain.gain.setValueAtTime(0.24 * Math.min(1.2, power), t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.085);
    } catch (e) {}
  },

  carromHit(vel = 1) {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      const v = Math.min(1.4, Math.max(0.35, vel));

      // 1. Solid Hardwood Body Thump (رنين خشب الكيرم الصلب الطبيعي)
      const osc1 = c.createOscillator();
      const gain1 = c.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(420, t);
      osc1.frequency.exponentialRampToValueAtTime(140, t + 0.045);
      gain1.gain.setValueAtTime(0.28 * v, t);
      gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.045);
      osc1.connect(gain1);
      gain1.connect(c.destination);
      osc1.start(t);
      osc1.stop(t + 0.05);

      // 2. High Crisp Wood Contact Transient (طقطقة خشب في خشب حادة وحقيقية)
      const osc2 = c.createOscillator();
      const gain2 = c.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(1260, t);
      osc2.frequency.exponentialRampToValueAtTime(360, t + 0.022);
      gain2.gain.setValueAtTime(0.22 * v, t);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.022);
      osc2.connect(gain2);
      gain2.connect(c.destination);
      osc2.start(t);
      osc2.stop(t + 0.025);
    } catch (e) {}
  },

  carromCushion() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(160, t);
      osc.frequency.exponentialRampToValueAtTime(65, t + 0.06);
      gain.gain.setValueAtTime(0.15, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.065);
    } catch (e) {}
  },

  carromPocket() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(280, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.18);
      gain.gain.setValueAtTime(0.2, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    } catch (e) {}
  },

  /* ========================================================
     5b. LUDO AEROPLANE SFX: Movements, Takeoff, Capture & Return
     ======================================================== */
  // Movement Hop Sound (حركة الطائرة خطوة بخطوة)
  ludoMove(step = 1) {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      // Pleasant rising pitch based on step
      const baseFreq = 420 + Math.min(6, step) * 35;
      osc.frequency.setValueAtTime(baseFreq, t);
      osc.frequency.exponentialRampToValueAtTime(baseFreq + 120, t + 0.055);
      gain.gain.setValueAtTime(0.12, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.065);
    } catch (e) {}
  },

  // Airplane Takeoff (انطلاق الطائرة من المطار / القاعدة)
  ludoTakeoff() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(220, t);
      osc.frequency.exponentialRampToValueAtTime(780, t + 0.16);
      gain.gain.setValueAtTime(0.01, t);
      gain.gain.linearRampToValueAtTime(0.18, t + 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.19);
    } catch (e) {}
  },

  // Opponent Captured / Knockout Strike (أكل / دوس حجر المنافس)
  ludoCapture() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      // 1. Impact snap
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(580, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.12);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.13);

      // 2. Energetic burst
      Snd.burst(t, 0.14, 800, 250, 0.12, 3);
    } catch (e) {}
  },

  // Return to Base Sound (صوت الرجوع المميز عند أكل الحجر)
  ludoReturn() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      // Descending swirl slide (whistle-fall into hangar)
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(880, t);
      osc.frequency.exponentialRampToValueAtTime(130, t + 0.28);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.linearRampToValueAtTime(0.15, t + 0.14);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.31);

      // Final base touchdown clack
      setTimeout(() => {
        if (!Snd.ctx || Snd.muted) return;
        const now = Snd.ctx.currentTime;
        const o2 = Snd.ctx.createOscillator();
        const g2 = Snd.ctx.createGain();
        o2.type = 'triangle';
        o2.frequency.setValueAtTime(240, now);
        o2.frequency.exponentialRampToValueAtTime(70, now + 0.08);
        g2.gain.setValueAtTime(0.15, now);
        g2.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
        o2.connect(g2);
        g2.connect(Snd.ctx.destination);
        o2.start(now);
        o2.stop(now + 0.085);
      }, 240);
    } catch (e) {}
  },

  // Airplane Reaching Finish (وصول الطائرة للهدف النهائي)
  ludoHome() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
        Snd.blipAt(freq, 0.16, 'sine', 0.12, t + i * 0.07);
      });
    } catch (e) {}
  },

  // Triple Six Penalty Buzzer ("طننن" عند الحصول على 6 6 6)
  ludoTripleSix() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;

      // Primary resonant bell-gong tone (146 Hz ~ D3)
      const osc1 = c.createOscillator();
      const gain1 = c.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(146, t);
      osc1.frequency.exponentialRampToValueAtTime(140, t + 0.85);

      gain1.gain.setValueAtTime(0.32, t);
      gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc1.connect(gain1);
      gain1.connect(c.destination);
      osc1.start(t);
      osc1.stop(t + 0.86);

      // Slightly detuned companion oscillator (152 Hz) for rich vibrating "طننن" shimmer
      const osc2 = c.createOscillator();
      const gain2 = c.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(152, t);
      osc2.frequency.exponentialRampToValueAtTime(145, t + 0.85);

      gain2.gain.setValueAtTime(0.24, t);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.85);
      osc2.connect(gain2);
      gain2.connect(c.destination);
      osc2.start(t);
      osc2.stop(t + 0.86);

      // Upper metallic strike transient (587 Hz)
      const osc3 = c.createOscillator();
      const gain3 = c.createGain();
      osc3.type = 'sine';
      osc3.frequency.setValueAtTime(587.33, t);
      osc3.frequency.exponentialRampToValueAtTime(293.66, t + 0.22);

      gain3.gain.setValueAtTime(0.20, t);
      gain3.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc3.connect(gain3);
      gain3.connect(c.destination);
      osc3.start(t);
      osc3.stop(t + 0.23);
    } catch (e) {}
  },

  /* ========================================================
     5c. CHESS SFX: Crisp Wooden Piece Moves, Captures & Checks
     ======================================================== */
  chessMove() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      // High-density polished wood placement 'tock'
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(110, t + 0.07);

      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.07);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t);
      osc.stop(t + 0.075);
    } catch (e) {}
  },

  chessCapture() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      // Heavy piece collision knock
      const osc1 = c.createOscillator();
      const gain1 = c.createGain();
      osc1.type = 'triangle';
      osc1.frequency.setValueAtTime(320, t);
      osc1.frequency.exponentialRampToValueAtTime(80, t + 0.12);

      gain1.gain.setValueAtTime(0.35, t);
      gain1.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      osc1.connect(gain1);
      gain1.connect(c.destination);
      osc1.start(t);
      osc1.stop(t + 0.13);

      // Low resonance thump
      const osc2 = c.createOscillator();
      const gain2 = c.createGain();
      osc2.type = 'sine';
      osc2.frequency.setValueAtTime(150, t);
      osc2.frequency.exponentialRampToValueAtTime(50, t + 0.16);
      gain2.gain.setValueAtTime(0.25, t);
      gain2.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc2.connect(gain2);
      gain2.connect(c.destination);
      osc2.start(t);
      osc2.stop(t + 0.17);
    } catch (e) {}
  },

  chessCheck() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      // Dramatic high-tension chime
      Snd.blipAt(493.88, 0.18, 'sine', 0.20, t);        // B4
      Snd.blipAt(659.25, 0.28, 'triangle', 0.25, t + 0.08); // E5
    } catch (e) {}
  },

  chessCastle() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      Snd.blipAt(380, 0.06, 'triangle', 0.18, t);
      Snd.blipAt(440, 0.08, 'triangle', 0.22, t + 0.09);
    } catch (e) {}
  },

  /* Checkers / Dama Sound Suite */
  damaMove() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      Snd.blipAt(260, 0.05, 'triangle', 0.22, t);
      Snd.blipAt(340, 0.04, 'sine', 0.16, t + 0.03);
    } catch (e) {}
  },

  damaCapture() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      Snd.blipAt(220, 0.06, 'triangle', 0.28, t);
      Snd.blipAt(380, 0.08, 'sine', 0.32, t + 0.04);
      Snd.blipAt(520, 0.10, 'sine', 0.20, t + 0.08);
    } catch (e) {}
  },

  damaKing() {
    Snd.ensure();
    if (!Snd.ctx || Snd.muted) return;
    try {
      const c = Snd.ctx, t = c.currentTime;
      // Triumphant Royal Fanfare Chime
      Snd.blipAt(523.25, 0.12, 'sine', 0.25, t);        // C5
      Snd.blipAt(659.25, 0.14, 'sine', 0.28, t + 0.08); // E5
      Snd.blipAt(783.99, 0.18, 'sine', 0.32, t + 0.16); // G5
      Snd.blipAt(1046.50, 0.32, 'triangle', 0.35, t + 0.24); // C6
    } catch (e) {}
  },

  /* ========================================================
     6. SOOTHING CHILLOUT AMBIENT BACKGROUND MUSIC
     Lush, warm Rhodes/Bell ambient chords with gentle filter sweeps.
     ======================================================== */
  startMusic() {
    if (!Snd.ctx) return;
    if (Snd._musicTimer) {
      clearInterval(Snd._musicTimer);
      Snd._musicTimer = null;
    }

    // Melodic, uplifting, warm ambient chord progressions:
    // Cmaj9, Fmaj9, G6/add9, Am9
    const calmChords = [
      [130.81, 196.00, 246.94, 293.66, 392.00], // C3, G3, B3, D4, G4
      [174.61, 220.00, 261.63, 329.63, 392.00], // F3, A3, C4, E4, G4
      [196.00, 246.94, 293.66, 392.00, 440.00], // G3, B3, D4, G4, A4
      [110.00, 164.81, 220.00, 261.63, 329.63]  // A2, E3, A3, C4, E4
    ];

    let chordIdx = 0;

    const playNextPad = () => {
      if (!Snd.musicOn || !Snd.ctx) return;
      if (Snd.ctx.state === 'suspended') return;

      const chord = calmChords[chordIdx % calmChords.length];
      chordIdx++;

      // Fade out old oscillators gently
      if (Snd._osc && Snd._osc.length) {
        Snd._osc.forEach(o => { try { o.stop(); } catch (e) {} });
        Snd._osc = [];
      }

      const c = Snd.ctx;
      const now = c.currentTime;
      const padDuration = 5.6;

      Snd._osc = chord.map((freq, i) => {
        const osc = c.createOscillator();
        const gain = c.createGain();

        // Alternate subtle warmth waveforms for acoustic presence
        osc.type = (i % 2 === 0) ? 'sine' : 'triangle';
        osc.frequency.setValueAtTime(freq, now);

        const noteVol = (i === 0 ? 0.035 : 0.018);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.linearRampToValueAtTime(noteVol, now + 1.6);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + padDuration);

        osc.connect(gain);
        gain.connect(Snd.musicFilter || c.destination);

        osc.start(now + i * 0.04);
        osc.stop(now + padDuration + 0.15);
        return osc;
      });
    };

    playNextPad();
    Snd._musicTimer = setInterval(playNextPad, 5600);
  }
};

// Pause all audio and clear timers immediately when app is minimized or switched
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (Snd.ctx && Snd.ctx.state === 'running') {
      try { Snd.ctx.suspend(); } catch (_) {}
    }
    if (Snd._osc && Snd._osc.length) {
      Snd._osc.forEach(o => { try { o.stop(); } catch (_) {} });
      Snd._osc = [];
    }
  } else {
    if (Snd.ctx && Snd.ctx.state === 'suspended') {
      try { Snd.ctx.resume(); } catch (_) {}
    }
    if (Snd.musicOn) {
      Snd.startMusic();
    }
  }
});
