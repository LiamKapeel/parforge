/* ParForge — shot-timer audio. Uses Web Audio for sample-accurate beeps. */
window.DF = window.DF || {};

DF.Audio = (function () {
  let ctx = null, master = null;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();
      master = ctx.createGain();
      master.connect(ctx.destination);
    }
    if (ctx.state === 'suspended') ctx.resume();
    master.gain.value = DF.settings ? DF.settings.volume : 0.8;
    return ctx;
  }

  // One tone, scheduled at absolute AudioContext time `at`.
  function tone(freq, dur, at, type = 'square', level = 0.32) {
    const c = ensure();
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, at);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(level, at + 0.005);
    g.gain.setValueAtTime(level, at + dur - 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    o.connect(g).connect(master);
    o.start(at);
    o.stop(at + dur + 0.02);
    scheduled.add(o);
    o.onended = () => scheduled.delete(o);
  }
  const scheduled = new Set();

  const PITCH = { low: 1800, mid: 2600, high: 3400 };

  return {
    unlock() { ensure(); },
    /** Kill any beeps that are scheduled but haven't played yet (pause / skip). */
    cancelAll() { scheduled.forEach(o => { try { o.stop(); } catch (e) {} }); scheduled.clear(); },
    now() { return ensure().currentTime; },
    /** Start signal — long, loud, timer-like. */
    start(at) {
      const f = PITCH[DF.settings?.pitch || 'mid'];
      tone(f, 0.38, at ?? ensure().currentTime + 0.01);
    },
    /** Par signal — two quick pips at a different pitch so you never confuse it with start. */
    par(at) {
      const t = at ?? ensure().currentTime + 0.01;
      const f = PITCH[DF.settings?.pitch || 'mid'] * 0.72;
      tone(f, 0.1, t);
      tone(f, 0.1, t + 0.14);
    },
    /** Soft tick for countdowns / UI. */
    tick() { const c = ensure(); tone(1200, 0.04, c.currentTime + 0.01, 'sine', 0.15); },
    /** Spoken range command (optional). */
    say(text) {
      if (!DF.settings?.voice || !('speechSynthesis' in window)) return;
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 1.05; u.pitch = 0.9; u.volume = DF.settings.volume;
      speechSynthesis.cancel();
      speechSynthesis.speak(u);
    },
  };
})();
