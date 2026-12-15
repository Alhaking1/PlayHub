package com.quoridorstudio.quoridorpro;

import android.app.Activity;
import android.os.Bundle;
import android.os.Handler;
import android.os.SystemClock;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.WebView;
import android.webkit.WebSettings;

import com.google.android.gms.ads.AdError;
import com.google.android.gms.ads.AdRequest;
import com.google.android.gms.ads.FullScreenContentCallback;
import com.google.android.gms.ads.LoadAdError;
import com.google.android.gms.ads.MobileAds;
import com.google.android.gms.ads.rewarded.RewardedAd;
import com.google.android.gms.ads.rewarded.RewardedAdLoadCallback;

public class MainActivity extends Activity {
  /* === AdMob — real IDs registered in the console === */
  private static final String APP_ID   = "ca-app-pub-4924935656410708~2663388942";
  private static final String AD_UNIT  = "ca-app-pub-4924935656410708/6426714992";
  /* Test Mode while developing (do NOT click real ads): Google's sample rewarded unit */
  private static final String TEST_AD_UNIT = "ca-app-pub-3940256099942544/5224354917";
  public static boolean TEST_MODE = true;   /* real unit is still activating at Google
                                               ("Publisher data not found" for the first hours).
                                               Flip to false for release.            */


  private WebView wv;
  private WiFiBridge wifiBridge;
  /* === ad POOL: up to 8 rewards preloaded in PARALLEL so one is always ready ===
     BUT Google rate-limits aggressive bursts on REAL ad units — so loads
     run max 2 concurrently through a calm queue, with a 60s cooldown on
     "Too many recently failed requests". */
  private static final int POOL = 8;
  private static final int MAX_CONCURRENT = 2;
  private final RewardedAd[] pool = new RewardedAd[POOL];
  private final boolean[] loadingSlot = new boolean[POOL];
  private int activeLoads = 0;
  private long cooldownUntil = 0L;
  private final java.util.ArrayDeque<Integer> loadQueue = new java.util.ArrayDeque<>();
  private String pendingShow = null;   // player tapped while nothing was loaded yet
  private final Handler ui = new Handler();

  @Override
  protected void onCreate(Bundle savedInstanceState) {
    super.onCreate(savedInstanceState);
    wv = new WebView(this);
    wv.setBackgroundColor(0xFF0D1120);
    WebView.setWebContentsDebuggingEnabled(true);
    WebSettings s = wv.getSettings();
    s.setJavaScriptEnabled(true);
    s.setDomStorageEnabled(true);
    s.setAllowFileAccess(true);
    s.setLoadWithOverviewMode(true);
    s.setUseWideViewPort(true);
    s.setMediaPlaybackRequiresUserGesture(false);
    wv.setLayerType(View.LAYER_TYPE_HARDWARE, null);
    setContentView(wv);
    wv.addJavascriptInterface(new AdsBridge(), "AndroidAds");
    wv.addJavascriptInterface(new AppBridge(), "AndroidApp");
    wifiBridge = new WiFiBridge();
    wv.addJavascriptInterface(wifiBridge, "AndroidWiFi");
    wv.loadUrl("file:///android_asset/www/index.html");

    /* ads start loading the instant the app opens — ready BEFORE play begins */
    MobileAds.initialize(this, new com.google.android.gms.ads.initialization.OnInitializationCompleteListener() {
      @Override public void onInitializationComplete(com.google.android.gms.ads.initialization.InitializationStatus status) {
        // test-device id: test ads also serve on the REAL unit while developing
        MobileAds.setRequestConfiguration(new com.google.android.gms.ads.RequestConfiguration.Builder()
            .setTestDeviceIds(java.util.Arrays.asList("48CCAA1544729F75A147F1E6E8F3D934")).build());
        for (int i = 0; i < POOL; i++) loadSlot(i);
        ui.post(new Runnable() { @Override public void run() { for (int i = 0; i < POOL; i++) loadSlot(i); } });
      }
    });
  }

  private String activeUnit() { return TEST_MODE ? TEST_AD_UNIT : AD_UNIT; }

  /** one pool slot, gated by MAX_CONCURRENT; consumed/failed slots requeue at once */
  private void loadSlot(final int i) {
    if (loadingSlot[i] || pool[i] != null) return;         // busy or already full
    if (SystemClock.elapsedRealtime() < cooldownUntil) {    // unit is in Google's penalty box
      if (!loadQueue.contains(i)) loadQueue.add(i);
      return;
    }
    if (activeLoads >= MAX_CONCURRENT) {                   // calm queue — never burst-load
      if (!loadQueue.contains(i)) loadQueue.add(i);
      return;
    }
    loadingSlot[i] = true;
    activeLoads++;
    RewardedAd.load(this, activeUnit(), new AdRequest.Builder().build(), new RewardedAdLoadCallback() {
      @Override public void onAdLoaded(RewardedAd ad) {
        loadingSlot[i] = false;
        activeLoads = Math.max(0, activeLoads - 1);
        pool[i] = ad;
        ad.setFullScreenContentCallback(new FullScreenContentCallback() {
          @Override public void onAdDismissedFullScreenContent() {
            showing = false;
            pool[i] = null;
            js("window.__adDismissed && window.__adDismissed()");
            loadSlot(i);                              // the NEXT ad preloads instantly
          }
          @Override public void onAdFailedToShowFullScreenContent(AdError err) {
            showing = false;
            pool[i] = null;
            android.util.Log.i("AAA", "SHOW FAIL slot=" + i + ": " + err.getMessage());
            js("window.__adFail && window.__adFail()");   // resume the waiting game
            loadSlot(i);
          }
        });
        js("window.__adReady && window.__adReady()");
        android.util.Log.i("AAA", "onAdLoaded slot=" + i + " readySlots=" + readyCount()
            + (pendingShow == null ? "" : " → OPENING pending show"));
        /* the player already asked for an ad while none was ready → open NOW */
        if (pendingShow != null) {
          final String t = pendingShow;
          pendingShow = null;
          showTag(t);
        }
        pump();
      }
      @Override public void onAdFailedToLoad(LoadAdError err) {
        loadingSlot[i] = false;
        activeLoads = Math.max(0, activeLoads - 1);
        final String msg = err.getMessage() == null ? "" : err.getMessage();
        android.util.Log.i("AAA", "LOAD FAIL slot=" + i + ": code=" + err.getCode() + " msg=" + msg);
        // SILENT to the player; his tap stays remembered and the ad opens on its own.
        if (msg.contains("Too many")) {                          // Google's rate-limit penalty box
          cooldownUntil = SystemClock.elapsedRealtime() + 60000L; // calm down 60s
          loadQueue.clear();
          for (int k = 0; k < POOL; k++) loadQueue.add(k);        // retry every empty slot after the cooldown
          pumpLater(62000);
          js("window.__adReady && window.__adReady()");
        } else {
          loadQueue.add(i);                                      // normal retry through the queue
        }
        pumpLater(4000);
      }
    });
  }

  /** refill as many queued slots as the concurrency gate allows */
  private void pump() {
    while (activeLoads < MAX_CONCURRENT && !loadQueue.isEmpty()) {
      final Integer s = loadQueue.poll();
      if (s != null) loadSlot(s);
    }
  }
  private void pumpLater(final long ms) {
    ui.postDelayed(new Runnable() { @Override public void run() { pump(); } }, ms);
  }

  private int readyCount() {
    int n = 0;
    for (RewardedAd r : pool) if (r != null) n++;
    return n;
  }

  /** JS bridge: window.AndroidAds.show(tag) / .ready() */
  private class AdsBridge {
    @JavascriptInterface public void show(final String tag) {
      ui.post(new Runnable() { @Override public void run() { showInternal(tag); } });
    }

    private void showInternal(final String tag) {
      RewardedAd pick = takeReady();
      android.util.Log.i("AAA", "SHOW tag=" + tag + " got=" + (pick != null) + " pending=" + (pendingShow != null));
      if (pick != null) {
        showOne(pick, tag);
      } else {
        /* remember the request: the ad opens AUTOMATICALLY the instant one loads */
        pendingShow = tag;
        for (int i = 0; i < POOL; i++) loadSlot(i);
        js("window.__adWaiting && window.__adWaiting()");
      }
    }

    @JavascriptInterface public boolean ready() { return readyCount() > 0; }

    /** cancel a remembered request (JS safety-timeout calls this) */
    @JavascriptInterface public void cancel() {
      if (pendingShow != null) {
        android.util.Log.i("AAA", "CANCEL pending=" + pendingShow);
        pendingShow = null;
      }
    }

    private String safe(String s) { return s == null ? "" : s.replace("'", ""); }
  }

  private RewardedAd takeReady() {
    for (int i = 0; i < POOL; i++) if (pool[i] != null) {
      final RewardedAd r = pool[i];
      pool[i] = null;
      return r;
    }
    return null;
  }

  /** is a fullscreen ad on screen right now? (drop overlapping show requests) */
  private boolean showing = false;

  private void showTag(final String tag) {
    final RewardedAd pick = takeReady();
    android.util.Log.i("AAA", "PENDING OPEN tag=" + tag + " got=" + (pick != null));
    if (pick != null) showOne(pick, tag);
    else pendingShow = tag;
  }

  private void showOne(final RewardedAd ad, final String tag) {
    if (showing) {                               // an ad is already on screen — drop the overlap
      android.util.Log.i("AAA", "SHOW DROP tag=" + tag + " (already showing)");
      return;
    }
    showing = true;
    js("window.__adOpened && window.__adOpened()");   // JS knows the fullscreen is coming
    /* strict rule: NO reward unless the user fully earns it — closing early
       fires onAdDismissed without any __adReward callback */
    ad.show(MainActivity.this, new com.google.android.gms.ads.OnUserEarnedRewardListener() {
      @Override public void onUserEarnedReward(final com.google.android.gms.ads.rewarded.RewardItem rewardItem) {
        js("window.__adReward && window.__adReward('" + safe(tag) + "')");
      }
    });
  }

  private String safe(String s) { return s == null ? "" : s.replace("'", ""); }

  private void js(final String expr) {
    /* ALWAYS evaluate: dropping because the WebView is obscured (an ad is on
       top) could LOSE the reward callback and freeze the game's flow. */
    ui.post(new Runnable() { @Override public void run() { if (wv != null) wv.evaluateJavascript(expr, null); } });
  }

  private class AppBridge {
    @JavascriptInterface public void exitApp() {
      ui.post(new Runnable() {
        @Override public void run() {
          MainActivity.this.finish();
        }
      });
    }
  }

  @Override
  public boolean onKeyDown(int keyCode, android.view.KeyEvent event) {
    if (keyCode == android.view.KeyEvent.KEYCODE_BACK && event.getAction() == android.view.KeyEvent.ACTION_DOWN) {
      onBackPressed();
      return true;
    }
    return super.onKeyDown(keyCode, event);
  }

  @Override
  public void onBackPressed() {
    ui.post(new Runnable() {
      @Override public void run() {
        if (wv != null) {
          wv.evaluateJavascript("if (window.App && typeof window.App.handleHardwareBack === 'function') { window.App.handleHardwareBack(); } else { window.history.back(); }", null);
        } else {
          MainActivity.super.onBackPressed();
        }
      }
    });
  }

  @Override
  protected void onResume() {
    super.onResume();
    if (wv != null) {
      wv.onResume();
      wv.resumeTimers();
    }
  }

  @Override
  protected void onPause() {
    if (wv != null) {
      wv.onPause();
      wv.pauseTimers();
    }
    super.onPause();
  }

  @Override
  protected void onDestroy() {
    if (wifiBridge != null) wifiBridge.stopAll();
    super.onDestroy();
  }

  private static String toJsString(String s) {
    if (s == null) return "null";
    StringBuilder sb = new StringBuilder("\"");
    for (int i = 0; i < s.length(); i++) {
      char c = s.charAt(i);
      if (c == '"') sb.append("\\\"");
      else if (c == '\\') sb.append("\\\\");
      else if (c == '\n') sb.append("\\n");
      else if (c == '\r') sb.append("\\r");
      else if (c == '\t') sb.append("\\t");
      else if (c < 32) sb.append(String.format("\\u%04x", (int) c));
      else sb.append(c);
    }
    sb.append("\"");
    return sb.toString();
  }

  public class WiFiBridge {
    @JavascriptInterface
    public void openHotspotSettings() {
      ui.post(new Runnable() {
        @Override public void run() {
          try {
            android.content.Intent intent = new android.content.Intent();
            intent.setClassName("com.android.settings", "com.android.settings.TetherSettings");
            intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
            MainActivity.this.startActivity(intent);
          } catch (Exception e) {
            try {
              android.content.Intent intent = new android.content.Intent("android.settings.WIRELESS_SETTINGS");
              intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
              MainActivity.this.startActivity(intent);
            } catch (Exception e2) {
              try {
                android.content.Intent intent = new android.content.Intent(android.provider.Settings.ACTION_SETTINGS);
                intent.addFlags(android.content.Intent.FLAG_ACTIVITY_NEW_TASK);
                MainActivity.this.startActivity(intent);
              } catch (Exception e3) {}
            }
          }
        }
      });
    }

    @JavascriptInterface
    public boolean isHotspotOrWifiActive() {
      String ip = getLocalIpAddress();
      return ip != null && !ip.equals("127.0.0.1") && !ip.isEmpty();
    }

    private java.net.ServerSocket serverSocket;
    private final java.util.concurrent.atomic.AtomicInteger nextClientId = new java.util.concurrent.atomic.AtomicInteger(1);
    private final java.util.Map<Integer, ClientHandler> serverClients = new java.util.concurrent.ConcurrentHashMap<>();
    private final java.util.concurrent.atomic.AtomicInteger serverGen = new java.util.concurrent.atomic.AtomicInteger(0);

    private java.net.Socket clientSocket;
    private java.io.PrintWriter clientWriter;
    private final java.util.concurrent.atomic.AtomicInteger connectionGen = new java.util.concurrent.atomic.AtomicInteger(0);

    @JavascriptInterface
    public String getLocalIpAddress() {
      String fallback = "127.0.0.1";
      String wifiIp = null;
      String hotspotIp = null;
      try {
        java.util.Enumeration<java.net.NetworkInterface> interfaces = java.net.NetworkInterface.getNetworkInterfaces();
        while (interfaces.hasMoreElements()) {
          java.net.NetworkInterface iface = interfaces.nextElement();
          if (iface == null || iface.isLoopback()) continue;
          String name = iface.getName().toLowerCase();
          java.util.Enumeration<java.net.InetAddress> addresses = iface.getInetAddresses();
          while (addresses.hasMoreElements()) {
            java.net.InetAddress addr = addresses.nextElement();
            if (!addr.isLoopbackAddress() && addr instanceof java.net.Inet4Address) {
              String ip = addr.getHostAddress();
              if (ip == null || ip.equals("127.0.0.1")) continue;

              // 1. Android default hotspot subnet is always 192.168.43.x
              if (ip.startsWith("192.168.43.")) {
                return ip;
              }
              // 2. Hotspot interface naming
              if (name.startsWith("ap") || name.startsWith("softap") || name.startsWith("swlan") || name.startsWith("tether")) {
                hotspotIp = ip;
              } else if (name.startsWith("wlan")) {
                wifiIp = ip;
              } else if (ip.startsWith("192.168.") || ip.startsWith("10.")) {
                fallback = ip;
              } else if (fallback.equals("127.0.0.1")) {
                fallback = ip;
              }
            }
          }
        }
      } catch (Exception ignored) {}

      if (hotspotIp != null) return hotspotIp;
      if (wifiIp != null) return wifiIp;
      return fallback;
    }

    @JavascriptInterface
    public void startServer(final int port) {
      final int gen = serverGen.incrementAndGet();
      // Silently close previous server socket without firing error callback
      try {
        if (serverSocket != null) {
          java.net.ServerSocket old = serverSocket;
          serverSocket = null;
          old.close();
        }
      } catch (Exception ignored) {}
      for (ClientHandler ch : serverClients.values()) {
        ch.close();
      }
      serverClients.clear();

      new Thread(new Runnable() {
        @Override public void run() {
          java.net.ServerSocket ss = null;
          try {
            int bindPort = port > 0 ? port : 8888;
            for (int attempt = 0; attempt < 5; attempt++) {
              if (gen != serverGen.get()) return;
              try {
                ss = new java.net.ServerSocket();
                ss.setReuseAddress(true);
                ss.bind(new java.net.InetSocketAddress(bindPort));
                break;
              } catch (java.net.BindException be) {
                if (ss != null) { try { ss.close(); } catch (Exception ignored) {} ss = null; }
                if (attempt == 4) {
                  try {
                    ss = new java.net.ServerSocket();
                    ss.setReuseAddress(true);
                    bindPort = 8890;
                    ss.bind(new java.net.InetSocketAddress(bindPort));
                    break;
                  } catch (Exception be2) {
                    throw be;
                  }
                }
                try { Thread.sleep(80); } catch (InterruptedException ignored) {}
              }
            }

            if (gen != serverGen.get() || ss == null) {
              if (ss != null) { try { ss.close(); } catch (Exception ignored) {} }
              return;
            }

            serverSocket = ss;
            final int actualPort = ss.getLocalPort();
            final String ip = getLocalIpAddress();
            js("window.__wifiHostStarted && window.__wifiHostStarted(" + toJsString(ip) + ", " + actualPort + ")");

            while (gen == serverGen.get() && ss != null && !ss.isClosed()) {
              java.net.Socket s = ss.accept();
              if (gen != serverGen.get()) {
                try { s.close(); } catch (Exception ignored) {}
                break;
              }
              int cid = nextClientId.getAndIncrement();
              ClientHandler ch = new ClientHandler(cid, s);
              serverClients.put(cid, ch);
              ch.start();
              js("window.__wifiOnClientConnected && window.__wifiOnClientConnected(" + cid + ", " + toJsString(s.getInetAddress().getHostAddress()) + ")");
            }
          } catch (Exception e) {
            if (gen == serverGen.get()) {
              String msg = e.getMessage();
              boolean isExpectedClose = (ss != null && ss.isClosed()) ||
                (msg != null && (msg.toLowerCase().contains("socket closed") || msg.toLowerCase().contains("interrupted")));
              if (!isExpectedClose) {
                js("window.__wifiHostError && window.__wifiHostError(" + toJsString(msg != null ? msg : "Error starting server") + ")");
              }
            }
          } finally {
            if (ss != null && !ss.isClosed() && gen == serverGen.get()) {
              try { ss.close(); } catch (Exception ignored) {}
            }
          }
        }
      }).start();
    }

    @JavascriptInterface
    public void broadcast(final String json) {
      for (ClientHandler ch : serverClients.values()) {
        ch.send(json);
      }
    }

    @JavascriptInterface
    public void sendToClient(final int cid, final String json) {
      ClientHandler ch = serverClients.get(cid);
      if (ch != null) ch.send(json);
    }

    @JavascriptInterface
    public void connectToServer(final String host, final int port) {
      final int gen = connectionGen.incrementAndGet();
      try {
        if (clientSocket != null) { clientSocket.close(); clientSocket = null; }
      } catch (Exception ignored) {}
      clientWriter = null;

      new Thread(new Runnable() {
        @Override public void run() {
          String targetHost = host;
          try {
            android.net.wifi.WifiManager wm = (android.net.wifi.WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
            if (wm != null) {
              android.net.DhcpInfo dhcp = wm.getDhcpInfo();
              if (dhcp != null && dhcp.gateway != 0) {
                int gw = dhcp.gateway;
                String gwIp = String.format(java.util.Locale.US, "%d.%d.%d.%d",
                    (gw & 0xff), (gw >> 8 & 0xff), (gw >> 16 & 0xff), (gw >> 24 & 0xff));
                if (!gwIp.equals("0.0.0.0")) {
                  targetHost = gwIp;
                }
              }
            }
          } catch (Exception ignored) {}

          int targetPort = port > 0 ? port : 8888;
          Exception lastEx = null;
          boolean connected = false;

          int[] portsToTry = (targetPort == 8888) ? new int[]{8888, 8890} : new int[]{targetPort};
          for (int p : portsToTry) {
            if (gen != connectionGen.get()) return;
            try {
              java.net.Socket s = new java.net.Socket();
              s.connect(new java.net.InetSocketAddress(targetHost, p), 3000);
              clientSocket = s;
              connected = true;
              break;
            } catch (Exception e) {
              lastEx = e;
            }
          }

          if (!connected) {
            if (gen == connectionGen.get()) {
              String errMsg = lastEx != null ? lastEx.getMessage() : "Connection failed";
              js("window.__wifiOnConnectError && window.__wifiOnConnectError(" + toJsString(errMsg) + ")");
            }
            return;
          }

          try {
            clientWriter = new java.io.PrintWriter(new java.io.OutputStreamWriter(clientSocket.getOutputStream(), "UTF-8"), true);
            if (gen == connectionGen.get()) {
              js("window.__wifiOnConnectedToHost && window.__wifiOnConnectedToHost()");
            }
            java.io.BufferedReader in = new java.io.BufferedReader(new java.io.InputStreamReader(clientSocket.getInputStream(), "UTF-8"));
            String line;
            while ((line = in.readLine()) != null) {
              if (gen != connectionGen.get()) break;
              final String msg = line;
              js("window.__wifiOnHostMsg && window.__wifiOnHostMsg(" + toJsString(msg) + ")");
            }
          } catch (Exception e) {
            if (gen == connectionGen.get()) {
              js("window.__wifiOnConnectError && window.__wifiOnConnectError(" + toJsString(e.getMessage()) + ")");
            }
          } finally {
            if (gen == connectionGen.get()) {
              js("window.__wifiOnDisconnectedFromHost && window.__wifiOnDisconnectedFromHost()");
            }
          }
        }
      }).start();
    }

    @JavascriptInterface
    public void sendToHost(final String json) {
      if (clientWriter != null) {
        new Thread(new Runnable() {
          @Override public void run() {
            try {
              clientWriter.println(json);
              clientWriter.flush();
            } catch (Exception ignored) {}
          }
        }).start();
      }
    }

    @JavascriptInterface
    public void stopAll() {
      serverGen.incrementAndGet();
      try {
        if (serverSocket != null) {
          java.net.ServerSocket s = serverSocket;
          serverSocket = null;
          s.close();
        }
      } catch (Exception ignored) {}
      for (ClientHandler ch : serverClients.values()) {
        ch.close();
      }
      serverClients.clear();

      connectionGen.incrementAndGet();
      try {
        if (clientSocket != null) {
          java.net.Socket s = clientSocket;
          clientSocket = null;
          s.close();
        }
      } catch (Exception ignored) {}
      clientWriter = null;
    }

    private class ClientHandler extends Thread {
      final int cid;
      final java.net.Socket socket;
      java.io.PrintWriter out;

      ClientHandler(int cid, java.net.Socket s) {
        this.cid = cid;
        this.socket = s;
      }

      @Override public void run() {
        try {
          out = new java.io.PrintWriter(new java.io.OutputStreamWriter(socket.getOutputStream(), "UTF-8"), true);
          java.io.BufferedReader in = new java.io.BufferedReader(new java.io.InputStreamReader(socket.getInputStream(), "UTF-8"));
          String line;
          while ((line = in.readLine()) != null) {
            final String msg = line;
            js("window.__wifiOnClientMsg && window.__wifiOnClientMsg(" + cid + ", " + toJsString(msg) + ")");
          }
        } catch (Exception ignored) {
        } finally {
          close();
          serverClients.remove(cid);
          js("window.__wifiOnClientDisconnected && window.__wifiOnClientDisconnected(" + cid + ")");
        }
      }

      void send(final String json) {
        new Thread(new Runnable() {
          @Override public void run() {
            try {
              if (out != null) { out.println(json); out.flush(); }
            } catch (Exception ignored) {}
          }
        }).start();
      }

      void close() {
        try { socket.close(); } catch (Exception ignored) {}
      }
    }
  }
}
