// Hiệu ứng phản hồi pixel (V2, "juice" kiểu Balatro nhưng là pixel của Phố Giấy):
// xúc xắc lăn, tiền đếm số + chữ +/− bay lên, con dấu sự kiện, rung khi ra đôi / phá sản,
// lật thẻ, nền hoa văn pixel trôi chậm đổi màu theo tình thế, âm thanh tổng hợp.
// Chỉ là lớp trình bày: không đọc hay đổi luật. Phần tử thêm vào nằm ngoài #root
// (hoặc được gắn lại sau mỗi render) nên render() không phá hiệu ứng.
// Khi Codex xong U10 (design/themes/juice.css) và Agy xong A10 (assets/ui/fx/), class và sprite ở đây đổi theo.

const SOUND_KEY = 'phogiay-sound';
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('vi-VN').replace(/\./g, ' ');
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* bỏ qua */ } };
export const diceSrc = n => `../assets/ui/icons/dice-${n}.png`;

export function createFx({ tileRect = () => null } = {}) {
  let soundOn = get(SOUND_KEY) !== 'off';

  // ================= ÂM THANH (WebAudio, không cần file) =================
  let ac = null;
  function audio() {
    if (!soundOn) return null;
    try {
      if (!ac) ac = new (window.AudioContext || window.webkitAudioContext)();
      if (ac.state === 'suspended') ac.resume();
    } catch { return null; }
    return ac;
  }
  function noise(a, dur) {
    const b = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(); s.buffer = b; return s;
  }
  function env(a, t, peak, dur) {
    const g = a.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(a.destination); return g;
  }
  function tone(a, t, f0, f1, dur, peak, type = 'square') {
    const o = a.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(env(a, t, peak, dur)); o.start(t); o.stop(t + dur + 0.02);
  }
  // âm thanh kiểu máy chơi game cũ (sóng vuông) cho hợp pixel
  const SOUNDS = {
    tick(a, t) { tone(a, t, 1600, 1500, 0.025, 0.025); },
    roll(a, t) {
      for (let i = 0; i < 9; i++) {
        const s = noise(a, 0.03), f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400 + Math.random() * 1400; f.Q.value = 2;
        const at = t + i * 0.065 + Math.random() * 0.02;
        s.connect(f); f.connect(env(a, at, 0.2, 0.04)); s.start(at);
      }
    },
    land(a, t) { tone(a, t, 330, 220, 0.08, 0.08); },
    double(a, t) { [523, 659, 784].forEach((f, i) => tone(a, t + i * 0.07, f, f, 0.1, 0.06)); },
    stamp(a, t) {
      const s = noise(a, 0.1), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 600;
      s.connect(f); f.connect(env(a, t, 0.45, 0.1)); s.start(t);
      tone(a, t, 160, 70, 0.12, 0.2, 'sine');
    },
    coin(a, t) { tone(a, t, 988, 988, 0.06, 0.06); tone(a, t + 0.06, 1319, 1319, 0.22, 0.06); },
    lose(a, t) { tone(a, t, 392, 196, 0.25, 0.05, 'triangle'); },
    flip(a, t) { const s = noise(a, 0.06), f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 2500; s.connect(f); f.connect(env(a, t, 0.08, 0.06)); s.start(t); },
    // xây nhà: 3 nhát búa gỗ rồi một tiếng "đặt" trầm
    build(a, t) {
      for (let i = 0; i < 3; i++) {
        const s = noise(a, 0.04), f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 900 + i * 120; f.Q.value = 4;
        s.connect(f); f.connect(env(a, t + i * 0.13, 0.35, 0.05)); s.start(t + i * 0.13);
        tone(a, t + i * 0.13, 420 + i * 40, 300, 0.05, 0.05);
      }
      tone(a, t + 0.45, 196, 147, 0.14, 0.12, 'triangle');
    },
    // lên phố / khách sạn: thêm hợp âm vui
    grand(a, t) { [523, 659, 784, 1047].forEach((f, i) => tone(a, t + 0.55 + i * 0.08, f, f, 0.14, 0.05)); },
    // cải tạo: chổi quét + chuỗi lấp lánh đi lên
    renovate(a, t) {
      const s = noise(a, 0.35), f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.setValueAtTime(1200, t); f.frequency.linearRampToValueAtTime(5000, t + 0.35);
      s.connect(f); f.connect(env(a, t, 0.06, 0.35)); s.start(t);
      [1047, 1319, 1568, 2093, 2637].forEach((fr, i) => tone(a, t + 0.3 + i * 0.06, fr, fr, 0.09, 0.035));
    },
  };
  function play(name) {
    const a = audio();
    if (a && SOUNDS[name]) { try { SOUNDS[name](a, a.currentTime + 0.01); } catch { /* bỏ qua */ } }
  }

  // ================= NỀN HOA VĂN PIXEL =================
  // Vẽ ở độ phân giải 1/4 rồi phóng to `pixelated` để thành hoa văn pixel; ~12 hình/giây, dừng khi tab ẩn.
  const PX = 4;
  let bg = null, bgMood = 'calm', goldUntil = 0, raf = 0, last = 0, T = 0;
  const cssVar = (n, d) => (getComputedStyle(document.body).getPropertyValue(n) || '').trim() || d;
  function rosette(g, cx, cy, R, t, cols) {
    const rings = [[1, 12, 0.06], [0.78, 16, 0.07], [0.56, 9, 0.1]];
    g.lineWidth = 1;
    rings.forEach(([rr, k, amp], i) => {
      g.strokeStyle = cols[i % cols.length];
      g.beginPath();
      for (let a = 0; a <= Math.PI * 2 + 0.05; a += 0.05) {
        const r = R * rr * (1 + amp * Math.sin(k * a + t * (i % 2 ? 1 : -1)));
        const x = Math.round(cx + r * Math.cos(a)), y = Math.round(cy + r * Math.sin(a));
        if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
      }
      g.stroke();
    });
  }
  function paintBg() {
    if (!bg) return;
    const w = Math.ceil(innerWidth / PX), h = Math.ceil(innerHeight / PX), g = bg.getContext('2d');
    if (bg.width !== w || bg.height !== h) { bg.width = w; bg.height = h; }
    g.clearRect(0, 0, w, h);
    g.imageSmoothingEnabled = false;
    const mood = Date.now() < goldUntil ? 'gold' : bgMood;
    const cols = mood === 'gold' ? [cssVar('--accent-2', '#F5B71A'), cssVar('--accent', '#C93420')]
      : mood === 'danger' ? [cssVar('--bad', '#C42838'), cssVar('--accent', '#C93420')]
      : [cssVar('--station', '#344678'), cssVar('--accent', '#C93420')];
    g.globalAlpha = mood === 'calm' ? 0.14 : 0.3;
    const R = Math.max(w, h) * 0.42;
    rosette(g, 0, 0, R, T, cols);
    rosette(g, w, h, R * 1.1, -T * 0.8, cols);
    g.globalAlpha = 1;
  }
  function loop(ts) {
    raf = requestAnimationFrame(loop);
    if (document.hidden || ts - last < 83) return;
    last = ts; T += 0.015; paintBg();
  }
  function syncBg(inGame) {
    if (inGame && !bg) {
      bg = document.createElement('canvas'); bg.id = 'fx-bg'; bg.setAttribute('aria-hidden', 'true');
      document.body.prepend(bg);
      if (reduce()) paintBg(); else raf = requestAnimationFrame(loop);
    } else if (!inGame && bg) { cancelAnimationFrame(raf); bg.remove(); bg = null; }
  }
  function mood(S) {
    const p = S && S.players[S.turn];
    const next = p && p.money < 0 ? 'danger' : 'calm';
    if (next !== bgMood) { bgMood = next; if (reduce()) paintBg(); }
  }

  // ================= CHỮ BAY, RUNG, CON DẤU =================
  /** Chữ nổi lên từ phần tử `el` rồi mờ dần (vd "+200", "ĐÔI!"). */
  function pop(el, text, cls = '') {
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (!r.width) return;
    const s = document.createElement('div');
    s.className = `fx-pop ${cls}`; s.textContent = text; s.setAttribute('aria-hidden', 'true');
    s.style.left = `${r.left + r.width / 2}px`; s.style.top = `${r.top + r.height / 2}px`;
    document.body.append(s);
    setTimeout(() => s.remove(), 1100);
  }
  function shake(strong = false) {
    if (reduce()) return;
    const el = document.querySelector('.board-sec');
    if (!el) return;
    el.classList.remove('fx-shake', 'fx-shake-big'); void el.offsetWidth;
    el.classList.add(strong ? 'fx-shake-big' : 'fx-shake');
    setTimeout(() => el.classList.remove('fx-shake', 'fx-shake-big'), 420);
  }
  // Con dấu pixel A10 (assets/ui/fx/stamp-*.png): [file, rộng, cao] ở kích thước gốc
  const STAMPS = { bought: ['stamp-bought', 48, 21], transfer: ['stamp-transfer', 59, 22], bankrupt: ['stamp-bankrupt', 53, 22], double: ['stamp-double', 33, 21], district: ['stamp-monopoly', 85, 22] };
  function stampEl(id, cls) {
    const [file, w, h] = STAMPS[id], k = cls.includes('big') ? 3 : 2;
    const s = document.createElement('div');
    s.className = `fx-stamp ${cls}`; s.setAttribute('aria-hidden', 'true');
    s.innerHTML = `<img src="../assets/ui/fx/${file}.png" width="${w * k}" height="${h * k}" alt="">`;
    return s;
  }
  /** Xu vàng xoay bắn ra từ phần tử `el` (thu tiền lớn). */
  function coins(el, n = 7) {
    if (!el || reduce()) return;
    const r = el.getBoundingClientRect();
    for (let i = 0; i < n; i++) {
      const c = document.createElement('span');
      c.className = 'fx-coin'; c.setAttribute('aria-hidden', 'true');
      c.style.left = `${r.left + r.width / 2}px`; c.style.top = `${r.top + r.height / 2}px`;
      c.style.setProperty('--dx', `${Math.round((Math.random() - 0.5) * 160)}px`);
      c.style.setProperty('--dy', `${Math.round(-40 - Math.random() * 80)}px`);
      c.style.animationDelay = `0s, ${i * 30}ms`;
      document.body.append(c);
      setTimeout(() => c.remove(), 1000 + i * 30);
    }
  }
  /** Khung của phần tử; ô bàn cờ thì hỏi sa bàn 3D trước (bàn CSS bị ẩn, vị trí không khớp). */
  const rectOf = el => (el.dataset.tile != null && tileRect(+el.dataset.tile)) || el.getBoundingClientRect();
  function stamp(sel, id, cls = '') {
    const el = document.querySelector(sel);
    if (!el || !STAMPS[id]) return;
    const r = rectOf(el);
    const s = stampEl(id, cls);
    s.style.left = `${r.left + r.width / 2}px`; s.style.top = `${r.top + r.height / 2}px`;
    document.body.append(s);
    setTimeout(() => play('stamp'), reduce() ? 0 : 140);
    setTimeout(() => s.remove(), 1600);
  }
  // ================= CÔNG TRƯỜNG: XÂY NHÀ, CẢI TẠO =================
  // Áp nguyên tắc hoạt hình (ref "Animation Basic 2"): nhanh-chậm, có chuẩn bị, chi tiết phụ (bụi, lấp lánh),
  // cường điệu (nhà rơi xuống dãn dài, chạm đất bẹp ra rồi nảy). Vẽ ở lớp cố định trên tâm ô (ô đã chiếu 3D).
  function tileCenter(i) {
    const t = document.querySelector(`.board [data-tile="${i}"]`);
    if (!t) return null;
    const r = rectOf(t);
    return { el: t, x: r.left + r.width / 2, y: r.top + r.height * 0.62, w: r.width };
  }
  function spawn(cls, x, y, html = '', ms = 1200) {
    const e = document.createElement('div');
    e.className = cls; e.setAttribute('aria-hidden', 'true');
    e.style.left = `${x}px`; e.style.top = `${y}px`;
    e.innerHTML = html;
    document.body.append(e);
    setTimeout(() => e.remove(), ms);
    return e;
  }
  // Sprite công trường A14 (assets/ui/fx/build/): [file, rộng, cao, số khung, fps]
  const BUILD = {
    scaffold: ['scaffold', 32, 48, 4, 8], hammer: ['hammer', 16, 16, 4, 12], sparks: ['sparks', 16, 16, 4, 14],
    dust: ['dust-big', 48, 24, 6, 12], paint: ['paint', 24, 24, 5, 12], shine: ['shine', 16, 16, 4, 10], crane: ['crane', 48, 64, 6, 8],
  };
  /**
   * Phát một sprite A14 tại (x, y) = đáy giữa, phóng ×k (số nguyên cho nét pixel).
   * loops: số vòng; hold: giữ khung cuối thêm bao lâu (ms) trước khi mờ đi.
   */
  function sprite(id, x, y, k, { loops = 1, hold = 120, delay = 0, flip = false } = {}) {
    const [file, w, h, n, fps] = BUILD[id], W = w * k, H = h * k, dur = (n / fps) * 1000;
    const e = spawn('fx-sp', x - W / 2, y - H, '', delay + dur * loops + hold + 260);
    Object.assign(e.style, { width: `${W}px`, height: `${H}px`, backgroundImage: `url("../assets/ui/fx/build/${file}.png")`, backgroundSize: `${W * n}px ${H}px`, opacity: '0' });
    if (flip) e.style.transform = 'scaleX(-1)';
    e.animate([{ opacity: 1 }, { opacity: 1 }], { duration: dur * loops + hold, delay, fill: 'forwards' });
    e.animate([{ backgroundPositionX: '0px' }, { backgroundPositionX: `${-W * n}px` }], { duration: dur, delay, iterations: loops, easing: `steps(${n})`, fill: 'forwards' })
      .finished.then(() => { e.style.backgroundPositionX = `${-W * (n - 1)}px`; e.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 240, delay: hold, fill: 'forwards' }); }).catch(() => {});
    return e;
  }
  /**
   * Xây nhà (A14): giàn giáo dựng lên, búa gõ tóe lửa, nhà rơi xuống dãn/bẹp, bụi lớn tung.
   * Lên phố / khách sạn: cần cẩu thả khối xuống, lấp lánh, rung nhẹ.
   */
  function build(i, level) {
    play('build');
    const c = tileCenter(i);
    if (!c || reduce()) return;
    const k = Math.max(1, Math.round(c.w / 34)), grand = level >= 5;
    if (grand) {
      sprite('crane', c.x + 6 * k, c.y, k + 1, { hold: 200 });
      setTimeout(() => { sprite('dust', c.x, c.y + 4, k); play('grand'); shake(); for (let j = 0; j < 5; j++) sprite('shine', c.x + (Math.random() - 0.5) * c.w, c.y - Math.random() * c.w, k, { delay: j * 70 }); }, 760);
      return;
    }
    sprite('scaffold', c.x, c.y, k, { hold: 260 });
    sprite('hammer', c.x + 12 * k, c.y - 26 * k, k, { loops: 2, delay: 120, hold: 0, flip: true });
    sprite('sparks', c.x + 4 * k, c.y - 22 * k, k, { loops: 2, delay: 180, hold: 0 });
    const kk = Math.max(2, Math.round(c.w / 24));
    setTimeout(() => {
      spawn('fx-build', c.x, c.y, `<img src="../assets/ui/icons/house.png" width="${32 * kk}" height="${32 * kk}" alt=""><b>${level}</b>`, 1300);
      setTimeout(() => { c.el.classList.add('fx-thud'); setTimeout(() => c.el.classList.remove('fx-thud'), 300); sprite('dust', c.x, c.y + 4, k); }, 420);
    }, 520);
  }
  /** Cải tạo (A14): chổi sơn quét qua ô, vệt sáng, lấp lánh, biển "MỚI"; khối nhà đổi sang bản đã cải tạo. */
  function renovate(i) {
    play('renovate');
    const c = tileCenter(i);
    if (!c || reduce()) return;
    const k = Math.max(1, Math.round(c.w / 30));
    const brush = sprite('paint', c.x - c.w * 0.35, c.y - 6 * k, k, { loops: 2, hold: 0 });
    brush.animate([{ translate: '0 0' }, { translate: `${c.w * 0.7}px 0` }], { duration: 840, easing: 'steps(6)', fill: 'forwards' });
    c.el.classList.add('fx-reno'); setTimeout(() => c.el.classList.remove('fx-reno'), 900);
    for (let j = 0; j < 6; j++) sprite('shine', c.x + (Math.random() - 0.5) * c.w * 1.1, c.y - Math.random() * c.w * 0.9, k, { delay: 300 + j * 80, hold: 0 });
    spawn('fx-new', c.x, c.y - c.w * 0.55, 'MỚI', 1400);
  }

  function gold(seat) { goldUntil = Date.now() + 1500; play('coin'); coins(moneyEl(seat)); if (reduce()) paintBg(); }

  // ================= XÚC XẮC LĂN =================
  /** Lắc hai viên xúc xắc pixel đang hiện ở giữa bàn rồi dừng ở `dice`. Ra đôi thì rung + "ĐÔI!". */
  async function roll(dice) {
    const row = document.querySelector('.dice-row');
    const els = row ? [...row.querySelectorAll('.die')] : [];
    if (els.length < 2 || reduce()) { if (dice[0] === dice[1]) play('double'); return; }
    play('roll');
    els.forEach(e => e.classList.add('fx-tumble'));
    for (let i = 0; i < 8; i++) {
      els.forEach(e => { e.src = diceSrc(1 + Math.floor(Math.random() * 6)); });
      await wait(70);
    }
    els.forEach((e, k) => { e.src = diceSrc(dice[k]); e.classList.remove('fx-tumble'); e.classList.add('fx-land'); });
    play('land');
    if (dice[0] === dice[1]) { shake(); stamp('.dice-row', 'double', 'big'); play('double'); }
    await wait(220);
  }

  // ================= TIỀN ĐẾM SỐ =================
  const M = { shown: [], target: [], from: [], t0: [], raf: 0, lastTick: 0 };
  const DUR = 600;
  const moneyEl = k => document.querySelector(`.players .pl:nth-child(${k + 1}) .money`); // .players đầu tiên (bố cục go: hàng trên cùng)
  function paintMoney() {
    for (let k = 0; k < M.target.length; k++) {
      const m = moneyEl(k);
      if (!m) continue;
      m.textContent = fmt(M.shown[k]);
      const moving = M.shown[k] !== M.target[k];
      m.classList.toggle('fx-up', moving && M.target[k] > M.from[k]);
      m.classList.toggle('fx-down', moving && M.target[k] < M.from[k]);
      m.classList.toggle('neg', M.shown[k] < 0);
    }
  }
  function moneyLoop(ts) {
    let busy = false;
    for (let k = 0; k < M.target.length; k++) {
      if (M.shown[k] === M.target[k]) continue;
      const p = Math.min(1, (ts - M.t0[k]) / DUR), e = 1 - Math.pow(1 - p, 3);
      M.shown[k] = p >= 1 ? M.target[k] : M.from[k] + (M.target[k] - M.from[k]) * e;
      busy = true;
    }
    paintMoney();
    if (busy && ts - M.lastTick > 70) { M.lastTick = ts; play('tick'); }
    M.raf = busy ? requestAnimationFrame(moneyLoop) : 0;
  }
  function money(S) {
    if (!S) { M.target = []; M.shown = []; return; }
    if (S.players.length !== M.target.length) { M.target = S.players.map(p => p.money); M.shown = [...M.target]; M.from = [...M.target]; return; }
    const now = performance.now();
    S.players.forEach((p, k) => {
      if (p.money === M.target[k]) return;
      const d = p.money - M.target[k];
      if (reduce()) { M.shown[k] = M.target[k] = M.from[k] = p.money; return; }
      M.from[k] = M.shown[k]; M.target[k] = p.money; M.t0[k] = now;
      const el = moneyEl(k);
      pop(el, (d > 0 ? '+' : '−') + fmt(Math.abs(d)), d > 0 ? 'up' : 'down');
      if (el) { el.classList.remove('fx-bump'); void el.offsetWidth; el.classList.add('fx-bump'); }
    });
    paintMoney();
    if (!M.raf && M.shown.some((v, k) => v !== M.target[k])) M.raf = requestAnimationFrame(moneyLoop);
  }

  // ================= LẬT THẺ =================
  let cardKey = null, cardDone = true;
  function armCard(key) { cardKey = key; cardDone = false; }
  function flipCard() {
    if (cardDone) return;
    const c = document.querySelector('.card.ev');
    if (!c) return;
    cardDone = true;
    if (reduce()) return;
    c.classList.add('fx-flip'); play('flip');
  }

  /** Gọi sau mỗi render. `S` = ván đang hiện (null nếu không ở màn chơi). */
  function after(S) {
    syncBg(!!S);
    mood(S);
    money(S);
    if (S) flipCard();
  }

  return {
    get sound() { return soundOn; },
    setSound(v) { soundOn = !!v; put(SOUND_KEY, soundOn ? 'on' : 'off'); if (soundOn) audio(); },
    roll, money, stamp, pop, shake, gold, armCard, after, play, build, renovate,
  };
}
