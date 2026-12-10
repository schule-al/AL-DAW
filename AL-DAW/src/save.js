/* ================= AL-DAW Speichern: Schnellspeichern, Speicherordner, Autosave ================= */
const AUTOSAVE_MS = 3 * 60 * 1000;
const Save = { dir: null, dirName: '', perm: false, last: 0, lastAuto: 0, dirty: false, busy: false, fsOK: typeof window.showDirectoryPicker === 'function' };
const safeName = n => (n || 'Song').replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 60) || 'Song';
function b64(buf) { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); }
function unb64(str) { const s = atob(str), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; }

/* ================= Projektformat .aldaw =================
   Eine .aldaw-Datei ist ein ZIP-Archiv:
     aldaw.json          Steckbrief (Format, Version, Name, Liste der Sounds)
     project.json        der Song (Spuren, Clips, Effekte, Abschnitte …)
     sounds/<id>.<ext>   eigene Sounds als Originaldateien (wav, mp3 …)
   Alte Dateien (.aldaw.json, nur JSON) können weiterhin geöffnet werden. */
const ALDAW_FORMAT = 1;
// Im Claude-Link erlaubt der Browser keine eigene Dateiendung: dort heisst die Datei «.aldaw.zip».
const aldawExt = () => (window.claude && !Save.dir) ? '.aldaw.zip' : '.aldaw';
const CRC_T = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
function crc32(u) { let c = 0xFFFFFFFF; for (let i = 0; i < u.length; i++) c = CRC_T[(c ^ u[i]) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
async function streamBytes(u8, stream) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(stream)).arrayBuffer()); }
async function deflateRaw(u8) { if (typeof CompressionStream === 'undefined') return null; try { return await streamBytes(u8, new CompressionStream('deflate-raw')); } catch (e) { return null; } }
async function inflateRaw(u8) { if (typeof DecompressionStream === 'undefined') throw new Error('Dieser Browser kann die Datei nicht entpacken.'); return streamBytes(u8, new DecompressionStream('deflate-raw')); }
const enc = new TextEncoder(), dec = new TextDecoder();
async function zipFiles(files) {
  const d = new Date(), time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  const parts = [], central = []; let off = 0;
  for (const f of files) {
    const name = enc.encode(f.name), raw = f.data, crc = crc32(raw);
    let body = raw, method = 0;
    if (f.compress) { const z = await deflateRaw(raw); if (z && z.length < raw.length) { body = z; method = 8; } }
    const lh = new DataView(new ArrayBuffer(30));
    lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, method, true); lh.setUint16(10, time, true); lh.setUint16(12, date, true);
    lh.setUint32(14, crc, true); lh.setUint32(18, body.length, true); lh.setUint32(22, raw.length, true); lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
    parts.push(lh.buffer, name, body);
    const ch = new DataView(new ArrayBuffer(46));
    ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true); ch.setUint16(10, method, true); ch.setUint16(12, time, true); ch.setUint16(14, date, true);
    ch.setUint32(16, crc, true); ch.setUint32(20, body.length, true); ch.setUint32(24, raw.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
    central.push(ch.buffer, name);
    off += 30 + name.length + body.length;
  }
  const cdSize = central.reduce((s, b) => s + b.byteLength, 0);
  const end = new DataView(new ArrayBuffer(22));
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, cdSize, true); end.setUint32(16, off, true);
  return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
}
async function unzip(buf) {
  const u = new Uint8Array(buf), v = new DataView(buf); let e = -1;
  for (let i = u.length - 22; i >= Math.max(0, u.length - 65557); i--) if (v.getUint32(i, true) === 0x06054b50) { e = i; break; }
  if (e < 0) throw new Error('Die Datei ist beschädigt.');
  const n = v.getUint16(e + 10, true); let p = v.getUint32(e + 16, true); const out = {};
  for (let k = 0; k < n; k++) {
    if (v.getUint32(p, true) !== 0x02014b50) throw new Error('Die Datei ist beschädigt.');
    const method = v.getUint16(p + 10, true), csize = v.getUint32(p + 20, true), nl = v.getUint16(p + 28, true), xl = v.getUint16(p + 30, true), cl = v.getUint16(p + 32, true), lo = v.getUint32(p + 42, true);
    const name = dec.decode(u.subarray(p + 46, p + 46 + nl));
    const start = lo + 30 + v.getUint16(lo + 26, true) + v.getUint16(lo + 28, true);
    const body = u.slice(start, start + csize);
    out[name] = method === 8 ? await inflateRaw(body) : body;
    p += 46 + nl + xl + cl;
  }
  return out;
}
function soundExt(buf) {
  const b = new Uint8Array(buf.slice(0, 12)), s = String.fromCharCode(...b);
  if (s.startsWith('RIFF')) return 'wav'; if (s.startsWith('OggS')) return 'ogg'; if (s.startsWith('fLaC')) return 'flac';
  if (s.startsWith('ID3') || (b[0] === 0xFF && (b[1] & 0xE0) === 0xE0)) return 'mp3'; if (s.slice(4, 8) === 'ftyp') return 'm4a';
  if (b[0] === 0x1A && b[1] === 0x45 && b[2] === 0xDF && b[3] === 0xA3) return 'webm'; return 'bin';
}
/* Song als .aldaw-Datei (Blob) */
async function projectFileBlob() {
  const p = P(); const used = new Set(); const use = id => id && id.startsWith('u:') && used.add(id);
  p.tracks.forEach(t => { if (t.sampler) use(t.sampler.sid); if (t.kind === 'audio') t.clips.forEach(c => { use(c.data.sid); (c.data.takes || []).forEach(use); }); });
  const files = [], sounds = [];
  for (const id of used) {
    const r = await IDB.get(id); if (!r) continue;
    const file = 'sounds/' + id.replace(/[^a-z0-9]/gi, '_') + '.' + soundExt(r.data);
    sounds.push({ id, name: r.name, file }); files.push({ name: file, data: new Uint8Array(r.data), compress: false });
  }
  const manifest = { format: 'al-daw', formatVersion: ALDAW_FORMAT, appVersion: ALDAW_VERSION, saved: new Date().toISOString(), name: p.name, bpm: p.bpm, key: p.key, tracks: p.tracks.length, sounds };
  files.unshift({ name: 'aldaw.json', data: enc.encode(JSON.stringify(manifest, null, 2)), compress: true }, { name: 'project.json', data: enc.encode(JSON.stringify(p)), compress: true });
  return zipFiles(files);
}
async function restoreSound(id, name, buf) {
  if (Eng.buffers[id]) return;
  try { const b = await Eng.decode(buf.slice(0)); Eng.addBuffer(id, b); await IDB.put({ id, name, data: buf, owner: S.prof ? S.prof.name : '' }); S.sounds.unshift({ id, name, dur: b.duration }); } catch (e) {}
}
/* Öffnen: .aldaw (ZIP) oder alte .aldaw.json */
async function openProjectFile(file) {
  const buf = await file.arrayBuffer(); const head = new Uint8Array(buf.slice(0, 2));
  let p;
  if (head[0] === 0x50 && head[1] === 0x4B) {
    const z = await unzip(buf);
    if (!z['project.json']) throw new Error('kein Projekt');
    const man = z['aldaw.json'] ? JSON.parse(dec.decode(z['aldaw.json'])) : { sounds: [] };
    if (man.formatVersion > ALDAW_FORMAT) toast('Diese Datei kommt aus einer neueren AL-DAW-Version. Vielleicht fehlt etwas.', 'warn');
    p = JSON.parse(dec.decode(z['project.json']));
    for (const s of man.sounds || []) if (z[s.file]) await restoreSound(s.id, s.name, z[s.file].buffer.slice(z[s.file].byteOffset, z[s.file].byteOffset + z[s.file].byteLength));
  } else {
    const o = JSON.parse(dec.decode(buf)); p = o.project || o;
    for (const s of o.sounds || []) await restoreSound(s.id, s.name, unb64(s.data));
  }
  if (!p || !p.tracks) throw new Error('kein Projekt');
  const known = Store.index().some(e => e.id === p.id);
  if (known && P() && P().id !== p.id) p.id = uid();
  openProject(p); renderBrowser(); toast(`«${p.name}» geöffnet.`);
}
async function downloadAldaw() {
  await collectWamStates();
  await saveFile(safeName(P().name) + aldawExt(), await projectFileBlob(), 'application/zip');
  Save.last = Date.now(); Save.dirty = false; emit('save'); renderSaveBtn();
}
/* Ziehen und Ablegen einer .aldaw-Datei ins Fenster öffnet sie */
window.addEventListener('dragover', e => { if (e.dataTransfer && [...e.dataTransfer.items].some(i => i.kind === 'file')) e.preventDefault(); });
window.addEventListener('drop', async e => {
  const f = e.dataTransfer && e.dataTransfer.files[0]; if (!f) return;
  e.preventDefault();
  if (!P() || $('#start')) return toast('Melde dich zuerst an, dann kannst du den Song hineinziehen.', 'warn');
  if (/\.(aldaw|zip|json)$/i.test(f.name)) { try { await openProjectFile(f); } catch (er) { toast('Diese Datei ist kein AL-DAW-Projekt.', 'warn'); } }
  else if (/^audio\//.test(f.type) && has('sounds')) { const id = await addUserSound(f.name, await f.arrayBuffer()); if (id) { emit('upload'); toast(`«${f.name}» bei den Sounds hinzugefügt.`); } }
});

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
async function writeToDir(name, data) { const fh = await Save.dir.getFileHandle(name, { create: true }); const w = await fh.createWritable(); await w.write(data); await w.close(); }

/* Schnellspeichern: Strg + S */
async function quickSave() {
  if (!P() || Save.busy) return;
  Save.busy = true;
  try {
    await collectWamStates(); Store.save(P());
    const blob = await projectFileBlob(); const name = safeName(P().name) + aldawExt();
    if (Save.dir && await ensurePerm(true)) { await writeToDir(name, blob); toast(`Gespeichert: ${name} im Ordner «${Save.dirName}».`); }
    else if (Save.fsOK && !Save.dir) { Save.busy = false; askSaveTarget(); return; }
    else await saveFile(name, blob, 'application/zip');
    Save.last = Date.now(); Save.dirty = false; emit('save');
  } catch (e) { toast('Speichern ging nicht: ' + (e.message || e), 'warn'); }
  Save.busy = false; renderSaveBtn();
}
function askSaveTarget() {
  const x = modal('Wo soll AL-DAW speichern?', h('div', null,
    h('p', { style: 'margin:0' }, 'Wähle einmal einen Ordner, zum Beispiel «Dokumente/AL-DAW». Danach speichert AL-DAW mit Strg + S sofort dort, und alle 3 Minuten eine Autosave-Datei.'),
    h('p.gdesc', null, 'Dein Song bleibt ausserdem immer im Browser gespeichert.')),
    [h('button.btn', { onclick: async () => { x.close(); await downloadAldaw(); } }, 'Nur herunterladen'),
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
  if (Save.dir && Save.perm) { try { await writeToDir(safeName(p.name) + '.autosave.aldaw', await projectFileBlob()); } catch (e) {} }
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
