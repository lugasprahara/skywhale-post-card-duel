/* Skywhale Post — mouse and keyboard input. Every control on screen
   is a button with data-action; keys mirror the same actions. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  function attach(app, dispatch) {
    document.addEventListener('click', function (event) {
      var el = event.target.closest ? event.target.closest('[data-action]') : null;
      if (!el || el.disabled) return;
      SP.audio.unlock();
      dispatch(el.getAttribute('data-action'), el.getAttribute('data-value'),
        el.getAttribute('data-index'));
    });

    document.addEventListener('keydown', function (event) {
      var key = event.key;
      SP.audio.unlock();
      if (key === 'h' || key === 'H') { dispatch(app.help ? 'close-help' : 'help'); return; }
      if (key === 'm' || key === 'M') { dispatch('mute'); return; }
      if (key === 'Escape') {
        if (app.help) dispatch('close-help');
        else if (app.screen === 'table') dispatch(app.paused ? 'resume' : 'pause');
        return;
      }
      if (app.screen !== 'table' || app.help || app.paused) {
        if (key === 'Enter' && app.screen === 'title') dispatch('start', 'campaign');
        if (key === 'Enter' && app.screen === 'end') dispatch('again');
        return;
      }
      var duel = app.run.duel;
      if (/^[1-9]$/.test(key)) {
        var idx = Number(key) - 1;
        if (idx < duel.hand.length) dispatch('select', null, String(idx));
      } else if (key === 'ArrowLeft' || key === 'a') {
        dispatch('select', null, String(Math.max(0, app.selected - 1)));
        event.preventDefault();
      } else if (key === 'ArrowRight' || key === 'd') {
        dispatch('select', null, String(Math.min(duel.hand.length - 1, app.selected + 1)));
        event.preventDefault();
      } else if (key === 'Enter' || key === ' ') {
        dispatch(duel.phase === 'resolved' ? 'next' : 'play');
        event.preventDefault();
      } else if (key === 'r' || key === 'R') {
        dispatch('raise');
      } else if (key === 's' || key === 'S') {
        dispatch('scrap');
      }
    });
  }

  SP.input = { attach: attach };
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
