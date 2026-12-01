// P8: nói chuyện bằng mic trong ván online. Lưới trực tiếp giữa những người đang ngồi:
// ai bật mic thì tự gọi (PeerJS media call, một chiều) tới mọi người ngồi khác; ai cũng tự nhận
// cuộc gọi đến và phát tiếng. Chủ phòng giữ danh sách { peerId, ghế, mic } và gửi cho mọi máy.
// Không có TURN thì giới hạn mạng giống kênh dữ liệu (4G/CGNAT có thể không nghe được).

const LEVEL = 0.035; // ngưỡng âm lượng (RMS) coi là "đang nói"

/**
 * net: đối tượng từ openHost/joinHost (có peer(), call()). cb.onSpeaking(seat, bool), cb.onError(text)
 * Trả về { set(list), toggle(), on, stop() }; list = [{ id, seat, mic }] những người đang ngồi.
 */
export function createVoice(net, cb) {
  let stream = null, list = [], ac = null, timer = 0;
  const out = new Map();   // peerId → cuộc gọi mình gọi đi (mang tiếng của mình)
  const inc = new Map();   // peerId → { call, audio, an }
  const talking = new Map(); // ghế → đang nói?

  const seatOf = id => (list.find(x => x.id === id) || {}).seat;
  function ctx() { if (!ac) { try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { ac = null; } } return ac; }
  function analyser(s) {
    const a = ctx();
    if (!a) return null;
    try { const src = a.createMediaStreamSource(s), an = a.createAnalyser(); an.fftSize = 512; src.connect(an); return an; } catch { return null; }
  }
  const rms = an => { const b = new Float32Array(an.fftSize); an.getFloatTimeDomainData(b); let t = 0; for (const v of b) t += v * v; return Math.sqrt(t / b.length); };
  let mine = null;
  function poll() {
    const now = new Map();
    for (const [id, x] of inc) if (x.an) now.set(seatOf(id), rms(x.an) > LEVEL);
    if (mine && stream) now.set(cb.mySeat(), rms(mine) > LEVEL);
    for (const [seat, v] of now) if (seat != null && talking.get(seat) !== v) { talking.set(seat, v); cb.onSpeaking(seat, v); }
    for (const seat of [...talking.keys()]) if (!now.has(seat) && talking.get(seat)) { talking.set(seat, false); cb.onSpeaking(seat, false); }
  }
  function ensurePoll() { if (!timer && (inc.size || stream)) timer = setInterval(poll, 150); if (timer && !inc.size && !stream) { clearInterval(timer); timer = 0; poll(); } }

  // cuộc gọi đến: nghe, không gửi tiếng ngược lại (ai muốn nói thì tự gọi)
  net.onCall(call => {
    if (seatOf(call.peer) == null) { call.close(); return; }
    call.answer();
    call.on('stream', s => {
      const old = inc.get(call.peer); if (old) { old.audio.remove(); }
      const audio = document.createElement('audio');
      audio.className = 'voice'; audio.autoplay = true; audio.srcObject = s; audio.hidden = true;
      document.body.append(audio);
      audio.play().catch(() => cb.onError('Bấm vào trang một lần để nghe tiếng người khác.'));
      inc.set(call.peer, { call, audio, an: analyser(s) });
      ensurePoll();
    });
    const drop = () => { const x = inc.get(call.peer); if (x && x.call === call) { x.audio.remove(); inc.delete(call.peer); ensurePoll(); } };
    call.on('close', drop); call.on('error', drop);
  });

  function sync() {
    const me = net.id();
    if (!stream || !me) return;
    const want = new Set(list.filter(x => x.id && x.id !== me).map(x => x.id));
    for (const [id, c] of out) if (!want.has(id) || c._dead) { c.close(); out.delete(id); }
    for (const id of want) {
      if (out.has(id)) continue;
      const c = net.call(id, stream);
      if (!c) continue;
      out.set(id, c);
      const gone = () => { c._dead = true; if (out.get(id) === c) out.delete(id); };
      c.on('close', gone); c.on('error', gone);
    }
  }

  return {
    get on() { return !!stream; },
    /** Danh sách người đang ngồi từ chủ phòng. */
    set(next) {
      const was = new Map(list.map(x => [x.id, !!x.mic]));
      list = Array.isArray(next) ? next.filter(x => x && typeof x.id === 'string' && Number.isInteger(x.seat)) : [];
      // người đã rời, hoặc vừa chuyển mic từ bật sang tắt: bỏ tiếng của họ
      // (PeerJS không luôn báo `close` ở phía nhận; chỉ xét lúc đổi để tin "bật mic" đến muộn không cắt nhầm)
      const micOf = id => (list.find(x => x.id === id) || {}).mic;
      for (const [id, x] of inc) if (seatOf(id) == null || (was.get(id) && micOf(id) === false)) { x.call.close(); x.audio.remove(); inc.delete(id); }
      sync(); ensurePoll();
    },
    async toggle() {
      if (stream) { this.stop(); return false; }
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { cb.onError('Trình duyệt này không cho dùng mic.'); return false; }
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true }, video: false });
      } catch {
        cb.onError('Chưa mở được mic: trình duyệt chặn hoặc bạn chưa cho phép.');
        return false;
      }
      mine = analyser(stream);
      sync(); ensurePoll();
      return true;
    },
    stop() {
      for (const c of out.values()) c.close();
      out.clear();
      if (stream) stream.getTracks().forEach(t => t.stop());
      stream = null; mine = null;
      ensurePoll();
    },
    destroy() {
      this.stop();
      for (const x of inc.values()) { x.call.close(); x.audio.remove(); }
      inc.clear(); ensurePoll();
      if (timer) clearInterval(timer);
    },
    speaking: seat => !!talking.get(seat),
  };
}
