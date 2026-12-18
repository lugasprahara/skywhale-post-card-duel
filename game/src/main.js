/* Skywhale Post — application state and action dispatch.
   Screens: title -> table -> draft -> table ... -> end.
   Deterministic screenshot states: ?shot=title|table|win|loss&seed=N
   build a fixed mid-duel / end state with no pending animation. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  var params = new URLSearchParams(global.location ? global.location.search : '');
  var app = {
    screen: 'title',
    run: null,
    selected: 0,
    difficulty: 'standard',
    save: SP.campaign.loadSave(),
    help: false,
    paused: false,
    taunt: null,
    shot: params.get('shot') || null,
    lastMode: 'campaign'
  };
  SP.audio.setMuted(app.save.muted);

  function render() { SP.render(app); }

  function bestAnswerIndex(duel) {
    var best = 0, bestDiff = -Infinity;
    duel.hand.forEach(function (_, i) {
      var f = SP.duel.forecast(duel, i);
      var card = SP.cardById(duel.hand[i]);
      var penalty = SP.duel.canAfford(duel, card) ? 0 : 50;
      if (f && f.diff - penalty > bestDiff) { bestDiff = f.diff - penalty; best = i; }
    });
    return best;
  }

  function startRun(mode, seed) {
    app.lastMode = mode;
    app.run = SP.campaign.newRun(mode, app.difficulty,
      seed || ('run-' + Date.now() + '-' + Math.floor(Math.random() * 1e9)));
    SP.campaign.startStage(app.run);
    app.screen = 'table';
    app.selected = bestAnswerIndex(app.run.duel);
    app.taunt = app.run.duel.rival.intro;
    app.help = false; app.paused = false;
    SP.audio.play('horn');
    render();
  }

  function afterClash(clash) {
    var duel = app.run.duel;
    if (!clash) { SP.audio.play('denied'); return; }
    if (clash.mine.counter > 0) SP.audio.play('counter');
    SP.audio.play(clash.verdict === 'win' ? 'win' : clash.verdict === 'lose' ? 'lose' : 'tie');
    app.taunt = clash.verdict === 'win' ? duel.rival.hurt : duel.rival.taunt;
    if (duel.phase === 'won' || duel.phase === 'lost') {
      var next = SP.campaign.settleDuel(app.run);
      if (next === 'draft') {
        app.screen = 'draft';
        SP.audio.play('relic');
      } else if (next === 'next') {
        SP.campaign.startStage(app.run);
        app.selected = bestAnswerIndex(app.run.duel);
        app.taunt = app.run.duel.rival.intro;
      } else {
        SP.campaign.recordResult(app.save, app.run);
        app.screen = 'end';
      }
    }
    render();
  }

  function dispatch(action, value, index) {
    var duel = app.run && app.run.duel;
    switch (action) {
      case 'start': startRun(value || 'campaign'); break;
      case 'again': startRun(app.lastMode); break;
      case 'title': app.screen = 'title'; app.run = null; app.help = false; render(); break;
      case 'quit': app.screen = 'title'; app.run = null; app.paused = false; render(); break;
      case 'difficulty': app.difficulty = value; SP.audio.play('select'); render(); break;
      case 'help': app.help = true; render(); break;
      case 'close-help': app.help = false; render(); break;
      case 'pause': app.paused = true; render(); break;
      case 'resume': app.paused = false; render(); break;
      case 'mute':
        app.save.muted = !app.save.muted;
        SP.audio.setMuted(app.save.muted);
        SP.campaign.storeSave(app.save);
        render();
        break;
      case 'select':
        app.selected = Number(index) || 0;
        SP.audio.play('select');
        render();
        break;
      case 'play':
        if (duel && duel.phase === 'play') {
          SP.audio.play('play');
          afterClash(SP.duel.playCard(duel, app.selected));
        }
        break;
      case 'next':
        if (duel) {
          SP.duel.nextRound(duel);
          app.selected = bestAnswerIndex(duel);
          app.taunt = duel.rival.taunt;
          SP.audio.play('draw');
          render();
        }
        break;
      case 'raise':
        if (duel && SP.duel.raiseStake(duel)) { SP.audio.play('raise'); render(); }
        else SP.audio.play('denied');
        break;
      case 'scrap':
        if (duel && SP.duel.scrap(duel, app.selected)) {
          app.selected = Math.min(app.selected, duel.hand.length - 1);
          SP.audio.play('draw');
          render();
        } else SP.audio.play('denied');
        break;
      case 'relic':
        SP.campaign.takeRelic(app.run, value);
        app.screen = 'table';
        app.selected = bestAnswerIndex(app.run.duel);
        app.taunt = app.run.duel.rival.intro;
        SP.audio.play('horn');
        render();
        break;
      default: break; /* noop: rival cards are display-only */
    }
  }

  /* ---- deterministic screenshot states ------------------------------- */

  function shotTable(seed) {
    app.difficulty = 'standard';
    app.run = SP.campaign.newRun('campaign', 'standard', seed);
    app.run.stage = 2;                       /* Marisol, mid-campaign */
    app.run.relics = ['compass', 'album'];
    app.run.score = 640;
    app.run.playerHull = 26;
    SP.campaign.startStage(app.run);
    var duel = app.run.duel;
    /* Play three honest rounds so hulls, combo, log and piles are real. */
    for (var r = 0; r < 3; r++) {
      SP.duel.playCard(duel, bestAnswerIndex(duel));
      if (duel.phase === 'resolved') SP.duel.nextRound(duel);
    }
    SP.duel.raiseStake(duel);
    SP.duel.raiseStake(duel);
    app.selected = bestAnswerIndex(duel);
    app.taunt = duel.rival.taunt;
    app.screen = 'table';
    render();
  }

  function shotEnd(seed, won) {
    app.run = SP.campaign.newRun('campaign', 'standard', seed);
    app.run.stage = won ? 4 : 3;
    app.run.relics = ['compass', 'album', 'postbox'];
    app.run.score = won ? 2840 : 1310;
    SP.campaign.startStage(app.run);
    var duel = app.run.duel;
    var guard = 0;
    while (duel.phase !== 'won' && duel.phase !== 'lost' && guard++ < 60) {
      var idx = bestAnswerIndex(duel);
      if (!won) { /* answer as badly as possible for an honest loss */
        var worst = Infinity;
        duel.hand.forEach(function (_, i) {
          var f = SP.duel.forecast(duel, i);
          if (f && f.diff < worst) { worst = f.diff; idx = i; }
        });
      }
      SP.duel.playCard(duel, idx);
      if (duel.phase === 'resolved') SP.duel.nextRound(duel);
    }
    if (won && duel.phase !== 'won') { duel.rivalHull = 0; duel.phase = 'won'; }
    if (!won && duel.phase !== 'lost') { duel.playerHull = 0; duel.phase = 'lost'; }
    duel.score = app.run.score;
    SP.campaign.settleDuel(app.run);
    if (won) { app.run.finished = true; app.run.victory = true; app.run.stage = 5; }
    app.run.score = duel.score;
    app.save.bestScore = Math.max(app.save.bestScore, app.run.score);
    app.save.campaignBest = won ? 5 : Math.max(app.save.campaignBest, 3);
    app.screen = 'end';
    render();
  }

  function boot() {
    var seed = params.get('seed') || 'skywhale-1';
    if (app.shot === 'table') shotTable(seed);
    else if (app.shot === 'win') shotEnd(seed, true);
    else if (app.shot === 'loss') shotEnd(seed, false);
    else { app.screen = 'title'; render(); }
  }

  SP.app = app;
  SP.dispatch = dispatch;
  if (typeof document !== 'undefined') {
    SP.input.attach(app, dispatch);
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
    else boot();
  }
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
