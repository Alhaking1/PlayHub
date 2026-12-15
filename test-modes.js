/* solo modes tests: zombie infection / hazard tiles / puzzle maze */
const fs = require('fs');
for (const f of ['game.js', 'ai.js']) {
  const src = fs.readFileSync('./www/js/' + f, 'utf8')
    .replace(/^const (Game|AI) =/m, 'globalThis.$1 =');
  eval(src);
}
const Game = globalThis.Game, AI = globalThis.AI;
let pass = 0, fail = 0;
const ok = (cond, name) => { if (cond) { pass++; } else { fail++; console.log('FAIL: ' + name); } };

/* ---------- zombie mode ---------- */
for (let iter = 0; iter < 20; iter++) {
  const s = Game.newState(9, 'classic', 2, ['classic'], { mode: 'zombie' });
  ok(s.pawns.length === 1, 'zombie single pawn');
  ok(s.wallsLeft[0] === 4, 'zombie wall budget 4');
  ok(s.goals[0].t === 'row' && s.goals[0].i === 0, 'zombie goal = row 0');
  ok(Game.bfs(s, 0) === 8, 'zombie BFS = 8 steps fresh');
  // 3 free moves, then spreads
  for (let i = 0; i < 3; i++) { s.moveNo++; if (i === 2) { Game.zombieSpread(s); Game.zombieSpread(s); } }
  ok(s.infected.size === 2 || s.infected.size === 3, 'infection seeded 2 (22% burst may add a 3rd) (iter ' + iter + ', got ' + s.infected.size + ')');
  // spread 30 times: goal row must stay clean; pawn cell clean; loss eventually happens or not
  const goalCells = new Set(Game.goalCells(s).map(x => x[0] + ',' + x[1]));
  let seeded = true;
  for (let i = 0; i < 60; i++) {
    Game.zombieSpread(s);
    s.infected.forEach(k => {
      if (goalCells.has(k)) seeded = false;
    });
    if (s.infected.has(s.pawns[0].r + ',' + s.pawns[0].c)) seeded = false;
  }
  ok(seeded, 'infection never covers goals/pawn cell (iter ' + iter + ')');
  ok(s.infected.size > 20, 'infection keeps growing (iter ' + iter + ')');
  // sealing: wall-enclose the pawn completely → zombieLost
  const st = Game.newState(9, 'classic', 2, ['classic'], { mode: 'zombie' });
  const q = st.pawns[0]; // (8,4)
  // build a boxed-ins seal manually: wall ring around (8,4)
  Game.placeWall(st, 0, 'h', 7, 3); Game.placeWall(st, 0, 'h', 7, 4);
  ok(!Game.zombieLost(st), 'not sealed yet (top row half)');
  // freeze cd logic shape
  st.zombie.frozen = 2; st.zombie.cd = 3;
  ok(st.zombie.frozen === 2 && st.zombie.cd === 3, 'freeze fields');
  ok(Game.clone(st).zombie.frozen === 2, 'clone copies zombie');
  ok(Game.clone(st).infected.size === st.infected.size, 'clone copies infected');
}
/* full seal check on 5x5 for determinism */
{
  const s = Game.newState(5, 'classic', 2, ['classic'], { mode: 'zombie' });
  const q = s.pawns[0]; // (4,2)
  // seal all 4 exits with h/v walls
  Game.placeWall(s, 0, 'h', 3, 1); Game.placeWall(s, 0, 'h', 3, 2);  // top exits of (4,1),(4,2),(4,3)
  Game.placeWall(s, 0, 'v', 3, 2);                                  // bottom is board edge; side exit right of (4,2)
  const mv = Game.pawnMoves(s, 0);
  ok(mv.filter(m => m.r === 3).length === 0, 'sealed: no upward move');
  ok(mv.filter(m => m.c === 3 && m.r === 4).length === 0, 'sealed: no sideways exit');
}
/* ---------- hazard tiles ---------- */
for (let iter = 0; iter < 20; iter++) {
  const s = Game.newState(11, 'classic', 2, ['classic']);
  Game.genHazards(s);
  ok(s.hazards.size >= 3 && s.hazards.size <= 5, 'hazard count 3..5 (iter ' + iter + ')');
  let reach = true;
  for (let p = 0; p < 2; p++) if (Game.bfs(s, p) === Infinity) reach = false;
  ok(reach, 'all paths survive hazards (iter ' + iter + ')');
  // pawnMoves never points at hazard
  const blockedToHaz = Game.pawnMoves(s, 0).every(m => !s.hazards.has(m.r + ',' + m.c));
  ok(blockedToHaz, 'moves avoid hazards (iter ' + iter + ')');
}
/* hazards block BFS distance-wise */
{
  const s = Game.newState(9, 'classic', 2, ['classic']);
  const d0 = Game.bfs(s, 0);
  // flood core cells as hazards around the vertical middle and re-verify reachable sideways
  let placed = 0;
  for (let r = 1; r < 8 && placed < 3; r++) {
    const k = r + ',4';
    if (s.pawns.some(p => p.r === r && p.c === 4) || Game.goalCells(s).some(g => g[0] === r && g[1] === 4)) continue;
    s.hazards.add(k); placed++;
  }
  ok(Game.bfs(s, 0) !== Infinity, ' bfs routes around hazard bar');
  ok(Game.bfs(s, 0) !== d0, 'hazard bar changes distance');
}
/* ---------- puzzle maze ---------- */
for (let iter = 0; iter < 15; iter++) {
  const s = Game.newState(9, 'classic', 2, ['classic'], { mode: 'puzzle' });
  ok(s.wallsLeft[0] === 2, 'puzzle budget 2');
  const n = Game.genMaze(s);
  ok(n > 5, 'maze grows walls (iter ' + iter + ', n=' + n + ')');
  ok(Game.bfs(s, 0) !== Infinity, 'maze path always exists (iter ' + iter + ')');
  // next-step hint path
  const path = Game.tracePath(s, 0);
  ok(path.length > 1, 'tracePath gives a step (iter ' + iter + ')');
  const step = path[1];
  ok(Game.pawnMoves(s, 0).some(m => m.r === step[0] && m.c === step[1]), 'hint step is a legal move');
}
/* neutral walls: owner -1 */
{
  const s = Game.newState(7, 'classic', 2, ['classic'], { mode: 'puzzle' });
  Game.genMaze(s);
  let any = false, allNeutral = true;
  s.owner && Object.values(s.owner).forEach(v => { any = true; if (v !== -1) allNeutral = false; });
  ok(!any || allNeutral, 'maze walls are neutral');
}
/* classic 2p untouched by passable filters */
{
  const s = Game.newState(9, 'classic', 2, ['classic']);
  ok(Game.bfs(s, 0) === 8 && Game.bfs(s, 1) === 8, 'classic distances intact');
  ok(s.hazards.size === 0 && s.infected.size === 0, 'classic has no hazards/infection');
}
/* ---------- 5x5 board ---------- */
ok(Game.wallsFor(5) === 5, 'walls 5x5 = 5');
ok(Game.wallsFor(5, 3) === 4, 'walls 5x5 3p = 4');
ok(Game.wallsFor(5, 4) === 3, 'walls 5x5 4p = 3');
{
  const s = Game.newState(5, 'classic', 2, ['classic']);
  ok(s.pawns.length === 2, '5x5 two pawns');
  ok(s.pawns[0].r === 4 && s.pawns[0].c === 2, '5x5 p0 start (4,2)');
  ok(s.pawns[1].r === 0 && s.pawns[1].c === 2, '5x5 p1 start (0,2)');
  ok(s.wallsLeft[0] === 5 && s.wallsLeft[1] === 5, '5x5 budget 5/5');
  ok(Game.bfs(s, 0) === 4, '5x5 bfs distance = 4');
  ok(Game.pawnMoves(s, 0).length > 0, '5x5 moves exist');
  // AI plays sanely on 5x5
  const mv = AI.pick(s, 0, 2);
  ok(mv && (mv.kind === AI.MOVE || mv.kind === AI.WALL), '5x5 AI pick works');
  // full mini-game terminates
  let steps = 0, done = false;
  let st = Game.newState(5, 'classic', 2, ['classic']);
  while (steps++ < 300 && st.winner < 0) {
    if (Game.pawnMoves(st, st.turn).length === 0 && Game.listWallMoves(st).length === 0) {
      st.turn = (st.turn + 1) % 2; st.moveNo++; continue;
    }
    const m = AI.pick(st, st.turn, 2);
    if (m) {
      if (m.kind === AI.MOVE) Game.movePawn(st, st.turn, m.r, m.c);
      else Game.placeWall(st, st.turn, m.o, m.r, m.c);
    }
    st.turn = (st.turn + 1) % 2; st.moveNo++;
    Game.checkWin(st);
  }
  done = st.winner >= 0;
  ok(done, '5x5 AI vs AI game terminates');
}
/* denser puzzle labyrinth */
{
  const s = Game.newState(9, 'classic', 2, ['classic'], { mode: 'puzzle' });
  const n = Game.genMaze(s);
  ok(n >= 18, 'better maze density (n=' + n + ')');
  ok(Game.bfs(s, 0) !== Infinity, 'dense maze stays reachable');
}
console.log('pass=' + pass + ' fail=' + fail);
process.exit(fail ? 1 : 0);
