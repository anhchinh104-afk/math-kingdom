'use strict';
/* =========================================================
   Math Kingdom – Vương quốc Toán học
   ========================================================= */

/* ---------- Tiện ích ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const rand = (a, b) => Math.floor(Math.random() * (b - a + 1)) + a;
const pick = arr => arr[Math.floor(Math.random() * arr.length)];
const shuffle = arr => {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};
const store = {
  get(k, d) { try { const v = localStorage.getItem('mk_' + k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem('mk_' + k, JSON.stringify(v)); } catch (e) { /* bỏ qua */ } }
};
const isActive = id => $('#' + id).classList.contains('active');

/* ---------- Âm thanh ---------- */
let soundOn = store.get('sound', true);
let actx = null;
function tone(freq, dur, type = 'sine', when = 0, vol = 0.15) {
  if (!soundOn) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t = actx.currentTime + when;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g).connect(actx.destination);
    o.start(t); o.stop(t + dur);
  } catch (e) { /* bỏ qua */ }
}
const sfx = {
  ok() { tone(660, .12, 'triangle'); tone(880, .2, 'triangle', .1); },
  bad() { tone(220, .28, 'sawtooth', 0, .06); tone(160, .3, 'sawtooth', .12, .05); },
  jump() { tone(400, .1, 'square', 0, .05); tone(700, .15, 'square', .06, .05); },
  pop() { tone(520, .08, 'sine', 0, .1); },
  win() { [523, 659, 784, 1046].forEach((f, i) => tone(f, .22, 'triangle', i * .12)); }
};
function renderSound() { $('#soundBtn').textContent = soundOn ? '🔊' : '🔇'; }
$('#soundBtn').addEventListener('click', () => { soundOn = !soundOn; store.set('sound', soundOn); renderSound(); sfx.pop(); });

/* ---------- Sao & danh hiệu ---------- */
let stars = store.get('stars', 0);
const RANKS = [
  [0, '🛡️ Hiệp sĩ tập sự'],
  [20, '⚔️ Hiệp sĩ dũng cảm'],
  [60, '🧙 Phù thủy con số'],
  [150, '👸 Hoàng tử / Công chúa Toán'],
  [300, '👑 Vua Toán học']
];
function renderStars() {
  $('#starCount').textContent = stars;
  let rank = RANKS[0][1];
  for (const [min, name] of RANKS) if (stars >= min) rank = name;
  $('#rankName').textContent = rank;
  const next = RANKS.find(r => r[0] > stars);
  $('#rankNext').textContent = next ? `Còn ${next[0] - stars} ⭐ nữa để lên "${next[1]}"` : 'Bạn đã đạt danh hiệu cao nhất! 🎉';
}
function addStars(n) {
  if (n <= 0) return;
  stars += n; store.set('stars', stars); renderStars();
  const b = $('.star-badge'); b.classList.remove('bump'); void b.offsetWidth; b.classList.add('bump');
}

/* ---------- Điều hướng ---------- */
function show(id) {
  $$('.screen').forEach(s => s.classList.toggle('active', s.id === id));
  if (id === 'game') Game.enter(); else Game.stop();
  window.scrollTo({ top: 0 });
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go]');
  if (b) { sfx.pop(); show(b.dataset.go); }
});

const levels = { learn: 1, logic: 1, game: 1 };
$$('.level-pick').forEach(g => {
  g.addEventListener('click', e => {
    const b = e.target.closest('.lv'); if (!b) return;
    $$('.lv', g).forEach(x => x.classList.toggle('active', x === b));
    levels[g.dataset.for] = +b.dataset.lv;
    sfx.pop();
  });
});

/* ---------- Nút đáp án ---------- */
function renderChoices(box, choices, onPick, big = false, keys = false) {
  box.innerHTML = '';
  choices.forEach((v, i) => {
    const b = document.createElement('button');
    b.className = 'ans' + (big ? ' big' : '');
    b.dataset.v = String(v);
    b.innerHTML = (keys ? `<span class="key">${i + 1}</span>` : '') + v;
    b.addEventListener('click', () => onPick(v, b));
    box.appendChild(b);
  });
}
function markChoices(box, correct, chosen) {
  $$('.ans', box).forEach(b => {
    b.disabled = true;
    if (b.dataset.v === String(correct)) b.classList.add('right');
    else if (b === chosen) b.classList.add('wrong');
  });
}
function makeChoices(ans, n = 4) {
  const set = new Set([ans]);
  const spread = Math.max(3, Math.round(Math.abs(ans) * 0.2));
  let guard = 0;
  while (set.size < n && guard++ < 200) {
    const v = ans + rand(1, spread) * (Math.random() < .5 ? -1 : 1);
    if (v >= 0) set.add(v);
  }
  let k = 1;
  while (set.size < n) set.add(ans + k++);
  return shuffle([...set]);
}

/* ---------- Sinh phép tính ---------- */
const SYM = { add: '+', sub: '−', mul: '×', div: '÷' };
function makeProblem(op, L) {
  if (op === 'mix') op = pick(['add', 'sub', 'mul', 'div']);
  let a, b, ans;
  switch (op) {
    case 'add':
      if (L === 1) { a = rand(1, 9); b = rand(1, 10 - a); }
      else if (L === 2) { a = rand(10, 40); b = rand(1, 50 - a); }
      else { a = rand(20, 80); b = rand(10, 100 - a); }
      ans = a + b; break;
    case 'sub':
      if (L === 1) { a = rand(2, 10); b = rand(1, a); }
      else if (L === 2) { a = rand(15, 50); b = rand(5, a); }
      else { a = rand(40, 100); b = rand(10, a); }
      ans = a - b; break;
    case 'mul':
      if (L === 1) { a = rand(1, 5); b = rand(1, 5); }
      else if (L === 2) { a = rand(2, 9); b = rand(2, 10); }
      else { a = rand(11, 25); b = rand(2, 9); }
      ans = a * b; break;
    case 'div': {
      let q;
      if (L === 1) { b = rand(2, 5); q = rand(1, 5); }
      else if (L === 2) { b = rand(2, 9); q = rand(2, 10); }
      else { b = rand(3, 12); q = rand(5, 15); }
      a = b * q; ans = q; break;
    }
  }
  return { op, a, b, ans, sym: SYM[op] };
}

const grp = (n, e) => `<span class="grp">${e.repeat(n)}</span>`;
function visualFor(p) {
  if (p.op === 'add') return grp(p.a, '🍎') + '<span class="vop">+</span>' + grp(p.b, '🍏');
  if (p.op === 'sub') return `<span class="grp">${'🍎'.repeat(p.a - p.b)}${'<span class="x">🍎</span>'.repeat(p.b)}</span><div class="vnote">Có ${p.a} quả, bớt đi ${p.b} quả</div>`;
  if (p.op === 'mul') return Array.from({ length: p.a }, () => grp(p.b, '🍓')).join('') + `<div class="vnote">${p.a} nhóm, mỗi nhóm ${p.b} quả</div>`;
  if (p.op === 'div') return grp(p.a, '🍬') + `<div class="vnote">Chia đều ${p.a} cái kẹo cho ${p.b} bạn ${'🧒'.repeat(p.b)}</div>`;
  return '';
}

/* ---------- Kết quả & pháo giấy ---------- */
const kwStars = (c, t) => (c / t >= 0.9 ? 3 : c / t >= 0.7 ? 2 : c / t >= 0.4 ? 1 : 0);
function showResult(correct, total, retry, backTo) {
  const pct = correct / total;
  addStars(correct);
  $('#rMedal').textContent = pct === 1 ? '🏆' : pct >= .8 ? '🥇' : pct >= .5 ? '🥈' : '🥉';
  $('#rTitle').textContent = pct === 1 ? 'Hoàn hảo!' : pct >= .8 ? 'Xuất sắc!' : pct >= .5 ? 'Khá lắm!' : 'Cố gắng thêm nhé!';
  $('#rScore').textContent = `Đúng ${correct}/${total} câu`;
  $('#rStars').textContent = correct > 0 ? `+${correct} ⭐` : 'Lần sau sẽ tốt hơn! 💪';
  $('#rRetry').onclick = () => { $('#result').classList.add('hidden'); retry(); };
  $('#rBack').onclick = () => { $('#result').classList.add('hidden'); show(backTo); };
  $('#result').classList.remove('hidden');
  if (pct >= .8) { confetti(); sfx.win(); }
}
function confetti() {
  const box = $('#confetti');
  const colors = ['#ff5252', '#ffd740', '#69f0ae', '#40c4ff', '#e040fb', '#ff6e40'];
  for (let i = 0; i < 90; i++) {
    const s = document.createElement('i');
    s.style.left = Math.random() * 100 + 'vw';
    s.style.background = pick(colors);
    s.style.animationDuration = (2 + Math.random() * 2) + 's';
    s.style.animationDelay = Math.random() * .6 + 's';
    box.appendChild(s);
    setTimeout(() => s.remove(), 5000);
  }
}

const PRAISE = ['Tuyệt vời! 🎉', 'Giỏi quá! 🌟', 'Chính xác! 👏', 'Xuất sắc! 🏆', 'Đúng rồi! 💯', 'Bạn thật thông minh! 🧠'];
const ENCOURAGE = ['Gần đúng rồi, cố lên nhé! 💪', 'Không sao, lần sau sẽ đúng! 🌈', 'Sai một chút thôi! 😊'];

/* =========================================================
   1. LÂU ĐÀI PHÉP TÍNH
   ========================================================= */
const OP_NAME = { add: 'Phép cộng', sub: 'Phép trừ', mul: 'Phép nhân', div: 'Phép chia', mix: 'Tổng hợp' };
const Learn = {
  total: 10, sid: 0,
  start(op) {
    this.op = op; this.level = levels.learn; this.i = 0; this.correct = 0; this.sid++;
    $('#lTitle').textContent = OP_NAME[op];
    show('learn-play'); this.next();
  },
  next() {
    if (this.i >= this.total) return this.finish();
    const p = this.cur = makeProblem(this.op, this.level);
    this.locked = false;
    $('#lCount').textContent = `${this.i + 1}/${this.total}`;
    $('#lProg').style.width = (this.i / this.total * 100) + '%';
    $('#lQ').innerHTML = `${p.a} <span class="sym">${p.sym}</span> ${p.b} = <span class="qmark">?</span>`;
    $('#lVis').innerHTML = this.level === 1 ? visualFor(p) : '';
    renderChoices($('#lAns'), makeChoices(p.ans), (v, b) => this.answer(v, b));
    $('#lMsg').textContent = pick(['Bạn tính được không? 🤔', 'Suy nghĩ thật kỹ nhé!', 'Cố lên nào! 💪', 'Câu này bạn làm được mà!']);
  },
  answer(v, btn) {
    if (this.locked) return;
    this.locked = true;
    const ok = v === this.cur.ans;
    markChoices($('#lAns'), this.cur.ans, btn);
    const qm = $('#lQ .qmark');
    qm.textContent = this.cur.ans; qm.classList.add(ok ? 'good' : 'bad');
    if (ok) { this.correct++; sfx.ok(); $('#lMsg').textContent = pick(PRAISE); }
    else { sfx.bad(); $('#lMsg').textContent = `${pick(ENCOURAGE)} Đáp án đúng là ${this.cur.ans}.`; }
    this.i++;
    const sid = this.sid;
    setTimeout(() => { if (sid === this.sid && isActive('learn-play')) this.next(); }, ok ? 1100 : 2200);
  },
  finish() {
    $('#lProg').style.width = '100%';
    window.KW && KW.complete({ lesson: '#learn/' + this.op, stars: kwStars(this.correct, this.total), score: this.correct, total: this.total });
    showResult(this.correct, this.total, () => this.start(this.op), 'learn-menu');
  }
};
$$('.op').forEach(b => b.addEventListener('click', () => { sfx.pop(); Learn.start(b.dataset.op); }));

/* Bảng cửu chương */
(function buildTables() {
  const tabs = $('#tableTabs'), grid = $('#tableGrid');
  const render = n => {
    $$('button', tabs).forEach(b => b.classList.toggle('active', +b.dataset.n === n));
    grid.innerHTML = Array.from({ length: 10 }, (_, i) => `<div>${n} × ${i + 1} = <b>${n * (i + 1)}</b></div>`).join('');
  };
  for (let n = 1; n <= 10; n++) {
    const b = document.createElement('button');
    b.textContent = n; b.dataset.n = n;
    b.addEventListener('click', () => { sfx.pop(); render(n); });
    tabs.appendChild(b);
  }
  render(2);
})();

/* =========================================================
   3. THÁP TRÍ TUỆ – TOÁN TƯ DUY
   ========================================================= */
const chip = v => `<span class="chip">${v}</span>`;
const qchip = '<span class="chip q">?</span>';

function genSeq(L) {
  const t = pick(L === 1 ? ['arith', 'desc'] : L === 2 ? ['arith', 'desc', 'geo', 'alt'] : ['geo', 'alt', 'square', 'fib', 'arith']);
  const seq = []; let rule = '';
  if (t === 'arith') {
    const s = rand(1, L * 10), d = rand(2, L === 1 ? 5 : L * 5);
    for (let i = 0; i < 5; i++) seq.push(s + i * d);
    rule = `Mỗi số sau hơn số đứng trước ${d} đơn vị (+${d}).`;
  } else if (t === 'desc') {
    const d = rand(2, L === 1 ? 5 : 9), s = d * 4 + rand(2, 30);
    for (let i = 0; i < 5; i++) seq.push(s - i * d);
    rule = `Mỗi số sau kém số đứng trước ${d} đơn vị (−${d}).`;
  } else if (t === 'geo') {
    const s = rand(1, 3), r = L === 3 ? pick([2, 3]) : 2;
    for (let i = 0; i < 5; i++) seq.push(s * r ** i);
    rule = `Mỗi số sau gấp ${r} lần số đứng trước (×${r}).`;
  } else if (t === 'alt') {
    let v = rand(1, 10); const a = rand(1, 4), b = rand(5, 9);
    for (let i = 0; i < 6; i++) { seq.push(v); v += i % 2 === 0 ? a : b; }
    rule = `Dãy lần lượt cộng ${a}, rồi cộng ${b}, rồi cộng ${a}, cộng ${b}...`;
  } else if (t === 'square') {
    const s = rand(1, 4);
    for (let i = 0; i < 5; i++) seq.push((s + i) ** 2);
    rule = `Đây là các số ${s}×${s}, ${s + 1}×${s + 1}, ${s + 2}×${s + 2}... (số chính phương).`;
  } else {
    let a = rand(1, 3), b = rand(1, 4);
    seq.push(a, b);
    while (seq.length < 6) seq.push(seq[seq.length - 1] + seq[seq.length - 2]);
    rule = 'Mỗi số bằng tổng của hai số đứng ngay trước nó.';
  }
  const miss = L === 1 ? seq.length - 1 : rand(2, seq.length - 1);
  const ans = seq[miss];
  return {
    tag: '🔢 Dãy số quy luật',
    prompt: 'Số nào thích hợp để điền vào dấu ?',
    display: seq.map((n, i) => i === miss ? qchip : chip(n)).join(''),
    ans, choices: makeChoices(ans),
    explain: `${rule} Vậy số cần tìm là ${ans}.`
  };
}

const PAT_EMO = ['🍎', '🍌', '🍇', '⭐', '🌙', '❤️', '🔷', '🟢', '🐱', '🐶', '🌸', '🚗', '🎈', '🐟', '🔺', '🟨'];
function genPattern(L) {
  const unit = pick(L === 1 ? ['AB', 'ABC', 'AAB'] : L === 2 ? ['ABC', 'AAB', 'ABB', 'AABB'] : ['ABBC', 'AABC', 'ABCB', 'ABCD', 'AABB']);
  const emos = shuffle([...PAT_EMO]).slice(0, 4);
  const map = {};
  [...new Set(unit)].forEach((c, i) => { map[c] = emos[i]; });
  const len = rand(unit.length * 2, unit.length * 3 - 1);
  const seq = Array.from({ length: len }, (_, i) => map[unit[i % unit.length]]);
  const ans = map[unit[len % unit.length]];
  return {
    tag: '🔷 Hình quy luật',
    prompt: 'Hình nào sẽ xuất hiện tiếp theo?',
    display: seq.map(chip).join('') + qchip,
    ans, choices: shuffle([...emos]), big: true,
    explain: `Nhóm ${[...unit].map(c => map[c]).join(' ')} được lặp lại liên tục, nên hình tiếp theo là ${ans}.`
  };
}

const CATS = {
  'trái cây': ['🍎', '🍌', '🍇', '🍓', '🍉', '🍍', '🍑', '🥝'],
  'con vật': ['🐶', '🐱', '🐰', '🐻', '🐼', '🦁', '🐸', '🐵'],
  'phương tiện giao thông': ['🚗', '🚌', '🚲', '✈️', '🚀', '🚢', '🚂', '🚁'],
  'rau củ': ['🥕', '🥦', '🌽', '🍆', '🥔', '🧅', '🥒'],
  'đồ dùng học tập': ['✏️', '📏', '📒', '🖍️', '📐', '🎒', '✂️']
};
const NUM_RULES = [
  { yes: 'số chẵn', no: 'số lẻ', t: n => n % 2 === 0 },
  { yes: 'số lẻ', no: 'số chẵn', t: n => n % 2 === 1 },
  { yes: 'số chia hết cho 5', no: 'số không chia hết cho 5', t: n => n % 5 === 0 },
  { yes: 'số chia hết cho 3', no: 'số không chia hết cho 3', t: n => n % 3 === 0 },
  { yes: 'số chia hết cho 4', no: 'số không chia hết cho 4', t: n => n % 4 === 0 }
];
function genOdd(L) {
  if (Math.random() < (L === 1 ? .6 : .35)) {
    const [ka, kb] = shuffle(Object.keys(CATS)).slice(0, 2);
    const same = shuffle([...CATS[ka]]).slice(0, 3), diff = pick(CATS[kb]);
    return {
      tag: '🔍 Tìm điểm khác biệt', prompt: 'Cái nào KHÁC với các bạn còn lại?', display: '',
      ans: diff, choices: shuffle([...same, diff]), big: true,
      explain: `${same.join(' ')} đều là ${ka}, còn ${diff} thuộc nhóm ${kb}.`
    };
  }
  const rule = pick(L === 1 ? NUM_RULES.slice(0, 2) : L === 2 ? NUM_RULES.slice(0, 3) : NUM_RULES.slice(2));
  const max = [20, 50, 100][L - 1];
  const same = new Set();
  while (same.size < 3) { const n = rand(1, max); if (rule.t(n)) same.add(n); }
  let diff; do { diff = rand(1, max); } while (rule.t(diff));
  const s = [...same];
  return {
    tag: '🔍 Tìm điểm khác biệt', prompt: 'Số nào KHÁC với các số còn lại?', display: '',
    ans: diff, choices: shuffle([...s, diff]),
    explain: `${s.join(', ')} đều là ${rule.yes}, chỉ có ${diff} là ${rule.no}.`
  };
}

const PZ = [['🍎', '🍌', '🍇'], ['🐱', '🐶', '🐰'], ['⭐', '🌙', '☀️'], ['🚗', '🚲', '🚀'], ['🎈', '🎁', '🧸']];
function genPuzzle(L) {
  const [A, B, C] = pick(PZ);
  const x = rand(1, 10), y = rand(1, 10), z = rand(1, 10);
  const eq = s => `<div class="eq">${s}</div>`;
  let lines, ask, ans, explain;
  if (L === 1) {
    if (Math.random() < .5) {
      lines = [`${A} + ${A} = ${2 * x}`];
      explain = `Hai ${A} bằng ${2 * x}, nên một ${A} = ${2 * x} : 2 = ${x}.`;
    } else {
      const k = rand(1, 9);
      lines = [`${A} + ${k} = ${x + k}`];
      explain = `${A} = ${x + k} − ${k} = ${x}.`;
    }
    ask = A; ans = x;
  } else if (L === 2) {
    lines = [`${A} + ${A} = ${2 * x}`, `${A} + ${B} = ${x + y}`];
    ask = B; ans = y;
    explain = `Từ dòng 1: ${A} = ${2 * x} : 2 = ${x}. Từ dòng 2: ${B} = ${x + y} − ${x} = ${y}.`;
  } else {
    lines = [`${A} + ${A} + ${A} = ${3 * x}`, `${A} + ${B} = ${x + y}`, `${B} + ${C} = ${y + z}`];
    ask = C; ans = z;
    explain = `${A} = ${3 * x} : 3 = ${x}. Rồi ${B} = ${x + y} − ${x} = ${y}. Cuối cùng ${C} = ${y + z} − ${y} = ${z}.`;
  }
  return {
    tag: '🍎 Câu đố biểu tượng', prompt: 'Mỗi hình giống nhau có cùng một giá trị. Hãy tìm giá trị của hình được hỏi!',
    display: lines.map(eq).join('') + `<div class="eq ask">${ask} = ?</div>`,
    ans, choices: makeChoices(ans), explain
  };
}

const NAMES = ['Lan', 'Minh', 'Hoa', 'Nam', 'An', 'Bi', 'Na', 'Tú', 'Mai', 'Khôi'];
const ITEMS = [
  { n: 'quả táo', e: '🍎' }, { n: 'cái kẹo', e: '🍬' }, { n: 'bông hoa', e: '🌸' },
  { n: 'quyển vở', e: '📒' }, { n: 'viên bi', e: '🔵' }, { n: 'chiếc bánh', e: '🧁' }, { n: 'quả bóng', e: '⚽' }
];
function genWord(L) {
  const name = pick(NAMES), it = pick(ITEMS);
  const kinds = L === 1 ? ['add', 'sub'] : L === 2 ? ['add', 'sub', 'mul', 'div'] : ['mul', 'div', 'age', 'two'];
  const k = pick(kinds);
  let text, ans, explain, a, b;
  const big = L === 1 ? 10 : 30;
  if (k === 'add') {
    a = rand(2, big - 2); b = rand(1, big - a); ans = a + b;
    text = `${name} có ${a} ${it.n}. Mẹ cho ${name} thêm ${b} ${it.n} nữa. Hỏi ${name} có tất cả bao nhiêu ${it.n}?`;
    explain = `"Thêm" là phép cộng: ${a} + ${b} = ${ans} (${it.n}).`;
  } else if (k === 'sub') {
    a = rand(4, big); b = rand(1, a - 1); ans = a - b;
    text = `${name} có ${a} ${it.n}. ${name} cho bạn ${b} ${it.n}. Hỏi ${name} còn lại bao nhiêu ${it.n}?`;
    explain = `"Cho bạn" tức là bớt đi, ta làm phép trừ: ${a} − ${b} = ${ans} (${it.n}).`;
  } else if (k === 'mul') {
    a = rand(2, 9); b = rand(2, L === 3 ? 9 : 5); ans = a * b;
    text = `Mỗi hộp có ${a} ${it.n}. Có ${b} hộp như vậy. Hỏi có tất cả bao nhiêu ${it.n}?`;
    explain = `${b} hộp, mỗi hộp ${a} ${it.n}: ${a} × ${b} = ${ans} (${it.n}).`;
  } else if (k === 'div') {
    b = rand(2, L === 3 ? 9 : 5); const q = rand(2, 9); a = b * q; ans = q;
    text = `Có ${a} ${it.n} chia đều cho ${b} bạn. Hỏi mỗi bạn được bao nhiêu ${it.n}?`;
    explain = `"Chia đều" là phép chia: ${a} : ${b} = ${ans} (${it.n}).`;
  } else if (k === 'age') {
    a = rand(5, 10); b = rand(2, 8); const y = rand(2, 5); ans = a + b + y;
    text = `Năm nay ${name} ${a} tuổi. Anh của ${name} hơn ${name} ${b} tuổi. Hỏi ${y} năm nữa anh của ${name} bao nhiêu tuổi?`;
    explain = `Tuổi anh năm nay: ${a} + ${b} = ${a + b}. Sau ${y} năm: ${a + b} + ${y} = ${ans} tuổi.`;
  } else {
    a = rand(10, 30); b = rand(5, 15); const c = rand(3, Math.min(20, a + b - 1)); ans = a + b - c;
    text = `Trong giỏ có ${a} ${it.n}. ${name} bỏ thêm vào ${b} ${it.n}, sau đó lấy ra ${c} ${it.n}. Hỏi trong giỏ còn bao nhiêu ${it.n}?`;
    explain = `${a} + ${b} = ${a + b}, rồi ${a + b} − ${c} = ${ans} (${it.n}).`;
  }
  return {
    tag: '📚 Toán đố vui', prompt: 'Đọc kỹ đề bài nhé:',
    display: `<div class="story">${text}<span class="pics">${it.e.repeat(Math.min(5, 3 + L))}</span></div>`,
    ans, choices: makeChoices(ans), explain
  };
}

const LOGIC_GEN = { seq: genSeq, pattern: genPattern, odd: genOdd, puzzle: genPuzzle, word: genWord };
const LOGIC_NAME = { mix: 'Thử thách IQ', seq: 'Dãy số quy luật', pattern: 'Hình quy luật', odd: 'Tìm điểm khác', puzzle: 'Câu đố biểu tượng', word: 'Toán đố vui' };
const Logic = {
  total: 10,
  start(type) {
    this.type = type; this.level = levels.logic; this.i = 0; this.correct = 0;
    $('#zTitle').textContent = LOGIC_NAME[type];
    show('logic-play'); this.next();
  },
  next() {
    if (this.i >= this.total) return this.finish();
    const t = this.type === 'mix' ? pick(Object.keys(LOGIC_GEN)) : this.type;
    const q = this.cur = LOGIC_GEN[t](this.level);
    this.locked = false;
    $('#zCount').textContent = `${this.i + 1}/${this.total}`;
    $('#zProg').style.width = (this.i / this.total * 100) + '%';
    $('#zTag').textContent = q.tag;
    $('#zPrompt').textContent = q.prompt;
    $('#zDisplay').innerHTML = q.display;
    renderChoices($('#zAns'), q.choices, (v, b) => this.answer(v, b), q.big);
    $('#zExplain').classList.add('hidden');
  },
  answer(v, btn) {
    if (this.locked) return;
    this.locked = true;
    const ok = String(v) === String(this.cur.ans);
    markChoices($('#zAns'), this.cur.ans, btn);
    const q = $('#zDisplay .chip.q, #zDisplay .eq.ask');
    if (q && q.classList.contains('chip')) { q.textContent = this.cur.ans; q.classList.remove('q'); q.style.background = ok ? '#d6f8e3' : '#ffe0e1'; }
    if (ok) { this.correct++; sfx.ok(); } else sfx.bad();
    const ex = $('#zExplain');
    ex.classList.toggle('bad', !ok);
    $('#zExHead').textContent = ok ? pick(PRAISE) : `Chưa đúng rồi! Đáp án là ${this.cur.ans}`;
    $('#zExText').textContent = '💡 ' + this.cur.explain;
    $('#zNext').textContent = this.i + 1 >= this.total ? 'Xem kết quả 🏁' : 'Câu tiếp theo →';
    ex.classList.remove('hidden');
    ex.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    this.i++;
  },
  finish() {
    $('#zProg').style.width = '100%';
    window.KW && KW.complete({ lesson: '#logic/' + this.type, stars: kwStars(this.correct, this.total), score: this.correct, total: this.total });
    showResult(this.correct, this.total, () => this.start(this.type), 'logic-menu');
  }
};
$('#zNext').addEventListener('click', () => { sfx.pop(); Logic.next(); });
$$('.lcard').forEach(b => b.addEventListener('click', () => { sfx.pop(); Logic.start(b.dataset.type); }));

/* =========================================================
   2. ĐƯỜNG ĐUA VƯỢT CHƯỚNG NGẠI VẬT
   ========================================================= */
const OBST = ['🪨', '🌵', '🔥', '🪵', '🧱', '🐲', '👾', '🦂', '🌋'];
const EMOJI_FONT = '"Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif';
const Game = {
  W: 900, H: 420, G: 350, raf: 0, state: 'idle',
  init() {
    this.cv = $('#gameCanvas');
    this.ctx = this.cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.cv.width = this.W * dpr; this.cv.height = this.H * dpr;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.best = store.get('best', 0);
    $('#gGo').addEventListener('click', () => this.start());
    $('#gRetry').addEventListener('click', () => this.start());
    $('#gChange').addEventListener('click', () => { $('#gOver').classList.add('hidden'); $('#gStart').classList.remove('hidden'); });
    document.addEventListener('keydown', e => {
      if (this.state !== 'ask' || !isActive('game')) return;
      const b = $$('#gAns .ans')[+e.key - 1];
      if (b && !b.disabled) b.click();
    });
    this.reset();
  },
  reset() {
    this.hero = { x: 150, y: 0, vy: 0, g: 0 };
    this.groundX = 0; this.hillX = 0; this.t = 0; this.flash = 0;
    this.clouds = [{ x: 120, y: 50, s: 36 }, { x: 430, y: 85, s: 46 }, { x: 700, y: 40, s: 30 }];
    this.particles = []; this.popups = []; this.obs = null;
    this.hearts = 3; this.score = 0; this.passed = 0;
    this.state = 'idle';
  },
  enter() {
    this.stop(); this.reset();
    $('#gQ').classList.add('hidden'); $('#gOver').classList.add('hidden'); $('#gStart').classList.remove('hidden');
    this.updHud(); this.draw();
  },
  start() {
    this.stop(); this.reset();
    this.level = levels.game;
    this.speed = 3.4 + this.level * 0.6;
    this.obs = this.spawn(this.W + 60);
    this.state = 'run';
    $('#gStart').classList.add('hidden'); $('#gOver').classList.add('hidden'); $('#gQ').classList.add('hidden');
    this.updHud(); sfx.pop();
    this.last = performance.now();
    this.raf = requestAnimationFrame(t => this.loop(t));
  },
  stop() { if (this.raf) cancelAnimationFrame(this.raf); this.raf = 0; },
  spawn(x) { return { x, e: pick(OBST), asked: false }; },
  loop(now) {
    const dt = Math.min(3, (now - this.last) / 16.67);
    this.last = now;
    this.update(dt);
    this.draw();
    if (this.state !== 'over') this.raf = requestAnimationFrame(t => this.loop(t));
  },
  update(dt) {
    this.t += dt;
    if (this.state === 'run' || this.state === 'jump') {
      const s = this.speed * dt;
      this.groundX = (this.groundX + s) % 60;
      this.hillX += s * 0.35;
      this.clouds.forEach(c => { c.x -= s * 0.15; if (c.x < -60) { c.x = this.W + rand(20, 120); c.y = rand(30, 100); } });
      if (this.obs) this.obs.x -= s;
    }
    if (this.state === 'run' && this.obs && !this.obs.asked && this.obs.x - this.hero.x < 190) {
      this.obs.asked = true; this.ask();
    }
    if (this.state === 'jump') {
      this.hero.vy -= this.hero.g * dt;
      this.hero.y += this.hero.vy * dt;
      if (this.hero.y <= 0) { this.hero.y = 0; this.hero.vy = 0; this.state = 'run'; }
    }
    if (this.state === 'ask') {
      this.timeLeft -= dt * 16.67;
      $('#gTimer').style.width = Math.max(0, this.timeLeft / this.timeMax * 100) + '%';
      if (this.timeLeft <= 0) this.resolve(false, null);
    }
    if (this.state === 'hit') {
      this.hitT -= dt;
      if (this.hitT <= 0) {
        if (this.hearts <= 0) { this.gameOver(); return; }
        this.state = 'run';
      }
    }
    if (this.obs && this.obs.x < -80) this.obs = this.spawn(this.W + rand(80, 320));
    this.particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.3 * dt; p.life -= dt; });
    this.particles = this.particles.filter(p => p.life > 0);
    this.popups.forEach(p => { p.y -= 0.8 * dt; p.life -= dt; });
    this.popups = this.popups.filter(p => p.life > 0);
    this.flash = Math.max(0, this.flash - 0.04 * dt);
  },
  ask() {
    this.state = 'ask';
    const L = this.level;
    const ops = L === 1 ? ['add', 'sub'] : ['add', 'sub', 'mul', 'div'];
    const pl = L === 1 ? 1 : L === 2 ? pick([1, 2]) : 2;
    const p = this.q = makeProblem(pick(ops), pl);
    this.timeMax = Math.max(4000, (12 - L * 2) * 1000 - Math.floor(this.passed / 5) * 500);
    this.timeLeft = this.timeMax;
    $('#gQText').textContent = `${p.a} ${p.sym} ${p.b} = ?`;
    $('#gTimer').style.width = '100%';
    renderChoices($('#gAns'), makeChoices(p.ans, 3), (v, b) => {
      if (this.state !== 'ask') return;
      markChoices($('#gAns'), p.ans, b);
      this.resolve(v === p.ans);
    }, false, true);
    $('#gQ').classList.remove('hidden');
    sfx.pop();
  },
  resolve(ok) {
    if (this.state !== 'ask') return;
    if (!ok) markChoices($('#gAns'), this.q.ans, null);
    setTimeout(() => { if (this.state !== 'ask') $('#gQ').classList.add('hidden'); }, ok ? 300 : 900);
    if (ok) {
      const bonus = Math.ceil(this.timeLeft / 1000);
      this.score += 10 + bonus; this.passed++;
      this.popup(`+${10 + bonus}`, this.hero.x, this.G - 110, '#2e7d32');
      if (this.passed % 5 === 0) { this.speed += 0.5; this.popup('Tăng tốc! ⚡', this.W / 2, 120, '#e65100'); }
      // Tính quỹ đạo nhảy để vượt qua chướng ngại vật
      const dist = (this.obs.x - this.hero.x) + 110;
      const F = dist / this.speed, h = 130;
      this.hero.vy = 4 * h / F; this.hero.g = 8 * h / (F * F);
      this.state = 'jump'; sfx.ok(); sfx.jump();
    } else {
      this.hearts--; this.flash = 1; sfx.bad();
      this.burst(this.obs.x, this.G - 26);
      this.popup('Ối! −1 ❤️', this.hero.x + 20, this.G - 110, '#c62828');
      this.obs = this.spawn(this.W + rand(120, 300));
      this.state = 'hit'; this.hitT = 50;
    }
    this.updHud();
  },
  gameOver() {
    this.state = 'over'; this.stop();
    $('#gQ').classList.add('hidden');
    const earned = Math.floor(this.score / 30);
    addStars(earned);
    window.KW && KW.complete({ lesson: '#game', stars: earned >= 6 ? 3 : earned >= 3 ? 2 : earned >= 1 ? 1 : 0 });
    const record = this.score > this.best;
    if (record) { this.best = this.score; store.set('best', this.best); confetti(); sfx.win(); }
    $('#gOverTitle').textContent = record ? '🎉 Kỷ lục mới!' : 'Kết thúc! 🏁';
    $('#gOverScore').textContent = `${this.score} điểm`;
    $('#gOverMsg').textContent = `Bạn đã vượt qua ${this.passed} chướng ngại vật` + (earned ? ` và nhận được ${earned} ⭐!` : '. Cố gắng thêm nhé!');
    $('#gOver').classList.remove('hidden');
    this.updHud();
  },
  updHud() {
    $('#gHearts').textContent = '❤️'.repeat(Math.max(0, this.hearts)) + '🤍'.repeat(3 - Math.max(0, this.hearts));
    $('#gScore').textContent = this.score;
    $('#gPassed').textContent = this.passed;
    $('#gBest').textContent = this.best;
  },
  popup(text, x, y, color) { this.popups.push({ text, x, y, color, life: 60 }); },
  burst(x, y) {
    const colors = ['#ff7043', '#ffca28', '#8d6e63', '#ef5350'];
    for (let i = 0; i < 22; i++) {
      this.particles.push({ x, y, vx: rand(-40, 40) / 10, vy: rand(-70, -20) / 10, life: rand(25, 45), c: pick(colors), r: rand(3, 7) });
    }
  },
  emoji(e, x, y, s) {
    const c = this.ctx;
    c.font = `${s}px ${EMOJI_FONT}`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#000'; // emoji màu sẽ bị mờ nếu fillStyle có độ trong suốt
    c.fillText(e, x, y);
  },
  draw() {
    const c = this.ctx, W = this.W, H = this.H, G = this.G;
    const sky = c.createLinearGradient(0, 0, 0, G);
    sky.addColorStop(0, '#6ec8f5'); sky.addColorStop(1, '#dff4ff');
    c.fillStyle = sky; c.fillRect(0, 0, W, G);
    // mặt trời
    c.fillStyle = '#ffd54f'; c.beginPath(); c.arc(W - 90, 60, 30, 0, Math.PI * 2); c.fill();
    this.clouds.forEach(cl => this.emoji('☁️', cl.x, cl.y, cl.s));
    // lâu đài xa
    this.emoji('🏰', W - 200 - (this.hillX * 0.2) % (W + 200) + 200, G - 60, 70);
    // đồi
    c.fillStyle = '#a5d6a7';
    for (let i = -1; i < 6; i++) {
      const x = i * 220 - (this.hillX % 220);
      c.beginPath(); c.arc(x + 110, G + 40, 120, Math.PI, 0); c.fill();
    }
    // mặt đất
    c.fillStyle = '#66bb6a'; c.fillRect(0, G, W, 14);
    c.fillStyle = '#a1887f'; c.fillRect(0, G + 14, W, H - G - 14);
    c.fillStyle = '#8d6e63';
    for (let x = -this.groundX; x < W; x += 60) { c.fillRect(x, G + 30, 26, 6); c.fillRect(x + 30, G + 50, 18, 5); }
    // chướng ngại vật
    if (this.obs) {
      if (this.state === 'ask') {
        c.fillStyle = `rgba(255,82,82,${0.15 + 0.1 * Math.sin(this.t * 0.2)})`;
        c.beginPath(); c.arc(this.obs.x, G - 26, 40, 0, Math.PI * 2); c.fill();
      }
      this.emoji(this.obs.e, this.obs.x, G - 26, 52);
    }
    // bóng nhân vật
    const hy = this.hero.y;
    c.fillStyle = 'rgba(0,0,0,.18)';
    c.beginPath(); c.ellipse(this.hero.x, G + 4, Math.max(8, 24 - hy / 8), 5, 0, 0, Math.PI * 2); c.fill();
    // nhân vật
    const bob = this.state === 'run' ? Math.abs(Math.sin(this.t * 0.25)) * 5 : 0;
    const shake = this.state === 'hit' ? Math.sin(this.t * 2) * 5 : 0;
    c.save();
    c.translate(this.hero.x + shake, G - 30 - hy - bob);
    if (this.state === 'jump') c.rotate(-0.15);
    c.scale(-1, 1);
    this.emoji(this.state === 'over' ? '🧎' : '🏃', 0, 0, 56);
    c.restore();
    if (this.state === 'hit') this.emoji('💫', this.hero.x, G - 80, 26);
    // hạt
    this.particles.forEach(p => { c.fillStyle = p.c; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill(); });
    // chữ nổi
    this.popups.forEach(p => {
      c.globalAlpha = Math.min(1, p.life / 30);
      c.font = `800 26px 'Baloo 2', sans-serif`; c.textAlign = 'center';
      c.lineWidth = 5; c.strokeStyle = '#fff'; c.strokeText(p.text, p.x, p.y);
      c.fillStyle = p.color; c.fillText(p.text, p.x, p.y);
      c.globalAlpha = 1;
    });
    if (this.flash > 0) { c.fillStyle = `rgba(255,60,60,${this.flash * 0.35})`; c.fillRect(0, 0, W, H); }
  }
};

/* ---------- Khởi động ---------- */
renderSound();
renderStars();
Game.init();
Game.updHud();
Game.draw();

/* ---------- Kids World: mở thẳng thử thách từ bản đồ & gợi ý bằng xu ---------- */
function kwDeepLink() {
  const [a, b] = location.hash.replace(/^#\/?/, '').split('/');
  if (a === 'learn' && b && OP_NAME[b]) Learn.start(b);
  else if (a === 'logic' && b && LOGIC_NAME[b]) Logic.start(b);
  else if (a === 'game') show('game');
}
kwDeepLink();
window.addEventListener('hashchange', kwDeepLink);
if (window.KW) KW.setHint(() => {
  const at = isActive('learn-play') ? ['#lAns', Learn] : isActive('logic-play') ? ['#zAns', Logic] : null;
  if (!at || at[1].locked || !at[1].cur) return null;
  return $$(at[0] + ' .ans').find(b => b.dataset.v === String(at[1].cur.ans)) || null;
});
