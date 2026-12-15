/* Deep-dive: why does AI at state (6,3) prefer Up over Left? */
const fs = require('fs');
for (const f of ['game.js', 'ai.js']) {
  const src = fs.readFileSync('./www/js/' + f, 'utf8').replace(/^const (Game|AI) =/m, 'globalThis.$1 =');
  eval(src);
}
const Game = globalThis.Game, AI = globalThis.AI;

const s = Game.newState();
s.pawns = [{ r: 4, c: 4 }, { r: 6, c: 3 }];        // AI at (6,3), human parked at (4,4)
for (const c of [2, 3, 4, 5, 6]) Game.placeWall(s, 0, 'h', 6, c);
s.wallsLeft = [10, 0];
s.turn = 1;

console.log('engine bfs AI from (6,3):', Game.bfs(s, 1));
for (const m of Game.pawnMoves(s, 1)) {
  const s2 = Game.clone(s);
  Game.movePawn(s2, 1, m.r, m.c);
  s2.turn = 0;
  console.log(`candidate (${m.r},${m.c}) -> AI bfs = ${Game.bfs(s2, 1)}`);
  // what does the search value at root (depth-1 inner expansion, human best reply)?
  const mv = { kind: AI.MOVE, r: m.r, c: m.c };
  const val = -AI.search(s2, 1, -Infinity, Infinity, Date.now() + 5000);
  console.log(`   root-val for this move: ${val.toFixed(1)}`);
}
const best = AI.pick(s, 1, 2);
console.log('AI.pick chose:', best.r, best.c, 'val', best.val && best.val.toFixed(1));
