/* Skywhale Post — the five rival couriers of the Cloud Archipelago.
   Each has a home island, a favoured suit, an AI personality, a whale
   of their own, and a mouth on them. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  var RIVALS = [
    {
      id: 'pippa', name: 'Pippa Quickstamp', title: 'Apprentice of Gullrest',
      island: 'Gullrest Atoll', suit: 'gale', hull: 24, postage: 3,
      personality: 'eager', whale: 'Biscuit', hue: '#19c2b8', skin: '#f2c49b', hair: '#7a4a21', hat: 'cap',
      intro: 'First route of the season! Try to keep up, new courier!',
      taunt: 'Biscuit is faster than your whole post office!',
      hurt: 'Ow! That parcel had my lunch in it!',
      beaten: 'Fine, fine — the Gullrest route is yours. For now.'
    },
    {
      id: 'odo', name: 'Odo Brineledger', title: 'Harbourmaster of Soggy Bottom',
      island: 'Soggy Bottom', suit: 'rain', hull: 30, postage: 3,
      personality: 'miser', whale: 'Ledger', hue: '#5b7cff', skin: '#c98a5e', hair: '#2b2b33', hat: 'hood',
      intro: 'Every stamp accounted for. Every route taxed. Yours included.',
      taunt: 'I have filed your defeat in triplicate.',
      hurt: 'That was NOT in the ledger!',
      beaten: 'Impossible... my accounts were perfect...'
    },
    {
      id: 'marisol', name: 'Marisol Verdant', title: 'Warden of the Hanging Gardens',
      island: 'Verdant Terrace', suit: 'bloom', hull: 34, postage: 4,
      personality: 'combo', whale: 'Juniper', hue: '#e84fa3', skin: '#8a5a3b', hair: '#173d1e', hat: 'wreath',
      intro: 'The gardens bloom for couriers who fly in rhythm, darling.',
      taunt: 'One petal, two petals — watch the pattern grow.',
      hurt: 'You trampled my rhythm!',
      beaten: 'A new rhythm... the gardens approve of you.'
    },
    {
      id: 'karg', name: 'Karg Stonepost', title: 'Quarry Captain of Basalt Reach',
      island: 'Basalt Reach', suit: 'flint', hull: 40, postage: 4,
      personality: 'aggressive', whale: 'Anvil', hue: '#f2a71b', skin: '#d9a066', hair: '#4a4a52', hat: 'helm',
      intro: 'Routes are carved, not flown. Stand aside or be carved.',
      taunt: 'Anvil does not dodge. Anvil arrives.',
      hurt: 'A crack? In MY hull?',
      beaten: 'Hmph. Carved by a letter-carrier. Take the Reach.'
    },
    {
      id: 'vesper', name: 'Vesper Nocturne', title: 'Postmaster General of the Night Route',
      island: 'The Midnight Spire', suit: 'gale', hull: 48, postage: 5,
      personality: 'mastermind', whale: 'Eclipse', hue: '#8b6cff', skin: '#e8d8c8', hair: '#191926', hat: 'crown',
      intro: 'Every letter in the archipelago passes my desk. Including your challenge.',
      taunt: 'I read your hand before you drew it.',
      hurt: '...Interesting. Nobody stamps me twice.',
      beaten: 'The Night Route is yours, Postmaster. Fly it well.'
    }
  ];

  /* Quick Duel / Endless draw from the same cast, scaled up as storms deepen. */
  function rivalForStage(stage, rng) {
    var base = RIVALS[Math.min(stage, RIVALS.length - 1)];
    if (stage < RIVALS.length) return base;
    var clone = {};
    for (var k in base) clone[k] = base[k];
    var extra = stage - RIVALS.length + 1;
    clone.name = base.name + ' (Storm ' + (extra + 1) + ')';
    clone.hull = base.hull + extra * 10;
    clone.postage = base.postage + Math.min(2, extra);
    return clone;
  }

  SP.RIVALS = RIVALS;
  SP.rivalForStage = rivalForStage;
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
