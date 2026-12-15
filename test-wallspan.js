/* Verify walls span two edges: no pawn may cross a visible wall anymore */
const fs = require('fs');
for (const f of ['game.js', 'ai.js']) {
  // expose top-level consts globally so both files share one scope
  const src = fs.readFileSync('./www/js/' + f, 'utf8')
    .replace(/^const (Game|AI) =/m, 'globalThis.$1 =');
  eval(src);
}
const Game = globalThis.Game, AI = globalThis.AI;

let fails = 0;
function expect(cond, msg) {
  if (!cond) { fails++; console.log('FAIL: ' + msg); }
  else console.log('ok: ' + msg);
}

// ---- H wall spans 2 columns ----
let s = Game.newState();
Game.placeWall(s, 0, 'h', 0, 4);            // wall between rows 0..1, cols 4..5
expect(Game.blocked(s, 0, 4, 1, 4), 'H(0,4) blocks (0,4)->(1,4) [first col]');
expect(Game.blocked(s, 0, 5, 1, 5), 'H(0,4) blocks (0,5)->(1,5) [second col]');
expect(!Game.blocked(s, 0, 3, 1, 3), 'H(0,4) does NOT block col3');
expect(!Game.blocked(s, 0, 6, 1, 6), 'H(0,4) does NOT block col6');
// upward movement from below
expect(Game.blocked(s, 1, 4, 0, 4), 'H(0,4) blocks upward (1,4)->(0,4)');
expect(Game.blocked(s, 1, 5, 0, 5), 'H(0,4) blocks upward (1,5)->(0,5)');
// BFS through the gap is checked
s.pawns[0] = { r: 1, c: 5 };
expect(Game.bfs(s, 0) < Infinity, 'pawn at (1,5) can still detour around H(0,4) side');

// ---- V wall spans 2 rows ----
s = Game.newState();
Game.placeWall(s, 0, 'v', 4, 4);            // wall between cols 4..5, rows 4..5
expect(Game.blocked(s, 4, 4, 4, 5), 'V(4,4) blocks (4,4)->(4,5) [first row]');
expect(Game.blocked(s, 5, 4, 5, 5), 'V(4,4) blocks (5,4)->(5,5) [second row]');
expect(!Game.blocked(s, 3, 4, 3, 5), 'V(4,4) does NOT block row3');
expect(!Game.blocked(s, 6, 4, 6, 5), 'V(4,4) does NOT block row6');
expect(Game.blocked(s, 4, 5, 4, 4), 'V(4,4) blocks leftward too');

// ---- close the escape route: goal reachable check still valid ----
s = Game.newState();
s.pawns[1] = { r: 0, c: 4 };
Game.placeWall(s, 0, 'h', 0, 3);
Game.placeWall(s, 0, 'h', 0, 5);            // box the AI pawn against top edge cols 3..6
expect(Game.bfs(s, 1) < Infinity, 'AI pawn can slip along row 0 then descend (side walls only)');
expect(Game.canPlaceWall(s, 'h', 0, 4, 0) === false, 'closing final gap forbidden (disconnection)');

// ---- perpendicular contact rules (official: only a true +-cross is forbidden) ----
s = Game.newState();
Game.placeWall(s, 0, 'v', 4, 3);            // vertical wall between cols 3..4, rows 4..5
expect(Game.canPlaceWall(s, 'h', 4, 4, 0) === true,  'T-junction end-on-middle allowed (official)');
expect(Game.canPlaceWall(s, 'h', 3, 4, 0) === true,  'corner-to-corner contact allowed');
expect(Game.canPlaceWall(s, 'h', 4, 3, 0) === false, '4-way crossing forbidden');

// ---- AI must PROGRESS when out of walls (no shuffle) ----
(function () {
  const s2 = Game.newState();
  s2.pawns = [{ r: 4, c: 4 }, { r: 5, c: 4 }];
  for (const c of [2, 3, 4, 5, 6]) { Game.placeWall(s2, 0, 'h', 6, c); s2.wallsLeft[0]++; }
  s2.wallsLeft = [10, 0];
  s2.turn = 1;
  const seq = [];
  let prev = null;
  for (let i = 0; i < 14 && s2.winner < 0; i++) {
    const mv = AI.pick(s2, 1, 2, prev);
    if (!mv) break;
    seq.push(`(${mv.r},${mv.c})`);
    prev = s2.pawns[1];
    Game.movePawn(s2, 1, mv.r, mv.c);
    s2.turn = 1;   // human passes (worst case for oscillation)
  }
  console.log('out-of-walls sequence:', seq.join(' '));
  // no immediate back-and-forth pairs like A,B,A
  let oscillated = false;
  for (let i = 2; i < seq.length; i++) {
    const a = seq[i - 2].match(/\d+/g).map(Number), b = seq[i].match(/\d+/g).map(Number);
    if (a[0] === b[0] && a[1] === b[1]) { oscillated = true; }
  }
  expect(!oscillated, 'AI never returns to a cell it left 2 plies ago (no shuffle)');
  expect(s2.pawns[1].r === 8, 'AI reaches its goal row 8 (final at ' + s2.pawns[1].r + ',' + s2.pawns[1].c + ')');
})();

// ---- full AI game still terminates ----
let s2 = Game.newState();
let turns = 0;
while (s2.winner < 0 && turns++ < 600) {
  const mv = AI.pick(s2, s2.turn, 2);
  if (!mv) break;
  if (mv.kind === AI.MOVE) Game.movePawn(s2, s2.turn, mv.r, mv.c);
  else Game.placeWall(s2, s2.turn, mv.o, mv.r, mv.c);
  Game.checkWin(s2);
  s2.turn = 1 - s2.turn; s2.moveNo++;
}
expect(s2.winner >= 0, 'AI vs AI game ends with a winner (winner=' + s2.winner + ', walls h=' + s2.vh.size + ' v=' + s2.vv.size + ')' + (turns ? '' : ''));

console.log(fails ? ('--- ' + fails + ' FAILURES') : '--- ALL PASSED');
process.exit(fails ? 1 : 0);
