/* C1 Coach — voix de synthèse pour l'écoute */
(function () {
  'use strict';
  var C = window.C1;
  var T = (C.Tts = {});
  var voices = [], loaded = false;

  T.ok = function () { return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'; };

  function load() {
    if (!T.ok()) return;
    voices = (speechSynthesis.getVoices() || []).filter(function (v) { return /^en[-_]/i.test(v.lang); });
    loaded = voices.length > 0;
  }
  if (T.ok()) {
    load();
    try { speechSynthesis.onvoiceschanged = load; } catch (e) { }
  }
  var MALE = /daniel|arthur|oliver|aaron|fred|alex|james|george|ralph|thomas|gordon|rishi|lee|evan|nathan/i;
  var FEMALE = /kate|serena|samantha|martha|stephanie|karen|moira|tessa|fiona|victoria|susan|allison|ava|zoe|catherine|libby|sonia|jenny|aria/i;

  function pool() {
    var gb = voices.filter(function (v) { return /gb|uk/i.test(v.lang); });
    var rest = voices.filter(function (v) { return gb.indexOf(v) < 0; });
    var all = gb.concat(rest);
    return {
      male: all.filter(function (v) { return MALE.test(v.name); }),
      female: all.filter(function (v) { return FEMALE.test(v.name); }),
      any: all
    };
  }

  /* attribue une voix à chaque code de locuteur (M, F, I, G, A, B, 1..5) */
  T.assign = function (lines) {
    var p = pool(), map = {}, order = [], mi = 0, fi = 0, ai = 0;
    lines.forEach(function (l) { if (order.indexOf(l[0]) < 0) order.push(l[0]); });
    order.forEach(function (code, i) {
      var want = /^(M|m|man|He)$/.test(code) ? 'male' : (/^(F|f|woman|She)$/.test(code) ? 'female' : (i % 2 ? 'male' : 'female'));
      var list = p[want].length ? p[want] : p.any;
      var idx = want === 'male' ? mi++ : fi++;
      var v = list.length ? list[idx % list.length] : null;
      map[code] = { voice: v, pitch: want === 'male' ? 0.88 + (idx % 3) * 0.06 : 1.02 + (idx % 3) * 0.07, rate: 0.93 + ((ai++) % 3) * 0.02 };
    });
    return map;
  };

  T.stop = function () { if (T.ok()) { try { speechSynthesis.cancel(); } catch (e) { } } T.playing = false; };

  /* lines : [[code, texte], ...] ; cb appelé à la fin */
  T.play = function (lines, cb, onstart) {
    if (!T.ok()) { if (cb) cb(false); return; }
    T.stop(); load();
    var map = T.assign(lines), i = 0, stopped = false;
    T.playing = true;
    T.token = (T.token || 0) + 1; var my = T.token;
    function next() {
      if (my !== T.token || stopped) return;
      if (i >= lines.length) { T.playing = false; if (cb) cb(true); return; }
      var l = lines[i++], u = new SpeechSynthesisUtterance(l[1]), m = map[l[0]];
      u.lang = 'en-GB';
      if (m && m.voice) u.voice = m.voice;
      if (m) { u.pitch = m.pitch; u.rate = m.rate; }
      u.onend = function () { setTimeout(next, 260); };
      u.onerror = function () { setTimeout(next, 50); };
      try { speechSynthesis.speak(u); } catch (e) { next(); }
    }
    if (onstart) onstart();
    next();
  };
})();
