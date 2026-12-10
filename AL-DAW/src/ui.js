/* ================= AL-DAW Oberfläche ================= */
let HDR = 210;
const px = () => S.zoom / BL();
function render() { if (!P()) return; UNL = unlocked(); renderTop(); renderBrowser(); renderArr(); renderDetail(); renderMission(); applyLocks(); }
function applyLocks() {
  $$('[data-feat]').forEach(el => { const ok = el.dataset.feat.split('|').some(f => has(f)); el.classList.toggle('locked', !ok); el.classList.toggle('lockable', !ok); });
}

/* ---------- Toast & Modal ---------- */
function toast(msg, kind) {
  const box = $('#toast'); const el = h('div.toastm' + (kind ? '.' + kind : ''), null, msg); box.append(el);
  while (box.children.length > 3) box.firstChild.remove();
  setTimeout(() => el.remove(), kind === 'warn' ? 3800 : 2800);
}
function modal(title, body, buttons = [], opt = {}) {
  const ov = h('div.overlay'); const close = () => { ov.remove(); if (opt.onClose) opt.onClose(); };
  const m = h('div.modal', { role: 'dialog', 'aria-label': title, style: opt.wide ? 'width:min(760px,100%)' : '' },
    h('div.mh', h('h3', null, title), opt.noClose ? null : h('button.btn.ghost', { onclick: close, 'aria-label': 'Schliessen' }, '✕')),
    h('div.mb', body), buttons.length ? h('div.mf', buttons) : null);
  ov.append(m); if (!opt.noClose) ov.addEventListener('pointerdown', e => { if (e.target === ov) close(); });
  document.body.append(ov); return { close, el: m };
}
function menu(x, y, items) {
  closeMenus();
  const m = h('div.menu', { id: 'popmenu' });
  items.forEach(it => {
    if (it === '-') return m.append(h('hr'));
    if (it.head) return m.append(h('div.mhd', null, it.head));
    const b = h('button', { onclick: () => { closeMenus(); it.fn(); }, disabled: it.disabled, class: it.locked ? 'locked' : '' }, h('span', null, it.label), it.sub ? h('small', null, it.sub) : null);
    if (it.locked) b.onclick = () => { closeMenus(); lockedToast(it.locked); };
    m.append(b);
  });
  document.body.append(m);
  const r = m.getBoundingClientRect();
  m.style.left = Math.max(8, Math.min(x, innerWidth - r.width - 8)) + 'px';
  m.style.top = Math.max(8, Math.min(y, innerHeight - r.height - 8)) + 'px';
  setTimeout(() => document.addEventListener('pointerdown', closeMenuOutside, true), 0);
}
function closeMenuOutside(e) { if (!e.target.closest('#popmenu')) closeMenus(); }
function closeMenus() { const m = $('#popmenu'); if (m) m.remove(); document.removeEventListener('pointerdown', closeMenuOutside, true); }

/* ---------- Kopfleiste ---------- */
function renderTop() {
  const top = $('#top'); top.innerHTML = '';
  const logo = h('div.logo', { help: 'logo', onclick: () => showStart() }, h('div.mark', { html: logoMark() }), h('div.word', { html: 'AL<span>-</span>DAW' }), h('button.verbadge', { title: 'Version ' + ALDAW_VERSION + ' – Was ist neu?', onclick: e => { e.stopPropagation(); showChanges(); } }, verStage()));
  const name = h('input.projname', { id: 'projName', value: P().name, help: 'projname', 'aria-label': 'Projektname', onchange: e => { const v = e.target.value.trim() || 'Mein Song'; commit(() => P().name = v, { noRender: true }); if (!/^Mein (erster )?(Song|Loop-Song)$/.test(v)) emit('projName'); } });
  const hist = h('div.grp', h('button.btn.histbtn', { help: 'undo', feat: 'edit', onclick: undo, 'aria-label': 'Zurück (Rückgängig)', html: IC.undo + '<span>Zurück</span>' }), h('button.btn', { help: 'redo', feat: 'edit', onclick: redo, 'aria-label': 'Wiederholen', html: IC.redo }), name,
    h('button.btn.savebtn', { id: 'saveBtn', help: 'saveBtn', onclick: quickSave, 'aria-label': 'Speichern', html: IC.save + '<span>Speichern</span>' }), h('span.savestate', { id: 'saveState' }));
  const keyBtn = h('button.btn.keybtn', { help: 'keyBtn', feat: 'loops', onclick: e => keyMenu(e.currentTarget) }, h('span.lbl', null, 'Tonart'), keyOf(P()).name);
  const tr = h('div.grp',
    h('button.btn', { help: 'tostart', feat: 'transport', 'aria-label': 'Zum Anfang', html: IC.start, onclick: () => { const st = loopOn() ? loopRange()[0] : 0; if (Seq.playing) play(st); else { S.pos = st; updatePlayhead(true); } } }),
    h('button.btn', { id: 'playBtn', help: 'play', feat: 'transport', 'aria-label': 'Abspielen', html: Seq.playing ? IC.stop : IC.play, class: Seq.playing ? 'on' : '', onclick: togglePlay }),
    h('button.btn', { id: 'loopBtn', help: 'loopbtn', feat: 'loop', class: P().loop.on ? 'on' : '', 'aria-label': 'Schleife', html: IC.loop, onclick: toggleLoop }),
    h('button.btn', { id: 'metroBtn', help: 'metro', feat: 'tempo', class: S.metro ? 'on' : '', 'aria-label': 'Metronom', html: IC.metro, onclick: e => { S.metro = !S.metro; e.currentTarget.classList.toggle('on', S.metro); } }),
    h('button.btn.toprec', { id: 'recTop', help: 'recTop', feat: 'sounds|instruments|drums', class: (MicRec.state ? (MicRec.state.counting ? 'count ' : 'on ') : S.rec ? 'on ' : ''), 'aria-label': 'Aufnehmen', html: IC.rec, onclick: recordButton }));
  const bpmIn = h('input', { id: 'bpmIn', type: 'number', min: 50, max: 200, value: P().bpm, 'aria-label': 'Tempo in BPM', onchange: e => setBpm(+e.target.value) });
  const tAuto = P().master && P().master.auto.tempo && P().master.auto.tempo.length;
  const bpm = h('div.grp.bpm', { help: tAuto ? 'bpmAuto' : 'bpm', feat: 'tempo', class: tAuto ? 'tauto' : '' }, h('span.lbl', null, tAuto ? 'BPM ~' : 'BPM'), h('button.btn', { onclick: () => setBpm(P().bpm - 5), 'aria-label': 'Langsamer' }, '−'), bpmIn, h('button.btn', { onclick: () => setBpm(P().bpm + 5), 'aria-label': 'Schneller' }, '+'));
  const sigSel = h('select.sel', { 'aria-label': 'Taktart', onchange: e => setSig(e.target.value) }, Object.values(SIGS).map(g => h('option', { value: g.name, selected: (P().sig || '4/4') === g.name ? 'selected' : null }, g.name)));
  const sig = h('div.grp', { help: 'sig', feat: 'arrange', style: 'display:flex;align-items:center' }, h('span.lbl', null, 'Takt'), sigSel);
  const pos = h('div.grp', { help: 'position' }, h('div.pos', { id: 'posDisp' }, fmtPos(S.pos)));
  const gridSel = h('select.sel', { 'aria-label': 'Raster', onchange: e => { S.grid = e.target.value; } }, [['bar', '1 Takt'], ['half', '½ Takt'], ['beat', '1 Schlag'], ['16', '1/16']].map(([v, l]) => h('option', { value: v, selected: S.grid === v ? 'selected' : null }, l)));
  const view = h('div.grp', h('span', { help: 'grid', feat: 'edit', style: 'display:flex;align-items:center' }, h('span.lbl', null, 'Raster'), gridSel), h('span', { help: 'zoom', style: 'display:flex;gap:3px' }, h('button.btn', { 'aria-label': 'Verkleinern', html: IC.zout, onclick: () => setZoom(S.zoom / 1.3) }), h('button.btn', { 'aria-label': 'Vergrössern', html: IC.zin, onclick: () => setZoom(S.zoom * 1.3) })),
    h('button.btn', { id: 'cutBtn', help: 'cutTool', feat: 'edit', class: S.tool === 'cut' ? 'on' : '', 'aria-label': 'Schere', html: IC.cut, onclick: toggleCutTool }));
  const mm = h('div.mmeter', { help: 'master' }, h('i', { id: 'mMeter' }));
  let mBtn = null;
  if (S.mode === 'learn') {
    const m = curM(); const done = m.steps.filter(st => stepDone(m, st)).length;
    mBtn = h('button.btn.learn', { help: 'mission', onclick: () => { S.missionOpen = !S.missionOpen; applyMissionOpen(); } }, h('span.mlong', null, 'Mission '), `${S.prof.cur + 1}/${MISSIONS.length}`, h('span.mprog2', { style: 'opacity:.75;font-weight:500' }, ` · ${done}/${m.steps.length}`));
  } else mBtn = h('span.modechip.topmode', null, 'Freies Studio');
  const load = h('button.loadchip.l' + Load.level, { id: 'loadChip', help: 'loadChip', class: S.settings.perf ? 'perf' : '', 'aria-label': 'Computer-Last', onclick: togglePerf }, h('i'), h('i'), h('i'));
  const midiChip = S.midi && S.midi.names.length ? h('span.modechip.midichip', { help: 'midiChip' }, 'MIDI') : null;
  const right = h('div.grp', midiChip, load, mm, mBtn, h('button.btn', { help: 'menu', 'aria-label': 'Menü', html: IC.menu, onclick: e => openMainMenu(e.currentTarget) }), h('button.btn', { id: 'helpBtn', help: 'helpbtn', class: S.help ? 'on' : '', onclick: toggleHelp, 'aria-label': 'Hilfe' }, h('b', { style: 'font-size:16px' }, '?')));
  top.append(logo, hist, tr, bpm, sig, h('div.grp', keyBtn), pos, view, h('div.spacer'), right);
  renderSaveBtn();
}
function logoMark() { const src = LS.get('aldaw.logo', null); return src ? `<img alt="Schullogo" src="${src}">` : '<span style="font-family:var(--f-logo);font-weight:700;color:var(--accent-ink);font-size:13px">AL</span>'; }
function toggleLoop() {
  commit(() => {
    const L = P().loop; L.on = !L.on;
  });
  if (P().loop.on) { emit('loopOn'); toast('Schleife an: Die Musik läuft jetzt immer weiter.'); } else toast('Schleife aus: Der Song hört am Ende auf.');
}
function verStage() { const m = ALDAW_VERSION.match(/-(alpha|beta)/); return m ? (m[1] === 'alpha' ? 'Alpha' : 'Beta') : 'v' + ALDAW_VERSION; }
function verLabel() { const [num, stage] = ALDAW_VERSION.split('-'); return (stage ? stage[0].toUpperCase() + stage.slice(1) + ' ' : 'Version ') + num; }
function showChanges() {
  const body = h('div', { style: 'display:flex;flex-direction:column;gap:14px' });
  body.append(h('p.gdesc', { style: 'margin:0' }, 'AL-DAW ist noch in der Alpha-Phase. Das heisst: Es wird noch viel ausprobiert und verbessert.'));
  ALDAW_CHANGES.forEach((v, i) => {
    const [num, stage] = v.version.split('-');
    const box = h('div', h('div', { style: 'display:flex;align-items:baseline;gap:8px' }, h('b', { style: 'font-family:var(--f-label);font-size:19px' }, (stage ? stage[0].toUpperCase() + stage.slice(1) + ' ' : '') + num), h('span.gdesc', null, v.date.split('-').reverse().join('.')), i === 0 ? h('span.modechip', { style: 'padding:0' }, 'aktuell') : null));
    v.groups.forEach(g => box.append(h('div.lbl', { style: 'padding:6px 0 2px' }, g.title), h('ul', { style: 'margin:0;padding-left:18px;display:flex;flex-direction:column;gap:3px' }, g.items.map(it => h('li', null, it)))));
    body.append(box);
  });
  modal('Was ist neu?', body, [], { wide: true });
}
function keyMenu(btn) {
  const r = btn.getBoundingClientRect(); const cur = P().key;
  menu(r.left, r.bottom + 4, [{ head: 'Tonart des ganzen Songs' }].concat(KEYS.map(k => ({ label: k.name + (k.id === cur ? '  ✓' : ''), sub: `Grundton ${k.root} · gleiche Töne wie ${k.major}`, fn: () => setSongKey(k.id) }))).concat(['-', { head: 'Alle Noten-Clips werden mitverschoben.' }]));
}
function setSongKey(id) {
  const from = keyOf(P()), to = KEY[id]; if (from.id === to.id) return;
  let d = to.shift - from.shift; if (d > 6) d -= 12; if (d < -6) d += 12;
  commit(() => { P().tracks.forEach(t => { if (t.kind === 'inst') t.clips.forEach(c => { c.data.notes.forEach(n => n[2] += d); c.name = c.name.replace(/\((A|H|C|D|E|F|Fis|G)-Moll\)/, `(${to.name})`); }); }); P().key = id; });
  S.loopKey = null; emit('songKey'); toast(`Dein Song ist jetzt in ${to.name}. Neue Loops kommen auch in ${to.name}.`);
}
function setBpm(v) { v = Math.max(50, Math.min(200, Math.round(v || 110))); if (v === P().bpm) { $('#bpmIn').value = v; return; } commit(() => P().bpm = v, { noRender: true }); $('#bpmIn').value = v; emit('bpm'); }
function setZoom(z) { const sc = $('#arrScroll'); const center = sc ? (sc.scrollLeft + sc.clientWidth / 2 - HDR) / S.zoom : 0; S.zoom = Math.max(20, Math.min(240, z)); renderArr(); const sc2 = $('#arrScroll'); if (sc2) sc2.scrollLeft = center * S.zoom + HDR - sc2.clientWidth / 2; }
function fmtPos(s) { const B = BL(), b = Math.floor(s / B) + 1, beat = Math.floor((s % B) / BEAT()) + 1; return b + '.' + beat; }
function setSig(v) {
  if (!SIGS[v] || v === (P().sig || '4/4')) return;
  commit(() => { P().sig = v; P().bars = Math.max(P().bars, Math.ceil(songEnd() / barLenOf(v)) + 2); if (P().loop.set) { const B = barLenOf(v); P().loop.start = Math.floor(P().loop.start / B) * B; P().loop.end = Math.max(P().loop.start + B, Math.round(P().loop.end / B) * B); } });
  emit('sig'); toast(`Taktart ${v}: Ein Takt hat jetzt ${SIGS[v].n} ${SIGS[v].d === 8 ? 'Achtel' : 'Schläge'}. Deine Clips bleiben, wo sie sind. Loops in der Bibliothek haben ihre eigene Taktart.`);
}
function updateTransport() { const b = $('#playBtn'); if (b) { b.innerHTML = Seq.playing ? IC.stop : IC.play; b.classList.toggle('on', Seq.playing); } }
function openMainMenu(btn) {
  const r = btn.getBoundingClientRect();
  menu(r.right - 240, r.bottom + 4, [
    { head: 'Projekt' },
    { label: 'Neues leeres Projekt', sub: 'Ein leerer Song ohne Spuren.', fn: () => { openProject(blankProject()); toast('Neues Projekt erstellt.'); } },
    { label: 'Vorlage öffnen …', sub: 'Fertige Songs aus 6 Musikrichtungen.', fn: showTemplates },
    { label: 'Meine Songs …', sub: 'Gespeicherte Projekte öffnen oder löschen.', fn: showProjects },
    '-',
    { label: 'Song exportieren …', sub: 'Als WAV, MP3 oder in Echtzeit.', fn: () => exportMenu(r.right - 240, r.bottom + 4), locked: has('export') ? null : 'export' },
    { label: 'Liedtext und Notizen', sub: 'Unten im Bereich «Liedtext».', fn: () => { S.detailTab = 'text'; S.detailOpen = true; renderDetail(); } },
    { label: 'Speichern', sub: 'Strg + S · ' + (Save.dir ? `in den Ordner «${Save.dirName}»` : 'als Datei'), fn: quickSave },
    { label: Save.dir ? 'Anderen Speicherordner wählen …' : 'Speicherordner wählen …', sub: Save.fsOK ? 'Dann speichert AL-DAW ohne Nachfrage und alle 3 Minuten automatisch.' : 'Geht nur in Chrome oder Edge mit der Datei AL-DAW.html.', fn: chooseDir, disabled: !Save.fsOK },
    { label: 'Zwischenstände …', sub: 'Automatische Sicherungen alle 3 Minuten.', fn: showSnapshots },
    { label: 'Als .aldaw-Datei herunterladen', sub: 'Der ganze Song mit deinen eigenen Sounds in einer Datei.', fn: downloadAldaw, disabled: !canSaveFiles() },
    { label: 'Song öffnen …', sub: 'Eine .aldaw-Datei laden. Du kannst sie auch einfach ins Fenster ziehen.', fn: importProject },
    '-',
    { head: 'Einstellungen' },
    { label: S.midi && S.midi.names.length ? 'MIDI-Keyboard: ' + S.midi.names[0] : 'MIDI-Keyboard verbinden', sub: 'Ein Keyboard mit USB-Kabel anschliessen und darauf spielen.', fn: connectMidi },
    { label: 'Leistungs-Modus ' + (S.settings.perf ? 'ausschalten' : 'einschalten'), sub: 'Für langsame Computer: weniger Anzeigen, ruhigerer Ton.', fn: togglePerf },
    '-',
    { label: 'Was ist neu?', sub: verLabel() + ' · Änderungen pro Version', fn: showChanges },
    { label: 'Startbildschirm', sub: S.prof ? 'Angemeldet als ' + S.prof.name : '', fn: showStart },
    { label: 'Für Lehrpersonen …', fn: showTeacher }
  ]);
}

/* ---------- Bibliothek ---------- */
function renderBrowser() {
  const b = $('#browser'); if (!b || !P()) return; b.innerHTML = '';
  b.dataset.help = 'browser';
  const tabs = h('div.tabs',
    h('button.tab', { class: S.browserTab === 'loops' ? 'on' : '', help: 'tabLoops', feat: 'loops', onclick: () => { S.browserTab = 'loops'; renderBrowser(); applyLocks(); } }, 'Loops'),
    h('button.tab', { class: S.browserTab === 'inst' ? 'on' : '', help: 'tabInst', feat: 'drums|instruments', onclick: () => { S.browserTab = 'inst'; renderBrowser(); applyLocks(); } }, 'Instrumente'),
    h('button.tab', { class: S.browserTab === 'sounds' ? 'on' : '', help: 'tabSounds', feat: 'sounds', onclick: () => { S.browserTab = 'sounds'; renderBrowser(); applyLocks(); } }, 'Sounds'));
  const c = h('div.bcontent');
  b.append(tabs, c);
  const tabFeat = { loops: ['loops'], inst: ['drums', 'instruments'], sounds: ['sounds'] }[S.browserTab];
  if (!tabFeat.some(has)) {
    const avail = ['loops', 'inst', 'sounds'].find(t => ({ loops: ['loops'], inst: ['drums', 'instruments'], sounds: ['sounds'] })[t].some(has));
    if (avail) { S.browserTab = avail; return renderBrowser(); }
    const fm = featMission('loops');
    c.append(h('div.note', null, h('b', null, 'Die Bibliothek ist noch zu. '), `Hier findest du bald viele Loops, Instrumente und Sounds. Sie öffnet sich in Mission ${fm.i + 1}: «${fm.m.title}».`));
    return;
  }
  if (S.browserTab === 'loops') {
    c.append(h('div.chips', { help: 'genre' }, GENRES.map(g => h('button.chip', { class: S.genre === g.id ? 'on' : '', onclick: () => { S.genre = g.id; renderBrowser(); emit('genre'); } }, g.name))));
    const G = GENRE[S.genre];
    c.append(h('div.gdesc', null, `${G.desc} Tempo: ${G.bpm} BPM.`));
    const lk = S.loopKey || P().key;
    const ksel = h('select.sel', { 'aria-label': 'Tonart der Loops', style: 'flex:1;min-width:0', onchange: e => { S.loopKey = e.target.value === P().key ? null : e.target.value; renderBrowser(); emit('loopKey'); } }, KEYS.map(k => h('option', { value: k.id, selected: k.id === lk ? 'selected' : null }, k.name + (k.id === P().key ? ' (wie Song)' : ''))));
    c.append(h('div', { help: 'loopKey', style: 'display:flex;gap:6px;align-items:center' }, h('span.lbl', null, 'Tonart'), ksel));
    if (lk !== P().key) c.append(h('div.note', { style: 'border-color:var(--warn);color:var(--text)' }, `Achtung: Dein Song ist in ${keyOf(P()).name}. Loops in ${KEY[lk].name} passen nicht dazu, ausser du willst das so.`));
    c.append(h('div.chips', { help: 'cat' }, [['all', 'Alle'], ['drums', 'Schlagzeug'], ['bass', 'Bass'], ['chords', 'Akkorde'], ['melody', 'Melodie']].map(([k, n]) => h('button.chip', { class: S.cat === k ? 'on' : '', onclick: () => { S.cat = k; renderBrowser(); } }, n))));
    const list = h('div.items');
    L.filter(l => l.genre === S.genre && (S.cat === 'all' || l.cat === S.cat)).forEach(l => {
      const pv = h('button.ibtn.pv', { help: 'preview', html: S.previewId === l.id ? IC.stop : IC.play, class: S.previewId === l.id ? 'on' : '', 'aria-label': 'Vorhören', onclick: e => { e.stopPropagation(); previewLoop(l, e.currentTarget); } });
      const add = h('button.ibtn', { help: 'addBtn', html: IC.plus, 'aria-label': 'Einfügen', onclick: e => { e.stopPropagation(); quickAdd({ type: 'loop', loop: l }); } });
      const it = h('div.item', { help: 'loopItem' }, h('span.sw', { style: { background: CAT[l.cat].color } }), pv, h('div.nm', h('b', null, l.name), h('small', null, `${CAT[l.cat].name} · ${l.bars} ${l.bars === 1 ? 'Takt' : 'Takte'} · ${l.kind === 'drum' ? KIT[l.inst].name : INST[l.inst].name + ' · ' + KEY[S.loopKey || P().key].name}`)), add);
      dragSource(it, () => ({ type: 'loop', loop: l, label: l.name, color: CAT[l.cat].color }));
      list.append(it);
    });
    c.append(list);
    c.append(h('div.gdesc', null, `Alle Loops werden in ${KEY[lk].name} eingefügt (${KEY[lk].major} hat dieselben Töne). Darum passen sie auch zwischen den Musikrichtungen zusammen.`));
  } else if (S.browserTab === 'inst') {
    if (has('drums')) {
      c.append(h('div.bhead', null, 'Schlagzeuge'));
      const l1 = h('div.items');
      KITS.forEach(k => { const it = h('div.item', { help: 'kitItem' }, h('span.sw', { style: { background: CAT.drums.color } }), h('span.ticon', { html: IC.drum, style: 'margin-left:4px' }), h('div.nm', h('b', null, k.name), h('small', null, k.desc)), h('button.ibtn', { html: IC.plus, 'aria-label': 'Neue Spur', onclick: e => { e.stopPropagation(); quickAdd({ type: 'kit', kit: k.id }); } })); dragSource(it, () => ({ type: 'kit', kit: k.id, label: k.name, color: CAT.drums.color })); l1.append(it); });
      c.append(l1);
    }
    if (has('instruments')) {
      const groups = [...new Set(INSTRUMENTS.map(i => i.group))];
      groups.forEach(g => {
        c.append(h('div.bhead', null, g)); const l2 = h('div.items');
        INSTRUMENTS.filter(i => i.group === g).forEach(i => { const it = h('div.item', { help: 'instItem' }, h('span.sw', { style: { background: CAT.melody.color } }), h('span.ticon', { html: IC.keys, style: 'margin-left:4px' }), h('div.nm', h('b', null, i.name, i.editable ? h('span.tunebadge', { help: 'editable' }, tuneIcon(11), 'einstellbar') : null), h('small', null, i.desc)), h('button.ibtn', { html: IC.plus, 'aria-label': 'Neue Spur', onclick: e => { e.stopPropagation(); quickAdd({ type: 'inst', inst: i.id }); } })); dragSource(it, () => ({ type: 'inst', inst: i.id, label: i.name, color: CAT.melody.color })); l2.append(it); });
        c.append(l2);
      });
    } else c.append(h('div.note', null, `Die Instrumente lernst du in Mission ${featMission('instruments').i + 1} kennen.`));
  } else {
    const fileIn = h('input', { type: 'file', accept: 'audio/*', multiple: true, style: 'display:none', onchange: async e => { const files = [...e.target.files]; for (const f of files) { const id = await addUserSound(f.name, await f.arrayBuffer()); if (id) { emit('upload'); toast(`«${f.name}» hochgeladen.`); } } e.target.value = ''; } });
    const box = h('div.uploadbox', fileIn, h('button.btn', { help: 'upload', onclick: () => fileIn.click() }, 'Sound hochladen'), recButton());
    c.append(box);
    if (S.sounds.length) {
      c.append(h('div.bhead', null, 'Meine Sounds'));
      const l3 = h('div.items');
      S.sounds.forEach(s => l3.append(soundItem(s.id, s.name, s.dur, true)));
      c.append(l3);
    }
    c.append(h('div.bhead', null, 'Geräusche'));
    const l4 = h('div.items');
    BuiltinSounds.forEach(s => { const b = Eng.buffers[s.id]; l4.append(soundItem(s.id, s.name, b ? b.duration : 0)); });
    c.append(l4);
    c.append(h('div.gdesc', null, 'Eigene Sounds werden nur in diesem Browser gespeichert, nicht im Internet.'));
  }
}
function soundItem(id, name, dur, own) {
  const pv = h('button.ibtn.pv', { help: 'preview', html: IC.play, 'aria-label': 'Anhören', onclick: e => { e.stopPropagation(); previewSound(id, e.currentTarget); } });
  const del = own ? h('button.ibtn', { 'aria-label': 'Sound löschen', onclick: async e => { e.stopPropagation(); await IDB.del(id); S.sounds = S.sounds.filter(s => s.id !== id); renderBrowser(); toast(`«${name}» gelöscht.`); } }, '✕') : null;
  const it = h('div.item', { help: 'soundItem' }, h('span.sw', { style: { background: '#9fb4c7' } }), pv, h('div.nm', h('b', null, name), h('small', null, `${dur ? dur.toFixed(1) + ' Sekunden' : ''}${own ? ' · eigener Sound' : ''}`)), h('button.ibtn', { html: IC.plus, 'aria-label': 'Einfügen', onclick: e => { e.stopPropagation(); quickAdd({ type: 'sound', id, name }); } }), del);
  dragSource(it, () => ({ type: 'sound', id, name, label: name, color: '#9fb4c7' }));
  return it;
}
let recState = null;
function recButton() {
  const b = h('button.btn', { help: 'record', class: recState ? 'on' : '', html: IC.rec + (recState ? ' Stopp' : ' Aufnehmen'), onclick: toggleRecord });
  return b;
}
async function toggleRecord() {
  if (recState) { recState.rec.stop(); return; }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) return toast('Aufnehmen geht hier nicht. Lade stattdessen eine Datei hoch.', 'warn');
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    const rec = new MediaRecorder(stream); const chunks = [];
    rec.ondataavailable = e => chunks.push(e.data);
    rec.onstop = async () => { stream.getTracks().forEach(t => t.stop()); recState = null; renderBrowser(); const blob = new Blob(chunks, { type: rec.mimeType }); const id = await addUserSound('Aufnahme ' + new Date().toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }), await blob.arrayBuffer()); if (id) { emit('upload'); toast('Aufnahme gespeichert.'); } };
    rec.start(); recState = { rec }; renderBrowser();
    setTimeout(() => { if (recState && recState.rec === rec) rec.stop(); }, 30000);
  } catch (e) { toast('Das Mikrofon ist hier nicht erlaubt. Lade stattdessen eine Datei hoch.', 'warn'); }
}
function quickAdd(item) {
  // Einfügen ohne Ziehen: an der Abspielposition, auf ausgewählter passender Spur oder neuer Spur
  Eng.init();
  const start = Math.floor(S.pos / BL()) * BL();
  if (item.type === 'kit' || item.type === 'inst') { dropInstrument(item, null); return; }
  const kind = item.type === 'loop' ? item.loop.kind : 'audio';
  const sel = S.selTrack && trackById(S.selTrack);
  const target = sel && compatible(kind, sel) ? sel : null;
  commit(() => addClipFrom(item, target, start));
}
function dropInstrument(item, track) {
  if (item.type === 'kit') {
    if (!has('drums')) return lockedToast('drums');
    if (track && track.kind === 'drum') { commit(() => track.kit = item.kit); emit('kit'); toast(`Schlagzeug gewechselt: ${KIT[item.kit].name}`); return; }
    if (!canAddTrack()) return;
    commit(() => { const t = newTrack('drum', { kit: item.kit, name: 'Schlagzeug', color: CAT.drums.color }); S.selTrack = t.id; S.selClip = null; });
    emit('drumTrack');
  } else {
    if (!has('instruments')) return lockedToast('instruments');
    if (track && track.kind === 'inst') { commit(() => track.inst = item.inst); emit('instChange'); toast(`Instrument gewechselt: ${INST[item.inst].name}`); return; }
    if (!canAddTrack()) return;
    commit(() => { const t = newTrack('inst', { inst: item.inst }); S.selTrack = t.id; S.selClip = null; S.detailTab = 'dev'; S.detailOpen = true; });
    emit('instTrack');
  }
}

/* ---------- Ziehen aus der Bibliothek ---------- */
function dragSource(el, getItem) {
  el.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('button')) return;
    const sx = e.clientX, sy = e.clientY; let drag = null, item = null;
    const mv = ev => {
      if (!drag) {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
        if (ev.pointerType === 'touch' && Math.abs(dy) > Math.abs(dx)) { cleanup(); return; }
        item = getItem(); drag = h('div', { id: 'dragGhost', style: { background: item.color } }, item.label); document.body.append(drag);
        try { el.setPointerCapture(ev.pointerId); } catch (er) {}
      }
      drag.style.left = ev.clientX + 12 + 'px'; drag.style.top = ev.clientY + 8 + 'px';
      highlightDrop(ev.clientX, ev.clientY, item);
    };
    const up = ev => { cleanup(); if (drag) { drag.remove(); clearDropHi(); doDrop(ev.clientX, ev.clientY, item); } };
    const cleanup = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up);
  });
}
function dropTarget(x, y) {
  const el = document.elementFromPoint(x, y); if (!el) return null;
  const row = el.closest('.trow'); const dz = el.closest('.dropzone');
  const lane = $('#arrScroll');
  if (!row && !dz) return null;
  const r = lane.getBoundingClientRect();
  const step = Math.max(0, (x - r.left + lane.scrollLeft - HDR) / px());
  return { row, dz, track: row ? trackById(row.dataset.tid) : null, step, onHead: !!el.closest('.thead') };
}
const itemKind = it => it.type === 'loop' ? it.loop.kind : it.type === 'sound' ? 'audio' : it.type === 'kit' ? 'drum' : 'inst';
function highlightDrop(x, y, item) {
  clearDropHi(); const t = dropTarget(x, y); if (!t) return;
  if (t.row) t.row.classList.add(compatible(itemKind(item), t.track) ? 'hot' : 'bad');
  if (t.dz) t.dz.classList.add('hot');
}
function clearDropHi() { $$('.hot,.bad').forEach(e => e.classList.remove('hot', 'bad')); }
function doDrop(x, y, item) {
  const t = dropTarget(x, y); if (!t) return;
  Eng.init();
  if (item.type === 'kit' || item.type === 'inst') { dropInstrument(item, t.track); return; }
  const kind = itemKind(item);
  if (t.track && !compatible(kind, t.track)) {
    const names = { drum: 'Schlagzeug-Spur', inst: 'Instrument-Spur', audio: 'Audio-Spur' };
    toast(`Das passt nicht: Das ist eine ${names[t.track.kind]}. Zieh es auf eine ${names[kind]} oder unter die letzte Spur.`, 'warn'); return;
  }
  const snapS = gridSteps();
  const start = t.onHead ? 0 : Math.floor(t.step / snapS) * snapS;
  commit(() => addClipFrom(item, t.track, start));
}

/* ---------- Arrangement ---------- */
function renderArr() {
  const sc = $('#arrScroll'); const keepL = sc.scrollLeft, keepT = sc.scrollTop;
  const inner = $('#arrInner'); inner.innerHTML = '';
  const p = P(), W = p.bars * S.zoom;
  inner.style.width = HDR + W + 'px';
  // Kopf: Ecke + Lineal + Abschnitte
  const ruler = h('div.ruler', { help: 'ruler', style: { width: W + 'px' } });
  for (let b = 0; b < p.bars; b++) { if (S.zoom < 30 && b % 2) continue; ruler.append(h('div.bar', { class: b % 4 === 0 ? 'b4' : '', style: { left: b * S.zoom + 'px' } }, b + 1)); }
  const [lrs, lre] = loopRange(); const lb = h('div.loopbrace', { class: p.loop.on ? 'on' : '', style: { left: lrs * px() + 'px', width: (lre - lrs) * px() + 'px' } });
  ruler.append(lb);
  ruler.addEventListener('pointerdown', rulerDown);
  const secs = h('div.secs', { help: 'sections', feat: 'arrange', style: { width: W + 'px' } });
  p.sections.forEach(s => secs.append(sectionEl(s)));
  const corner = h('div.corner',
    h('div.c1', h('span.lbl', null, 'Spuren'), h('span', { style: 'margin-left:auto;color:var(--faint);font-size:12px' }, `${p.tracks.length}/${S.settings.maxTracks}`)),
    h('div.c2', h('span.lbl', null, 'Abschnitte'), h('button.btn', { help: 'addSection', feat: 'arrange', style: 'height:20px;min-width:0;padding:0 6px;margin-left:auto;font-size:12px', onclick: addSection }, '+ Abschnitt')));
  inner.append(h('div.rhead', corner, h('div.rulers', ruler, secs)));
  // Spuren
  const anySolo = p.tracks.some(t => t.solo);
  p.tracks.forEach(t => {
    const audible = !t.mute && (!anySolo || t.solo);
    const row = h('div.trow', { 'data-tid': t.id, class: (S.selTrack === t.id ? 'sel ' : '') + (audible ? '' : 'muted') });
    row.append(trackHead(t), trackLane(t, W));
    inner.append(row);
    if (t.autoOpen && has('arrange')) inner.append(autoRow(t, W));
  });
  // Ablagezone
  const dzText = has('addtrack') ? 'Hierhin ziehen für eine neue Spur' : 'Neue Spuren kommen in Mission 4';
  inner.append(h('div.dropzone', { help: 'dropzone' }, h('div.dzh', null, dzText), h('div.dzl', { style: { width: W + 'px', backgroundImage: gridBg() } })));
  if (p.tracks.length && has('mixer')) { inner.append(masterRow(p.master, W)); if (p.master.autoOpen) inner.append(autoRow(p.master, W)); }
  if (p.tracks.length) inner.append(h('button.btn.addbars', { help: 'addBars', feat: 'arrange', onclick: () => commit(() => P().bars = Math.min(128, P().bars + 8)) }, '+ 8 Takte'));
  if (!p.tracks.length) inner.append(h('div.emptyhint', { html: has('loops') ? '<b>Dein Song ist noch leer.</b><br>Zieh links aus der Bibliothek eine Loop hierher, zum Beispiel ein Schlagzeug.' : '<b>Dieses Projekt ist leer.</b><br>Öffne im Menü ☰ eine Vorlage.' }));
  inner.append(h('div', { id: 'playhead', style: { left: HDR + curPos() * px() + 'px' } }));
  sc.scrollLeft = keepL; sc.scrollTop = keepT;
  requestAnimationFrame(drawClipCanvases);
  applyLocks();
}
const rowH = () => parseInt(getComputedStyle(document.documentElement).getPropertyValue('--row')) + 1;
function gridBg() {
  const z = S.zoom, beat = z / (BL() / BEAT());
  return `repeating-linear-gradient(90deg, var(--grid-bar) 0 1px, transparent 1px ${z * 4}px), repeating-linear-gradient(90deg, var(--grid) 0 1px, transparent 1px ${z}px)` + (beat >= 14 ? `, repeating-linear-gradient(90deg, rgba(255,255,255,0.025) 0 1px, transparent 1px ${beat}px)` : '');
}
function trackHead(t) {
  const icon = t.kind === 'drum' ? IC.drum : t.kind === 'inst' ? IC.keys : IC.wave;
  const sub = t.kind === 'drum' ? KIT[t.kit].name : t.kind === 'inst' ? INST[t.inst].name : 'Audio';
  const nameEl = h('div.tname', { help: 'trackName', title: sub, ondblclick: e => { e.stopPropagation(); if (!has('arrange')) return lockedToast('arrange'); renameTrack(t, nameEl); } }, t.name);
  const vol = h('input.vol', { type: 'range', min: 0, max: 1, step: 0.01, value: t.vol, 'aria-label': 'Lautstärke ' + t.name, help: 'vol', feat: 'mixer' });
  let before = null;
  vol.addEventListener('pointerdown', () => before = snap());
  vol.addEventListener('input', e => { t.vol = +e.target.value; Eng.applyMix(P().tracks, P().master); });
  vol.addEventListener('change', () => { if (before) pushUndo(before); before = null; scheduleSave(); emit('vol'); });
  const panK = miniKnob(t);
  const head = h('div.thead', { onpointerdown: e => { if (e.target.closest('button,input')) return; selectTrack(t.id); } },
    h('div.tc', { style: { background: t.color } }),
    h('div.t1', h('span.ticon', { help: 'trackIcon', html: icon }), nameEl),
    h('div.tbtns',
      h('button.ms.mute', { help: 'mute', feat: 'mixer', class: t.mute ? 'on' : '', onclick: () => { commit(() => t.mute = !t.mute); emit('mute'); } }, 'M'),
      h('button.ms.solo', { help: 'solo', feat: 'mixer', class: t.solo ? 'on' : '', onclick: () => { commit(() => t.solo = !t.solo); emit('solo'); } }, 'S'),
      h('button.ms.abtn', { help: 'autoBtn', feat: 'arrange', class: (t.autoOpen ? 'on ' : '') + (Object.keys(t.auto || {}).length ? 'has' : ''), onclick: () => toggleAuto(t) }, 'A'),
      h('button.tdel', { help: 'trackDel', feat: 'addtrack', 'aria-label': 'Spur löschen', onclick: () => deleteTrack(t.id) }, '✕')),
    h('div.t2', vol, panK, h('div.tmeter', { help: 'meter' }, h('i', { 'data-meter': t.id }))));
  return head;
}
function miniKnob(t) {
  const k = h('div', { help: 'pan', feat: 'mixer', style: 'width:26px;height:26px;flex:none;touch-action:none;cursor:ns-resize', 'aria-label': 'Panorama' });
  const draw = () => { const a = t.pan * 135; k.innerHTML = `<svg viewBox="0 0 26 26" width="26" height="26"><circle cx="13" cy="13" r="10" fill="var(--surface4)" stroke="var(--line)"/><line x1="13" y1="13" x2="${13 + 8 * Math.sin(a * Math.PI / 180)}" y2="${13 - 8 * Math.cos(a * Math.PI / 180)}" stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round"/><text x="13" y="25.5" font-size="6" text-anchor="middle" fill="var(--faint)" font-family="Barlow Condensed">${t.pan < -0.05 ? 'L' : t.pan > 0.05 ? 'R' : 'P'}</text></svg>`; };
  draw();
  let sy = 0, v0 = 0, before = null;
  k.addEventListener('pointerdown', e => { e.stopPropagation(); sy = e.clientY; v0 = t.pan; before = snap(); k.setPointerCapture(e.pointerId); });
  k.addEventListener('pointermove', e => { if (!k.hasPointerCapture(e.pointerId)) return; t.pan = Math.max(-1, Math.min(1, v0 - (e.clientY - sy) / 70)); if (Math.abs(t.pan) < 0.06) t.pan = 0; Eng.applyMix(P().tracks, P().master); draw(); });
  k.addEventListener('pointerup', e => { if (before && snap() !== before) { pushUndo(before); scheduleSave(); emit('pan'); } before = null; });
  k.addEventListener('dblclick', () => { t.pan = 0; Eng.applyMix(P().tracks, P().master); draw(); scheduleSave(); });
  return k;
}
function renameTrack(t, el) {
  const inp = h('input.tname', { value: t.name, maxlength: 24 });
  el.replaceWith(inp); inp.focus(); inp.select();
  const done = ok => { const v = inp.value.trim(); if (ok && v && v !== t.name) { commit(() => t.name = v); emit('rename'); } else renderArr(); };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') inp.blur(); if (e.key === 'Escape') { inp.value = t.name; inp.blur(); } });
  inp.addEventListener('blur', () => done(true));
}
function renameClip(sel) {
  const inp = h('input', { value: sel.c.name, maxlength: 30, style: 'width:100%' });
  const m = modal('Clip umbenennen', h('div.field', h('label', null, 'Name'), inp), [h('button.btn.on', { onclick: () => { const v = inp.value.trim(); if (v) commit(() => sel.c.name = v); m.close(); } }, 'Speichern')]);
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { const v = inp.value.trim(); if (v) commit(() => sel.c.name = v); m.close(); } });
  setTimeout(() => { inp.focus(); inp.select(); }, 30);
}
function selectTrack(id) {
  if (S.selTrack === id && !S.selClip) return;
  S.selTrack = id; S.selClip = null;
  const t = trackById(id);
  if (t && (has('fx') || has('instruments') || has('drums'))) { S.detailTab = 'dev'; S.detailOpen = true; }
  renderArr(); renderDetail();
}
let laneClick = null;
function trackLane(t, W) {
  const lane = h('div.lane', { help: 'lane', style: { width: W + 'px', backgroundImage: gridBg() } });
  lane.addEventListener('pointerdown', e => {
    if (e.target !== lane) return;
    const r = lane.getBoundingClientRect(); const step = (e.clientX - r.left) / px();
    const now = performance.now(), lc = laneClick;
    laneClick = { t: now, id: t.id, x: e.clientX };
    if (lc && lc.id === t.id && now - lc.t < 400 && Math.abs(lc.x - e.clientX) < 8) { laneClick = null; const g = Math.max(BEAT(), gridSteps()); createEmptyClip(t, Math.floor(step / g) * g); return; }
    if (S.selTrack !== t.id || S.selClip) { S.selTrack = t.id; S.selClip = null; renderArr(); renderDetail(); }
  });
  t.clips.forEach(c => lane.append(clipEl(c, t)));
  return lane;
}
function clipEl(c, t) {
  const col = c.color || t.color;
  const el = h('div.clip', { help: 'clip', 'data-cid': c.id, class: S.selClip === c.id ? 'sel' : '', style: { left: c.start * px() + 'px', width: Math.max(4, c.len * px() - 1) + 'px', background: col } },
    h('div.ct', null, c.name + (t.kind === 'audio' && !Eng.buffers[c.data.sid] && Eng.ctx ? ' (fehlt)' : '') + (c.data.takes && c.data.takes.length > 1 ? ` · Versuch ${c.data.takes.indexOf(c.data.sid) + 1}/${c.data.takes.length}` : '')), h('canvas'), h('div.rz'),
    h('div.fi', { help: 'fadeIn', style: { left: (c.fadeIn || 0) * px() + 'px' } }), h('div.fo', { help: 'fadeOut', style: { right: (c.fadeOut || 0) * px() + 'px' } }));
  el.addEventListener('pointerdown', e => clipDown(e, c, t, el));
  el.addEventListener('dblclick', e => { e.stopPropagation(); S.selClip = c.id; S.selTrack = t.id; openEditor(); });
  return el;
}
function drawClipCanvases() {
  $$('#arrInner .clip').forEach(el => {
    const f = clipById(el.dataset.cid); if (!f) return;
    const cv = el.querySelector('canvas'); const w = cv.clientWidth, hgt = cv.clientHeight; if (!w || !hgt) return;
    cv.width = w; cv.height = hgt; const g = cv.getContext('2d'); g.fillStyle = 'rgba(0,0,0,0.55)';
    const { c, t } = f, sp = px(), off = c.off || 0;
    if (t.kind === 'audio') {
      const pk = Eng.peaks[c.data.sid]; const b = Eng.buffers[c.data.sid]; if (!pk || !b) return;
      const rate = Math.pow(2, (c.data.pitch || 0) / 12); const durSteps = b.duration / rate / spb();
      const mid = hgt / 2;
      for (let x = 0; x < w; x++) {
        let s = x / sp + off; if (c.data.loop) s = s % durSteps; else if (s >= durSteps) break;
        let i = Math.floor(s / durSteps * pk.length); if (c.data.reverse) i = pk.length - 1 - i;
        const v = pk[i] * mid * 0.9 * (c.data.gain == null ? 1 : Math.min(1.2, c.data.gain)); g.fillRect(x, mid - v, 1, v * 2 || 1);
      }
    } else if (t.kind === 'drum') {
      const L = c.data.len, lanes = LANES.map(l => l.id).filter(id => c.data.rows[id] && c.data.rows[id].some(v => v > 0));
      const rh = Math.min(6, (hgt - 4) / Math.max(1, lanes.length));
      for (let s = 0; s < c.len; s++) { const local = (s + off) % L; lanes.forEach((id, k) => { const v = c.data.rows[id][local]; if (v > 0) g.fillRect(s * sp + 1, 2 + k * rh, Math.max(1.5, sp - 1.5), Math.max(1.5, rh - 1)); }); }
    } else {
      const ns = c.data.notes; if (!ns.length) return; const L = c.data.len;
      let lo = Infinity, hi = -Infinity; ns.forEach(n => { lo = Math.min(lo, n[2]); hi = Math.max(hi, n[2]); }); const span = Math.max(8, hi - lo + 1);
      const nh = Math.max(1.5, (hgt - 4) / span);
      for (let rep = -Math.ceil(off / L); rep * L - off < c.len; rep++) ns.forEach(n => { const s = rep * L + n[0] - off; if (s + n[1] <= 0 || s >= c.len) return; const x = Math.max(0, s) * sp; const wd = Math.min(n[1] - Math.max(0, -s), c.len - Math.max(0, s)) * sp; g.fillRect(x, hgt - 2 - (n[2] - lo + 1) * nh, Math.max(1.5, wd - 1), Math.max(1.5, nh - 0.5)); });
    }
    drawFades(g, c, w, hgt, sp);
  });
}
function drawFades(g, c, w, hgt, sp) {
  const fi = (c.fadeIn || 0) * sp, fo = (c.fadeOut || 0) * sp, top = 0;
  g.fillStyle = 'rgba(0,0,0,0.38)'; g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 1.5;
  if (fi > 0) { g.beginPath(); g.moveTo(0, -top); g.lineTo(fi, -top); g.lineTo(0, hgt); g.closePath(); g.fill(); g.beginPath(); g.moveTo(0, hgt); g.lineTo(fi, -top); g.stroke(); }
  if (fo > 0) { g.beginPath(); g.moveTo(w, -top); g.lineTo(w - fo, -top); g.lineTo(w, hgt); g.closePath(); g.fill(); g.beginPath(); g.moveTo(w, hgt); g.lineTo(w - fo, -top); g.stroke(); }
}
function clipDown(e, c, t, el) {
  if (e.button === 2) return;
  e.stopPropagation();
  if (!has('edit')) { lockedToast('edit'); return; }
  if (e.target.classList.contains('fi') || e.target.classList.contains('fo')) return fadeDrag(e, c, e.target.classList.contains('fi') ? 'in' : 'out', el);
  if (S.tool === 'cut') { const r = el.getBoundingClientRect(), g = gridSteps(); let at = Math.round((c.start + (e.clientX - r.left) / px()) / g) * g; if (at <= c.start || at >= c.start + c.len) at = Math.round(c.start + (e.clientX - r.left) / px()); splitClip(c.id, at); return; }
  const rz = e.target.classList.contains('rz');
  const sx = e.clientX, sy = e.clientY, o = { start: c.start, len: c.len }; let moved = false, target = t;
  const before = snap(); const g = gridSteps();
  el.setPointerCapture(e.pointerId);
  const mv = ev => {
    const dx = (ev.clientX - sx) / px();
    if (!moved && Math.abs(ev.clientX - sx) < 5 && Math.abs(ev.clientY - sy) < 5) return;
    moved = true; el.style.cursor = rz ? 'ew-resize' : 'grabbing';
    if (rz) { c.len = Math.max(g, Math.round((o.len + dx) / g) * g); if (c.len < 1) c.len = 1; el.style.width = c.len * px() - 1 + 'px'; }
    else {
      c.start = Math.max(0, Math.round((o.start + dx) / g) * g); el.style.left = c.start * px() + 'px';
      const under = document.elementFromPoint(ev.clientX, ev.clientY); const row = under && under.closest('.trow');
      if (row) { const nt = trackById(row.dataset.tid); if (nt && nt !== target && compatible(t.kind, nt)) { target = nt; row.querySelector('.lane').append(el); } }
    }
  };
  const up = () => {
    el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up);
    if (!moved) { const was = S.selClip === c.id; S.selClip = c.id; S.selTrack = t.id; S.detailTab = 'clip'; if (has(clipFeat(t))) S.detailOpen = true; if (!was) emit('select'); renderArr(); renderDetail(); return; }
    if (target !== t) { t.clips = t.clips.filter(x => x !== c); target.clips.push(c); }
    resolveOverlap(target, c);
    P().bars = Math.max(P().bars, Math.ceil((c.start + c.len) / BL()) + 2);
    if (c.fadeIn > c.len) c.fadeIn = c.len; if ((c.fadeIn || 0) + (c.fadeOut || 0) > c.len) c.fadeOut = Math.max(0, c.len - (c.fadeIn || 0));
    pushUndo(before); S.selClip = c.id; S.selTrack = target.id; after();
    emit(rz ? 'resize' : 'move'); if (!rz && !S.selClip) emit('select');
  };
  el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
}
function rulerDown(e) {
  if (!has('transport')) return lockedToast('transport');
  const ruler = e.currentTarget; const r = ruler.getBoundingClientRect();
  const toStep = x => Math.max(0, Math.min(P().bars * BL(), (x - r.left) / px()));
  const s0 = toStep(e.clientX); let dragging = false; const before = snap();
  ruler.setPointerCapture(e.pointerId);
  const g = Math.max(BEAT(), gridSteps());
  const mv = ev => {
    if (!has('arrange')) return;
    if (!dragging && Math.abs(ev.clientX - e.clientX) < 8) return;
    dragging = true;
    const s1 = toStep(ev.clientX); let a = Math.floor(Math.min(s0, s1) / g) * g, b = Math.ceil(Math.max(s0, s1) / g) * g; if (b - a < g) b = a + g;
    P().loop.start = a; P().loop.end = b; P().loop.on = true; P().loop.set = true;
    const lb = $('.loopbrace'); lb.classList.add('on'); lb.style.left = a * px() + 'px'; lb.style.width = (b - a) * px() + 'px';
    $('#loopBtn') && $('#loopBtn').classList.add('on');
  };
  const up = () => {
    ruler.removeEventListener('pointermove', mv); ruler.removeEventListener('pointerup', up);
    if (dragging) { pushUndo(before); after(); emit('loopRegion'); return; }
    const st = Math.floor(s0 / BEAT()) * BEAT(); S.pos = st; if (Seq.playing) play(st); else updatePlayhead(true); emit('seek');
  };
  ruler.addEventListener('pointermove', mv); ruler.addEventListener('pointerup', up);
}
const SEC_NAMES = ['Intro', 'Strophe', 'Refrain', 'Bridge', 'Break', 'Outro'];
function sectionEl(s) {
  const el = h('div.sec', { style: { left: s.start * px() + 'px', width: s.len * px() - 2 + 'px', background: SECTION_COLORS[s.name] || '#9fb4c7' } }, h('span', null, s.name), h('button.x', { 'aria-label': 'Abschnitt löschen', onpointerdown: e => e.stopPropagation(), onclick: e => { e.stopPropagation(); commit(() => P().sections = P().sections.filter(x => x !== s)); } }, '✕'), h('div.rz'));
  el.addEventListener('pointerdown', e => {
    if (!has('arrange')) return;
    e.stopPropagation();
    const rz = e.target.classList.contains('rz'); const sx = e.clientX; const o = { start: s.start, len: s.len }; let moved = false; const before = snap();
    el.setPointerCapture(e.pointerId);
    const mv = ev => { const B = BL(), d = Math.round((ev.clientX - sx) / px() / B) * B; if (!moved && Math.abs(ev.clientX - sx) < 5) return; moved = true; if (rz) { s.len = Math.max(B, o.len + d); el.style.width = s.len * px() - 2 + 'px'; } else { s.start = Math.max(0, o.start + d); el.style.left = s.start * px() + 'px'; } };
    const up = () => { el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); if (!moved) { const i = SEC_NAMES.indexOf(s.name); s.name = SEC_NAMES[(i + 1) % SEC_NAMES.length]; } pushUndo(before); after(); emit('section'); };
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up);
  });
  return el;
}
function addSection() {
  if (!has('arrange')) return lockedToast('arrange');
  commit(() => {
    const secs = P().sections; let start = Math.floor(S.pos / BL()) * BL();
    const last = secs.reduce((m, s) => Math.max(m, s.start + s.len), 0);
    if (secs.some(s => start >= s.start && start < s.start + s.len)) start = last;
    const used = secs.map(s => s.name); const name = SEC_NAMES.find(n => !used.includes(n)) || 'Refrain';
    secs.push({ id: uid(), start, len: 4 * BL(), name });
  });
  emit('section');
}

/* ---------- Abspielkopf & Pegel (Animation) ---------- */
let lastFollow = 0;
function updatePlayhead(force) {
  const ph = $('#playhead'); const pos = curPos();
  if (ph) ph.style.left = HDR + pos * px() + 'px';
  const pd = $('#posDisp'); if (pd) pd.textContent = fmtPos(pos);
  if (Seq.playing) {
    const sc = $('#arrScroll'); const x = HDR + pos * px();
    if (sc && (x > sc.scrollLeft + sc.clientWidth - 40 || x < sc.scrollLeft + HDR) && performance.now() - lastFollow > 400) { sc.scrollLeft = x - HDR - 40; lastFollow = performance.now(); }
  }
  editorPlayhead(pos);
}
let frameN = 0;
function frame() {
  frameN++; loadTick();
  const lite = S.settings.perf && frameN % 3;
  if (S.detailOpen && S.detailTab === 'dev' && !lite) { if (!S.settings.perf) drawVizAll(performance.now()); drawDuckMeters(); drawMasterGR(); }
  if (P() && (Seq.playing || S.previewId)) {
    updatePlayhead();
  }
  if (Eng.ctx && !(S.settings.perf && frameN % 2)) {
    const mm = $('#mMeter'); if (mm) mm.style.height = Math.min(100, Eng.masterLevel() * 110) + '%';
    if (P()) $$('[data-meter]').forEach(i => { i.style.height = Math.min(100, Eng.trackLevel(i.dataset.meter) * 120) + '%'; });
  }
  requestAnimationFrame(frame);
}

/* ---------- Lernpfad-Panel ---------- */
function applyMissionOpen() { const m = $('#mission'); if (m) m.classList.toggle('closed', !S.missionOpen || S.mode !== 'learn'); }
function renderMission() {
  const box = $('#mission'); if (!box) return; box.innerHTML = '';
  applyMissionOpen();
  if (S.mode !== 'learn' || !S.prof) return;
  box.dataset.help = 'missionPanel';
  if (S.missionView === 'map') {
    box.append(h('div.mhead', h('div.k', h('span', null, 'Lernpfad'), h('button.btn.ghost', { onclick: () => { S.missionView = 'cur'; renderMission(); } }, 'Zurück')), h('h2', null, 'Alle Missionen'), h('p', null, `${Object.keys(S.prof.done).length} von ${MISSIONS.length} geschafft`)));
    const map = h('div.mmap');
    MISSIONS.forEach((m, i) => map.append(h('button.mrow', { class: (S.prof.done[m.id] ? 'done ' : '') + (i === S.prof.cur ? 'cur' : ''), disabled: i > S.prof.max, onclick: () => { enterMission(i); } }, h('span.n', { html: S.prof.done[m.id] ? IC.check.replace('<svg', '<svg width="14" height="14" fill="currentColor"') : (i > S.prof.max ? IC.lock.replace('<svg', '<svg width="12" height="12" fill="currentColor"') : String(i + 1)) }), h('span', null, m.title))));
    box.append(map);
    return;
  }
  const m = curM(); const done = m.steps.filter(st => stepDone(m, st)).length;
  box.append(h('div.mhead', h('div.k', h('button.btn.ghost.mnav', { help: 'missionPrev', disabled: S.prof.cur === 0, onclick: () => enterMission(S.prof.cur - 1), 'aria-label': 'Vorherige Mission' }, '‹'), h('span', null, `Mission ${S.prof.cur + 1} von ${MISSIONS.length}`), h('button.btn.ghost.mnav', { help: 'missionNext', disabled: S.prof.cur >= S.prof.max, onclick: () => enterMission(S.prof.cur + 1), 'aria-label': 'Nächste Mission' }, '›'), h('span.spacer'), h('button.btn.ghost', { help: 'missionMap', onclick: () => { S.missionView = 'map'; renderMission(); } }, 'Alle')), h('h2', null, m.title), h('p', null, m.intro), h('div.mprog', h('i', { style: { width: (done / m.steps.length * 100) + '%' } }))));
  const list = h('div.msteps');
  if (S.prof.done[m.id]) {
    const next = MISSIONS[S.prof.cur + 1];
    const card = h('div.mdone', h('h3', null, 'Mission geschafft!'));
    if (next) { card.append(h('div', null, 'In der nächsten Mission lernst du:'), h('ul', null, next.unlock.map(f => h('li', null, FEATURE_NAMES[f]))), h('button.btn', { onclick: () => enterMission(S.prof.cur + 1) }, `Weiter zu Mission ${S.prof.cur + 2}`)); }
    else card.append(h('div', null, 'Du hast den ganzen Lernpfad geschafft. Das Freie Studio ist jetzt offen.'), h('div', { style: 'height:8px' }), h('button.btn', { onclick: () => switchMode('free') }, 'Zum Freien Studio'));
    list.append(card);
  }
  let curSet = false;
  m.steps.forEach(st => {
    const d = stepDone(m, st); const isCur = !d && !curSet; if (isCur) curSet = true;
    const key = m.id + st.id; const cnt = stepCount(m, st);
    const hintEl = S.hintOpen[key] ? h('div.hint', null, st.hint) : null;
    list.append(h('div.step', { class: (d ? 'done ' : '') + (isCur ? 'cur' : '') },
      h('div.ck', { html: d ? IC.check.replace('<svg', '<svg width="13" height="13" fill="currentColor"') : '' }),
      h('div', h('div.tx', null, st.text, st.n > 1 && !d ? ` (${cnt}/${st.n})` : ''), st.optional ? h('div.opt', null, 'Freiwillig') : null,
        d ? null : h('button.hintb', { help: 'missionHint', onclick: () => { S.hintOpen[key] = !S.hintOpen[key]; renderMission(); } }, S.hintOpen[key] ? 'Tipp ausblenden' : 'Tipp anzeigen'), hintEl)));
  });
  box.append(list);
  box.append(h('div.mfoot', h('button.btn', { onclick: () => { S.missionOpen = false; applyMissionOpen(); } }, 'Ausblenden'), h('span.spacer'), S.prof.free ? h('button.btn', { onclick: () => switchMode('free') }, 'Freies Studio') : null));
}
function switchMode(mode) { S.mode = mode; if (S.prof) { S.prof.lastMode = mode; saveProfile(); } UNL = unlocked(); S.missionOpen = mode === 'learn'; render(); }

/* ---------- Hilfe-Modus ---------- */
let helpEl = null, lastPointer = 'mouse', helpCount = 0;
function toggleHelp() { S.help = !S.help; document.body.classList.toggle('helpmode', S.help); $('#helpBtn') && $('#helpBtn').classList.toggle('on', S.help); hideTip(); if (S.help) toast('Hilfe ist an: Fahre mit der Maus über einen Knopf. Klicke nochmals auf ?, um sie auszuschalten.'); }
function helpFor(el) {
  const k = el.dataset.help; let d = HELP[k];
  if (el.dataset.ht) d = [el.dataset.ht, el.dataset.hd || ''];
  if (!d) return null;
  let [t, txt] = d;
  if (el.classList.contains('locked') || el.closest('.locked')) { const f = (el.dataset.feat || (el.closest('[data-feat]') || {}).dataset?.feat || '').split('|')[0]; const fm = featMission(f); if (fm) txt += ` Gesperrt: Das lernst du in Mission ${fm.i + 1}.`; }
  return [t, txt];
}
function showTip(el, x, y) {
  const d = helpFor(el); if (!d) return hideTip();
  if (helpEl !== el) { if (helpEl) helpEl.classList.remove('helpon'); helpEl = el; el.classList.add('helpon'); if (el.id !== 'helpBtn') emit('helpHover'); }
  let tip = $('#helpTip'); if (!tip) { tip = h('div', { id: 'helpTip', role: 'tooltip' }); document.body.append(tip); }
  tip.innerHTML = ''; tip.append(h('b', null, d[0]), d[1]);
  const r = tip.getBoundingClientRect();
  let lx = x + 16, ly = y + 18; if (lx + r.width > innerWidth - 8) lx = x - r.width - 12; if (ly + r.height > innerHeight - 8) ly = y - r.height - 12;
  tip.style.left = Math.max(8, lx) + 'px'; tip.style.top = Math.max(8, ly) + 'px';
}
function hideTip() { const t = $('#helpTip'); if (t) t.remove(); if (helpEl) helpEl.classList.remove('helpon'); helpEl = null; }
document.addEventListener('pointermove', e => {
  lastPointer = e.pointerType;
  if (!S.help) return;
  const el = e.target.closest && e.target.closest('[data-help],[data-ht]');
  if (el) showTip(el, e.clientX, e.clientY); else hideTip();
}, { passive: true });

/* Gesperrte Funktionen + Hilfe auf Touch */
['pointerdown', 'click', 'dblclick'].forEach(type => document.addEventListener(type, e => {
  const lk = e.target.closest && e.target.closest('.locked[data-feat]');
  if (S.help && lastPointer === 'touch' && type === 'pointerdown' && !e.target.closest('#helpBtn')) {
    const el = e.target.closest('[data-help],[data-ht]'); if (el) { e.preventDefault(); e.stopPropagation(); showTip(el, e.clientX, e.clientY); return; }
  }
  if (lk) { e.preventDefault(); e.stopPropagation(); if (type === 'click') lockedToast(lk.dataset.feat.split('|')[0]); }
}, true));
