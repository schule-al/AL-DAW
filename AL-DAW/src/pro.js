/* ================= AL-DAW 0.8.0: Profi-Werkzeuge =================
   Automation, Schneiden/Blenden, Akkord-Tasten, Sampler, MIDI-Keyboard,
   Aufnahme auf die Spur, Leistungs-Modus, Schnell-Export (WAV/MP3) */

/* ---------- Automation ---------- */
// Werte sind immer 0..1. Lautstärke wie Regler, Panorama 0 = links, 0.5 = Mitte, 1 = rechts, Tempo 50..200 BPM.
function autoKeys(t) {
  const keys = [{ key: 'vol', name: 'Lautstärke', fmt: v => Math.round(v * 100) + ' %' }];
  if (t.kind === 'master') keys.push({ key: 'tempo', name: 'Tempo', fmt: v => tempoOfV(v) + ' BPM' });
  else keys.push({ key: 'pan', name: 'Panorama', fmt: v => v < 0.48 ? 'links ' + Math.round((0.5 - v) * 200) : v > 0.52 ? 'rechts ' + Math.round((v - 0.5) * 200) : 'Mitte' });
  t.fx.forEach(fd => {
    const def = FX_DEFS[fd.type]; if (!def || !def.params) return;
    def.params.forEach(([k, label, , opts]) => { if (opts) return; keys.push({ key: `fx:${fd.id}:${k}`, name: `${def.name}: ${label}`, fmt: v => Math.round(v * 100) + ' %' }); });
  });
  return keys;
}
function autoStatic(t, key) {
  if (key === 'vol') return t.vol;
  if (key === 'pan') return (t.pan + 1) / 2;
  if (key === 'tempo') return (P().bpm - 50) / 150;
  if (key.startsWith('fx:')) { const [, fid, pk] = key.split(':'); const fd = t.fx.find(f => f.id === fid); return fd ? fd.p[pk] : 0.5; }
  return 0.5;
}
const offlineFx = [];
function scheduleAutomation(s, t, d) {
  for (const tr of [P().master, ...P().tracks]) {
    const A = tr.auto; if (!A) continue;
    for (const key in A) {
      const pts = A[key]; if (!pts || !pts.length || key === 'tempo') continue;
      const v = autoValue(pts, s);
      if (key === 'vol' || key === 'pan') { Eng.autoSet(tr.id, key, v, t); continue; }
      if (key.startsWith('fx:') && s % 2 === 0) {
        const [, fid, pk] = key.split(':'); const fd = tr.fx.find(f => f.id === fid); if (!fd || !fd.on) continue;
        const p = Object.assign({}, fd.p, { [pk]: v }), tid = tr.id;
        if (Eng.offline) offlineFx.push({ time: t, fn: () => Eng.setFxParams(tid, fid, p, P().bpm) });
        else setTimeout(() => { if (Seq.playing) Eng.setFxParams(tid, fid, p, P().bpm); }, Math.max(0, (t - Eng.now()) * 1000));
      }
    }
  }
}
function autoStop() {
  if (!Eng.ctx || !P()) return;
  const t = Eng.now();
  [P().master, ...P().tracks].forEach(tr => ['vol', 'pan'].forEach(k => { if (tr.auto && tr.auto[k] && tr.auto[k].length) Eng.autoHold(tr.id, k, t); }));
}
function toggleAuto(t) {
  if (!has('arrange')) return lockedToast('arrange');
  t.autoOpen = !t.autoOpen; if (!t.autoKey) t.autoKey = 'vol';
  renderArr(); if (t.autoOpen) emit('autoOpen');
}
function autoRow(t, W) {
  const H = 62, keys = autoKeys(t);
  if (!keys.find(k => k.key === t.autoKey)) t.autoKey = 'vol';
  const K = keys.find(k => k.key === t.autoKey);
  const pts = (t.auto[t.autoKey] || []);
  const sel = h('select.sel', { 'aria-label': 'Was wird automatisiert', style: 'width:100%;height:24px;font-size:12px', onchange: e => { t.autoKey = e.target.value; renderArr(); } },
    keys.map(k => h('option', { value: k.key, selected: k.key === t.autoKey ? 'selected' : null }, k.name + ((t.auto[k.key] || []).length ? ' •' : ''))));
  const head = h('div.ahead', { help: 'autoRow' }, sel, h('div', { style: 'display:flex;gap:4px;align-items:center' },
    h('button.btn', { style: 'height:22px;font-size:11.5px;padding:0 6px', disabled: !pts.length, onclick: () => { commit(() => { delete t.auto[t.autoKey]; }); } }, 'Linie löschen'),
    h('span.lbl', { style: 'padding:0' }, pts.length + ' Punkte')));
  const svgNS = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('width', W); svg.setAttribute('height', H); svg.classList.add('asvg');
  const yOf = v => 5 + (1 - v) * (H - 10), vOf = y => Math.max(0, Math.min(1, 1 - (y - 5) / (H - 10)));
  const draw = () => {
    svg.innerHTML = '';
    const P2 = t.auto[t.autoKey] || [];
    const line = document.createElementNS(svgNS, 'polyline');
    let d;
    if (!P2.length) { const v = autoStatic(t, t.autoKey); d = `0,${yOf(v)} ${W},${yOf(v)}`; line.setAttribute('stroke-dasharray', '4 4'); }
    else d = [`0,${yOf(P2[0][1])}`, ...P2.map(([s, v]) => `${s * px()},${yOf(v)}`), `${W},${yOf(P2[P2.length - 1][1])}`].join(' ');
    line.setAttribute('points', d); line.setAttribute('fill', 'none'); line.setAttribute('stroke', t.color || '#ffc23d'); line.setAttribute('stroke-width', '2');
    svg.append(line);
    P2.forEach(([s, v], i) => { const c = document.createElementNS(svgNS, 'circle'); c.setAttribute('cx', s * px()); c.setAttribute('cy', yOf(v)); c.setAttribute('r', 5); c.setAttribute('fill', '#fff'); c.setAttribute('stroke', '#111'); c.dataset.i = i; svg.append(c); });
    if (!P2.length) { const tx = document.createElementNS(svgNS, 'text'); tx.setAttribute('x', 8); tx.setAttribute('y', 14); tx.setAttribute('fill', '#8b939d'); tx.setAttribute('font-size', '11'); tx.textContent = `${K.name}: klicke, um Punkte zu setzen (jetzt ${K.fmt(autoStatic(t, t.autoKey))})`; svg.append(tx); }
  };
  draw();
  const tip = h('div.atip');
  const lane = h('div.alane', { style: { width: W + 'px', height: H + 'px', backgroundImage: gridBg() } }, svg, tip);
  let drag = null;
  const pos = e => { const r = svg.getBoundingClientRect(); return [Math.max(0, Math.round((e.clientX - r.left) / px())), vOf(e.clientY - r.top)]; };
  svg.addEventListener('contextmenu', e => e.preventDefault());
  svg.addEventListener('pointerdown', e => {
    if (!has('arrange')) return lockedToast('arrange');
    const before = snap(); const arr = t.auto[t.autoKey] = t.auto[t.autoKey] || [];
    const hit = e.target.closest('circle');
    if (hit && (e.button === 2 || e.detail >= 2)) { arr.splice(+hit.dataset.i, 1); if (!arr.length) delete t.auto[t.autoKey]; pushUndo(before); after(); return; }
    let i;
    if (hit) i = +hit.dataset.i;
    else { const [s, v] = pos(e); arr.push([s, v]); arr.sort((a, b) => a[0] - b[0]); i = arr.findIndex(p => p[0] === s && p[1] === v); }
    drag = { pt: arr[i], before }; svg.setPointerCapture(e.pointerId); draw(); emit('autoPoint');
  });
  svg.addEventListener('pointermove', e => {
    const [s, v] = pos(e);
    tip.textContent = `${fmtPos(s)} · ${K.fmt(v)}`; tip.style.left = Math.min(W - 120, s * px() + 8) + 'px';
    if (!drag) return; drag.pt[0] = s; drag.pt[1] = v; const arr = t.auto[t.autoKey]; arr.sort((a, b) => a[0] - b[0]); draw();
  });
  svg.addEventListener('pointerleave', () => { tip.textContent = ''; });
  const up = () => { if (!drag) return; const b = drag.before; drag = null; pushUndo(b); after(); };
  svg.addEventListener('pointerup', up); svg.addEventListener('pointercancel', up);
  return h('div.arow', { 'data-tid': t.id }, head, lane);
}

/* ---------- Schneiden und Blenden ---------- */
function splitClip(id, at) {
  const f = clipById(id); if (!f) return false;
  const c = f.c; at = Math.round(at);
  if (at <= c.start || at >= c.start + c.len) { toast('Die Schnittstelle muss mitten im Clip liegen.', 'warn'); return false; }
  commit(() => {
    const right = clone(c); right.id = uid(); right.start = at; right.len = c.start + c.len - at; right.off = (c.off || 0) + (at - c.start);
    right.fadeIn = 0; c.fadeOut = 0; c.len = at - c.start;
    if (c.fadeIn > c.len) c.fadeIn = c.len; if (right.fadeOut > right.len) right.fadeOut = right.len;
    f.t.clips.push(right); S.selClip = right.id;
  });
  emit('split'); return true;
}
function splitAtPlayhead() {
  if (!has('edit')) return lockedToast('edit');
  const f = S.selClip && clipById(S.selClip); if (!f) return toast('Wähle zuerst einen Clip aus.');
  splitClip(f.c.id, Math.round(S.pos));
}
function toggleCutTool() { if (!has('edit')) return lockedToast('edit'); S.tool = S.tool === 'cut' ? 'pointer' : 'cut'; document.body.classList.toggle('cutmode', S.tool === 'cut'); renderTop(); if (S.tool === 'cut') toast('Schere: Klicke auf einen Clip, um ihn dort zu teilen.'); }
function fadeDrag(e, c, which, el) {
  e.stopPropagation(); e.preventDefault();
  if (!has('edit')) return lockedToast('edit');
  const before = snap(); const r = el.getBoundingClientRect(); el.setPointerCapture(e.pointerId);
  const mv = ev => {
    const x = (ev.clientX - r.left) / px();
    if (which === 'in') c.fadeIn = Math.max(0, Math.min(c.len - (c.fadeOut || 0), Math.round(x * 2) / 2));
    else c.fadeOut = Math.max(0, Math.min(c.len - (c.fadeIn || 0), Math.round((c.len - x) * 2) / 2));
    const fi = el.querySelector('.fi'), fo = el.querySelector('.fo');
    if (fi) fi.style.left = (c.fadeIn || 0) * px() + 'px'; if (fo) fo.style.right = (c.fadeOut || 0) * px() + 'px';
    drawClipCanvases();
  };
  const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); if (snap() !== before) { pushUndo(before); after(); emit('fade'); } };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
}

/* ---------- Sampler ---------- */
function defaultSampler() { const s = S.sounds[0]; return { sid: s ? s.id : 'b:tropfen', root: 60, attack: 0, release: 0.2, loop: false }; }

/* ---------- Akkord-Tasten ---------- */
const DE_NOTES = ['C', 'Cis', 'D', 'Es', 'E', 'F', 'Fis', 'G', 'As', 'A', 'B', 'H'];
const MINOR_PCS = [9, 11, 0, 2, 4, 5, 7];             // A-Moll-Tonleiter
const DEG_QUAL = ['m', '°', '', 'm', 'm', '', ''];      // i ii° III iv v VI VII
const PAD_ORDER = [2, 3, 4, 5, 6, 0, 1];                // C Dm Em F G Am H° (in A-Moll)
function chordName(deg) { const sh = keyOf(P()).shift; const pc = ((MINOR_PCS[deg] + sh) % 12 + 12) % 12; return DE_NOTES[pc] + (DEG_QUAL[deg] === 'm' ? '-Moll' : DEG_QUAL[deg] === '°' ? ' vermindert' : '-Dur'); }
function chordShort(deg) { const sh = keyOf(P()).shift; const pc = ((MINOR_PCS[deg] + sh) % 12 + 12) % 12; return DE_NOTES[pc] + (DEG_QUAL[deg] === 'm' ? 'm' : DEG_QUAL[deg]); }
function chordPitches(deg) {
  const sh = keyOf(P()).shift;
  const pcs = [0, 2, 4].map(k => ((MINOR_PCS[(deg + k) % 7] + sh) % 12 + 12) % 12);
  let root = 48 + pcs[0]; if (root < 52) root += 12;      // Grundton zwischen E3 und Es4
  const out = [root]; pcs.slice(1).forEach(pc => { let n = out[out.length - 1] + 1; while (n % 12 !== pc) n++; out.push(n); });
  return out;
}
const CHORD_STYLES = [['hold', 'Halten'], ['strum', 'Anschlag'], ['arp', 'Arpeggio']];
const arpTimers = {};
function chordOn(t, deg, id) {
  const ps = chordPitches(deg), style = S.chordStyle || 'strum';
  if (style === 'arp') {
    let k = 0; const step = () => { liveOff(id + ':a'); liveOn(t, [...ps, ps[0] + 12, ps[1] + 12][k % 5], id + ':a'); k++; };
    step(); arpTimers[id] = setInterval(step, spb() * 2 * 1000);
  } else ps.forEach((m, i) => { const go = () => liveOn(t, m, id + ':' + i); if (style === 'strum' && i) setTimeout(go, i * 28); else go(); });
  emit('chordPad');
}
function chordOff(id) { clearInterval(arpTimers[id]); delete arpTimers[id]; liveOff(id + ':a'); [0, 1, 2].forEach(i => liveOff(id + ':' + i)); }
// Akkordfolge als Clip: 4 Akkorde, je ein Takt, mit Begleitmuster
const CHORD_PATTERNS = [['half', 'Halbe Noten'], ['eighth', 'Achtel'], ['arp', 'Arpeggio'], ['oompah', 'Um-pa-pa (Bass + Akkord)'], ['guitar', 'Gitarren-Rhythmus']];
function chordClipNotes(degs, pattern) {
  const B = BL(), bt = BEAT(), notes = [];
  degs.forEach((deg, bar) => {
    const ps = chordPitches(deg), o = bar * B, bass = ps[0] - 12;
    if (pattern === 'half') { for (let s = 0; s < B; s += B / 2) ps.forEach(p => notes.push([o + s, B / 2, p, 0.8])); }
    else if (pattern === 'eighth') { for (let s = 0; s < B; s += 2) ps.forEach(p => notes.push([o + s, 2, p, s % bt === 0 ? 0.85 : 0.6])); }
    else if (pattern === 'arp') { const seq = [ps[0], ps[1], ps[2], ps[0] + 12]; for (let s = 0, k = 0; s < B; s += 2, k++) notes.push([o + s, 2, seq[k % 4], 0.8]); }
    else if (pattern === 'oompah') { notes.push([o, bt, bass, 0.9]); for (let s = bt; s < B; s += bt) ps.forEach(p => notes.push([o + s, bt / 2, p, 0.7])); }
    else { const r = B === 16 ? 'X--x--x-X-x-x-x-' : B === 12 ? 'X--x--x-x-x-' : 'X-' + 'x-'.repeat(Math.max(0, B / 2 - 1)); hits(r).forEach(hh => ps.forEach(p => notes.push([o + hh.s, hh.d, p, hh.v]))); }
  });
  return { len: degs.length * B, notes };
}
function insertChordClip(t) {
  if (!has('instruments')) return lockedToast('instruments');
  const degs = S.chordSeq || [0, 5, 2, 6]; const pat = S.chordPat || 'half';
  const start = Math.floor(S.pos / BL()) * BL();
  commit(() => {
    const data = chordClipNotes(degs, pat);
    const c = { id: uid(), start, len: data.len, name: 'Akkorde: ' + degs.map(chordShort).join(' '), color: null, data, off: 0 };
    t.clips.push(c); resolveOverlap(t, c); S.selClip = c.id; S.selTrack = t.id;
    P().bars = Math.max(P().bars, Math.ceil((c.start + c.len) / BL()) + 4);
  });
  emit('chordClip'); toast('Akkordfolge eingefügt.');
}

/* ---------- MIDI-Keyboard ---------- */
const GM_DRUMS = { 35: 'kick', 36: 'kick', 37: 'perc', 38: 'snare', 39: 'clap', 40: 'snare', 41: 'tom', 42: 'hhc', 43: 'tom', 44: 'hhc', 45: 'tom', 46: 'hho', 47: 'tom', 48: 'tom', 49: 'crash', 50: 'tom', 51: 'crash', 54: 'perc', 56: 'perc', 57: 'crash' };
async function connectMidi() {
  if (!navigator.requestMIDIAccess) return toast('Dieser Browser kann kein MIDI-Keyboard verwenden. Nimm Chrome oder Edge.', 'warn');
  try {
    const acc = await navigator.requestMIDIAccess();
    const bind = () => { const names = []; acc.inputs.forEach(inp => { inp.onmidimessage = onMidi; names.push(inp.name); }); S.midi = { acc, names }; renderTop(); return names; };
    acc.onstatechange = () => bind();
    const names = bind();
    toast(names.length ? 'MIDI-Keyboard verbunden: ' + names.join(', ') : 'Kein MIDI-Keyboard gefunden. Schliesse es per USB an, dann wird es automatisch erkannt.', names.length ? 'learn' : null);
    if (names.length) emit('midi');
  } catch (e) { toast('MIDI ist hier nicht erlaubt. Öffne AL-DAW als Datei AL-DAW.html in Chrome oder Edge.', 'warn'); }
}
let midiHint = 0;
function onMidi(e) {
  const [st, n, v] = e.data; const cmd = st & 0xf0;
  if (cmd !== 0x90 && cmd !== 0x80) return;
  const t = S.selTrack && trackById(S.selTrack);
  if (!t || t.kind === 'audio' || t.kind === 'master') { if (Date.now() - midiHint > 4000) { midiHint = Date.now(); toast('Wähle zuerst eine Instrument- oder Schlagzeug-Spur aus.'); } return; }
  if (cmd === 0x90 && v > 0) liveOn(t, n, 'midi' + n, Math.max(0.15, v / 127), true);
  else liveOff('midi' + n);
}

/* ---------- Aufnahme auf die Spur (Mikrofon) ---------- */
const MicRec = { state: null };
function recordButton() {
  const t = S.selTrack && trackById(S.selTrack);
  if (MicRec.state) return stopMicRec();
  if (S.rec) { S.rec = false; renderTop(); renderDetail(); return toast('Aufnahme beendet.'); }
  if (!t || t.kind === 'master') {
    if (!has('sounds')) return toast('Wähle zuerst eine Instrument- oder Schlagzeug-Spur aus.');
    if (!canAddTrack()) return;
    let nt = null; commit(() => { nt = newTrack('audio', { name: 'Aufnahme' }); S.selTrack = nt.id; S.selClip = null; });
    return startMicRec(nt);
  }
  if (t.kind === 'audio') { if (!has('sounds')) return lockedToast('sounds'); return startMicRec(t); }
  if (!has(t.kind === 'drum' ? 'drums' : 'instruments')) return lockedToast(t.kind === 'drum' ? 'drums' : 'instruments');
  let f = S.selClip && clipById(S.selClip);
  if (!f || f.t !== t) { const b = BL(), st = Math.floor(S.pos / b) * b; createEmptyClip(t, st); f = clipById(S.selClip); }
  if (f) { S.selClip = f.c.id; recToggle(f.c); renderTop(); }
}
async function startMicRec(t) {
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return toast('Aufnehmen geht in diesem Browser nicht.', 'warn');
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
  catch (e) { return toast('Das Mikrofon ist hier nicht erlaubt. Öffne AL-DAW als Datei AL-DAW.html in Chrome oder Edge und erlaube das Mikrofon.', 'warn'); }
  Eng.init(); syncEngine(); if (Seq.playing) stopPlayback(true);
  const start = Math.floor(S.pos / BEAT()) * BEAT();
  const beats = (SIGS[P().sig] || SIGS['4/4']).n, beatSec = spb() * BEAT(), t0 = Eng.now() + 0.1;
  for (let i = 0; i < beats; i++) Eng.click(t0 + i * beatSec, i === 0);
  const rec = new MediaRecorder(stream); const chunks = [];
  rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
  MicRec.state = { stream, rec, track: t, start, counting: true };
  renderTop(); toast(`Vorzähler: ${beats} Schläge, dann geht es los.`);
  setTimeout(() => {
    if (!MicRec.state || MicRec.state.rec !== rec) return;
    MicRec.state.counting = false; rec.start(); play(start); renderTop();
    setTimeout(() => { if (MicRec.state && MicRec.state.rec === rec) { stopMicRec(); toast('Eine Aufnahme darf höchstens 60 Sekunden lang sein.'); } }, 59000);
  }, (t0 - Eng.now() + beats * beatSec) * 1000 - 20);
  rec.onstop = async () => {
    stream.getTracks().forEach(x => x.stop());
    const st = MicRec.state; MicRec.state = null; renderTop();
    if (!chunks.length) return;
    const blob = new Blob(chunks, { type: rec.mimeType });
    const n = (t.clips.filter(c => c.data.takes).length + 1);
    const id = await addUserSound(`Aufnahme ${t.name} ${n}`, await blob.arrayBuffer());
    if (!id) return;
    const b = Eng.buffers[id]; const len = Math.max(BEAT(), Math.ceil(b.duration / spb()));
    const lat = Math.min(0.4, 0.08 + (Eng.ctx.outputLatency || 0) + (Eng.ctx.baseLatency || 0));
    commit(() => {
      const ex = t.clips.find(c => c.start === st.start && c.data.takes);
      if (ex) { ex.data.takes.push(id); ex.data.sid = id; ex.data.trim = lat; ex.len = Math.max(ex.len, len); S.selClip = ex.id; toast(`Versuch ${ex.data.takes.length} gespeichert. Im Clip-Editor kannst du zwischen den Versuchen wählen.`); }
      else { const c = { id: uid(), start: st.start, len, name: 'Aufnahme', color: null, src: id, data: { sid: id, gain: 1, pitch: 0, reverse: false, loop: false, takes: [id], trim: lat }, off: 0 }; t.clips.push(c); resolveOverlap(t, c); S.selClip = c.id; toast('Aufnahme gespeichert.'); }
      S.selTrack = t.id; P().bars = Math.max(P().bars, Math.ceil((st.start + len) / BL()) + 2);
    });
    emit('recTrack');
  };
}
function stopMicRec() { const st = MicRec.state; if (!st) return; if (st.counting) { st.stream.getTracks().forEach(x => x.stop()); MicRec.state = null; renderTop(); return toast('Aufnahme abgebrochen.'); } try { st.rec.stop(); } catch (e) {} if (Seq.playing) stopPlayback(true); }

/* ---------- Leistungs-Modus und Last-Anzeige ---------- */
const Load = { late: 0, frames: [], level: 0, warned: false, last: performance.now() };
function applyPerf() {
  Eng.perf = !!S.settings.perf; Eng.voiceLimit = S.settings.perf ? 24 : 0; S.perf = Eng.perf;
  document.body.classList.toggle('perfmode', Eng.perf);
}
function togglePerf() {
  S.settings.perf = !S.settings.perf; LS.set('aldaw.settings', S.settings); applyPerf(); renderTop();
  toast(S.settings.perf ? 'Leistungs-Modus an: weniger Anzeigen, höchstens 24 Töne gleichzeitig, kürzerer Hall. Lade die Seite neu, damit auch der Ton stabiler wird.' : 'Leistungs-Modus aus.');
  emit('perf');
}
function loadTick() {
  const nowT = performance.now(), dt = nowT - Load.last; Load.last = nowT;
  Load.frames.push(dt); if (Load.frames.length > 60) Load.frames.shift();
  const avg = Load.frames.reduce((a, b) => a + b, 0) / Load.frames.length;
  let lv = avg > 45 ? 2 : avg > 28 ? 1 : 0; if (Load.late > 2) lv = 2; else if (Load.late > 0) lv = Math.max(lv, 1);
  Load.late = Math.max(0, Load.late - 0.02);
  if (lv !== Load.level) { Load.level = lv; const el = $('#loadChip'); if (el) { el.className = 'loadchip l' + lv + (S.settings.perf ? ' perf' : ''); el.title = ['Dein Computer hat genug Kraft.', 'Dein Computer arbeitet stark.', 'Dein Computer ist überlastet. Schalte den Leistungs-Modus ein.'][lv]; } }
  if (lv === 2 && Seq.playing && !S.settings.perf && !Load.warned) { Load.warned = true; toast('Dein Computer ist überlastet. Klicke oben auf die Last-Anzeige, um den Leistungs-Modus einzuschalten.', 'warn'); }
}

/* ---------- Schnell-Export als WAV oder MP3 ---------- */
function encodeWav(buf) {
  const ch = Math.min(2, buf.numberOfChannels), n = buf.length, sr = buf.sampleRate;
  const dv = new DataView(new ArrayBuffer(44 + n * ch * 2));
  const ws = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  ws(0, 'RIFF'); dv.setUint32(4, 36 + n * ch * 2, true); ws(8, 'WAVE'); ws(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, ch, true);
  dv.setUint32(24, sr, true); dv.setUint32(28, sr * ch * 2, true); dv.setUint16(32, ch * 2, true); dv.setUint16(34, 16, true); ws(36, 'data'); dv.setUint32(40, n * ch * 2, true);
  const data = [...Array(ch)].map((_, c) => buf.getChannelData(c)); let o = 44;
  for (let i = 0; i < n; i++) for (let c = 0; c < ch; c++) { const v = Math.max(-1, Math.min(1, data[c][i])); dv.setInt16(o, v < 0 ? v * 0x8000 : v * 0x7FFF, true); o += 2; }
  return new Blob([dv.buffer], { type: 'audio/wav' });
}
let lameP = null;
function loadLame() {
  if (window.lamejs) return Promise.resolve(window.lamejs);
  if (!lameP) lameP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/lamejs/1.2.1/lame.min.js'; s.onload = () => window.lamejs ? res(window.lamejs) : rej(new Error('lamejs')); s.onerror = () => { lameP = null; rej(new Error('lamejs')); }; document.head.append(s); });
  return lameP;
}
async function encodeMp3(buf, onProg) {
  const lame = await loadLame();
  const ch = Math.min(2, buf.numberOfChannels), enc = new lame.Mp3Encoder(ch, buf.sampleRate, 192), out = [];
  const toI16 = a => { const r = new Int16Array(a.length); for (let i = 0; i < a.length; i++) { const v = Math.max(-1, Math.min(1, a[i])); r[i] = v < 0 ? v * 0x8000 : v * 0x7FFF; } return r; };
  const L = toI16(buf.getChannelData(0)), R = ch > 1 ? toI16(buf.getChannelData(1)) : null, blk = 1152 * 20;
  for (let i = 0; i < L.length; i += blk) {
    const m = R ? enc.encodeBuffer(L.subarray(i, i + blk), R.subarray(i, i + blk)) : enc.encodeBuffer(L.subarray(i, i + blk));
    if (m.length) out.push(new Uint8Array(m));
    if ((i / blk) % 20 === 0) { onProg && onProg(i / L.length); await new Promise(r => setTimeout(r, 0)); }
  }
  const e = enc.flush(); if (e.length) out.push(new Uint8Array(e));
  return new Blob(out, { type: 'audio/mpeg' });
}
async function renderSongOffline(onProg) {
  const end = songEnd(); if (!end) throw new Error('leer');
  let total = 0.05; for (let s = 0; s < end; s++) total += spbAt(s);
  const sr = Eng.ctx.sampleRate, len = total + 3;
  const octx = Eng.beginOffline(len, sr);
  const metro = S.metro; S.metro = false; S.exporting = true; offlineFx.length = 0;
  try {
    Eng.ensureTrack(P().master, P().bpm);
    P().tracks.forEach(t => Eng.ensureTrack(t, P().bpm));
    Eng.routeSidechains(P().tracks); Eng.applyMix(P().tracks, P().master);
    // In Stücken von etwa 0,25 s planen: So leben nie zu viele Töne gleichzeitig im Audio-Graphen.
    const q = 128 / sr, CH = Math.round(0.25 / q) * q;
    let s = 0, t = 0.05;
    const fill = until => { while (s < end && t < until) { scheduleStep(s, t, s === 0); t += spbAt(s); s++; } };
    const flushFx = until => { for (let i = 0; i < offlineFx.length;) { if (offlineFx[i].time <= until) { offlineFx[i].fn(); offlineFx.splice(i, 1); } else i++; } };
    fill(CH * 2); flushFx(CH / 2);
    const hop = k => {
      const at = k * CH; if (at >= len - CH) return;
      octx.suspend(at).then(() => { fill(at + CH * 2); flushFx(at + CH / 2); if (k % 8 === 0) onProg && onProg(0.05 + 0.5 * Math.min(1, at / len)); hop(k + 1); octx.resume(); });
    };
    hop(1);
    return await octx.startRendering();
  } finally { Eng.endOffline(); S.metro = metro; S.exporting = false; offlineFx.length = 0; syncEngine(); }
}
async function exportFast(format) {
  if (!has('export')) return lockedToast('export');
  if (!songEnd()) return toast('Dein Song ist noch leer.', 'warn');
  if (!canSaveFiles()) return toast('Herunterladen ist in dieser Ansicht nicht möglich.', 'warn');
  Eng.init(); if (Seq.playing) stopPlayback(true);
  if (P().tracks.some(t => t.inst === 'wam' || t.fx.some(f => f.type === 'wam'))) toast('Web-Plugins werden im Schnell-Export nicht mitgerechnet. Nimm dafür den Echtzeit-Export.', 'warn');
  const bar = h('i'); const lab = h('div', null, 'Der Song wird berechnet …');
  const m = modal('Song exportieren', h('div.export', lab, h('div.bar', bar)), [], { noClose: true });
  const prog = v => { bar.style.width = Math.round(v * 100) + '%'; };
  try {
    await collectWamStates();
    const buf = await renderSongOffline(prog); prog(0.55);
    let blob, ext = format;
    if (format === 'mp3') { lab.textContent = 'MP3 wird erstellt …'; try { blob = await encodeMp3(buf, v => prog(0.55 + v * 0.45)); } catch (e) { toast('MP3 braucht Internet. Der Song wird stattdessen als WAV gespeichert.', 'warn'); blob = encodeWav(buf); ext = 'wav'; } }
    else blob = encodeWav(buf);
    prog(1); m.close();
    const name = safeName(P().name) + '.' + ext;
    if (window.claude) { // Im Claude-Link sind nur bestimmte Dateiendungen erlaubt: Audiodatei in ZIP verpacken
      const z = await zipFiles([{ name, data: new Uint8Array(await blob.arrayBuffer()), compress: false }]);
      await saveFile(name + '.zip', z, 'application/zip');
    } else await saveFile(name, blob, blob.type);
    emit('export');
  } catch (e) { m.close(); toast('Exportieren ging nicht: ' + (e.message || e), 'warn'); }
}
function exportMenu(x, y) {
  menu(x, y, [{ head: 'Song exportieren' },
    { label: 'Als WAV', sub: 'Beste Qualität, grosse Datei. In wenigen Sekunden fertig.', fn: () => exportFast('wav') },
    { label: 'Als MP3', sub: 'Kleine Datei, läuft überall. Braucht Internet.', fn: () => exportFast('mp3') },
    { label: 'In Echtzeit (WebM)', sub: 'Der Song wird einmal abgespielt. Nötig für Web-Plugins.', fn: exportSong }]);
}

/* ---------- Liedtext ---------- */
function lyricsEditor(body) {
  let before = null;
  const ta = h('textarea.lyrics', { id: 'lyricsTa', placeholder: 'Schreib hier deinen Liedtext und Notizen auf.\n\nStrophe 1:\n…\n\nRefrain:\n…', spellcheck: 'true',
    onfocus: () => { before = snap(); }, oninput: e => { P().notes = e.target.value; scheduleSave(); }, onblur: () => { if (before && snap() !== before) pushUndo(before); before = null; emit('lyrics'); } });
  ta.value = P().notes || '';
  const secs = P().sections.slice().sort((a, b) => a.start - b.start).map(s => s.name);
  const tool = h('div.etool',
    h('div.lbl', null, 'Liedtext'),
    h('button.btn', { help: 'lyricsTpl', onclick: () => { const names = secs.length ? secs : ['Strophe 1', 'Refrain', 'Strophe 2', 'Refrain']; const add = names.map(n => n + ':\n\n').join(''); ta.value = (ta.value ? ta.value + '\n\n' : '') + add; P().notes = ta.value; scheduleSave(); ta.focus(); } }, 'Abschnitte einfügen'),
    h('button.btn', { help: 'lyricsSave', disabled: !canSaveFiles(), onclick: () => saveFile(safeName(P().name) + ' - Liedtext.txt', new Blob([P().notes || ''], { type: 'text/plain' }), 'text/plain') }, 'Als Textdatei speichern'),
    h('div.gdesc', null, 'Der Text wird in deinem Song (.aldaw) mitgespeichert.'));
  body.append(tool, h('div.escroll', { style: 'padding:8px;display:flex;overflow:hidden' }, ta));
}

/* ---------- Master-Spur ---------- */
function masterRow(m, W) {
  const vol = h('input.vol', { type: 'range', min: 0, max: 1, step: 0.01, value: m.vol, 'aria-label': 'Lautstärke des ganzen Songs', help: 'masterVol', feat: 'mixer' });
  let before = null;
  vol.addEventListener('pointerdown', () => before = snap());
  vol.addEventListener('input', e => { m.vol = +e.target.value; Eng.applyMix(P().tracks, m); });
  vol.addEventListener('change', () => { if (before) pushUndo(before); before = null; scheduleSave(); emit('masterVol'); });
  const hasM = m.fx.some(f => f.type === 'mastering');
  const head = h('div.thead', { onpointerdown: e => { if (e.target.closest('button,input')) return; selectTrack('master'); } },
    h('div.tc', { style: { background: '#e9ebee' } }),
    h('div.t1', h('span.ticon', { help: 'masterRow', html: IC.wave }), h('div.tname', { help: 'masterRow' }, 'Master')),
    h('div.tbtns',
      h('button.ms.mastbtn', { help: 'masterBtn', feat: 'fx', class: hasM ? 'on' : '', onclick: openMastering }, 'Mastering'),
      h('button.ms.abtn', { help: 'autoBtnMaster', feat: 'arrange', class: (m.autoOpen ? 'on ' : '') + (Object.keys(m.auto || {}).length ? 'has' : ''), onclick: () => toggleAuto(m) }, 'A')),
    h('div.t2', vol, h('div.tmeter', { help: 'meter' }, h('i', { 'data-meter': 'master' }))));
  const lane = h('div.lane.mlane', { help: 'masterRow', style: { width: W + 'px' } }, h('div.mlabel', null, 'Hier fliessen alle Spuren zusammen. Lautstärke, Effekte und Mastering gelten für den ganzen Song.'));
  lane.addEventListener('pointerdown', () => selectTrack('master'));
  return h('div.trow.master', { 'data-tid': 'master', class: S.selTrack === 'master' ? 'sel' : '' }, head, lane);
}
function openMastering() {
  if (!has('fx')) return lockedToast('fx');
  const m = P().master;
  if (!m.fx.some(f => f.type === 'mastering')) { commit(() => m.fx.push(mkFx('mastering', MASTER_PRESETS['Natürlich']))); toast('Mastering ist an. Probiere unten die Voreinstellungen aus.'); }
  emit('mastering');
  S.selTrack = 'master'; S.selClip = null; S.detailTab = 'dev'; S.detailOpen = true; renderArr(); renderDetail();
}
function masterCard(t) {
  const hasM = t.fx.some(f => f.type === 'mastering');
  return h('div.dev.inst', h('div.dh', h('span.ticon', { html: IC.wave }), h('b', null, 'Master')),
    h('div.db', { style: 'flex-direction:column;gap:8px;max-width:300px' },
      h('div.ddesc', null, 'Alle Spuren fliessen hier zusammen. Effekte auf dem Master wirken auf den ganzen Song. Ganz am Schluss kommt das Mastering: Es macht deinen Song etwas lauter, klarer und gleichmässiger.'),
      h('div', { style: 'display:flex;gap:8px;align-items:flex-end' },
        knob({ label: 'Lautstärke', value: t.vol, def: 0.85, help: 'masterVol', onChange: v => { t.vol = v; Eng.applyMix(P().tracks, t); }, onEnd: () => lightCommit(knobBefore) }),
        hasM ? null : h('button.btn.on', { help: 'masterBtn', onclick: openMastering }, 'Mastering einschalten'))));
}
function masteringCard(t, fd, k) {
  const def = FX_DEFS.mastering;
  const fmts = { tone: v => v < 0.45 ? 'warm' : v > 0.55 ? 'hell' : 'neutral', width: v => v < 0.45 ? 'schmal' : v > 0.55 ? 'breit' : 'normal' };
  const helps = { amount: 'mastAmount', tone: 'mastTone', width: 'mastWidth', loud: 'mastLoud' };
  const knobs = def.params.map(([key, label, dv]) => knob({ label, value: fd.p[key], def: dv, fmt: fmts[key] || null, help: helps[key],
    onChange: v => { fd.p[key] = v; Eng.rebuildFx(t, P().bpm); }, onEnd: v => { lightCommit(knobBefore); emit('fxParam', { k: key, v, type: 'mastering' }); } }));
  const id = t.id + '|' + fd.id;
  const cur = Object.keys(MASTER_PRESETS).find(n => Object.entries(MASTER_PRESETS[n]).every(([kk, vv]) => Math.abs(fd.p[kk] - vv) < 0.001));
  return h('div.dev.duck', { class: fd.on ? '' : 'off', 'data-ht': def.name, 'data-hd': def.desc },
    h('div.dh', h('button.pow', { help: 'fxOn', class: fd.on ? 'on' : '', 'aria-label': 'Mastering an/aus', onclick: () => { commit(() => fd.on = !fd.on); emit('fxToggle'); } }), h('b', null, 'Mastering'), h('button.dx', { help: 'fxDel', 'aria-label': 'Mastering entfernen', onclick: () => commit(() => t.fx.splice(k, 1)) }, '✕')),
    h('div.db', { style: 'flex-direction:column;gap:8px' },
      h('div.pgroup', { help: 'mastPreset' }, h('div.kl', null, 'Voreinstellungen'), h('div.chips', Object.keys(MASTER_PRESETS).map(n => h('button.chip', { class: cur === n ? 'on' : '', onclick: () => { commit(() => Object.assign(fd.p, MASTER_PRESETS[n])); emit('fxParam', { k: 'preset', v: 1, type: 'mastering' }); emit('mastering'); } }, n)))),
      h('div', { style: 'display:flex;gap:10px;align-items:flex-start' },
        h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;max-width:240px' }, knobs),
        h('div.pgroup', { help: 'mastMeter', style: 'align-items:center' }, h('div.kl', null, 'Gezähmt'), h('div.duckm', h('i', { 'data-mgr': id })), h('div.kv', { 'data-mgrv': id }, '0 dB'))),
      h('div.ddesc', { style: 'max-width:330px' }, 'Tipp: Schalte das Mastering oben links aus und wieder ein. So hörst du den Unterschied.')));
}
function drawMasterGR() {
  if (!Eng.ctx) return;
  $$('[data-mgr]').forEach(el => {
    const [tid, fid] = el.dataset.mgr.split('|'); const gr = Math.max(0, Math.min(20, Eng.compReduction(tid, fid) || 0));
    el.style.height = gr / 20 * 100 + '%'; el.parentNode.classList.toggle('live', gr >= 0.5);
    const v = el.parentNode.parentNode.querySelector('[data-mgrv]'); if (v) v.textContent = gr >= 0.5 ? '−' + gr.toFixed(gr < 10 ? 1 : 0) + ' dB' : '0 dB';
  });
}

/* ---------- Stimm-Effekte (fertige Ketten) ---------- */
function voiceCard(t) {
  return h('div.dev', { 'data-ht': 'Stimm-Effekte', 'data-hd': 'Fertige Effekte für deine Stimme. Ein Klick ersetzt alle Effekte dieser Spur. Danach kannst du jeden Effekt einzeln verändern.' },
    h('div.dh', h('b', null, 'Stimm-Effekte')),
    h('div.db', { style: 'flex-direction:column;gap:6px;max-width:240px' },
      h('div.chips', { help: 'voicePreset' }, Object.keys(VOICE_PRESETS).map(n => h('button.chip', { class: t.voicePreset === n ? 'on' : '', onclick: () => applyVoicePreset(t, n) }, n))),
      h('button.btn', { help: 'voiceOff', disabled: !t.fx.length, onclick: () => commit(() => { t.fx = []; t.voicePreset = null; }) }, 'Alle Effekte weg'),
      h('div.ddesc', null, t.clips.length ? 'Wähle eine Stimme und spiel den Song ab.' : 'Nimm zuerst deine Stimme auf: Spur auswählen und oben auf den roten Aufnahme-Knopf drücken.')));
}
function applyVoicePreset(t, n) {
  commit(() => { t.fx = VOICE_PRESETS[n].map(([ty, p]) => mkFx(ty, p)); t.voicePreset = n; });
  emit('fxAdd', 'voice'); emit('voicePreset');
  toast(`Stimm-Effekt «${n}» eingestellt.`);
}

/* ---------- Sampler-Gerät ---------- */
function samplerCard(t) {
  if (!t.sampler) t.sampler = defaultSampler();
  const P2 = t.sampler;
  const opts = [...S.sounds.map(s => [s.id, s.name + ' (eigener Sound)']), ...BuiltinSounds.map(s => [s.id, s.name])];
  if (!opts.find(o => o[0] === P2.sid)) opts.unshift([P2.sid, soundName(P2.sid)]);
  const sel = h('select.sel', { 'aria-label': 'Sound für den Sampler', style: 'width:100%', onchange: e => { commit(() => P2.sid = e.target.value); emit('instExtra'); playSamplerDemo(t); } }, opts.map(([id, n]) => h('option', { value: id, selected: P2.sid === id ? 'selected' : null }, n)));
  const noteName = m => DE_NOTES[m % 12] + (Math.floor(m / 12) - 1);
  const knobs = [
    knob({ label: 'Grundton', value: (P2.root - 48) / 24, def: 0.5, steps: 24, fmt: v => noteName(48 + Math.round(v * 24)), help: 'sampRoot', onChange: v => { P2.root = 48 + Math.round(v * 24); }, onEnd: () => { lightCommit(knobBefore); emit('instExtra'); } }),
    knob({ label: 'Einblenden', value: P2.attack || 0, def: 0, help: 'sampAttack', onChange: v => { P2.attack = v; }, onEnd: () => lightCommit(knobBefore) }),
    knob({ label: 'Ausklingen', value: P2.release == null ? 0.2 : P2.release, def: 0.2, help: 'sampRelease', onChange: v => { P2.release = v; }, onEnd: () => lightCommit(knobBefore) })
  ];
  return h('div.dev.fm', { 'data-ht': 'Sampler', 'data-hd': INST.sampler.desc },
    h('div.dh', tuneIcon(14), h('b', null, 'Sampler')),
    h('div.db', { style: 'flex-direction:column;gap:8px;max-width:340px' },
      h('div.pgroup', { help: 'sampSound', style: 'width:100%' }, h('div.kl', null, 'Sound'), sel),
      h('div', { style: 'display:flex;gap:4px;align-items:flex-end;flex-wrap:wrap' }, knobs,
        h('button.btn', { help: 'sampLoop', class: P2.loop ? 'on' : '', onclick: () => { commit(() => P2.loop = !P2.loop); } }, 'Wiederholen'),
        h('button.btn', { onclick: () => playSamplerDemo(t) }, 'Anhören')),
      h('div.ddesc', null, 'Beim Grundton klingt der Sound normal, darüber höher, darunter tiefer. Tipp: Nimm unter «Sounds» ein kurzes «Laaa» oder ein Klatschen auf.')));
}
function playSamplerDemo(t) { Eng.init(); syncEngine(); const nd = Eng.trackNodes[t.id]; if (!nd) return; const r = t.sampler.root || 60; [0, 4, 7, 12].forEach((d, i) => Eng.playNote(nd.input, 'sampler', Eng.now() + 0.02 + i * 0.22, r + d + trackTranspose(t), 0.4, 0.8, 'preview', t.sampler)); }

/* ---------- Akkord-Tasten-Gerät ---------- */
function chordCard(t) {
  const qual = deg => DEG_QUAL[deg] === 'm' ? 'Moll' : DEG_QUAL[deg] === '°' ? 'vermindert' : 'Dur';
  const pads = h('div.chordpads', { help: 'chordPads' }, PAD_ORDER.map(deg => {
    const b = h('button.cpad', { 'data-deg': deg, class: DEG_QUAL[deg] === 'm' ? 'minor' : DEG_QUAL[deg] === '°' ? 'dim' : 'major' }, h('b', null, chordShort(deg)), h('small', null, qual(deg)));
    b.addEventListener('pointerdown', e => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch (er) {} b.classList.add('down'); chordOn(t, deg, 'c' + e.pointerId); emit('instExtra'); });
    const off = e => { b.classList.remove('down'); chordOff('c' + e.pointerId); };
    b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off);
    return b;
  }));
  if (!S.chordSeq) S.chordSeq = [0, 5, 2, 6];
  const seqEl = h('div.chordseq', { help: 'chordSeq' }, S.chordSeq.map((deg, i) => h('select.sel', { 'aria-label': 'Akkord ' + (i + 1), onchange: e => { S.chordSeq[i] = +e.target.value; } }, PAD_ORDER.map(d => h('option', { value: d, selected: d === deg ? 'selected' : null }, chordShort(d))))));
  const patSel = h('select.sel', { help: 'chordPat', 'aria-label': 'Begleitmuster', style: 'flex:1', onchange: e => { S.chordPat = e.target.value; } }, CHORD_PATTERNS.map(([v, l]) => h('option', { value: v, selected: (S.chordPat || 'half') === v ? 'selected' : null }, l)));
  return h('div.dev', { 'data-ht': 'Akkord-Tasten', 'data-hd': 'Jede Taste spielt einen ganzen Akkord, also drei Töne zusammen. Alle Akkorde passen zur Tonart deines Songs.' },
    h('div.dh', h('b', null, 'Akkord-Tasten'), h('span.gdesc', { style: 'margin-left:auto' }, keyOf(P()).name)),
    h('div.db', { style: 'flex-direction:column;gap:6px;max-width:380px' },
      seg(CHORD_STYLES, S.chordStyle || 'strum', v => { S.chordStyle = v; renderDetail(); }, 'chordStyle'),
      pads,
      h('div.kl', null, 'Akkordfolge als Clip (4 Takte)'),
      seqEl,
      h('div', { style: 'display:flex;gap:6px' }, patSel, h('button.btn.on', { help: 'chordInsert', onclick: () => insertChordClip(t) }, 'Einfügen'))));
}

/* ---------- Mehrere Versuche einer Aufnahme ---------- */
function takesEl(c, t) {
  const d = c.data; if (!d.takes || d.takes.length < 2) return null;
  return h('div.pgroup', { help: 'takes' }, h('div.kl', null, 'Versuche'),
    seg(d.takes.map((id, i) => [id, 'Versuch ' + (i + 1)]), d.sid, v => { const b = snap(); d.sid = v; lightCommit(b); renderDetail(); emit('take'); }),
    h('button.btn', { style: 'height:24px', onclick: () => { const b = snap(); const i = d.takes.indexOf(d.sid); d.takes.splice(i, 1); d.sid = d.takes[Math.max(0, i - 1)]; lightCommit(b); renderDetail(); toast('Versuch entfernt.'); } }, 'Diesen Versuch entfernen'));
}
