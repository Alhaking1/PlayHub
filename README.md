# PlayHub — Multi-Game Social & Board Games Platform

**PlayHub** is an Android mobile gaming platform featuring 8 classic and competitive board & card games in one unified app, with full **Arabic & English** support, **AI opponents**, and **real-time Wi-Fi Multiplayer**.

## Included Games
1. **Carrom (الكيرم)** — Custom 2D physics engine with elastic collisions, friction, angled rebounds, striker pocket rebound, and classic Queen & Cover rules.
2. **Ludo (لودو)** — 2–4 player modes with per-player board orientation, animated jet tokens, and Classic / Quick / Battle rules.
3. **Chess (الشطرنج)** — Full FIDE rules (castling, en passant, promotion, check/checkmate) with custom 3D-styled pieces and AI.
4. **Dama / Checkers (الداما)** — Classic rules with multi-jump chains and king promotion.
5. **UNO (أونو)** — 2–6 players with action cards, Wild +4 challenge system, and synchronized turn/direction state.
6. **Domino (الدومينو)** — Synchronized boneyard & turn-based multiplayer.
7. **Snakes & Ladders (الثعبان والسلالم)** — 2–4 players with animated dice and live progress tracker.
8. **Quoridor Pro (كواتس برو)** — Strategic pawn & wall placement with 2–4 player support and AI.

## Key Technical Features
- **Real-Time Wi-Fi Multiplayer:** Host/Client room creation with PIN & QR code joining, synchronized state, and lobby return flow.
- **Modular Multi-Game Architecture:** Shared HUD, audio engine, player profiles, and networking layer across all 8 games.
- **Native Android Wrapper:** Java Android WebView bridge (`android-manual/src/`) for local Wi-Fi socket communication and AdMob integration, built via `build-apk.ps1`.

## Project Structure
- `www/` — Core game engines, UI, CSS, and assets (`carrom.js`, `ludo.js`, `chess.js`, `dama.js`, `uno.js`, `domino.js`, `snakes.js`, `main.js`, `wifi.js`)
- `android-manual/` — Native Android manifest, resources, and Java source
- `build-apk.ps1` — Automated Android APK build pipeline
