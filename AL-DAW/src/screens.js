/* ================= AL-DAW Bildschirme, Tastatur, Start ================= */
function showStart() {
  if (Seq.playing) stopPlayback(true);
  let st = $('#start'); if (st) st.remove();
  const profs = allProfiles();
  const last = LS.get('aldaw.lastProfile', '');
  const nameIn = h('input', { id: 'nameIn', value: S.prof ? S.prof.name : last || '', maxlength: 24, placeholder: 'Dein Vorname', autocomplete: 'off' });
  const getProf = () => { const n = nameIn.value.trim(); if (!n) { toast('Schreib zuerst deinen Namen.', 'warn'); nameIn.focus(); return null; } const all = allProfiles(); S.prof = all[n] || newProfile(n); saveProfile(); return S.prof; };
  const progress = n => { const p = profs[n]; return p ? Object.keys(p.done).length : 0; };
  const cur = () => profs[nameIn.value.trim()];
  const learnTxt = h('p'), freeBtn = h('button.card.freecard');
  const refresh = () => {
    const p = cur(); const done = p ? Object.keys(p.done).length : 0;
    learnTxt.textContent = p ? `Du hast ${done} von ${MISSIONS.length} Missionen geschafft. Weiter geht es mit Mission ${p.cur + 1}: «${MISSIONS[p.cur].title}».` : `In ${MISSIONS.length} Missionen lernst du Schritt für Schritt alles über das Musikmachen: von Abspielen und Mischen bis zu Effekten, Beats und eigenen Melodien.`;
    freeBtn.disabled = !(p && p.free);
    freeBtn.querySelector('p').textContent = p && p.free ? 'Alle Funktionen sind offen. Mach Musik, wie du willst.' : 'Wird freigeschaltet, wenn du den Lernpfad geschafft hast. Deine Lehrperson kann es auch früher öffnen.';
  };
  nameIn.addEventListener('input', refresh);
  freeBtn.append(h('div.tag', null, 'Für Profis'), h('h2', null, 'Freies Studio'), h('p'), h('div.lanes', ['#ff8a65', '#8c9cff', '#66d17a', '#ffc947', '#4dd0c8'].map((c, i) => h('i', { style: { background: c, width: [92, 70, 84, 55, 76][i] + '%' } }))));
  freeBtn.addEventListener('click', () => { if (!getProf()) return; begin('free'); });
  const learnBtn = h('button.card.learncard', { onclick: () => { if (!getProf()) return; begin('learn'); } }, h('div.tag', null, 'Lernpfad'), h('h2', null, 'Musik machen lernen'), learnTxt,
    h('div.lanes', MISSIONS.map((m, i) => null)), h('div', { style: 'display:flex;gap:3px;margin-top:auto' }, MISSIONS.map((m, i) => h('i', { style: { flex: 1, height: '8px', borderRadius: '2px', background: 'var(--surface3)' }, 'data-mi': i }))));
  const profChips = Object.keys(profs).length ? h('div.profiles', Object.keys(profs).slice(0, 30).map(n => h('button.chip', { onclick: () => { nameIn.value = n; refresh(); paintBar(); } }, n, ` · ${progress(n)}/${MISSIONS.length}`))) : null;
  const paintBar = () => { const p = cur(); $$('[data-mi]', learnBtn).forEach(el => { const m = MISSIONS[+el.dataset.mi]; el.style.background = p && p.done[m.id] ? 'var(--learn)' : 'var(--surface3)'; }); };
  nameIn.addEventListener('input', paintBar);
  st = h('div', { id: 'start' }, h('div.st',
    h('div.brand', h('div.mark', { html: logoMark().replace('font-size:13px', 'font-size:22px') }), h('div', h('h1', { html: 'AL<span>-</span>DAW' }), h('p.sub', null, 'Dein Musikstudio für die Schule')), h('div.eq', [0, 1, 2, 3, 4, 5, 6].map(i => h('i', { style: { animationDelay: (i * 0.13) + 's' } })))),
    h('div.namebox', h('div.field', h('label', { for: 'nameIn', class: 'lbl' }, 'Wie heisst du?'), nameIn)), profChips,
    h('div.cards', learnBtn, freeBtn),
    h('div.stfoot', h('button.btn.ghost', { onclick: showChanges }, verLabel() + ' · Was ist neu?'), h('span', null, 'Tipp: Mit Kopfhörern klingt es am besten.'), h('span.spacer'), h('button.btn.ghost', { onclick: showTeacher }, 'Für Lehrpersonen'))));
  document.body.append(st); refresh(); paintBar();
  setTimeout(() => nameIn.focus(), 50);
  nameIn.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') learnBtn.click(); });
}
let soundsLoaded = false;
function begin(mode) {
  Eng.init();
  if (!soundsLoaded) { soundsLoaded = true; loadUserSounds(); restoreDir(); }
  $('#start') && $('#start').remove();
  S.mode = mode; S.prof.lastMode = mode; saveProfile(); UNL = unlocked();
  S.missionOpen = mode === 'learn';
  // Projekt laden
  const lp = S.prof.lastProject && Store.load(S.prof.lastProject);
  if (lp) openProject(lp);
  else if (mode === 'learn') { /* Mission lädt ihr Projekt */ S.p = S.p || migrate(blankProject()); }
  else openProject(buildTemplate('pop', 'Mein Song'));
  if (mode === 'learn') enterMission(S.prof.cur);
  else render();
  if (!P()) openProject(blankProject());
  measure(); render();
}
function askProjectChoice(m) {
  const mk = () => { openProject(blankProject(m.project.name)); x.close(); };
  const x = modal(`Mission ${MISSIONS.indexOf(m) + 1}: ${m.title}`, h('div', null, h('p', { style: 'margin:0' }, 'Möchtest du mit einem leeren Projekt anfangen oder deinen aktuellen Song weiterbauen?'), h('p.gdesc', null, 'Dein aktueller Song bleibt gespeichert. Du findest ihn im Menü ☰ unter «Meine Songs».')),
    [h('button.btn', { onclick: () => x.close() }, 'Aktuellen Song behalten'), h('button.btn.on', { onclick: mk }, 'Leeres Projekt')]);
}
function showTemplates() {
  const cards = GENRES.map(g => h('button.tcard', { onclick: () => { openProject(buildTemplate(g.id, g.name + '-Song')); x.close(); toast(`Vorlage «${g.name}» geöffnet.`); } }, h('b', null, g.name), h('small', null, g.desc), h('small', null, g.bpm + ' BPM')));
  cards.push(h('button.tcard', { onclick: () => { openProject(blankProject()); x.close(); } }, h('b', null, 'Leer'), h('small', null, 'Ein leeres Projekt ohne Spuren.')));
  const body = h('div', null, h('p.gdesc', { style: 'margin:0 0 8px' }, 'Jede Vorlage ist ein fertiger Song mit Intro, Strophe, Refrain und Break. Dein aktueller Song bleibt gespeichert.'), h('div.tgrid', cards));
  const x = modal('Vorlage öffnen', body, [], { wide: true });
}
function showProjects() {
  const list = h('div.plist');
  const fill = () => {
    list.innerHTML = '';
    const mine = Store.index().filter(e => !S.prof || !e.owner || e.owner === S.prof.name);
    if (!mine.length) list.append(h('div.note', null, 'Noch keine gespeicherten Songs.'));
    mine.forEach(e => {
      const d = new Date(e.updated);
      list.append(h('div.prow', { class: P() && P().id === e.id ? 'cur' : '' }, h('div.pn', h('b', null, e.name), h('small', null, d.toLocaleDateString('de-CH') + ', ' + d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + (P() && P().id === e.id ? ' · gerade offen' : ''))),
        h('button.btn', { onclick: () => { const p = Store.load(e.id); if (p) { openProject(p); x.close(); } else toast('Dieser Song konnte nicht geladen werden.', 'warn'); } }, 'Öffnen'),
        P() && P().id === e.id ? null : delBtn(e)));
    });
  };
  const delBtn = e => { const b = h('button.btn.danger', { onclick: () => { if (b.dataset.sure) { Store.del(e.id); fill(); toast(`«${e.name}» gelöscht.`); } else { b.dataset.sure = '1'; b.textContent = 'Wirklich?'; setTimeout(() => { b.dataset.sure = ''; b.textContent = 'Löschen'; }, 2500); } } }, 'Löschen'); return b; };
  fill();
  const x = modal('Meine Songs', list, [h('button.btn', { onclick: () => { openProject(blankProject()); x.close(); } }, 'Neues Projekt')]);
}
function importProject() {
  const inp = h('input', { type: 'file', accept: '.aldaw,.zip,.json', style: 'display:none' });
  inp.addEventListener('change', async () => { const f = inp.files[0]; if (!f) return; try { await openProjectFile(f); } catch (e) { toast('Diese Datei ist kein AL-DAW-Projekt.', 'warn'); } inp.remove(); });
  document.body.append(inp); inp.click();
}
const TEACHER_CODE = 'aldaw';
function showTeacher() {
  const code = h('input', { type: 'password', placeholder: 'Code', autocomplete: 'off' });
  const area = h('div', { style: 'display:flex;flex-direction:column;gap:10px' });
  const unlock = () => {
    if (code.value.trim().toLowerCase() !== TEACHER_CODE) return toast('Der Code stimmt nicht.', 'warn');
    area.innerHTML = '';
    const profs = allProfiles(); const names = Object.keys(profs);
    const who = h('select.sel', null, names.length ? names.map(n => h('option', { value: n, selected: S.prof && S.prof.name === n ? 'selected' : null }, n)) : h('option', { value: '' }, '(noch keine Profile)'));
    const mis = h('select.sel', null, MISSIONS.map((m, i) => h('option', { value: i }, `${i + 1}. ${m.title}`)));
    const getP = () => { const n = who.value; return n ? (allProfiles()[n]) : null; };
    const put = p => { const a = allProfiles(); a[p.name] = p; LS.set('aldaw.profiles', a); if (S.prof && S.prof.name === p.name) S.prof = p; };
    const maxT = h('select.sel', { onchange: e => { S.settings.maxTracks = +e.target.value; LS.set('aldaw.settings', S.settings); if (P()) renderArr(); toast('Gespeichert.'); } }, [4, 6, 8, 10, 12].map(n => h('option', { value: n, selected: S.settings.maxTracks === n ? 'selected' : null }, n + ' Spuren')));
    const logoIn = h('input', { type: 'file', accept: 'image/*', style: 'display:none', onchange: async e => { const f = e.target.files[0]; if (!f) return; const url = await shrinkImage(f); if (LS.set('aldaw.logo', url)) { toast('Logo gespeichert.'); if (P()) renderTop(); } else toast('Das Logo ist zu gross.', 'warn'); } });
    area.append(
      h('div.field', h('label.lbl', null, 'Kind auswählen'), who),
      h('div', { style: 'display:flex;gap:6px;flex-wrap:wrap' },
        h('button.btn', { onclick: () => { const p = getP(); if (!p) return; p.free = true; put(p); toast(`Freies Studio für ${p.name} geöffnet.`); } }, 'Freies Studio öffnen'),
        h('button.btn', { onclick: () => { const p = getP(); if (!p) return; p.max = MISSIONS.length - 1; put(p); toast(`Alle Missionen für ${p.name} geöffnet.`); } }, 'Alle Missionen öffnen')),
      h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, mis, h('button.btn', { onclick: () => { const p = getP(); if (!p) return; const i = +mis.value; p.cur = i; p.max = Math.max(p.max, i); MISSIONS.slice(0, i).forEach(m => p.done[m.id] = true); put(p); toast(`${p.name} startet bei Mission ${i + 1}.`); if (S.prof && S.prof.name === p.name && S.mode === 'learn' && P()) enterMission(i); } }, 'Zu dieser Mission springen')),
      h('button.btn.danger', { onclick: e => { const p = getP(); if (!p) return; const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Wirklich zurücksetzen?'; return; } const np = newProfile(p.name); put(np); toast(`Fortschritt von ${p.name} zurückgesetzt.`); b.dataset.sure = ''; b.textContent = 'Fortschritt zurücksetzen'; } }, 'Fortschritt zurücksetzen'),
      h('div.field', h('label.lbl', null, 'Höchstzahl Spuren (für langsamere Geräte weniger wählen)'), maxT),
      h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, h('button.btn', { class: S.settings.perf ? 'on' : '', onclick: e => { togglePerf(); e.currentTarget.classList.toggle('on', !!S.settings.perf); } }, 'Leistungs-Modus auf diesem Gerät'), h('span.gdesc', null, 'Weniger Anzeigen, höchstens 24 Töne gleichzeitig, ruhigerer Ton.')),
      h('div', { style: 'display:flex;gap:6px;align-items:center;flex-wrap:wrap' }, logoIn, h('button.btn', { onclick: () => logoIn.click() }, 'Schullogo wählen'), h('button.btn', { onclick: () => { LS.del('aldaw.logo'); if (P()) renderTop(); toast('Logo entfernt.'); } }, 'Logo entfernen')),
      h('div.note', null, 'Alle Daten (Profile, Songs, eigene Sounds) bleiben nur in diesem Browser auf diesem Gerät. Nichts wird ins Internet geschickt.'));
  };
  code.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') unlock(); });
  area.append(h('p', { style: 'margin:0' }, 'Hier kannst du Missionen freischalten, das Freie Studio öffnen oder den Fortschritt zurücksetzen.'), h('div', { style: 'display:flex;gap:6px' }, code, h('button.btn.on', { onclick: unlock }, 'Öffnen')));
  modal('Für Lehrpersonen', area);
  setTimeout(() => code.focus(), 30);
}
function shrinkImage(file) {
  return new Promise(res => { const img = new Image(); img.onload = () => { const s = Math.min(1, 160 / Math.max(img.width, img.height)); const c = h('canvas', { width: Math.round(img.width * s), height: Math.round(img.height * s) }); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); res(c.toDataURL('image/png')); URL.revokeObjectURL(img.src); }; img.src = URL.createObjectURL(file); });
}
function showCertificate() {
  modal('Geschafft!', h('div.cert', h('div', { html: logoMark().replace('font-size:13px', 'font-size:22px'), style: 'width:64px;height:64px;margin:0 auto;border-radius:12px;background:var(--accent);display:grid;place-items:center;overflow:hidden' }), h('h2', null, S.prof.name), h('p', null, `hat alle ${MISSIONS.length} Missionen von AL-DAW geschafft und kann jetzt Musik produzieren.`), h('p.gdesc', null, new Date().toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' }))), [h('button.btn.on', { onclick: () => { $$('.overlay').forEach(o => o.remove()); switchMode('free'); } }, 'Zum Freien Studio')]);
}

/* ---------- Tastatur ---------- */
document.addEventListener('keydown', e => {
  if (!P() || $('#start') || $('.overlay')) return;
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); quickSave(); return; }
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
  const k = e.key.toLowerCase(); const mod = e.ctrlKey || e.metaKey;
  if (k === ' ') { e.preventDefault(); togglePlay(); return; }
  if (mod && k === 'z' && !e.shiftKey) { e.preventDefault(); undo(); return; }
  if (mod && (k === 'y' || (k === 'z' && e.shiftKey))) { e.preventDefault(); redo(); return; }
  if (mod && k === 'e') { e.preventDefault(); splitAtPlayhead(); return; }
  if (mod && k === 'd') { e.preventDefault(); if (!has('edit')) return lockedToast('edit'); if (S.selClip) duplicateClip(S.selClip); return; }
  if ((k === 'delete' || k === 'backspace') && S.selClip) { e.preventDefault(); if (!has('edit')) return lockedToast('edit'); deleteClip(S.selClip); return; }
  if (k === 'escape') { if (S.help) toggleHelp(); S.selClip = null; renderArr(); renderDetail(); return; }
  if (mod || e.altKey || e.repeat) return;
  const t = S.selTrack && trackById(S.selTrack);
  if (t && t.kind !== 'audio' && has(t.kind === 'drum' ? 'drums' : 'instruments')) {
    if (k === 'y') { S.oct = Math.max(1, S.oct - 1); toast('Oktave ' + S.oct); if (S.detailTab === 'dev') renderDetail(); return; }
    if (k === 'x') { S.oct = Math.min(6, S.oct + 1); toast('Oktave ' + S.oct); if (S.detailTab === 'dev') renderDetail(); return; }
    if (k in KEYMAP) { e.preventDefault(); liveOn(t, (S.oct + 1) * 12 + KEYMAP[k], 'k' + k); }
  }
});
document.addEventListener('keyup', e => { const k = e.key.toLowerCase(); if (liveV['k' + k]) liveOff('k' + k); });
window.addEventListener('blur', () => Object.keys(liveV).forEach(liveOff));

/* ---------- Start ---------- */
function measure() { HDR = parseInt(getComputedStyle(document.documentElement).getPropertyValue('--hdr')) || 210; }
window.addEventListener('resize', () => { const o = HDR; measure(); if (P() && o !== HDR) renderArr(); });
document.addEventListener('contextmenu', e => { if (e.target.closest('#arrInner,.roll')) e.preventDefault(); });
window.addEventListener('beforeunload', () => { if (P()) Store.save(P()); });
document.addEventListener('visibilitychange', () => { if (document.hidden && P()) Store.save(P()); });
function boot() {
  measure(); applyPerf();
  requestAnimationFrame(frame);
  showStart();
}
boot();
