/* ===== Quoridor Pro — Rules Engine (2/3/4 players, 7–13, skins) ===== */
const Game = {
  SIZE: 9,
  START_WALLS: 10,

  /* wall budget dynamically calculated from board size and player count */
  wallsFor(size = 9, np = 2) {
    const s = size || 9;
    const base = s <= 7 ? 8 : s === 9 ? 10 : s === 11 ? 12 : 15;
    if (np === 3) return Math.max(4, base - 2);
    if (np >= 4) return Math.max(4, base - 4);
    return base;
  },

  /* goals as objects: {t:'row'|'col'|'cell', i | r,c } */
  mkGoals(N, np) {
    if (np === 4)
      return [
        { t: 'row', i: 0 },       // starts (N-1, mid) -> heads to top row
        { t: 'row', i: N - 1 },   // starts (0, mid)   -> heads to bottom row
        { t: 'col', i: 0 },       // starts (mid, N-1) -> heads to left col
        { t: 'col', i: N - 1 }    // starts (mid, 0)   -> heads to right col
      ];
    if (np === 3)
      return [
        { t: 'row', i: 0 },       // starts bottom (N-1, mid) -> heads to top row
        { t: 'row', i: N - 1 },   // starts top (0, mid)      -> heads to bottom row
        { t: 'col', i: 0 }        // starts right (mid, N-1)  -> heads to left col (left side empty)
      ];
    return [ { t: 'row', i: 0 }, { t: 'row', i: N - 1 } ];
  },

  mkStarts(N, np) {
    const mid = (N - 1) >> 1;
    if (np === 4)
      return [ { r: N - 1, c: mid }, { r: 0, c: mid }, { r: mid, c: N - 1 }, { r: mid, c: 0 } ];
    if (np === 3)
      return [ { r: N - 1, c: mid }, { r: 0, c: mid }, { r: mid, c: N - 1 } ];
    return [ { r: N - 1, c: mid }, { r: 0, c: mid } ];
  },

  newState(size, winRule, np, skins, opts) {
    opts = opts || {};
    const solo = opts.mode === 'zombie' || opts.mode === 'puzzle';
    const N = size || 9;
    const P = solo ? 1 : Math.max(2, Math.min(4, np || 2));
    const W = solo ? (opts.mode === 'puzzle' ? 2 : 5) : Game.wallsFor(N, P);
    const mid = (N - 1) >> 1;
    const sk = (skins || [ 'classic' ]).slice(0, P);
    while (sk.length < P) sk.push('classic');
    return {
      SIZE: N,
      mode: opts.mode || 'classic',
      winRule: solo ? 'classic' : (winRule || 'classic'),
      center: { r: mid, c: mid },
      wallsMax: sk.map(() => W),
      skins: sk,
      ghostPow: sk.map(() => 0),
      firePow: sk.map(() => 0),
      pawns: solo ? [ { r: N - 1, c: mid } ] : Game.mkStarts(N, P),
      goals: solo ? [ { t: 'row', i: 0 } ] : Game.mkGoals(N, P),
      vh: new Set(),
      vv: new Set(),
      owner: {},
      wallsLeft: sk.map(() => W),
      hazards: new Set(),          // lava/pit tiles — can never be stood on
      infected: new Set(),         // zombie infection (mode: zombie)
      zombie: opts.mode === 'zombie' ? {
        frozen: 0,
        cd: 0,
        seeded: false,
        hunter: { r: 0, c: mid },
        rage: false
      } : null,
      puzzle: opts.mode === 'puzzle' ? {
        key: { r: Math.floor(N / 2), c: Math.min(2, N - 2), collected: false },
        gateRow: 0,
        portalA: { r: 1, c: N - 2 },
        portalB: { r: N - 2, c: 1 },
        parMoves: Math.round(N * 3.2)
      } : null,
      turn: 0,
      winner: -1,
      moveNo: 0,
      log: []
    };
  },

  inB(s, r, c) { return r >= 0 && r < s.SIZE && c >= 0 && c < s.SIZE; },

  /* a cell is walkable unless it's a hazard tile, infected ground, or a locked puzzle gate */
  passable(s, r, c) {
    if (s.hazards && s.hazards.has && s.hazards.has(r + ',' + c)) return false;
    if (s.infected && s.infected.has && s.infected.has(r + ',' + c)) return false;
    // In puzzle mode: Exit gate at row 0 is strictly LOCKED until the player collects the key!
    if (s.mode === 'puzzle' && s.puzzle && (!s.puzzle.key || !s.puzzle.key.collected)) {
      const gRow = s.puzzle.gateRow !== undefined ? s.puzzle.gateRow : 0;
      if (r === gRow) return false;
    }
    return true;
  },

  /* goal-cell coordinates that must never be hazard/infected */
  goalCells(s) {
    const out = [];
    if (s.mode === 'puzzle' && s.puzzle) {
      const pz = s.puzzle;
      if (!pz.key || !pz.key.collected) {
        return [ [ pz.key.r, pz.key.c ] ];
      }
      const gRow = pz.gateRow !== undefined ? pz.gateRow : 0;
      for (let c = 0; c < s.SIZE; c++) out.push([ gRow, c ]);
      return out;
    }
    for (const g of s.goals) {
      if (g.t === 'row') for (let c = 0; c < s.SIZE; c++) out.push([ g.i, c ]);
      else if (g.t === 'col') for (let r = 0; r < s.SIZE; r++) out.push([ r, g.i ]);
      else out.push([ g.r, g.c ]);
    }
    return out;
  },

  /* sprinkle 3–5 lava/pit tiles: never on starts/goals, always re-checkable paths */
  genHazards(s) {
    const N = s.SIZE;
    const count = 3 + Math.floor(Math.random() * 3);   // 3..5
    const goalSet = new Set(Game.goalCells(s).map(x => x[0] + ',' + x[1]));
    for (let tries = 0; tries < 80; tries++) {
      s.hazards.clear();
      let placed = 0, guard = 0;
      while (placed < count && guard++ < 300) {
        const r = 1 + Math.floor(Math.random() * (N - 2));
        const c = 1 + Math.floor(Math.random() * (N - 2));
        const k = r + ',' + c;
        if (s.hazards.has(k) || goalSet.has(k)) continue;
        if (s.pawns.some(p => Math.abs(p.r - r) + Math.abs(p.c - c) <= 1)) continue;
        if ((s.winRule || 'classic') === 'center' && r === s.center.r && c === s.center.c) continue;
        s.hazards.add(k); placed++;
      }
      let ok = true;
      for (let p = 0; p < s.pawns.length; p++)
        if (Game.bfs(s, p) === Infinity) { ok = false; break; }
      if (ok) return true;
    }
    s.hazards.clear();
    return false;
  },

  /* puzzle labyrinth — intricate branching puzzle with chambers & chokepoints */
  genMaze(s) {
    const N = s.SIZE;
    const target = Math.round(N * N * 0.36);   // high-challenge dense labyrinth
    let placed = 0, guard = 0;
    const put = (o, r, c) => {
      if (guard++ > 3500) return false;
      if (!Game.canPlaceWall(s, o, r, c, 0)) return false;
      if (o === 'h') s.vh.add(r + ',' + c); else s.vv.add(r + ',' + c);
      s.owner[o + ' ' + r + ',' + c] = -1;
      placed++;
      return true;
    };

    // Alternating serpentine barriers with labyrinth chokepoints
    for (let r = 1; r < N - 2; r += 2) {
      const openCol = (r % 4 === 1) ? N - 2 : 1;
      for (let c = 0; c < N - 1; c += 2) {
        if (Math.abs(c - openCol) > 1) {
          put('h', r, c);
        }
      }
    }
    // Vertical dividers creating chambers and tricky dead ends
    for (let c = 1; c < N - 2; c += 2) {
      for (let r = 0; r < N - 1; r += 2) {
        if (Math.random() < 0.65) {
          put('v', r, c);
        }
      }
    }
    // Fill remaining up to target
    while (placed < target && guard < 3500) {
      const o = Math.random() < 0.5 ? 'h' : 'v';
      put(o, Math.floor(Math.random() * (N - 1)), Math.floor(Math.random() * (N - 1)));
    }

    // Initialize Puzzle Objects:
    s.puzzle = {
      key: { r: Math.floor(N / 2), c: Math.min(2, N - 2), collected: false },
      gateRow: 0,
      portalA: { r: 1, c: N - 2 },
      portalB: { r: N - 2, c: 1 },
      parMoves: Math.round(N * 3.2)
    };

    return placed;
  },

  /* zombie arena — eerie barricades and chokepoints creating a tactical maze */
  genZombieArena(s) {
    const N = s.SIZE;
    const target = Math.round(N * 1.5);
    let placed = 0, guard = 0;
    const mid = (N - 1) >> 1;
    if (s.zombie) {
      s.zombie.hunter = { r: 0, c: mid };
    }
    while (placed < target && guard++ < 800) {
      const o = Math.random() < 0.5 ? 'h' : 'v';
      const r = 1 + Math.floor(Math.random() * (N - 2));
      const c = Math.floor(Math.random() * (N - 1));
      if (!Game.canPlaceWall(s, o, r, c, 0)) continue;
      if (o === 'h') s.vh.add(r + ',' + c); else s.vv.add(r + ',' + c);
      s.owner[o + ' ' + r + ',' + c] = -1;
      // Guarantee player can reach exit (row 0)
      if (Game.hasPath(s, 0)) {
        placed++;
      } else {
        if (o === 'h') s.vh.delete(r + ',' + c); else s.vv.delete(r + ',' + c);
        delete s.owner[o + ' ' + r + ',' + c];
      }
    }
    return placed;
  },

  /* Check if player has a valid solvable path to exit */
  hasPath(s, p = 0) {
    return Game.bfs(s, p) < Infinity;
  },

  /* Dynamic Shifting Labyrinth: Blocks the forward route and opens a new corridor elsewhere */
  shiftMaze(s) {
    if (!s || (s.mode !== 'puzzle' && s.mode !== 'zombie')) return false;
    try {
      const N = s.SIZE;
      const pathBefore = Game.tracePath(s, 0);
      if (pathBefore.length < 2) return false;

      // 1. Remove 1 existing wall far from player to open a completely new corridor
      const allWalls = [];
      s.vh.forEach(k => allWalls.push({ o: 'h', k }));
      s.vv.forEach(k => allWalls.push({ o: 'v', k }));
      if (allWalls.length < 2) return false;

      allWalls.sort(() => Math.random() - 0.5);
      let removed = null;
      for (const w of allWalls) {
        const [r, c] = w.k.split(',').map(Number);
        const dist = Math.hypot(r - s.pawns[0].r, c - s.pawns[0].c);
        if (dist >= 1.4) {
          removed = w;
          if (w.o === 'h') s.vh.delete(w.k); else s.vv.delete(w.k);
          break;
        }
      }
      if (!removed) {
        removed = allWalls[0];
        if (removed.o === 'h') s.vh.delete(removed.k); else s.vv.delete(removed.k);
      }

      // 2. Identify candidate slots that directly block the player's immediate forward path
      const blockCands = [];
      for (let i = 0; i < Math.min(3, pathBefore.length - 1); i++) {
        const [r1, c1] = pathBefore[i];
        const [r2, c2] = pathBefore[i + 1];
        if (r1 !== r2) {
          const mr = Math.min(r1, r2);
          for (const cc of [c1, c1 - 1]) {
            if (cc >= 0 && cc <= N - 2 && mr >= 0 && mr <= N - 2) {
              blockCands.push({ o: 'h', r: mr, c: cc });
            }
          }
        } else {
          const mc = Math.min(c1, c2);
          for (const rr of [r1, r1 - 1]) {
            if (rr >= 0 && rr <= N - 2 && mc >= 0 && mc <= N - 2) {
              blockCands.push({ o: 'v', r: rr, c: mc });
            }
          }
        }
      }

      // Add general slots around the player to ensure a detour is created
      for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
          const rr = s.pawns[0].r + dr, cc = s.pawns[0].c + dc;
          if (rr >= 0 && rr <= N - 2 && cc >= 0 && cc <= N - 2) {
            blockCands.push({ o: 'h', r: rr, c: cc });
            blockCands.push({ o: 'v', r: rr, c: cc });
          }
        }
      }

      let placed = null;
      for (const cand of blockCands) {
        if (removed && removed.o === cand.o && removed.k === (cand.r + ',' + cand.c)) continue;
        if (!Game.canPlaceWall(s, cand.o, cand.r, cand.c, 0)) continue;

        const k = cand.r + ',' + cand.c;
        if (cand.o === 'h') s.vh.add(k); else s.vv.add(k);

        // Guarantee that the maze is still 100% solvable
        if (Game.hasPath(s, 0)) {
          placed = cand;
          break;
        } else {
          if (cand.o === 'h') s.vh.delete(k); else s.vv.delete(k);
        }
      }

      if (!placed) {
        // Fallback: random wall placement if target block was unplaceable
        for (let attempts = 0; attempts < 25; attempts++) {
          const o = Math.random() < 0.5 ? 'h' : 'v';
          const r = Math.floor(Math.random() * (N - 1));
          const c = Math.floor(Math.random() * (N - 1));
          const k = r + ',' + c;
          if (removed && removed.o === o && removed.k === k) continue;
          if (!Game.canPlaceWall(s, o, r, c, 0)) continue;
          if (o === 'h') s.vh.add(k); else s.vv.add(k);
          if (Game.hasPath(s, 0)) {
            placed = { o, r, c };
            break;
          } else {
            if (o === 'h') s.vh.delete(k); else s.vv.delete(k);
          }
        }
      }

      if (!placed) {
        // Restore removed wall if no valid wall could be placed
        if (removed.o === 'h') s.vh.add(removed.k); else s.vv.add(removed.k);
        return false;
      }
      return true;
    } catch (e) {
      return false;
    }
  },

  /* active zombie hunter step: BFS shortest path towards the player pawn around walls */
  zombieHunterStep(s) {
    if (!s.zombie || !s.zombie.hunter) return null;
    const h = s.zombie.hunter;
    const me = s.pawns[0];
    if (h.r === me.r && h.c === me.c) return h;

    const queue = [ [ h.r, h.c, [] ] ];
    const visited = new Set([ h.r + ',' + h.c ]);
    let foundPath = null;

    while (queue.length > 0) {
      const [ r, c, path ] = queue.shift();
      if (r === me.r && c === me.c) {
        foundPath = path;
        break;
      }
      for (const [ dr, dc ] of [ [-1, 0], [1, 0], [0, -1], [0, 1] ]) {
        const nr = r + dr, nc = c + dc;
        const key = nr + ',' + nc;
        if (!Game.inB(s, nr, nc) || visited.has(key)) continue;
        if (Game.blocked(s, r, c, nr, nc)) continue;
        if (s.hazards && s.hazards.has(key)) continue;
        visited.add(key);
        queue.push([ nr, nc, path.concat([ [ nr, nc ] ]) ]);
      }
    }

    if (foundPath && foundPath.length > 0) {
      const nextStep = foundPath[0];
      h.r = nextStep[0];
      h.c = nextStep[1];
      s.infected.add(h.r + ',' + h.c);
      return h;
    }
    return null;
  },

  /* zombie: infect one more cell. 60% of the time it creeps toward the pawn */
  zombieSpread(s) {
    const N = s.SIZE, inf = s.infected;
    const goalSet = new Set(Game.goalCells(s).map(x => x[0] + ',' + x[1]));
    const me = s.pawns[0];
    if (!s.zombie.seeded) {
      s.zombie.seeded = true;
      const r0 = me.r < N / 2 ? N - 2 : 1, c0 = Math.floor(N / 2);
      if (r0 + ',' + c0 !== me.r + ',' + me.c && !goalSet.has(r0 + ',' + c0)) {
        inf.add(r0 + ',' + c0);
        return [ r0, c0 ];
      }
      return null;
    }
    const frontier = [];
    inf.forEach(k => {
      const [ r, c ] = k.split(',').map(Number);
      for (const [ dr, dc ] of [ [-1, 0], [1, 0], [0, -1], [0, 1] ]) {
        const nr = r + dr, nc = c + dc;
        const kk = nr + ',' + nc;
        if (!Game.inB(s, nr, nc) || inf.has(kk) || goalSet.has(kk)) continue;
        if (!Game.passableHaz(s, nr, nc)) continue;
        if (nr === me.r && nc === me.c) continue;   // never under the pawn itself
        frontier.push([ nr, nc ]);
      }
    });
    if (!frontier.length) return null;
    frontier.sort((a, b) =>
      (Math.abs(a[0] - me.r) + Math.abs(a[1] - me.c)) -
      (Math.abs(b[0] - me.r) + Math.abs(b[1] - me.c)));
    const pick = Math.random() < 0.85 ? frontier[0] : frontier[Math.floor(Math.random() * frontier.length)];
    inf.add(pick[0] + ',' + pick[1]);
    // 22% burst: a second cell catches the same turn — corners are never safe
    if (frontier.length > 2 && Math.random() < 0.22) {
      const rest = frontier.filter(x => x !== pick);
      const p2 = rest[Math.floor(Math.random() * rest.length)];
      inf.add(p2[0] + ',' + p2[1]);
      return [ p2[0], p2[1] ];
    }
    return pick;
  },

  passableHaz(s, r, c) { return !(s.hazards && s.hazards.has(r + ',' + c)); },

  /* zombie loss: the pawn is COMPLETELY sealed (no legal move at all) */
  zombieLost(s) {
    return s.pawns.length === 1 && Game.pawnMoves(s, 0).length === 0;
  },

  /* zombie threat = manhattan distance from pawn to hunter or nearest infected cell */
  zombieDistance(s) {
    const q = s.pawns[0];
    if (!q) return Infinity;
    let best = Infinity;
    if (s.zombie && s.zombie.hunter) {
      best = Math.abs(s.zombie.hunter.r - q.r) + Math.abs(s.zombie.hunter.c - q.c);
    }
    if (s.infected && s.infected.size) {
      s.infected.forEach(k => {
        const [ r, c ] = k.split(',').map(Number);
        const d = Math.abs(r - q.r) + Math.abs(c - q.c);
        if (d < best) best = d;
      });
    }
    return best;
  },

  clone(s) {
    return {
      SIZE: s.SIZE,
      winRule: s.winRule,
      center: { r: s.center.r, c: s.center.c },
      wallsMax: s.wallsMax.slice(),
      skins: s.skins.slice(),
      mode: s.mode,
      ghostPow: s.ghostPow.slice(),
      firePow: s.firePow.slice(),
      pawns: s.pawns.map(p => ({ r: p.r, c: p.c })),
      goals: s.goals.map(g => g.t === 'cell' ? { t: 'cell', r: g.r, c: g.c } : { t: g.t, i: g.i }),
      vh: new Set(s.vh),
      vv: new Set(s.vv),
      owner: Object.assign({}, s.owner),
      hazards: new Set(s.hazards),
      infected: new Set(s.infected),
      zombie: s.zombie ? {
        frozen: s.zombie.frozen,
        cd: s.zombie.cd,
        seeded: s.zombie.seeded,
        hunter: s.zombie.hunter ? { r: s.zombie.hunter.r, c: s.zombie.hunter.c } : null,
        rage: s.zombie.rage
      } : null,
      puzzle: s.puzzle ? {
        key: { r: s.puzzle.key.r, c: s.puzzle.key.c, collected: s.puzzle.key.collected },
        gateRow: s.puzzle.gateRow,
        portalA: { r: s.puzzle.portalA.r, c: s.puzzle.portalA.c },
        portalB: { r: s.puzzle.portalB.r, c: s.puzzle.portalB.c },
        parMoves: s.puzzle.parMoves
      } : null,
      wallsLeft: s.wallsLeft.slice(),
      turn: s.turn,
      winner: s.winner,
      moveNo: s.moveNo,
      log: s.log.slice()
    };
  },

  reached(s, p, r, c) {
    if ((s.winRule || 'classic') === 'center') return r === s.center.r && c === s.center.c;
    if (s.mode === 'puzzle' && s.puzzle) {
      const pz = s.puzzle;
      // While key is not collected, the reach/BFS target is the key itself!
      if (!pz.key || !pz.key.collected) {
        return r === pz.key.r && c === pz.key.c;
      }
      return r === (pz.gateRow !== undefined ? pz.gateRow : 0);
    }
    const g = s.goals[p];
    if (!g) return false;
    if (g.t === 'row') return r === g.i;
    if (g.t === 'col') return c === g.i;
    return r === g.r && c === g.c;
  },

  atGoal(s, p) {
    const q = s.pawns[p];
    if (!q) return false;
    if (s.mode === 'puzzle' && s.puzzle) {
      const pz = s.puzzle;
      // In puzzle mode: you ONLY win if key is collected AND you reach the exit gate!
      const gRow = pz.gateRow !== undefined ? pz.gateRow : 0;
      return !!(pz.key && pz.key.collected && q.r === gRow);
    }
    return Game.reached(s, p, q.r, q.c);
  },

  /* Wall helper: true if a wall separates (r1,c1)-(r2,c2). */
  blocked(s, r1, c1, r2, c2) {
    const dr = r2 - r1, dc = c2 - c1;
    if (Math.abs(dr) + Math.abs(dc) !== 1) return false;
    const mc = Math.min(c1, c2), mr = Math.min(r1, r2);
    if (dr !== 0) {
      return s.vh.has(mr + ',' + mc) || s.vh.has(mr + ',' + (mc - 1));
    }
    return s.vv.has(mr + ',' + mc) || s.vv.has((mr - 1) + ',' + mc);
  },

  /* BFS shortest path to goal. Returns length (steps) or Infinity */
  bfs(s, p) {
    const N = s.SIZE;
    const q = [ [ s.pawns[p].r, s.pawns[p].c, 0 ] ];
    const seen = new Uint8Array(N * N);
    seen[ s.pawns[p].r * N + s.pawns[p].c ] = 1;
    let head = 0;
    while (head < q.length) {
      const [r, c, d] = q[head++];
      if (Game.reached(s, p, r, c)) return d;
      for (const [dr, dc] of [ [-1,0],[1,0],[0,-1],[0,1] ]) {
        const nr = r + dr, nc = c + dc;
        if (Game.inB(s, nr, nc) === false) continue;
        if (Game.blocked(s, r, c, nr, nc)) continue;
        if (!Game.passable(s, nr, nc)) continue;
        const idx = nr * N + nc;
        if (seen[idx]) continue;
        seen[idx] = 1;
        q.push([nr, nc, d + 1]);
      }
    }
    return Infinity;
  },

  /* shortest path cells for the crystal skin */
  tracePath(s, p) {
    const N = s.SIZE;
    const prev = new Int16Array(N * N).fill(-1);
    const q = [ [ s.pawns[p].r, s.pawns[p].c ] ];
    const seen = new Uint8Array(N * N);
    seen[ s.pawns[p].r * N + s.pawns[p].c ] = 1;
    let head = 0;
    while (head < q.length) {
      const [r, c] = q[head++];
      if (Game.reached(s, p, r, c)) {
        const out = [[r, c]];
        let idx = r * N + c;
        while (prev[idx] >= 0) { idx = prev[idx]; out.push([ (idx / N) | 0, idx % N ]); }
        return out.reverse();   // pawn → goal order
      }
      for (const [dr, dc] of [ [-1,0],[1,0],[0,-1],[0,1] ]) {
        const nr = r + dr, nc = c + dc;
        if (!Game.inB(s, nr, nc) || Game.blocked(s, r, c, nr, nc)) continue;
        if (!Game.passable(s, nr, nc)) continue;
        const idx = nr * N + nc;
        if (seen[idx]) continue;
        seen[idx] = 1; prev[idx] = r * N + c;
        q.push([nr, nc]);
      }
    }
    return [];
  },

  /* Legal pawn moves for a player (jump + diagonal, any player count; ghost skin) */
  pawnMoves(s, p) {
    const me = s.pawns[p];
    const out = [];
    const occupant = (r, c) => {
      for (let i = 0; i < s.pawns.length; i++)
        if (i !== p && s.pawns[i].r === r && s.pawns[i].c === c) return i;
      return -1;
    };
    const free = (r, c) => {
      for (let i = 0; i < s.pawns.length; i++) {
        if (i === p) continue;
        if (s.pawns[i].r === r && s.pawns[i].c === c) return false;
      }
      return true;
    };
    for (const [dr, dc] of [ [-1,0],[1,0],[0,-1],[0,1] ]) {
      const r = me.r + dr, c = me.c + dc;
      if (!Game.inB(s, r, c)) continue;
      if (!Game.passable(s, r, c)) continue;   // hazard lava / zombie ground: never
      const isBlocked = Game.blocked(s, me.r, me.c, r, c);
      if (isBlocked) continue;
      const occ = occupant(r, c);
      if (occ >= 0) {
        const j = s.pawns[occ];
        const r2 = j.r + dr, c2 = j.c + dc;
        if (Game.inB(s, r2, c2) && !Game.blocked(s, j.r, j.c, r2, c2) && free(r2, c2) && Game.passable(s, r2, c2)) {
          out.push({ r: r2, c: c2, jump: true });
        } else {
          for (const [dr2, dc2] of [ [dc, dr], [-dc, -dr] ]) {
            const r3 = j.r + dr2, c3 = j.c + dc2;
            if (!Game.inB(s, r3, c3)) continue;
            if (Game.blocked(s, j.r, j.c, r3, c3)) continue;
            if (!free(r3, c3)) continue;
            if (!Game.passable(s, r3, c3)) continue;
            out.push({ r: r3, c: c3, jump: true });
          }
        }
        continue;
      }
      out.push({ r, c });
    }
    return out;
  },

  canPlaceWall(s, o, r, c, p) {
    if (s.wallsLeft[p] <= 0) return false;
    const m2 = s.SIZE - 2;
    if (o === 'h') {
      if (r < 0 || r > m2 || c < 0 || c > m2) return false;
      if (s.vh.has(r + ',' + c)) return false;
      if (s.vh.has(r + ',' + (c - 1)) || s.vh.has(r + ',' + (c + 1))) return false;
      if (s.vv.has(r + ',' + c)) return false;
    } else {
      if (r < 0 || r > m2 || c < 0 || c > m2) return false;
      if (s.vv.has(r + ',' + c)) return false;
      if (s.vv.has((r - 1) + ',' + c) || s.vv.has((r + 1) + ',' + c)) return false;
      if (s.vh.has(r + ',' + c)) return false;
    }
    /* every player must keep a path to their goal — except blockade mode,
       where cutting the OPPONENT'S path is the win condition (placer's own path always required) */
    if (o === 'h') s.vh.add(r + ',' + c); else s.vv.add(r + ',' + c);
    let ok = true;
    for (let i = 0; i < s.pawns.length; i++) {
      if (i === p) { if (Game.bfs(s, i) === Infinity) { ok = false; break; } continue; }
      if ((s.winRule || 'classic') !== 'blockade' && Game.bfs(s, i) === Infinity) { ok = false; break; }
    }
    if (o === 'h') s.vh.delete(r + ',' + c); else s.vv.delete(r + ',' + c);
    return ok;
  },

  listWallMoves(s) {
    const out = [];
    for (let r = 0; r < s.SIZE - 1; r++)
      for (let c = 0; c < s.SIZE - 1; c++) {
        if (Game.canPlaceWall(s, 'h', r, c, s.turn)) out.push({ o: 'h', r, c });
        if (Game.canPlaceWall(s, 'v', r, c, s.turn)) out.push({ o: 'v', r, c });
      }
    return out;
  },

  wallOwnerAt(s, o, r, c) { const k = o + ' ' + r + ',' + c; return s.owner[k]; },

  /* fire skin: walls GEOMETRICALLY touching a wall segment (the endpoints/parallel neighbours) */
  touchingWalls(s, o, r, c) {
    const out = [];
    const has = (oo, rr, cc) => { const k = oo + ' ' + rr + ',' + cc; return ((oo === 'h' ? s.vh : s.vv)).has(rr + ',' + cc) ? { o: oo, r: rr, c: cc } : null; };
    if (o === 'h') {
      [ has('h', r, c - 1), has('h', r, c + 1), has('v', r, c), has('v', r, c + 1), has('v', r + 1, c), has('v', r + 1, c + 1), has('h', r - 1, c + 1), has('h', r + 1, c + 1) ]
        .forEach(x => { if (x) out.push(x); });
    } else {
      [ has('v', r - 1, c), has('v', r + 1, c), has('h', r, c), has('h', r, c + 1), has('h', r + 1, c), has('h', r + 1, c + 1), has('v', r + 1, c - 1), has('v', r + 1, c + 1) ]
        .forEach(x => { if (x) out.push(x); });
    }
    return out;
  },

  /* detonate one enemy-owned touching wall — removing a wall only ADDS
     connectivity, so no path rule can break; the wall returns to its owner */
  fireDetonate(s, p, o, r, c) {
    if (!s.firePow || s.firePow[p] <= 0 || s.skins[p] !== 'fire') return null;
    const touch = Game.touchingWalls(s, o, r, c).find(w => s.owner[w.o + ' ' + w.r + ',' + w.c] !== undefined && s.owner[w.o + ' ' + w.r + ',' + w.c] !== p);
    if (!touch) return null;
    s.firePow[p]--;
    const victim = s.owner[touch.o + ' ' + touch.r + ',' + touch.c];
    Game.undoWall(s, touch.o, touch.r, touch.c, victim);
    return { victim, o: touch.o, r: touch.r, c: touch.c };
  },

  movePawn(s, p, r, c) {
    s.pawns[p] = { r, c };
  },

  placeWall(s, p, o, r, c) {
    if (o === 'h') s.vh.add(r + ',' + c); else s.vv.add(r + ',' + c);
    s.owner[o + ' ' + r + ',' + c] = p;
    s.wallsLeft[p]--;
    return { type: 'wall', o, r, c };
  },

  undoWall(s, o, r, c, p) {
    if (o === 'h') s.vh.delete(r + ',' + c); else s.vv.delete(r + ',' + c);
    delete s.owner[o + ' ' + r + ',' + c];
    if (p !== undefined) s.wallsLeft[p] = Math.min(s.wallsMax[p], s.wallsLeft[p] + 1);
  },

  checkWin(s) {
    for (let p = 0; p < s.pawns.length; p++)
      if (Game.atGoal(s, p)) { s.winner = p; return true; }
    if ((s.winRule || 'classic') === 'blockade' && s.pawns.length === 2) {
      for (let p = 0; p < 2; p++) {
        if (Game.bfs(s, 1 - p) === Infinity) { s.winner = p; return true; }
      }
    }
    return false;
  }
};
