// Hiệu ứng "đêm xổ số" (vertical slice art 0.8): lồng cầu quay số, tiền nhảy số,
// con dấu mua đất, vé cào cho thẻ, nền hoa văn in tiền, âm thanh tổng hợp.
// Chỉ là lớp trình bày: không đọc hay đổi luật. Bật/tắt bằng giao diện "vé số".
// Mọi phần tử thêm vào nằm ngoài #root (hoặc được gắn lại sau mỗi render), nên render() không phá hiệu ứng.

const SKIN_KEY = 'phogiay-skin', SOUND_KEY = 'phogiay-sound';
const reduce = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const fmt = n => (n < 0 ? '−' : '') + Math.abs(Math.round(n)).toLocaleString('vi-VN').replace(/\./g, ' ');
const wait = ms => new Promise(r => setTimeout(r, ms));
const get = k => { try { return localStorage.getItem(k); } catch { return null; } };
const put = (k, v) => { try { localStorage.setItem(k, v); } catch { /* bỏ qua */ } };

export function createFx() {
  let skin = get(SKIN_KEY) === 'xoso' ? 'xoso' : 'pixel';
  let soundOn = get(SOUND_KEY) !== 'off';
  const on = () => skin === 'xoso';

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
  function tone(a, t, f0, f1, dur, peak, type = 'sine') {
    const o = a.createOscillator(); o.type = type;
    o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    o.connect(env(a, t, peak, dur)); o.start(t); o.stop(t + dur + 0.02);
  }
  const SOUNDS = {
    tick(a, t) { tone(a, t, 2200, 1800, 0.025, 0.035, 'square'); },
    pop(a, t) { tone(a, t, 520, 980, 0.09, 0.22); },
    rattle(a, t) {
      for (let i = 0; i < 16; i++) {
        const s = noise(a, 0.03), f = a.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 2400 + Math.random() * 2400; f.Q.value = 3;
        const at = t + i * 0.055 + Math.random() * 0.02;
        s.connect(f); f.connect(env(a, at, 0.18, 0.04)); s.start(at);
      }
    },
    stamp(a, t) {
      const s = noise(a, 0.12), f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 500;
      s.connect(f); f.connect(env(a, t, 0.5, 0.12)); s.start(t);
      tone(a, t, 140, 60, 0.14, 0.45);
    },
    chime(a, t) { tone(a, t, 880, 880, 0.35, 0.12, 'triangle'); tone(a, t + 0.09, 1320, 1320, 0.45, 0.1, 'triangle'); },
    scratch(a, t) {
      const s = noise(a, 0.05), f = a.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 3000;
      s.connect(f); f.connect(env(a, t, 0.05, 0.05)); s.start(t);
    },
  };
  function play(name) {
    if (!on()) return;
    const a = audio();
    if (a && SOUNDS[name]) { try { SOUNDS[name](a, a.currentTime + 0.01); } catch { /* bỏ qua */ } }
  }

  // ================= NỀN HOA VĂN IN TIỀN =================
  let bg = null, bgMood = 'calm', bgGoldUntil = 0, bgRaf = 0, bgLast = 0, bgT = 0;
  const MOOD = { calm: ['#23407A', '#C8312B'], danger: ['#C8312B', '#7A1F1A'], gold: ['#D99A1E', '#C8312B'] };
  function drawRosette(g, cx, cy, R, t, cols) {
    const rings = [[1, 18, 0.05], [0.8, 24, 0.06], [0.6, 14, 0.08], [0.4, 10, 0.1]];
    g.lineWidth = 1;
    rings.forEach(([rr, k, amp], i) => {
      g.strokeStyle = cols[i % 2];
      for (let s = 0; s < 2; s++) {
        g.beginPath();
        for (let a = 0; a <= Math.PI * 2 + 0.03; a += 0.03) {
          const r = R * rr * (1 + amp * Math.sin(k * a + t * (i % 2 ? 1 : -1) + s * 0.9));
          const x = cx + r * Math.cos(a), y = cy + r * Math.sin(a);
          if (a === 0) g.moveTo(x, y); else g.lineTo(x, y);
        }
        g.stroke();
      }
    });
  }
  function paintBg() {
    if (!bg) return;
    const w = innerWidth, h = innerHeight, g = bg.getContext('2d');
    if (bg.width !== w || bg.height !== h) { bg.width = w; bg.height = h; }
    g.clearRect(0, 0, w, h);
    const mood = Date.now() < bgGoldUntil ? 'gold' : bgMood;
    g.globalAlpha = mood === 'calm' ? 0.16 : 0.26;
    const R = Math.max(w, h) * 0.36;
    drawRosette(g, 0, 0, R, bgT, MOOD[mood]);
    drawRosette(g, w, h, R * 1.1, -bgT * 0.8, MOOD[mood]);
    g.globalAlpha = 1;
  }
  function bgLoop(ts) {
    bgRaf = requestAnimationFrame(bgLoop);
    if (document.hidden || ts - bgLast < 66) return; // ~15 hình/giây là đủ cho hoa văn trôi chậm
    bgLast = ts; bgT += 0.012; paintBg();
  }
  function syncBg() {
    if (on() && !bg) {
      bg = document.createElement('canvas'); bg.id = 'xs-bg'; bg.setAttribute('aria-hidden', 'true');
      document.body.prepend(bg);
      if (reduce()) paintBg(); else bgRaf = requestAnimationFrame(bgLoop);
    } else if (!on() && bg) {
      cancelAnimationFrame(bgRaf); bg.remove(); bg = null;
    }
  }
  function mood(S) {
    if (!S) { bgMood = 'calm'; return; }
    const p = S.players[S.turn];
    const next = p && p.money < 0 ? 'danger' : 'calm';
    if (next !== bgMood) { bgMood = next; if (reduce()) paintBg(); }
  }
  function gold() { bgGoldUntil = Date.now() + 1800; play('chime'); if (reduce()) paintBg(); }

  // ================= LỒNG CẦU QUAY SỐ =================
  /** Quay lồng cầu tại vị trí ô xúc xắc rồi nhả hai quả cầu `dice`. */
  async function drum(dice) {
    if (!on()) return;
    const row = document.querySelector('.center .dice-row');
    const r = row ? row.getBoundingClientRect() : { left: innerWidth / 2 - 80, top: innerHeight / 2 - 60, width: 160, height: 80 };
    if (row) row.classList.add('xs-rolling');
    const box = document.createElement('div');
    box.className = 'xs-drum';
    document.body.append(box);
    const size = box.offsetWidth || 132;
    box.style.left = `${Math.max(4, r.left + r.width / 2 - size / 2)}px`;
    box.style.top = `${Math.max(4, r.top + r.height / 2 - size / 2)}px`;
    const balls = Array.from({ length: 9 }, (_, i) => `<circle class="b" cx="${50 + 26 * Math.cos(i * 0.7)}" cy="${50 + 26 * Math.sin(i * 1.3)}" r="7" style="animation-delay:-${(i * 0.13).toFixed(2)}s"/>`).join('');
    box.innerHTML = `<svg viewBox="0 0 100 100" aria-hidden="true">
      <g class="cage"><circle cx="50" cy="50" r="44" class="rim"/>${Array.from({ length: 8 }, (_, i) => `<line x1="50" y1="50" x2="${50 + 44 * Math.cos(i * Math.PI / 4)}" y2="${50 + 44 * Math.sin(i * Math.PI / 4)}"/>`).join('')}</g>
      <g class="balls">${balls}</g><circle cx="50" cy="50" r="5" class="hub"/></svg>
      <span class="xs-out" role="status" aria-live="polite"></span>`;
    const quick = reduce();
    play('rattle');
    await wait(quick ? 150 : 900);
    box.classList.add('stop');
    const out = box.querySelector('.xs-out');
    for (const n of dice) {
      const b = document.createElement('span');
      b.className = `xs-ball b${n}`; b.textContent = n;
      out.append(b); play('pop');
      await wait(quick ? 60 : 260);
    }
    await wait(quick ? 100 : 420);
    box.classList.add('gone');
    if (row) row.classList.remove('xs-rolling');
    await wait(quick ? 0 : 180);
    box.remove();
  }

  // ================= TIỀN NHẢY SỐ =================
  const M = { shown: [], target: [], from: [], t0: [], raf: 0, lastTick: 0 };
  const DUR = 650;
  function paintMoney() {
    const rows = document.querySelectorAll('.players .pl');
    rows.forEach((el, k) => {
      const m = el.querySelector('.money');
      if (!m || M.shown[k] === undefined) return;
      m.textContent = fmt(M.shown[k]);
      const moving = M.shown[k] !== M.target[k];
      m.classList.toggle('xs-up', moving && M.target[k] > M.from[k]);
      m.classList.toggle('xs-down', moving && M.target[k] < M.from[k]);
      m.classList.toggle('neg', M.shown[k] < 0);
    });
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
  /** Gọi sau mỗi render: tiền đổi thì đếm dần từ số cũ tới số mới. */
  function money(S) {
    if (!S) { M.shown = []; M.target = []; return; }
    if (S.players.length !== M.target.length) { M.target = S.players.map(p => p.money); M.shown = [...M.target]; M.from = [...M.target]; return; }
    const now = performance.now();
    S.players.forEach((p, k) => {
      if (p.money === M.target[k]) return;
      if (!on() || reduce()) { M.shown[k] = M.target[k] = M.from[k] = p.money; return; }
      M.from[k] = M.shown[k]; M.target[k] = p.money; M.t0[k] = now;
    });
    paintMoney();
    if (!M.raf && M.shown.some((v, k) => v !== M.target[k])) M.raf = requestAnimationFrame(moneyLoop);
  }

  // ================= CON DẤU =================
  function stamp(sel, text, cls = '') {
    if (!on()) return;
    const el = document.querySelector(sel);
    if (!el) return;
    const r = el.getBoundingClientRect();
    const s = document.createElement('div');
    s.className = `xs-stamp ${cls}`; s.textContent = text; s.setAttribute('aria-hidden', 'true');
    s.style.left = `${r.left + r.width / 2}px`; s.style.top = `${r.top + r.height / 2}px`;
    document.body.append(s);
    setTimeout(() => play('stamp'), reduce() ? 0 : 160);
    setTimeout(() => s.remove(), 1700);
  }

  // ================= VÉ CÀO =================
  const SC = { key: null, done: true, strokes: [], at: 0, timer: 0 };
  /** Thẻ vừa rút: lần render tới sẽ phủ lớp cào lên thẻ ở giữa bàn. */
  function armScratch(key) {
    if (!on() || reduce()) return;
    clearTimeout(SC.timer);
    Object.assign(SC, { key, done: false, strokes: [], at: Date.now() });
    SC.timer = setTimeout(() => reveal(), 7000); // không ai cào thì tự lộ
  }
  function reveal() {
    if (SC.done) return;
    SC.done = true; clearTimeout(SC.timer);
    document.body.classList.remove('xs-hide-news');
    const c = document.querySelector('.xs-scratch');
    if (c) { c.classList.add('gone'); setTimeout(() => c.remove(), 400); }
  }
  function coat(cv) {
    const g = cv.getContext('2d'), w = cv.width, h = cv.height;
    g.globalCompositeOperation = 'source-over';
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, '#B9B4A8'); grad.addColorStop(0.5, '#DCD7CB'); grad.addColorStop(1, '#A8A296');
    g.fillStyle = grad; g.fillRect(0, 0, w, h);
    g.globalAlpha = 0.35; drawRosette(g, w / 2, h / 2, Math.min(w, h) * 0.55, 0.6, ['#6E685D', '#8D877B']); g.globalAlpha = 1;
    g.fillStyle = '#4A453D'; g.textAlign = 'center';
    g.font = `800 ${Math.round(w / 9)}px "Barlow Condensed", "Arial Narrow", sans-serif`;
    g.fillText('CÀO ĐỂ XEM', w / 2, h / 2);
    g.font = `500 ${Math.round(w / 22)}px "IBM Plex Mono", monospace`;
    g.fillText('kéo chuột hoặc ngón tay', w / 2, h / 2 + w / 12);
    g.globalCompositeOperation = 'destination-out';
    g.lineCap = 'round'; g.lineJoin = 'round'; g.lineWidth = Math.max(18, w / 9);
    for (const st of SC.strokes) { g.beginPath(); st.forEach(([x, y], i) => (i ? g.lineTo(x * w, y * h) : g.moveTo(x * w, y * h))); g.stroke(); }
  }
  function cleared(cv) {
    const g = cv.getContext('2d'), { data } = g.getImageData(0, 0, cv.width, cv.height);
    let clear = 0, n = 0;
    for (let i = 3; i < data.length; i += 4 * 16) { n++; if (data[i] < 40) clear++; }
    return clear / n;
  }
  function attachScratch() {
    if (SC.done) return;
    document.body.classList.add('xs-hide-news'); // chưa cào thì chưa lộ tin ở giữa bàn
    const card = document.querySelector('.center .card.ev');
    if (!card || card.querySelector('.xs-scratch')) return;
    const r = card.getBoundingClientRect();
    if (!r.width) return;
    const cv = document.createElement('canvas');
    cv.className = 'xs-scratch';
    cv.width = Math.round(r.width); cv.height = Math.round(r.height);
    cv.setAttribute('role', 'button'); cv.setAttribute('tabindex', '0'); cv.setAttribute('aria-label', 'Vé cào: kéo để cào, hoặc nhấn Enter để lộ thẻ');
    card.append(cv);
    coat(cv);
    let cur = null, lastSnd = 0;
    const pt = e => { const b = cv.getBoundingClientRect(); return [(e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height]; };
    cv.addEventListener('pointerdown', e => { cur = [pt(e)]; SC.strokes.push(cur); cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', e => {
      if (!cur) return;
      cur.push(pt(e)); coat(cv);
      const now = performance.now(); if (now - lastSnd > 60) { lastSnd = now; play('scratch'); }
    });
    const end = () => { if (!cur) return; cur = null; if (cleared(cv) > 0.45) reveal(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); reveal(); } });
  }

  // ================= GỌI SAU MỖI RENDER =================
  function after(S) {
    document.body.dataset.skin = skin;
    syncBg();
    mood(S);
    money(S);
    if (S && S.view && S.view.kind !== 'card') reveal(); // sang lượt khác / thẻ đã qua thì bỏ lớp cào
    if (S) attachScratch(); else reveal();
  }

  return {
    get skin() { return skin; },
    get sound() { return soundOn; },
    on,
    setSkin(v) { skin = v === 'xoso' ? 'xoso' : 'pixel'; put(SKIN_KEY, skin); },
    setSound(v) { soundOn = !!v; put(SOUND_KEY, soundOn ? 'on' : 'off'); if (soundOn) audio(); },
    drum, money, stamp, gold, armScratch, reveal, after, play,
  };
}
