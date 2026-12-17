/* C1 Coach — utilitaires */
(function () {
  'use strict';
  var U = (window.U = {});

  U.$ = function (s, r) { return (r || document).querySelector(s); };
  U.$$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  /* Constructeur DOM : h('div', {class:'x', onclick:fn}, enfants...) */
  U.h = function (tag, attrs) {
    var el = document.createElement(tag);
    var kids = Array.prototype.slice.call(arguments, 2);
    if (attrs) {
      Object.keys(attrs).forEach(function (k) {
        var v = attrs[k];
        if (v == null || v === false) return;
        if (k === 'class') el.className = v;
        else if (k === 'html') el.innerHTML = v;
        else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
        else if (k.slice(0, 2) === 'on' && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
        else if (v === true) el.setAttribute(k, '');
        else el.setAttribute(k, v);
      });
    }
    (function add(list) {
      list.forEach(function (c) {
        if (c == null || c === false) return;
        if (Array.isArray(c)) add(c);
        else el.appendChild(c.nodeType ? c : document.createTextNode(String(c)));
      });
    })(kids);
    return el;
  };

  U.clear = function (el) { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  /* Dates (jours locaux, format AAAA-MM-JJ) */
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  U.fmt = function (d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  U.today = function () { return U.fmt(new Date()); };
  U.parse = function (s) { var p = s.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); };
  U.daysBetween = function (a, b) { return Math.round((U.parse(b) - U.parse(a)) / 86400000); };
  U.addDays = function (s, n) { var d = U.parse(s); d.setDate(d.getDate() + n); return U.fmt(d); };
  U.dow = function (s) { return (U.parse(s).getDay() + 6) % 7; }; /* 0 = lundi */
  U.dateFr = function (s, opts) {
    try { return U.parse(s).toLocaleDateString('fr-FR', opts || { day: 'numeric', month: 'long', year: 'numeric' }); }
    catch (e) { return s; }
  };
  U.weekKey = function (s) { /* lundi de la semaine */ return U.addDays(s, -U.dow(s)); };

  /* Aléatoire reproductible */
  function xmur(str) {
    var h = 1779033703 ^ str.length;
    for (var i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return function () { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
  }
  U.rng = function (seed) {
    var a = xmur(String(seed))();
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.shuffle = function (arr, rand) {
    var a = arr.slice(), r = rand || Math.random;
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  };
  U.pick = function (arr, rand) { return arr[Math.floor((rand || Math.random)() * arr.length)]; };
  U.clamp = function (x, a, b) { return Math.max(a, Math.min(b, x)); };
  U.sig = function (x) { return 1 / (1 + Math.exp(-x)); };

  /* Loi normale : fonction de répartition */
  U.cdf = function (z) {
    var t = 1 / (1 + 0.2316419 * Math.abs(z));
    var d = 0.3989423 * Math.exp(-z * z / 2);
    var p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
    return z > 0 ? 1 - p : p;
  };

  /* Normalisation de réponses saisies */
  U.expand = function (s) {
    return s.replace(/\bwon't\b/g, 'will not').replace(/\bcan't\b/g, 'can not').replace(/\bcannot\b/g, 'can not')
      .replace(/\bshan't\b/g, 'shall not').replace(/n't\b/g, ' not').replace(/'ll\b/g, ' will')
      .replace(/'re\b/g, ' are').replace(/'ve\b/g, ' have').replace(/'m\b/g, ' am');
  };
  U.norm = function (s) {
    s = String(s == null ? '' : s).toLowerCase().replace(/[’‘´`]/g, "'").replace(/[‐-―]/g, '-');
    s = s.replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim().replace(/[.!?]+$/, '').trim();
    return U.expand(s).replace(/\s+/g, ' ');
  };
  U.lev = function (a, b) {
    var m = a.length, n = b.length, i, j, d = [];
    for (i = 0; i <= m; i++) { d[i] = [i]; }
    for (j = 1; j <= n; j++) d[0][j] = j;
    for (i = 1; i <= m; i++) for (j = 1; j <= n; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[m][n];
  };

  U.words = function (s) { return (String(s).match(/[A-Za-zÀ-ſ'’-]+/g) || []).length; };
  U.esc = function (s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };

  U.mmss = function (sec) { sec = Math.max(0, Math.round(sec)); return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); };
  U.pct = function (x) { return Math.round(x * 100) + ' %'; };

  /* Stockage tolérant aux pannes */
  U.store = {
    mem: {}, ok: true,
    get: function (k) { try { var v = localStorage.getItem(k); return v == null ? (this.mem[k] || null) : v; } catch (e) { this.ok = false; return this.mem[k] || null; } },
    set: function (k, v) { this.mem[k] = v; try { localStorage.setItem(k, v); this.ok = true; } catch (e) { this.ok = false; } },
    del: function (k) { delete this.mem[k]; try { localStorage.removeItem(k); } catch (e) { } }
  };

  /* Icônes (traits fins, une seule couleur) */
  U.icon = function (name, size) {
    var s = size || 22;
    var p = {
      today: '<circle cx="12" cy="12" r="4.2"/><path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7"/>',
      progress: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
      train: '<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="12" r="0.8" fill="currentColor"/>',
      cards: '<rect x="3.5" y="6.5" width="15" height="11" rx="2"/><path d="M7 3.5h12.5a1.5 1.5 0 0 1 1.5 1.5v10"/>',
      settings: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
      flame: '<path d="M12 3c.6 3.2 4.5 5.1 4.5 9.6A4.5 4.5 0 0 1 12 17a4.5 4.5 0 0 1-4.5-4.4c0-1.8.9-3 1.9-3.9.2 1.2.8 1.9 1.6 2.2C10.5 8 11 5.5 12 3z"/>',
      close: '<path d="M6 6l12 12M18 6L6 18"/>',
      check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
      play: '<path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/>',
      mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3"/>',
      pen: '<path d="M4 20l1-4L16.5 4.5a2 2 0 0 1 2.8 2.8L7.8 18.8z"/>',
      flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
      lock: '<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
      arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
      book: '<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4H19v15H5.5A1.5 1.5 0 0 0 4 20.5zM4 20.5V5.5"/>',
      clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
      ear: '<path d="M7 9a5 5 0 0 1 10 0c0 3-2.5 3.5-2.5 6.5a2.5 2.5 0 0 1-5 0"/><path d="M10 9a2 2 0 0 1 4 0"/>'
    }[name] || '';
    return '<svg width="' + s + '" height="' + s + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>';
  };
  U.ico = function (name, size) { var s = U.h('span', { class: 'ico', html: U.icon(name, size) }); return s; };
})();
