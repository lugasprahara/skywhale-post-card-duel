/* Skywhale Post — WebAudio sound effects synthesised in code.
   No audio files. The context is only created after a user gesture,
   and everything can be muted from the top bar or the M key. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  var ctx = null;
  var muted = false;

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return ctx; }
    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) return null;
    try { ctx = new AC(); } catch (e) { return null; }
    return ctx;
  }

  function tone(freq, dur, type, gain, slideTo, delay) {
    if (muted || !ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var osc = ctx.createOscillator();
    var amp = ctx.createGain();
    osc.type = type || 'sine';
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t0 + dur);
    amp.gain.setValueAtTime(0.0001, t0);
    amp.gain.exponentialRampToValueAtTime(gain || 0.12, t0 + 0.015);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(amp); amp.connect(ctx.destination);
    osc.start(t0); osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, gain, delay) {
    if (muted || !ensure()) return;
    var t0 = ctx.currentTime + (delay || 0);
    var len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    var buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    var data = buffer.getChannelData(0);
    for (var i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    var src = ctx.createBufferSource(); src.buffer = buffer;
    var filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 900;
    var amp = ctx.createGain(); amp.gain.value = gain || 0.15;
    src.connect(filter); filter.connect(amp); amp.connect(ctx.destination);
    src.start(t0);
  }

  var SOUNDS = {
    select: function () { tone(660, 0.07, 'triangle', 0.06); },
    play: function () { tone(420, 0.16, 'triangle', 0.12, 760); noise(0.12, 0.05); },
    counter: function () { tone(880, 0.12, 'square', 0.05); tone(1320, 0.18, 'square', 0.05, null, 0.09); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { tone(f, 0.22, 'triangle', 0.11, null, i * 0.09); }); },
    lose: function () { tone(320, 0.4, 'sawtooth', 0.07, 140); noise(0.3, 0.1); },
    tie: function () { tone(440, 0.15, 'sine', 0.1); tone(440, 0.15, 'sine', 0.1, null, 0.16); },
    raise: function () { tone(740, 0.1, 'triangle', 0.1, 1180); tone(1480, 0.14, 'triangle', 0.08, null, 0.08); },
    draw: function () { noise(0.08, 0.06); tone(520, 0.08, 'sine', 0.05, 700); },
    relic: function () { [784, 988, 1175].forEach(function (f, i) { tone(f, 0.25, 'sine', 0.1, null, i * 0.1); }); },
    horn: function () { tone(233, 0.5, 'sawtooth', 0.06); tone(349, 0.5, 'sawtooth', 0.05, null, 0.02); },
    denied: function () { tone(180, 0.14, 'square', 0.06, 130); }
  };

  SP.audio = {
    play: function (name) { if (SOUNDS[name]) { try { SOUNDS[name](); } catch (e) { /* audio is decoration */ } } },
    unlock: function () { ensure(); },
    setMuted: function (m) { muted = !!m; },
    isMuted: function () { return muted; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
