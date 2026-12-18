/* Skywhale Post — deterministic seeded random number generator.
   A tiny mulberry32 so duels, weather and screenshot states are reproducible
   from a seed, while ordinary play seeds itself from the clock. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  function hashSeed(text) {
    var h = 2166136261 >>> 0;
    var s = String(text == null ? 'skywhale' : text);
    for (var i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function makeRng(seed) {
    var state = (typeof seed === 'number' ? seed >>> 0 : hashSeed(seed)) || 1;
    function next() {
      state = (state + 0x6D2B79F5) >>> 0;
      var t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    }
    return {
      next: next,
      range: function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function (arr) { return arr[Math.floor(next() * arr.length)]; },
      chance: function (p) { return next() < p; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(next() * (i + 1));
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      },
      state: function () { return state; }
    };
  }

  SP.hashSeed = hashSeed;
  SP.makeRng = makeRng;
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
