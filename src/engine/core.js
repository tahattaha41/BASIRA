/* BSR engine core: حالة اللعبة وانتقالاتها وبث الأحداث. منطق نقي بلا DOM، يعمل في Node والمتصفح. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.BSR = root.BSR || {}; root.BSR.core = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  // الانتقالات المسموحة فقط؛ أي انتقال آخر يُرفض ويُسجَّل خطأ بدل أن يصمت.
  var FLOW = {
    idle: ['intro'],
    intro: ['playing', 'idle'],
    playing: ['paused', 'feedback', 'completed', 'idle', 'error'],
    paused: ['playing', 'idle'],
    feedback: ['playing', 'completed', 'idle'],
    completed: ['intro', 'idle'],
    error: ['idle']
  };

  function Bus() { this.h = {}; }
  Bus.prototype.on = function (type, fn) {
    (this.h[type] = this.h[type] || []).push(fn);
    var self = this;
    return function () { self.h[type] = (self.h[type] || []).filter(function (f) { return f !== fn; }); };
  };
  Bus.prototype.emit = function (type, data) {
    var list = (this.h[type] || []).concat(this.h['*'] || []);
    for (var i = 0; i < list.length; i++) list[i]({ type: type, data: data || {} });
  };

  function Machine(bus) {
    this.state = 'idle';
    this.bus = bus || new Bus();
    this.log = [];
  }
  Machine.prototype.can = function (to) { return (FLOW[this.state] || []).indexOf(to) >= 0; };
  Machine.prototype.go = function (to) {
    if (!this.can(to)) { this.log.push('رُفض الانتقال ' + this.state + '→' + to); return false; }
    var from = this.state; this.state = to;
    this.bus.emit('STATE', { from: from, to: to });
    return true;
  };

  // نجوم من عدد الحركات مقابل الحل الأمثل: ≤الأمثل 3 نجوم، ≤الأمثل+25% نجمتان، غير ذلك نجمة.
  function stars(moves, par) {
    if (moves <= par) return 3;
    if (moves <= Math.ceil(par * 1.25)) return 2;
    return 1;
  }

  return { FLOW: FLOW, Bus: Bus, Machine: Machine, stars: stars };
});
