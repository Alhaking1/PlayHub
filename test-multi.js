/* full AI multiplayer matches must terminate */
const fs = require('fs');
for (const f of ['game.js', 'ai.js']) {
  const src = fs.readFileSync('./www/js/' + f, 'utf8')
    .replace(/^const (Game|AI) =/m, 'globalThis.$1 =');
  eval(src);
}
const Game = globalThis.Game, AI = globalThis.AI;

const match = np => {
  const s = Game.newState(9, 'classic', np);
  let guard = 0;
  while (s.winner < 0 && guard < 400) {
    const mv = AI.pick(s, s.turn, 2, null);
    if (!mv) break;
    if (mv.kind === AI.MOVE) Game.movePawn(s, s.turn, mv.r, mv.c);
    else Game.placeWall(s, s.turn, mv.o, mv.r, mv.c);
    Game.checkWin(s);
    s.turn = (s.turn + 1) % s.pawns.length;
    s.moveNo++;
    guard++;
  }
  return { winner: s.winner, moves: s.moveNo, guarded: guard >= 400 };
};

const t3 = match(3);
console.log('3p match →', JSON.stringify(t3));
const t4 = match(4);
console.log('4p match →', JSON.stringify(t4));
let bad = 0;
if (t3.winner < 0 || t3.guarded) bad++;
if (t4.winner < 0 || t4.guarded) bad++;
// 2p classic still terminates
const t2 = match(2);
console.log('2p match →', JSON.stringify(t2));
if (t2.winner < 0 || t2.guarded) bad++;

// ghost pass legality through a real wall (App-level flow simulated)
const sg = Game.newState(9, null, 2, ['ghost', 'classic']);
Game.placeWall(sg, 1, 'h', 7, 4);
Game.placeWall(sg, 1, 'h', 7, 2);
Game.placeWall(sg, 1, 'h', 7, 6);
Game.placeWall(sg, 1, 'h', 7, 0);
Game.placeWall(sg, 1, 'h', 7, 3);
Game.placeWall(sg, 1, 'v', 7, 6);
// wall row 7 mostly sealed; p0 at (8,4) — normal moves may exist via sides; ensure a ghost jump appears when boxed fully:
Game.placeWall(sg, 1, 'h', 7, 5);   // + (7,7),(7,8) none needed
if (Game.pawnMoves(sg, 0).length === 0) { console.log('boxed check'); sg.ghostPow[0] = 1; }
console.log('ghostPow', sg.ghostPow[0], 'moves', JSON.stringify(Game.pawnMoves(sg, 0).slice(0, 3)));
console.log(bad ? 'FAILS' : 'ALL TERMINATED');
