/* Diagnose AI oscillation when out of walls */
const fs = require('fs');
for (const f of ['game.js', 'ai.js']) {
  const src = fs.readFileSync('./www/js/' + f, 'utf8').replace(/^const (Game|AI) =/m, 'globalThis.$1 =');
  eval(src);
}
const Game = globalThis.Game, AI = globalThis.AI;

// Scenario: AI pawn (5,4) heading DOWN to row 8. A long horizontal wall on row-line 6
// spanning cols 2..7 forces a detour right. AI has ZERO walls left.
const s = Game.newState();
s.pawns = [{ r: 4, c: 4 }, { r: 5, c: 4 }];
// walls placed by human (p0) as a barrier on the row-line between 6,7 cols 2..7 -> keys (6,2..6)
for (const c of [2, 3, 4, 5, 6]) { Game.placeWall(s, 0, 'h', 6, c); s.wallsLeft[0]++; s.wallsLeft[0]--; /*keep counts*/ s.wallsLeft[0] = 10; }
s.wallsLeft = [10, 0];   // AI out of walls
s.turn = 1;              // AI to move
console.log('AI bfs to goal row 8:', Game.bfs(s, 1), '| human bfs:', Game.bfs(s, 0));

const seq = [];
for (let i = 0; i < 10; i++) {
  const mv = AI.pick(s, 1, 2);
  if (!mv) { console.log('pick returned NULL at step', i); break; }
  seq.push(`${mv.kind === AI.MOVE ? 'move' : 'wall'}(${mv.r},${mv.c}${mv.o ? ',' + mv.o : ''}) val=${(mv.val || 0).toFixed(1)}`);
  if (mv.kind === AI.MOVE) Game.movePawn(s, 1, mv.r, mv.c); else { Game.placeWall(s, 1, mv.o, mv.r, mv.c); }
  s.turn = 1; // human passes; AI keeps the turn
}
console.log('AI move sequence:', seq.join(' -> '));
const osc = seq.length >= 4 &&
  seq[seq.length - 2].match(/\((\d),(\d)/) && seq[seq.length - 1].match(/\((\d),(\d)/) &&
  seq[0].replace(/\(.*/, '') === seq[seq.length - 1].replace(/\(.*/, '');
console.log(s.pawns[1], 'goal row 8');
