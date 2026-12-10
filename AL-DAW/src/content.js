/* ================= AL-DAW Inhalte: Instrumente, Loops, Vorlagen ================= */
const INSTRUMENTS = [
  { id: 'piano', name: 'Klavier', group: 'Tasten', desc: 'Ein Flügel. Klingt gut für Akkorde und Melodien.', oct: 4 },
  { id: 'epiano', name: 'E-Piano', group: 'Tasten', desc: 'Ein weiches, elektrisches Klavier. Typisch für Hip-Hop und Lo-Fi.', oct: 4 },
  { id: 'organ', name: 'Orgel', group: 'Tasten', desc: 'Eine elektrische Orgel. Der Ton bleibt, solange die Taste gedrückt ist.', oct: 4 },
  { id: 'guitar', name: 'Akustik-Gitarre', group: 'Saiten', desc: 'Eine gezupfte Gitarre mit Holzkörper.', oct: 3 },
  { id: 'egit', name: 'E-Gitarre', group: 'Saiten', desc: 'Eine verzerrte E-Gitarre. Perfekt für Rock.', oct: 3 },
  { id: 'strings', name: 'Streicher', group: 'Saiten', desc: 'Geigen und Celli, die gemeinsam spielen. Weich und breit.', oct: 4 },
  { id: 'ebass', name: 'E-Bass', group: 'Bass', desc: 'Ein gezupfter Bass mit tiefen Tönen.', oct: 2 },
  { id: 'synbass', name: 'Synth-Bass', group: 'Bass', desc: 'Ein elektronischer Bass mit kräftigem Klang. Für House und Pop.', oct: 2 },
  { id: 'b808', name: '808-Bass', group: 'Bass', desc: 'Ein sehr tiefer, dröhnender Bass aus dem Hip-Hop.', oct: 2 },
  { id: 'lead', name: 'Synth-Lead', group: 'Synthesizer', desc: 'Ein heller Synthesizer für Melodien, die man gut hört.', oct: 5 },
  { id: 'pad', name: 'Synth-Fläche', group: 'Synthesizer', desc: 'Ein weicher Klangteppich, der langsam ein- und ausblendet.', oct: 4 },
  { id: 'fm', name: 'FM-Synthesizer', group: 'Synthesizer', desc: 'Ein Synthesizer zum Selberbauen: Zwei Wellen beeinflussen sich gegenseitig. Du stellst den Klang mit Reglern ein.', oct: 4, editable: true },
  { id: 'pluck', name: 'Synth-Pluck', group: 'Synthesizer', desc: 'Kurze, gezupfte Synthesizer-Töne. Gut für schnelle Muster.', oct: 4 },
  { id: 'bells', name: 'Glocken', group: 'Schlagwerk', desc: 'Helle, glitzernde Glockentöne.', oct: 5 },
  { id: 'marimba', name: 'Marimba', group: 'Schlagwerk', desc: 'Ein Holz-Xylofon mit warmem Klang.', oct: 4 },
  { id: 'wam', name: 'Web-Plugin', group: 'Web-Plugins', desc: 'Ein fremdes Instrument aus dem Internet (Web Audio Module). Braucht Internet und läuft in der Datei AL-DAW.html.', oct: 4, editable: true, plugin: true },
  { id: 'flute', name: 'Flöte', group: 'Blasinstrumente', desc: 'Eine Querflöte mit leichtem Luftgeräusch.', oct: 5 },
  { id: 'sampler', name: 'Sampler', group: 'Eigene Klänge', desc: 'Macht aus einem Sound ein Instrument: Jede Taste spielt deinen Sound höher oder tiefer. Probiere es mit deiner Stimme!', oct: 4, editable: true }
];
const INST = Object.fromEntries(INSTRUMENTS.map(i => [i.id, i]));
/* FM-Synthesizer: Regler und Voreinstellungen (Werte 0..1) */
const FM_PARAMS = [
  ['wave', 'Welle', ['Sinus', 'Dreieck', 'Rechteck', 'Sägezahn'], 'fmWave'],
  ['ratio', 'Verhältnis', 8, 'fmRatio'],
  ['index', 'Stärke', null, 'fmIndex'],
  ['mdecay', 'Glanz-Dauer', null, 'fmMdecay'],
  ['attack', 'Anschlag', null, 'fmAttack'],
  ['decay', 'Abklingen', null, 'fmDecay'],
  ['sustain', 'Halten', null, 'fmSustain'],
  ['release', 'Ausklingen', null, 'fmRelease']
];
const FM_PRESETS = {
  'Glocke': { wave: 0, ratio: 0.625, index: 0.45, mdecay: 0.55, attack: 0, decay: 0.75, sustain: 0, release: 0.6 },
  'E-Piano': { wave: 0, ratio: 0.125, index: 0.25, mdecay: 0.35, attack: 0, decay: 0.6, sustain: 0.25, release: 0.35 },
  'Bass': { wave: 0, ratio: 0.125, index: 0.35, mdecay: 0.25, attack: 0, decay: 0.45, sustain: 0.6, release: 0.15 },
  'Holz': { wave: 1, ratio: 0.5, index: 0.3, mdecay: 0.1, attack: 0, decay: 0.3, sustain: 0, release: 0.2 },
  'Metall': { wave: 0, ratio: 0.875, index: 0.8, mdecay: 0.7, attack: 0, decay: 0.7, sustain: 0.1, release: 0.5 },
  'Fläche': { wave: 1, ratio: 0.375, index: 0.2, mdecay: 0.9, attack: 0.75, decay: 0.8, sustain: 0.8, release: 0.75 },
  'Laser': { wave: 2, ratio: 0.25, index: 1, mdecay: 0.15, attack: 0, decay: 0.35, sustain: 0.3, release: 0.2 }
};
const FM_DEFAULT = 'Glocke';
/* Web Audio Modules (WAM 2.0) aus der Sammlung «wam-community» */
const WAM_BASE = 'https://unpkg.com/wam-community@0.4.9/dist/plugins/';
const WAM_INSTRUMENTS = [
  { name: 'Synth-101', path: 'burns-audio/synth101/index.js', desc: 'Ein Synthesizer wie aus den 1980er-Jahren, mit Filter und Hüllkurve.' },
  { name: 'Spectrum: Modal', path: 'burns-audio/modal/index.js', desc: 'Klingt nach Glocken, Holz und Metall.' }
];
const WAM_EFFECTS = [
  { name: 'Big Muff', path: 'wimmics/BigMuff/index.js', desc: 'Ein berühmtes Verzerrer-Pedal für Gitarren.' },
  { name: 'TS9 Overdrive', path: 'wimmics/TS9_Overdrive/index.js', desc: 'Ein warmes Overdrive-Pedal.' },
  { name: 'QuadraFuzz', path: 'wimmics/quadrafuzz/dist/index.js', desc: 'Fuzz-Verzerrung in vier Frequenzbereichen.' },
  { name: 'Vox Amp 30', path: 'wimmics/GuitarAmpSim60s/index.js', desc: 'Ein Gitarrenverstärker aus den 1960er-Jahren.' },
  { name: 'Grey Hole', path: 'wimmics/greyhole/index.js', desc: 'Ein riesiger, schwebender Hall.' },
  { name: 'KBVerb', path: 'wimmics/kbverb/index.js', desc: 'Ein Hall mit vielen Reglern.' },
  { name: 'Microverb', path: 'burns-audio/reverb/index.js', desc: 'Ein kleiner, einfacher Hall.' },
  { name: 'PingPongDelay', path: 'wimmics/pingpongdelay/dist/index.js', desc: 'Ein Echo, das zwischen links und rechts hin und her springt.' },
  { name: 'StonePhaser', path: 'wimmics/stonephaser/index.js', desc: 'Ein Phaser: Der Klang dreht sich wie in einem Strudel.' },
  { name: 'ThruZeroFlanger', path: 'wimmics/ThruZeroFlanger/index.js', desc: 'Ein Flanger: Der Klang zischt wie ein startendes Flugzeug.' },
  { name: 'SweetWah', path: 'wimmics/sweetWah/index.js', desc: 'Ein Wah-Wah-Pedal: Der Klang sagt «wau».' },
  { name: 'Spectroscope', path: 'wimmics/SRVisualizers/dist/spectroscope/index.js', desc: 'Zeigt die Frequenzen des Klangs an. Verändert nichts.' }
];
const KITS = [
  { id: 'akustik', name: 'Akustik-Schlagzeug', desc: 'Ein echtes Schlagzeug, wie in einer Band.' },
  { id: 'e808', name: '808-Drumcomputer', desc: 'Der berühmte Drumcomputer aus Hip-Hop und Trap.' },
  { id: 'house', name: 'House-Drums', desc: 'Knackige Drums für Tanzmusik.' },
  { id: 'lofi', name: 'Lo-Fi-Drums', desc: 'Dumpfe, gemütliche Drums wie von einer alten Kassette.' }
];
const KIT = Object.fromEntries(KITS.map(k => [k.id, k]));
const LANES = [
  { id: 'kick', name: 'Bassdrum' }, { id: 'snare', name: 'Snare' }, { id: 'clap', name: 'Klatschen' },
  { id: 'hhc', name: 'Hi-Hat zu' }, { id: 'hho', name: 'Hi-Hat offen' }, { id: 'tom', name: 'Tom' },
  { id: 'perc', name: 'Perkussion' }, { id: 'crash', name: 'Becken' }
];
const CLIP_COLORS = ['#ff8a65', '#ffc947', '#d4e157', '#66d17a', '#4dd0c8', '#4fb3ff', '#8c9cff', '#c38bff', '#ff7fc4', '#ff6b6b', '#b0a18a', '#9fb4c7'];
const CAT = { drums: { name: 'Schlagzeug', color: '#ff8a65' }, bass: { name: 'Bass', color: '#8c9cff' }, chords: { name: 'Akkorde', color: '#66d17a' }, melody: { name: 'Melodie', color: '#ffc947' }, extra: { name: 'Begleitung', color: '#4dd0c8' } };

/* ---------- Bausteine ---------- */
const CH = {
  Am: [57, 60, 64], F: [53, 57, 60], C: [55, 60, 64], G: [55, 59, 62], Dm: [53, 57, 62], Em: [55, 59, 64],
  Am7: [55, 57, 60, 64], Dm7: [53, 57, 60, 62], G7: [53, 55, 59, 62], Cmaj7: [55, 59, 60, 64], Fmaj7: [53, 57, 60, 64], Em7: [55, 59, 62, 64],
  A5: [45, 52, 57], F5: [41, 48, 53], C5: [48, 55, 60], G5: [43, 50, 55], E5: [40, 47, 52], D5: [38, 45, 50]
};
const ROOT = { A: 45, B: 47, C: 48, D: 50, E: 40, F: 41, G: 43 };
const rootOf = c => ROOT[c[0]];
function hits(rhythm) { // -> [{s, d, v}]
  const out = []; for (let i = 0; i < rhythm.length; i++) { const c = rhythm[i]; if (c === '-' || c === '.') continue; let d = 1; while (rhythm[i + d] === '-') d++; out.push({ s: i, d, c, v: c === 'o' ? 0.6 : c === 'X' || c === 'R' ? 1 : 0.85 }); } return out;
}
function chordLoop(prog, rhythm, shift = 0) {
  const B = rhythm.length, notes = []; prog.forEach((c, b) => hits(rhythm).forEach(h => CH[c].forEach(p => notes.push([b * B + h.s, h.d, p + shift, h.v])))); return { len: prog.length * B, notes };
}
function bassLoop(prog, rhythm, shift = 0) {
  const off = { r: 0, R: 0, o: 12, f: 7, l: -5, t: 3 };
  const B = rhythm.length, notes = []; prog.forEach((c, b) => hits(rhythm).forEach(h => notes.push([b * B + h.s, h.d, rootOf(c) + shift + (off[h.c] || 0), h.v]))); return { len: prog.length * B, notes };
}
function arpLoop(prog, rhythm, order, shift = 12) {
  const B = rhythm.length, notes = []; prog.forEach((c, b) => { let k = 0; hits(rhythm).forEach(h => { const idx = +order[k % order.length]; const ch = CH[c]; const p = ch[idx % ch.length] + Math.floor(idx / ch.length) * 12; notes.push([b * B + h.s, h.d, p + shift, h.v]); k++; }); }); return { len: prog.length * B, notes };
}
const NN = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
function nm(s) { const m = s.match(/^([A-G])(#|b)?(-?\d)$/); return 12 * (+m[3] + 1) + NN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); }
function mel(str, shift = 0, B = 16) {
  const notes = []; let s = 0; str.trim().split(/\s+/).forEach(tok => { const [n, l] = tok.split(':'); const d = +l; if (n !== '-') notes.push([s, d, nm(n) + shift, 0.85]); s += d; }); return { len: Math.ceil(s / B) * B, notes };
}
function drum(lanes, bars = 1, B = 16) {
  const len = bars * B, rows = {};
  LANES.forEach(l => { const str = lanes[l.id] || ''; const a = new Array(len).fill(0); if (str) for (let i = 0; i < len; i++) { const c = str[i % str.length]; a[i] = c === 'X' ? 1 : c === 'x' ? 0.85 : c === 'o' ? 0.5 : 0; } rows[l.id] = a; });
  return { len, rows };
}

/* ---------- Musikrichtungen ---------- */
const GENRES = [
  { id: 'pop', name: 'Pop', bpm: 110, kit: 'akustik', prog: ['Am', 'F', 'C', 'G'], desc: 'Fröhlich und eingängig, wie im Radio.' },
  { id: 'hiphop', name: 'Hip-Hop', bpm: 90, kit: 'e808', prog: ['Am', 'Dm', 'F', 'Em'], desc: 'Lässiger Groove mit tiefem Bass.' },
  { id: 'house', name: 'House', bpm: 124, kit: 'house', prog: ['Am', 'G', 'F', 'G'], desc: 'Tanzmusik mit der Bassdrum auf jedem Schlag.' },
  { id: 'rock', name: 'Rock', bpm: 120, kit: 'akustik', prog: ['A5', 'F5', 'C5', 'G5'], desc: 'Laute Gitarren und ein kräftiges Schlagzeug.' },
  { id: 'lofi', name: 'Lo-Fi', bpm: 80, kit: 'lofi', prog: ['Dm7', 'G7', 'Cmaj7', 'Am7'], desc: 'Ruhig und gemütlich, gut zum Lernen.' },
  { id: 'reggaeton', name: 'Reggaeton', bpm: 95, kit: 'e808', prog: ['Am', 'F', 'G', 'Em'], desc: 'Der typische «Dembow»-Rhythmus aus Lateinamerika.' },
  { id: 'funk', name: 'Funk', bpm: 104, kit: 'akustik', prog: ['Am7', 'Am7', 'Dm7', 'Em7'], desc: 'Tanzbar und federnd, mit knackiger Gitarre und hüpfendem Bass.' },
  { id: 'trap', name: 'Trap', bpm: 140, kit: 'e808', prog: ['Am', 'Am', 'F', 'G'], desc: 'Schnelle Hi-Hats, langsamer Beat und ein dröhnender 808-Bass.' },
  { id: 'walzer', name: 'Walzer (3/4)', bpm: 132, kit: 'akustik', prog: ['Am', 'Dm', 'G', 'C'], sig: '3/4', desc: 'Drei Schläge pro Takt: eins-zwei-drei, eins-zwei-drei. Zum Tanzen im Dreivierteltakt.' }
];
const GENRE = Object.fromEntries(GENRES.map(g => [g.id, g]));
/* Taktarten: n Schläge pro Takt, d = Notenwert eines Schlags. Ein Takt hat n * 16/d Sechzehntel-Schritte. */
const SIGS = { '2/4': { n: 2, d: 4, name: '2/4', desc: 'Marsch' }, '3/4': { n: 3, d: 4, name: '3/4', desc: 'Walzer' }, '4/4': { n: 4, d: 4, name: '4/4', desc: 'Pop, Rock, Hip-Hop' }, '5/4': { n: 5, d: 4, name: '5/4', desc: 'ungerade, spannend' }, '6/8': { n: 6, d: 8, name: '6/8', desc: 'schaukelnd, Ballade' } };
const barLenOf = sig => { const s = SIGS[sig] || SIGS['4/4']; return s.n * 16 / s.d; };
const beatLenOf = sig => 16 / (SIGS[sig] || SIGS['4/4']).d;
/* Tonarten: alle Loops sind in A-Moll geschrieben und werden beim Einfügen verschoben */
const KEYS = [
  { id: 'am', name: 'A-Moll', root: 'A', shift: 0, major: 'C-Dur' },
  { id: 'hm', name: 'H-Moll', root: 'H', shift: 2, major: 'D-Dur' },
  { id: 'cm', name: 'C-Moll', root: 'C', shift: 3, major: 'Es-Dur' },
  { id: 'dm', name: 'D-Moll', root: 'D', shift: 5, major: 'F-Dur' },
  { id: 'em', name: 'E-Moll', root: 'E', shift: -5, major: 'G-Dur' },
  { id: 'fm', name: 'F-Moll', root: 'F', shift: -4, major: 'As-Dur' },
  { id: 'fism', name: 'Fis-Moll', root: 'Fis', shift: -3, major: 'A-Dur' },
  { id: 'gm', name: 'G-Moll', root: 'G', shift: -2, major: 'B-Dur' }
];
const KEY = Object.fromEntries(KEYS.map(k => [k.id, k]));
const keyOf = p => KEY[(p && p.key) || 'am'] || KEY.am;
const keyLabel = k => `${k.name} · Grundton ${k.root}`;
const L = []; // Loop-Bibliothek
function addLoop(genre, id, name, cat, kind, inst, data, role) { const sig = (GENRE[genre] && GENRE[genre].sig) || '4/4'; L.push({ id: genre + ':' + id, genre, name, cat, kind, inst, data, role, sig, bars: data.len / barLenOf(sig) }); }

(function buildLoops() {
  // POP
  let g = 'pop', P = GENRE.pop.prog;
  addLoop(g, 'beat', 'Pop-Beat', 'drums', 'drum', 'akustik', drum({ kick: 'x.......x.x.....', snare: '....x.......x...', hhc: 'x.x.x.x.x.x.x.x.' }), 'drumsMain');
  addLoop(g, 'intro', 'Pop-Intro (nur Hi-Hat)', 'drums', 'drum', 'akustik', drum({ kick: 'x.......x.......', hhc: 'x.o.x.o.x.o.x.o.' }), 'drumsIntro');
  addLoop(g, 'fill', 'Pop-Fill (Übergang)', 'drums', 'drum', 'akustik', drum({ kick: 'x.......x.......', snare: '....x.......xxxx', tom: '........xx.x....', hhc: 'x.x.x.x.........' }), 'drumsFill');
  addLoop(g, 'bass', 'Pop-Bass', 'bass', 'inst', 'synbass', bassLoop(P, 'r-r-r-r-r-r-r-o-'), 'bass');
  addLoop(g, 'piano', 'Pop-Klavier', 'chords', 'inst', 'piano', chordLoop(P, 'x-------x---x---'), 'chords');
  addLoop(g, 'pad', 'Pop-Fläche', 'chords', 'inst', 'pad', chordLoop(P, 'x---------------'), 'extra');
  addLoop(g, 'mel', 'Pop-Melodie', 'melody', 'inst', 'pluck', mel('E5:2 E5:2 D5:2 C5:2 A4:4 -:4  C5:2 C5:2 D5:2 E5:2 F5:4 E5:4  G5:4 E5:2 C5:2 D5:4 E5:4  D5:2 D5:2 B4:4 G4:4 -:4'), 'melody');
  addLoop(g, 'arp', 'Pop-Glocken-Arpeggio', 'melody', 'inst', 'bells', arpLoop(P, 'x.x.x.x.x.x.x.x.', '0120'), 'extra2');
  // HIP-HOP
  g = 'hiphop'; P = GENRE.hiphop.prog;
  addLoop(g, 'beat', 'Boom-Bap-Beat', 'drums', 'drum', 'e808', drum({ kick: 'x.........x..x..', snare: '....x.......x...', hhc: 'x.x.x.x.x.x.xox.' }), 'drumsMain');
  addLoop(g, 'trap', 'Trap-Hi-Hats', 'drums', 'drum', 'e808', drum({ kick: 'x......x..x.....', clap: '........x.......', hhc: 'xxx.xxxxx.xxxxxx', hho: '...x.......x....' }), 'drumsAlt');
  addLoop(g, 'intro', 'Hip-Hop-Intro', 'drums', 'drum', 'e808', drum({ hhc: 'x.x.x.x.x.x.x.x.', perc: '......x.......x.' }), 'drumsIntro');
  addLoop(g, 'fill', 'Hip-Hop-Fill', 'drums', 'drum', 'e808', drum({ kick: 'x.........x.x...', snare: '....x.......x.xx', clap: '............x...', hhc: 'x.x.x.x.x.x.....', crash: '' }), 'drumsFill');
  addLoop(g, 'bass', '808-Bass', 'bass', 'inst', 'b808', bassLoop(P, 'r---------r--r--', -12), 'bass');
  addLoop(g, 'keys', 'E-Piano-Akkorde', 'chords', 'inst', 'epiano', chordLoop(P, 'x-----.x-------.'), 'chords');
  addLoop(g, 'str', 'Streicher', 'chords', 'inst', 'strings', chordLoop(P, 'x---------------'), 'extra');
  addLoop(g, 'mel', 'Hip-Hop-Flöte', 'melody', 'inst', 'flute', mel('A5:6 G5:2 E5:4 -:4  F5:4 E5:2 D5:2 A4:8  C5:2 D5:2 F5:4 A5:4 G5:4  E5:8 D5:2 B4:2 -:4'), 'melody');
  // HOUSE
  g = 'house'; P = GENRE.house.prog;
  addLoop(g, 'beat', 'Four-on-the-Floor', 'drums', 'drum', 'house', drum({ kick: 'x...x...x...x...', clap: '....x.......x...', hho: '..x...x...x...x.', hhc: 'x.x.x.x.x.x.x.x.' }), 'drumsMain');
  addLoop(g, 'intro', 'House-Intro (nur Bassdrum)', 'drums', 'drum', 'house', drum({ kick: 'x...x...x...x...', hhc: '..x...x...x...x.' }), 'drumsIntro');
  addLoop(g, 'break', 'House-Break (ohne Bassdrum)', 'drums', 'drum', 'house', drum({ clap: '....x.......x...', hho: '..x...x...x...x.', perc: 'x.xxx.xxx.xxx.xx' }), 'drumsAlt');
  addLoop(g, 'fill', 'House-Wirbel', 'drums', 'drum', 'house', drum({ kick: 'x...x...x...x...', snare: '....x...x.x.xxxx', clap: '....x.......x...' }), 'drumsFill');
  addLoop(g, 'bass', 'Offbeat-Bass', 'bass', 'inst', 'synbass', bassLoop(P, '..r-..r-..r-..o-'), 'bass');
  addLoop(g, 'organ', 'House-Orgel', 'chords', 'inst', 'organ', chordLoop(P, '..x-..x-..x...x-', 12), 'chords');
  addLoop(g, 'pad', 'House-Fläche', 'chords', 'inst', 'pad', chordLoop(P, 'x---------------'), 'extra');
  addLoop(g, 'lead', 'House-Lead', 'melody', 'inst', 'lead', mel('A5:3 A5:3 C6:2 B5:3 A5:3 G5:2  G5:3 G5:3 B5:2 A5:3 G5:3 E5:2  F5:3 F5:3 A5:2 G5:3 F5:3 E5:2  D5:4 E5:4 G5:4 B5:4'), 'melody');
  addLoop(g, 'arp', 'House-Arpeggio', 'melody', 'inst', 'pluck', arpLoop(P, 'xxxxxxxxxxxxxxxx', '0122', 12), 'extra2');
  // ROCK
  g = 'rock'; P = GENRE.rock.prog;
  addLoop(g, 'beat', 'Rock-Beat', 'drums', 'drum', 'akustik', drum({ kick: 'x.....x.x.......', snare: '....X.......X...', hhc: 'x.x.x.x.x.x.x.x.' }), 'drumsMain');
  addLoop(g, 'ride', 'Rock-Becken-Beat', 'drums', 'drum', 'akustik', drum({ kick: 'x.......x.x.....', snare: '....X.......X...', hho: 'x.x.x.x.x.x.x.x.' }), 'drumsAlt');
  addLoop(g, 'intro', 'Rock-Intro (Toms)', 'drums', 'drum', 'akustik', drum({ kick: 'x.......x.......', tom: 'x..x..x.x..x..x.' }), 'drumsIntro');
  addLoop(g, 'fill', 'Rock-Fill', 'drums', 'drum', 'akustik', drum({ kick: 'x.......', snare: '....xxxx....xxxx', tom: '........xxxx....', crash: '' }), 'drumsFill');
  addLoop(g, 'bass', 'Rock-Bass', 'bass', 'inst', 'ebass', bassLoop(P, 'r-r-r-r-r-r-r-r-'), 'bass');
  addLoop(g, 'power', 'Power-Akkorde', 'chords', 'inst', 'egit', chordLoop(P, 'x-x-x-x-x-x-x-x-'), 'chords');
  addLoop(g, 'acou', 'Akustik-Gitarre', 'chords', 'inst', 'guitar', chordLoop(['Am', 'F', 'C', 'G'], 'x-x-.xx-.xx-x-x-'), 'extra');
  addLoop(g, 'riff', 'Gitarren-Riff', 'melody', 'inst', 'egit', mel('A3:2 A3:2 C4:2 A3:2 D4:2 A3:2 E4:4  F3:2 F3:2 A3:2 F3:2 C4:4 A3:4  C4:2 C4:2 E4:2 C4:2 G4:4 E4:4  G3:2 G3:2 B3:2 G3:2 D4:4 B3:4'), 'melody');
  addLoop(g, 'organ', 'Rock-Orgel', 'chords', 'inst', 'organ', chordLoop(['Am', 'F', 'C', 'G'], 'x---------------'), 'extra2');
  // LO-FI
  g = 'lofi'; P = GENRE.lofi.prog;
  addLoop(g, 'beat', 'Lo-Fi-Beat', 'drums', 'drum', 'lofi', drum({ kick: 'x......x..x.....', snare: '....x.......x...', hhc: 'x.o.x.o.x.o.x.oo' }), 'drumsMain');
  addLoop(g, 'intro', 'Lo-Fi-Shaker', 'drums', 'drum', 'lofi', drum({ perc: 'x.o.x.o.x.o.x.o.', hhc: '....x.......x...' }), 'drumsIntro');
  addLoop(g, 'fill', 'Lo-Fi-Fill', 'drums', 'drum', 'lofi', drum({ kick: 'x......x........', snare: '....x.......x.x.', tom: '..........x...x.', hhc: 'x.o.x.o.x.o.....' }), 'drumsFill');
  addLoop(g, 'bass', 'Lo-Fi-Bass', 'bass', 'inst', 'ebass', bassLoop(P, 'r-------..r-f-..'), 'bass');
  addLoop(g, 'keys', 'Lo-Fi-Klavier', 'chords', 'inst', 'epiano', chordLoop(P, 'x-------.....x--'), 'chords');
  addLoop(g, 'pad', 'Lo-Fi-Streicher', 'chords', 'inst', 'strings', chordLoop(P, 'x---------------'), 'extra');
  addLoop(g, 'mel', 'Lo-Fi-Glocken', 'melody', 'inst', 'bells', mel('A5:4 F5:2 E5:2 D5:8  -:2 B4:2 D5:2 F5:2 E5:8  -:4 G5:2 E5:2 C5:4 B4:4  C5:6 A4:2 -:8'), 'melody');
  addLoop(g, 'guit', 'Lo-Fi-Gitarre', 'melody', 'inst', 'guitar', arpLoop(P, 'x.x.x.x.x.x.x.x.', '0123', 0), 'extra2');
  // REGGAETON
  g = 'reggaeton'; P = GENRE.reggaeton.prog;
  addLoop(g, 'beat', 'Dembow-Beat', 'drums', 'drum', 'e808', drum({ kick: 'x...x...x...x...', snare: '...x..x....x..x.', hhc: 'x.x.x.x.x.x.x.x.' }), 'drumsMain');
  addLoop(g, 'perc', 'Dembow mit Perkussion', 'drums', 'drum', 'e808', drum({ kick: 'x...x...x...x...', snare: '...x..x....x..x.', perc: '..x...x...x...x.', clap: '...x..x....x..x.' }), 'drumsAlt');
  addLoop(g, 'intro', 'Reggaeton-Intro', 'drums', 'drum', 'e808', drum({ snare: '...x..x....x..x.', hhc: 'x.x.x.x.x.x.x.x.' }), 'drumsIntro');
  addLoop(g, 'fill', 'Reggaeton-Fill', 'drums', 'drum', 'e808', drum({ kick: 'x...x...x...x...', snare: '...x..x.xxxxxxxx', crash: '' }), 'drumsFill');
  addLoop(g, 'bass', 'Reggaeton-Bass', 'bass', 'inst', 'b808', bassLoop(P, 'r--.r--.r--.r--.', -12), 'bass');
  addLoop(g, 'chords', 'Pluck-Akkorde', 'chords', 'inst', 'pluck', chordLoop(P, 'x..x..x.x..x..x.'), 'chords');
  addLoop(g, 'pad', 'Reggaeton-Fläche', 'chords', 'inst', 'pad', chordLoop(P, 'x---------------'), 'extra');
  addLoop(g, 'lead', 'Reggaeton-Melodie', 'melody', 'inst', 'lead', mel('E5:3 E5:3 E5:2 D5:2 C5:2 D5:4  C5:3 C5:3 A4:2 C5:4 -:4  D5:3 D5:3 D5:2 E5:2 D5:2 B4:4  B4:3 B4:3 G4:2 E4:4 -:4'), 'melody');
  addLoop(g, 'marimba', 'Marimba-Muster', 'melody', 'inst', 'marimba', arpLoop(P, 'x.xx.xx.x.xx.xx.', '012', 12), 'extra2');

  /* ---- Mehr Auswahl (0.4.0) ---- */
  g = 'pop'; P = GENRE.pop.prog;
  addLoop(g, 'beat2', 'Pop-Beat mit Klatschen', 'drums', 'drum', 'akustik', drum({ kick: 'x.......x.x.....', clap: '....x.......x...', hhc: 'xoxoxoxoxoxoxoxo' }));
  addLoop(g, 'beat3', 'Pop-Beat halb so schnell', 'drums', 'drum', 'akustik', drum({ kick: 'x.........x.....', snare: '........x.......', hhc: 'x.x.x.x.x.x.x.x.' }));
  addLoop(g, 'bass2', 'Pop-Bass laufend', 'bass', 'inst', 'ebass', bassLoop(P, 'r.r.f.o.r.r.f.o.'));
  addLoop(g, 'gtr', 'Pop-Gitarre', 'chords', 'inst', 'guitar', chordLoop(['Am', 'F', 'C', 'G'], 'x-x.x-x.x-x.x-x.'));
  addLoop(g, 'parp', 'Pop-Klavier-Arpeggio', 'chords', 'inst', 'piano', arpLoop(P, 'x.x.x.x.x.x.x.x.', '0120', 0));
  addLoop(g, 'mel2', 'Pop-Melodie 2', 'melody', 'inst', 'lead', mel('A4:4 C5:4 E5:6 D5:2  C5:4 A4:4 F4:8  G4:4 C5:4 E5:4 G5:4  D5:6 B4:2 G4:8'));
  g = 'hiphop'; P = GENRE.hiphop.prog;
  addLoop(g, 'beat2', 'Hip-Hop-Beat locker', 'drums', 'drum', 'e808', drum({ kick: 'x......x.x......', snare: '....x.......x..o', hhc: 'x.x.x.xox.x.x.xo', perc: '..........x.....' }));
  addLoop(g, 'bass2', '808-Bass hüpfend', 'bass', 'inst', 'b808', bassLoop(P, 'r-----.r.r----o.', -12));
  addLoop(g, 'piano', 'Hip-Hop-Klavier', 'chords', 'inst', 'piano', chordLoop(P, 'x-------...x-...'));
  addLoop(g, 'bells', 'Hip-Hop-Glocken', 'melody', 'inst', 'bells', arpLoop(P, 'x...x...x...x.x.', '0212', 12));
  addLoop(g, 'mel2', 'Streicher-Melodie', 'melody', 'inst', 'strings', mel('E5:8 C5:8  D5:8 F5:8  A5:8 G5:4 F5:4  E5:16'));
  g = 'house'; P = GENRE.house.prog;
  addLoop(g, 'beat2', 'House-Beat mit Shaker', 'drums', 'drum', 'house', drum({ kick: 'x...x...x...x...', clap: '....x.......x...', perc: 'xxxxxxxxxxxxxxxx', hho: '..x...x...x...x.' }));
  addLoop(g, 'bass2', 'Rollender Bass', 'bass', 'inst', 'synbass', bassLoop(P, '.rr..rr..rr..ro.'));
  addLoop(g, 'piano', 'House-Klavier', 'chords', 'inst', 'piano', chordLoop(P, 'x..x..x...x..x..', 12));
  addLoop(g, 'hook', 'House-Hook', 'melody', 'inst', 'pluck', mel('E5:2 E5:2 -:2 A5:2 G5:2 E5:2 -:2 D5:2  D5:2 D5:2 -:2 G5:2 E5:2 D5:2 -:2 B4:2  C5:2 C5:2 -:2 F5:2 E5:2 C5:2 -:2 A4:2  B4:2 B4:2 -:2 D5:2 G5:4 -:4'));
  addLoop(g, 'str', 'House-Streicher', 'chords', 'inst', 'strings', chordLoop(P, 'x-------x-------'));
  g = 'rock'; P = GENRE.rock.prog;
  addLoop(g, 'beat2', 'Rock-Beat schnell', 'drums', 'drum', 'akustik', drum({ kick: 'x.x...x.x.x...x.', snare: '....X.......X...', hho: 'x.x.x.x.x.x.x.x.' }));
  addLoop(g, 'bass2', 'Rock-Bass mit Oktaven', 'bass', 'inst', 'ebass', bassLoop(P, 'r.o.r.o.r.o.r.o.'));
  addLoop(g, 'mute', 'Gedämpfte Gitarre', 'chords', 'inst', 'egit', chordLoop(P, 'x.xxx.xxx.xxx.x.'));
  addLoop(g, 'solo', 'Gitarren-Solo', 'melody', 'inst', 'egit', mel('A5:3 G5:1 E5:2 D5:2 C5:2 D5:2 E5:4  F5:3 E5:1 C5:2 A4:2 C5:4 A4:4  G5:2 E5:2 G5:2 A5:2 C6:4 A5:4  B5:4 A5:2 G5:2 D5:8', -12));
  addLoop(g, 'piano', 'Rock-Klavier', 'chords', 'inst', 'piano', chordLoop(['Am', 'F', 'C', 'G'], 'x.x.x.x.x.x.x.x.'));
  g = 'lofi'; P = GENRE.lofi.prog;
  addLoop(g, 'beat2', 'Lo-Fi-Beat verschlafen', 'drums', 'drum', 'lofi', drum({ kick: 'x.........x..x..', snare: '....x.......x...', hhc: 'o.x.o.x.o.x.o.xo', perc: '.......x........' }));
  addLoop(g, 'bass2', 'Lo-Fi-Bass weich', 'bass', 'inst', 'synbass', bassLoop(P, 'r---------r-----', -12));
  addLoop(g, 'arp', 'Lo-Fi-Arpeggio', 'chords', 'inst', 'epiano', arpLoop(P, 'x..x..x..x..x...', '0123', 12));
  addLoop(g, 'flute', 'Lo-Fi-Flöte', 'melody', 'inst', 'flute', mel('F5:6 E5:2 D5:4 C5:4  B4:8 D5:4 F5:4  E5:12 C5:4  A4:16'));
  addLoop(g, 'mar', 'Lo-Fi-Marimba', 'melody', 'inst', 'marimba', arpLoop(P, 'x.x...x.x...x.x.', '2103', 12));
  g = 'reggaeton'; P = GENRE.reggaeton.prog;
  addLoop(g, 'beat2', 'Dembow minimal', 'drums', 'drum', 'e808', drum({ kick: 'x...x...x...x...', snare: '...x..x....x..x.' }));
  addLoop(g, 'bass2', 'Reggaeton-Bass 2', 'bass', 'inst', 'synbass', bassLoop(P, 'r..r..r.r..r..r.'));
  addLoop(g, 'gtr', 'Reggaeton-Gitarre', 'chords', 'inst', 'guitar', arpLoop(P, 'x.xx.xx.x.xx.xx.', '0121', 0));
  addLoop(g, 'flute', 'Reggaeton-Flöte', 'melody', 'inst', 'flute', mel('A5:2 G5:2 E5:4 -:2 E5:2 G5:2 A5:2  F5:4 E5:2 C5:2 -:4 A4:4  G5:2 F5:2 D5:4 -:2 D5:2 E5:2 G5:2  E5:8 B4:4 -:4'));
  addLoop(g, 'piano', 'Reggaeton-Klavier', 'chords', 'inst', 'piano', chordLoop(P, 'x..x..x.x..x..x.'));
  // FUNK
  g = 'funk'; P = GENRE.funk.prog;
  addLoop(g, 'beat', 'Funk-Beat', 'drums', 'drum', 'akustik', drum({ kick: 'x..x..x...x..x..', snare: '....X..o.o..X...', hhc: 'xoxoxoxoxoxoxoxo' }), 'drumsMain');
  addLoop(g, 'beat2', 'Funk-Beat mit Becken', 'drums', 'drum', 'akustik', drum({ kick: 'x..x..x...x.....', snare: '....X..o....X.o.', hho: 'x.x.x.x.x.x.x.x.' }), 'drumsAlt');
  addLoop(g, 'intro', 'Funk-Intro (Hi-Hat)', 'drums', 'drum', 'akustik', drum({ hhc: 'xoxoxoxoxoxoxoxo', kick: 'x...............' }), 'drumsIntro');
  addLoop(g, 'fill', 'Funk-Fill', 'drums', 'drum', 'akustik', drum({ kick: 'x..x..x.........', snare: '....X...xoxoxxxx', tom: '........x.x.....' }), 'drumsFill');
  addLoop(g, 'bass', 'Funk-Bass', 'bass', 'inst', 'ebass', bassLoop(P, 'r..r.or.r..f.r.o'), 'bass');
  addLoop(g, 'gtr', 'Funk-Gitarre', 'chords', 'inst', 'guitar', chordLoop(P, 'x.xx.x.xx.x.x.x.', 12), 'chords');
  addLoop(g, 'organ', 'Funk-Orgel', 'chords', 'inst', 'organ', chordLoop(P, '..x-......x-....'), 'extra');
  addLoop(g, 'lead', 'Funk-Synth', 'melody', 'inst', 'lead', mel('A4:1 C5:1 -:1 D5:1 E5:2 -:2 G5:1 E5:1 -:2 D5:2 C5:2  A4:2 -:2 A4:1 C5:1 D5:2 E5:4 -:4  F5:2 E5:1 D5:1 -:2 C5:2 D5:4 -:4  G5:2 -:1 E5:1 D5:2 B4:2 E5:4 -:4'), 'melody');
  addLoop(g, 'epiano', 'Funk-E-Piano', 'chords', 'inst', 'epiano', chordLoop(P, 'x--x--.x--x.....'), 'extra2');
  // TRAP
  g = 'trap'; P = GENRE.trap.prog;
  addLoop(g, 'beat', 'Trap-Beat', 'drums', 'drum', 'e808', drum({ kick: 'x.....x...x.....', clap: '........x.......', hhc: 'xxxxxxx.xxxxxoxx' }), 'drumsMain');
  addLoop(g, 'beat2', 'Trap-Beat mit Rollen', 'drums', 'drum', 'e808', drum({ kick: 'x.....x..x......', clap: '........x.......', hhc: 'x.x.x.xxx.x.xxxx', hho: '...........x....' }), 'drumsAlt');
  addLoop(g, 'intro', 'Trap-Intro', 'drums', 'drum', 'e808', drum({ hhc: 'x.x.x.x.x.x.x.x.', perc: '......x.......x.' }), 'drumsIntro');
  addLoop(g, 'fill', 'Trap-Fill', 'drums', 'drum', 'e808', drum({ kick: 'x.....x.........', clap: '........x...xxxx', hhc: 'xxxxxxxxxxxxxxxx' }), 'drumsFill');
  addLoop(g, 'bass', 'Trap-808', 'bass', 'inst', 'b808', bassLoop(P, 'r-------..r-r---', -12), 'bass');
  addLoop(g, 'pad', 'Trap-Fläche', 'chords', 'inst', 'pad', chordLoop(P, 'x---------------'), 'chords');
  addLoop(g, 'bells', 'Trap-Glocken', 'melody', 'inst', 'bells', mel('E5:3 E5:3 C5:2 A4:4 -:4  E5:3 E5:3 F5:2 E5:4 -:4  F5:3 F5:3 E5:2 C5:4 -:4  D5:3 D5:3 B4:2 G4:4 -:4'), 'melody');
  addLoop(g, 'pluck', 'Trap-Pluck', 'melody', 'inst', 'pluck', arpLoop(P, 'x..x..x.x..x..x.', '0210', 12), 'extra');
  addLoop(g, 'str', 'Trap-Streicher', 'chords', 'inst', 'strings', chordLoop(P, 'x-------x-------', -12), 'extra2');
  // WALZER (3/4): ein Takt = 12 Sechzehntel
  g = 'walzer'; P = GENRE.walzer.prog;
  addLoop(g, 'beat', 'Walzer-Beat', 'drums', 'drum', 'akustik', drum({ kick: 'x...........', snare: '....o...o...', hhc: 'x...x...x...' }, 1, 12), 'drumsMain');
  addLoop(g, 'beat2', 'Walzer mit Becken', 'drums', 'drum', 'akustik', drum({ kick: 'x...........', snare: '....x...x...', hho: 'x...x...x...' }, 1, 12), 'drumsAlt');
  addLoop(g, 'intro', 'Walzer-Intro', 'drums', 'drum', 'akustik', drum({ kick: 'x...........', hhc: '....x...x...' }, 1, 12), 'drumsIntro');
  addLoop(g, 'fill', 'Walzer-Fill', 'drums', 'drum', 'akustik', drum({ kick: 'x...........', snare: '....x.x.xxxx', tom: '......x.x...' }, 1, 12), 'drumsFill');
  addLoop(g, 'bass', 'Walzer-Bass', 'bass', 'inst', 'ebass', bassLoop(P, 'r---........'), 'bass');
  addLoop(g, 'bass2', 'Walzer-Bass laufend', 'bass', 'inst', 'ebass', bassLoop(P, 'r---f---o---'));
  addLoop(g, 'piano', 'Walzer-Klavier (um-pa-pa)', 'chords', 'inst', 'piano', chordLoop(P, '....x-..x-..'), 'chords');
  addLoop(g, 'str', 'Walzer-Streicher', 'chords', 'inst', 'strings', chordLoop(P, 'x-----------'), 'extra');
  addLoop(g, 'organ', 'Drehorgel', 'chords', 'inst', 'organ', chordLoop(P, '....x...x...', 12));
  addLoop(g, 'mel', 'Walzer-Melodie', 'melody', 'inst', 'flute', mel('E5:4 A5:4 C6:4  D6:8 A5:4  B5:4 G5:4 D5:4  E5:12', 0, 12), 'melody');
  addLoop(g, 'bells', 'Walzer-Glocken', 'melody', 'inst', 'bells', arpLoop(P, 'x...x...x...', '012', 12), 'extra2');
})();
const LOOP = Object.fromEntries(L.map(l => [l.id, l]));

/* ---------- Vorlagen (fertige Songs) ---------- */
const SECTION_COLORS = { Intro: '#4fb3ff', Strophe: '#66d17a', Refrain: '#ffc947', Bridge: '#c38bff', Break: '#c38bff', Outro: '#ff8a65' };
function buildTemplate(genreId, title) {
  const G = GENRE[genreId];
  const loops = L.filter(l => l.genre === genreId);
  const role = r => loops.find(l => l.role === r);
  const mk = (name, kind, opt) => ({ id: uid(), name, kind, inst: opt.inst || 'piano', kit: opt.kit || G.kit, color: opt.color, vol: opt.vol || 0.78, pan: opt.pan || 0, mute: false, solo: false, fx: opt.fx || [], clips: [] });
  const tD = mk('Schlagzeug', 'drum', { color: CAT.drums.color });
  const tB = mk('Bass', 'inst', { inst: role('bass').inst, color: CAT.bass.color, vol: 0.8 });
  const tC = mk('Akkorde', 'inst', { inst: role('chords').inst, color: CAT.chords.color, vol: 0.7 });
  const tM = mk('Melodie', 'inst', { inst: role('melody').inst, color: CAT.melody.color, vol: 0.72 });
  const ex = role('extra');
  const tE = mk(ex.name.replace(/^(Pop|House|Lo-Fi|Reggaeton|Rock|Hip-Hop|Funk|Trap|Walzer)-/, ''), 'inst', { inst: ex.inst, color: CAT.extra.color, vol: 0.55 });
  const BLn = barLenOf(G.sig || '4/4');
  const put = (t, loop, bar, bars) => { if (!loop) return; t.clips.push({ id: uid(), start: bar * BLn, len: bars * BLn, name: loop.name, color: t.color, src: loop.id, data: clone(loop.data) }); };
  const sections = [];
  let bar = 0;
  const sec = (name, bars, fn) => { sections.push({ id: uid(), start: bar * BLn, len: bars * BLn, name }); fn(bar, bars); bar += bars; };
  sec('Intro', 4, (b, n) => { put(tD, role('drumsIntro'), b, n); put(tC, role('chords'), b, n); put(tE, ex, b, n); });
  sec('Strophe', 8, (b, n) => { put(tD, role('drumsMain'), b, n - 1); put(tD, role('drumsFill'), b + n - 1, 1); put(tB, role('bass'), b, n); put(tC, role('chords'), b, n); });
  sec('Refrain', 8, (b, n) => { put(tD, role('drumsAlt') || role('drumsMain'), b, n); put(tB, role('bass'), b, n); put(tC, role('chords'), b, n); put(tM, role('melody'), b, n); put(tE, ex, b, n); });
  sec('Break', 4, (b, n) => { put(tD, role('drumsIntro'), b, n); put(tE, ex, b, n); put(tM, role('melody'), b, n); });
  sec('Refrain', 8, (b, n) => { put(tD, role('drumsMain'), b, n); put(tB, role('bass'), b, n); put(tC, role('chords'), b, n); put(tM, role('melody'), b, n); put(tE, ex, b, n); });
  const tracks = [tD, tB, tC, tM, tE];
  if (genreId === 'rock') { tC.fx = []; }
  if (genreId === 'lofi') { tC.fx = [mkFx('lofi', { crush: 0.25, dull: 0.5, mix: 0.6 })]; tM.fx = [mkFx('reverb', { size: 0.6, mix: 0.35 })]; }
  if (genreId === 'house') { tM.fx = [mkFx('delay', { time: 2, fb: 0.35, mix: 0.25 })]; }
  return { id: uid(), name: title || (G.name + '-Song'), bpm: G.bpm, sig: G.sig || '4/4', bars: Math.max(32, bar + 4), tracks, sections, loop: { on: false, start: 0, end: bar * BLn }, genre: genreId, key: 'am', created: Date.now() };
}
function blankProject(name) { return { id: uid(), name: name || 'Mein Song', bpm: 110, bars: 32, tracks: [], sections: [], loop: { on: false, start: 0, end: 64 }, key: 'am', sig: '4/4', created: Date.now() }; }
/* Noten eines Loops in eine andere Tonart verschieben */
function loopData(loop, keyId) { const d = clone(loop.data); const sh = (KEY[keyId] || KEY.am).shift; if (loop.kind === 'inst' && sh) d.notes.forEach(n => n[2] += sh); return d; }

/* ---------- Effekte ---------- */
const FX_DEFS = {
  reverb: { name: 'Hall', group: 'Raum', desc: 'Lässt den Klang klingen wie in einer grossen Halle oder Kirche.', params: [['size', 'Raumgrösse', 0.5], ['mix', 'Menge', 0.35]] },
  delay: { name: 'Echo', group: 'Raum', desc: 'Wiederholt den Klang immer leiser, wie ein Echo in den Bergen.', params: [['time', 'Abstand', 1, ['1/16', '1/8', '3/16', '1/4', '3/8']], ['fb', 'Wiederholungen', 0.4], ['mix', 'Menge', 0.3]] },
  filter: { name: 'Filter', group: 'Klangfarbe', desc: 'Schneidet hohe oder tiefe Töne weg. Mit «Bewegung» wird der Filter automatisch hin und her gedreht.', params: [['mode', 'Art', 0, ['Tiefpass', 'Hochpass', 'Bandpass']], ['freq', 'Frequenz', 0.6], ['res', 'Resonanz', 0.2], ['lfo', 'Bewegung', 0, ['Aus', 'An']], ['rate', 'Tempo', 0.4], ['depth', 'Stärke', 0.6]], mod: true },
  transpose: { name: 'Transposer', group: 'Noten', desc: 'Verschiebt alle Töne der Spur höher oder tiefer, ohne dass du die Noten neu schreiben musst. +12 ist genau eine Oktave höher. Bei Audio-Spuren wird der Sound dabei auch schneller oder langsamer.', params: [['semi', 'Halbtöne', 0.5, null, 24, 'semi']], notFor: ['drum'] },
  voicepitch: { name: 'Stimmhöhe', group: 'Stimme', desc: 'Macht eine Stimme höher oder tiefer, ohne dass sie schneller oder langsamer wird. Tief klingt wie ein Monster, hoch wie eine Maus.', params: [['semi', 'Halbtöne', 0.5, null, 24, 'semi']], onlyFor: ['audio'] },
  mastering: { name: 'Mastering', group: 'Master', desc: 'Die Endbearbeitung für den ganzen Song: etwas lauter, klarer und gleichmässiger. Profis machen das ganz am Schluss.', params: [['amount', 'Stärke', 0.5], ['tone', 'Klang', 0.5], ['width', 'Breite', 0.5], ['loud', 'Lautheit', 0.4]], onlyFor: ['master'] },
  autotune: { name: 'Auto-Tune', group: 'Stimme', desc: 'Zieht gesungene Töne automatisch auf den nächsten passenden Ton. Wenig Stärke klingt natürlich, ganz viel Stärke klingt wie ein Roboter.', params: [['speed', 'Stärke', 0.7], ['scale', 'Töne', 0, ['A-Moll', 'Alle Töne']]], onlyFor: ['audio'] },
  wam: { name: 'Web-Plugin', group: 'Web-Plugins', desc: 'Ein Effekt aus dem Internet (Web Audio Module). Braucht Internet und läuft in der Datei AL-DAW.html.', params: [] },
  duck: { name: 'Ducker (Sidechain)', group: 'Lautstärke', desc: 'Macht diese Spur automatisch kurz leiser, sobald auf einer anderen Spur etwas spielt, zum Beispiel ein Klatschen oder Hi-Hats. So hört man das Klatschen besser, und die Musik «atmet» im Takt. Profis nennen das Sidechain-Kompressor.', params: [['amount', 'Wie stark', 0.6], ['sens', 'Empfindlich', 0.6], ['attack', 'Ducken', 0.15], ['release', 'Zurückkommen', 0.4]] },
  eq: { name: 'Equalizer', group: 'Klangfarbe', desc: 'Macht Tiefen, Mitten oder Höhen lauter oder leiser. Wie die Bass- und Höhenregler am Radio.', params: [['low', 'Tiefen', 0.5], ['mid', 'Mitten', 0.5], ['high', 'Höhen', 0.5]] },
  dist: { name: 'Verzerrung', group: 'Klangfarbe', desc: 'Macht den Klang rau und kratzig, wie bei einer E-Gitarre.', params: [['drive', 'Stärke', 0.4], ['tone', 'Helligkeit', 0.6], ['mix', 'Menge', 0.8]] },
  lofi: { name: 'Lo-Fi', group: 'Klangfarbe', desc: 'Lässt den Klang alt und kaputt klingen, wie von einer Kassette oder einem alten Computer.', params: [['crush', 'Körnig', 0.4], ['dull', 'Dumpf', 0.4], ['mix', 'Menge', 0.7]] },
  tremolo: { name: 'Tremolo', group: 'Bewegung', desc: 'Macht den Klang automatisch lauter und leiser oder schiebt ihn von links nach rechts.', params: [['mode', 'Art', 0, ['Lautstärke', 'Links-Rechts']], ['rate', 'Tempo', 0.5], ['depth', 'Stärke', 0.6]], mod: true },
  chorus: { name: 'Chorus', group: 'Bewegung', desc: 'Lässt einen Klang klingen, als würden mehrere gleichzeitig spielen. Breit und schwebend.', params: [['rate', 'Tempo', 0.4], ['depth', 'Stärke', 0.6], ['mix', 'Menge', 0.5]], mod: true }
};
function mkFx(type, over) { const d = FX_DEFS[type]; const p = {}; d.params.forEach(([k, , v]) => p[k] = v); Object.assign(p, over || {}); return { id: uid(), type, on: true, p }; }

/* ---------- Voreinstellungen für Mastering und Stimm-Effekte ---------- */
const MASTER_PRESETS = {
  'Natürlich': { amount: 0.35, tone: 0.5, width: 0.5, loud: 0.3 },
  'Laut (Pop)': { amount: 0.7, tone: 0.58, width: 0.55, loud: 0.75 },
  'Warm': { amount: 0.45, tone: 0.32, width: 0.45, loud: 0.4 },
  'Hell und klar': { amount: 0.45, tone: 0.72, width: 0.55, loud: 0.45 },
  'Breit': { amount: 0.4, tone: 0.55, width: 0.85, loud: 0.4 }
};
const semiVal = s => (s + 12) / 24;
const VOICE_PRESETS = {
  'Roboter': [['autotune', { speed: 1, scale: 1 }], ['chorus', { rate: 0.2, depth: 0.3, mix: 0.3 }], ['lofi', { crush: 0.25, dull: 0.2, mix: 0.35 }]],
  'Monster': [['voicepitch', { semi: semiVal(-7) }], ['dist', { drive: 0.25, tone: 0.35, mix: 0.5 }], ['reverb', { size: 0.5, mix: 0.25 }]],
  'Mausstimme': [['voicepitch', { semi: semiVal(8) }], ['eq', { low: 0.35, mid: 0.5, high: 0.65 }]],
  'Radio': [['filter', { mode: 2, freq: 0.55, res: 0.25, lfo: 0 }], ['dist', { drive: 0.2, tone: 0.5, mix: 0.4 }]],
  'Halle': [['reverb', { size: 0.95, mix: 0.55 }]],
  'Echo am Berg': [['delay', { time: 3, fb: 0.55, mix: 0.4 }], ['reverb', { size: 0.6, mix: 0.2 }]],
  'Ausserirdisch': [['voicepitch', { semi: semiVal(3) }], ['tremolo', { mode: 0, rate: 0.75, depth: 0.7 }], ['chorus', { rate: 0.6, depth: 0.8, mix: 0.5 }]]
};

/* ---------- Hilfsfunktionen ---------- */
function uid() { return Math.random().toString(36).slice(2, 10); }
function clone(o) { return JSON.parse(JSON.stringify(o)); }
