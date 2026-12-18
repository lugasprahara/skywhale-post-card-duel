/* Skywhale Post — all artwork is procedural inline SVG drawn here:
   suit glyphs, card scenes (whales, islands, parcels, weather),
   courier portraits, relic icons and the archipelago backdrop.
   No image files, no fonts, no network. */
(function (global) {
  'use strict';
  var SP = global.SP = global.SP || {};

  function suitIcon(suit, size, color) {
    var c = color || SP.SUITS[suit].color;
    var s = size || 24;
    var inner = '';
    if (suit === 'gale') {
      inner = '<path d="M50 12 a38 38 0 1 1 -27 65 a26 26 0 1 0 18 -44 a16 16 0 1 1 -11 27" fill="none" stroke="' + c + '" stroke-width="11" stroke-linecap="round"/>';
    } else if (suit === 'rain') {
      inner = '<path d="M50 6 C50 6 16 46 16 66 a34 34 0 0 0 68 0 C84 46 50 6 50 6Z" fill="' + c + '"/><ellipse cx="38" cy="68" rx="9" ry="14" fill="#ffffff" opacity="0.45"/>';
    } else if (suit === 'bloom') {
      var petals = '';
      for (var i = 0; i < 6; i++) {
        petals += '<ellipse cx="50" cy="26" rx="15" ry="24" fill="' + c + '" transform="rotate(' + (i * 60) + ' 50 50)"/>';
      }
      inner = petals + '<circle cx="50" cy="50" r="13" fill="#ffd94d" stroke="#b8860b" stroke-width="3"/>';
    } else {
      inner = '<path d="M50 8 L92 86 L8 86 Z" fill="' + c + '"/><path d="M50 8 L92 86 L50 86 Z" fill="#000000" opacity="0.22"/><path d="M50 34 L70 72 L30 72 Z" fill="#ffffff" opacity="0.35"/>';
    }
    return '<svg class="suit-icon" width="' + s + '" height="' + s + '" viewBox="0 0 100 100" aria-hidden="true">' + inner + '</svg>';
  }

  /* A sky-whale silhouette with a parcel harness; flip = facing left. */
  function whale(x, y, scale, body, belly, flip) {
    var f = flip ? -1 : 1;
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + (scale * f) + ' ' + scale + ')">' +
      '<path d="M-52 0 Q-78 -26 -92 -34 Q-84 -8 -88 10 Q-74 8 -58 14 Q-30 34 18 30 Q58 26 74 4 Q84 -12 66 -22 Q30 -40 -18 -30 Q-42 -24 -52 0Z" fill="' + body + '"/>' +
      '<path d="M-40 16 Q0 36 52 22 Q30 34 -6 32 Q-32 28 -40 16Z" fill="' + belly + '"/>' +
      '<path d="M-6 26 Q-14 46 -30 52 Q-18 30 -14 22Z" fill="' + body + '"/>' +
      '<circle cx="52" cy="-8" r="4.5" fill="#10222e"/><circle cx="53.5" cy="-9.5" r="1.6" fill="#fff"/>' +
      '<path d="M60 6 Q70 8 74 2" stroke="#10222e" stroke-width="3" fill="none" stroke-linecap="round"/>' +
      '<rect x="-16" y="-34" width="30" height="20" rx="3" fill="#c98a4b" stroke="#7a4a21" stroke-width="2.5"/>' +
      '<path d="M-16 -24 H14 M-1 -34 V-14" stroke="#7a4a21" stroke-width="2.5"/>' +
      '<path d="M-20 -14 Q-4 -4 18 -12" stroke="#7a4a21" stroke-width="3" fill="none"/>' +
      '</g>';
  }

  function island(x, y, scale, grass, rock) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' +
      '<path d="M-46 0 Q0 -16 46 0 Q30 34 4 52 Q-24 36 -46 0Z" fill="' + rock + '"/>' +
      '<path d="M-46 0 Q0 -16 46 0 Q20 8 -20 7 Q-40 5 -46 0Z" fill="' + grass + '"/>' +
      '<rect x="-4" y="-26" width="5" height="16" fill="#6b4423"/>' +
      '<circle cx="-2" cy="-32" r="13" fill="' + grass + '"/><circle cx="9" cy="-26" r="9" fill="' + grass + '"/>' +
      '<rect x="14" y="-18" width="14" height="11" fill="#f4e3c2" stroke="#8a6a3b" stroke-width="1.5"/>' +
      '<path d="M12 -18 L21 -27 L30 -18Z" fill="#b84a39"/>' +
      '</g>';
  }

  function parcel(x, y, scale, ribbon) {
    return '<g transform="translate(' + x + ' ' + y + ') scale(' + scale + ')">' +
      '<rect x="-22" y="-16" width="44" height="34" rx="4" fill="#d9a05b" stroke="#7a4a21" stroke-width="3"/>' +
      '<path d="M-22 -2 H22 M0 -16 V18" stroke="' + ribbon + '" stroke-width="6"/>' +
      '<rect x="6" y="-13" width="13" height="10" fill="#fff7e0" stroke="#8a6a3b" stroke-width="1.5"/>' +
      '<circle cx="12.5" cy="-8" r="3" fill="' + ribbon + '"/></g>';
  }

  var SCENE_SKY = {
    gale: ['#7fe3dc', '#1a7f8c'], rain: ['#8fa8ff', '#2c3a7d'],
    bloom: ['#ffb7dd', '#8c2a63'], flint: ['#ffd98a', '#9c5a10']
  };

  /* Card face art: six scene recipes rotated by card, tinted by suit.
     Bigger values get bigger whales — the art itself telegraphs power. */
  function cardArt(card) {
    var suit = SP.SUITS[card.suit];
    var sky = SCENE_SKY[card.suit];
    var gid = 'sky-' + card.id;
    var big = 0.55 + card.value * 0.055;
    var scene = '';
    var clouds = '<g fill="#ffffff" opacity="0.75">' +
      '<ellipse cx="26" cy="24" rx="24" ry="9"/><ellipse cx="104" cy="16" rx="30" ry="10"/>' +
      '<ellipse cx="66" cy="86" rx="36" ry="10" opacity="0.6"/></g>';
    if (card.scene === 0) {
      scene = island(34, 66, 0.62, '#3fae6a', '#7d6a55') + whale(78, 40, big, suit.deep, suit.soft, false);
    } else if (card.scene === 1) {
      scene = island(100, 70, 0.55, '#57b96e', '#6e5a44') + island(24, 30, 0.4, '#3fae6a', '#7d6a55') +
        whale(58, 52, big, suit.deep, suit.soft, true) + parcel(58, 84, 0.55, suit.color);
    } else if (card.scene === 2) {
      var rain = '';
      for (var i = 0; i < 9; i++) rain += '<path d="M' + (12 + i * 13) + ' 8 l-5 16" stroke="#dfe9ff" stroke-width="3" stroke-linecap="round" opacity="0.8"/>';
      scene = rain + whale(64, 56, big, suit.deep, suit.soft, false) + island(108, 82, 0.45, '#3fae6a', '#7d6a55');
    } else if (card.scene === 3) {
      scene = '<circle cx="106" cy="22" r="15" fill="#ffe27a"/><circle cx="106" cy="22" r="22" fill="#ffe27a" opacity="0.3"/>' +
        island(64, 78, 0.8, '#46b06a', '#7d6a55') + whale(40, 34, big * 0.9, suit.deep, suit.soft, false);
    } else if (card.scene === 4) {
      scene = parcel(34, 34, 0.8, suit.color) + whale(82, 58, big, suit.deep, suit.soft, true) +
        '<path d="M44 44 Q60 34 66 48" stroke="#fff" stroke-width="3" fill="none" stroke-dasharray="5 5"/>';
    } else {
      var stars = '';
      for (var j = 0; j < 12; j++) stars += '<circle cx="' + ((j * 37) % 124 + 4) + '" cy="' + ((j * 23) % 60 + 6) + '" r="2" fill="#fff" opacity="0.9"/>';
      scene = stars + '<path d="M104 12 a16 16 0 1 0 12 26 a13 13 0 1 1 -12 -26Z" fill="#f7ead0"/>' +
        whale(58, 58, big, suit.deep, suit.soft, false) + island(24, 84, 0.42, '#2e7d52', '#5d4c3a');
    }
    return '<svg class="card-art" viewBox="0 0 132 96" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><linearGradient id="' + gid + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + sky[0] + '"/><stop offset="1" stop-color="' + sky[1] + '"/>' +
      '</linearGradient></defs>' +
      '<rect width="132" height="96" fill="url(#' + gid + ')"/>' + clouds + scene + '</svg>';
  }

  /* Courier portrait: face, hair, hat style and suit-coloured coat. */
  function portrait(rival, size) {
    var s = size || 72;
    var hat = '';
    if (rival.hat === 'cap') {
      hat = '<path d="M28 34 a22 16 0 0 1 44 0Z" fill="' + rival.hue + '"/><rect x="24" y="32" width="52" height="6" rx="3" fill="' + rival.hue + '"/><circle cx="50" cy="20" r="5" fill="#ffd94d"/>';
    } else if (rival.hat === 'hood') {
      hat = '<path d="M22 62 a28 34 0 0 1 56 0 l-8 0 a20 26 0 0 0 -40 0Z" fill="' + rival.hue + '"/>';
    } else if (rival.hat === 'wreath') {
      var leaves = '';
      for (var i = 0; i < 7; i++) {
        var a = Math.PI * (0.08 + i * 0.14);
        leaves += '<circle cx="' + (50 + Math.cos(a) * 24).toFixed(1) + '" cy="' + (38 - Math.sin(a) * 20).toFixed(1) + '" r="6" fill="#3fae6a"/>' +
          '<circle cx="' + (50 + Math.cos(a) * 24).toFixed(1) + '" cy="' + (38 - Math.sin(a) * 20).toFixed(1) + '" r="2.6" fill="#e84fa3"/>';
      }
      hat = leaves;
    } else if (rival.hat === 'helm') {
      hat = '<path d="M26 40 a24 20 0 0 1 48 0Z" fill="#8d99ae"/><rect x="24" y="38" width="52" height="7" fill="#6c7a8d"/><path d="M50 14 v10" stroke="#f2a71b" stroke-width="6" stroke-linecap="round"/>';
    } else {
      hat = '<path d="M28 36 L34 16 L44 30 L50 12 L56 30 L66 16 L72 36Z" fill="#ffd94d" stroke="#b8860b" stroke-width="2"/>' +
        '<circle cx="50" cy="30" r="4" fill="#8b6cff"/>';
    }
    return '<svg class="portrait" width="' + s + '" height="' + s + '" viewBox="0 0 100 100" aria-hidden="true">' +
      '<circle cx="50" cy="50" r="48" fill="' + rival.hue + '" opacity="0.28"/>' +
      '<circle cx="50" cy="50" r="48" fill="none" stroke="' + rival.hue + '" stroke-width="3"/>' +
      '<path d="M18 100 Q24 74 50 72 Q76 74 82 100Z" fill="' + rival.hue + '"/>' +
      '<path d="M42 74 L50 88 L58 74 L54 72 H46Z" fill="#fff7e0"/>' +
      '<circle cx="50" cy="48" r="23" fill="' + rival.skin + '"/>' +
      '<path d="M27 46 a23 23 0 0 1 46 0 l0 -6 a23 17 0 0 0 -46 0Z" fill="' + rival.hair + '"/>' +
      '<circle cx="41" cy="50" r="3" fill="#1c2733"/><circle cx="59" cy="50" r="3" fill="#1c2733"/>' +
      '<path d="M42 62 Q50 67 58 62" stroke="#1c2733" stroke-width="2.6" fill="none" stroke-linecap="round"/>' +
      '<circle cx="34" cy="58" r="4.5" fill="#ff9d9d" opacity="0.55"/><circle cx="66" cy="58" r="4.5" fill="#ff9d9d" opacity="0.55"/>' +
      hat + '</svg>';
  }

  var PLAYER = { name: 'You', hue: '#ffb703', skin: '#e8b088', hair: '#3b2a1a', hat: 'cap' };

  function relicIcon(icon, size) {
    var s = size || 40;
    var paths = {
      compass: '<circle cx="50" cy="50" r="36" fill="#f4e3c2" stroke="#b8860b" stroke-width="6"/><path d="M50 22 L60 50 L50 78 L40 50Z" fill="#c0392b"/><path d="M22 50 L50 40 L78 50 L50 60Z" fill="#2c3a7d"/>',
      harness: '<path d="M20 30 Q50 70 80 30" stroke="#7a4a21" stroke-width="10" fill="none"/><rect x="40" y="48" width="20" height="16" rx="3" fill="#ffd94d" stroke="#b8860b" stroke-width="3"/>',
      album: '<rect x="22" y="16" width="56" height="68" rx="6" fill="#7c1d55"/><rect x="32" y="28" width="36" height="30" fill="#fff7e0"/><circle cx="50" cy="43" r="9" fill="#e84fa3"/>',
      postbox: '<rect x="24" y="24" width="52" height="56" rx="8" fill="#b84a39"/><rect x="34" y="38" width="32" height="7" rx="3" fill="#40231c"/><circle cx="50" cy="62" r="7" fill="#ffd94d"/>',
      horn: '<path d="M18 42 L66 26 L66 74 L18 58Z" fill="#f2a71b"/><rect x="12" y="40" width="10" height="20" rx="3" fill="#7a4a21"/><path d="M74 34 q10 16 0 32" stroke="#19c2b8" stroke-width="6" fill="none" stroke-linecap="round"/>',
      hook: '<path d="M50 12 v38 a18 18 0 1 1 -18 -18" stroke="#8d99ae" stroke-width="9" fill="none" stroke-linecap="round"/><circle cx="50" cy="12" r="8" fill="#ffd94d"/>',
      ledger: '<rect x="24" y="14" width="52" height="72" rx="6" fill="#1e6b4f"/><path d="M36 32 h28 M36 46 h28 M36 60 h18" stroke="#ffd94d" stroke-width="5" stroke-linecap="round"/>',
      saddle: '<path d="M18 58 Q50 26 82 58 L74 70 Q50 48 26 70Z" fill="#8a5a2b"/><rect x="42" y="34" width="16" height="12" rx="4" fill="#c98a4b"/>',
      kite: '<path d="M50 8 L78 42 L50 84 L22 42Z" fill="#19c2b8"/><path d="M50 8 V84 M22 42 H78" stroke="#0a5f63" stroke-width="4"/><path d="M50 84 q-8 10 4 14" stroke="#e84fa3" stroke-width="4" fill="none"/>'
    };
    return '<svg class="relic-icon" width="' + s + '" height="' + s + '" viewBox="0 0 100 100" aria-hidden="true">' + (paths[icon] || paths.compass) + '</svg>';
  }

  /* Full-bleed archipelago backdrop behind every screen. */
  function backdrop() {
    return '<svg class="backdrop" viewBox="0 0 1280 720" preserveAspectRatio="xMidYMid slice" aria-hidden="true">' +
      '<defs><linearGradient id="dawn" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#16264d"/><stop offset="0.45" stop-color="#2b4a7d"/>' +
      '<stop offset="0.78" stop-color="#7d6a9c"/><stop offset="1" stop-color="#e8956d"/></linearGradient></defs>' +
      '<rect width="1280" height="720" fill="url(#dawn)"/>' +
      '<circle cx="1080" cy="120" r="52" fill="#ffe9b0" opacity="0.9"/><circle cx="1080" cy="120" r="86" fill="#ffe9b0" opacity="0.18"/>' +
      island(150, 150, 1.5, '#2e7d52', '#4d4258') + island(1120, 300, 1.9, '#2e7d52', '#4d4258') +
      island(90, 470, 1.1, '#35915e', '#5d4c3a') + island(1210, 560, 1.3, '#35915e', '#5d4c3a') +
      island(640, 90, 0.9, '#2e7d52', '#4d4258') +
      whale(300, 250, 1.15, '#23406b', '#9fc6e8', false) + whale(980, 180, 0.8, '#3a2a5e', '#c9b8ff', true) +
      whale(180, 620, 0.9, '#173d4d', '#8fd8d2', false) +
      '<g fill="#ffffff" opacity="0.16"><ellipse cx="320" cy="680" rx="330" ry="46"/>' +
      '<ellipse cx="900" cy="700" rx="380" ry="52"/><ellipse cx="640" cy="640" rx="300" ry="38"/></g>' +
      '<path d="M150 170 Q420 320 640 130 Q900 300 1120 330" stroke="#ffd94d" stroke-width="3" fill="none" stroke-dasharray="2 14" stroke-linecap="round" opacity="0.65"/>' +
      '</svg>';
  }

  SP.art = {
    suitIcon: suitIcon, whale: whale, island: island, parcel: parcel,
    cardArt: cardArt, portrait: portrait, relicIcon: relicIcon,
    backdrop: backdrop, PLAYER: PLAYER
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = SP;
})(typeof window !== 'undefined' ? window : globalThis);
