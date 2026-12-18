/* Skywhale Post — the meta game around duels: three modes, the
   five-rival campaign ladder, relic drafts between routes, Endless
   Storm escalation, and localStorage records. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  var SAVE_KEY = 'skywhale-post-save-v1';

  function loadSave() {
    var fallback = { bestScore: 0, campaignBest: 0, endlessBest: 0, duelsWon: 0, muted: false };
    try {
      var raw = global.localStorage && global.localStorage.getItem(SAVE_KEY);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      for (var k in fallback) if (parsed[k] == null) parsed[k] = fallback[k];
      return parsed;
    } catch (e) { return fallback; }
  }

  function storeSave(save) {
    try {
      if (global.localStorage) global.localStorage.setItem(SAVE_KEY, JSON.stringify(save));
    } catch (e) { /* private mode: play on without records */ }
  }

  /* One run = a mode, a stage counter, carried hull/score/relics. */
  function newRun(mode, difficulty, seed) {
    return {
      mode: mode,                       /* campaign | quick | endless */
      difficulty: difficulty || 'standard',
      seed: seed,
      rng: SP.makeRng(seed + ':run'),
      stage: 0,
      score: 0,
      relics: [],
      playerHull: 30,
      playerMaxHull: 30,
      duel: null,
      draft: null,                      /* three relics on offer */
      finished: false,
      victory: false
    };
  }

  function stageCount(run) {
    return run.mode === 'campaign' ? SP.RIVALS.length : Infinity;
  }

  function startStage(run) {
    var rival;
    if (run.mode === 'quick') {
      rival = run.rng.pick(SP.RIVALS.slice(1, 4));
    } else {
      rival = SP.rivalForStage(run.stage, run.rng);
    }
    run.duel = SP.duel.newDuel({
      mode: run.mode,
      difficulty: run.difficulty,
      seed: run.seed + ':stage' + run.stage,
      rival: rival,
      score: run.score,
      relics: run.relics,
      playerHull: run.playerHull,
      playerMaxHull: run.playerMaxHull
    });
    run.draft = null;
    return run.duel;
  }

  /* Fold a finished duel back into the run; returns what happens next:
     'draft' | 'next' | 'victory' | 'defeat'. */
  function settleDuel(run) {
    var duel = run.duel;
    run.score = duel.score;
    run.playerHull = duel.playerHull;
    run.playerMaxHull = duel.playerMaxHull;
    if (duel.phase === 'lost') { run.finished = true; run.victory = false; return 'defeat'; }
    if (run.mode === 'quick') { run.finished = true; run.victory = true; return 'victory'; }
    run.stage += 1;
    if (run.mode === 'campaign' && run.stage >= SP.RIVALS.length) {
      run.finished = true; run.victory = true; return 'victory';
    }
    /* A breather and a choice of cargo before the next route. */
    run.playerHull = Math.min(run.playerMaxHull, run.playerHull + 6);
    var pool = SP.RELICS.filter(function (r) { return run.relics.indexOf(r.id) === -1; });
    run.draft = run.rng.shuffle(pool).slice(0, 3);
    return run.draft.length ? 'draft' : 'next';
  }

  function takeRelic(run, relicId) {
    if (run.relics.indexOf(relicId) === -1) run.relics.push(relicId);
    if (relicId === 'harness') {
      run.playerMaxHull += 8;
      run.playerHull = Math.min(run.playerMaxHull, run.playerHull + 8);
    }
    run.draft = null;
    return startStage(run);
  }

  function recordResult(save, run) {
    if (run.score > save.bestScore) save.bestScore = run.score;
    if (run.mode === 'campaign') {
      var reached = run.victory ? SP.RIVALS.length : run.stage;
      if (reached > save.campaignBest) save.campaignBest = reached;
    }
    if (run.mode === 'endless' && run.stage > save.endlessBest) save.endlessBest = run.stage;
    if (run.victory) save.duelsWon += 1;
    storeSave(save);
    return save;
  }

  SP.campaign = {
    loadSave: loadSave, storeSave: storeSave, newRun: newRun,
    startStage: startStage, settleDuel: settleDuel, takeRelic: takeRelic,
    recordResult: recordResult, stageCount: stageCount
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
