// اختبارات منطق المحرك والمتاهة والشخصية. تشغيل: node tests/engine.test.js
const assert = require('assert');
const core = require('../src/engine/core.js');
const M = require('../src/engine/maze.js');
const C = require('../src/engine/character.js');
const LV = require('../src/data/maze.json').levels;
let n = 0, failed = 0;
function t(name, fn) { n++; try { fn(); console.log('ok   ' + name); } catch (e) { failed++; console.log('FAIL ' + name + '\n     ' + e.message); } }
const P = (rows) => M.parse(rows);
function run(m, s, dirs) { let evs = []; for (const d of dirs) { const r = M.step(m, s, d); s = r.state; evs = evs.concat(r.events); } return { s, evs }; }
const types = (evs) => evs.map(e => e.type);

// ── آلة الحالات ──
t('core: الانتقالات المسموحة فقط', () => {
  const m = new core.Machine();
  assert.strictEqual(m.go('playing'), false);          // idle → playing مرفوض
  assert.strictEqual(m.go('intro'), true);
  assert.strictEqual(m.go('playing'), true);
  assert.strictEqual(m.go('paused'), true);
  assert.strictEqual(m.go('completed'), false);        // paused → completed مرفوض
  assert.strictEqual(m.go('playing'), true);
  assert.strictEqual(m.go('completed'), true);
  assert.ok(m.log.length === 2, 'يُسجَّل كل رفض');
});
t('core: الأحداث تُبث ويمكن إلغاء الاشتراك', () => {
  const b = new core.Bus(), got = [];
  const off = b.on('X', e => got.push(e.data.v)); b.emit('X', { v: 1 }); off(); b.emit('X', { v: 2 });
  assert.deepStrictEqual(got, [1]);
});
t('core: النجوم بحسب الحل الأمثل', () => {
  assert.strictEqual(core.stars(10, 10), 3); assert.strictEqual(core.stars(12, 10), 2);
  assert.strictEqual(core.stars(13, 10), 2); assert.strictEqual(core.stars(14, 10), 1);
});

// ── الحركة والتصادم ──
const BASIC = ['#####', '#S.E#', '#####'];
t('maze: حركة صحيحة وتصادم مع الجدار', () => {
  const m = P(BASIC), s0 = M.init(m);
  const r = M.step(m, s0, 'up');
  assert.strictEqual(r.state, s0); assert.strictEqual(r.events[0].type, 'BLOCKED'); assert.strictEqual(r.events[0].why, 'wall');
  const r2 = M.step(m, s0, 'right');
  assert.deepStrictEqual([r2.state.x, r2.state.y, r2.state.moves], [2, 1, 1]);
  assert.strictEqual(s0.x, 1, 'الحالة الأصلية لا تتغير');
});
t('maze: لا خروج عن حدود الشبكة', () => {
  const m = P(['S.E']); assert.strictEqual(M.step(m, M.init(m), 'left').events[0].why, 'wall');
  assert.strictEqual(M.step(m, M.init(m), 'up').events[0].why, 'wall');
});
t('maze: الفوز عند المخرج وتجميد الحالة بعده', () => {
  const m = P(BASIC), { s, evs } = run(m, M.init(m), ['right', 'right']);
  assert.ok(s.won && types(evs).includes('WIN'));
  const again = M.step(m, s, 'left'); assert.strictEqual(again.state, s); assert.strictEqual(again.events.length, 0);
});

// ── المفاتيح والأبواب ──
const KD = ['########', '#S.kD.E#', '########'];
t('maze: الباب يُغلق بلا مفتاح', () => {
  const m = P(['#####', '#SDE#', '#####']), r = M.step(m, M.init(m), 'right');
  assert.strictEqual(r.events[0].why, 'door'); assert.strictEqual(r.state.x, 1);
});
t('maze: المفتاح يُجمع مرة واحدة والباب يستهلكه', () => {
  const m = P(KD); let { s, evs } = run(m, M.init(m), ['right', 'right']);
  assert.ok(types(evs).includes('KEY')); assert.strictEqual(M.keysHeld(s), 1);
  let r = run(m, s, ['right']); assert.ok(types(r.evs).includes('DOOR_OPEN')); assert.strictEqual(M.keysHeld(r.s), 0);
  // العودة والعبور من الباب المفتوح لا تستهلك شيئاً ولا تعيد المفتاح
  r = run(m, r.s, ['left', 'left', 'right']); assert.strictEqual(M.keysHeld(r.s), 0);
  r = run(m, r.s, ['right', 'right', 'right']); assert.ok(r.s.won);
});
t('maze: مفتاح واحد لا يفتح بابين', () => {
  const m = P(['#########', '#SkDD..E#', '#########']);
  assert.strictEqual(M.solve(m).solvable, false);
});

// ── مفاتيح التشغيل والبوابات ──
t('maze: البوابة المغلقة تحجب والمفتاح يفتحها', () => {
  const m = P(['#######', '#S1a.E#', '#######']);
  let r = M.step(m, M.init(m), 'right'); assert.ok(types(r.events).includes('SHIFT'));
  r = M.step(m, r.state, 'right'); assert.strictEqual(r.state.x, 3);
});
t('maze: البوابة المغلقة ترفض الدخول بلا تشغيل', () => {
  const m = P(['#####', '#SaE#', '#####']), r = M.step(m, M.init(m), 'right');
  assert.strictEqual(r.events[0].why, 'gate');
});
t('maze: التشغيل يقلب كل بوابات المجموعة ويفتح A ويغلق a', () => {
  const m = P(['##########', '#S1.A.a.E#', '##########']);
  assert.strictEqual(M.gateOpen(m, M.init(m), 0), true);   // A مفتوحة
  assert.strictEqual(M.gateOpen(m, M.init(m), 1), false);  // a مغلقة
  const s = M.step(m, M.init(m), 'right').state;
  assert.strictEqual(M.gateOpen(m, s, 0), false); assert.strictEqual(M.gateOpen(m, s, 1), true);
  const back = M.step(m, M.step(m, s, 'left').state, 'right').state; // الخروج ثم الدخول ثانية يقلب مجدداً
  assert.strictEqual(M.gateOpen(m, back, 1), false);
});
t('maze: المجموعتان مستقلتان', () => {
  const m = P(['#########', '#S2a.b.E#', '#########']);
  const s = M.step(m, M.init(m), 'right').state;
  assert.strictEqual(M.gateOpen(m, s, 0), false); assert.strictEqual(M.gateOpen(m, s, 1), true);
});

// ── الحل (BFS) ──
t('solve: متاهة غير قابلة للحل تُكتشف', () => {
  assert.strictEqual(M.solve(P(['#####', '#S#E#', '#####'])).solvable, false);
  assert.strictEqual(M.solve(P(['#####', '#SaE#', '#####'])).solvable, false);
});
t('solve: المسار المُعاد يفوز بعدد الحركات المعلن', () => {
  for (const l of LV) {
    const m = P(l.rows), r = M.solve(m);
    const out = run(m, M.init(m), r.path);
    assert.ok(out.s.won && out.s.moves === r.moves, l.id + ' لا يفوز بمساره');
  }
});
t('solve: الحل من منتصف اللعب وكشف الطريق المسدود', () => {
  const m = P(['#########', '#S.1.a.E#', '#########']);
  assert.strictEqual(M.solve(m).moves, 6);
  const mid = run(m, M.init(m), ['right', 'right']).s;      // على مفتاح التشغيل، البوابة مفتوحة
  assert.strictEqual(M.solve(m, mid).moves, 4);
  const dead = P(['#######', '#S1a.E#', '#.#####', '#######']);
  const s2 = run(dead, M.init(dead), ['right']).s;           // قلب المجموعة فأغلق/فتح، ما زال قابلاً بالعودة
  assert.strictEqual(M.solve(dead, s2).solvable, true);
  const trap = P(['########', '#S.A1AE#', '########']);     // الدخول على التشغيل يغلق البوابتين حول اللاعب فيُحبس
  const s3 = run(trap, M.init(trap), ['right', 'right', 'right']).s;
  assert.strictEqual(s3.x, 4);
  assert.strictEqual(M.solve(trap, s3).solvable, false);
  assert.strictEqual(M.solve(trap).solvable, false);
  // مفتاح التشغيل قابل للعكس إن وُجدت خلية مجاورة حرة: الخروج ثم الدخول يعيد القلب
  const rev = P(['#########', '#S.1A.E.#', '#########']);
  const s4 = run(rev, M.init(rev), ['right', 'right', 'left', 'right']).s;
  assert.strictEqual(M.solve(rev, s4).solvable, true);
});
t('levels: لا توجد حالة مسدودة يمكن الوصول إليها (no soft-lock)', () => {
  for (const l of LV) {
    const m = P(l.rows), seen = {}, q = [M.init(m)], bad = [];
    seen[q[0].x + ',' + q[0].y + ',' + q[0].collected + ',' + q[0].opened + ',' + q[0].flip] = 1;
    for (let h = 0; h < q.length; h++) {
      const s = q[h];
      if (!s.won && !M.solve(m, s).solvable) bad.push(s);
      for (const d of ['up', 'down', 'left', 'right']) {
        const r = M.step(m, s, d); if (r.events[0] && r.events[0].type === 'BLOCKED' || !r.events.length) continue;
        const k = r.state.x + ',' + r.state.y + ',' + r.state.collected + ',' + r.state.opened + ',' + r.state.flip;
        if (!seen[k]) { seen[k] = 1; q.push(r.state); }
      }
    }
    assert.strictEqual(bad.length, 0, l.id + ': ' + bad.length + ' حالة مسدودة من ' + q.length);
  }
});
t('levels: كل مستوى قابل للحل', () => {
  for (const l of LV) assert.ok(M.solve(P(l.rows)).solvable, l.id + ' غير قابل للحل');
});
t('levels: كل آلية معلنة لازمة فعلاً (بإزالتها يتغير الحل)', () => {
  for (const l of LV) {
    const base = M.solve(P(l.rows));
    if (l.needs.includes('switch')) {
      const no = M.solve(P(l.rows.map(r => r.replace(/[12]/g, '.'))));
      assert.strictEqual(no.solvable, false, l.id + ': المفتاح غير لازم');
    }
    if (l.needs.includes('door')) {
      const no = M.solve(P(l.rows.map(r => r.replace(/D/g, '.'))));
      assert.ok(no.moves < base.moves, l.id + ': الباب غير مؤثر');
    }
  }
});
t('levels: الصعوبة تتصاعد (أطول حل أكبر في الأخير منه في الأول)', () => {
  const mv = LV.map(l => M.solve(P(l.rows)).moves);
  assert.ok(mv[mv.length - 1] > mv[0] * 2, mv.join(','));
});
t('parse: رموز غير معروفة وصفوف مشوهة ترفض', () => {
  assert.throws(() => P(['#S?E#']), /غير معروف/);
  assert.throws(() => P(['####', '#S.E#']), /بطول/);
  assert.throws(() => P(['#...#']), /بداية/);
});

// ── الشخصية ──
function fakeTimers() { const q = []; return { q, setTimer: (f, ms) => { q.push({ f, ms }); return q.length; }, clearTimer: (id) => { q[id - 1] = null; }, fire() { const x = q.filter(Boolean).pop(); if (x) x.f(); } }; }
t('character: الحالة المؤقتة ترجع إلى idle', () => {
  const ft = fakeTimers(), c = new C.Controller({ setTimer: ft.setTimer, clearTimer: ft.clearTimer });
  c.setState('happy'); assert.strictEqual(c.state, 'happy'); ft.fire(); assert.strictEqual(c.state, 'idle');
});
t('character: الاحتفال لا تقطعه حالة أضعف', () => {
  const ft = fakeTimers(), c = new C.Controller({ setTimer: ft.setTimer, clearTimer: ft.clearTimer });
  c.setState('celebrating'); assert.strictEqual(c.setState('walking'), false); assert.strictEqual(c.state, 'celebrating');
});
t('character: الأحداث الفعلية للمتاهة تغيّر الحالة', () => {
  const ft = fakeTimers(), c = new C.Controller({ setTimer: ft.setTimer, clearTimer: ft.clearTimer });
  const m = P(['#######', '#SkD.E#', '#######']); let s = M.init(m);
  const seen = [];
  for (const d of ['up', 'right', 'right', 'right', 'right']) { const r = M.step(m, s, d); s = r.state; r.events.forEach(e => { c.react(e); }); ft.fire(); seen.push(c.history[c.history.length - 1]); }
  assert.ok(c.history.includes('blocked') && c.history.includes('happy') && c.history.includes('correct'), c.history.join(','));
  assert.ok(c.history.includes('walking'));
});
t('character: الحركة تقطع الارتطام لكن الفرح لا تقطعه الحركة', () => {
  const ft = fakeTimers(), c = new C.Controller({ setTimer: ft.setTimer, clearTimer: ft.clearTimer });
  c.setState('blocked'); assert.strictEqual(c.setState('walking'), true);
  c.setState('happy'); assert.strictEqual(c.setState('walking'), false); assert.strictEqual(c.state, 'happy');
});
t('character: reset يعيد idle فوراً', () => {
  const ft = fakeTimers(), c = new C.Controller({ setTimer: ft.setTimer, clearTimer: ft.clearTimer });
  c.setState('celebrating'); c.reset(); assert.strictEqual(c.state, 'idle'); assert.strictEqual(c.timer, null);
});
t('character: حالة مجهولة ترفض', () => { assert.strictEqual(new C.Controller().setState('flying'), false); });
t('character: destroy يلغي المؤقت', () => {
  const ft = fakeTimers(), c = new C.Controller({ setTimer: ft.setTimer, clearTimer: ft.clearTimer });
  c.setState('happy'); c.destroy(); assert.strictEqual(c.timer, null);
});

console.log('\n' + (n - failed) + '/' + n + ' passed');
process.exit(failed ? 1 : 0);
