/* ================= AL-DAW Audio-Engine ================= */
const Eng = (() => {
  let ctx = null, master, limiter, masterMeter, exportDest, previewBus, metroGain, masterBus;
  const trackNodes = {};       // trackId -> nodes
  const voices = new Set();    // laufende Stimmen {gain, srcs, tag}
  const buffers = {};          // soundId -> AudioBuffer
  const peaks = {};            // soundId -> Float32Array
  let noiseBuf = null;
  const ksCache = {};          // Karplus-Strong Puffer
  const waves = {};

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    const AC = window.AudioContext || window.webkitAudioContext;
    ctx = new AC({ latencyHint: Eng.perf ? 'playback' : 'interactive' });
    buildMasterChain(ctx.destination);
    try { exportDest = ctx.createMediaStreamDestination(); limiter.connect(exportDest); } catch (e) { exportDest = null; }
    // Rauschen
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // Wellenformen
    waves.piano = mkWave([0, 1, 0.55, 0.32, 0.22, 0.12, 0.08, 0.05, 0.03, 0.02]);
    waves.organ = mkWave([0, 1, 0.8, 0.6, 0.45, 0, 0.3, 0, 0.25]);
    waves.epiano = mkWave([0, 1, 0.12, 0.04, 0.02]);
    waves.marimba = mkWave([0, 1, 0, 0, 0.35, 0, 0, 0, 0, 0, 0.1]);
    BuiltinSounds.forEach(s => { buffers[s.id] = s.make(ctx); calcPeaks(s.id); });
    return ctx;
  }
  function buildMasterChain(dest) {
    master = ctx.createGain(); master.gain.value = 0.85;
    limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -6; limiter.knee.value = 4; limiter.ratio.value = 12;
    limiter.attack.value = 0.003; limiter.release.value = 0.15;
    masterMeter = ctx.createAnalyser(); masterMeter.fftSize = 512;
    master.connect(limiter); limiter.connect(masterMeter); masterMeter.connect(dest);
    masterBus = ctx.createGain(); masterBus.connect(master); // Summe aller Spuren -> (Master-Spur) -> master
    previewBus = ctx.createGain(); previewBus.gain.value = 0.8; previewBus.connect(master);
    metroGain = ctx.createGain(); metroGain.gain.value = 0.5; metroGain.connect(master);
  }
  function mkWave(h) { const re = new Float32Array(h.length), im = new Float32Array(h.length); for (let i = 1; i < h.length; i++) im[i] = h[i]; return ctx.createPeriodicWave(re, im); }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const now = () => ctx ? ctx.currentTime : 0;

  /* ---------- Stimmen-Verwaltung ---------- */
  function regVoice(gain, srcs, tag, endT) {
    const v = { gain, srcs, tag, endT };
    voices.add(v);
    if (Eng.voiceLimit && voices.size > Eng.voiceLimit) { // Leistungs-Modus: älteste Stimme leise beenden
      for (const o of voices) { if (o === v || o.tag === 'metro') continue; try { const t = now(); o.gain.gain.cancelScheduledValues(t); o.gain.gain.setTargetAtTime(0.0001, t, 0.02); o.srcs.forEach(s => { try { s.stop(t + 0.12); } catch (e) {} }); } catch (e) {} voices.delete(o); break; }
    }
    const last = srcs[srcs.length - 1];
    if (last) last.onended = () => { voices.delete(v); try { gain.disconnect(); } catch (e) {} };
    return v;
  }
  function stopVoices(tag) {
    const t = now();
    voices.forEach(v => {
      if (tag && v.tag !== tag) return;
      try { v.gain.gain.cancelScheduledValues(t); v.gain.gain.setValueAtTime(v.gain.gain.value, t); v.gain.gain.linearRampToValueAtTime(0, t + 0.04); } catch (e) {}
      v.srcs.forEach(s => { try { s.stop(t + 0.06); } catch (e) {} });
      voices.delete(v);
    });
  }

  /* ---------- Hüllkurve ---------- */
  function env(g, t, a, peak, dec, sus, durEnd, rel) {
    const p = g.gain;
    p.setValueAtTime(0.0001, t);
    p.linearRampToValueAtTime(peak, t + a);
    if (dec > 0) p.setTargetAtTime(peak * sus, t + a, dec / 3);
    if (durEnd != null) { p.setTargetAtTime(0.0001, Math.max(durEnd, t + a), rel / 4); }
  }
  function releaseAt(g, srcs, t, rel) {
    try { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0.0001, t, rel / 4); } catch (e) {}
    srcs.forEach(s => { try { s.stop(t + rel + 0.05); } catch (e) {} });
  }

  /* ---------- Karplus-Strong (Gitarre / Bass) ---------- */
  function ksBuffer(midi, bright, len) {
    const key = midi + ':' + bright;
    if (ksCache[key]) return ksCache[key];
    const sr = ctx.sampleRate, f = mtof(midi);
    const n = Math.floor(sr * len);
    const buf = ctx.createBuffer(1, n, sr), out = buf.getChannelData(0);
    const N = Math.max(2, Math.round(sr / f));
    const line = new Float32Array(N);
    // Anschlag: gefiltertes Rauschen
    let lp = 0;
    for (let i = 0; i < N; i++) { const r = Math.random() * 2 - 1; lp = lp + (r - lp) * (0.35 + bright * 0.6); line[i] = lp; }
    const damp = 0.996 - (midi < 45 ? 0 : 0.0008) + bright * 0.003;
    let idx = 0, prev = 0;
    for (let i = 0; i < n; i++) {
      const cur = line[idx];
      const nv = (cur * (0.5 + bright * 0.18) + prev * (0.5 - bright * 0.18)) * damp;
      prev = cur; line[idx] = nv; out[i] = cur; idx++; if (idx >= N) idx = 0;
    }
    ksCache[key] = buf; return buf;
  }
  function distCurve(amount) {
    const k = amount, n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = (1 + k) * x / (1 + k * Math.abs(x)); }
    return c;
  }
  const curveCache = {};
  function curve(a) { const k = Math.round(a); return curveCache[k] || (curveCache[k] = distCurve(k)); }

  /* ---------- Instrumente ---------- */
  // jede Funktion: (dest, t, midi, dur|null, vel) -> {gain, srcs, rel}
  const INST = {
    piano(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(16000, f * 9 + 800), t); lp.frequency.setTargetAtTime(f * 3 + 400, t, 0.4);
      const o = ctx.createOscillator(); o.setPeriodicWave(waves.piano); o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.setPeriodicWave(waves.piano); o2.frequency.value = f; o2.detune.value = 4;
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(dest);
      const decay = Math.max(0.6, 3.2 - (m - 48) * 0.04);
      const p = 0.17 * vel;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p, t + 0.004);
      g.gain.setTargetAtTime(p * 0.25, t + 0.004, 0.25); g.gain.setTargetAtTime(0.0001, t + 0.5, decay / 2.5);
      o.start(t); o2.start(t);
      return { gain: g, srcs: [o, o2], rel: 0.25, f };
    },
    epiano(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain();
      const car = ctx.createOscillator(); car.setPeriodicWave(waves.epiano); car.frequency.value = f;
      const mod = ctx.createOscillator(); mod.frequency.value = f * 1; const mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 2.2 * vel, t); mg.gain.setTargetAtTime(f * 0.15, t, 0.12);
      const bell = ctx.createOscillator(); bell.frequency.value = f * 7; const bg = ctx.createGain();
      bg.gain.setValueAtTime(0.03 * vel, t); bg.gain.setTargetAtTime(0.0001, t, 0.05);
      mod.connect(mg); mg.connect(car.frequency); car.connect(g); bell.connect(bg); bg.connect(g); g.connect(dest);
      const p = 0.2 * vel;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(p, t + 0.004); g.gain.setTargetAtTime(p * 0.4, t + 0.01, 0.4); g.gain.setTargetAtTime(0.0001, t + 0.8, 1.2);
      car.start(t); mod.start(t); bell.start(t);
      return { gain: g, srcs: [mod, bell, car], rel: 0.3, f };
    },
    organ(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain();
      const o = ctx.createOscillator(); o.setPeriodicWave(waves.organ); o.frequency.value = f;
      const vib = ctx.createOscillator(); vib.frequency.value = 6; const vg = ctx.createGain(); vg.gain.value = 3;
      vib.connect(vg); vg.connect(o.detune); o.connect(g); g.connect(dest);
      env(g, t, 0.01, 0.12 * vel, 0, 1, null, 0.08);
      o.start(t); vib.start(t);
      return { gain: g, srcs: [vib, o], rel: 0.08, f };
    },
    guitar(dest, t, m, dur, vel) {
      const s = ctx.createBufferSource(); s.buffer = ksBuffer(m, 0.25, 2.5);
      const g = ctx.createGain(), lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200;
      s.connect(lp); lp.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0.55 * vel, t);
      s.start(t);
      return { gain: g, srcs: [s], rel: 0.12, f: mtof(m) };
    },
    egit(dest, t, m, dur, vel) {
      const s = ctx.createBufferSource(); s.buffer = ksBuffer(m, 0.6, 3);
      const pre = ctx.createGain(); pre.gain.value = 3;
      const ws = ctx.createWaveShaper(); ws.curve = curve(40); ws.oversample = 'none';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 0.8;
      const g = ctx.createGain();
      s.connect(pre); pre.connect(ws); ws.connect(lp); lp.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11 * vel, t + 0.005); g.gain.setTargetAtTime(0.07 * vel, t + 0.01, 0.5);
      s.start(t);
      return { gain: g, srcs: [s], rel: 0.1, f: mtof(m) };
    },
    ebass(dest, t, m, dur, vel) {
      const s = ctx.createBufferSource(); s.buffer = ksBuffer(m, 0.15, 2.5);
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1100;
      const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = mtof(m); const sg = ctx.createGain();
      sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.18 * vel, t + 0.01); sg.gain.setTargetAtTime(0.08 * vel, t + 0.02, 0.4);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.9 * vel, t);
      s.connect(lp); lp.connect(g); sub.connect(sg); sg.connect(g); g.connect(dest);
      s.start(t); sub.start(t);
      return { gain: g, srcs: [s, sub], rel: 0.08, f: mtof(m) };
    },
    synbass(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'square'; o2.frequency.value = f / 2;
      const o2g = ctx.createGain(); o2g.gain.value = 0.5;
      lp.type = 'lowpass'; lp.Q.value = 6; lp.frequency.setValueAtTime(180, t); lp.frequency.linearRampToValueAtTime(1500 * vel + 300, t + 0.01); lp.frequency.setTargetAtTime(260, t + 0.01, 0.12);
      o.connect(lp); o2.connect(o2g); o2g.connect(lp); lp.connect(g); g.connect(dest);
      env(g, t, 0.005, 0.2 * vel, 0.3, 0.75, null, 0.06);
      o.start(t); o2.start(t);
      return { gain: g, srcs: [o, o2], rel: 0.06, f };
    },
    b808(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain();
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
      const ws = ctx.createWaveShaper(); ws.curve = curve(3);
      o.connect(ws); ws.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.55 * vel, t + 0.005); g.gain.setTargetAtTime(0.0001, t + 0.15, 0.6);
      o.start(t);
      return { gain: g, srcs: [o], rel: 0.1, f };
    },
    lead(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      const a = ctx.createOscillator(), b = ctx.createOscillator(); a.type = b.type = 'sawtooth';
      a.frequency.value = b.frequency.value = f; a.detune.value = -8; b.detune.value = 8;
      const vib = ctx.createOscillator(); vib.frequency.value = 5.5; const vg = ctx.createGain();
      vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(12, t + 0.4);
      vib.connect(vg); vg.connect(a.detune); vg.connect(b.detune);
      lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(600, t); lp.frequency.linearRampToValueAtTime(4200, t + 0.03); lp.frequency.setTargetAtTime(2200, t + 0.03, 0.2);
      a.connect(lp); b.connect(lp); lp.connect(g); g.connect(dest);
      env(g, t, 0.01, 0.09 * vel, 0.2, 0.8, null, 0.12);
      a.start(t); b.start(t); vib.start(t);
      return { gain: g, srcs: [vib, a, b], rel: 0.12, f };
    },
    pad(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 1400; lp.Q.value = 0.7;
      const os = [-11, 0, 9].map(d => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; o.connect(lp); return o; });
      lp.connect(g); g.connect(dest);
      env(g, t, 0.45, 0.1 * vel, 0, 1, null, 0.9);
      os.forEach(o => o.start(t));
      return { gain: g, srcs: os, rel: 0.9, f };
    },
    strings(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 2600;
      const vib = ctx.createOscillator(); vib.frequency.value = 5; const vg = ctx.createGain(); vg.gain.value = 8; vib.connect(vg);
      const os = [-6, 6].map(d => { const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = d; vg.connect(o.detune); o.connect(lp); return o; });
      lp.connect(g); g.connect(dest);
      env(g, t, 0.18, 0.11 * vel, 0, 1, null, 0.4);
      os.forEach(o => o.start(t)); vib.start(t);
      return { gain: g, srcs: [vib, ...os], rel: 0.4, f };
    },
    pluck(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain(), lp = ctx.createBiquadFilter();
      const a = ctx.createOscillator(); a.type = 'square'; a.frequency.value = f;
      const b = ctx.createOscillator(); b.type = 'sawtooth'; b.frequency.value = f; b.detune.value = 7;
      lp.type = 'lowpass'; lp.Q.value = 4; lp.frequency.setValueAtTime(5000, t); lp.frequency.setTargetAtTime(500, t, 0.08);
      a.connect(lp); b.connect(lp); lp.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * vel, t + 0.003); g.gain.setTargetAtTime(0.0001, t + 0.004, 0.18);
      a.start(t); b.start(t);
      return { gain: g, srcs: [a, b], rel: 0.1, f };
    },
    bells(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain();
      const car = ctx.createOscillator(); car.frequency.value = f;
      const mod = ctx.createOscillator(); mod.frequency.value = f * 3.5; const mg = ctx.createGain();
      mg.gain.setValueAtTime(f * 1.5, t); mg.gain.setTargetAtTime(f * 0.2, t, 0.3);
      mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13 * vel, t + 0.002); g.gain.setTargetAtTime(0.0001, t + 0.003, 0.7);
      car.start(t); mod.start(t);
      return { gain: g, srcs: [mod, car], rel: 0.5, f };
    },
    marimba(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain();
      const o = ctx.createOscillator(); o.setPeriodicWave(waves.marimba); o.frequency.value = f;
      o.connect(g); g.connect(dest);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.25 * vel, t + 0.002); g.gain.setTargetAtTime(0.0001, t + 0.003, 0.16);
      o.start(t);
      return { gain: g, srcs: [o], rel: 0.1, f };
    },
    flute(dest, t, m, dur, vel) {
      const f = mtof(m), g = ctx.createGain();
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = f;
      const o2 = ctx.createOscillator(); o2.type = 'sine'; o2.frequency.value = f * 2; const o2g = ctx.createGain(); o2g.gain.value = 0.12;
      const vib = ctx.createOscillator(); vib.frequency.value = 5; const vg = ctx.createGain();
      vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(14, t + 0.35); vib.connect(vg); vg.connect(o.detune);
      const n = ctx.createBufferSource(); n.buffer = noiseBuf; n.loop = true; const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 2;
      const ng = ctx.createGain(); ng.gain.value = 0.05;
      o.connect(g); o2.connect(o2g); o2g.connect(g); n.connect(bp); bp.connect(ng); ng.connect(g); g.connect(dest);
      env(g, t, 0.06, 0.16 * vel, 0.2, 0.85, null, 0.12);
      o.start(t); o2.start(t); vib.start(t); n.start(t, Math.random());
      return { gain: g, srcs: [vib, n, o2, o], rel: 0.12, f };
    }
  };

  /* ---------- FM-Synthesizer (einstellbar) ---------- */
  const FM_RATIOS = [0.5, 1, 1.5, 2, 3, 3.5, 4, 5, 7];
  const ex = (v, a, b) => a * Math.pow(b / a, v); // 0..1 exponentiell
  INST.fm = (dest, t, m, dur, vel, P) => {
    P = P || {};
    const f = mtof(m), g = ctx.createGain();
    const car = ctx.createOscillator(); car.type = ['sine', 'triangle', 'square', 'sawtooth'][P.wave | 0] || 'sine'; car.frequency.value = f;
    const mod = ctx.createOscillator(); mod.frequency.value = f * FM_RATIOS[Math.round((P.ratio == null ? 0.125 : P.ratio) * 8)];
    const mg = ctx.createGain();
    const idx = (P.index == null ? 0.4 : P.index) * 12 * f, md = ex(P.mdecay == null ? 0.4 : P.mdecay, 0.02, 2.5);
    mg.gain.setValueAtTime(idx, t); mg.gain.setTargetAtTime(idx * 0.12, t, md / 3);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); g.connect(dest);
    const a = ex(P.attack == null ? 0.05 : P.attack, 0.002, 1.5), d = ex(P.decay == null ? 0.4 : P.decay, 0.05, 3), s = P.sustain == null ? 0.5 : P.sustain;
    const peak = (car.type === 'square' || car.type === 'sawtooth' ? 0.08 : 0.16) * vel;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(Math.max(0.0001, peak * s), t + a, d / 3);
    car.start(t); mod.start(t);
    return { gain: g, srcs: [mod, car], rel: ex(P.release == null ? 0.3 : P.release, 0.02, 3), f };
  };

  /* ---------- Web Audio Modules (WAM 2.0) ---------- */
  const WAM_SDK = 'https://cdn.jsdelivr.net/npm/@webaudiomodules/sdk@0.0.12/dist/index.js';
  let wamHostP = null;
  const wamInst = {}; // trackId -> {url, inst, status, error}
  function wamHost() {
    if (!wamHostP) wamHostP = import(WAM_SDK).then(sdk => sdk.initializeWamHost(ctx)).then(r => r[0]).catch(e => { wamHostP = null; throw e; });
    return wamHostP;
  }
  async function loadWam(url, state) {
    const gid = await wamHost();
    const mod = await import(url);
    const W = mod.default; if (!W || !W.createInstance) throw new Error('Das ist kein Web-Audio-Modul.');
    const inst = await W.createInstance(gid, ctx, state || undefined);
    return inst;
  }
  function wamFail(e) { const m = String((e && e.message) || e); return /fetch|import|NetworkError|Failed to|CSP|Content Security|dynamically imported/i.test(m) ? 'Das Plugin konnte nicht geladen werden. Web-Plugins brauchen Internet und laufen nur in der Datei AL-DAW.html (Chrome oder Edge).' : 'Fehler im Plugin: ' + m; }
  // Plugin als Instrument einer Spur
  function wamInstrument(tr, onChange) {
    const n = trackNodes[tr.id]; if (!n || !tr.wam || !tr.wam.url) return null;
    let w = wamInst[tr.id];
    if (w && w.url === tr.wam.url) return w;
    if (w && w.inst) { try { w.inst.audioNode.disconnect(); } catch (e) {} try { w.inst.audioNode.destroy && w.inst.audioNode.destroy(); } catch (e) {} }
    w = wamInst[tr.id] = { url: tr.wam.url, inst: null, status: 'lädt', error: '' };
    loadWam(tr.wam.url, tr.wam.state).then(inst => { if (wamInst[tr.id] !== w) return; w.inst = inst; w.status = 'bereit'; inst.audioNode.connect(n.input); onChange && onChange(); })
      .catch(e => { w.status = 'fehler'; w.error = wamFail(e); onChange && onChange(); });
    return w;
  }
  function wamMidi(trackId, t, midi, dur, vel) {
    if (saved) return null;
    const w = wamInst[trackId]; if (!w || !w.inst) return null;
    const node = w.inst.audioNode, v = Math.max(1, Math.min(127, Math.round(vel * 110)));
    const on = Math.max(t, now()); midi = Math.max(0, Math.min(127, midi));
    try { node.scheduleEvents({ type: 'wam-midi', time: on, data: { bytes: [0x90, midi, v] } }); } catch (e) { return null; }
    const off = t2 => { try { node.scheduleEvents({ type: 'wam-midi', time: t2, data: { bytes: [0x80, midi, 0] } }); } catch (e) {} };
    if (dur != null) { off(on + dur); return null; }
    return { release: t2 => off(t2 || now()) };
  }

  /* ---------- Sampler: ein Sound wird zum Instrument ---------- */
  INST.sampler = (dest, t, m, dur, vel, P) => {
    P = P || {}; const buf = buffers[P.sid];
    const g = ctx.createGain(); g.connect(dest);
    if (!buf) { const o = ctx.createOscillator(); o.frequency.value = 0; g.gain.value = 0; o.connect(g); o.start(t); o.stop(t + 0.01); return { gain: g, srcs: [o], rel: 0.01, f: 0 }; }
    const s = ctx.createBufferSource(); s.buffer = buf; s.playbackRate.value = Math.pow(2, (m - (P.root || 60)) / 12);
    if (P.loop) { s.loop = true; s.loopStart = 0; s.loopEnd = buf.duration; }
    const a = 0.002 + (P.attack || 0) * 0.8;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9 * vel, t + a);
    s.connect(g); s.start(t);
    return { gain: g, srcs: [s], rel: 0.03 + (P.release == null ? 0.2 : P.release) * 1.5, f: 0 };
  };

  function playNote(dest, inst, t, midi, dur, vel = 1, tag = 'song', params) {
    if (!ctx) return null;
    if (inst === 'wam') return params && params.wamTrack ? wamMidi(params.wamTrack, t, midi, dur, vel) : null;
    const fn = INST[inst] || INST.piano;
    const v = fn(dest, Math.max(t, now()), midi, dur, vel, params);
    const rv = regVoice(v.gain, v.srcs, tag);
    if (dur != null) releaseAt(v.gain, v.srcs, t + dur, v.rel);
    else {
      // Sicherheits-Ende für gehaltene Töne
      rv.release = (t2) => releaseAt(v.gain, v.srcs, t2 || now(), v.rel);
    }
    return rv;
  }

  /* ---------- Schlagzeug ---------- */
  const KITS = {
    akustik: { kick: [130, 48, 0.32], snare: [190, 0.17, 1800], hat: [8000, 0.045, 0.35], tom: [130, 0.35], lp: 0, perc: 'rim' },
    e808: { kick: [110, 42, 0.9], snare: [220, 0.12, 2600], hat: [9000, 0.03, 0.25], tom: [100, 0.5], lp: 0, perc: 'cowbell' },
    house: { kick: [150, 50, 0.42], snare: [200, 0.14, 2000], hat: [10000, 0.04, 0.3], tom: [140, 0.3], lp: 0, perc: 'shaker' },
    lofi: { kick: [120, 46, 0.36], snare: [180, 0.15, 1500], hat: [4200, 0.05, 0.22], tom: [120, 0.35], lp: 6000, perc: 'rim' }
  };
  function noiseSrc(t) { const n = ctx.createBufferSource(); n.buffer = noiseBuf; return n; }
  function playDrum(dest, kitName, lane, t, vel = 1, tag = 'song') {
    if (!ctx) return;
    t = Math.max(t, now());
    const K = KITS[kitName] || KITS.akustik;
    let out = dest;
    let lpN = null;
    if (K.lp) { lpN = ctx.createBiquadFilter(); lpN.type = 'lowpass'; lpN.frequency.value = K.lp; lpN.connect(dest); out = lpN; }
    const g = ctx.createGain(); g.connect(out);
    const srcs = [];
    const v = vel;
    if (lane === 'kick') {
      const [f0, f1, dec] = K.kick;
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(f0 * 2.2, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.012); o.frequency.exponentialRampToValueAtTime(f1, t + 0.09);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.0001, t); og.gain.linearRampToValueAtTime(0.95 * v, t + 0.002); og.gain.setTargetAtTime(0.0001, t + 0.02, dec / 3.5);
      o.connect(og); og.connect(g);
      const c = noiseSrc(); const cg = ctx.createGain(); const chp = ctx.createBiquadFilter(); chp.type = 'highpass'; chp.frequency.value = 2500;
      cg.gain.setValueAtTime(0.25 * v, t); cg.gain.setTargetAtTime(0.0001, t, 0.004);
      c.connect(chp); chp.connect(cg); cg.connect(g);
      o.start(t); o.stop(t + dec + 0.4); c.start(t, Math.random()); c.stop(t + 0.03); srcs.push(c, o);
    } else if (lane === 'snare' || lane === 'clap') {
      const [tone, ndec, bpf] = K.snare;
      const n = noiseSrc(); const f = ctx.createBiquadFilter();
      f.type = lane === 'clap' ? 'bandpass' : 'highpass'; f.frequency.value = lane === 'clap' ? 1400 : bpf; f.Q.value = lane === 'clap' ? 1.2 : 0.7;
      const ng = ctx.createGain(); n.connect(f); f.connect(ng); ng.connect(g);
      if (lane === 'clap') {
        ng.gain.setValueAtTime(0.0001, t);
        [0, 0.011, 0.022].forEach(o => { ng.gain.setValueAtTime(1.5 * v, t + o); ng.gain.setTargetAtTime(0.05 * v, t + o + 0.001, 0.003); });
        ng.gain.setValueAtTime(1.2 * v, t + 0.033); ng.gain.setTargetAtTime(0.0001, t + 0.034, 0.06);
      } else {
        ng.gain.setValueAtTime(0.6 * v, t); ng.gain.setTargetAtTime(0.0001, t, ndec / 3);
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(tone * 1.5, t); o.frequency.exponentialRampToValueAtTime(tone, t + 0.03);
        const og = ctx.createGain(); og.gain.setValueAtTime(0.5 * v, t); og.gain.setTargetAtTime(0.0001, t, 0.03);
        o.connect(og); og.connect(g); o.start(t); o.stop(t + 0.3); srcs.push(o);
      }
      n.start(t, Math.random()); n.stop(t + 0.6); srcs.push(n);
    } else if (lane === 'hhc' || lane === 'hho' || lane === 'crash') {
      const [hp, cdec, odec] = K.hat;
      const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'highpass';
      f.frequency.value = lane === 'crash' ? 4500 : hp;
      const bp = ctx.createBiquadFilter(); bp.type = 'peaking'; bp.frequency.value = lane === 'crash' ? 6000 : 10000; bp.gain.value = 6;
      const ng = ctx.createGain(); n.connect(f); f.connect(bp); bp.connect(ng); ng.connect(g);
      const dec = lane === 'hhc' ? cdec : lane === 'hho' ? odec : 1.6;
      const amp = lane === 'crash' ? 0.35 : 0.48;
      ng.gain.setValueAtTime(amp * v, t); ng.gain.setTargetAtTime(0.0001, t + 0.002, dec / 3);
      n.start(t, Math.random()); n.stop(t + dec * 2 + 0.1); srcs.push(n);
    } else if (lane === 'tom') {
      const [f0, dec] = K.tom;
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(f0 * 1.6, t); o.frequency.exponentialRampToValueAtTime(f0, t + 0.1);
      const og = ctx.createGain(); og.gain.setValueAtTime(0.7 * v, t); og.gain.setTargetAtTime(0.0001, t + 0.01, dec / 3);
      o.connect(og); og.connect(g); o.start(t); o.stop(t + dec + 0.3); srcs.push(o);
    } else if (lane === 'perc') {
      if (K.perc === 'cowbell') {
        const a = ctx.createOscillator(), b = ctx.createOscillator(); a.type = b.type = 'square'; a.frequency.value = 540; b.frequency.value = 800;
        const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 800; bp.Q.value = 3;
        const og = ctx.createGain(); og.gain.setValueAtTime(0.25 * v, t); og.gain.setTargetAtTime(0.0001, t + 0.01, 0.08);
        a.connect(bp); b.connect(bp); bp.connect(og); og.connect(g); a.start(t); b.start(t); a.stop(t + 0.5); b.stop(t + 0.5); srcs.push(a, b);
      } else if (K.perc === 'shaker') {
        const n = noiseSrc(); const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 7000; f.Q.value = 1.5;
        const ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.linearRampToValueAtTime(0.35 * v, t + 0.015); ng.gain.setTargetAtTime(0.0001, t + 0.02, 0.02);
        n.connect(f); f.connect(ng); ng.connect(g); n.start(t, Math.random()); n.stop(t + 0.2); srcs.push(n);
      } else {
        const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = 1700;
        const og = ctx.createGain(); og.gain.setValueAtTime(0.35 * v, t); og.gain.setTargetAtTime(0.0001, t, 0.012);
        const n = noiseSrc(); const ng = ctx.createGain(); ng.gain.setValueAtTime(0.25 * v, t); ng.gain.setTargetAtTime(0.0001, t, 0.008);
        o.connect(og); og.connect(g); n.connect(ng); ng.connect(g); o.start(t); o.stop(t + 0.15); n.start(t, Math.random()); n.stop(t + 0.1); srcs.push(n, o);
      }
    }
    g.gain.value = 0.9;
    regVoice(g, srcs, tag);
  }

  /* ---------- Audio-Clips ---------- */
  const revCache = {};
  function getBuffer(id, reverse) {
    const b = buffers[id]; if (!b) return null;
    if (!reverse) return b;
    if (revCache[id]) return revCache[id];
    const r = ctx.createBuffer(b.numberOfChannels, b.length, b.sampleRate);
    for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = r.getChannelData(c); for (let i = 0, n = s.length; i < n; i++) d[i] = s[n - 1 - i]; }
    return (revCache[id] = r);
  }
  function playAudio(dest, opts, t, offset, until, tag = 'song') {
    // opts: {sid, gain, pitch, reverse, loop}
    const buf = getBuffer(opts.sid, opts.reverse); if (!buf) return;
    const s = ctx.createBufferSource(); s.buffer = buf;
    const rate = Math.pow(2, (opts.pitch || 0) / 12); s.playbackRate.value = rate;
    s.loop = !!opts.loop;
    const g = ctx.createGain(); const gv = opts.gain == null ? 1 : opts.gain;
    // Ein-/Ausblenden: opts.fadeIn/fadeOut in Sekunden, gemessen ab Clip-Anfang (t - offset) bzw. bis Clip-Ende (until)
    const c0 = t - offset, fi = opts.fadeIn || 0, fo = opts.fadeOut || 0;
    const startG = fi > 0 && t < c0 + fi ? gv * Math.max(0.0001, (t - c0) / fi) : gv;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(Math.max(0.0001, startG), t + 0.005);
    if (fi > 0 && t + 0.005 < c0 + fi) g.gain.linearRampToValueAtTime(gv, c0 + fi);
    s.connect(g); g.connect(dest);
    let off = offset * rate + (opts.trim || 0);
    if (s.loop) off = off % buf.duration; else if (off >= buf.duration) return;
    s.start(Math.max(t, now()), off);
    if (until != null) {
      if (fo > 0 && until - fo > t + 0.006) { g.gain.setValueAtTime(gv, until - fo); g.gain.linearRampToValueAtTime(0.0001, until); }
      else { g.gain.setValueAtTime(gv, Math.max(t + 0.006, until - 0.01)); g.gain.linearRampToValueAtTime(0.0001, until); }
      s.stop(until + 0.02);
    }
    regVoice(g, [s], tag);
  }
  /* ---------- Auto-Tune (wird einmal vorausberechnet) ---------- */
  const AM = new Set([9, 11, 0, 2, 4, 5, 7]);
  function autotune(srcId, key, opt) {
    const src = buffers[srcId]; if (!src) return false;
    const sr = src.sampleRate, n = src.length, ch = src.numberOfChannels;
    const x = new Float32Array(n);
    for (let c = 0; c < ch; c++) { const d = src.getChannelData(c); for (let i = 0; i < n; i++) x[i] += d[i] / ch; }
    // 1) Tonhöhe erkennen (YIN auf verkleinertem Signal)
    const ds = Math.max(1, Math.round(sr / 11025)), sr2 = sr / ds, m2 = Math.floor(n / ds);
    const y = new Float32Array(m2); for (let i = 0; i < m2; i++) { let s = 0; for (let k = 0; k < ds; k++) s += x[i * ds + k] || 0; y[i] = s / ds; }
    const W = 320, minL = Math.floor(sr2 / 900), maxL = Math.ceil(sr2 / 75), hop2 = 64;
    const frames = Math.max(1, Math.floor((m2 - W - maxL) / hop2));
    const ratio = new Float32Array(frames + 1), f0s = new Float32Array(frames + 1); const dfn = new Float32Array(maxL + 1);
    const k = 0.03 + Math.pow(opt.speed, 2) * 0.97; let r = 1;
    let gmax = 0; for (let i = 0; i < m2; i++) gmax = Math.max(gmax, Math.abs(y[i]));
    for (let fI = 0; fI < frames; fI++) {
      const o = fI * hop2; let rms = 0; for (let j = 0; j < W; j++) rms += y[o + j] * y[o + j]; rms = Math.sqrt(rms / W);
      let target = 1;
      if (rms > gmax * 0.04) {
        let run = 0; dfn[0] = 1;
        for (let tau = 1; tau <= maxL; tau++) { let s = 0; for (let j = 0; j < W; j++) { const d = y[o + j] - y[o + j + tau]; s += d * d; } run += s; dfn[tau] = run ? s * tau / run : 1; }
        let tau = -1; for (let t2 = minL; t2 <= maxL; t2++) { if (dfn[t2] < 0.18) { while (t2 + 1 <= maxL && dfn[t2 + 1] < dfn[t2]) t2++; tau = t2; break; } }
        if (tau > 0) {
          const a = dfn[tau - 1], b = dfn[tau], c = dfn[Math.min(maxL, tau + 1)]; const den = a - 2 * b + c; const tp = den ? tau + 0.5 * (a - c) / den : tau;
          const f = sr2 / tp, midi = 69 + 12 * Math.log2(f / 440); f0s[fI] = f;
          let best = Math.round(midi);
          if (opt.scale === 0) { let bd = 99; for (let q = Math.floor(midi) - 2; q <= Math.ceil(midi) + 2; q++) { if (!AM.has(((q % 12) + 12) % 12)) continue; const dd = Math.abs(q - midi); if (dd < bd) { bd = dd; best = q; } } }
          target = opt.shift != null ? Math.pow(2, opt.shift / 12) : Math.pow(2, (best - midi) / 12);
        }
      }
      r += (target - r) * (target === 1 ? 0.2 : k);
      ratio[fI] = r;
    }
    ratio[frames] = r;
    // 2) Tonhöhe verschieben, Dauer bleibt gleich (TD-PSOLA: Körnchen im Takt der Schwingung)
    const fOf = pos => Math.min(frames, Math.max(0, Math.round((pos / ds - W / 2) / hop2)));
    const per = pos => { const f = f0s[fOf(pos)]; return f > 0 ? sr / f : 0; };
    const UNV = Math.round(sr * 0.006);
    const marks = []; for (let m = 0; m < n;) { marks.push(Math.round(m)); const T = per(Math.round(m)); m += Math.max(16, T || UNV); }
    const out = new Float32Array(n), wsum = new Float32Array(n);
    let j = 0;
    for (let to = 0; to < n;) {
      while (j + 1 < marks.length && Math.abs(marks[j + 1] - to) <= Math.abs(marks[j] - to)) j++;
      const a = marks[j], T0 = per(a), T = Math.round(T0 || UNV), rr = T0 ? ratio[fOf(a)] : 1;
      for (let k = -T; k < T; k++) {
        const oi = Math.round(to) + k, ii = a + k; if (oi < 0 || oi >= n || ii < 0 || ii >= n) continue;
        const w = 0.5 + 0.5 * Math.cos(Math.PI * k / T);
        out[oi] += x[ii] * w; wsum[oi] += w;
      }
      to += Math.max(8, T / rr);
    }
    const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = wsum[i] > 0.2 ? out[i] / wsum[i] : out[i];
    buffers[key] = b; delete revCache[key]; peaks[key] = peaks[srcId];
    return true;
  }
  function addBuffer(id, audioBuffer) { buffers[id] = audioBuffer; delete revCache[id]; calcPeaks(id); }
  function calcPeaks(id) {
    const b = buffers[id]; if (!b) return; const d = b.getChannelData(0); const n = 400; const p = new Float32Array(n); const step = Math.max(1, Math.floor(d.length / n));
    for (let i = 0; i < n; i++) { let m = 0; for (let j = i * step, e = Math.min(d.length, j + step); j < e; j += 4) { const v = Math.abs(d[j]); if (v > m) m = v; } p[i] = m; }
    let mx = 0; p.forEach(v => mx = Math.max(mx, v)); if (mx > 0) for (let i = 0; i < n; i++) p[i] /= mx;
    peaks[id] = p;
  }
  async function decode(arrayBuf) { init(); return await new Promise((res, rej) => { const r = ctx.decodeAudioData(arrayBuf, res, rej); if (r && r.then) r.then(res, rej); }); }

  /* ---------- Effekte ---------- */
  const irCache = {};
  function impulse(sec) {
    if (Eng.perf) sec = Math.min(sec, 2);
    const k = Math.round(sec * 10) / 10; if (irCache[k]) return irCache[k];
    const sr = ctx.sampleRate, n = Math.floor(sr * k), b = ctx.createBuffer(2, n, sr);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 2.6); }
    return (irCache[k] = b);
  }
  function wetDry(inp, out, mix) {
    const dry = ctx.createGain(), wet = ctx.createGain(); inp.connect(dry); dry.connect(out); wet.connect(out);
    const setMix = m => { dry.gain.value = Math.cos(m * Math.PI / 2); wet.gain.value = Math.sin(m * Math.PI / 2); };
    setMix(mix); return { wet, setMix };
  }
  /* ---------- Sidechain-Ducker (0.6.0) ---------- */
  // Eingang 0: Spur selbst, Eingang 1: Sidechain (die Spur, auf die gehört wird)
  const DUCK_WORKLET = `
class AlDucker extends AudioWorkletProcessor {
  static get parameterDescriptors() { return [
    { name: 'threshold', defaultValue: -30, minValue: -80, maxValue: 0, automationRate: 'k-rate' },
    { name: 'depth', defaultValue: 18, minValue: 0, maxValue: 40, automationRate: 'k-rate' },
    { name: 'attack', defaultValue: 0.002, minValue: 0.0001, maxValue: 1, automationRate: 'k-rate' },
    { name: 'release', defaultValue: 0.15, minValue: 0.005, maxValue: 5, automationRate: 'k-rate' }
  ]; }
  constructor() { super(); this.env = 0; this.peak = 0; this.n = 0; this.alive = true; this.port.onmessage = e => { if (e.data === 'stop') this.alive = false; }; }
  process(inputs, outputs, p) {
    const main = inputs[0], sc = inputs[1], out = outputs[0];
    const th = p.threshold[0], depth = p.depth[0], knee = 6;
    const a = Math.exp(-1 / (p.attack[0] * sampleRate)), r = Math.exp(-1 / (p.release[0] * sampleRate));
    const N = out[0] ? out[0].length : 128;
    let env = this.env, peak = this.peak;
    for (let i = 0; i < N; i++) {
      let x = 0;
      if (sc) for (let c = 0; c < sc.length; c++) { const v = Math.abs(sc[c][i]); if (v > x) x = v; }
      env = x > env ? x + (env - x) * a : x + (env - x) * r;
      const over = 20 * Math.log10(env + 1e-9) - th;
      let gr = 0;
      if (over >= knee / 2) gr = 0.75 * over; else if (over > -knee / 2) { const k = over + knee / 2; gr = 0.75 * k * k / (2 * knee); }
      if (gr > depth) gr = depth;
      if (gr > peak) peak = gr;
      const g = Math.pow(10, -gr / 20);
      for (let c = 0; c < out.length; c++) { const m = main && (main[c] || main[0]); out[c][i] = m ? m[i] * g : 0; }
    }
    this.env = env < 1e-9 ? 0 : env;
    this.n += N; if (this.n >= 1024) { this.port.postMessage(peak); this.n = 0; peak = 0; }
    this.peak = peak;
    return this.alive;
  }
}
registerProcessor('al-ducker', AlDucker);`;
  let duckModP = null;
  function duckModule() {
    if (saved) return Promise.resolve(false); // im Schnell-Export immer die Ersatz-Schaltung
    if (duckModP) return duckModP;
    duckModP = (async () => {
      if (!ctx.audioWorklet || typeof AudioWorkletNode === 'undefined' || Eng.noWorklet) return false;
      const url = URL.createObjectURL(new Blob([DUCK_WORKLET], { type: 'application/javascript' }));
      try { await ctx.audioWorklet.addModule(url); return true; }
      catch (e) { try { await ctx.audioWorklet.addModule('data:application/javascript;charset=utf-8,' + encodeURIComponent(DUCK_WORKLET)); return true; } catch (e2) { return false; } }
      finally { URL.revokeObjectURL(url); }
    })();
    return duckModP;
  }
  // Regler (0..1) -> Werte: Tiefe in dB, Schwelle in dB, Ducken/Zurückkommen in Sekunden
  const duckMap = p => ({ depth: p.amount * 30, th: -6 - p.sens * 48, att: 0.0005 * Math.pow(200, p.attack), rel: 0.03 * Math.pow(50, p.release) });
  function duckCurve(depth, th) {
    const n = 1025, c = new Float32Array(n);
    for (let k = 0; k < n; k++) { const x = Math.abs(k * 2 / (n - 1) - 1); let gr = Math.max(0, (20 * Math.log10(x * 3 + 1e-9) - th) * 0.75); if (gr > depth) gr = depth; c[k] = Math.pow(10, -gr / 20) - 1; }
    return c;
  }
  const duckBuf = new Float32Array(256);
  function duckNode(p) {
    const i = ctx.createGain(), o = ctx.createGain(), sc = ctx.createGain();
    // Ersatz, falls kein AudioWorklet erlaubt ist: Gleichrichter + Tiefpass steuern die Lautstärke
    const vca = ctx.createGain(), rect = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), comp = ctx.createWaveShaper(), grAn = ctx.createAnalyser();
    const rc = new Float32Array(1025); for (let k = 0; k < 1025; k++) rc[k] = Math.abs(k * 2 / 1024 - 1); rect.curve = rc;
    lp.type = 'lowpass'; lp.Q.value = 0.5; grAn.fftSize = 256;
    i.connect(vca); vca.connect(o);
    sc.connect(rect); rect.connect(lp); lp.connect(comp); comp.connect(vca.gain); comp.connect(grAn);
    const st = { gr: 0, mode: 'ersatz', wn: null, dead: false, last: '', p: null };
    const node = { in: i, out: o, sc, scFrom: null, blocked: false, duck: st,
      set(p) {
        const m = duckMap(p), t = ctx.currentTime; st.p = p;
        if (st.wn) { const W = st.wn.parameters; W.get('threshold').setValueAtTime(m.th, t); W.get('depth').setValueAtTime(m.depth, t); W.get('attack').setValueAtTime(m.att, t); W.get('release').setValueAtTime(m.rel, t); return; }
        const key = m.depth.toFixed(1) + '|' + m.th.toFixed(1);
        if (key !== st.last) { comp.curve = duckCurve(m.depth, m.th); st.last = key; }
        lp.frequency.value = Math.min(60, 1 / (2 * Math.PI * Math.max(0.008, m.rel * 0.12)));
      },
      level() {
        if (st.wn) return st.gr;
        grAn.getFloatTimeDomainData(duckBuf); const g = 1 + duckBuf[duckBuf.length - 1];
        return g > 0.001 ? -20 * Math.log10(g) : 40;
      },
      dispose() {
        st.dead = true;
        if (st.wn) { try { st.wn.port.postMessage('stop'); st.wn.disconnect(); } catch (e) {} }
        if (node.scFrom) { try { node.scFrom.disconnect(sc); } catch (e) {} node.scFrom = null; }
      }
    };
    duckModule().then(ok => {
      if (!ok || st.dead) return;
      try {
        const wn = new AudioWorkletNode(ctx, 'al-ducker', { numberOfInputs: 2, numberOfOutputs: 1, outputChannelCount: [2] });
        wn.port.onmessage = e => { st.gr = Math.max(e.data, st.gr * 0.6); };
        try { i.disconnect(vca); } catch (e) {} try { sc.disconnect(rect); } catch (e) {}
        i.connect(wn, 0, 0); sc.connect(wn, 0, 1); wn.connect(o);
        st.wn = wn; st.mode = 'worklet'; if (st.p) node.set(st.p);
      } catch (e) {}
    });
    return node;
  }
  // Sidechain verkabeln: Die Spur «src» wird nach ihrem Lautstärkeregler (vor Stumm) abgegriffen.
  // Kreise (A hört auf B, B hört auf A) werden nicht verbunden, sonst würde der Browser beide Spuren stumm schalten.
  function routeSidechains(tracks) {
    const edges = [];
    const reach = (from, to) => { const seen = new Set(), stack = [from]; while (stack.length) { const x = stack.pop(); if (x === to) return true; if (seen.has(x)) continue; seen.add(x); edges.forEach(([a, b]) => { if (a === x) stack.push(b); }); } return false; };
    tracks.forEach(t => {
      const n = trackNodes[t.id]; if (!n) return;
      t.fx.forEach((fd, k) => {
        const x = n.fx[k]; if (fd.type !== 'duck' || !x || !x.node.sc) return;
        const src = fd.p.src, sn = src && src !== t.id ? trackNodes[src] : null;
        let want = null;
        if (fd.on && sn && !reach(t.id, src)) { want = sn.vol; edges.push([src, t.id]); }
        x.node.blocked = !!(fd.on && sn && !want);
        if (x.node.scFrom !== want) {
          if (x.node.scFrom) { try { x.node.scFrom.disconnect(x.node.sc); } catch (e) {} }
          if (want) want.connect(x.node.sc);
          x.node.scFrom = want;
        }
      });
    });
  }
  function duckLevel(trackId, fxId) {
    const n = trackNodes[trackId]; const x = n && n.fx.find(f => f.id === fxId);
    return x && x.node.level ? { gr: x.node.level(), blocked: x.node.blocked, connected: !!x.node.scFrom, mode: x.node.duck.mode } : null;
  }
  const lfoRate = r => 0.05 * Math.pow(2, r * 8); // r 0..1 -> 0.05..12.8 Hz
  const FX = {
    filter(p) {
      const i = ctx.createGain(), o = ctx.createGain(), f = ctx.createBiquadFilter();
      const lfo = ctx.createOscillator(), lg = ctx.createGain(); lfo.connect(lg); lg.connect(f.frequency); lfo.start();
      i.connect(f); f.connect(o);
      const viz = mkViz(i, o, 'filter'); viz.t0 = ctx.currentTime;
      return { in: i, out: o, srcs: [lfo], viz, set(p) {
        f.type = ['lowpass', 'highpass', 'bandpass'][p.mode | 0] || 'lowpass';
        const fr = 60 * Math.pow(300, p.freq); f.frequency.value = fr; f.Q.value = 0.5 + p.res * 14;
        lfo.type = 'sine'; lfo.frequency.value = lfoRate(p.rate);
        lg.gain.value = p.lfo ? fr * 0.9 * p.depth : 0;
        Object.assign(viz.st, { type: f.type, fr, q: f.Q.value, lfo: !!p.lfo, rate: lfoRate(p.rate), depth: p.depth });
      } };
    },
    delay(p, bpm) {
      const i = ctx.createGain(), o = ctx.createGain(), d = ctx.createDelay(4), fb = ctx.createGain(), lp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; lp.frequency.value = 4500;
      const wd = wetDry(i, o, p.mix); i.connect(d); d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(wd.wet);
      return { in: i, out: o, set(p, bpm) { const beats = [0.25, 0.5, 0.75, 1, 1.5][p.time | 0] || 0.5; d.delayTime.value = Math.min(3.9, beats * 60 / bpm); fb.gain.value = p.fb * 0.85; wd.setMix(p.mix); } };
    },
    reverb(p) {
      const i = ctx.createGain(), o = ctx.createGain(), c = ctx.createConvolver(); let last = -1;
      const wd = wetDry(i, o, p.mix); const pre = ctx.createBiquadFilter(); pre.type = 'highpass'; pre.frequency.value = 200;
      i.connect(pre); pre.connect(c); c.connect(wd.wet);
      return { in: i, out: o, set(p) { const sec = 0.4 + p.size * 4.6; if (Math.abs(sec - last) > 0.05) { c.buffer = impulse(sec); last = sec; } wd.setMix(p.mix); } };
    },
    dist(p) {
      const i = ctx.createGain(), o = ctx.createGain(), pre = ctx.createGain(), ws = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), post = ctx.createGain();
      lp.type = 'lowpass'; ws.oversample = '2x';
      const wd = wetDry(i, o, p.mix); i.connect(pre); pre.connect(ws); ws.connect(lp); lp.connect(post); post.connect(wd.wet);
      return { in: i, out: o, set(p) { ws.curve = curve(1 + p.drive * 80); pre.gain.value = 1 + p.drive * 2; post.gain.value = 0.9 - p.drive * 0.5; lp.frequency.value = 800 * Math.pow(15, p.tone); wd.setMix(p.mix); } };
    },
    tremolo(p) {
      const i = ctx.createGain(), o = ctx.createGain(), amp = ctx.createGain(), pan = ctx.createStereoPanner();
      const lfo = ctx.createOscillator(), lg = ctx.createGain(), pg = ctx.createGain(); lfo.connect(lg); lfo.connect(pg); lg.connect(amp.gain); pg.connect(pan.pan); lfo.start();
      i.connect(amp); amp.connect(pan); pan.connect(o);
      return { in: i, out: o, srcs: [lfo], set(p) {
        lfo.frequency.value = lfoRate(p.rate);
        if ((p.mode | 0) === 0) { amp.gain.value = 1 - p.depth / 2; lg.gain.value = p.depth / 2; pg.gain.value = 0; }
        else { amp.gain.value = 1; lg.gain.value = 0; pg.gain.value = p.depth; }
      } };
    },
    chorus(p) {
      const i = ctx.createGain(), o = ctx.createGain(), d = ctx.createDelay(0.1), d2 = ctx.createDelay(0.1);
      const lfo = ctx.createOscillator(), lg = ctx.createGain(), lg2 = ctx.createGain(); lfo.connect(lg); lfo.connect(lg2); lg.connect(d.delayTime); lg2.connect(d2.delayTime); lfo.start();
      const m = ctx.createChannelMerger(2);
      const wd = wetDry(i, o, p.mix); i.connect(d); i.connect(d2); d.connect(m, 0, 0); d2.connect(m, 0, 1); m.connect(wd.wet);
      return { in: i, out: o, srcs: [lfo], set(p) { d.delayTime.value = 0.018; d2.delayTime.value = 0.024; lfo.frequency.value = lfoRate(p.rate * 0.6); lg.gain.value = 0.006 * p.depth; lg2.gain.value = -0.006 * p.depth; wd.setMix(p.mix); } };
    },
    lofi(p) {
      const i = ctx.createGain(), o = ctx.createGain(), ws = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), hp = ctx.createBiquadFilter();
      lp.type = 'lowpass'; hp.type = 'highpass'; hp.frequency.value = 120;
      const wd = wetDry(i, o, p.mix); i.connect(ws); ws.connect(lp); lp.connect(hp); hp.connect(wd.wet);
      let lastBits = -1;
      return { in: i, out: o, set(p) {
        const bits = Math.round(2 + (1 - p.crush) * 10);
        if (bits !== lastBits) { const n = 2048, c = new Float32Array(n), q = Math.pow(2, bits); for (let k = 0; k < n; k++) { const x = k * 2 / n - 1; c[k] = Math.round(x * q) / q; } ws.curve = c; lastBits = bits; }
        lp.frequency.value = 1200 + (1 - p.dull) * 12000; wd.setMix(p.mix);
      } };
    },
    mastering(p) {
      // Endbearbeitung: Klangfarbe (Kippschalter tief/hoch) -> Kompressor -> Lautheit -> Stereobreite
      const i = ctx.createGain(), o = ctx.createGain(), lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(), comp = ctx.createDynamicsCompressor(), mk = ctx.createGain();
      lo.type = 'lowshelf'; lo.frequency.value = 180; hi.type = 'highshelf'; hi.frequency.value = 5000;
      comp.knee.value = 12; comp.attack.value = 0.012; comp.release.value = 0.22;
      const sp = ctx.createChannelSplitter(2), mg = ctx.createChannelMerger(2), ll = ctx.createGain(), lr = ctx.createGain(), rl = ctx.createGain(), rr = ctx.createGain();
      i.connect(lo); lo.connect(hi); hi.connect(comp); comp.connect(mk); mk.connect(sp);
      sp.connect(ll, 0); sp.connect(rl, 0); sp.connect(lr, 1); sp.connect(rr, 1);
      ll.connect(mg, 0, 0); lr.connect(mg, 0, 0); rl.connect(mg, 0, 1); rr.connect(mg, 0, 1); mg.connect(o);
      return { in: i, out: o, comp, set(p) {
        const tone = (p.tone - 0.5) * 2; lo.gain.value = -tone * 4 + p.amount * 1.5; hi.gain.value = tone * 5 + p.amount * 1.5;
        comp.threshold.value = -8 - p.amount * 22; comp.ratio.value = 1.5 + p.amount * 3;
        mk.gain.value = Math.pow(10, (p.amount * 6 + p.loud * 7) / 20);
        const w = p.width * 2; const a = (1 + w) / 2, b = (1 - w) / 2;
        ll.gain.value = a; rr.gain.value = a; lr.gain.value = b; rl.gain.value = b;
      } };
    },
    eq(p) {
      const i = ctx.createGain(), o = ctx.createGain(), lo = ctx.createBiquadFilter(), mid = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter();
      lo.type = 'lowshelf'; lo.frequency.value = 220; mid.type = 'peaking'; mid.frequency.value = 1200; mid.Q.value = 0.9; hi.type = 'highshelf'; hi.frequency.value = 4500;
      i.connect(lo); lo.connect(mid); mid.connect(hi); hi.connect(o);
      const viz = mkViz(i, o, 'eq'); viz.nodes = [lo, mid, hi];
      return { in: i, out: o, viz, set(p) { lo.gain.value = (p.low - 0.5) * 30; mid.gain.value = (p.mid - 0.5) * 30; hi.gain.value = (p.high - 0.5) * 30; } };
    },
    transpose() { const g = ctx.createGain(); return { in: g, out: g, set() {} }; },
    wam(p) {
      const i = ctx.createGain(), o = ctx.createGain(); i.connect(o);
      if (saved) return { in: i, out: o, set() {} }; // Schnell-Export: Web-Plugins werden durchgereicht
      const w = { status: 'lädt', error: '', inst: null, url: p.url, name: p.name };
      const node = { in: i, out: o, wam: w, set() {}, dispose() { if (w.inst) { try { w.inst.audioNode.disconnect(); w.inst.audioNode.destroy && w.inst.audioNode.destroy(); } catch (e) {} } } };
      loadWam(p.url, p.state).then(inst => { w.inst = inst; w.status = 'bereit'; try { i.disconnect(o); } catch (e) {} i.connect(inst.audioNode); inst.audioNode.connect(o); Eng.onWamChange && Eng.onWamChange(); })
        .catch(e => { w.status = 'fehler'; w.error = wamFail(e); Eng.onWamChange && Eng.onWamChange(); });
      return node;
    },
    duck(p) { return duckNode(p); },
    autotune() { const g = ctx.createGain(); return { in: g, out: g, set() {} }; },
    voicepitch() { const g = ctx.createGain(); return { in: g, out: g, set() {} }; }
  };
  function mkViz(i, o, kind) {
    const ai = ctx.createAnalyser(), ao = ctx.createAnalyser();
    ai.fftSize = ao.fftSize = 2048; ai.smoothingTimeConstant = ao.smoothingTimeConstant = 0.75;
    i.connect(ai); o.connect(ao);
    return { kind, ai, ao, st: {}, probe: ctx.createBiquadFilter() };
  }

  /* ---------- Spuren ---------- */
  function ensureTrack(tr, bpm) {
    if (!ctx) return null;
    let n = trackNodes[tr.id];
    if (!n) {
      n = { input: ctx.createGain(), vol: ctx.createGain(), mute: ctx.createGain(), pan: ctx.createStereoPanner(), meter: ctx.createAnalyser(), fx: [], sig: null };
      n.meter.fftSize = 256;
      n.vol.connect(n.mute); n.mute.connect(n.pan); n.pan.connect(n.meter);
      if (tr.id === 'master') { try { masterBus.disconnect(master); } catch (e) {} masterBus.connect(n.input); n.pan.connect(master); }
      else n.pan.connect(masterBus);
      trackNodes[tr.id] = n;
    }
    rebuildFx(tr, bpm);
    return n;
  }
  function rebuildFx(tr, bpm) {
    const n = trackNodes[tr.id]; if (!n) return;
    const sig = tr.fx.map(f => f.id + (f.on ? '1' : '0')).join(',');
    if (sig !== n.sig) {
      // neu verkabeln
      try { n.input.disconnect(); } catch (e) {}
      n.fx.forEach(f => { try { f.node.out.disconnect(); } catch (e) {} });
      const keep = [];
      tr.fx.forEach(fd => {
        let ex = n.fx.find(x => x.id === fd.id);
        if (!ex) { ex = { id: fd.id, node: FX[fd.type](fd.p, bpm) }; }
        keep.push(ex);
      });
      n.fx.filter(x => !keep.includes(x)).forEach(x => { (x.node.srcs || []).forEach(s => { try { s.stop(); } catch (e) {} }); if (x.node.dispose) x.node.dispose(); try { x.node.in.disconnect(); x.node.out.disconnect(); } catch (e) {} });
      n.fx = keep;
      let last = n.input;
      tr.fx.forEach((fd, k) => { if (!fd.on) return; const x = n.fx[k]; last.connect(x.node.in); last = x.node.out; });
      last.connect(n.vol);
      n.sig = sig;
    }
    tr.fx.forEach((fd, k) => n.fx[k].node.set(fd.p, bpm));
  }
  function applyMix(tracks, mt) {
    if (!ctx) return;
    if (mt && trackNodes.master) { const n = trackNodes.master, tt = ctx.currentTime; n.mute.gain.setTargetAtTime(1, tt, 0.01); n.vol.gain.setTargetAtTime(Math.pow(mt.vol, 1.6) * 1.1, tt, 0.02); n.pan.pan.setTargetAtTime(0, tt, 0.02); }
    const anySolo = tracks.some(t => t.solo);
    tracks.forEach(t => {
      const n = trackNodes[t.id]; if (!n) return;
      const audible = !t.mute && (!anySolo || t.solo);
      const tt = ctx.currentTime;
      n.mute.gain.setTargetAtTime(audible ? 1 : 0, tt, 0.01);
      n.vol.gain.setTargetAtTime(Math.pow(t.vol, 1.6) * 1.1, tt, 0.02);
      n.pan.pan.setTargetAtTime(t.pan, tt, 0.02);
    });
  }
  function removeTrack(id) { const w = wamInst[id]; if (w && w.inst) { try { w.inst.audioNode.disconnect(); w.inst.audioNode.destroy && w.inst.audioNode.destroy(); } catch (e) {} } delete wamInst[id]; const n = trackNodes[id]; if (!n) return; n.fx.forEach(x => x.node.dispose && x.node.dispose()); try { n.pan.disconnect(); n.input.disconnect(); } catch (e) {} n.fx.forEach(x => (x.node.srcs || []).forEach(s => { try { s.stop(); } catch (e) {} })); delete trackNodes[id]; }
  /* ---------- Automation: Lautstärke und Panorama zu einem Zeitpunkt setzen ---------- */
  const volGain = v => Math.pow(v, 1.6) * 1.1;
  function autoSet(trackId, key, v, t) {
    const n = trackNodes[trackId]; if (!n) return;
    try {
      if (key === 'vol') n.vol.gain.linearRampToValueAtTime(volGain(v), t);
      else if (key === 'pan') n.pan.pan.linearRampToValueAtTime(v * 2 - 1, t);
    } catch (e) {}
  }
  function autoHold(trackId, key, t) { const n = trackNodes[trackId]; if (!n) return; const p = key === 'vol' ? n.vol.gain : key === 'pan' ? n.pan.pan : null; if (p) { try { p.cancelScheduledValues(t); } catch (e) {} } }
  function setFxParams(trackId, fxId, p, bpm) { const n = trackNodes[trackId]; const x = n && n.fx.find(f => f.id === fxId); if (x) { try { x.node.set(p, bpm); } catch (e) {} } }
  function compReduction(trackId, fxId) { const n = trackNodes[trackId]; const x = n && n.fx.find(f => f.id === fxId); return x && x.node.comp ? -x.node.comp.reduction : 0; }

  /* ---------- Schnell-Export: dieselbe Engine rechnet in einem OfflineAudioContext ---------- */
  let saved = null;
  function beginOffline(seconds, sr) {
    saved = { ctx, master, limiter, masterMeter, exportDest, previewBus, metroGain, masterBus, waves: Object.assign({}, waves), nodes: Object.assign({}, trackNodes), duckModP, voices: new Set(voices) };
    Object.keys(trackNodes).forEach(k => delete trackNodes[k]); voices.clear();
    ctx = new OfflineAudioContext(2, Math.ceil(seconds * sr), sr);
    buildMasterChain(ctx.destination); exportDest = null; duckModP = null;
    waves.piano = mkWave([0, 1, 0.55, 0.32, 0.22, 0.12, 0.08, 0.05, 0.03, 0.02]);
    waves.organ = mkWave([0, 1, 0.8, 0.6, 0.45, 0, 0.3, 0, 0.25]);
    waves.epiano = mkWave([0, 1, 0.12, 0.04, 0.02]);
    waves.marimba = mkWave([0, 1, 0, 0, 0.35, 0, 0, 0, 0, 0, 0.1]);
    return ctx;
  }
  function endOffline() {
    if (!saved) return;
    Object.keys(trackNodes).forEach(k => delete trackNodes[k]); Object.assign(trackNodes, saved.nodes);
    voices.clear(); saved.voices.forEach(v => voices.add(v));
    ({ ctx, master, limiter, masterMeter, exportDest, previewBus, metroGain, masterBus, duckModP } = saved);
    Object.assign(waves, saved.waves); saved = null;
  }
  const meterBuf = new Float32Array(256);
  function level(an) { if (!an) return 0; an.getFloatTimeDomainData(meterBuf); let m = 0; for (let i = 0; i < meterBuf.length; i++) { const v = Math.abs(meterBuf[i]); if (v > m) m = v; } return m; }
  function trackLevel(id) { const n = trackNodes[id]; return n ? level(n.meter) : 0; }
  function masterLevel() { return level(masterMeter); }

  function click(t, accent) {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = accent ? 1760 : 1180;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(accent ? 0.5 : 0.3, t + 0.001); g.gain.setTargetAtTime(0.0001, t + 0.002, 0.015);
    o.connect(g); g.connect(metroGain); o.start(t); o.stop(t + 0.08); regVoice(g, [o], 'metro');
  }

  return {
    init, get ctx() { return ctx; }, now, mtof, playNote, playDrum, playAudio, stopVoices, ensureTrack, rebuildFx, applyMix, removeTrack,
    trackNodes, buffers, peaks, addBuffer, decode, trackLevel, masterLevel, click, get previewBus() { return previewBus; }, get exportDest() { return exportDest; },
    INST_NAMES: Object.keys(INST), KITS, autotune, FM_RATIOS, wamInstrument, wamInst, onWamChange: null, routeSidechains, duckLevel, noWorklet: false,
    perf: false, voiceLimit: 0, autoSet, autoHold, compReduction, beginOffline, endOffline, volGain, setFxParams, get offline() { return !!saved; }
  };
})();

/* ================= Eingebaute Geräusche (werden berechnet) ================= */
const BuiltinSounds = [
  { id: 'b:riser', name: 'Riser (Spannung)', make: ctx => synthBuf(ctx, 4, (t, T, st) => { st.lp = st.lp || 0; const k = 0.02 + Math.pow(t / T, 2) * 0.9; st.lp += ((Math.random() * 2 - 1) - st.lp) * k; const s = Math.sin(2 * Math.PI * (200 * t + 300 * t * t / T)); return (st.lp * 0.7 + s * 0.15) * Math.pow(t / T, 1.5); }) },
  { id: 'b:impact', name: 'Impact (Bumm)', make: ctx => synthBuf(ctx, 2.5, (t, T, st) => { st.ph = (st.ph || 0) + 2 * Math.PI * (35 + 90 * Math.exp(-t * 12)) / ctx.sampleRate; return Math.sin(st.ph) * Math.exp(-t * 1.6) * 0.95 + (Math.random() * 2 - 1) * Math.exp(-t * 9) * 0.4; }) },
  { id: 'b:vinyl', name: 'Vinyl-Knistern', make: ctx => synthBuf(ctx, 4, (t, T, st) => { st.lp = st.lp || 0; st.lp += ((Math.random() * 2 - 1) - st.lp) * 0.05; let v = st.lp * 0.08; if (Math.random() < 0.0009) st.pop = 1; if (st.pop > 0.01) { v += (Math.random() * 2 - 1) * st.pop * 0.6; st.pop *= 0.8; } return v; }) },
  { id: 'b:laser', name: 'Laser', make: ctx => synthBuf(ctx, 0.6, (t, T, st) => { st.ph = (st.ph || 0) + 2 * Math.PI * (2400 * Math.exp(-t * 7) + 120) / ctx.sampleRate; return (Math.sin(st.ph) > 0 ? 0.35 : -0.35) * Math.exp(-t * 4); }) },
  { id: 'b:applaus', name: 'Applaus', make: ctx => synthBuf(ctx, 4, (t, T, st) => { st.c = st.c || []; if (Math.random() < 0.004 * (t < 3 ? 1 : (4 - t))) st.c.push(1); let v = 0; st.c = st.c.filter(a => a > 0.01); st.c.forEach((a, i) => { v += (Math.random() * 2 - 1) * a; st.c[i] = a * 0.985; }); return Math.tanh(v * 0.35) * 0.8; }) },
  { id: 'b:wind', name: 'Wind', make: ctx => synthBuf(ctx, 5, (t, T, st) => { st.lp = st.lp || 0; const k = 0.01 + 0.03 * (1 + Math.sin(t * 1.3)) ; st.lp += ((Math.random() * 2 - 1) - st.lp) * k; return st.lp * 1.6 * Math.min(1, t * 2, (T - t) * 2); }) },
  { id: 'b:tropfen', name: 'Wassertropfen', make: ctx => synthBuf(ctx, 0.5, (t, T, st) => { st.ph = (st.ph || 0) + 2 * Math.PI * (600 + 1400 * (1 - Math.exp(-t * 30))) / ctx.sampleRate; return Math.sin(st.ph) * Math.exp(-t * 14) * 0.6; }) },
  { id: 'b:gong', name: 'Gong', make: ctx => synthBuf(ctx, 5, (t, T, st) => { const e = Math.exp(-t * 0.9); return (Math.sin(2 * Math.PI * 110 * t) * 0.4 + Math.sin(2 * Math.PI * 171 * t + Math.sin(2 * Math.PI * 3 * t)) * 0.3 + Math.sin(2 * Math.PI * 263 * t) * 0.2 * Math.exp(-t * 2)) * e * 0.8; }) }
];
function synthBuf(ctx, sec, fn) {
  const sr = ctx.sampleRate, n = Math.floor(sr * sec), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), st = {};
  for (let i = 0; i < n; i++) d[i] = fn(i / sr, sec, st);
  return b;
}
