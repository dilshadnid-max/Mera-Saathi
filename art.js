/**
 * Mera Sathi brand art: the two-hearts mark, the Sathi puppet and the journey icons.
 *
 * Everything is inline SVG (no image files), so the single-file build and slow connections get it for free.
 * Colours come from CSS custom properties where the art sits inside the app, so light/dark themes follow.
 * Design notes: docs/DESIGN-SYSTEM.md (illustration rules: puppets only in welcome, empty and guidance moments,
 * never on medical results, risk banners or emergency screens).
 */
(function (global) {
  'use strict';

  // ---------------------------------------------------------------- the mark
  // Two hearts, each pointing at the other, crossing at the centre: two companions, one figure.
  // Geometry: each heart is a 45-degree square with two half-circle lobes. Left heart tip and right heart tip
  // meet at (160,100); their straight edges continue through each other, so together they form the X.
  var L_HEART = 'M160 100 L110 50 A35.36 35.36 0 0 0 60 100 A35.36 35.36 0 0 0 110 150 Z';
  var R_HEART = 'M160 100 L210 50 A35.36 35.36 0 0 1 260 100 A35.36 35.36 0 0 1 210 150 Z';
  var W = 30;   // stroke width

  function grad(id) {
    return '<linearGradient id="' + id + '" gradientUnits="userSpaceOnUse" x1="50" y1="170" x2="270" y2="30">' +
      '<stop offset="0" stop-color="#EE6B2D"/><stop offset=".55" stop-color="#CF3A22"/><stop offset="1" stop-color="#A71F1A"/></linearGradient>';
  }
  /** The mark. opts.id makes gradient ids unique when several marks are on one page. opts.parts adds classes for animation. */
  function mark(opts) {
    opts = opts || {};
    var id = 'msg' + (opts.id || '');
    var common = ' fill="none" stroke="url(#' + id + ')" stroke-width="' + W + '" stroke-linejoin="miter" stroke-miterlimit="4"';
    // the left-to-right rising stroke passes OVER the other one: a short shadow on the lower stroke, then the upper one redrawn
    var cross = '<g class="m-cross">' +
      '<path d="M139 79 L181 121" stroke="#6E1210" stroke-opacity=".55" stroke-width="' + W + '" stroke-linecap="butt"/>' +
      '<path d="M138 122 L182 78" stroke="url(#' + id + ')" stroke-width="' + W + '" stroke-linecap="butt"/></g>';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="28 18 264 164" class="ms-mark' + (opts.cls ? ' ' + opts.cls : '') + '"' +
      (opts.title ? ' role="img" aria-label="' + opts.title + '"' : ' aria-hidden="true" focusable="false"') + '>' +
      '<defs>' + grad(id) + '</defs>' +
      (opts.parts
        ? '<g class="m-left"><path class="m-path" d="' + L_HEART + '"' + common + '/></g><g class="m-right"><path class="m-path" d="' + R_HEART + '"' + common + '/></g>' + cross
        : '<path d="' + L_HEART + '"' + common + '/><path d="' + R_HEART + '"' + common + '/>' + cross) +
      '</svg>';
  }
  /** App icon: the mark on a warm cream tile (favicon, home-screen icon). */
  function appIcon() {
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true" focusable="false"><defs>' + grad('aig') + '</defs>' +
      '<rect width="64" height="64" rx="15" fill="#FBF3E4"/>' +
      '<g transform="translate(4.8 15) scale(.17)">' +
      '<path d="' + L_HEART + '" fill="none" stroke="url(#aig)" stroke-width="' + (W + 4) + '" stroke-linejoin="miter"/>' +
      '<path d="' + R_HEART + '" fill="none" stroke="url(#aig)" stroke-width="' + (W + 4) + '" stroke-linejoin="miter"/>' +
      '<path d="M139 79 L181 121" stroke="#6E1210" stroke-opacity=".55" stroke-width="' + (W + 4) + '"/>' +
      '<path d="M137 123 L183 77" stroke="url(#aig)" stroke-width="' + (W + 4) + '"/></g></svg>';
  }

  // ---------------------------------------------------------------- Sathi, the Kathputli companion
  // Rajasthani string-puppet language, kept calm: almond kohl eyes, bindi, odhni with a printed border,
  // flared ghagra with block-print bands, and the strings to the wooden bar. Flat shapes, no outlines.
  function puppet(opts) {
    opts = opts || {};
    var wave = opts.pose === 'wave';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 250" class="ms-puppet' + (opts.cls ? ' ' + opts.cls : '') + '" aria-hidden="true" focusable="false">' +
      // control bar and strings
      '<g class="p-strings" stroke="var(--art-string, #8C7B6B)" stroke-width="1.2" opacity=".75">' +
        '<line x1="100" y1="16" x2="100" y2="58"/><line x1="52" y1="16" x2="' + (wave ? 40 : 46) + '" y2="' + (wave ? 104 : 140) + '"/><line x1="148" y1="16" x2="154" y2="140"/></g>' +
      '<rect x="44" y="10" width="112" height="9" rx="4.5" fill="#7A4B2C"/><circle cx="100" cy="14.5" r="6" fill="#5E3A22"/>' +
      '<g class="p-body">' +
        // ghagra (skirt)
        '<path d="M64 140 L136 140 L166 232 Q100 244 34 232 Z" fill="#C2583A"/>' +
        '<path d="M48 190 L152 190 L158 208 L42 208 Z" fill="#E8891C"/>' +
        '<path d="M48 190 l8 9 8-9 8 9 8-9 8 9 8-9 8 9 8-9 8 9 8-9 8 9 8-9 8 9" fill="none" stroke="#2F2C7A" stroke-width="2.2" stroke-linejoin="round"/>' +
        '<g fill="#FBF3E4"><circle cx="70" cy="168" r="3"/><circle cx="100" cy="166" r="3"/><circle cx="130" cy="168" r="3"/><circle cx="84" cy="222" r="3"/><circle cx="116" cy="222" r="3"/><circle cx="60" cy="222" r="2.4"/><circle cx="140" cy="222" r="2.4"/></g>' +
        // choli
        '<path d="M72 112 Q100 104 128 112 L136 142 L64 142 Z" fill="#2F2C7A"/>' +
        // arms
        (wave
          ? '<path d="M70 118 Q52 112 42 100" stroke="#B7774C" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="40" cy="98" r="7" fill="#B7774C"/>'
          : '<path d="M70 118 Q54 128 48 140" stroke="#B7774C" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="46" cy="142" r="7" fill="#B7774C"/>') +
        '<path d="M130 118 Q146 128 152 140" stroke="#B7774C" stroke-width="10" stroke-linecap="round" fill="none"/><circle cx="154" cy="142" r="7" fill="#B7774C"/>' +
        // neck and face
        '<rect x="92" y="96" width="16" height="16" rx="6" fill="#A86A42"/>' +
        '<ellipse cx="100" cy="80" rx="25" ry="29" fill="#B7774C"/>' +
        // odhni (head cover) with printed border
        '<path d="M70 86 Q66 42 100 40 Q134 42 130 86 Q138 120 146 150 L128 128 Q126 96 124 69 Q100 49 76 69 Q74 96 72 128 L54 150 Q62 120 70 86 Z" fill="#E8891C"/>' +
        '<path d="M76.5 69.5 Q100 50 123.5 69.5 Q112 62.5 100 64 Q88 62.5 76.5 69.5 Z" fill="#2A1A12"/>' +
        '<path d="M76 69 Q100 49 124 69" fill="none" stroke="#2F2C7A" stroke-width="3"/>' +
        '<g fill="#FBF3E4"><circle cx="84" cy="52" r="2"/><circle cx="100" cy="47" r="2"/><circle cx="116" cy="52" r="2"/></g>' +
        // eyes: long almond with kohl, the Kathputli signature
        '<g class="p-eyes">' +
          '<path d="M80 79 Q88 72 96 79 Q88 84 80 79 Z" fill="#FFFDF8"/><path d="M104 79 Q112 72 120 79 Q112 84 104 79 Z" fill="#FFFDF8"/>' +
          '<circle cx="89" cy="78.6" r="3.1" fill="#1E1C28"/><circle cx="111" cy="78.6" r="3.1" fill="#1E1C28"/>' +
          '<path d="M78 79 Q88 70 97 78 M103 78 Q112 70 122 79" fill="none" stroke="#1E1C28" stroke-width="1.8" stroke-linecap="round"/>' +
          '<path d="M78 79 l-4 -1.5 M122 79 l4 -1.5" stroke="#1E1C28" stroke-width="1.6" stroke-linecap="round"/>' +
          '<path d="M81 72 Q88 68 95.5 71 M104.5 71 Q112 68 119 72" fill="none" stroke="#3A2416" stroke-width="2" stroke-linecap="round"/></g>' +
        '<circle cx="100" cy="69.5" r="2.3" fill="#C62828"/>' +
        '<path d="M98 84 Q100 90 102 86" fill="none" stroke="#8A5232" stroke-width="1.5" stroke-linecap="round"/>' +
        '<circle cx="103.2" cy="88.2" r="1.8" fill="none" stroke="#E5B33F" stroke-width="1.2"/>' +
        '<path d="M93 96 Q100 100.5 107 96" fill="none" stroke="#9E2B25" stroke-width="2.4" stroke-linecap="round"/>' +
        '<circle cx="84" cy="91" r="3.2" fill="#D9805F" opacity=".45"/><circle cx="116" cy="91" r="3.2" fill="#D9805F" opacity=".45"/>' +
        '<circle cx="75.5" cy="88" r="2.2" fill="#E5B33F"/><circle cx="124.5" cy="88" r="2.2" fill="#E5B33F"/>' +
      '</g></svg>';
  }

  // ---------------------------------------------------------------- textile motif (block-print band)
  var MOTIF = 'data:image/svg+xml,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="28" height="12" viewBox="0 0 28 12">' +
    '<path d="M0 6 L7 0 L14 6 L7 12 Z" fill="#E8891C" opacity=".55"/><circle cx="21" cy="6" r="2.2" fill="#C2583A" opacity=".55"/></svg>');

  // ---------------------------------------------------------------- journey icons (24px line icons, same family as the app's)
  var ICONS = {
    child: '<circle cx="12" cy="9" r="5"/><path d="M10.2 4.3c.4-1.4 2.6-1.6 3.1-.2"/><path d="M10.3 9.3h.01M13.7 9.3h.01"/><path d="M10.6 11.3c.8.6 2 .6 2.8 0"/><path d="M5.5 21c.6-3 3.3-5.2 6.5-5.2s5.9 2.2 6.5 5.2"/>',
    pregnancy: '<circle cx="11" cy="4.5" r="2.5"/><path d="M9.5 8.5c-1.6 1.3-2 3.7-1.5 5.8l.5 2.2V22"/><path d="M12.5 8.2c1.6.5 2.4 1.7 2.5 3 2.7.6 4 2.6 3.6 4.6-.4 2-2.4 3-4.6 2.7V22"/>',
    family: '<circle cx="7" cy="6" r="2.6"/><circle cx="17" cy="6" r="2.6"/><circle cx="12" cy="12.5" r="2"/><path d="M2.5 21v-4.5c0-2.2 1.8-4 4-4h1"/><path d="M21.5 21v-4.5c0-2.2-1.8-4-4-4h-1"/><path d="M8.5 21v-1.8c0-1.9 1.6-3.4 3.5-3.4s3.5 1.5 3.5 3.4V21"/>',
    hospital: '<path d="M3 21h18"/><path d="M5 21V7l7-4 7 4v14"/><path d="M12 8.5v5M9.5 11h5"/><path d="M10 21v-4h4v4"/>',
    scheme: '<path d="M3 21h18"/><path d="M4 10h16"/><path d="M12 3 3 8v2h18V8z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
    siren: '<path d="M7 18v-6a5 5 0 0 1 10 0v6"/><path d="M5 21h14v-3H5z"/><path d="M12 3v1.5M4.2 6.2l1.1 1.1M19.8 6.2l-1.1 1.1"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
    home: '<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V21h14V9.5"/><path d="M9.5 21v-6h5v6"/>',
    shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/>'
  };

  global.MeraArt = { mark: mark, appIcon: appIcon, puppet: puppet, motif: MOTIF, icons: ICONS };
})(typeof window !== 'undefined' ? window : globalThis);
