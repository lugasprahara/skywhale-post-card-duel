/* Skywhale Post — the duel engine. Pure state transitions, no DOM:
   the same code drives the browser table and the Node simulation tests.
   A round: weather rolls, the rival telegraphs its card, you answer,
   values + counter + weather + combo resolve into hull damage. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  var COUNTER_BONUS = 3;
  var HAND_SIZE = 7;
  var MAX_POSTAGE = 9;
  var MAX_STAKE = 3;

  function hasRelic(state, id) { return state.relics.indexOf(id) !== -1; }

  function newDuel(opts) {
    var rng = SP.makeRng(opts.seed);
    var diff = SP.DIFFICULTIES[opts.difficulty || 'standard'];
    var rival = opts.rival;
    var deck = rng.shuffle(SP.DECK.map(function (c) { return c.id; }));
    var rivalDeck = rng.shuffle(SP.DECK.map(function (c) { return c.id; }));
    var state = {
      mode: opts.mode || 'quick',
      difficulty: diff.id,
      seed: opts.seed,
      rng: rng,
      rival: rival,
      round: 0,
      phase: 'play',           /* play | resolved | won | lost */
      playerHull: opts.playerHull != null ? opts.playerHull : 30,
      playerMaxHull: opts.playerMaxHull != null ? opts.playerMaxHull : 30,
      rivalHull: Math.round(rival.hull * diff.rivalHull),
      rivalMaxHull: Math.round(rival.hull * diff.rivalHull),
      postage: 4,
      rivalPostage: rival.postage + 1,
      hand: [], rivalHand: [],
      deck: deck, rivalDeck: rivalDeck,
      discard: [], rivalDiscard: [],
      weather: null,
      intent: null,            /* index into rivalHand, telegraphed */
      stake: 0,
      combo: 0, comboSuit: null, lastValue: null, bestCombo: 0,
      score: opts.score || 0,
      relics: (opts.relics || []).slice(),
      kiteUsed: false,
      log: [],
      lastClash: null,
      stats: { clashes: 0, wins: 0, counters: 0, damageDealt: 0, damageTaken: 0, raises: 0 }
    };
    for (var i = 0; i < HAND_SIZE; i++) {
      state.hand.push(state.deck.pop());
      state.rivalHand.push(state.rivalDeck.pop());
    }
    if (hasRelic(state, 'cloudhook')) state.hand.push(state.deck.pop());
    log(state, 'Route opened against ' + rival.name + ' of ' + rival.island + '.');
    startRound(state);
    return state;
  }

  function log(state, text, kind) {
    state.log.push({ round: state.round, text: text, kind: kind || 'info' });
    if (state.log.length > 40) state.log.shift();
  }

  function handLimit(state) { return HAND_SIZE + (hasRelic(state, 'cloudhook') ? 1 : 0); }

  function drawCards(state, who, n) {
    for (var i = 0; i < n; i++) {
      if (who === 'player') {
        if (!state.deck.length) { state.deck = state.rng.shuffle(state.discard); state.discard = []; }
        if (state.deck.length && state.hand.length < 10) state.hand.push(state.deck.pop());
      } else {
        if (!state.rivalDeck.length) { state.rivalDeck = state.rng.shuffle(state.rivalDiscard); state.rivalDiscard = []; }
        if (state.rivalDeck.length && state.rivalHand.length < 10) state.rivalHand.push(state.rivalDeck.pop());
      }
    }
  }

  /* Weather + postage income + the rival commits to a card face-up. */
  function startRound(state) {
    state.round += 1;
    state.phase = 'play';
    state.stake = 0;
    state.weather = state.rng.pick(SP.WEATHER);
    var income = 2 + (hasRelic(state, 'album') ? 1 : 0);
    if (state.round > 1) {
      state.postage = Math.min(MAX_POSTAGE, state.postage + income);
      state.rivalPostage = Math.min(MAX_POSTAGE, state.rivalPostage + 2);
    }
    state.intent = SP.ai.chooseIntent(state);
    var intentCard = SP.cardById(state.rivalHand[state.intent]);
    log(state, 'Round ' + state.round + ' — ' + state.weather.name + '. ' +
      state.rival.name.split(' ')[0] + ' will play ' + intentCard.name +
      ' (' + SP.SUITS[intentCard.suit].name + ' ' + intentCard.value + ').', 'weather');
    return state;
  }

  function counterBonusFor(state, suit, foeSuit, isPlayer) {
    if (!SP.counters(suit, foeSuit)) return 0;
    var bonus = COUNTER_BONUS;
    if (isPlayer && hasRelic(state, 'compass')) bonus += 1;
    if (state.weather && state.weather.counterDouble) bonus *= 2;
    if (state.weather && state.weather.fog) bonus = Math.ceil(bonus / 2);
    return bonus;
  }

  function weatherBonusFor(state, card, isPlayer) {
    var w = state.weather;
    if (!w) return 0;
    var bonus = 0;
    if (w.suit === card.suit) bonus += w.bonus;
    if (w.allBonus) bonus += w.bonus;
    if (bonus > 0 && isPlayer && hasRelic(state, 'saddle')) bonus += 1;
    return bonus;
  }

  /* Combo: same-suit streaks, matching the last value (a pair), or
     climbing one step (a run) all feed one growing bonus. */
  function comboBonusFor(state, card) {
    var cap = 4 + (hasRelic(state, 'posthorn') ? 2 : 0);
    var bonus = Math.min(state.combo, cap);
    if (state.lastValue != null && card.value === state.lastValue) bonus += 2;
    if (state.lastValue != null && card.value === state.lastValue + 1) bonus += 1;
    return bonus;
  }

  function effectiveValue(state, card, foeCard, isPlayer) {
    var parts = {
      base: card.value,
      counter: counterBonusFor(state, card.suit, foeCard.suit, isPlayer),
      weather: weatherBonusFor(state, card, isPlayer),
      combo: isPlayer ? comboBonusFor(state, card) : 0,
      gust: 0
    };
    if (card.effect === 'gust' && SP.counters(card.suit, foeCard.suit)) parts.gust = 2;
    parts.total = parts.base + parts.counter + parts.weather + parts.combo + parts.gust;
    return parts;
  }

  function canAfford(state, card) { return card.cost <= state.postage; }
  function anyAffordable(state) {
    return state.hand.some(function (id) { return canAfford(state, SP.cardById(id)); });
  }

  /* Scrap a card for postage when the hand is too expensive to fly. */
  function scrap(state, handIndex) {
    if (state.phase !== 'play' || handIndex < 0 || handIndex >= state.hand.length) return false;
    var id = state.hand.splice(handIndex, 1)[0];
    state.discard.push(id);
    state.postage = Math.min(MAX_POSTAGE, state.postage + 2);
    log(state, 'Scrapped ' + SP.cardById(id).name + ' for +2 postage.', 'info');
    drawCards(state, 'player', 1);
    return true;
  }

  function raiseStake(state) {
    if (state.phase !== 'play' || state.stake >= MAX_STAKE) return false;
    state.stake += 1;
    state.stats.raises += 1;
    log(state, 'Raised the parcel! Stake x' + (state.stake + 1) + ' on this clash.', 'stake');
    return true;
  }

  /* Resolve one clash. handIndex = the player's chosen card. */
  function playCard(state, handIndex) {
    if (state.phase !== 'play') return null;
    var cardId = state.hand[handIndex];
    if (!cardId) return null;
    var card = SP.cardById(cardId);
    if (!canAfford(state, card) && anyAffordable(state)) return null;

    var rivalCardId = state.rivalHand[state.intent];
    var rivalCard = SP.cardById(rivalCardId);

    state.postage -= Math.min(card.cost, state.postage);
    state.rivalPostage -= Math.min(rivalCard.cost, state.rivalPostage);
    state.hand.splice(handIndex, 1);
    state.rivalHand.splice(state.intent, 1);
    state.discard.push(cardId);
    state.rivalDiscard.push(rivalCardId);

    var mine = effectiveValue(state, card, rivalCard, true);
    var theirs = effectiveValue(state, rivalCard, card, false);
    if (card.effect === 'pierce') theirs.total -= theirs.counter;
    if (rivalCard.effect === 'pierce') mine.total -= mine.counter;

    var diff = mine.total - theirs.total;
    if (diff === 0 && card.effect === 'anchor') diff = 2;
    if (diff === 0 && rivalCard.effect === 'anchor') diff = -2;

    var clash = {
      round: state.round, card: card, rivalCard: rivalCard,
      mine: mine, theirs: theirs, diff: diff, stake: state.stake,
      damageToRival: 0, damageToPlayer: 0, scoreGain: 0, verdict: 'tie'
    };
    state.stats.clashes += 1;
    if (mine.counter > 0) state.stats.counters += 1;

    if (diff > 0) {
      clash.verdict = 'win';
      clash.damageToRival = diff + state.stake;
      if (rivalCard.effect === 'shield') clash.damageToRival = Math.max(0, clash.damageToRival - 3);
      state.rivalHull -= clash.damageToRival;
      var mult = 1 + state.stake + Math.min(state.combo, 3) * 0.5;
      clash.scoreGain = Math.round((clash.damageToRival * 12 + mine.total * 2) * mult);
      if (hasRelic(state, 'ledger')) clash.scoreGain = Math.round(clash.scoreGain * 1.5);
      state.score += clash.scoreGain;
      state.stats.wins += 1;
      state.stats.damageDealt += clash.damageToRival;
      log(state, card.name + ' (' + mine.total + ') beats ' + rivalCard.name + ' (' + theirs.total +
        ') — ' + clash.damageToRival + ' hull damage, +' + clash.scoreGain + ' score.', 'win');
    } else if (diff < 0) {
      clash.verdict = 'lose';
      clash.damageToPlayer = -diff + state.stake +
        SP.DIFFICULTIES[state.difficulty].rivalDamage;
      if (card.effect === 'shield') clash.damageToPlayer = Math.max(0, clash.damageToPlayer - 3);
      if (hasRelic(state, 'postbox')) clash.damageToPlayer = Math.max(0, clash.damageToPlayer - 2);
      if (hasRelic(state, 'kite') && !state.kiteUsed && clash.damageToPlayer > 0) {
        state.kiteUsed = true;
        clash.damageToPlayer = 0;
        log(state, 'The Spare Kite catches you — no damage!', 'info');
      }
      state.playerHull -= clash.damageToPlayer;
      if (state.stake > 0) {
        var forfeit = state.stake * 40;
        state.score = Math.max(0, state.score - forfeit);
        clash.scoreGain = -forfeit;
      }
      state.stats.damageTaken += clash.damageToPlayer;
      log(state, rivalCard.name + ' (' + theirs.total + ') beats ' + card.name + ' (' + mine.total +
        ') — you take ' + clash.damageToPlayer + ' hull damage.', 'lose');
    } else {
      clash.damageToRival = 1; clash.damageToPlayer = 1;
      state.rivalHull -= 1; state.playerHull -= 1;
      log(state, 'Dead heat at ' + mine.total + ' — both whales clip wings, 1 damage each.', 'tie');
    }

    /* Card effects land after the clash. */
    applyEffect(state, card, 'player');
    applyEffect(state, rivalCard, 'rival');

    /* Combo bookkeeping for the next answer. */
    if (state.comboSuit === card.suit) state.combo += 1;
    else { state.comboSuit = card.suit; state.combo = 1; }
    if (card.effect === 'echo') state.combo += 1;
    state.lastValue = card.value;
    state.bestCombo = Math.max(state.bestCombo, state.combo);

    drawCards(state, 'player', Math.max(0, handLimit(state) - state.hand.length));
    drawCards(state, 'rival', Math.max(0, HAND_SIZE - state.rivalHand.length));

    state.lastClash = clash;
    if (state.rivalHull <= 0 && state.playerHull > 0) state.phase = 'won';
    else if (state.playerHull <= 0) state.phase = 'lost';
    else state.phase = 'resolved';
    return clash;
  }

  function applyEffect(state, card, who) {
    var isPlayer = who === 'player';
    if (card.effect === 'draw') drawCards(state, who, 1);
    else if (card.effect === 'mend') {
      if (isPlayer) state.playerHull = Math.min(state.playerMaxHull, state.playerHull + 3);
      else state.rivalHull = Math.min(state.rivalMaxHull, state.rivalHull + 3);
    } else if (card.effect === 'surge') {
      if (isPlayer) state.postage = Math.min(MAX_POSTAGE, state.postage + 2);
      else state.rivalPostage = Math.min(MAX_POSTAGE, state.rivalPostage + 2);
    }
  }

  function nextRound(state) {
    if (state.phase !== 'resolved') return state;
    return startRound(state);
  }

  /* Forecast shown on hover/selection: what this answer would total. */
  function forecast(state, handIndex) {
    var card = SP.cardById(state.hand[handIndex]);
    var rivalCard = SP.cardById(state.rivalHand[state.intent]);
    if (!card || !rivalCard) return null;
    var mine = effectiveValue(state, card, rivalCard, true);
    var theirs = effectiveValue(state, rivalCard, card, false);
    if (card.effect === 'pierce') theirs.total -= theirs.counter;
    if (rivalCard.effect === 'pierce') mine.total -= mine.counter;
    return { mine: mine, theirs: theirs, diff: mine.total - theirs.total, card: card, rivalCard: rivalCard };
  }

  SP.duel = {
    COUNTER_BONUS: COUNTER_BONUS, HAND_SIZE: HAND_SIZE,
    MAX_POSTAGE: MAX_POSTAGE, MAX_STAKE: MAX_STAKE,
    newDuel: newDuel, startRound: startRound, playCard: playCard,
    nextRound: nextRound, scrap: scrap, raiseStake: raiseStake,
    forecast: forecast, canAfford: canAfford, anyAffordable: anyAffordable,
    effectiveValue: effectiveValue, hasRelic: hasRelic, log: log
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
