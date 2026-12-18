/* Skywhale Post — suits, the counter cycle, the 48-card courier deck,
   round weather, and the relics drafted between campaign rivals. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  /* Four suits, told apart by colour AND shape so a card reads at a glance.
     Counter cycle: Gale scatters Rain, Rain drowns Bloom,
     Bloom roots through Flint, Flint splits Gale. */
  var SUITS = {
    gale:  { id: 'gale',  name: 'Gale',  shape: 'spiral',   color: '#19c2b8', deep: '#0a5f63', soft: '#b8f3ec', beats: 'rain',  motto: 'scatters the rain' },
    rain:  { id: 'rain',  name: 'Rain',  shape: 'droplet',  color: '#5b7cff', deep: '#27357e', soft: '#c9d4ff', beats: 'bloom', motto: 'drowns the bloom' },
    bloom: { id: 'bloom', name: 'Bloom', shape: 'flower',   color: '#e84fa3', deep: '#7c1d55', soft: '#ffd3ea', beats: 'flint', motto: 'roots through flint' },
    flint: { id: 'flint', name: 'Flint', shape: 'triangle', color: '#f2a71b', deep: '#7a4a05', soft: '#ffe3ae', beats: 'gale',  motto: 'splits the gale' }
  };
  var SUIT_ORDER = ['gale', 'rain', 'bloom', 'flint'];

  function counters(a, b) { return SUITS[a] && SUITS[a].beats === b; }
  function counteredBy(suit) {
    for (var i = 0; i < SUIT_ORDER.length; i++) {
      if (SUITS[SUIT_ORDER[i]].beats === suit) return SUIT_ORDER[i];
    }
    return null;
  }

  /* Effect kinds a card can carry into a clash. */
  var EFFECTS = {
    none:   { label: '', text: '' },
    draw:   { label: 'Swift Post', text: 'Draw a card after the clash.' },
    mend:   { label: 'Patch Kit', text: 'Mend 3 hull after the clash.' },
    surge:  { label: 'Extra Stamps', text: 'Gain 2 postage after the clash.' },
    pierce: { label: 'Headwind Cutter', text: 'Ignores the rival counter bonus.' },
    echo:   { label: 'Echo Horn', text: 'Your combo grows by +1 extra.' },
    shield: { label: 'Ballast Screen', text: 'Block 3 damage this clash.' },
    gust:   { label: 'Second Gust', text: '+2 if your suit counters the rival.' },
    anchor: { label: 'Sky Anchor', text: 'Ties count as your win by 2.' }
  };

  /* Twelve named cards per suit, values 1..12. Postage cost climbs with
     value, so the big sky-whales must be saved for the right weather. */
  var CARD_NAMES = {
    gale: ['Paper Kite', 'Post Sparrow', 'Ribbon Runner', 'Tradewind Sloop', 'Cloud Shepherd',
           'Parcel Glider', 'Storm Herald', 'Whistleback Whale', 'Cyclone Courier',
           'High Route Matriarch', 'Tempest Postmaster', 'The First Skywhale'],
    rain: ['Dewdrop Note', 'Puddle Postman', 'Mist Bell Ferry', 'Rain Barrel Barge', 'Monsoon Messenger',
           'Cloudburst Cutter', 'Floodgate Runner', 'Greywater Whale', 'Deluge Dispatcher',
           'Reservoir Leviathan', 'Monsoon Postmaster', 'Mother of All Rain'],
    bloom: ['Seed Packet', 'Petal Courier', 'Windowbox Ferry', 'Pollen Drifter', 'Orchard Raft',
            'Vine Bridge Tender', 'Blossom Barge', 'Gardenback Whale', 'Thorn Route Warden',
            'Canopy Cathedral', 'Bloom Postmaster', 'The World-Tree Whale'],
    flint: ['Spark Chip', 'Pebble Porter', 'Cold Forge Barge', 'Basalt Barge', 'Quarry Kite',
            'Obsidian Runner', 'Anvilback Tender', 'Granite Whale', 'Faultline Courier',
            'Mountain Posthouse', 'Flint Postmaster', 'The Sleeping Volcano']
  };

  var EFFECT_BY_VALUE = {
    1: 'surge', 2: 'draw', 3: 'none', 4: 'shield', 5: 'echo', 6: 'none',
    7: 'mend', 8: 'gust', 9: 'pierce', 10: 'draw', 11: 'anchor', 12: 'none'
  };

  function costFor(value) {
    if (value <= 2) return 0;
    if (value <= 5) return 1;
    if (value <= 8) return 2;
    if (value <= 10) return 3;
    return 4;
  }

  var DECK = [];
  SUIT_ORDER.forEach(function (suit) {
    for (var v = 1; v <= 12; v++) {
      var effect = EFFECT_BY_VALUE[v];
      DECK.push({
        id: suit + '-' + v,
        suit: suit,
        value: v,
        cost: costFor(v),
        name: CARD_NAMES[suit][v - 1],
        effect: effect,
        effectLabel: EFFECTS[effect].label,
        text: EFFECTS[effect].text,
        scene: (v * 7 + SUIT_ORDER.indexOf(suit) * 3) % 6
      });
    }
  });

  function cardById(id) {
    for (var i = 0; i < DECK.length; i++) if (DECK[i].id === id) return DECK[i];
    return null;
  }

  /* Weather rolls fresh every round and bends the clash. */
  var WEATHER = [
    { id: 'tailwind', name: 'Tailwind Corridor', suit: 'gale', bonus: 2, text: 'Gale cards +2 this round.' },
    { id: 'monsoon', name: 'Monsoon Shelf', suit: 'rain', bonus: 2, text: 'Rain cards +2 this round.' },
    { id: 'pollen', name: 'Pollen Drift', suit: 'bloom', bonus: 2, text: 'Bloom cards +2 this round.' },
    { id: 'ashfall', name: 'Gritfall', suit: 'flint', bonus: 2, text: 'Flint cards +2 this round.' },
    { id: 'crosswind', name: 'Crosswind Shear', suit: null, bonus: 0, counterDouble: true, text: 'Counter bonuses are doubled.' },
    { id: 'calm', name: 'Glass Calm', suit: null, bonus: 0, text: 'Still air. No weather bonus.' },
    { id: 'updraft', name: 'Thermal Updraft', suit: null, bonus: 1, allBonus: true, text: 'Every card +1 this round.' },
    { id: 'fogbank', name: 'Fogbank', suit: null, bonus: 0, fog: true, text: 'Fog: counter bonuses are halved.' }
  ];

  /* Relics drafted 1-of-3 between campaign rivals (and in Endless Storm). */
  var RELICS = [
    { id: 'compass', name: 'Brass Route Compass', icon: 'compass', text: 'Your counter bonus is +1 stronger.' },
    { id: 'harness', name: 'Whalebone Harness', icon: 'harness', text: '+8 max hull, and mend 8 now.' },
    { id: 'album', name: 'Stamp Album', icon: 'album', text: 'Gain +1 postage every round.' },
    { id: 'postbox', name: 'Iron Postbox', icon: 'postbox', text: 'Block 2 damage every clash.' },
    { id: 'posthorn', name: 'Second Posthorn', icon: 'horn', text: 'Combo bonus cap rises by 2.' },
    { id: 'cloudhook', name: 'Cloudhook', icon: 'hook', text: 'Draw an extra card each round (hand 8).' },
    { id: 'ledger', name: 'Gilded Ledger', icon: 'ledger', text: 'Score from clashes is +50%.' },
    { id: 'saddle', name: 'Storm Saddle', icon: 'saddle', text: 'Weather bonuses for you are +1 stronger.' },
    { id: 'kite', name: 'Spare Kite', icon: 'kite', text: 'Once per duel, a lost clash deals no damage.' }
  ];

  var DIFFICULTIES = {
    calm:     { id: 'calm', name: 'Calm Skies', rivalHull: 0.8, rivalDamage: 0, aiSmart: 0.35, text: 'Gentle rivals, room to learn the routes.' },
    standard: { id: 'standard', name: 'Trade Winds', rivalHull: 1, rivalDamage: 0, aiSmart: 0.7, text: 'The honest courier circuit.' },
    tempest:  { id: 'tempest', name: 'Tempest Season', rivalHull: 1.25, rivalDamage: 1, aiSmart: 1, text: 'Hardened rivals who read your hand.' }
  };

  SP.SUITS = SUITS;
  SP.SUIT_ORDER = SUIT_ORDER;
  SP.counters = counters;
  SP.counteredBy = counteredBy;
  SP.EFFECTS = EFFECTS;
  SP.DECK = DECK;
  SP.cardById = cardById;
  SP.WEATHER = WEATHER;
  SP.RELICS = RELICS;
  SP.DIFFICULTIES = DIFFICULTIES;
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
