/* Node-side engine self-test */
const fs = require('fs'), vm = require('vm');
vm.runInThisContext(fs.readFileSync('www/js/game.js', 'utf8'));
vm.runInThisContext(fs.readFileSync('www/js/ai.js', 'utf8'));

function test() {
  const s = Game.newState();
  // --- opening: both paths exist
  console.log('bfs0 =', Game.bfs(s, 0), 'bfs1 =', Game.bfs(s, 1));
  // --- pawn moves at start
  const mv = Game.pawnMoves(s, 0);
  console.log('pawn0 moves =', JSON.stringify(mv));
  // --- place a wall and verify blocking works
  Game.placeWall(s, 0, 'h', 6, 4);
  console.log('after wall h(6,4), bfs0 =', Game.bfs(s, 0));
  console.log('canPlace conflicting walls (joint check):',
    Game.canPlaceWall(s, 'h', 6, 3, 0) === false, // crosses joint with existing h(6,4)? h(6,3) spans c3-c5... adjacent horizontally share vertex with h(6,4) spanning c4-c5 -> overlap => should be FALSE
    Game.canPlaceWall(s, 'h', 6, 5, 0) === false, // also overlapping (span 5-7 overlaps 4-5)
    Game.canPlaceWall(s, 'v', 6, 4, 0) === false, // joint contact
    Game.canPlaceWall(s, 'v', 5, 4, 0) === false  // joint contact other side
  );
  Game.undoWall(s, 'h', 6, 4, 0);
  console.log('wallsLeft0 restored =', s.wallsLeft[0]);

  // --- blocked/jump test: pawns adjacent, straight jump
  const s2 = Game.newState();
  Game.movePawn(s2, 0, 4, 4);
  Game.movePawn(s2, 1, 3, 4);
  const j = Game.pawnMoves(s2, 0);
  console.log('jump option present:', JSON.stringify(j.some(m => m.r === 2 && m.c === 4)));
  // --- blocked jump -> diagonal options
  const s3 = Game.newState();
  Game.movePawn(s3, 0, 4, 4);
  Game.movePawn(s3, 1, 3, 4);
  Game.placeWall(s3, 1, 'h', 2, 4); // wall between rows 2 and 3, cols 4-5
  const d = Game.pawnMoves(s3, 0);
  console.log('diag sidestep options:', JSON.stringify(d));

  // --- full AI vs AI match (hard vs easy)
  let g = Game.newState();
  let t0 = Date.now(), moves = 0;
  while (g.winner < 0 && moves < 300) {
    const lvl = g.turn === 0 ? 3 : 1;
    const m = AI.pick(g, g.turn, lvl);
    if (!m) break;
    if (m.kind === AI.MOVE) Game.movePawn(g, g.turn, m.r, m.c);
    else Game.placeWall(g, g.turn, m.o, m.r, m.c);
    Game.checkWin(g);
    g.turn = 1 - g.turn; moves++;
  }
  console.log('AI match finished in', moves, 'moves,', Date.now() - t0, 'ms, winner =', g.winner);
  console.log('walls used:', 10 - g.wallsLeft[0], 10 - g.wallsLeft[1]);
}
test();
