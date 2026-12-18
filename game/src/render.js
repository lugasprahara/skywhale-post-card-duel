/* Skywhale Post — DOM rendering for every screen: title, the duel
   table, relic draft, win/loss, help and pause. Rendering is a pure
   function of app state; input.js owns the events. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function stamps(cost) {
    if (cost === 0) return '<span class="stamp free">FREE</span>';
    var out = '';
    for (var i = 0; i < cost; i++) out += '<span class="stamp" title="postage"></span>';
    return out;
  }

  /* One card face. size: 'big' (your hand) or 'small' (rival hand). */
  function cardHtml(card, opts) {
    opts = opts || {};
    var suit = SP.SUITS[card.suit];
    var classes = ['card', opts.size || 'big', 'suit-' + card.suit];
    if (opts.selected) classes.push('selected');
    if (opts.intent) classes.push('intent');
    if (opts.unaffordable) classes.push('unaffordable');
    if (opts.dim) classes.push('dim');
    var counterNote = '';
    if (opts.versusSuit) {
      if (SP.counters(card.suit, opts.versusSuit)) counterNote = '<div class="counter-tag good">COUNTERS +' + SP.duel.COUNTER_BONUS + '</div>';
      else if (SP.counters(opts.versusSuit, card.suit)) counterNote = '<div class="counter-tag bad">COUNTERED</div>';
    }
    return '<button type="button" class="' + classes.join(' ') + '" data-action="' + (opts.action || 'select') +
      '" data-index="' + (opts.index == null ? '' : opts.index) + '" style="--suit:' + suit.color +
      ';--suit-deep:' + suit.deep + ';--suit-soft:' + suit.soft + '" aria-label="' +
      esc(card.name + ', ' + suit.name + ' ' + card.value + ', cost ' + card.cost) + '">' +
      '<span class="card-top"><span class="card-value">' + card.value + '</span>' +
      SP.art.suitIcon(card.suit, opts.size === 'small' ? 20 : 26) +
      '<span class="card-cost">' + stamps(card.cost) + '</span></span>' +
      SP.art.cardArt(card) +
      '<span class="card-name">' + esc(card.name) + '</span>' +
      '<span class="card-suitline">' + suit.name + '</span>' +
      (card.effectLabel ? '<span class="card-effect"><b>' + esc(card.effectLabel) + '.</b> ' + esc(card.text) + '</span>' : '') +
      counterNote +
      (opts.intent ? '<span class="intent-tag">RIVAL PLAYS THIS</span>' : '') +
      (opts.keyHint ? '<span class="key-hint">' + opts.keyHint + '</span>' : '') +
      '</button>';
  }

  function hullBar(current, max, cls) {
    var pct = Math.max(0, Math.min(100, (current / max) * 100));
    return '<div class="hull ' + (cls || '') + '"><div class="hull-fill" style="width:' + pct + '%"></div>' +
      '<span class="hull-text">Hull ' + Math.max(0, current) + ' / ' + max + '</span></div>';
  }

  function cycleDiagram(size) {
    var order = SP.SUIT_ORDER;
    var pos = { gale: [50, 15], rain: [83, 47], bloom: [50, 79], flint: [17, 47] };
    var arrows = '';
    order.forEach(function (suit) {
      var a = pos[suit], b = pos[SP.SUITS[suit].beats];
      var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
      var dx = b[0] - a[0], dy = b[1] - a[1];
      var len = Math.sqrt(dx * dx + dy * dy);
      var ux = dx / len, uy = dy / len;
      arrows += '<line x1="' + (a[0] + ux * 13) + '" y1="' + (a[1] + uy * 13) + '" x2="' + (b[0] - ux * 15) +
        '" y2="' + (b[1] - uy * 15) + '" stroke="' + SP.SUITS[suit].color + '" stroke-width="3.4" marker-end="url(#arrow)"/>' +
        '<text x="' + mx + '" y="' + (my - 3) + '" class="cycle-plus">+3</text>';
    });
    var nodes = order.map(function (suit) {
      var p = pos[suit];
      return '<g transform="translate(' + (p[0] - 11) + ' ' + (p[1] - 11) + ') scale(0.22)">' +
        SP.art.suitIcon(suit, 100).replace(/<svg[^>]*>/, '').replace('</svg>', '') + '</g>' +
        '<text x="' + p[0] + '" y="' + (p[1] + (suit === 'gale' ? -14 : 20)) + '" class="cycle-label" fill="' + SP.SUITS[suit].color + '">' +
        SP.SUITS[suit].name + '</text>';
    }).join('');
    return '<svg class="cycle" width="' + (size || 118) + '" height="' + (size || 118) + '" viewBox="0 0 100 100" aria-label="Counter cycle: Gale beats Rain beats Bloom beats Flint beats Gale">' +
      '<defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">' +
      '<path d="M0 0 L7 3.5 L0 7Z" fill="#ffd94d"/></marker></defs>' + arrows + nodes + '</svg>';
  }

  function topBar(app, duel) {
    var run = app.run;
    var modeName = { campaign: 'Campaign', quick: 'Quick Duel', endless: 'Endless Storm' }[run.mode];
    var stage = run.mode === 'campaign' ? 'Route ' + (run.stage + 1) + ' of 5' :
      run.mode === 'endless' ? 'Storm ' + (run.stage + 1) : 'Single route';
    return '<header class="topbar">' +
      '<div class="brand">' + SP.art.suitIcon('gale', 22) + '<span>Skywhale Post</span></div>' +
      '<div class="top-stat">' + modeName + ' · ' + stage + '</div>' +
      '<div class="top-stat">Round <b>' + duel.round + '</b></div>' +
      '<div class="top-stat weather-chip" title="' + esc(duel.weather.text) + '">' + esc(duel.weather.name) + '</div>' +
      '<div class="top-stat score-chip">Score <b>' + duel.score + '</b></div>' +
      '<div class="top-actions">' +
      '<button data-action="help" title="How to play (H)">? Help</button>' +
      '<button data-action="pause" title="Pause (Esc)">Pause</button>' +
      '<button data-action="mute" title="Sound (M)">' + (app.save.muted ? 'Unmute' : 'Mute') + '</button>' +
      '<button data-action="quit" title="Abandon run">Quit</button>' +
      '</div></header>';
  }

  function rivalPanel(app, duel) {
    var rival = duel.rival;
    var intentCard = SP.cardById(duel.rivalHand[duel.intent]);
    return '<section class="panel rival-panel">' +
      '<div class="panel-head">' + SP.art.portrait(rival, 54) +
      '<div><div class="panel-name">' + esc(rival.name) + '</div>' +
      '<div class="panel-sub">' + esc(rival.title) + '</div>' +
      '<div class="panel-sub">Whale: <b>' + esc(rival.whale) + '</b> · ' + esc(rival.island) + '</div></div></div>' +
      hullBar(duel.rivalHull, duel.rivalMaxHull, 'rival') +
      '<div class="intent-banner">Intent: <b>' + esc(intentCard.name) + '</b> — ' +
      SP.SUITS[intentCard.suit].name + ' ' + intentCard.value +
      (SP.counteredBy(intentCard.suit) ? ' · counter with <b>' + SP.SUITS[SP.counteredBy(intentCard.suit)].name + '</b>!' : '') +
      '</div>' +
      '<div class="taunt">“' + esc(app.taunt || rival.taunt) + '”</div>' +
      '</section>';
  }

  function playerPanel(app, duel) {
    var relics = duel.relics.map(function (id) {
      var r = SP.RELICS.filter(function (x) { return x.id === id; })[0];
      return r ? '<span class="relic-chip" title="' + esc(r.name + ': ' + r.text) + '">' + SP.art.relicIcon(r.icon, 22) + esc(r.name) + '</span>' : '';
    }).join('');
    return '<section class="panel player-panel">' +
      '<div class="panel-head">' + SP.art.portrait(SP.art.PLAYER, 54) +
      '<div><div class="panel-name">You, Courier of the Archipelago</div>' +
      '<div class="panel-sub">Whale: <b>Postscript</b></div></div></div>' +
      hullBar(duel.playerHull, duel.playerMaxHull, 'player') +
      '<div class="postage-row"><span>Postage</span><span class="postage-pips">' +
      Array.from({ length: SP.duel.MAX_POSTAGE }, function (_, i) {
        return '<span class="pip' + (i < duel.postage ? ' on' : '') + '"></span>';
      }).join('') + '</span><b>' + duel.postage + '</b></div>' +
      (relics ? '<div class="relic-row">' + relics + '</div>' : '<div class="relic-row empty">No relics yet — win a route to draft one.</div>') +
      '</section>';
  }

  function forecastHtml(app, duel) {
    if (duel.phase === 'resolved' && duel.lastClash) {
      var c = duel.lastClash;
      var verdict = c.verdict === 'win' ? 'CLASH WON +' + c.scoreGain + ' score' :
        c.verdict === 'lose' ? 'CLASH LOST — ' + c.damageToPlayer + ' hull damage' : 'DEAD HEAT';
      return '<div class="clash-result ' + c.verdict + '">' + verdict + '</div>' +
        '<div class="clash-detail">' + esc(c.card.name) + ' <b>' + c.mine.total + '</b> vs ' +
        esc(c.rivalCard.name) + ' <b>' + c.theirs.total + '</b>' +
        (c.mine.counter ? ' · counter +' + c.mine.counter : '') +
        (c.mine.combo ? ' · combo +' + c.mine.combo : '') + '</div>' +
        '<button class="primary big" data-action="next">Next round ▸</button>';
    }
    var f = SP.duel.forecast(duel, app.selected);
    if (!f) return '<div class="forecast">Pick a card from your hand.</div>';
    function parts(p) {
      var bits = [p.base];
      if (p.counter) bits.push('counter +' + p.counter);
      if (p.weather) bits.push('weather +' + p.weather);
      if (p.combo) bits.push('combo +' + p.combo);
      if (p.gust) bits.push('gust +' + p.gust);
      return bits.join(' + ');
    }
    var outcome = f.diff > 0 ? '<span class="good">WIN by ' + f.diff + '</span>' :
      f.diff < 0 ? '<span class="bad">LOSE by ' + (-f.diff) + '</span>' : '<span class="tie">TIE</span>';
    var afford = SP.duel.canAfford(duel, f.card) || !SP.duel.anyAffordable(duel);
    return '<div class="forecast">' +
      '<div class="forecast-line"><b>' + esc(f.card.name) + '</b> ' + parts(f.mine) + ' = <b class="total">' + f.mine.total + '</b></div>' +
      '<div class="forecast-vs">vs</div>' +
      '<div class="forecast-line"><b>' + esc(f.rivalCard.name) + '</b> ' + parts(f.theirs) + ' = <b class="total">' + f.theirs.total + '</b></div>' +
      '<div class="forecast-outcome">' + outcome +
      (duel.stake ? ' · stake x' + (duel.stake + 1) : '') + '</div></div>' +
      '<div class="battle-actions">' +
      '<button class="primary big" data-action="play" ' + (afford ? '' : 'disabled') + '>Play card ▸</button>' +
      '<button data-action="raise" ' + (duel.stake >= SP.duel.MAX_STAKE ? 'disabled' : '') +
      ' title="Wager score: win bigger, lose harder (R)">Raise the Parcel' +
      (duel.stake ? ' x' + (duel.stake + 1) : '') + '</button>' +
      '<button data-action="scrap" title="Discard the selected card for +2 postage">Scrap +2 postage</button>' +
      '</div>' +
      (afford ? '' : '<div class="warn">Not enough postage — scrap a card or pick a cheaper route.</div>');
  }

  function tableHtml(app) {
    var duel = app.run.duel;
    var intentCard = SP.cardById(duel.rivalHand[duel.intent]);
    var rivalHand = duel.rivalHand.map(function (id, i) {
      return cardHtml(SP.cardById(id), {
        size: 'small', index: i, intent: i === duel.intent,
        action: 'noop', versusSuit: null, dim: i !== duel.intent
      });
    }).join('');
    var playerHand = duel.hand.map(function (id, i) {
      var card = SP.cardById(id);
      return cardHtml(card, {
        size: 'big', index: i, selected: i === app.selected,
        versusSuit: intentCard.suit,
        unaffordable: !SP.duel.canAfford(duel, card) && SP.duel.anyAffordable(duel),
        keyHint: String(i + 1)
      });
    }).join('');
    var log = duel.log.slice(-4).map(function (entry) {
      return '<div class="log-line ' + entry.kind + '">' + esc(entry.text) + '</div>';
    }).join('');
    var comboPct = Math.min(100, duel.combo * 20);
    return '<div class="screen table-screen">' + SP.art.backdrop() +
      topBar(app, duel) +
      '<main class="table-grid">' +
      '<div class="row rival-row">' + rivalPanel(app, duel) +
      '<section class="hand rival-hand" aria-label="Rival hand, face up">' + rivalHand + '</section>' +
      '<section class="panel cycle-panel"><div class="panel-title">Counter cycle</div>' + cycleDiagram(112) +
      '<div class="weather-note"><b>' + esc(duel.weather.name) + '</b><br>' + esc(duel.weather.text) + '</div></section></div>' +
      '<div class="row middle-row">' +
      '<section class="panel log-panel"><div class="panel-title">Route log</div>' + log + '</section>' +
      '<section class="panel battle-panel">' + forecastHtml(app, duel) + '</section>' +
      '<section class="panel piles-panel">' +
      '<div class="pile"><div class="pile-card back"></div><span>Your deck<br><b>' + duel.deck.length + '</b></span></div>' +
      '<div class="pile"><div class="pile-card discard">' +
      (duel.discard.length ? SP.art.suitIcon(SP.cardById(duel.discard[duel.discard.length - 1]).suit, 30) : '') +
      '</div><span>Discard<br><b>' + duel.discard.length + '</b></span></div>' +
      '<div class="pile"><div class="pile-card back rival-back"></div><span>Rival deck<br><b>' + duel.rivalDeck.length + '</b></span></div>' +
      '<div class="combo-meter"><div class="panel-title">Combo ' +
      (duel.comboSuit ? '· ' + SP.SUITS[duel.comboSuit].name + ' streak x' + duel.combo : '') + '</div>' +
      '<div class="combo-bar"><div style="width:' + comboPct + '%"></div></div>' +
      '</div><div class="stake-note">Stake: <b>' + (duel.stake ? 'x' + (duel.stake + 1) + ' — win big or forfeit ' + duel.stake * 40 : 'none') + '</b></div>' +
      '</section></div>' +
      '<div class="row player-row">' + playerPanel(app, duel) +
      '<section class="hand player-hand" aria-label="Your hand">' + playerHand + '</section>' +
      '<section class="panel keys-panel"><div class="panel-title">Controls</div>' +
      '<div><kbd>1</kbd>–<kbd>8</kbd> select · <kbd>←</kbd><kbd>→</kbd> move</div>' +
      '<div><kbd>Enter</kbd> play · <kbd>R</kbd> raise parcel</div>' +
      '<div><kbd>S</kbd> scrap · <kbd>H</kbd> help · <kbd>Esc</kbd> pause</div>' +
      '<div class="keys-note">Rival intent is face-up: counter its suit for +3, mind the weather, spend postage wisely.</div>' +
      '</section></div>' +
      '</main>' +
      (app.help ? helpHtml() : '') + (app.paused ? pauseHtml() : '') +
      '</div>';
  }

  function helpHtml() {
    return '<div class="overlay"><div class="sheet help-sheet">' +
      '<h2>How to fly the post</h2>' +
      '<div class="help-cols"><div>' +
      '<p>Each round the rival courier <b>commits to a card face-up</b> — that glowing card is coming at you. Answer with one card from your hand. Higher total wins the clash and deals the difference as hull damage.</p>' +
      '<p><b>Counter cycle (+3):</b> Gale scatters Rain, Rain drowns Bloom, Bloom roots through Flint, Flint splits Gale. Suits differ by colour <i>and</i> shape.</p>' +
      '<p><b>Weather</b> rolls every round and bends totals. <b>Postage</b> pays card costs and refills +2 a round; scrap a card for +2 in a pinch.</p></div><div>' +
      '<p><b>Combo:</b> answering in the same suit streak, matching your last value (pair), or climbing by one (run) grows a bonus.</p>' +
      '<p><b>Raise the Parcel</b> to wager: each raise multiplies clash score and adds damage both ways — lose and you forfeit score too.</p>' +
      '<p><b>Campaign:</b> beat five rival couriers, drafting a relic after each route. <b>Endless Storm</b> keeps escalating. Keys: 1–8, arrows, Enter, R raise, S scrap, H help, Esc pause, M mute.</p>' +
      '</div></div><button class="primary big" data-action="close-help">Back to the route</button></div></div>';
  }

  function pauseHtml() {
    return '<div class="overlay"><div class="sheet">' +
      '<h2>Paused over the clouds</h2><p>Your whale is circling. The parcels can wait a moment.</p>' +
      '<button class="primary big" data-action="resume">Resume</button> ' +
      '<button class="big" data-action="quit">Abandon run</button></div></div>';
  }

  function campaignMap(app) {
    var run = app.run;
    return '<div class="campaign-map">' + SP.RIVALS.map(function (rival, i) {
      var state = run && run.mode === 'campaign'
        ? (i < run.stage || (run.finished && run.victory) ? 'done' : i === run.stage ? 'current' : 'todo')
        : (i < app.save.campaignBest ? 'done' : 'todo');
      return '<div class="map-stop ' + state + '">' + SP.art.portrait(rival, 54) +
        '<div class="map-name">' + esc(rival.name) + '</div><div class="map-island">' + esc(rival.island) + '</div>' +
        '<div class="map-state">' + (state === 'done' ? 'Route won ✓' : state === 'current' ? 'You are here' : 'Hull ' + rival.hull) + '</div></div>' +
        (i < SP.RIVALS.length - 1 ? '<div class="map-route">- - - ✉ - - -</div>' : '');
    }).join('') + '</div>';
  }

  function titleHtml(app) {
    var diffButtons = Object.keys(SP.DIFFICULTIES).map(function (id) {
      var d = SP.DIFFICULTIES[id];
      return '<button class="diff' + (app.difficulty === id ? ' selected' : '') + '" data-action="difficulty" data-value="' + id +
        '" title="' + esc(d.text) + '">' + d.name + '</button>';
    }).join('');
    return '<div class="screen title-screen">' + SP.art.backdrop() +
      '<main class="title-main">' +
      '<div class="title-badge">The Cloud Archipelago Postal Service presents</div>' +
      '<h1>Skywhale Post</h1>' +
      '<div class="subtitle">Rival Couriers of the Cloud Archipelago</div>' +
      '<p class="title-blurb">Duel rival couriers card-to-card from the backs of sky-whales. ' +
      'Read their telegraphed intent, counter their suit, ride the weather, build combos — ' +
      'and raise the parcel when you are feeling brave.</p>' +
      '<div class="suit-strip">' + SP.SUIT_ORDER.map(function (suit) {
        var s = SP.SUITS[suit];
        return '<span class="suit-chip" style="--suit:' + s.color + '">' + SP.art.suitIcon(suit, 26) +
          '<b>' + s.name + '</b> ' + s.motto + '</span>';
      }).join('') + '</div>' +
      '<div class="mode-row">' +
      '<button class="mode-card primary-mode" data-action="start" data-value="campaign"><b>Campaign</b>' +
      '<span>Five rival couriers, relic drafts, one Night Route.</span></button>' +
      '<button class="mode-card" data-action="start" data-value="quick"><b>Quick Duel</b>' +
      '<span>One route against a random rival.</span></button>' +
      '<button class="mode-card" data-action="start" data-value="endless"><b>Endless Storm</b>' +
      '<span>Survive escalating storms. Best: ' + app.save.endlessBest + ' routes.</span></button>' +
      '</div>' +
      '<div class="diff-row"><span>Difficulty</span>' + diffButtons +
      '<button data-action="help">How to play</button>' +
      '<button data-action="mute">' + (app.save.muted ? 'Unmute' : 'Mute') + '</button></div>' +
      campaignMap(app) +
      '<div class="title-foot">Best score <b>' + app.save.bestScore + '</b> · Campaign best <b>' +
      app.save.campaignBest + '/5</b> · Routes won <b>' + app.save.duelsWon + '</b> · ' +
      '48 illustrated cards · 4 suits · 5 rivals · 9 relics · keyboard + mouse</div>' +
      '</main>' + (app.help ? helpHtml() : '') + '</div>';
  }

  function draftHtml(app) {
    var run = app.run;
    var next = SP.rivalForStage(run.stage, run.rng);
    return '<div class="screen draft-screen">' + SP.art.backdrop() +
      '<main class="sheet draft-sheet">' +
      '<h2>Route delivered!</h2>' +
      '<p>Score <b>' + run.score + '</b> · Hull mended to <b>' + run.playerHull + '/' + run.playerMaxHull +
      '</b>. Choose one piece of cargo before facing <b>' + esc(next.name) + '</b> of ' + esc(next.island) + '.</p>' +
      '<div class="draft-row">' + run.draft.map(function (relic) {
        return '<button class="relic-card" data-action="relic" data-value="' + relic.id + '">' +
          SP.art.relicIcon(relic.icon, 72) + '<b>' + esc(relic.name) + '</b><span>' + esc(relic.text) + '</span></button>';
      }).join('') + '</div>' + campaignMap(app) + '</main></div>';
  }

  function endHtml(app) {
    var run = app.run;
    var duel = run.duel;
    var won = run.victory;
    var heading = won
      ? (run.mode === 'campaign' ? 'Postmaster of the Archipelago!' : 'Route delivered!')
      : 'Shot down over ' + duel.rival.island;
    var sub = won
      ? (run.mode === 'campaign'
        ? 'Vesper Nocturne hands you the Night Route. Every letter in the sky is yours to fly.'
        : 'Your parcel lands exactly on time. The rival tips their hat and drifts away.')
      : duel.rival.name + ' keeps the route this time. Your whale limps home with the post intact.';
    var stats = duel.stats;
    return '<div class="screen end-screen">' + SP.art.backdrop() +
      '<main class="sheet end-sheet ' + (won ? 'won' : 'lost') + '">' +
      '<div class="end-portrait">' + SP.art.portrait(won ? SP.art.PLAYER : duel.rival, 110) + '</div>' +
      '<h2>' + heading + '</h2><p class="end-sub">' + esc(sub) + '</p>' +
      '<div class="end-quote">“' + esc(won ? duel.rival.beaten : duel.rival.taunt) + '” — ' + esc(duel.rival.name) + '</div>' +
      '<div class="end-stats">' +
      '<div><b>' + run.score + '</b><span>Final score</span></div>' +
      '<div><b>' + stats.wins + '/' + stats.clashes + '</b><span>Clashes won</span></div>' +
      '<div><b>' + stats.counters + '</b><span>Counters landed</span></div>' +
      '<div><b>x' + duel.bestCombo + '</b><span>Best combo</span></div>' +
      '<div><b>' + stats.damageDealt + '</b><span>Hull damage dealt</span></div>' +
      '<div><b>' + stats.raises + '</b><span>Parcels raised</span></div>' +
      '</div>' +
      (run.mode === 'campaign' ? campaignMap(app) : '') +
      '<div class="end-actions">' +
      '<button class="primary big" data-action="again">Fly again</button>' +
      '<button class="big" data-action="title">Title screen</button></div>' +
      '<div class="title-foot">Best score <b>' + app.save.bestScore + '</b> · Campaign best <b>' +
      app.save.campaignBest + '/5</b></div>' +
      '</main></div>';
  }

  function render(app) {
    var html;
    if (app.screen === 'title') html = titleHtml(app);
    else if (app.screen === 'draft') html = draftHtml(app);
    else if (app.screen === 'end') html = endHtml(app);
    else html = tableHtml(app);
    document.getElementById('app').innerHTML = html;
    document.body.className = app.shot ? 'shot-mode' : '';
  }

  SP.render = render;
  SP.renderParts = { cardHtml: cardHtml, cycleDiagram: cycleDiagram, esc: esc };
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
