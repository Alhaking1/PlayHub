/* ===== Ads — real AdMob rewarded via MainActivity bridge =====
   • Preload POOL: several rewarded ads load in parallel when the app opens,
     and the slot refills instantly after every watch.
   • Strict reward: __adReward fires ONLY from OnUserEarnedReward.
   • NO FREEZE guarantee: every watch gets done() (fully watched) and
     miss() (closed early / failed / never showed) — the game always resumes.
   • Fallback (desktop / no bridge): the old simulated dialog. */
const Ads = {
  _pending: null,   // runs after a fully-watched ad
  _miss: null,      // runs when the ad never granted a reward
  _rewarded: false, // OnUserEarnedReward already fired for the current ad
  _visible: false,  // a fullscreen ad is on screen right now

  has() { return !!(window.AndroidAds && AndroidAds.show); },
  ready() { try { return Ads.has() && !!AndroidAds.ready(); } catch (e) { return false; } },
  cancel() { if (Ads.has()) try { AndroidAds.cancel(); } catch (e) {} },

  /* watch(done, miss) — exactly one of them runs; the caller NEVER hangs */
  watch(done, miss) {
    Ads._pending = done || null;
    Ads._miss = miss || null;
    Ads._rewarded = false;
    clearTimeout(Ads._watchdog);
    // 3.8s safety watchdog: if native ad is not ready or fails to open, safely resume!
    Ads._watchdog = setTimeout(() => {
      if (!Ads._visible && (Ads._pending || Ads._miss)) {
        if (typeof toast === 'function') toast(App.t('adNotReady'));
        Ads._bail();
      }
    }, 3800);

    if (Ads.has()) {
      try { window.AndroidAds.show('reward'); return; } catch (e) { /* fall through */ }
    }
    /* stub path (desktop): ok → done, ✕ → miss */
    showConfirm(App.t('adWatch'), App.t('adSee'),
      () => { Ads._rewarded = true; Ads._grant(); },
      false,
      () => Ads._bail());
  },

  _grant() {
    clearTimeout(Ads._watchdog);
    const d = Ads._pending;
    Ads._pending = null; Ads._miss = null;
    if (d) { Snd.win(); try { d(); } catch (e) {} }
  },
  _bail() {
    clearTimeout(Ads._watchdog);
    const m = Ads._miss;
    Ads._pending = null; Ads._miss = null;
    if (m) try { m(); } catch (e) {}
  }
};

/* native → JS callbacks */
window.__adReward = () => {              /* fully watched — grant, game may resume */
  Ads._rewarded = true;
  Ads._visible = false;
  Ads._grant();
};
window.__adOpened = () => { Ads._visible = true; };
window.__adDismissed = () => {           /* closed: reward already granted? then done */
  const wasRewarded = Ads._rewarded;
  Ads._visible = false;
  Ads._rewarded = false;
  if (!wasRewarded) Ads._bail();
  else { Ads._pending = null; Ads._miss = null; }
};
window.__adFail = () => {                /* load/show failure → resume the game */
  Ads._visible = false;
  Ads._bail();
};
window.__adWaiting = () => {
  toast(App.t('adWaiting'));
  /* the tap is remembered natively; the ad opens automatically when a slot
     loads — and callers keep their own timeout so nothing can hang */
};
window.__adReady = () => {};