/* Skywhale Post — rival courier brains. The rival commits to a card
   before you answer (the telegraphed intent), so each personality is
   really a style of commitment: eager, miserly, rhythmic, brutal,
   or reading your whole hand like an open letter. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  function affordable(state) {
    var out = [];
    state.rivalHand.forEach(function (id, i) {
      if (SP.cardById(id).cost <= state.rivalPostage) out.push(i);
    });
    return out.length ? out : state.rivalHand.map(function (_, i) { return i; });
  }

  function playerSuitProfile(state) {
    var counts = { gale: 0, rain: 0, bloom: 0, flint: 0 };
    state.hand.forEach(function (id) { counts[SP.cardById(id).suit] += 1; });
    return counts;
  }

  /* Expected strength of committing rival card i, given your hand:
     value + weather + counter against the suits you actually hold. */
  function expectedStrength(state, i) {
    var card = SP.cardById(state.rivalHand[i]);
    var profile = playerSuitProfile(state);
    var score = card.value;
    if (state.weather && state.weather.suit === card.suit) score += state.weather.bonus;
    if (state.weather && state.weather.allBonus) score += state.weather.bonus;
    var countered = SP.SUITS[card.suit].beats;
    score += (profile[countered] / Math.max(1, state.hand.length)) * SP.duel.COUNTER_BONUS;
    var predator = SP.counteredBy(card.suit);
    score -= (profile[predator] / Math.max(1, state.hand.length)) * SP.duel.COUNTER_BONUS;
    if (card.effect === 'pierce' || card.effect === 'anchor') score += 1.2;
    if (card.effect === 'mend' && state.rivalHull < state.rivalMaxHull * 0.5) score += 1.5;
    score -= card.cost * 0.35;
    return score;
  }

  function chooseIntent(state) {
    var options = affordable(state);
    var personality = state.rival.personality;
    var smart = SP.DIFFICULTIES[state.difficulty].aiSmart;
    var rng = state.rng;

    function bestBy(fn) {
      var best = options[0], bestScore = -Infinity;
      options.forEach(function (i) {
        var s = fn(SP.cardById(state.rivalHand[i]), i);
        if (s > bestScore) { bestScore = s; best = i; }
      });
      return best;
    }

    /* Even masterminds have off days on Calm Skies. */
    if (!rng.chance(smart)) return rng.pick(options);

    switch (personality) {
      case 'eager':
        /* Pippa leads with whatever looks shiniest, cost be damned. */
        return bestBy(function (c) { return c.value + rng.next() * 3; });
      case 'miser':
        /* Odo hoards postage early, splurges when hurt or late. */
        if (state.round < 4 && state.rivalHull > state.rivalMaxHull * 0.6) {
          return bestBy(function (c) { return c.value - c.cost * 2.2; });
        }
        return bestBy(function (c, i) { return expectedStrength(state, i); });
      case 'combo':
        /* Marisol keeps returning to her garden suit for rhythm. */
        return bestBy(function (c, i) {
          return expectedStrength(state, i) +
            (c.suit === state.rival.suit ? 2.4 : 0) +
            (state.lastRivalSuit === c.suit ? 1.2 : 0);
        });
      case 'aggressive':
        /* Karg simply brings the biggest rock. */
        return bestBy(function (c) { return c.value * 1.3 - c.cost * 0.2; });
      case 'mastermind':
      default:
        /* Vesper reads your hand and picks the least answerable card,
           saving her Postmaster cards for when you are cornered. */
        return bestBy(function (c, i) {
          var s = expectedStrength(state, i);
          if (c.value >= 11 && state.playerHull > 12) s -= 2;
          if (state.playerHull <= 8) s += c.value * 0.25;
          return s;
        });
    }
  }

  SP.ai = { chooseIntent: chooseIntent, expectedStrength: expectedStrength };
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
