/* ===== Quoridor Pro — Strategic Dynamic AI (Smart Pawn & Wall Placement) ===== */
const AI = {
  MOVE: 0, WALL: 1,

  /* Evaluation from perspective of player x */
  scoreFor(s) {
    const x = s.turn;
    const dMe = Game.bfs(s, x);
    const dOpp = Game.bfs(s, 1 - x);
    const INF = 5000;
    if (dOpp === Infinity) return INF;
    if (dMe === Infinity) return -INF;
    // Core distance differential
    return (dOpp - dMe) * 12 + (s.wallsLeft[x] - s.wallsLeft[1 - x]) * 0.4;
  },

  /* Generate candidate moves: pawns + strategic wall blockers */
  genMoves(s, allowWalls = true) {
    const x = s.turn;
    const out = [];

    // 1. Pawn Moves
    for (const m of Game.pawnMoves(s, x)) {
      out.push({ kind: AI.MOVE, r: m.r, c: m.c });
    }

    // 2. Strategic Wall Candidates
    if (allowWalls && s.wallsLeft[x] > 0) {
      const opp = s.pawns[1 - x];
      const me = s.pawns[x];
      const N = s.SIZE;
      const baseDOpp = Game.bfs(s, 1 - x);
      const baseDMe = Game.bfs(s, x);
      const wallCand = [];

      // Generate walls in corridor around opponent (primary target) and self (secondary)
      const minR = Math.max(0, Math.min(opp.r, me.r) - 2);
      const maxR = Math.min(N - 2, Math.max(opp.r, me.r) + 2);
      const minC = Math.max(0, Math.min(opp.c, me.c) - 2);
      const maxC = Math.min(N - 2, Math.max(opp.c, me.c) + 2);

      for (let r = minR; r <= maxR; r++) {
        for (let c = minC; c <= maxC; c++) {
          for (const o of ['h', 'v']) {
            // Quick collision filter
            if (o === 'h') {
              if (s.vh.has(r + ',' + c)) continue;
              if (s.vh.has(r + ',' + (c - 1)) || s.vh.has(r + ',' + (c + 1))) continue;
              if (s.vv.has(r + ',' + c)) continue;
            } else {
              if (s.vv.has(r + ',' + c)) continue;
              if (s.vv.has((r - 1) + ',' + c) || s.vv.has((r + 1) + ',' + c)) continue;
              if (s.vh.has(r + ',' + c)) continue;
            }

            // Closeness to opponent
            const distToOpp = Math.abs(r - opp.r) + Math.abs(c - opp.c);
            wallCand.push({ o, r, c, dist: distToOpp });
          }
        }
      }

      // Sort by closeness to opponent
      wallCand.sort((a, b) => a.dist - b.dist);

      // Validate top candidates with BFS
      let added = 0;
      for (const w of wallCand) {
        if (Game.canPlaceWall(s, w.o, w.r, w.c, x)) {
          out.push({ kind: AI.WALL, o: w.o, r: w.r, c: w.c });
          added++;
          if (added >= 6) break; // Check up to 6 high-priority strategic walls
        }
      }
    }

    return out;
  },

  apply(s, mv) {
    const p = s.turn;
    mv.prevTurn = p;
    if (mv.kind === AI.MOVE) {
      mv.undo = { r: s.pawns[p].r, c: s.pawns[p].c };
      Game.movePawn(s, p, mv.r, mv.c);
      Game.checkWin(s);
    } else {
      Game.placeWall(s, p, mv.o, mv.r, mv.c);
    }
    s.turn = 1 - p;
    mv.appliedWin = s.winner === p ? p : -1;
    return mv.appliedWin;
  },

  undo(s, mv) {
    const p = mv.prevTurn;
    s.turn = p;
    if (mv.kind === AI.MOVE) {
      s.pawns[p] = { r: mv.undo.r, c: mv.undo.c };
    } else {
      Game.undoWall(s, mv.o, mv.r, mv.c, p);
    }
    s.winner = -1;
  },

  search(s, depth, alpha, beta, deadline) {
    if (depth === 0 || Date.now() > deadline) return AI.scoreFor(s);
    let best = -Infinity;
    const moves = AI.genMoves(s, false);
    for (const mv of moves) {
      if (Date.now() > deadline) break;
      const win = AI.apply(s, mv);
      let val;
      if (win >= 0) val = 1000 + depth;
      else val = -AI.search(s, depth - 1, -beta, -alpha, deadline);
      AI.undo(s, mv);
      if (val > best) best = val;
      if (best > alpha) alpha = best;
      if (alpha >= beta) break;
    }
    return best;
  },

  /* Multiplayer greedy heuristic (3/4 players) */
  pickMulti(s, p, avoid) {
    const t0 = Date.now();
    let best = null, bestVal = -Infinity;
    const push = (mv, val) => {
      mv.val = val;
      if (val > bestVal) { bestVal = val; best = mv; }
    };
    const moves = Game.pawnMoves(s, p);
    for (const m of moves) {
      const s2 = Game.clone(s);
      Game.movePawn(s2, p, m.r, m.c);
      s2.turn = p;
      const d = Game.bfs(s2, p);
      if (Game.reached(s2, p, m.r, m.c)) { push({ kind: AI.MOVE, r: m.r, c: m.c }, 9000); continue; }
      const isBack = avoid && avoid.r === m.r && avoid.c === m.c;
      push({ kind: AI.MOVE, r: m.r, c: m.c }, (isBack ? -3 : 0) - d);
    }
    if (!best && moves.length) {
      best = { kind: AI.MOVE, r: moves[0].r, c: moves[0].c, val: 0 };
    }
    if (best) best.calcMs = Date.now() - t0;
    return best;
  },

  /* Public: best move for player p in state s. level 1..3 */
  pick(rawState, p, level, avoid) {
    const s = Game.clone(rawState);
    const t0 = Date.now();
    const hardLimit = t0 + 150;
    if (s.pawns.length > 2) return AI.pickMulti(s, p, avoid);

    // No walls left? Pure BFS-chase: advance along shortest path
    if (s.wallsLeft[p] === 0) {
      const moves = Game.pawnMoves(s, p);
      if (!moves.length) return null;
      let bestMv = null, bestD = Infinity, fallbackMv = null, fallbackD = Infinity;
      for (const m of moves) {
        const s2 = Game.clone(s);
        Game.movePawn(s2, p, m.r, m.c);
        s2.turn = p;
        const d = Game.bfs(s2, p);
        const isBack = avoid && avoid.r === m.r && avoid.c === m.c;
        if (isBack) {
          if (!fallbackMv || d < fallbackD) { fallbackMv = m; fallbackD = d; }
          continue;
        }
        if (d < bestD) { bestD = d; bestMv = m; }
      }
      const chosen = bestMv || fallbackMv || moves[0];
      return { kind: AI.MOVE, r: chosen.r, c: chosen.c, val: -bestD, calcMs: Date.now() - t0 };
    }

    const baseDOpp = Game.bfs(s, 1 - p);
    const baseDMe = Game.bfs(s, p);
    const depth = level === 3 ? 2 : 1;
    const moves = AI.genMoves(s, true);
    if (!moves.length) return null;

    let best = null, bestVal = -Infinity;
    for (const mv of moves) {
      if (Date.now() > hardLimit) break;
      const win = AI.apply(s, mv);
      let val;
      if (win >= 0) {
        val = 9000;
      } else {
        // Evaluate position
        val = -AI.search(s, depth - 1, -Infinity, Infinity, hardLimit);

        // Tactical Wall Placement Evaluation:
        if (mv.kind === AI.WALL) {
          const newDOpp = Game.bfs(s, 1 - p);
          const newDMe = Game.bfs(s, p);
          const oppDetour = newDOpp - baseDOpp;
          const myDetour = newDMe - baseDMe;

          if (oppDetour > 0 && myDetour <= 0) {
            // Detoured opponent without hindering self!
            val += oppDetour * 15;
            // High priority if opponent is leading or close to goal
            if (baseDOpp <= baseDMe || baseDOpp <= 4) {
              val += 18;
            }
          } else if (oppDetour <= 0) {
            // Useless wall that doesn't block opponent
            val -= 20;
          }
        }
      }
      AI.undo(s, mv);

      if (level === 1) val += (Math.random() - 0.5) * 3;
      mv.val = val;
      if (val > bestVal) { bestVal = val; best = mv; }
    }

    if (!best && moves.length) {
      best = moves[0];
    }
    if (best) best.calcMs = Date.now() - t0;
    return best;
  }
};
