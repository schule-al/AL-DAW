/* ================= AL-DAW Speichern: Schnellspeichern, Speicherordner, Autosave ================= */
const AUTOSAVE_MS = 3 * 60 * 1000;
const Save = { dir: null, dirName: '', perm: false, last: 0, lastAuto: 0, dirty: false, busy: false, fsOK: typeof window.showDirectoryPicker === 'function' };
const safeName = n => (n || 'Song').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'Song';
function b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(str) { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }

/* Projektdatei mit eingebetteten eigenen Sounds */
async function projectFileText() {
  const p = P(); const used = new Set(); p.tracks.forEach(t => t.kind === 'audio' && t.clips.forEach(c => c.data.sid && c.data.sid.startsWith('u:') && used.add(c.data.sid)));
  const sounds = [];
  for (const id of used) { const r = await IDB.get(id); if (r) sounds.push({ id, name: r.name, data: b64(r.data) }); }
  return JSON.stringify({ format: 'al-daw', appVersion: ALDAW_VERSION, saved: new Date().toISOString(), project: p, sounds });
}
async function openProjectFile(text) {
  const o = JSON.parse(text); const p = o.project || o; if (!p.tracks) throw new Error('kein Projekt');
  for (const s of o.sounds || []) {
    if (Eng.buffers[s.id]) continue;
    const buf = unb64(s.data);
    try { const b = await Eng.decode(buf.slice(0)); Eng.addBuffer(s.id, b); await IDB.put({ id: s.id, name: s.name, data: buf, owner: S.prof ? S.prof.name : '' }); S.sounds.unshift({ id: s.id, name: s.name, dur: b.duration }); } catch (e) {}
  }
  const known = Store.index().some(e => e.id === p.id);
  if (known && P() && P().id !== p.id) p.id = uid();
  openProject(p); renderBrowser(); toast(`«${p.name}» geöffnet.`);
}

/* Speicherordner (nur wo der Browser das erlaubt, z.B. Chrome/Edge mit der Datei AL-DAW.html) */
async function restoreDir() {
  if (!Save.fsOK) return;
  const r = await IDB.hget('dir'); if (!r || !r.handle) return;
  Save.dir = r.handle; Save.dirName = r.handle.name;
  try { Save.perm = (await r.handle.queryPermission({ mode: 'readwrite' })) === 'granted'; } catch (e) { Save.perm = false; }
  renderSaveBtn();
}
async function chooseDir() {
  if (!Save.fsOK) { toast('Ein Speicherordner geht in diesem Browser oder in dieser Ansicht nicht. Deine Songs werden als Datei heruntergeladen.', 'warn'); return false; }
  try {
    const d = await window.showDirectoryPicker({ id: 'aldaw', mode: 'readwrite' });
    Save.dir = d; Save.dirName = d.name; Save.perm = true; await IDB.hput({ id: 'dir', handle: d });
    toast(`Speicherordner: «${d.name}». Ab jetzt speichert AL-DAW dort.`); renderSaveBtn(); return true;
  } catch (e) {
    if (e && e.name === 'AbortError') return false;
    Save.fsOK = false; toast('Ein Speicherordner geht in dieser Ansicht nicht. Öffne AL-DAW als Datei in Chrome oder Edge, oder speichere per Download.', 'warn'); renderSaveBtn(); return false;
  }
}
async function ensurePerm(ask) {
  if (!Save.dir) return false; if (Save.perm) return true;
  try { let st = await Save.dir.queryPermission({ mode: 'readwrite' }); if (st !== 'granted' && ask) st = await Save.dir.requestPermission({ mode: 'readwrite' }); Save.perm = st === 'granted'; } catch (e) { Save.perm = false; }
  return Save.perm;
}
async function writeToDir(name, text) { const fh = await Save.dir.getFileHandle(name, { create: true }); const w = await fh.createWritable(); await w.write(text); await w.close(); }

/* Schnellspeichern: Strg + S */
async function quickSave() {
  if (!P() || Save.busy) return;
  Save.busy = true;
  try {
    await collectWamStates(); Store.save(P());
    const text = await projectFileText(); const name = safeName(P().name) + '.aldaw.json';
    if (Save.dir && await ensurePerm(true)) { await writeToDir(name, text); toast(`Gespeichert: ${name} im Ordner «${Save.dirName}».`); }
    else if (Save.fsOK && !Save.dir) { Save.busy = false; askSaveTarget(); return; }
    else await saveFile(name, new Blob([text], { type: 'application/json' }), 'application/json');
    Save.last = Date.now(); Save.dirty = false; emit('save');
  } catch (e) { toast('Speichern ging nicht: ' + (e.message || e), 'warn'); }
  Save.busy = false; renderSaveBtn();
}
function askSaveTarget() {
  const x = modal('Wo soll AL-DAW speichern?', h('div', null,
    h('p', { style: 'margin:0' }, 'Wähle einmal einen Ordner, zum Beispiel «Dokumente/AL-DAW». Danach speichert AL-DAW mit Strg + S sofort dort, und alle 3 Minuten eine Autosave-Datei.'),
    h('p.gdesc', null, 'Dein Song bleibt ausserdem immer im Browser gespeichert.')),
    [h('button.btn', { onclick: async () => { x.close(); await saveFile(safeName(P().name) + '.aldaw.json', new Blob([await projectFileText()], { type: 'application/json' }), 'application/json'); Save.last = Date.now(); Save.dirty = false; emit('save'); renderSaveBtn(); } }, 'Nur herunterladen'),
     h('button.btn.on', { onclick: async () => { x.close(); if (await chooseDir()) quickSave(); } }, 'Ordner wählen')]);
}

/* Autosave alle 3 Minuten: im Browser (Zwischenstände) und, wenn erlaubt, als Datei im Ordner */
function snapshotsOf(id) { return LS.get('aldaw.snaps.' + id, []); }
async function autoSave() {
  if (!P() || !Save.dirty) return;
  await collectWamStates();
  const p = P(); const snaps = snapshotsOf(p.id);
  snaps.unshift({ t: Date.now(), p }); while (snaps.length > 8) snaps.pop();
  if (!LS.set('aldaw.snaps.' + p.id, snaps)) { snaps.splice(3); LS.set('aldaw.snaps.' + p.id, snaps); }
  if (Save.dir && Save.perm) { try { await writeToDir(safeName(p.name) + '.autosave.aldaw.json', await projectFileText()); } catch (e) {} }
  Save.lastAuto = Date.now(); Save.dirty = false; renderSaveBtn();
}
setInterval(autoSave, AUTOSAVE_MS);
setInterval(renderSaveBtn, 20000);
function showSnapshots() {
  const snaps = snapshotsOf(P().id);
  const list = h('div.plist');
  if (!snaps.length) list.append(h('div.note', null, 'Noch keine Zwischenstände. AL-DAW legt alle 3 Minuten einen an, wenn du etwas geändert hast.'));
  snaps.forEach(sn => { const d = new Date(sn.t); list.append(h('div.prow', h('div.pn', h('b', null, d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' })), h('small', null, `${sn.p.tracks.length} Spuren · ${d.toLocaleDateString('de-CH')}`)), h('button.btn', { onclick: () => { const p = clone(sn.p); p.id = uid(); p.name = sn.p.name + ' (' + d.toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' }) + ')'; openProject(p); x.close(); toast('Zwischenstand als Kopie geöffnet.'); } }, 'Als Kopie öffnen'))); });
  const x = modal('Zwischenstände', h('div', null, h('p.gdesc', { style: 'margin:0 0 8px' }, `Automatische Sicherungen von «${P().name}». Dein aktueller Song bleibt unverändert.`), list));
}
function agoText(t) { if (!t) return 'noch nicht'; const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'gerade eben' : m === 1 ? 'vor 1 Min.' : `vor ${m} Min.`; }
function renderSaveBtn() {
  const b = $('#saveBtn'); if (!b) return;
  const where = Save.dir ? `Ordner «${Save.dirName}»` + (Save.perm ? '' : ' (bitte einmal speichern, um zu erlauben)') : 'Download';
  b.title = `Speichern (Strg + S) · Ziel: ${where} · zuletzt ${agoText(Save.last)} · Autosave ${agoText(Save.lastAuto)}`;
  b.classList.toggle('dirty', Save.dirty);
  const st = $('#saveState'); if (st) st.textContent = Save.last ? agoText(Save.last) : '';
}
