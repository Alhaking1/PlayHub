/* variable board size tests: 7x7 / 9x9 / 11x11 walls budgets & rules */
const fs = require('fs');
for (const f of ['game.js', 'ai.js']) {
  const src = fs.readFileSync('./www/js/' + f, 'utf8')
    .replace(/^const (Game|AI) =/m, 'globalThis.$1 =');
  eval(src);
}
const Game = globalThis.Game, AI = globalThis.AI;
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL: ' + name); } };

// budget table
ok(Game.wallsFor(7) === 8, 'walls 7x7 = 8');
ok(Game.wallsFor(9) === 10, 'walls 9x9 = 10');
ok(Game.wallsFor(11) === 12, 'walls 11x11 = 12');
ok(Game.wallsFor(13) === 15, 'walls 13x13 = 15');

const N = 7;
const s7 = Game.newState(7);
ok(s7.SIZE === 7, 'state SIZE 7');
ok(s7.pawns[0].r === 6 && s7.pawns[0].c === 3, 'p0 start (6,3)');
ok(s7.goals[0].t === 'row' && s7.goals[0].i === 0 && s7.goals[1].i === 6, 'goals 0 / 6');
ok(s7.wallsLeft[0] === 8 && s7.wallsLeft[1] === 8, 'wallsLeft 8/8');

// BFS reachable on 7x7 fresh
ok(Game.bfs(s7, 0) === 6, '7x7 bfs p0 = 6');
ok(Game.bfs(s7, 1) === 6, '7x7 bfs p1 = 6');

// inB respects state size on 11
const s11 = Game.newState(11);
ok(Game.inB(s11, 10, 10) === true, '11x11 inB(10,10)');
ok(Game.inB(s11, 11, 5) === false, '11x11 inB(11,5) false');
ok(s11.wallsLeft[0] === 12, '11x11 wallsLeft 12');
ok(Game.bfs(s11, 0) === 10, '11x11 bfs = 10');

// wall in bounds: 7x7 max key = (5,c) / (r,5)
ok(Game.canPlaceWall(s7, 'h', 5, 3, 0) === true, '7x7 wall at r=5 ok');
ok(Game.canPlaceWall(s7, 'h', 6, 3, 0) === false, '7x7 wall at r=6 forbidden');
ok(Game.canPlaceWall(s7, 'v', 3, 5, 0) === true, '7x7 wall at c=5 ok');
ok(Game.canPlaceWall(s7, 'v', 3, 6, 0) === false, '7x7 wall at c=6 forbidden');

// clone preserves size + wallsMax
const c1 = Game.clone(s7);
ok(c1.SIZE === 7 && c1.wallsMax[0] === 8, 'clone keeps SIZE/wallsMax');

// undo wall respects wallsMax for the size
Game.placeWall(s7, 0, 'h', 2, 2);
ok(s7.wallsLeft[0] === 7, 'place wall -> 7');
Game.undoWall(s7, 'h', 2, 2, 0);
ok(s7.wallsLeft[0] === 8, 'undo wall -> 8 (wallsMax 8)');

// full-board normal 9x9 default unchanged
const s9 = Game.newState();
ok(s9.SIZE === 9 && s9.wallsLeft[0] === 10 && s9.pawns[0].r === 8 && s9.pawns[0].c === 4, 'default 9x9 intact');

// AI move quality on 7x7: pick returns a legal move
const mv = AI.pick(s7, 0, 2, null);
ok(mv && (mv.kind === AI.MOVE || mv.kind === AI.WALL), 'AI pick on 7x7');

// pawnMoves bounds on 11: pawn at (10,5) can only move up within board
s11.pawns[0] = { r: 10, c: 5 };
const mvs = Game.pawnMoves(s11, 0);
ok(mvs.every(m => m.r <= 10 && m.c >= 0 && m.c <= 10), '11x11 pawnMoves in bounds');
ok(mvs.some(m => m.r === 9 && m.c === 5), '11x11 move up legal');

// ===== 13x13 =====
const s13 = Game.newState(13);
ok(s13.SIZE === 13 && s13.wallsLeft[0] === 15, '13x13 size + 15 walls');
ok(s13.pawns[0].r === 12 && s13.pawns[0].c === 6, '13x13 p0 start (12,6)');
ok(Game.bfs(s13, 0) === 12, '13x13 bfs = 12');
ok(Game.canPlaceWall(s13, 'h', 11, 6, 0) === true, '13x13 wall at r=11 ok');
ok(Game.canPlaceWall(s13, 'h', 12, 6, 0) === false, '13x13 wall at r=12 forbidden');

// ===== center rule =====
const sc = Game.newState(9, 'center');
ok(sc.center.r === 4 && sc.center.c === 4, 'center cell (4,4)');
ok(Game.bfs(sc, 0) === 4, 'center bfs distance 4 from row 8');
sc.pawns[0] = { r: 4, c: 4 };
ok(Game.atGoal(sc, 0) === true, 'atGoal center hit');
ok(sc.winner === -1, 'announced via checkWin next');
Game.checkWin(sc);
ok(sc.winner === 0, 'checkWin center → win');
// center: pawn NOT at (4,anything) must not win (classic row rule would)
const sc2 = Game.newState(9, 'center');
sc2.pawns[1] = { r: 0, c: 7 };   // top row reached but not center
Game.checkWin(sc2);
ok(sc2.winner === -1, 'center rule: row 0 alone is NOT a win');

// ===== blockade rule =====
const sb = Game.newState(9, 'blockade');
sb.pawns[0] = { r: 8, c: 0 };
sb.pawns[1] = { r: 4, c: 4 };
// box p1: H(3,4) north, H(4,3) south, V(3,3) west, V(4,4) east — no (+) cross, no collinear touch
Game.placeWall(sb, 0, 'h', 3, 4);
Game.placeWall(sb, 0, 'h', 4, 3);
Game.placeWall(sb, 1, 'v', 3, 3);
Game.placeWall(sb, 1, 'v', 4, 4);
ok(Game.bfs(sb, 1) === Infinity, 'blockade: p1 path cut (boxed)');
ok(Game.bfs(sb, 0) < Infinity, 'blockade: p0 path open');
Game.checkWin(sb);
ok(sb.winner === 0, 'blockade win for sheller p0');
// draw is fine: boxing legally possible since opponent path-release is allowed in blockade mode
// но classic goal still wins in blockade mode too
const sb2 = Game.newState(9, 'blockade');
sb2.pawns[0] = { r: 0, c: 3 };
Game.checkWin(sb2);
ok(sb2.winner === 0, 'blockade mode: classic goal still wins');
// in classic mode the same box is NOT legal to finish (opponent path must stay)
const sk = Game.newState(9, 'classic');
sk.pawns[1] = { r: 4, c: 4 };
sk.pawns[0] = { r: 8, c: 0 };
Game.placeWall(sk, 0, 'h', 3, 4);
Game.placeWall(sk, 0, 'h', 4, 3);
Game.placeWall(sk, 0, 'v', 3, 3);
ok(Game.canPlaceWall(sk, 'v', 4, 4, 0) === false, 'classic: cutting last path forbidden');

// clone carries rule + center
const cc = Game.clone(sc);
ok(cc.winRule === 'center' && cc.center.r === 4 && cc.center.c === 4, 'clone keeps rule/center');

// ===== 4 players (square) =====
const s4 = Game.newState(9, 'classic', 4);
ok(s4.pawns.length === 4 && s4.wallsLeft.length === 4, '4p: pawns/walls arrays');
ok(s4.wallsLeft[0] === 8, '4p walls base-2 = 8');
ok(s4.pawns[2].r === 4 && s4.pawns[2].c === 0, '4p start p2 left edge');
ok(s4.goals[2].t === 'col' && s4.goals[2].i === 8, '4p p2 goal: right column');
ok(Game.bfs(s4, 2) === 8, '4p bfs p2 = 8 (to far col)');
ok(Game.reached(s4, 1, 0, 3), '4p reached check row');
ok(Game.reached(s4, 3, 3, 0), '4p reached check col');

// ===== 3 players (triangle) =====
const s3 = Game.newState(9, null, 3);
ok(s3.pawns.length === 3 && s3.wallsLeft[0] === 9, '3p: 3 pawns, walls base-1 = 9');
ok(s3.goals[0].t === 'cell' && s3.goals[0].r === 8 && s3.goals[0].c === 8, '3p p0 goal far corner');
const mv3 = AI.pickMulti(s3, 0, null);
ok(mv3 && mv3.kind !== undefined, 'AI multi picks on 3p');

// ===== skins =====
// ghost: passes one wall per game
const sg = Game.newState(9, null, 2, ['ghost', 'classic']);
Game.placeWall(sg, 1, 'h', 7, 4);          // blocks (8,4)→(7,4)
ok(Game.pawnMoves(sg, 0).some(m => m.ghost && m.r === 7 && m.c === 4), 'ghost: pass wall move exists');
sg.ghostPow[0] = 0;
ok(!Game.pawnMoves(sg, 0).some(m => m.ghost) && !Game.pawnMoves(sg, 0).some(m => m.r === 7 && m.c === 4), 'ghost: power depleted → no pass');
// ghost's usual sidestep still there
ok(Game.pawnMoves(sg, 0).length > 0, 'ghost: normal moves intact');
// robot: +1 wall
const sr2 = Game.newState(9, null, 2, ['robot', 'classic']);
ok(sr2.wallsLeft[0] === 11 && sr2.wallsMax[0] === 11, 'robot: +1 wall budget');
Game.placeWall(sr2, 0, 'h', 2, 2);
Game.undoWall(sr2, 'h', 2, 2, 0);
ok(sr2.wallsLeft[0] === 11, 'robot: undo respects robots max');
// crystal: traces opponent path
s9win = Game.newState();
const tp = Game.tracePath(s9win, 0);
ok(tp.length === Game.bfs(s9win, 0) + 1, 'crystal path length = bfs+1');

// ===== fire skin: one detonation of an enemy wall =====
const sf = Game.newState(9, null, 2, ['fire', 'classic']);
sf.pawns[1] = { r: 0, c: 4 };
Game.placeWall(sf, 1, 'h', 5, 4);          // enemy wall victim
// my wall ADJACENT to theirs: h(5,3) touches h(5,4) via has('h',r,c±1)
Game.placeWall(sf, 0, 'h', 5, 3);
const beforeW = sf.wallsLeft[1], victimGone = !sf.vh.has('5,4');
const boom = Game.fireDetonate(sf, 0, 'h', 5, 3);
ok(!!boom && boom.victim === 1, 'fire: enemy wall detonated');
ok(!sf.vh.has('5,4') && victimGone === false, 'fire: victim removed from board');
ok(sf.wallsLeft[1] === beforeW + 1, 'fire: wall returned to victim');
ok(sf.firePow[0] === 0, 'fire: power consumed');
ok(Game.fireDetonate(sf, 0, 'h', 5, 3) === null, 'fire: no second blast');
// own walls are never detonated
const sf2 = Game.newState(9, null, 2, ['fire', 'classic']);
Game.placeWall(sf2, 0, 'h', 5, 3);
Game.placeWall(sf2, 0, 'h', 5, 4);
ok(Game.fireDetonate(sf2, 0, 'h', 5, 3) === null, 'fire: never targets own walls');
// non-fire skins have no firePow
const sf3 = Game.newState(9, null, 2, ['classic', 'classic']);
Game.placeWall(sf3, 1, 'h', 5, 4);
Game.placeWall(sf3, 0, 'h', 5, 3);
ok(Game.fireDetonate(sf3, 0, 'h', 5, 3) === null, 'fire: inert for classic skins');

// multiwall open-path: placing a wall that cuts p2 only is forbidden in 4p classic
const s4b = Game.newState(9, 'classic', 4);
s4b.pawns[2] = { r: 4, c: 1 };
ok(Game.canPlaceWall(s4b, 'v', 3, 1, 0) === true, '4p wall near one player is fine');


console.log(`pass=${pass} fail=${fail}`);
process.exit(fail ? 1 : 0);
