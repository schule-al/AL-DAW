/* ================= AL-DAW Kern: Zustand, Speichern, Sequencer, Lernpfad ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
function h(tag, attrs, ...kids) {
  const [t, ...cls] = tag.split('.');
  const el = document.createElement(t || 'div');
  if (attrs != null && (attrs.nodeType || Array.isArray(attrs) || typeof attrs !== 'object')) { kids.unshift(attrs); attrs = null; }
  if (cls.length) el.className = cls.join(' ');
  if (attrs) for (const k in attrs) {
    const v = attrs[k]; if (v == null || v === false) continue;
    if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className += ' ' + v;
    else if (k === 'style') { if (typeof v === 'string') el.style.cssText = v; else Object.assign(el.style, v); }
    else if (k === 'help') el.dataset.help = v;
    else if (k === 'feat') el.dataset.feat = v;
    else if (k === 'html') el.innerHTML = v;
    else if (k in el && k !== 'list' && typeof v !== 'string') el[k] = v;
    else el.setAttribute(k, v === true ? '' : v);
  }
  kids.flat(9).forEach(c => { if (c == null || c === false) return; el.append(c.nodeType ? c : document.createTextNode(String(c))); });
  return el;
}
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const IC = {
  play: svg('M7 4.5v15l13-7.5z'), stop: svg('M6 6h12v12H6z'), start: svg('M6 5h2.5v14H6zM20 5v14L9.5 12z'),
  loop: svg('M7 7h9.6l-2-2L16 3.6 20.4 8 16 12.4 14.6 11l2-2H7a3 3 0 0 0-3 3v1H2v-1a5 5 0 0 1 5-5zm10 10H7.4l2 2L8 20.4 3.6 16 8 11.6 9.4 13l-2 2H17a3 3 0 0 0 3-3v-1h2v1a5 5 0 0 1-5 5z'),
  metro: svg('M10 2h4l5 20H5zM11.5 4l-.7 3h2.4l-.7-3zm-1.2 5L8 19h8l-1.1-4.7L19.5 6l1.4 1.4-4.3 4.3L13.7 9z'),
  undo: svg('M9 6V2L3 8l6 6v-4h6a4 4 0 0 1 0 8h-3v2h3a6 6 0 0 0 0-12z'), redo: svg('M15 6V2l6 6-6 6v-4H9a4 4 0 0 0 0 8h3v2H9A6 6 0 0 1 9 6z'),
  menu: svg('M3 6h18v2H3zm0 5h18v2H3zm0 5h18v2H3z'), plus: svg('M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z'),
  drum: svg('M12 4C7 4 3 5.8 3 8v8c0 2.2 4 4 9 4s9-1.8 9-4V8c0-2.2-4-4-9-4zm0 2c4.4 0 7 1.4 7 2s-2.6 2-7 2-7-1.4-7-2 2.6-2 7-2zm-7 4.6c1.6.9 4.2 1.4 7 1.4s5.4-.5 7-1.4V16c0 .6-2.6 2-7 2s-7-1.4-7-2z'),
  keys: svg('M3 4h18v16H3zm2 2v12h2.5v-5H9V6H8v6H6.5V6zm6 0v7h1.5v5h2.5v-5H16V6h-1v6h-1.5V6zm7 0v12h1V6z'),
  wave: svg('M2 11h2V8h2v8h2V5h2v14h2V7h2v10h2V9h2v6h2v-4h2v2h-2v4h-2v-6h-2v8h-2V9h-2v8H8v6H6v-6H4v-3H2z'),
  save: svg('M5 3h11l4 4v14H4V3zm2 2v5h9V5zm5 8a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'),
  zin: svg('M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z'), zout: svg('M4 11h16v2H4z'), rec: svg('M12 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z'),
  cut: svg('M6 2.5a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zm0 10a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7zm0 2a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3zM8.6 8.1 21 17.6V19h-1.6L7.5 9.7zm3.7 5.2 1.6 1.2-5.3 4-1.1-1.6zM15.3 10.4 19.4 5H21v1.4l-4 3.4z'),
  check: svg('M9.5 16.2 4.8 11.5l-1.4 1.4 6.1 6.1L21 7.5l-1.4-1.4z'), lock: svg('M7 10V7a5 5 0 0 1 10 0v3h1v11H6V10zm2 0h6V7a3 3 0 0 0-6 0z')
};

/* ---------- Speicher ---------- */
const LS = {
  get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
const IDB = (() => {
  let dbp = null;
  function db() { if (dbp) return dbp; dbp = new Promise((res, rej) => { try { const r = indexedDB.open('aldaw', 2); r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('sounds')) d.createObjectStore('sounds', { keyPath: 'id' }); if (!d.objectStoreNames.contains('handles')) d.createObjectStore('handles', { keyPath: 'id' }); }; r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); } catch (e) { rej(e); } }); return dbp; }
  const tx = (mode, fn, store = 'sounds') => db().then(d => new Promise((res, rej) => { const t = d.transaction(store, mode); const r = fn(t.objectStore(store)); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); }));
  return { all: () => tx('readonly', s => s.getAll()).catch(() => []), get: id => tx('readonly', s => s.get(id)).catch(() => null), put: v => tx('readwrite', s => s.put(v)).catch(() => null), del: id => tx('readwrite', s => s.delete(id)).catch(() => null),
    hget: id => tx('readonly', s => s.get(id), 'handles').catch(() => null), hput: v => tx('readwrite', s => s.put(v), 'handles').catch(() => null), hdel: id => tx('readwrite', s => s.delete(id), 'handles').catch(() => null) };
})();

const Store = {
  index() { return LS.get('aldaw.projects', []); },
  save(p) {
    const idx = Store.index().filter(x => x.id !== p.id);
    idx.unshift({ id: p.id, name: p.name, owner: S.prof ? S.prof.name : '', updated: Date.now(), genre: p.genre || '' });
    const ok = LS.set('aldaw.p.' + p.id, p); LS.set('aldaw.projects', idx.slice(0, 80));
    return ok;
  },
  load(id) { return LS.get('aldaw.p.' + id, null); },
  del(id) { LS.del('aldaw.p.' + id); LS.set('aldaw.projects', Store.index().filter(x => x.id !== id)); }
};

/* ---------- Zustand ---------- */
const S = {
  p: null, prof: null, mode: 'learn', settings: LS.get('aldaw.settings', { maxTracks: 8 }),
  pos: 0, zoom: 72, grid: 'bar', tool: 'pointer', metro: false, perf: false, midi: null, selClip: null, selTrack: null, detailTab: 'clip', detailOpen: false,
  browserTab: 'loops', genre: 'pop', loopKey: null, rollGrid: 1, rec: false, recQuant: true, qStrength: 1, cat: 'all', undo: [], redo: [], help: false, missionOpen: true, missionView: 'cur',
  sounds: [], previewId: null, rollTool: 'pen', noteLen: 2, scaleLock: false, oct: 4, exporting: false, hintOpen: {}
};
const P = () => S.p;
const trackById = id => id === 'master' ? P().master : P().tracks.find(t => t.id === id);
/* Taktart: Länge eines Takts und eines Schlags in Sechzehntel-Schritten */
const BL = () => barLenOf(P() && P().sig);
const BEAT = () => beatLenOf(P() && P().sig);
const gridSteps = () => ({ bar: BL(), half: BL() / 2, beat: BEAT(), '16': 1 })[S.grid] || BL();
const newMaster = () => ({ id: 'master', name: 'Master', kind: 'master', vol: 0.85, pan: 0, mute: false, solo: false, fx: [], clips: [], auto: {} });
function clipById(id) { for (const t of P().tracks) { const c = t.clips.find(c => c.id === id); if (c) return { c, t }; } return null; }

/* ---------- Profile ---------- */
function allProfiles() { return LS.get('aldaw.profiles', {}); }
function saveProfile() { if (!S.prof) return; const a = allProfiles(); a[S.prof.name] = S.prof; LS.set('aldaw.profiles', a); LS.set('aldaw.lastProfile', S.prof.name); }
function newProfile(name) { return { name, cur: 0, max: 0, done: {}, steps: {}, seen: {}, free: false, lastProject: null, created: Date.now() }; }

/* ---------- Funktionen freischalten ---------- */
function unlocked() {
  const s = new Set(['always']);
  if (S.mode === 'free') { Object.keys(FEATURE_NAMES).forEach(f => s.add(f)); return s; }
  const max = S.prof ? S.prof.max : 0;
  MISSIONS.slice(0, max + 1).forEach(m => m.unlock.forEach(f => s.add(f)));
  return s;
}
let UNL = new Set();
const has = f => !f || UNL.has(f);
function featMission(f) { const i = MISSIONS.findIndex(m => m.unlock.includes(f)); return i < 0 ? null : { i, m: MISSIONS[i] }; }
function lockedToast(f) { const fm = featMission(f); toast(fm ? `Das lernst du in Mission ${fm.i + 1}: «${fm.m.title}».` : 'Diese Funktion ist noch gesperrt.', 'warn'); }

/* ---------- Rückgängig / Ändern ---------- */
const snap = () => JSON.stringify(P());
function pushUndo(before) { S.undo.push(before); if (S.undo.length > 60) S.undo.shift(); S.redo = []; }
function commit(fn, opt = {}) { const before = snap(); const r = fn(); if (snap() !== before) pushUndo(before); after(opt); return r; }
function after(opt = {}) { syncEngine(); if (!opt.noRender) render(); scheduleSave(); checkStates(); }
function undo() { if (!has('edit')) return lockedToast('edit'); if (!S.undo.length) return toast('Nichts zum Rückgängigmachen.'); S.redo.push(snap()); S.p = JSON.parse(S.undo.pop()); fixSel(); after(); emit('undo'); }
function redo() { if (!S.redo.length) return; S.undo.push(snap()); S.p = JSON.parse(S.redo.pop()); fixSel(); after(); }
function fixSel() { if (S.selClip && !clipById(S.selClip)) S.selClip = null; if (S.selTrack && !trackById(S.selTrack)) S.selTrack = null; }
let saveT = null;
function scheduleSave() { if (typeof Save !== 'undefined') Save.dirty = true; clearTimeout(saveT); saveT = setTimeout(() => { if (P() && !Store.save(P())) toast('Speichern hat nicht geklappt. Der Speicher ist voll oder gesperrt.', 'warn'); setSaved(); }, 700); }
function setSaved() { const el = $('#savedInfo'); if (el) el.textContent = 'Gespeichert'; }

/* ---------- Engine-Verbindung ---------- */
function syncEngine() {
  if (!Eng.ctx || !P()) return;
  const ids = new Set(P().tracks.map(t => t.id)); ids.add('master');
  Object.keys(Eng.trackNodes).forEach(id => { if (!ids.has(id)) Eng.removeTrack(id); });
  Eng.ensureTrack(P().master, P().bpm);
  P().tracks.forEach(t => { Eng.ensureTrack(t, P().bpm); if (t.kind === 'inst' && t.inst === 'wam') Eng.wamInstrument(t, wamChanged); });
  Eng.routeSidechains(P().tracks);
  Eng.applyMix(P().tracks, P().master);
  queueAutotune();
}
/* Web-Plugins */
const instParams = t => t.inst === 'wam' ? { wamTrack: t.id } : t.inst === 'sampler' ? t.sampler : t.synth;
let wamT = null;
function wamChanged() { clearTimeout(wamT); wamT = setTimeout(() => { if (S.detailOpen && S.detailTab === 'dev') renderDetail(); }, 50); }
Eng.onWamChange = wamChanged;
async function collectWamStates() {
  if (!Eng.ctx || !P()) return;
  for (const t of P().tracks) {
    const w = Eng.wamInst[t.id]; if (t.inst === 'wam' && w && w.inst && t.wam) { try { t.wam.state = await w.inst.audioNode.getState(); } catch (e) {} }
    const n = Eng.trackNodes[t.id]; if (!n) continue;
    for (const fd of t.fx) { if (fd.type !== 'wam') continue; const x = n.fx.find(f => f.id === fd.id); if (x && x.node.wam && x.node.wam.inst) { try { fd.p.state = await x.node.wam.inst.audioNode.getState(); } catch (e) {} } }
  }
}
/* Transposer und Auto-Tune */
function trackTranspose(t) { return t.fx.reduce((s, f) => s + (f.on && f.type === 'transpose' ? Math.round(f.p.semi * 24 - 12) : 0), 0); }
// Auto-Tune und Stimmhöhe werden vorausberechnet, in der Reihenfolge der Effektkette.
function voiceStages(t, sid) {
  const st = []; let cur = sid;
  t.fx.forEach(f => {
    if (!f.on) return;
    if (f.type === 'autotune') { const k = `${cur}|at|${f.p.scale | 0}|${Math.round(f.p.speed * 10)}`; st.push({ from: cur, key: k, opt: { speed: f.p.speed, scale: f.p.scale | 0 } }); cur = k; }
    if (f.type === 'voicepitch') { const sh = Math.round(f.p.semi * 24 - 12); if (!sh) return; const k = `${cur}|ps|${sh}`; st.push({ from: cur, key: k, opt: { speed: 1, scale: 1, shift: sh } }); cur = k; }
  });
  return st;
}
function atKey(t, sid) { const st = voiceStages(t, sid); return st.length ? st[st.length - 1].key : null; }
function effSid(t, sid) { let best = sid; for (const s of voiceStages(t, sid)) { if (Eng.buffers[s.key]) best = s.key; else break; } return best; }
let atBusy = false;
function queueAutotune() {
  if (atBusy || !Eng.ctx || !P()) return;
  for (const t of P().tracks) {
    if (t.kind !== 'audio') continue;
    for (const c of t.clips) {
      if (!Eng.buffers[c.data.sid]) continue;
      const stage = voiceStages(t, c.data.sid).find(s => !Eng.buffers[s.key]); if (!stage || !Eng.buffers[stage.from]) continue;
      atBusy = true; toast('Die Stimme wird berechnet … einen Moment.');
      setTimeout(() => { try { Eng.autotune(stage.from, stage.key, stage.opt); } catch (e) { console.warn(e); } atBusy = false; if (!queueAutotune()) toast('Stimm-Effekt ist bereit.'); }, 60);
      return true;
    }
  }
}
function audioOpts(t, d, c) { const o = Object.assign({}, d, { sid: effSid(t, d.sid), pitch: (d.pitch || 0) + trackTranspose(t) }); if (c) { o.fadeIn = (c.fadeIn || 0) * spb(); o.fadeOut = (c.fadeOut || 0) * spb(); } return o; }

/* ---------- Sequencer ---------- */
const Seq = { playing: false, nextStep: 0, nextTime: 0, timer: null, startStep: 0, marks: [], resume: true, endTimer: null, onEnd: null };
const spb = () => 60 / P().bpm / 4;
// Tempo-Linie auf der Master-Spur (Werte 0..1 -> 50..200 BPM)
const tempoOfV = v => Math.round(50 + v * 150);
function bpmAt(s) { const pts = P().master && P().master.auto && P().master.auto.tempo; if (!pts || !pts.length) return P().bpm; return tempoOfV(autoValue(pts, s)); }
const spbAt = s => 60 / bpmAt(s) / 4;
function autoValue(pts, s) {
  if (s <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (s <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return b === a ? vb : va + (vb - va) * (s - a) / (b - a); }
  return pts[pts.length - 1][1];
}
function songEnd() { return Math.max(0, ...P().tracks.flatMap(t => t.clips.map(c => c.start + c.len))); }
function loopRange() { const L = P().loop, b = BL(); if (L.set) return [L.start, L.end]; return [0, Math.max(b, Math.ceil((songEnd() || P().bars * b) / b) * b)]; }
const loopOn = () => P().loop.on && !S.exporting && loopRange()[1] > loopRange()[0];
function play(from) {
  if (!has('transport')) return lockedToast('transport');
  Eng.init(); syncEngine();
  stopPreview();
  if (Seq.playing) stopPlayback(true);
  let st = from != null ? from : S.pos;
  const end = songEnd();
  if (!loopOn() && end > 0 && st >= end) st = 0;
  Seq.playing = true; Seq.startStep = st; Seq.nextStep = Math.floor(st); Seq.nextTime = Eng.now() + 0.06; Seq.resume = true; Seq.marks = []; Seq.ending = false;
  clearInterval(Seq.timer); Seq.timer = setInterval(tick, 25); tick();
  updateTransport(); emit('play');
}
function stopPlayback(silent) {
  clearInterval(Seq.timer); clearTimeout(Seq.endTimer); Seq.playing = false;
  Eng.stopVoices('song'); Eng.stopVoices('metro'); autoStop();
  if (MicRec.state && MicRec.state.rec.state === 'recording') MicRec.state.rec.stop();
  S.pos = Seq.startStep; syncEngine(); updateTransport(); updatePlayhead(true);
  if (!silent) emit('stop');
  const cb = Seq.onEnd; Seq.onEnd = null; if (cb) cb(false);
}
function togglePlay() { if (Seq.playing) stopPlayback(); else play(); }
function tick() {
  const ctx = Eng.ctx; if (!ctx || !Seq.playing) return;
  const end = loopOn() ? Infinity : (songEnd() || P().bars * BL());
  if (Seq.nextTime < ctx.currentTime - 0.005) Load.late++;
  while (!Seq.ending && Seq.nextTime < ctx.currentTime + 0.12) {
    const s = Seq.nextStep;
    if (s >= end) {
      Seq.ending = true;
      const wait = Math.max(0, (Seq.nextTime - ctx.currentTime) * 1000);
      Seq.endTimer = setTimeout(() => { const cb = Seq.onEnd; Seq.onEnd = null; stopPlayback(true); if (cb) cb(true); }, wait + 30);
      break;
    }
    scheduleStep(s, Seq.nextTime, Seq.resume); Seq.resume = false;
    Seq.marks.push([Seq.nextTime, s]); if (Seq.marks.length > 200) Seq.marks.splice(0, 100);
    Seq.nextTime += spbAt(s);
    let ns = s + 1;
    if (loopOn()) { const [ls, le] = loopRange(); if (ns === le || ns >= Math.max(le, songEnd() || P().bars * BL())) { ns = ls; Seq.resume = true; } }
    Seq.nextStep = ns;
  }
}
// Faktor für Ein-/Ausblenden eines Clips an Schritt-Position s
function fadeAt(c, s) { let f = 1; if (c.fadeIn > 0) f = Math.min(f, (s - c.start) / c.fadeIn); if (c.fadeOut > 0) f = Math.min(f, (c.start + c.len - s) / c.fadeOut); return Math.max(0, Math.min(1, f)); }
function scheduleStep(s, t, resume) {
  const d = spbAt(s), b = BL(), bt = BEAT();
  if (S.metro && s % bt === 0) Eng.click(t, s % b === 0);
  scheduleAutomation(s, t, d);
  for (const tr of P().tracks) {
    const node = Eng.trackNodes[tr.id]; if (!node) continue;
    for (const c of tr.clips) {
      if (s < c.start || s >= c.start + c.len) continue;
      const rel = s - c.start, off = c.off || 0;
      if (tr.kind === 'audio') {
        if (rel === 0 || resume) Eng.playAudio(node.input, audioOpts(tr, c.data, c), t, (rel + off) * d, t + (c.len - rel) * d);
        continue;
      }
      const L = c.data.len || b, local = (rel + off) % L;
      const fv = (c.fadeIn || c.fadeOut) ? fadeAt(c, s) : 1; if (fv <= 0.01) continue;
      if (tr.kind === 'drum') {
        const rows = c.data.rows;
        for (const lane in rows) { const v = rows[lane][local]; if (v > 0) Eng.playDrum(node.input, tr.kit, lane, t, v * fv); }
      } else {
        const tp = trackTranspose(tr);
        for (const n of c.data.notes) {
          if (Math.floor(n[0]) !== local) continue;
          const fr = n[0] - local;
          const dur = Math.max(0.25, Math.min(n[1], c.len - rel - fr, L - n[0]));
          Eng.playNote(node.input, tr.inst, t + fr * d, n[2] + tp, dur * d * 0.97, (n[3] || 0.85) * fv, 'song', instParams(tr));
        }
      }
    }
  }
}
function curPos() {
  if (!Seq.playing || !Eng.ctx) return S.pos;
  const now = Eng.ctx.currentTime; let m = null;
  for (let i = Seq.marks.length - 1; i >= 0; i--) if (Seq.marks[i][0] <= now) { m = Seq.marks[i]; break; }
  if (!m) return Seq.startStep;
  return m[1] + Math.min(1, (now - m[0]) / spbAt(m[1]));
}

/* ---------- Vorhören ---------- */
let previewTimer = null;
function stopPreview() { if (!Eng.ctx) return; Eng.stopVoices('preview'); clearTimeout(previewTimer); if (S.previewId) { S.previewId = null; $$('.ibtn.pv.on').forEach(b => { b.classList.remove('on'); b.innerHTML = IC.play; }); } }
function previewLoop(loop, btn) {
  Eng.init();
  if (S.previewId === loop.id) { stopPreview(); return; }
  stopPreview();
  const d = 60 / (P() ? P().bpm : 110) / 4, t0 = Eng.now() + 0.05, bus = Eng.previewBus;
  const reps = loop.bars >= 4 ? 1 : loop.bars >= 2 ? 2 : 4;
  for (let r = 0; r < reps; r++) {
    const base = t0 + r * loop.data.len * d;
    if (loop.kind === 'drum') { for (const lane in loop.data.rows) loop.data.rows[lane].forEach((v, i) => { if (v > 0) Eng.playDrum(bus, loop.inst, lane, base + i * d, v, 'preview'); }); }
    else { const sh = (KEY[S.loopKey] || keyOf(P())).shift; loop.data.notes.forEach(n => Eng.playNote(bus, loop.inst, base + n[0] * d, n[2] + sh, n[1] * d * 0.97, n[3], 'preview')); }
  }
  S.previewId = loop.id; if (btn) { btn.classList.add('on'); btn.innerHTML = IC.stop; }
  previewTimer = setTimeout(stopPreview, reps * loop.data.len * d * 1000 + 600);
  emit('preview');
}
function previewSound(id, btn) {
  Eng.init();
  if (S.previewId === id) { stopPreview(); return; }
  stopPreview(); const b = Eng.buffers[id]; if (!b) return;
  Eng.playAudio(Eng.previewBus, { sid: id }, Eng.now() + 0.02, 0, null, 'preview');
  S.previewId = id; if (btn) { btn.classList.add('on'); btn.innerHTML = IC.stop; }
  previewTimer = setTimeout(stopPreview, b.duration * 1000 + 300);
  emit('previewSound');
}

/* ---------- Lernpfad-Logik ---------- */
const curM = () => MISSIONS[S.prof.cur];
function stepCount(m, st) { return ((S.prof.steps[m.id] || {})[st.id]) || 0; }
function stepDone(m, st) { return stepCount(m, st) >= (st.n || 1); }
function setStep(m, st, v) { (S.prof.steps[m.id] = S.prof.steps[m.id] || {})[st.id] = v; }
function emit(ev, data) {
  if (S.mode !== 'learn' || !S.prof) return;
  const m = curM(); let changed = false;
  m.steps.forEach(st => {
    if (st.ev !== ev || stepDone(m, st)) return;
    if (st.test && !st.test(data)) return;
    setStep(m, st, stepCount(m, st) + 1); changed = true;
    if (stepDone(m, st)) stepToast(st);
  });
  if (changed) { saveProfile(); checkMission(); renderMission(); renderTop(); applyLocks(); }
}
let stT = null;
function checkStates() {
  if (S.mode !== 'learn' || !S.prof || !P()) return;
  clearTimeout(stT);
  stT = setTimeout(() => {
    const m = curM(); let changed = false;
    m.steps.forEach(st => {
      if (stepDone(m, st)) return;
      const fn = st.state || st.alt; if (!fn) return;
      if (st.after && !st.after.every(id => stepDone(m, m.steps.find(x => x.id === id)))) return;
      try { if (fn(P())) { setStep(m, st, st.n || 1); changed = true; stepToast(st); } } catch (e) {}
    });
    if (changed) { saveProfile(); checkMission(); renderMission(); renderTop(); applyLocks(); }
  }, 120);
}
function stepToast(st) { toast('✓ ' + st.text.split('. ')[0].replace(/\.$/, ''), 'learn'); }
function missionComplete(m) { return m.steps.every(st => st.optional || stepDone(m, st)); }
function checkMission() {
  const m = curM();
  if (!S.prof.done[m.id] && missionComplete(m)) {
    S.prof.done[m.id] = true;
    const idx = S.prof.cur;
    if (idx + 1 < MISSIONS.length) S.prof.max = Math.max(S.prof.max, idx + 1);
    if (idx === MISSIONS.length - 1) { S.prof.free = true; setTimeout(showCertificate, 900); }
    saveProfile();
    toast(`Mission «${m.title}» geschafft!`, 'learn');
    S.missionOpen = true; applyMissionOpen();
  }
}
function enterMission(idx) {
  S.prof.cur = idx; S.prof.max = Math.max(S.prof.max, idx); saveProfile();
  UNL = unlocked();
  const m = curM(); const first = !S.prof.seen[m.id];
  S.prof.seen[m.id] = true; saveProfile();
  S.missionView = 'cur';
  if (first && m.project) {
    if (m.project.type === 'template') openProject(buildTemplate(m.project.genre, m.project.name));
    else if (m.project.type === 'choice') askProjectChoice(m);
  }
  render(); checkStates();
  if (first && idx > 0) { const news = m.unlock.map(f => FEATURE_NAMES[f]).join(', '); toast('Neu freigeschaltet: ' + news, 'learn'); }
}

/* ---------- Projekte ---------- */
function openProject(p) {
  if (Seq.playing) stopPlayback(true);
  if (P()) Store.save(P());
  S.p = migrate(p); S.undo = []; S.redo = []; S.loopKey = null; S.rec = false; Save.dirty = false; S.selClip = null; S.selTrack = P().tracks[0] ? P().tracks[0].id : null; S.pos = 0;
  if (S.prof) { S.prof.lastProject = P().id; saveProfile(); }
  Store.save(P());
  if (Eng.ctx) { Object.keys(Eng.trackNodes).forEach(id => Eng.removeTrack(id)); syncEngine(); }
  if (P().genre && GENRE[P().genre]) S.genre = P().genre;
  render(); checkStates();
}
function migrate(p) {
  p.tracks = p.tracks || []; p.sections = p.sections || []; p.loop = p.loop || { on: false, start: 0, end: 64 }; p.bars = p.bars || 32; p.key = p.key || 'am';
  p.sig = SIGS[p.sig] ? p.sig : '4/4'; p.notes = p.notes || '';
  p.master = p.master || newMaster(); p.master.auto = p.master.auto || {}; p.master.fx = p.master.fx || [];
  p.tracks.forEach(t => { t.fx = t.fx || []; t.clips = t.clips || []; t.auto = t.auto || {}; if (t.pan == null) t.pan = 0; if (t.vol == null) t.vol = 0.78; });
  return p;
}

/* ---------- Spuren & Clips ---------- */
function canAddTrack() { if (P().tracks.length >= S.settings.maxTracks) { toast(`Höchstens ${S.settings.maxTracks} Spuren, damit dein Computer nicht ins Schwitzen kommt.`, 'warn'); return false; } return true; }
function newTrack(kind, opt = {}) {
  const n = P().tracks.length;
  const names = { drum: 'Schlagzeug', inst: (INST[opt.inst] || {}).name || 'Instrument', audio: 'Audio' };
  const t = { id: uid(), name: opt.name || names[kind], kind, inst: opt.inst || 'piano', kit: opt.kit || 'akustik', color: opt.color || CLIP_COLORS[(n * 5 + 2) % CLIP_COLORS.length], vol: 0.78, pan: 0, mute: false, solo: false, fx: [], clips: [], auto: {} };
  if (kind === 'inst' && t.inst === 'fm') t.synth = clone(FM_PRESETS[FM_DEFAULT]);
  if (kind === 'inst' && t.inst === 'sampler') t.sampler = defaultSampler();
  if (kind === 'inst' && t.inst === 'wam') t.wam = { url: WAM_BASE + WAM_INSTRUMENTS[0].path, name: WAM_INSTRUMENTS[0].name, state: null };
  if (opt.index != null) P().tracks.splice(opt.index, 0, t); else P().tracks.push(t);
  return t;
}
function resolveOverlap(t, clip) {
  const s = clip.start, e = clip.start + clip.len, add = [];
  t.clips = t.clips.filter(o => {
    if (o === clip) return true;
    const os = o.start, oe = o.start + o.len;
    if (oe <= s || os >= e) return true;
    if (os >= s && oe <= e) return false;
    if (os < s && oe > e) { const right = clone(o); right.id = uid(); right.start = e; right.len = oe - e; right.off = (o.off || 0) + (e - os); add.push(right); o.len = s - os; return true; }
    if (os < s) { o.len = s - os; return true; }
    const d = e - os; o.start = e; o.len -= d; o.off = (o.off || 0) + d; return true;
  });
  t.clips.push(...add);
}
const compatible = (kind, t) => t && t.kind === kind;
function addClipFrom(item, track, start) {
  // item: {type:'loop'|'sound', ...}
  let kind, len, data, name, src;
  if (item.type === 'loop') { const l = item.loop; const kid = S.loopKey || P().key; kind = l.kind; len = l.data.len; data = loopData(l, kid); if (l.sig !== P().sig) toast(`Achtung: Dieser Loop ist im ${l.sig}-Takt, dein Song im ${P().sig}-Takt.`, 'warn'); name = l.kind === 'inst' ? `${l.name} (${KEY[kid].name})` : l.name; src = l.id; }
  else { kind = 'audio'; const b = Eng.buffers[item.id]; const steps = b ? Math.ceil(b.duration / spb()) : 16; len = Math.max(4, Math.ceil(steps / 4) * 4); data = { sid: item.id, gain: 1, pitch: 0, reverse: false, loop: false }; name = item.name; src = item.id; }
  let created = false;
  if (!track) {
    if (!has('addtrack')) { lockedToast('addtrack'); return null; }
    if (!canAddTrack()) return null;
    const opt = kind === 'drum' ? { kit: item.loop.inst, name: 'Schlagzeug' } : kind === 'inst' ? { inst: item.loop.inst, name: CAT[item.loop.cat].name } : { name: name.split(' (')[0] };
    if (kind !== 'audio') opt.color = CAT[item.loop.cat].color;
    track = newTrack(kind, opt); created = true;
  }
  if (!compatible(kind, track)) return null;
  const c = { id: uid(), start: Math.max(0, start), len, name, color: null, src, data, off: 0 };
  track.clips.push(c); resolveOverlap(track, c);
  P().bars = Math.max(P().bars, Math.ceil((c.start + c.len) / BL()) + 4);
  S.selClip = c.id; S.selTrack = track.id;
  if (item.type === 'loop' && created) emit('trackAdd');
  if (item.type === 'loop') emit('loopAdd'); else emit('audioAdd');
  return c;
}
function duplicateClip(id) {
  const f = clipById(id); if (!f) return;
  commit(() => { const c = clone(f.c); c.id = uid(); c.start = f.c.start + f.c.len; f.t.clips.push(c); resolveOverlap(f.t, c); S.selClip = c.id; P().bars = Math.max(P().bars, Math.ceil((c.start + c.len) / BL()) + 4); });
  emit('duplicate');
}
function deleteClip(id) { const f = clipById(id); if (!f) return; commit(() => { f.t.clips = f.t.clips.filter(c => c.id !== id); S.selClip = null; }); emit('delete'); }
function deleteTrack(id) { const t = trackById(id); if (!t) return; commit(() => { P().tracks = P().tracks.filter(x => x.id !== id); if (S.selTrack === id) S.selTrack = null; fixSel(); }); toast(`Spur «${t.name}» gelöscht. Mit ↶ holst du sie zurück.`); }
function createEmptyClip(t, start) {
  const kind = t.kind;
  if (kind === 'audio') return;
  const need = kind === 'drum' ? 'drums' : 'instruments';
  if (!has(need)) return lockedToast(need);
  commit(() => {
    const data = kind === 'drum' ? drum({}, 1, BL()) : { len: BL(), notes: [] };
    const c = { id: uid(), start, len: BL(), name: kind === 'drum' ? 'Mein Beat' : 'Meine Melodie', color: null, data, off: 0 };
    t.clips.push(c); resolveOverlap(t, c); S.selClip = c.id; S.selTrack = t.id; S.detailTab = 'clip'; S.detailOpen = true;
  });
  emit('clipCreate', kind);
}

/* ---------- Eigene Sounds ---------- */
async function loadUserSounds() {
  const all = await IDB.all();
  for (const s of all) { try { const b = await Eng.decode(s.data.slice(0)); Eng.addBuffer(s.id, b); S.sounds.push({ id: s.id, name: s.name, dur: b.duration, owner: s.owner }); } catch (e) {} }
  renderBrowser();
}
async function addUserSound(name, arrayBuf) {
  try {
    const b = await Eng.decode(arrayBuf.slice(0));
    if (b.duration > 60) { toast('Der Sound ist länger als 60 Sekunden. Nimm bitte einen kürzeren.', 'warn'); return null; }
    const id = 'u:' + uid(); Eng.addBuffer(id, b);
    const rec = { id, name: name.replace(/\.[a-z0-9]+$/i, '').slice(0, 40), data: arrayBuf, owner: S.prof ? S.prof.name : '' };
    await IDB.put(rec);
    S.sounds.unshift({ id, name: rec.name, dur: b.duration, owner: rec.owner }); renderBrowser();
    return id;
  } catch (e) { toast('Diese Datei kann AL-DAW nicht lesen. Probiere MP3 oder WAV.', 'warn'); return null; }
}
function soundName(id) { const b = BuiltinSounds.find(s => s.id === id); if (b) return b.name; const u = S.sounds.find(s => s.id === id); return u ? u.name : 'Sound fehlt'; }

/* ---------- Dateien speichern ---------- */
let DL = null;
(async () => { try { if (window.claude && window.claude.use) DL = await window.claude.use('downloads'); } catch (e) { DL = null; } })();
async function saveFile(name, data, mime) {
  if (DL) {
    try { await DL.save({ filename: name, data }); toast('Datei gespeichert.'); }
    catch (e) { if (e && e.code === 'declined') return; toast('Speichern ging nicht: ' + ((e && e.message) || 'unbekannter Fehler'), 'warn'); }
    return;
  }
  if (!window.claude) {
    const url = URL.createObjectURL(data instanceof Blob ? data : new Blob([data], { type: mime }));
    const a = h('a', { href: url, download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 4000);
    return;
  }
  toast('Herunterladen ist in dieser Ansicht nicht möglich.', 'warn');
}
const canSaveFiles = () => !!DL || !window.claude;

/* ---------- Song exportieren (Echtzeit-Aufnahme) ---------- */
function exportSong() {
  if (!has('export')) return lockedToast('export');
  const end = songEnd(); if (!end) return toast('Dein Song ist noch leer.', 'warn');
  Eng.init(); syncEngine();
  const dest = Eng.exportDest;
  if (!dest || !window.MediaRecorder) return toast('Exportieren geht in diesem Browser leider nicht.', 'warn');
  if (!canSaveFiles()) return toast('Herunterladen ist in dieser Ansicht nicht möglich.', 'warn');
  const types = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg;codecs=opus'];
  const mime = types.find(t => MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t)) || '';
  let rec; try { rec = new MediaRecorder(dest.stream, mime ? { mimeType: mime } : undefined); } catch (e) { return toast('Exportieren geht in diesem Browser leider nicht.', 'warn'); }
  const chunks = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  const total = end * spb();
  const bar = h('i'); const lab = h('div', null, 'Dein Song wird einmal abgespielt und aufgenommen …');
  let cancelled = false;
  const m = modal('Song exportieren', h('div.export', lab, h('div.bar', bar), h('div.gdesc', `Länge: ${Math.round(total)} Sekunden. Bitte warte, bis der Song fertig ist.`)), [h('button.btn', { onclick: () => { cancelled = true; stopPlayback(true); } }, 'Abbrechen')], { noClose: true });
  S.exporting = true;
  rec.onstop = async () => {
    S.exporting = false; m.close();
    if (cancelled) return toast('Export abgebrochen.');
    const blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' });
    const ext = (rec.mimeType || '').includes('ogg') ? 'ogg' : 'webm';
    await saveFile((P().name || 'Song').replace(/[\\/:*?"<>|]/g, '') + '.' + (ext === 'ogg' ? 'webm' : ext), blob, rec.mimeType);
    emit('export');
  };
  if (Seq.playing) stopPlayback(true);
  rec.start(250);
  const t0 = performance.now();
  const iv = setInterval(() => { bar.style.width = Math.min(100, (performance.now() - t0) / 10 / total) + '%'; }, 200);
  Seq.onEnd = (ok) => { clearInterval(iv); if (!ok) cancelled = true; setTimeout(() => { try { rec.stop(); } catch (e) {} }, ok ? 1600 : 0); };
  play(0);
}
