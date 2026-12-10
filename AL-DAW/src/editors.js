/* ================= AL-DAW Detailbereich: Editoren & Geräte ================= */
const SCALE_AM = [9, 11, 0, 2, 4, 5, 7]; // A-Moll, wird zur Tonart des Songs verschoben
const inScale = m => { const sh = keyOf(P()).shift; return SCALE_AM.includes((((m - sh) % 12) + 12) % 12); };
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const isBlack = m => [1, 3, 6, 8, 10].includes(m % 12);

function openEditor() { S.detailTab = 'clip'; S.detailOpen = true; renderDetail(); renderArr(); }
function clipFeat(t) { return t.kind === 'drum' ? 'drums' : t.kind === 'inst' ? 'instruments' : 'sounds'; }
function renderDetail() {
  VIZ.length = 0;
  const box = $('#detail'); if (!box || !P()) return; box.innerHTML = '';
  box.classList.toggle('closed', !S.detailOpen);
  const sel = S.selClip && clipById(S.selClip); const t = sel ? sel.t : S.selTrack && trackById(S.selTrack);
  const devOK = has('fx') || has('instruments') || has('drums');
  const title = sel ? `${sel.c.name} · Spur «${sel.t.name}»` : t ? `Spur «${t.name}»` : '';
  box.append(h('div.dtabs',
    h('button.dtab', { help: 'tabClip', class: S.detailTab === 'clip' ? 'on' : '', onclick: () => { S.detailTab = 'clip'; S.detailOpen = true; renderDetail(); } }, 'Clip'),
    h('button.dtab', { help: 'tabDev', feat: 'fx|instruments|drums', class: S.detailTab === 'dev' ? 'on' : '', onclick: () => { S.detailTab = 'dev'; S.detailOpen = true; renderDetail(); if (t) emit('devices'); } }, 'Spur & Effekte'),
    h('button.dtab', { help: 'tabText', class: S.detailTab === 'text' ? 'on' : '', onclick: () => { S.detailTab = 'text'; S.detailOpen = true; renderDetail(); } }, 'Liedtext'),
    h('span.dtitle', null, title), h('span.spacer'),
    sel && has('edit') ? h('div', { style: 'display:flex;gap:3px;margin-right:6px' },
      h('button.btn', { help: 'clipDup', style: 'height:26px', onclick: () => duplicateClip(sel.c.id) }, 'Duplizieren'),
      h('button.btn', { help: 'clipSplit', style: 'height:26px', onclick: splitAtPlayhead }, 'Teilen'),
      h('button.btn', { help: 'clipRename', style: 'height:26px', onclick: () => renameClip(sel) }, 'Umbenennen'),
      h('button.btn.danger', { help: 'clipDel', style: 'height:26px', onclick: () => deleteClip(sel.c.id) }, 'Löschen')) : null,
    h('button.btn.ghost', { help: 'closeDetail', onclick: () => { S.detailOpen = !S.detailOpen; renderDetail(); }, style: 'height:26px' }, S.detailOpen ? 'Einklappen ▾' : 'Ausklappen ▴')));
  const body = h('div.dbody'); box.append(body);
  if (!S.detailOpen) return;
  if (S.detailTab === 'text') { edPH = null; return lyricsEditor(body); }
  if (S.detailTab === 'dev' && devOK) {
    if (!t) return body.append(h('div.dempty', null, 'Klicke links auf den Kopf einer Spur. Dann siehst du hier ihr Instrument und ihre Effekte.'));
    emitOnce('devices'); return renderDevices(body, t);
  }
  if (!sel) return body.append(h('div.dempty', null, has('drums') || has('instruments') || has('sounds') ? 'Wähle einen Clip aus, um ihn hier zu bearbeiten. Doppelklick in eine leere Stelle einer Spur macht einen neuen Clip.' : 'Hier wirst du später Clips bearbeiten: Beats bauen, Noten schreiben und Sounds verändern. Das kommt in den nächsten Missionen.'));
  const f = clipFeat(sel.t);
  if (!has(f)) { const fm = featMission(f); return body.append(h('div.dempty', null, h('b', null, sel.c.name), h('br'), `Diesen Clip-Editor lernst du in Mission ${fm.i + 1} kennen: «${fm.m.title}».`)); }
  if (sel.t.kind === 'drum') drumEditor(body, sel.c, sel.t);
  else if (sel.t.kind === 'inst') rollEditor(body, sel.c, sel.t);
  else audioEditor(body, sel.c, sel.t);
}
let devEmitT = 0;
function emitOnce(ev) { if (Date.now() - devEmitT > 500) { devEmitT = Date.now(); emit(ev); } }
function seg(opts, val, onPick, help) { return h('div.seg', { help }, opts.map(([v, l]) => h('button', { class: v === val ? 'on' : '', onclick: () => onPick(v) }, l))); }
function lightCommit(before) { if (before && snap() !== before) pushUndo(before); syncEngine(); scheduleSave(); checkStates(); renderArrSoon(); }
let arrT = null; function renderArrSoon() { clearTimeout(arrT); arrT = setTimeout(renderArr, 60); }
function setPatLen(c, bars) {
  const nl = bars * BL(), d = c.data, ol = d.len;
  if (d.rows) { for (const k in d.rows) { const a = d.rows[k]; d.rows[k] = Array.from({ length: nl }, (_, i) => a[i % ol] || 0); } }
  else { const ns = []; d.notes.forEach(n => { for (let r = 0; r * ol < nl; r++) { if (n[0] + r * ol < nl) ns.push([n[0] + r * ol, n[1], n[2], n[3]]); } }); d.notes = nl < ol ? d.notes.filter(n => n[0] < nl) : ns; }
  d.len = nl; if (c.len < nl) c.len = nl;
}

/* ---------- Drum-Sequencer ---------- */
let edPH = null; // aktueller Editor für Abspielkopf
function drumEditor(body, c, t) {
  const d = c.data, B = BL(), bt = BEAT(), bars = d.len / B;
  const tool = h('div.etool',
    h('div.lbl', null, 'Muster-Länge'), seg([[1, '1 Takt'], [2, '2 Takte'], [4, '4 Takte']], bars, v => { const b = snap(); setPatLen(c, v); lightCommit(b); renderDetail(); emit('patLen'); }, 'patLen'),
    h('div.lbl', null, 'Schlagzeug'), h('select.sel', { help: 'kitSel', onchange: e => { const b = snap(); t.kit = e.target.value; lightCommit(b); emit('kit'); } }, KITS.map(k => h('option', { value: k.id, selected: t.kit === k.id ? 'selected' : null }, k.name))),
    h('div.row', h('button.btn', { help: 'drumRandom', onclick: () => { const b = snap(); randomBeat(d); lightCommit(b); renderDetail(); } }, 'Würfeln'), h('button.btn', { help: 'drumClear', onclick: () => { const b = snap(); for (const k in d.rows) d.rows[k].fill(0); lightCommit(b); renderDetail(); } }, 'Leeren')),
    h('div.lbl', null, 'Aufnehmen'), h('button.btn.recbtn', { help: 'recBtn', class: S.rec ? 'on' : '', onclick: () => recToggle(c), html: IC.rec + (S.rec ? ' Stopp' : ' Aufnahme') }),
    h('div.gdesc', null, 'Klicke auf die Kästchen. Du kannst auch über mehrere Kästchen streichen.'));
  const grid = h('div.dgrid', { help: 'drumGrid' });
  const nums = h('div.dnums'); for (let i = 0; i < d.len; i++) nums.append(h('span', { class: i % B === 0 && i ? 'bar' : '' }, i % bt === 0 ? (i % B) / bt + 1 : '·'));
  grid.append(nums);
  const cells = [];
  LANES.forEach(l => {
    const row = h('div.drow', h('button.dlane', { help: 'laneName', onclick: () => { Eng.init(); syncEngine(); const n = Eng.trackNodes[t.id]; Eng.playDrum(n ? n.input : Eng.previewBus, t.kit, l.id, Eng.now() + 0.01, 0.9, 'preview'); } }, l.name));
    for (let i = 0; i < d.len; i++) {
      const v = d.rows[l.id][i];
      const b = h('button.dstep', { 'data-l': l.id, 'data-i': i, 'aria-label': `${l.name} Schritt ${i + 1}`, class: (i % bt === 0 ? 'beat ' : '') + (i % B === 0 && i ? 'bar ' : '') + (v > 0 ? 'on ' : '') + (v > 0 && v < 0.6 ? 'soft' : '') });
      row.append(b); cells.push(b);
    }
    grid.append(row);
  });
  let paint = null, before = null;
  const apply = el => { if (!el || !el.classList.contains('dstep')) return; const l = el.dataset.l, i = +el.dataset.i; if ((d.rows[l][i] > 0) === (paint > 0)) return; d.rows[l][i] = paint; el.classList.toggle('on', paint > 0); el.classList.remove('soft'); if (paint > 0) { Eng.init(); syncEngine(); const n = Eng.trackNodes[t.id]; if (n && !Seq.playing) Eng.playDrum(n.input, t.kit, l, Eng.now() + 0.005, 0.8, 'preview'); } };
  grid.addEventListener('pointerdown', e => { const el = e.target.closest('.dstep'); if (!el) return; e.preventDefault(); before = snap(); paint = d.rows[el.dataset.l][+el.dataset.i] > 0 ? 0 : 0.85; apply(el); try { grid.setPointerCapture(e.pointerId); } catch (er) {} });
  grid.addEventListener('pointermove', e => { if (paint == null) return; apply(document.elementFromPoint(e.clientX, e.clientY)); });
  const end = () => { if (paint == null) return; paint = null; lightCommit(before); before = null; };
  grid.addEventListener('pointerup', end); grid.addEventListener('pointercancel', end);
  const sc = h('div.escroll', grid);
  body.append(tool, sc);
  edPH = { type: 'drum', c, cells, len: d.len, last: -1 };
}
function randomBeat(d) {
  const r = Math.random, L = d.len, B = BL(), bt = BEAT(), nb = B / bt;
  const snareBeats = nb === 3 ? [1, 2] : nb === 6 ? [3] : nb === 5 ? [1, 3] : nb === 2 ? [1] : [1, 3];
  const snareSoft = nb === 3;
  for (const k in d.rows) d.rows[k].fill(0);
  const sn = r() < 0.5 ? 'snare' : 'clap';
  for (let i = 0; i < L; i++) {
    const p = i % B, k = p / bt, onBeat = p % bt === 0;
    if (p === 0 || (onBeat && nb >= 4 && k === Math.floor(nb / 2) && !snareBeats.includes(k) && r() < 0.8) || (p % 2 === 0 && !onBeat && r() < 0.15)) d.rows.kick[i] = 0.85;
    if (onBeat && snareBeats.includes(k)) d.rows[sn][i] = snareSoft ? 0.55 : 0.85;
    if (p % 2 === 0 && r() < 0.9) d.rows.hhc[i] = onBeat ? 0.85 : 0.5; else if (r() < 0.2) d.rows.hhc[i] = 0.5;
    if (p === B - 2 && r() < 0.3) d.rows.hho[i] = 0.7;
    if (r() < 0.06) d.rows.perc[i] = 0.7;
  }
  if (r() < 0.4) d.rows.crash[0] = 0.8;
}

/* ---------- Piano-Roll ---------- */
const ROLL = { lo: 24, hi: 96, rh: 13, kw: 54 };
const GRIDS = [[4, '1/4'], [2, '1/8'], [1, '1/16'], [0.5, '1/32'], [8 / 3, '1/8 T'], [4 / 3, '1/16 T']];
const qz = (x, g) => Math.round(x / g) * g;
function quantizeNotes(d, g, strength) {
  d.notes.forEach(n => {
    let st = n[0] + (qz(n[0], g) - n[0]) * strength; if (st >= d.len) st -= g; n[0] = Math.max(0, +st.toFixed(4));
    if (strength >= 1) n[1] = Math.max(g, qz(n[1], g));
    n[1] = Math.min(n[1], d.len - n[0]);
  });
}
function recToggle(c) {
  S.rec = !S.rec;
  if (S.rec) { if (!Seq.playing) play(c.start); toast('Aufnahme läuft: Spiel mit der Tastatur (A, S, D …) oder den Tasten. Nochmals drücken zum Beenden.'); }
  else toast('Aufnahme beendet.');
  renderDetail();
}
function rollEditor(body, c, t) {
  const d = c.data, bars = d.len / BL();
  const tool = h('div.etool',
    seg([['pen', 'Stift'], ['erase', 'Radierer']], S.rollTool, v => { S.rollTool = v; renderDetail(); }, 'toolPen'),
    h('div.lbl', null, 'Raster'), h('div.seg', { help: 'rollGrid', style: 'flex-wrap:wrap' }, GRIDS.map(([v, l]) => h('button', { class: S.rollGrid === v ? 'on' : '', style: 'flex:1 0 30%', onclick: () => { S.rollGrid = v; renderDetail(); } }, l))),
    h('div.lbl', null, 'Notenlänge'), seg([[1, '1/16'], [2, '1/8'], [4, '1/4'], [8, '1/2'], [16, '1/1']], S.noteLen, v => { S.noteLen = v; renderDetail(); }, 'noteLen'),
    h('div.lbl', null, 'Clip-Länge'), seg([[1, '1'], [2, '2'], [4, '4 Takte']], bars, v => { const b = snap(); setPatLen(c, v); lightCommit(b); renderDetail(); }, 'patLen'),
    h('button.btn', { help: 'scaleLock', class: S.scaleLock ? 'on' : '', onclick: () => { S.scaleLock = !S.scaleLock; if (S.scaleLock) emit('scaleLock'); renderDetail(); } }, 'Nur Töne aus ' + keyOf(P()).name),
    h('div.lbl', null, 'Aufnehmen'),
    h('div.row', h('button.btn.recbtn', { help: 'recBtn', class: S.rec ? 'on' : '', onclick: () => recToggle(c), html: IC.rec + (S.rec ? ' Stopp' : ' Aufnahme') }),
      h('button.btn', { help: 'recQuant', class: S.recQuant ? 'on' : '', onclick: () => { S.recQuant = !S.recQuant; renderDetail(); } }, 'Ins Raster')),
    h('div.lbl', null, 'Quantisieren'),
    seg([[1, '100 %'], [0.5, '50 %']], S.qStrength, v => { S.qStrength = v; renderDetail(); }, 'qStrength'),
    h('div.row', h('button.btn', { help: 'quantize', onclick: () => { const b = snap(); quantizeNotes(d, S.rollGrid, S.qStrength); lightCommit(b); renderDetail(); emit('quantize'); toast('Noten ins Raster gerückt (' + GRIDS.find(g => g[0] === S.rollGrid)[1] + ').'); } }, 'Quantisieren'),
      h('button.btn', { onclick: () => { const b = snap(); d.notes = []; lightCommit(b); renderDetail(); } }, 'Leeren')));
  const sc = h('div.escroll', { help: 'roll' });
  const rows = ROLL.hi - ROLL.lo + 1, H = rows * ROLL.rh;
  const avail = Math.max(300, (body.clientWidth || 900) - 170 - ROLL.kw - 20);
  const sw = Math.max(14, Math.min(40, Math.floor(avail / d.len)));
  const W = d.len * sw;
  const keys = h('canvas.rollkeys', { width: ROLL.kw, height: H, help: 'rollKeys', style: `width:${ROLL.kw}px;height:${H}px` });
  const cv = h('canvas', { width: W, height: H, style: `width:${W}px;height:${H}px` });
  const ph = h('div', { style: `position:absolute;top:0;height:${H}px;width:2px;background:#fff;left:${ROLL.kw}px;pointer-events:none;display:none` });
  const wrap = h('div.roll', keys, cv, ph);
  sc.append(wrap); body.append(tool, sc);
  const yOf = m => (ROLL.hi - m) * ROLL.rh;
  const col = t.color, G = S.rollGrid;
  const rootPc = (9 + keyOf(P()).shift + 12) % 12;
  function drawKeys() {
    const g = keys.getContext('2d');
    for (let m = ROLL.hi; m >= ROLL.lo; m--) { const y = yOf(m); g.fillStyle = isBlack(m) ? '#1c1f23' : '#e9ecef'; g.fillRect(0, y, ROLL.kw, ROLL.rh); g.fillStyle = '#000'; g.fillRect(0, y + ROLL.rh - 1, ROLL.kw, 1); if (m % 12 === 0) { g.fillStyle = '#3a4048'; g.font = '600 10px Barlow Condensed, sans-serif'; g.fillText('C' + (m / 12 - 1), ROLL.kw - 22, y + ROLL.rh - 3); } if (m % 12 === rootPc) { g.fillStyle = '#5fd4b6'; g.fillRect(0, y + 2, 4, ROLL.rh - 4); } if (S.scaleLock && !inScale(m)) { g.fillStyle = 'rgba(0,0,0,0.45)'; g.fillRect(0, y, ROLL.kw, ROLL.rh); } }
  }
  function draw() {
    const g = cv.getContext('2d'); g.clearRect(0, 0, W, H);
    for (let m = ROLL.hi; m >= ROLL.lo; m--) { const y = yOf(m); g.fillStyle = isBlack(m) ? '#202429' : '#282c31'; if (m % 12 === rootPc) g.fillStyle = '#26302e'; if (S.scaleLock && !inScale(m)) g.fillStyle = '#17191c'; g.fillRect(0, y, W, ROLL.rh); g.fillStyle = m % 12 === 0 ? '#3c424a' : '#1d2024'; g.fillRect(0, y + ROLL.rh - 1, W, 1); }
    for (let x = 0; x <= d.len + 0.001; x += G) { g.fillStyle = '#25292e'; g.fillRect(Math.round(x * sw), 0, 1, H); }
    for (let s2 = 0; s2 <= d.len; s2 += BEAT()) { g.fillStyle = s2 % BL() === 0 ? '#59616b' : '#3c424a'; g.fillRect(s2 * sw, 0, 1, H); }
    d.notes.forEach(n => { const x = n[0] * sw, y = yOf(n[2]), w = Math.max(3, n[1] * sw); const off = Math.abs(n[0] - qz(n[0], G)) > 0.01; g.fillStyle = col; g.fillRect(x + 1, y + 1, w - 2, ROLL.rh - 2); g.fillStyle = 'rgba(0,0,0,0.35)'; g.fillRect(x + w - 4, y + 2, 2, ROLL.rh - 4); g.strokeStyle = off ? '#ff6b5e' : 'rgba(0,0,0,0.6)'; g.lineWidth = off ? 1.5 : 1; g.strokeRect(x + 1.5, y + 1.5, w - 3, ROLL.rh - 3); });
  }
  drawKeys(); draw();
  requestAnimationFrame(() => { const ms = d.notes.map(n => n[2]); const center = ms.length ? (Math.max(...ms) + Math.min(...ms)) / 2 : (INST[t.inst] ? INST[t.inst].oct : 4) * 12 + 12 + 5; sc.scrollTop = yOf(center) - sc.clientHeight / 2; });
  const voice = m => { Eng.init(); syncEngine(); const nd = Eng.trackNodes[t.id]; if (nd) Eng.playNote(nd.input, t.inst, Eng.now() + 0.005, m + trackTranspose(t), 0.3, 0.8, 'preview', instParams(t)); };
  keys.addEventListener('pointerdown', e => { const r = keys.getBoundingClientRect(); const m = ROLL.hi - Math.floor((e.clientY - r.top) / ROLL.rh); voice(m); emit('livePlay'); });
  const hit = (xs, m) => d.notes.find(n => n[2] === m && xs >= n[0] && xs < n[0] + Math.max(n[1], 0.3));
  const snapScale = m => { if (!S.scaleLock || inScale(m)) return m; return inScale(m + 1) ? m + 1 : m - 1; };
  let drag = null;
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    const r = cv.getBoundingClientRect(); const xs = (e.clientX - r.left) / sw; const m = ROLL.hi - Math.floor((e.clientY - r.top) / ROLL.rh);
    if (xs < 0 || xs >= d.len || m < ROLL.lo || m > ROLL.hi) return;
    const before = snap(); const n = hit(xs, m);
    cv.setPointerCapture(e.pointerId);
    if (e.button === 2 || S.rollTool === 'erase') { if (n) { d.notes = d.notes.filter(x => x !== n); draw(); } drag = { mode: 'erase', before }; return; }
    if (n) {
      const nearEnd = (e.clientX - r.left) > (n[0] + n[1]) * sw - 7 && n[1] * sw > 10;
      drag = nearEnd ? { mode: 'resize', n, before } : { mode: 'move', n, dx: xs - n[0], m0: m, p0: n[2], before };
      if (!nearEnd) voice(n[2]);
    } else {
      if (S.scaleLock && !inScale(m)) { toast(`Dieser Ton passt nicht zu ${keyOf(P()).name}. Schalte «Nur Töne aus …» aus, wenn du ihn trotzdem willst.`); return; }
      const st = Math.min(d.len - G, Math.floor(xs / G) * G);
      const nn = [+st.toFixed(4), Math.min(Math.max(S.noteLen, G), d.len - st), m, 0.85]; d.notes.push(nn); voice(m); draw();
      drag = { mode: 'resize', n: nn, before, created: true };
    }
  });
  cv.addEventListener('pointermove', e => {
    if (!drag) return; const r = cv.getBoundingClientRect(); const xs = (e.clientX - r.left) / sw; const m = ROLL.hi - Math.floor((e.clientY - r.top) / ROLL.rh);
    if (drag.mode === 'erase') { const n = hit(xs, m); if (n) { d.notes = d.notes.filter(x => x !== n); draw(); } return; }
    if (drag.mode === 'resize') { const n = drag.n; n[1] = Math.max(G, Math.min(d.len - n[0], qz(xs - n[0], G) || G)); draw(); }
    if (drag.mode === 'move') { const n = drag.n; const ns = Math.max(0, Math.min(d.len - n[1], qz(xs - drag.dx, G))); const np = snapScale(Math.max(ROLL.lo, Math.min(ROLL.hi, drag.p0 + (m - drag.m0)))); if (np !== n[2]) voice(np); n[0] = +ns.toFixed(4); n[2] = np; draw(); }
  });
  const end = () => { if (!drag) return; const b = drag.before; drag = null; lightCommit(b); };
  cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  edPH = { type: 'roll', c, ph, sw, len: d.len, redraw: draw };
}

/* ---------- Audio-Clip ---------- */
function audioEditor(body, c, t) {
  const d = c.data;
  const cv = h('canvas');
  const wave = h('div.wave', { help: 'audioWave' }, cv);
  const set = (k, v, ev) => { const b = snap(); d[k] = v; lightCommit(b); drawW(); if (ev) emit(ev); };
  const ctrl = h('div.actrl',
    knob({ label: 'Lautstärke', value: (d.gain == null ? 1 : d.gain) / 1.5, def: 1 / 1.5, fmt: v => Math.round(v * 150) + '%', help: 'audioGain', onChange: v => { d.gain = v * 1.5; }, onEnd: () => { lightCommit(knobBefore); drawW(); } }),
    knob({ label: 'Tonhöhe', value: ((d.pitch || 0) + 12) / 24, def: 0.5, steps: 24, fmt: v => { const s = Math.round(v * 24 - 12); return (s > 0 ? '+' : '') + s; }, help: 'audioPitch', onChange: v => { d.pitch = Math.round(v * 24 - 12); }, onEnd: () => { lightCommit(knobBefore); drawW(); emit('pitch'); } }),
    h('div.pgroup', h('div.kl', null, 'Abspielen'),
      h('button.btn', { help: 'audioRev', class: d.reverse ? 'on' : '', onclick: () => { set('reverse', !d.reverse, 'reverse'); renderDetail(); } }, 'Rückwärts'),
      h('button.btn', { help: 'audioLoop', class: d.loop ? 'on' : '', onclick: () => { set('loop', !d.loop); renderDetail(); } }, 'Wiederholen'),
      h('button.btn', { onclick: () => { Eng.init(); syncEngine(); const n = Eng.trackNodes[t.id]; stopPreview(); Eng.playAudio(n ? n.input : Eng.previewBus, audioOpts(t, d), Eng.now() + 0.02, 0, Eng.now() + 0.02 + c.len * spb(), 'preview'); } }, 'Anhören')),
    takesEl(c, t),
    h('div.gdesc', { style: 'width:100%' }, `Sound: ${soundName(d.sid)}. Tipp: Tonhöhe +12 klingt wie eine Maus, −12 wie ein Riese.`));
  body.append(h('div.aedit', wave, ctrl));
  function drawW() {
    const w = wave.clientWidth, hh = wave.clientHeight; if (!w) return; cv.width = w; cv.height = hh; const g = cv.getContext('2d');
    const pk = Eng.peaks[d.sid]; g.fillStyle = t.color;
    if (!pk) { g.fillStyle = '#6c747e'; g.font = '14px Barlow'; g.fillText('Dieser Sound fehlt in diesem Browser.', 12, 24); return; }
    const mid = hh / 2;
    for (let x = 0; x < w; x++) { let i = Math.floor(x / w * pk.length); if (d.reverse) i = pk.length - 1 - i; const v = pk[i] * mid * 0.92 * Math.min(1.3, d.gain == null ? 1 : d.gain); g.fillRect(x, mid - v, 1, Math.max(1, v * 2)); }
  }
  requestAnimationFrame(drawW);
  edPH = null;
}

/* ---------- Drehregler ---------- */
let knobBefore = null;
function knob(o) {
  let v = o.value;
  const el = h('div.knob', { help: o.help || 'knob' });
  const draw = () => {
    const a0 = -135, a = a0 + v * 270, r = 15, cx = 20, cy = 20;
    const pt = ang => [cx + r * Math.sin(ang * Math.PI / 180), cy - r * Math.cos(ang * Math.PI / 180)];
    const [x0, y0] = pt(a0), [x1, y1] = pt(a), [x2, y2] = pt(135);
    const large = (a - a0) > 180 ? 1 : 0;
    el.innerHTML = `<svg viewBox="0 0 40 40"><path d="M${x0} ${y0} A${r} ${r} 0 1 1 ${x2} ${y2}" fill="none" stroke="var(--surface4)" stroke-width="4" stroke-linecap="round"/>${v > 0.001 ? `<path d="M${x0} ${y0} A${r} ${r} 0 ${large} 1 ${x1} ${y1}" fill="none" stroke="var(--accent)" stroke-width="4" stroke-linecap="round"/>` : ''}<circle cx="20" cy="20" r="9" fill="var(--surface3)" stroke="var(--line)"/><line x1="20" y1="20" x2="${20 + 8 * Math.sin(a * Math.PI / 180)}" y2="${20 - 8 * Math.cos(a * Math.PI / 180)}" stroke="var(--text)" stroke-width="2" stroke-linecap="round"/></svg><div class="kv">${o.fmt ? o.fmt(v) : Math.round(v * 100)}</div><div class="kl">${o.label}</div>`;
  };
  draw();
  const q = x => { x = Math.max(0, Math.min(1, x)); return o.steps ? Math.round(x * o.steps) / o.steps : x; };
  let sy = 0, v0 = 0;
  el.addEventListener('pointerdown', e => { e.preventDefault(); sy = e.clientY; v0 = v; knobBefore = snap(); el.setPointerCapture(e.pointerId); if (o.onStart) o.onStart(); });
  el.addEventListener('pointermove', e => { if (!el.hasPointerCapture(e.pointerId)) return; const nv = q(v0 - (e.clientY - sy) / 160); if (nv !== v) { v = nv; o.onChange(v); draw(); } });
  el.addEventListener('pointerup', () => { if (o.onEnd) o.onEnd(v); });
  el.addEventListener('wheel', e => { e.preventDefault(); knobBefore = snap(); v = q(v - Math.sign(e.deltaY) * (o.steps ? 1 / o.steps : 0.04)); o.onChange(v); draw(); clearTimeout(el._wt); el._wt = setTimeout(() => o.onEnd && o.onEnd(v), 300); }, { passive: false });
  el.addEventListener('dblclick', () => { knobBefore = snap(); v = o.def != null ? o.def : 0.5; o.onChange(v); draw(); if (o.onEnd) o.onEnd(v); });
  return el;
}

/* ---------- Geräte (Instrument + Effekte) ---------- */
IC.tune = svg('M4 4h2v6.2a3 3 0 0 1 0 5.6V20H4v-4.2a3 3 0 0 1 0-5.6zm7 0h2v2.2a3 3 0 0 1 0 5.6V20h-2v-8.2a3 3 0 0 1 0-5.6zm7 0h2v10.2a3 3 0 0 1 0 5.6V20h-2v-.2a3 3 0 0 1 0-5.6z');
const tuneIcon = (size = 13) => h('span', { class: 'tuneic', html: IC.tune.replace('<svg', `<svg width="${size}" height="${size}" fill="currentColor"`), 'aria-label': 'einstellbar' });
function setInst(t, id) {
  commit(() => { t.inst = id; if (id === 'fm' && !t.synth) t.synth = clone(FM_PRESETS[FM_DEFAULT]); if (id === 'sampler' && !t.sampler) t.sampler = defaultSampler(); if (id === 'wam' && !t.wam) t.wam = { url: WAM_BASE + WAM_INSTRUMENTS[0].path, name: WAM_INSTRUMENTS[0].name, state: null }; });
  emit('instChange');
}
function renderDevices(body, t) {
  VIZ.length = 0;
  const devs = h('div.devs');
  // Instrument
  if (t.kind === 'inst') {
    const card = h('div.dev.inst', h('div.dh', h('span.ticon', { html: IC.keys }), h('b', null, 'Instrument: ' + INST[t.inst].name), INST[t.inst].editable ? tuneIcon(14) : null));
    const db = h('div.db', { style: 'flex-direction:column;gap:6px' });
    if (has('instruments')) {
      db.append(h('div.instgrid', { help: 'instSel' }, INSTRUMENTS.map(i => h('button', { class: (t.inst === i.id ? 'on ' : '') + (i.editable ? 'editable' : ''), title: i.desc, onclick: () => setInst(t, i.id) }, i.editable ? tuneIcon(11) : null, i.name))));
      db.append(h('div.legend', { help: 'editable' }, tuneIcon(11), ' = Instrument mit eigenen Reglern'));
      db.append(keyboardEl(t));
    } else db.append(h('div.ddesc', null, INST[t.inst].desc + ` Andere Instrumente wählst du ab Mission ${featMission('instruments').i + 1}.`));
    card.append(db); devs.append(card);
    if (t.inst === 'fm' && has('instruments')) { devs.append(h('span.arrow', null, '→')); devs.append(fmCard(t)); }
    if (t.inst === 'wam' && has('instruments')) { devs.append(h('span.arrow', null, '→')); devs.append(wamInstCard(t)); }
    if (t.inst === 'sampler' && has('instruments')) { devs.append(h('span.arrow', null, '→')); devs.append(samplerCard(t)); }
    if (has('instruments')) devs.append(chordCard(t));
  } else if (t.kind === 'drum') {
    const card = h('div.dev.inst', h('div.dh', h('span.ticon', { html: IC.drum }), h('b', null, 'Schlagzeug: ' + KIT[t.kit].name)));
    const db = h('div.db', { style: 'flex-direction:column;gap:6px' });
    if (has('drums')) db.append(h('div.instgrid', { help: 'kitSel', style: 'grid-template-columns:1fr 1fr' }, KITS.map(k => h('button', { class: t.kit === k.id ? 'on' : '', title: k.desc, onclick: () => { commit(() => t.kit = k.id); emit('kit'); } }, k.name))));
    else db.append(h('div.ddesc', null, KIT[t.kit].desc));
    db.append(h('div.instgrid', { style: 'grid-template-columns:repeat(4,1fr)' }, LANES.map(l => h('button', { onpointerdown: () => { Eng.init(); syncEngine(); Eng.playDrum(Eng.trackNodes[t.id].input, t.kit, l.id, Eng.now() + 0.005, 0.9, 'preview'); } }, l.name))));
    card.append(db); devs.append(card);
  } else if (t.kind === 'master') {
    devs.append(masterCard(t));
  } else {
    devs.append(h('div.dev.inst', h('div.dh', h('span.ticon', { html: IC.wave }), h('b', null, 'Audio-Spur')), h('div.db', h('div.ddesc', null, 'Auf dieser Spur liegen Sounds und Aufnahmen. Mit Effekten kannst du sie verändern, zum Beispiel mit Auto-Tune für deine Stimme. Die Tonhöhe eines einzelnen Sounds stellst du im Clip ein.'))));
  }
  // Effekte
  if (has('fx') && t.kind === 'audio') devs.append(voiceCard(t));
  if (has('fx')) {
    t.fx.forEach((fd, k) => { devs.append(h('span.arrow', null, '→')); devs.append(fxCard(t, fd, k)); });
    if (t.fx.length < 4) { devs.append(h('span.arrow', null, '→')); devs.append(h('button.fxadd', { help: 'fxAdd', onclick: e => fxMenu(e.currentTarget, t) }, '+ Effekt')); }
  } else devs.append(h('div.dev', h('div.dh', h('b', null, 'Effekte')), h('div.db', h('div.ddesc', null, `Effekte wie Hall und Echo lernst du in Mission ${featMission('fx').i + 1}.`))));
  body.append(devs);
  edPH = null;
}

/* ---------- FM-Synthesizer ---------- */
function fmCard(t) {
  if (!t.synth) t.synth = clone(FM_PRESETS[FM_DEFAULT]);
  const P2 = t.synth;
  const envCv = h('canvas', { width: 150, height: 54, class: 'envcv', help: 'fmEnv' });
  const drawEnv = () => {
    const g = envCv.getContext('2d'), W = 150, H = 54; g.clearRect(0, 0, W, H);
    const ex = (v, a, b) => a * Math.pow(b / a, v);
    const a = ex(P2.attack, 0.002, 1.5), d = ex(P2.decay, 0.05, 3), r = ex(P2.release, 0.02, 3), hold = 0.8, tot = a + d + hold + r;
    const X = s => 4 + s / tot * (W - 8), Y = v => H - 4 - v * (H - 10);
    g.strokeStyle = getComputedStyle(document.documentElement).getPropertyValue('--accent'); g.lineWidth = 2; g.beginPath();
    g.moveTo(X(0), Y(0)); g.lineTo(X(a), Y(1)); g.lineTo(X(a + d), Y(P2.sustain)); g.lineTo(X(a + d + hold), Y(P2.sustain)); g.lineTo(X(tot), Y(0)); g.stroke();
    g.fillStyle = 'rgba(255,194,61,0.12)'; g.lineTo(X(0), Y(0)); g.fill();
    g.fillStyle = '#8b939d'; g.font = '600 10px Barlow Condensed, sans-serif'; ['A', 'D', 'S', 'R'].forEach((l, i) => g.fillText(l, X([a / 2, a + d / 2, a + d + hold / 2, a + d + hold + r / 2][i]) - 3, H - 1));
  };
  const knobs = FM_PARAMS.filter(p => !Array.isArray(p[2])).map(([k, label, steps, help]) => knob({
    label, value: P2[k], def: FM_PRESETS[FM_DEFAULT][k], steps: steps || null, help,
    fmt: k === 'ratio' ? v => '×' + Eng.FM_RATIOS[Math.round(v * 8)] : null,
    onChange: v => { P2[k] = v; drawEnv(); }, onEnd: () => { lightCommit(knobBefore); emit('synthParam'); }
  }));
  const waveP = FM_PARAMS[0];
  const card = h('div.dev.fm', { 'data-ht': 'FM-Synthesizer', 'data-hd': 'Hier baust du deinen eigenen Klang. Eine unhörbare Welle (der Modulator) wackelt an der hörbaren Welle (dem Träger). Je stärker sie wackelt, desto heller und metallischer klingt es.' },
    h('div.dh', tuneIcon(14), h('b', null, 'FM-Synthesizer')),
    h('div.db', { style: 'flex-direction:column;gap:6px' },
      h('div.pgroup', { help: 'fmPreset' }, h('div.kl', null, 'Voreinstellungen'), h('div.chips', Object.keys(FM_PRESETS).map(n => h('button.chip', { onclick: () => { commit(() => t.synth = clone(FM_PRESETS[n])); emit('synthParam'); playFmDemo(t); } }, n)))),
      h('div', { style: 'display:flex;gap:10px;align-items:flex-end;flex-wrap:wrap' },
        h('div.pgroup', { help: waveP[3] }, h('div.kl', null, waveP[1]), seg(waveP[2].map((o, i) => [i, o]), P2.wave | 0, v => { const b = snap(); P2.wave = v; lightCommit(b); renderDetail(); emit('synthParam'); })),
        h('div.pgroup', h('div.kl', null, 'Lautstärke-Verlauf'), envCv)),
      h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap' }, knobs)));
  requestAnimationFrame(drawEnv);
  return card;
}
function playFmDemo(t) { Eng.init(); syncEngine(); const nd = Eng.trackNodes[t.id]; if (!nd) return; [57, 60, 64].forEach((m, i) => Eng.playNote(nd.input, 'fm', Eng.now() + 0.02 + i * 0.12, m + trackTranspose(t), 0.5, 0.8, 'preview', t.synth)); }

/* ---------- Web-Plugins (WAM) ---------- */
const inArtifact = () => !!window.claude;
function wamStatusEl(w) {
  if (!w) return h('div.ddesc', null, 'Wird beim Abspielen geladen …');
  if (w.status === 'lädt') return h('div.wamst', null, h('span.dot.load'), 'Plugin lädt …');
  if (w.status === 'bereit') return h('div.wamst', null, h('span.dot.ok'), 'Bereit');
  return h('div.wamst.err', null, h('span.dot.bad'), w.error || 'Fehler');
}
async function openWamGui(inst, title, saveState) {
  let gui = null;
  const holder = h('div.wamgui', null, 'Plugin-Fenster lädt …');
  const m = modal(title, holder, [], { wide: true, onClose: async () => { try { if (gui && inst.destroyGui) inst.destroyGui(gui); } catch (e) {} try { await saveState(await inst.audioNode.getState()); scheduleSave(); } catch (e) {} } });
  try { gui = await inst.createGui(); holder.innerHTML = ''; holder.append(gui); emit('wamGui'); }
  catch (e) { holder.textContent = 'Dieses Plugin hat kein eigenes Fenster.'; }
}
function wamPickerItems(list, onPick) {
  return list.map(p => ({ label: p.name, sub: p.desc, fn: () => onPick({ url: WAM_BASE + p.path, name: p.name }) }))
    .concat(['-', { label: 'Eigene Adresse …', sub: 'Für Profis: die Adresse einer index.js-Datei eines Web Audio Module.', fn: () => askWamUrl(onPick) }]);
}
function askWamUrl(onPick) {
  const inp = h('input', { placeholder: 'https://…/index.js', style: 'width:100%' });
  const x = modal('Web-Plugin laden', h('div.field', h('label.lbl', null, 'Adresse des Plugins (WAM 2.0)'), inp, h('div.gdesc', null, 'Nur Adressen, die mit https:// beginnen. Das Plugin wird aus dem Internet geladen.')),
    [h('button.btn.on', { onclick: () => { const u = inp.value.trim(); if (!/^https:\/\/\S+\.js$/i.test(u)) return toast('Die Adresse muss mit https:// beginnen und auf .js enden.', 'warn'); x.close(); onPick({ url: u, name: u.split('/').slice(-2, -1)[0] || 'Plugin' }); } }, 'Laden')]);
  inp.addEventListener('keydown', e => e.stopPropagation());
  setTimeout(() => inp.focus(), 30);
}
function wamNote() { return inArtifact() ? h('div.note', { style: 'max-width:300px' }, 'Hier im Link können Web-Plugins nicht geladen werden. Öffne AL-DAW als Datei AL-DAW.html in Chrome oder Edge, mit Internet.') : null; }
function wamInstCard(t) {
  const w = Eng.wamInst[t.id];
  return h('div.dev.fm', { 'data-ht': 'Web-Plugin', 'data-hd': INST.wam.desc },
    h('div.dh', tuneIcon(14), h('b', null, 'Web-Plugin: ' + (t.wam ? t.wam.name : '–'))),
    h('div.db', { style: 'flex-direction:column;gap:8px;max-width:340px' },
      h('div.ddesc', null, (WAM_INSTRUMENTS.find(p => t.wam && t.wam.url.endsWith(p.path)) || {}).desc || 'Ein Instrument aus dem Internet.'),
      wamStatusEl(w),
      h('div.row', { style: 'display:flex;gap:6px;flex-wrap:wrap' },
        h('button.btn', { help: 'wamPick', onclick: e => { const r = e.currentTarget.getBoundingClientRect(); menu(r.left, r.bottom + 4, [{ head: 'Instrument-Plugins' }].concat(wamPickerItems(WAM_INSTRUMENTS, v => { commit(() => t.wam = { url: v.url, name: v.name, state: null }); emit('wamAdd'); }))); } }, 'Anderes Plugin …'),
        h('button.btn.on', { help: 'wamOpen', disabled: !(w && w.inst), onclick: () => openWamGui(w.inst, t.wam.name, st => { t.wam.state = st; }) }, 'Plugin öffnen')),
      wamNote()));
}

/* ---------- Effekte ---------- */
function fxMenu(btn, t) {
  const r = btn.getBoundingClientRect(); const items = [];
  ['Master', 'Noten', 'Stimme', 'Raum', 'Klangfarbe', 'Lautstärke', 'Bewegung'].forEach(g => {
    const list = Object.entries(FX_DEFS).filter(([, d]) => d.group === g && (!d.onlyFor || d.onlyFor.includes(t.kind)) && (!d.notFor || !d.notFor.includes(t.kind)));
    if (!list.length) return;
    items.push({ head: g });
    list.forEach(([id, d]) => items.push({ label: d.name, sub: d.desc, locked: d.mod && !has('mod') ? 'mod' : null, fn: () => { commit(() => t.fx.push(mkFx(id, id === 'duck' ? { src: duckGuess(t) } : null))); emit('fxAdd', id); } }));
  });
  items.push({ head: 'Web-Plugins (aus dem Internet)' });
  WAM_EFFECTS.forEach(p => items.push({ label: p.name, sub: p.desc, fn: () => { commit(() => t.fx.push(mkFx('wam', { url: WAM_BASE + p.path, name: p.name, state: null }))); emit('fxAdd', 'wam'); emit('wamAdd'); } }));
  items.push({ label: 'Eigene Adresse …', sub: 'Für Profis: ein anderes Web Audio Module laden.', fn: () => askWamUrl(v => { commit(() => t.fx.push(mkFx('wam', { url: v.url, name: v.name, state: null }))); emit('wamAdd'); }) });
  if (t.kind !== 'audio' && t.kind !== 'master') items.push('-', { head: 'Auto-Tune und Stimmhöhe gibt es nur auf Audio-Spuren' });
  menu(r.left, Math.max(8, r.top - 460), items);
}
const fmtSemi = v => { const s = Math.round(v * 24 - 12); return (s > 0 ? '+' : '') + s; };
function fxCard(t, fd, k) {
  const def = FX_DEFS[fd.type];
  const locked = def.mod && !has('mod');
  if (fd.type === 'wam') return wamFxCard(t, fd, k);
  if (fd.type === 'duck') return duckCard(t, fd, k);
  if (fd.type === 'mastering') return masteringCard(t, fd, k);
  const hasViz = fd.type === 'filter' || fd.type === 'eq';
  const card = h('div.dev', { class: (fd.on ? '' : 'off ') + (hasViz ? 'wide' : ''), 'data-ht': def.name, 'data-hd': def.desc },
    h('div.dh', h('button.pow', { help: 'fxOn', class: fd.on ? 'on' : '', 'aria-label': 'Effekt an/aus', onclick: () => { commit(() => fd.on = !fd.on); emit('fxToggle'); } }), h('b', null, def.name), h('button.dx', { help: 'fxDel', 'aria-label': 'Effekt entfernen', onclick: () => commit(() => t.fx.splice(k, 1)) }, '✕')));
  const db = h('div.db');
  if (hasViz) db.append(vizCanvas(t, fd));
  const ctrls = h('div.ctrls');
  def.params.forEach(([key, label, dv, opts, steps, fmt]) => {
    if (opts) {
      ctrls.append(h('div.pgroup', h('div.kl', null, label), seg(opts.map((o, i) => [i, o]), fd.p[key] | 0, v => { const b = snap(); fd.p[key] = v; lightCommit(b); renderDetail(); emit('fxParam', { k: key, v, type: fd.type }); })));
    } else {
      ctrls.append(knob({ label, value: fd.p[key], def: dv, steps: steps || null, fmt: fmt === 'semi' ? fmtSemi : null, help: fd.type === 'transpose' ? 'transpose' : fd.type === 'voicepitch' ? 'voicepitch' : fd.type === 'autotune' ? 'autotune' : 'knob', onChange: v => { fd.p[key] = v; Eng.rebuildFx(t, P().bpm); }, onEnd: v => { lightCommit(knobBefore); emit('fxParam', { k: key, v, type: fd.type }); } }));
    }
  });
  if (fd.type === 'transpose') ctrls.append(h('div.ddesc', { style: 'max-width:150px' }, '−12, −5, +7 und +12 klingen fast immer gut. Andere Werte passen oft nicht mehr zu den Loops.'));
  if (fd.type === 'voicepitch') { const ready = t.clips.every(c => Eng.buffers[effSid(t, c.data.sid)] || !Eng.buffers[c.data.sid]); ctrls.append(h('div.ddesc', { style: 'max-width:160px' }, t.clips.length ? (ready ? 'Bereit. Die Stimme bleibt gleich schnell.' : 'Rechnet gerade …') : 'Zieh zuerst eine Aufnahme auf diese Spur.')); }
  if (fd.type === 'autotune') { const ready = t.clips.every(c => Eng.buffers[atKey(t, c.data.sid)] || !Eng.buffers[c.data.sid]); ctrls.append(h('div.ddesc', { style: 'max-width:160px' }, t.clips.length ? (ready ? 'Bereit. Spiel den Song ab und hör dir deine Stimme an.' : 'Rechnet gerade …') : 'Zieh zuerst eine Aufnahme von deiner Stimme auf diese Spur.')); }
  if (locked) ctrls.append(h('div.ddesc', null, 'Bewegungs-Effekte sind noch gesperrt.'));
  db.append(ctrls);
  card.append(db);
  return card;
}

/* ---------- Sidechain-Ducker ---------- */
const DUCK_PRESETS = {
  'Sanft': { amount: 0.35, sens: 0.5, attack: 0.25, release: 0.45 },
  'Pumpen': { amount: 0.85, sens: 0.7, attack: 0.1, release: 0.55 },
  'Kurz und knackig': { amount: 0.6, sens: 0.6, attack: 0.05, release: 0.2 }
};
const fmtMs = s => s < 1 ? Math.round(s * 1000) + ' ms' : s.toFixed(1) + ' s';
function duckGuess(t) { const o = P().tracks.filter(x => x.id !== t.id); const d = o.find(x => x.kind === 'drum') || o[0]; return d ? d.id : null; }
function duckCard(t, fd, k) {
  const others = P().tracks.filter(x => x.id !== t.id);
  const srcT = fd.p.src && trackById(fd.p.src);
  const sel = h('select.sel', { 'aria-label': 'Hört auf die Spur', style: 'width:100%', onchange: e => { const v = e.target.value || null; commit(() => fd.p.src = v); emit('fxParam', { k: 'src', v: 1, type: 'duck' }); } },
    h('option', { value: '' }, '– Spur wählen –'), others.map(x => h('option', { value: x.id, selected: fd.p.src === x.id ? 'selected' : null }, x.name)));
  const id = t.id + '|' + fd.id;
  const knobs = [
    ['amount', 'Wie stark', v => '−' + Math.round(v * 30) + ' dB', 'duckAmount'],
    ['sens', 'Empfindlich', null, 'duckSens'],
    ['attack', 'Ducken', v => fmtMs(0.0005 * Math.pow(200, v)), 'duckAttack'],
    ['release', 'Zurückkommen', v => fmtMs(0.03 * Math.pow(50, v)), 'duckRelease']
  ].map(([key, label, fmt, help]) => knob({ label, value: fd.p[key], def: FX_DEFS.duck.params.find(q => q[0] === key)[2], fmt, help,
    onChange: v => { fd.p[key] = v; Eng.rebuildFx(t, P().bpm); }, onEnd: v => { lightCommit(knobBefore); emit('fxParam', { k: key, v, type: 'duck' }); } }));
  let note = null;
  const L = Eng.duckLevel(t.id, fd.id);
  if (!srcT) note = h('div.note', { style: 'max-width:300px;border-color:var(--accent);color:var(--text)' }, 'Wähle oben die Spur, auf die der Ducker hören soll, zum Beispiel das Schlagzeug.');
  else if (L && L.blocked) note = h('div.note', { style: 'max-width:300px;border-color:var(--warn);color:var(--text)' }, `Das geht so nicht: «${srcT.name}» hört schon auf diese Spur. Zwei Spuren können sich nicht gegenseitig leiser machen.`);
  else note = h('div.ddesc', { style: 'max-width:300px' }, `Immer wenn auf «${srcT.name}» etwas spielt, wird «${t.name}» kurz leiser. Das klappt auch, wenn «${srcT.name}» stumm (M) ist.`);
  return h('div.dev.duck', { class: fd.on ? '' : 'off', 'data-ht': FX_DEFS.duck.name, 'data-hd': FX_DEFS.duck.desc },
    h('div.dh', h('button.pow', { help: 'fxOn', class: fd.on ? 'on' : '', 'aria-label': 'Effekt an/aus', onclick: () => { commit(() => fd.on = !fd.on); emit('fxToggle'); } }), h('b', null, FX_DEFS.duck.name), h('button.dx', { help: 'fxDel', 'aria-label': 'Effekt entfernen', onclick: () => commit(() => t.fx.splice(k, 1)) }, '✕')),
    h('div.db', { style: 'flex-direction:column;gap:8px' },
      h('div.pgroup', { help: 'duckSrc', style: 'width:100%' }, h('div.kl', null, 'Hört auf die Spur'), sel),
      h('div', { style: 'display:flex;gap:10px;align-items:flex-start' },
        h('div', { style: 'display:flex;gap:4px;flex-wrap:wrap;max-width:240px' }, knobs),
        h('div.pgroup', { help: 'duckMeter', style: 'align-items:center' }, h('div.kl', null, 'Leiser'), h('div.duckm', h('i', { 'data-duck': id })), h('div.kv', { 'data-duckv': id }, '0 dB'))),
      h('div.pgroup', { help: 'duckPreset' }, h('div.kl', null, 'Voreinstellungen'), h('div.chips', Object.keys(DUCK_PRESETS).map(n => h('button.chip', { onclick: () => { commit(() => Object.assign(fd.p, DUCK_PRESETS[n])); emit('fxParam', { k: 'preset', v: 1, type: 'duck' }); } }, n)))),
      note));
}
function drawDuckMeters() {
  if (!Eng.ctx) return;
  $$('[data-duck]').forEach(el => {
    const [tid, fid] = el.dataset.duck.split('|'); const L = Eng.duckLevel(tid, fid);
    const gr = L && L.connected ? Math.max(0, Math.min(30, L.gr)) : 0;
    el.style.height = (gr / 30 * 100) + '%';
    el.parentNode.classList.toggle('live', gr >= 1);
    const v = el.parentNode.parentNode.querySelector('[data-duckv]'); if (v) v.textContent = gr >= 0.5 ? '−' + Math.round(gr) + ' dB' : '0 dB';
  });
}

function wamFxCard(t, fd, k) {
  const n = Eng.trackNodes[t.id]; const x = n && n.fx.find(f => f.id === fd.id); const w = x && x.node.wam;
  return h('div.dev.fm', { class: fd.on ? '' : 'off', 'data-ht': 'Web-Plugin: ' + fd.p.name, 'data-hd': FX_DEFS.wam.desc },
    h('div.dh', h('button.pow', { help: 'fxOn', class: fd.on ? 'on' : '', 'aria-label': 'Effekt an/aus', onclick: () => { commit(() => fd.on = !fd.on); emit('fxToggle'); } }), tuneIcon(13), h('b', null, fd.p.name), h('button.dx', { help: 'fxDel', 'aria-label': 'Effekt entfernen', onclick: () => commit(() => t.fx.splice(k, 1)) }, '✕')),
    h('div.db', { style: 'flex-direction:column;gap:8px;max-width:260px' },
      h('div.ddesc', null, (WAM_EFFECTS.find(p => fd.p.url.endsWith(p.path)) || {}).desc || 'Ein Effekt aus dem Internet.'),
      wamStatusEl(w),
      h('button.btn.on', { help: 'wamOpen', disabled: !(w && w.inst), onclick: () => openWamGui(w.inst, fd.p.name, st => { fd.p.state = st; }) }, 'Plugin öffnen'),
      wamNote()));
}

/* ---------- Frequenzkurve & Spektrum ---------- */
const VIZ = [];
const VW = 320, VH = 150, FMIN = 20, FMAX = 20000;
const f2x = f => Math.log(f / FMIN) / Math.log(FMAX / FMIN) * VW;
const x2f = x => FMIN * Math.pow(FMAX / FMIN, x / VW);
const db2y = db => VH / 2 - db / 26 * (VH / 2 - 10);
const noteOf = f => { const m = Math.round(69 + 12 * Math.log2(f / 440)); return NOTE_NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1); };
const VF = new Float32Array(160).map((_, i) => FMIN * Math.pow(FMAX / FMIN, i / 159));
function vizCanvas(t, fd) {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const cv = h('canvas.viz', { width: VW * dpr, height: VH * dpr, help: fd.type === 'filter' ? 'filterViz' : 'eqViz', style: `width:${VW}px;height:${VH}px` });
  const e = { cv, t, fd, hover: null, dpr }; VIZ.push(e);
  const pos = ev => { const r = cv.getBoundingClientRect(); return [(ev.clientX - r.left) / r.width * VW, (ev.clientY - r.top) / r.height * VH]; };
  let drag = null;
  cv.addEventListener('pointerdown', ev => {
    ev.preventDefault(); Eng.init(); syncEngine(); const [x, y] = pos(ev); drag = { before: snap() }; cv.setPointerCapture(ev.pointerId);
    if (fd.type === 'eq') { const hx = [220, 1200, 4500].map(f2x); let bi = 0; hx.forEach((v, i) => { if (Math.abs(v - x) < Math.abs(hx[bi] - x)) bi = i; }); drag.band = ['low', 'mid', 'high'][bi]; }
    move(x, y);
  });
  const move = (x, y) => {
    if (fd.type === 'filter') {
      const fr = Math.max(60, Math.min(18000, x2f(x))); fd.p.freq = Math.log(fr / 60) / Math.log(300);
      fd.p.res = Math.max(0, Math.min(1, (VH * 0.72 - y) / (VH * 0.6)));
    } else { const db = (VH / 2 - y) / (VH / 2 - 10) * 26; fd.p[drag.band] = Math.max(0, Math.min(1, 0.5 + db / 30)); }
    Eng.rebuildFx(t, P().bpm);
  };
  cv.addEventListener('pointermove', ev => { const [x, y] = pos(ev); e.hover = x; if (drag) move(x, y); });
  cv.addEventListener('pointerleave', () => { e.hover = null; });
  const up = () => { if (!drag) return; const b = drag.before; drag = null; lightCommit(b); renderDetail(); emit('fxParam', { k: fd.type === 'filter' ? 'freq' : 'eq', v: fd.p.freq, type: fd.type }); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  return cv;
}
let vizLast = 0; const specBuf = new Float32Array(1024), magBuf = new Float32Array(160), phBuf = new Float32Array(160), magTmp = new Float32Array(160);
function drawVizAll(now) {
  if (!VIZ.length || now - vizLast < 33) return; vizLast = now;
  for (let i = VIZ.length - 1; i >= 0; i--) { if (!VIZ[i].cv.isConnected) { VIZ.splice(i, 1); continue; } drawViz(VIZ[i]); }
}
function drawViz(e) {
  const { cv, t, fd, dpr } = e; const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.fillStyle = '#16181b'; g.fillRect(0, 0, VW, VH);
  // Raster
  g.font = '600 10px Barlow Condensed, sans-serif';
  [[20, 250, 'Bass'], [250, 4000, 'Mitten'], [4000, 20000, 'Höhen']].forEach(([a, b, l], i) => { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.025)' : 'rgba(255,255,255,0)'; g.fillRect(f2x(a), 0, f2x(b) - f2x(a), VH); g.fillStyle = '#5d656f'; g.fillText(l, f2x(Math.sqrt(a * b)) - 12, 11); });
  [50, 100, 200, 500, 1000, 2000, 5000, 10000].forEach(f => { g.fillStyle = '#272b30'; g.fillRect(Math.round(f2x(f)), 14, 1, VH - 28); });
  g.fillStyle = '#272b30'; g.fillRect(0, Math.round(db2y(0)), VW, 1);
  [[100, '100'], [1000, '1000 Hz'], [10000, '10 000']].forEach(([f, l]) => { g.fillStyle = '#6c747e'; g.fillText(l, f2x(f) + 2, VH - 3); });
  // Spektrum (vorher grau, nachher farbig)
  const node = Eng.trackNodes[t.id] && Eng.trackNodes[t.id].fx.find(x => x.id === fd.id);
  const viz = node && node.node.viz; const ctx = Eng.ctx;
  if (viz && ctx) {
    const nyq = ctx.sampleRate / 2;
    const spec = (an, fill, stroke) => {
      an.getFloatFrequencyData(specBuf); g.beginPath(); g.moveTo(0, VH);
      for (let x = 0; x <= VW; x += 2) { const f = x2f(x); const bi = Math.min(1023, Math.max(1, Math.round(f / nyq * 1024))); const db = specBuf[bi]; const v = Math.max(0, Math.min(1, (db + 100) / 75)); g.lineTo(x, VH - 14 - v * (VH - 30)); }
      g.lineTo(VW, VH); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 1; g.stroke(); }
    };
    spec(viz.ai, null, 'rgba(200,205,212,0.35)');
    spec(viz.ao, fd.on ? 'rgba(95,212,182,0.28)' : 'rgba(150,150,150,0.15)', fd.on ? 'rgba(95,212,182,0.7)' : null);
    // Kurve
    let fr = null;
    if (fd.type === 'filter') {
      const st = viz.st; fr = st.fr;
      if (st.lfo) fr = Math.max(20, st.fr * (1 + 0.9 * st.depth * Math.sin(2 * Math.PI * st.rate * (ctx.currentTime - viz.t0))));
      viz.probe.type = st.type || 'lowpass'; viz.probe.frequency.value = fr; viz.probe.Q.value = st.q || 1;
      viz.probe.getFrequencyResponse(VF, magBuf, phBuf);
    } else {
      magBuf.fill(1); viz.nodes.forEach(n => { n.getFrequencyResponse(VF, magTmp, phBuf); for (let i = 0; i < 160; i++) magBuf[i] *= magTmp[i]; });
    }
    g.beginPath();
    for (let i = 0; i < 160; i++) { const x = f2x(VF[i]), y = Math.max(2, Math.min(VH - 2, db2y(20 * Math.log10(Math.max(1e-5, magBuf[i]))))); i ? g.lineTo(x, y) : g.moveTo(x, y); }
    g.strokeStyle = fd.on ? '#ffc23d' : '#6c747e'; g.lineWidth = 2.2; g.stroke();
    // Griffe
    const handle = (f, db, lab) => { const x = f2x(f), y = Math.max(6, Math.min(VH - 6, db2y(db))); g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.fillStyle = '#ffc23d'; g.fill(); g.strokeStyle = '#16181b'; g.lineWidth = 2; g.stroke(); if (lab) { g.fillStyle = '#e9ebee'; g.fillText(lab, Math.min(VW - 70, x + 9), Math.max(24, y - 8)); } };
    if (fd.type === 'filter') { const idx = Math.max(0, Math.min(159, Math.round(Math.log(fr / FMIN) / Math.log(FMAX / FMIN) * 159))); handle(fr, 20 * Math.log10(Math.max(1e-5, magBuf[idx])), Math.round(fr) + ' Hz · ' + noteOf(fr)); }
    else { [['low', 220], ['mid', 1200], ['high', 4500]].forEach(([k, f]) => handle(f, (fd.p[k] - 0.5) * 30)); }
  } else { g.fillStyle = '#6c747e'; g.fillText('Starte den Song, dann siehst du das Spektrum.', 10, VH / 2); }
  if (e.hover != null) { const f = x2f(e.hover); g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(e.hover, 14, 1, VH - 28); g.fillStyle = '#e9ebee'; const txt = (f < 1000 ? Math.round(f) : (f / 1000).toFixed(1) + ' k') + ' Hz ≈ ' + noteOf(f); g.fillText(txt, Math.min(VW - 80, e.hover + 4), 24); }
}

/* ---------- Klaviatur ---------- */
const KEYMAP = { a: 0, w: 1, s: 2, e: 3, d: 4, f: 5, t: 6, g: 7, z: 8, h: 9, u: 10, j: 11, k: 12, o: 13, l: 14, p: 15 };
const liveV = {};
function liveOn(t, m, id, vel = 0.85, gm) {
  Eng.init(); syncEngine(); const nd = Eng.trackNodes[t.id]; if (!nd) return;
  if (liveV[id]) liveOff(id);
  if (t.kind === 'drum') { const lane = (gm && GM_DRUMS[m]) || LANES[(m % 12) % 8].id; Eng.playDrum(nd.input, t.kit, lane, Eng.now() + 0.003, Math.min(1, vel + 0.05), 'preview'); emit('livePlay'); const rc = recTarget(t); if (rc) { rc.c.data.rows[lane][Math.round(rc.local) % rc.L] = Math.max(0.3, Math.min(1, vel)); recDirty(); } return; }
  liveV[id] = Eng.playNote(nd.input, t.inst, Eng.now() + 0.003, m + trackTranspose(t), null, vel, 'preview', instParams(t));
  if (liveV[id]) liveV[id].vel = vel;
  $$(`.kbd [data-m="${m}"]`).forEach(k => k.classList.add('down'));
  if (liveV[id]) { liveV[id].m = m; const rc = recTarget(t); if (rc) liveV[id].rec = { c: rc.c, start: rc.local, pos0: curPos(), m: m + 0 }; }
  emit('livePlay');
}
function recTarget(t) {
  if (!S.rec || !Seq.playing) return null;
  const f = S.selClip && clipById(S.selClip); if (!f || f.t !== t) return null;
  const pos = curPos(); const c = f.c; if (pos < c.start || pos >= c.start + c.len) return null;
  const L = c.data.len; return { c, L, local: ((pos - c.start) + (c.off || 0)) % L };
}
let recT = null;
function recDirty() { clearTimeout(recT); recT = setTimeout(() => { scheduleSave(); renderArrSoon(); if (edPH && edPH.redraw) edPH.redraw(); if (edPH && edPH.type === 'drum') renderDetail(); }, 120); }
function liveOff(id) { const v = liveV[id]; if (!v) return;
  if (v.rec) { const r = v.rec, d = r.c.data, G = S.rollGrid; let st = r.start, len = Math.max(0.25, curPos() - r.pos0); if (S.recQuant) { st = qz(st, G) % d.len; len = Math.max(G, qz(len, G)); } len = Math.min(len, d.len - st); if (len > 0) { if (!v.rec.undone) pushUndo(snap()); d.notes.push([+st.toFixed(4), +len.toFixed(4), v.m, +(v.vel || 0.85).toFixed(2)]); emit('recNote'); recDirty(); } }
  if (v.release) v.release(); $$(`.kbd [data-m="${v.m}"]`).forEach(k => k.classList.remove('down')); delete liveV[id]; }
function keyboardEl(t) {
  const base = (S.oct + 1) * 12; const kb = h('div.kbd', { help: 'keyboard' });
  let wi = 0; const labels = 'ASDFGHJKL';
  for (let m = base; m <= base + 16; m++) {
    if (isBlack(m)) kb.append(h('div.b', { 'data-m': m, style: { left: (wi * 23 - 9) + 'px' } }));
    else { kb.append(h('div.w', { 'data-m': m }, h('span', null, (m % 12 === 0 ? 'C' + (m / 12 - 1) + ' ' : '') + (labels[wi] || '')))); wi++; }
  }
  kb.addEventListener('pointerdown', e => { const k = e.target.closest('[data-m]'); if (!k) return; e.preventDefault(); kb.setPointerCapture(e.pointerId); liveOn(t, +k.dataset.m, 'p' + e.pointerId); });
  const off = e => liveOff('p' + e.pointerId);
  kb.addEventListener('pointerup', off); kb.addEventListener('pointercancel', off);
  const wrap = h('div', h('div', { style: 'display:flex;align-items:center;gap:6px' }, h('span.lbl', null, 'Klaviatur'), h('button.btn', { style: 'height:22px', onclick: () => { S.oct = Math.max(1, S.oct - 1); renderDetail(); } }, 'Oktave −'), h('span', { style: 'font-family:var(--f-label)' }, 'C' + S.oct), h('button.btn', { style: 'height:22px', onclick: () => { S.oct = Math.min(6, S.oct + 1); renderDetail(); } }, 'Oktave +')), kb);
  return wrap;
}

/* ---------- Abspielkopf im Editor ---------- */
function editorPlayhead(pos) {
  if (!edPH) return;
  const c = edPH.c; const f = clipById(c.id);
  let local = -1;
  if (f && Seq.playing && pos >= c.start && pos < c.start + c.len) local = ((pos - c.start) + (c.off || 0)) % edPH.len;
  if (edPH.type === 'drum') {
    const s = local < 0 ? -1 : Math.floor(local);
    if (s === edPH.last) return; edPH.last = s;
    edPH.cells.forEach(b => b.classList.toggle('play', +b.dataset.i === s));
  } else if (edPH.type === 'roll') {
    if (local < 0) edPH.ph.style.display = 'none'; else { edPH.ph.style.display = 'block'; edPH.ph.style.left = ROLL.kw + local * edPH.sw + 'px'; }
  }
}
