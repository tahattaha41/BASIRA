/* BSR Shift Maze: منطق المتاهة المتغيرة. نقي بلا DOM.
   الرموز: # جدار، . أرض، S بداية، E مخرج، k مفتاح، D باب (يستهلك مفتاحاً)،
   1 و2 مفاتيح تشغيل تقلب بوابات مجموعتها عند الدخول عليها،
   a/b بوابة مغلقة ابتداءً (المجموعة 1/2)، A/B بوابة مفتوحة ابتداءً. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.BSR = root.BSR || {}; root.BSR.maze = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  var DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  var GROUP = { a: 0, A: 0, b: 1, B: 1 };
  var OPEN_AT_START = { A: true, B: true };

  function parse(rows) {
    var h = rows.length, w = rows[0].length, m = { w: w, h: h, cells: [], keys: [], doors: [], gates: [], start: null, exit: null };
    for (var y = 0; y < h; y++) {
      if (rows[y].length !== w) throw new Error('صف بطول مختلف في السطر ' + y);
      var row = [];
      for (var x = 0; x < w; x++) {
        var c = rows[y][x], t = c;
        if (c === 'S') { m.start = [x, y]; t = '.'; }
        else if (c === 'E') { m.exit = [x, y]; t = '.'; }
        else if (c === 'k') { m.keys.push([x, y]); t = '.'; }
        else if (c === 'D') { m.doors.push([x, y]); }
        else if (c in GROUP) { m.gates.push([x, y, GROUP[c], !!OPEN_AT_START[c]]); }
        else if (c !== '#' && c !== '.' && c !== '1' && c !== '2') throw new Error('رمز غير معروف ' + c);
        row.push(t);
      }
      m.cells.push(row);
    }
    if (!m.start || !m.exit) throw new Error('المتاهة بلا بداية أو مخرج');
    if (m.keys.length > 8 || m.doors.length > 8) throw new Error('حد أقصى 8 مفاتيح و8 أبواب');
    return m;
  }

  function idx(list, x, y) { for (var i = 0; i < list.length; i++) if (list[i][0] === x && list[i][1] === y) return i; return -1; }
  function bits(n) { var c = 0; while (n) { c += n & 1; n >>= 1; } return c; }

  function init(m) {
    return { x: m.start[0], y: m.start[1], moves: 0, collected: 0, opened: 0, flip: 0, won: false };
  }
  function keysHeld(s) { return bits(s.collected) - bits(s.opened); }
  function gateOpen(m, s, gi) { var g = m.gates[gi]; return g[3] !== !!((s.flip >> g[2]) & 1); }

  // نتيجة محاولة الدخول إلى خلية: {ok, why}
  function enter(m, s, x, y) {
    if (x < 0 || y < 0 || x >= m.w || y >= m.h) return { ok: false, why: 'wall' };
    var t = m.cells[y][x];
    if (t === '#') return { ok: false, why: 'wall' };
    var gi = idx(m.gates, x, y);
    if (gi >= 0 && !gateOpen(m, s, gi)) return { ok: false, why: 'gate' };
    var di = idx(m.doors, x, y);
    if (di >= 0 && !((s.opened >> di) & 1) && keysHeld(s) < 1) return { ok: false, why: 'door' };
    return { ok: true };
  }

  // خطوة واحدة: تُرجع حالة جديدة وقائمة أحداث دون تعديل الأصل.
  function step(m, s, dir) {
    var d = DIRS[dir], ev = [];
    if (!d || s.won) return { state: s, events: [] };
    var nx = s.x + d[0], ny = s.y + d[1], r = enter(m, s, nx, ny);
    if (!r.ok) { ev.push({ type: 'BLOCKED', why: r.why, x: nx, y: ny }); return { state: s, events: ev }; }
    var n = { x: nx, y: ny, moves: s.moves + 1, collected: s.collected, opened: s.opened, flip: s.flip, won: false };
    ev.push({ type: 'MOVE', x: nx, y: ny });
    var ki = idx(m.keys, nx, ny);
    if (ki >= 0 && !((n.collected >> ki) & 1)) { n.collected |= 1 << ki; ev.push({ type: 'KEY', x: nx, y: ny }); }
    var di = idx(m.doors, nx, ny);
    if (di >= 0 && !((n.opened >> di) & 1)) { n.opened |= 1 << di; ev.push({ type: 'DOOR_OPEN', x: nx, y: ny }); }
    var t = m.cells[ny][nx];
    if (t === '1' || t === '2') { n.flip ^= 1 << (t === '1' ? 0 : 1); ev.push({ type: 'SHIFT', group: t === '1' ? 0 : 1 }); }
    if (nx === m.exit[0] && ny === m.exit[1]) { n.won = true; ev.push({ type: 'WIN', moves: n.moves }); }
    return { state: n, events: ev };
  }

  function key(s) { return s.x + ',' + s.y + ',' + s.collected + ',' + s.opened + ',' + s.flip; }

  // BFS على فضاء الحالات الكامل: أقصر حل أو عدم قابلية الحل.
  function solve(m, from) {
    var start = from ? { x: from.x, y: from.y, moves: from.moves, collected: from.collected, opened: from.opened, flip: from.flip, won: from.won } : init(m);
    var q = [start], seen = {}, prev = {};
    seen[key(start)] = true;
    var order = ['up', 'right', 'down', 'left'];
    for (var h = 0; h < q.length; h++) {
      var s = q[h];
      if (s.won) {
        var path = [], k = key(s);
        while (prev[k]) { path.push(prev[k].dir); k = prev[k].from; }
        return { solvable: true, moves: s.moves - start.moves, path: path.reverse(), states: q.length };
      }
      for (var i = 0; i < 4; i++) {
        var r = step(m, s, order[i]);
        if (!r.events.length || r.events[0].type === 'BLOCKED') continue;
        var n = r.state, nk = key(n);
        if (seen[nk]) continue;
        seen[nk] = true; prev[nk] = { from: key(s), dir: order[i] }; q.push(n);
      }
    }
    return { solvable: false, moves: -1, path: [], states: q.length };
  }

  return { parse: parse, init: init, step: step, solve: solve, keysHeld: keysHeld, gateOpen: gateOpen, DIRS: DIRS };
});
