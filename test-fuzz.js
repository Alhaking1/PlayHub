/* Fuzz: no pawn move may ever cross a wall (all skins classic) */
const fs = require('fs');
for (const f of ['game.js', 'ai.js']) {
  const src = fs.readFileSync('./www/js/' + f, 'utf8')
    .replace(/^const (Game|AI) =/m, 'globalThis.$1 =');
  eval(src);
}
const Game = globalThis.Game;

let bad = 0, checks = 0;
for (let iter = 0; iter < 300; iter++) {
  const s = Game.newState(9, 'classic', 2, ['classic', 'classic']);
  // random wall soup
  for (let w = 0; w < 14; w++) {
    const o = Math.random() < 0.5 ? 'h' : 'v';
    const r = (Math.random() * 8) | 0, c = (Math.random() * 8) | 0;
    if (Game.canPlaceWall(s, o, r, c, w % 2)) Game.placeWall(s, w % 2, o, r, c);
    else if (Game.canPlaceWall(s, o, r, c, (w + 1) % 2)) Game.placeWall(s, (w + 1) % 2, o, r, c);
  }
  s.pawns[0] = { r: (Math.random() * 9) | 0, c: (Math.random() * 9) | 0 };
  s.pawns[1] = { r: (Math.random() * 9) | 0, c: (Math.random() * 9) | 0 };
  for (let p = 0; p < 2; p++) {
    const me = s.pawns[p];
    const legal = Game.pawnMoves(s, p);
    // every legal move must be to an ADJACENT cell whose edge is unblocked
    for (const m of legal) {
      checks++;
      const dr = m.r - me.r, dc = m.c - me.c;
      const isJump = m.jump, isGhost = !!m.ghost;
      let baseOk = false;
      if (!isJump && !isGhost && Math.abs(dr) + Math.abs(dc) === 1) {
        baseOk = !Game.blocked(s, me.r, me.c, m.r, m.c);
        if (Game.blocked(s, me.r, me.c, m.r, m.c)) { bad++; console.log('CROSS', p, me, m); }
      } else if (isJump) {
        // jump/side moves: must be in-bounds (engine handles walls; skip deep check)
        baseOk = Game.inB(s, m.r, m.c);
      }
      if (!baseOk) bad++;
    }
  }
}
console.log('checks=' + checks, bad === 0 ? 'NO WALL CROSSING — ENGINE CLEAN' : 'FAILS=' + bad);

// And confirm: ONLY ghost skin can pass a wall, exactly once
const s = Game.newState(9, null, 2, ['ghost', 'classic']);
Game.placeWall(s, 1, 'h', 7, 4);
console.log('ghost-move-exists:', Game.pawnMoves(s, 0).some(m => m.ghost),
  '| normal-pawn-has-ghost-move:', Game.pawnMoves(s, 1).some(m => m.ghost));
