/* BSR character: شخصية «بصيص» — متحكم حالات نقي + رسم SVG حي. المتحكم بلا DOM ويُختبر بـNode. */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else { root.BSR = root.BSR || {}; root.BSR.character = api; }
})(typeof self !== 'undefined' ? self : this, function () {
  // الأولوية: حالة أعلى لا يقطعها إلا أعلى منها أو مساوٍ لها؛ الحالات المؤقتة ترجع إلى idle.
  var STATES = {
    idle: { pri: 0, ttl: 0 }, loading: { pri: 1, ttl: 0 }, curious: { pri: 1, ttl: 1800 }, thinking: { pri: 1, ttl: 2200 },
    greeting: { pri: 2, ttl: 1600 }, walking: { pri: 2, ttl: 380 }, blocked: { pri: 2, ttl: 700 }, confused: { pri: 3, ttl: 1400 },
    happy: { pri: 3, ttl: 1500 }, correct: { pri: 4, ttl: 1300 }, wrong: { pri: 4, ttl: 1300 },
    encouraging: { pri: 3, ttl: 1800 }, celebrating: { pri: 5, ttl: 2600 }, sleeping: { pri: 0, ttl: 0 }
  };

  // الأحداث → الحالة. هنا يُربط سلوك الشخصية بأحداث اللعبة الفعلية لا بتوقيتات عشوائية.
  var REACT = { MOVE: 'walking', BLOCKED: 'blocked', KEY: 'happy', DOOR_OPEN: 'correct', SHIFT: 'curious', WIN: 'celebrating', LOSE: 'encouraging', RESET: 'idle', START: 'greeting', STUCK: 'confused' };

  function Controller(opts) {
    opts = opts || {};
    this.state = 'idle'; this.history = ['idle'];
    this.onChange = opts.onChange || function () {};
    this.setTimer = opts.setTimer || function (f, ms) { return setTimeout(f, ms); };
    this.clearTimer = opts.clearTimer || function (t) { clearTimeout(t); };
    this.timer = null;
  }
  Controller.prototype.setState = function (name) {
    var next = STATES[name];
    if (!next) return false;
    var cur = STATES[this.state];
    if (next.pri < cur.pri && this.timer) return false;     // حالة أضعف لا تقطع الأقوى الجارية
    if (this.timer) { this.clearTimer(this.timer); this.timer = null; }
    this.state = name; this.history.push(name); this.onChange(name);
    if (next.ttl) {
      var self = this;
      this.timer = this.setTimer(function () { self.timer = null; self.state = 'idle'; self.history.push('idle'); self.onChange('idle'); }, next.ttl);
    }
    return true;
  };
  Controller.prototype.react = function (event) {
    var s = REACT[event && event.type];
    return s ? this.setState(s) : false;
  };
  Controller.prototype.reset = function () {
    if (this.timer) { this.clearTimer(this.timer); this.timer = null; }
    this.state = 'idle'; this.history.push('idle'); this.onChange('idle');
  };
  Controller.prototype.destroy = function () { if (this.timer) this.clearTimer(this.timer); this.timer = null; };

  // رسم الشخصية: كائن لهب/بلورة صغير بوجه وعينين وذراعين. الحركة بـCSS مرتبطة بسمة data-state.
  function render(doc) {
    var NS = 'http://www.w3.org/2000/svg';
    function n(tag, attrs, parent) { var e = doc.createElementNS(NS, tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
    var svg = n('svg', { viewBox: '0 0 120 140', class: 'bs-char', role: 'img', 'data-state': 'idle' });
    var g = n('g', { class: 'bs-body' }, svg);
    n('ellipse', { class: 'bs-shadow', cx: 60, cy: 130, rx: 26, ry: 6 }, svg);
    n('path', { class: 'bs-flame', d: 'M60 8 C78 32 96 50 96 80 C96 108 80 124 60 124 C40 124 24 108 24 80 C24 50 42 32 60 8 Z' }, g);
    n('path', { class: 'bs-shine', d: 'M44 58 C44 46 52 38 58 34', fill: 'none' }, g);
    var face = n('g', { class: 'bs-face' }, g);
    var eyeL = n('g', { class: 'bs-eye bs-eye-l' }, face), eyeR = n('g', { class: 'bs-eye bs-eye-r' }, face);
    n('ellipse', { class: 'bs-eyeball', cx: 46, cy: 84, rx: 8, ry: 10 }, eyeL); n('circle', { class: 'bs-pupil', cx: 47, cy: 86, r: 4 }, eyeL);
    n('ellipse', { class: 'bs-eyeball', cx: 74, cy: 84, rx: 8, ry: 10 }, eyeR); n('circle', { class: 'bs-pupil', cx: 75, cy: 86, r: 4 }, eyeR);
    n('path', { class: 'bs-mouth', d: 'M50 104 Q60 112 70 104', fill: 'none' }, face);
    n('path', { class: 'bs-arm bs-arm-l', d: 'M26 92 Q14 98 12 110', fill: 'none' }, g);
    n('path', { class: 'bs-arm bs-arm-r', d: 'M94 92 Q106 98 108 110', fill: 'none' }, g);
    return svg;
  }

  // يربط المتحكم بعنصر SVG: يحدّث data-state ويتتبع نظر العينين لموضع حركة اللاعب.
  function mount(svg, ctl) {
    ctl.onChange = function (s) { svg.setAttribute('data-state', s); };
    return {
      look: function (dx, dy) { svg.style.setProperty('--lx', (dx * 3) + 'px'); svg.style.setProperty('--ly', (dy * 3) + 'px'); }
    };
  }

  return { STATES: STATES, REACT: REACT, Controller: Controller, render: render, mount: mount };
});
