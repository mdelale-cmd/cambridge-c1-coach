/* C1 Coach — exécution des séances : questions, tâches, correction, questions jumelles, résultats */
(function () {
  'use strict';
  var C = window.C1, E = C.E, h = U.h;
  var Run = (C.Run = {});
  var R = null, root = null, stage = null, headEl = null;

  var PART_LABEL = {
    R1: 'Reading · Part 1', U2: 'Use of English · Part 2', U3: 'Use of English · Part 3', U4: 'Use of English · Part 4',
    R5: 'Reading · Part 5', R6: 'Reading · Part 6', R7: 'Reading · Part 7', R8: 'Reading · Part 8',
    L1: 'Listening · Part 1', L2: 'Listening · Part 2', L3: 'Listening · Part 3', L4: 'Listening · Part 4'
  };
  var TYPE_LABEL = { mcq: 'Multiple choice', gap: 'Open cloze', wf: 'Word formation', kwt: 'Key word transformation' };
  Run.PART_LABEL = PART_LABEL;
  Run.debug = function () { return R; };

  /* ---------- Briques communes ---------- */
  function fmtStem(q) {
    var parts = String(q).split('____'), out = [];
    parts.forEach(function (p, i) {
      out.push(p);
      if (i < parts.length - 1) out.push(h('span', { class: 'blank' }));
    });
    return out;
  }
  function paragraphs(text, cls) {
    return String(text).split(/\n\n+/).map(function (p) { return h('p', { class: cls || null }, p); });
  }
  function altKey(id) { return id; }
  function accepted(id, arr) { var alt = (E.S.alt && E.S.alt[altKey(id)]) || []; return arr.concat(alt); }

  /* Construit une question (mcq, gap, wf, kwt). it = {t, q, o, a, b, k, g, e, id} */
  function buildQ(it, o) {
    o = o || {};
    var rootEl = h('div', { class: 'q' }), locked = false;
    if (it.t === 'mcq') {
      var order = it.o.map(function (_, i) { return i; });
      if (o.shuffle) order = U.shuffle(order);
      var sel = null, btns = [];
      var list = h('div', { class: 'opts' + (it.o.length === 4 && it.o.every(function (x) { return x.length <= 2; }) ? ' letters' : '') });
      order.forEach(function (oi, pos) {
        var b = h('button', {
          type: 'button', class: 'opt', onclick: function () {
            if (locked) return; sel = oi;
            btns.forEach(function (x) { x.b.classList.toggle('sel', x.oi === sel); });
            if (o.onChange) o.onChange();
          }
        }, h('span', { class: 'ltr' }, 'ABCDEFGH'[pos]), h('span', { class: 'otx' }, it.o[oi]));
        btns.push({ b: b, oi: oi }); list.appendChild(b);
      });
      if (it.q) rootEl.appendChild(h('div', { class: 'stem' }, fmtStem(it.q)));
      rootEl.appendChild(list);
      return {
        root: rootEl, answered: function () { return sel != null; },
        check: function () {
          if (sel == null) return null; locked = true;
          btns.forEach(function (x) { x.b.classList.add('lock'); if (x.oi === it.a) x.b.classList.add('right'); else if (x.oi === sel) x.b.classList.add('wrong'); });
          return { ok: sel === it.a, user: it.o[sel], correct: it.o[it.a], marks: 1 };
        },
        lock: function () { locked = true; }
      };
    }
    var inp = h('input', {
      type: 'text', class: it.t === 'kwt' ? 'gapin wide' : 'gapin', autocapitalize: 'off', autocomplete: 'off',
      autocorrect: 'off', spellcheck: 'false', enterkeyhint: 'done', 'aria-label': 'Ta réponse'
    });
    inp.addEventListener('input', function () { if (o.onChange) o.onChange(); });
    inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && o.onEnter) { ev.preventDefault(); o.onEnter(); } });
    if (it.t === 'gap' || it.t === 'wf') {
      var parts = it.q.split('____'), stem = h('div', { class: 'stem' });
      parts.forEach(function (p, i) { stem.appendChild(document.createTextNode(p)); if (i < parts.length - 1) { stem.appendChild(inp); } });
      if (parts.length < 2) stem.appendChild(inp);
      rootEl.appendChild(stem);
      if (it.t === 'wf') rootEl.appendChild(h('div', { class: 'base' }, it.b));
    } else if (it.t === 'kwt') {
      rootEl.appendChild(h('div', { class: 'stem' }, it.q));
      rootEl.appendChild(h('div', { class: 'kw' }, it.k));
      rootEl.appendChild(h('div', { class: 'stem s2' }, fmtStem(it.g)));
      rootEl.appendChild(inp);
      rootEl.appendChild(h('div', { class: 'hint' }, 'Écris les mots qui manquent (2 à 5 mots), avec le mot clé tel quel.'));
    }
    return {
      root: rootEl, input: inp, answered: function () { return inp.value.trim().length > 0; },
      check: function () {
        var u = U.norm(inp.value); if (!u) return null; locked = true; inp.readOnly = true;
        var acc = accepted(it.id, it.a), ok = acc.some(function (a) { return U.norm(a) === u; }), note = null, marks = ok ? (it.t === 'kwt' ? 2 : 1) : 0;
        if (it.t === 'kwt') {
          var kk = it.k.toLowerCase(), hasKey = (' ' + u + ' ').indexOf(' ' + kk + ' ') >= 0;
          if (!hasKey) { ok = false; marks = 0; note = 'Le mot clé ' + it.k + ' doit apparaître tel quel.'; }
        }
        if (!ok) {
          var near = acc.some(function (a) { var n = U.norm(a); return n.length >= 5 && U.lev(n, u) === 1; });
          if (near) { note = 'Presque : vérifie l\'orthographe. Une faute d\'orthographe est sanctionnée à l\'examen.'; if (it.t === 'kwt') marks = 1; }
        }
        inp.classList.add(ok ? 'right' : 'wrong');
        return { ok: ok, user: inp.value.trim(), correct: it.a[0], all: it.a, note: note, marks: marks };
      },
      lock: function () { locked = true; inp.readOnly = true; }
    };
  }

  function flagBtn(id) {
    return h('button', {
      type: 'button', class: 'linkbtn', onclick: function (ev) {
        E.flagItem(id, 'signalé'); ev.target.textContent = 'Merci, signalé'; ev.target.disabled = true;
      }
    }, 'Signaler un problème');
  }

  /* ---------- Squelette d'écran ---------- */
  function actionBar(label, fn, disabled, secondary) {
    var wrap = h('div', { class: 'actbar' });
    var btn = h('button', { type: 'button', class: 'btn primary block', onclick: fn }, label);
    if (disabled) btn.disabled = true;
    if (secondary) wrap.appendChild(secondary);
    wrap.appendChild(btn);
    wrap._btn = btn;
    return wrap;
  }
  function setHead() {
    if (!headEl) return;
    var n = R.units.length, i = R.idx;
    var seg = U.$('.segs', headEl); U.clear(seg);
    var total = n + (R.reviewN || 0);
    for (var k = 0; k < Math.min(total, 40); k++) {
      var cls = 'seg' + (k < i ? ' done' : (k === i ? ' now' : ''));
      seg.appendChild(h('i', { class: cls }));
    }
  }
  function tick() { var now = Date.now(); R.sec += Math.min(90, (now - R.last) / 1000); R.last = now; }
  function scrollTop() { try { stage.scrollTop = 0; window.scrollTo(0, 0); } catch (e) { } }
  function show() { U.clear(stage); Array.prototype.slice.call(arguments).forEach(function (n) { if (n) stage.appendChild(n); }); scrollTop(); }

  /* ---------- Démarrage ---------- */
  Run.start = function (plan, opts) {
    opts = opts || {};
    if (!plan.units.length) { Run.toast('Aucun exercice disponible pour le moment.'); return; }
    R = {
      plan: plan, units: plan.units.slice(), idx: 0, results: [], mode: plan.kind.indexOf('mock') === 0 ? 'mock' : (plan.diag ? 'diag' : 'daily'),
      sec: 0, last: Date.now(), start: Date.now(), xp: 0, pred0: E.predict(), reviewN: 0, used: {}, onExit: opts.onExit
    };
    R.units.forEach(function (u) { if (u.k === 'q') R.used[u.id] = 1; });
    root = h('div', { class: 'run', role: 'dialog', 'aria-label': 'Séance' });
    headEl = h('div', { class: 'runhead' },
      h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Quitter', onclick: askQuit, html: U.icon('close', 20) }),
      h('div', { class: 'segs' }),
      h('div', { class: 'clock', id: 'runclock' }, '00:00')
    );
    stage = h('div', { class: 'runstage' });
    root.appendChild(headEl); root.appendChild(stage);
    document.body.appendChild(root); document.body.classList.add('running');
    R.timer = setInterval(function () {
      var c = U.$('#runclock'); if (!c) return;
      var el = R.sec + Math.min(90, (Date.now() - R.last) / 1000);
      if (R.mode === 'mock' && R.plan.est) { c.textContent = U.mmss(Math.max(0, R.plan.est - el)); } else c.textContent = U.mmss(el);
    }, 1000);
    next();
  };
  Run.toast = function (msg) {
    var t = h('div', { class: 'toast' }, msg); document.body.appendChild(t);
    setTimeout(function () { t.classList.add('out'); setTimeout(function () { if (t.parentNode) t.parentNode.removeChild(t); }, 400); }, 2400);
  };
  function askQuit() {
    var dlg = h('div', { class: 'modal' }, h('div', { class: 'sheet' },
      h('h3', null, 'Quitter la séance ?'),
      h('p', { class: 'mut' }, 'Les réponses déjà validées sont gardées. La série ne compte que si la séance est menée à bout (ou si tu as travaillé assez longtemps).'),
      h('div', { class: 'row gap' },
        h('button', { class: 'btn', type: 'button', onclick: function () { dlg.remove(); } }, 'Continuer'),
        h('button', { class: 'btn danger', type: 'button', onclick: function () { dlg.remove(); finish(false); } }, 'Quitter'))));
    document.body.appendChild(dlg);
  }

  /* ---------- Boucle principale ---------- */
  function next() {
    tick(); setHead();
    if (R.idx >= R.units.length) return afterUnits();
    var u = R.units[R.idx], called = false;
    var done = function () { if (called) return; called = true; R.idx++; next(); };
    if (u.k === 'card') runCard(u, done);
    else if (u.k === 'q') runQ(u, done);
    else if (u.k === 'task') runTask(u, done);
    else if (u.k === 'kwtset') runKwtSet(u, done);
    else if (u.k === 'lesson') runLesson(u, done);
    else done();
  }
  function afterUnits() {
    if (R.mode === 'daily' && !R.reviewed) {
      R.reviewed = true;
      var plan = reviewPlan();
      if (plan.length) { R.units = R.units.concat(plan); R.reviewN = 0; return next(); }
    }
    results();
  }

  /* ---------- Cartes de vocabulaire ---------- */
  function runCard(u, done) {
    var c = C.cardById[u.id]; if (!c) return done();
    var shown = false;
    var back = h('div', { class: 'cardback hidden' },
      h('div', { class: 'big' }, c.back),
      c.ex ? h('p', { class: 'ex' }, c.ex) : null,
      c.fr ? h('p', { class: 'mut' }, c.fr) : null);
    var rate = h('div', { class: 'rate hidden' },
      [['Raté', 0], ['Difficile', 1], ['Bien', 2], ['Facile', 3]].map(function (r) {
        return h('button', {
          type: 'button', class: 'btn', onclick: function () {
            E.rateCard(c.id, r[1]); tick(); done();
          }
        }, r[0]);
      }));
    var showBtn = h('button', {
      type: 'button', class: 'btn primary block', onclick: function () {
        shown = true; back.classList.remove('hidden'); rate.classList.remove('hidden'); showBtn.classList.add('hidden');
      }
    }, 'Afficher la réponse');
    show(
      h('div', { class: 'meta' }, h('span', { class: 'chip' }, 'Carte'), h('span', { class: 'chip ghost' }, c.tag || 'vocabulaire')),
      h('div', { class: 'card flash' }, h('div', { class: 'cardfront' }, fmtStem(c.front)), back),
      h('div', { class: 'actbar col' }, showBtn, rate)
    );
  }

  /* ---------- Question isolée ---------- */
  function engineQ(it, key) { return { key: key || it.id, s: it.s, d: it.d || 3, type: it.t === 'mcq' ? 'mcq' : 'gap', c: it.t === 'mcq' ? 0.25 : 0.03 }; }

  function feedbackBox(res, it, id) {
    var box = h('div', { class: 'fb ' + (res.ok ? 'ok' : 'ko') });
    if (res.ok) box.appendChild(h('b', null, res.marks === 2 || res.marks === 1 ? 'Correct.' : 'Correct.'));
    else {
      box.appendChild(h('b', null, 'Réponse attendue : '));
      box.appendChild(document.createTextNode(res.all && res.all.length > 1 ? res.all.join('  ·  ') : res.correct));
      if (res.user) box.appendChild(h('div', { class: 'mut' }, 'Ta réponse : ' + res.user));
    }
    if (res.note) box.appendChild(h('div', { class: 'note' }, res.note));
    if (it.e) box.appendChild(h('p', { class: 'why' }, it.e));
    return box;
  }

  function runQ(u, done) {
    var it = C.itemById[u.id]; if (!it) return done();
    var checked = false, pending = null, btnBar, qv, fbHost = h('div');
    function onChange() { if (btnBar && !checked) btnBar._btn.disabled = !qv.answered(); }
    qv = buildQ(it, { shuffle: it.t === 'mcq', onChange: onChange, onEnter: function () { if (qv.answered() && !checked) doCheck(); } });
    function doCheck() {
      var res = qv.check(); if (!res) return;
      checked = true; pending = res; tick();
      if (R.mode === 'mock') { commit(); return done(); }
      fbHost.appendChild(feedbackBox(res, it, it.id));
      var extra = h('div', { class: 'row gap sm' });
      if (!res.ok) {
        extra.appendChild(h('button', {
          type: 'button', class: 'linkbtn', onclick: function (ev) {
            res.ok = true; pending.ok = true; E.S.alt = E.S.alt || {}; (E.S.alt[it.id] = E.S.alt[it.id] || []).push(res.user);
            E.flagItem(it.id, 'réponse valable : ' + res.user); fbHost.innerHTML = ''; fbHost.appendChild(feedbackBox({ ok: true, marks: 1 }, { e: 'Noté : ta réponse est enregistrée comme valable.' }, it.id));
          }
        }, 'Ma réponse est valable'));
      }
      extra.appendChild(flagBtn(it.id));
      fbHost.appendChild(extra);
      btnBar._btn.textContent = 'Continuer'; btnBar._btn.disabled = false;
      btnBar._btn.onclick = function () { commit(); done(); };
      if (!res.ok) { stage.classList.add('shake'); setTimeout(function () { stage.classList.remove('shake'); }, 400); }
    }
    function commit() {
      var xp = E.record(engineQ(it), pending.ok, { retry: u.retry, twin: u.twin });
      R.xp += xp;
      R.results.push({ id: it.id, s: it.s, ok: pending.ok, user: pending.user, correct: pending.correct, all: pending.all, e: it.e, q: it.q, t: it.t, marks: pending.marks, part: it.p, twin: !!u.twin, retry: !!u.retry, k: it.k, g: it.g });
      E.markKind(it.p || it.t);
      E.save();
    }
    btnBar = actionBar(R.mode === 'mock' ? 'Valider' : 'Vérifier', function () { if (!checked) doCheck(); }, true);
    show(
      h('div', { class: 'meta' },
        h('span', { class: 'chip' }, PART_LABEL[it.p] || TYPE_LABEL[it.t]),
        u.twin ? h('span', { class: 'chip ghost' }, 'Pour vérifier') : null,
        u.retry ? h('span', { class: 'chip ghost' }, 'À revoir') : null),
      h('div', { class: 'card qcard' }, qv.root),
      fbHost, btnBar
    );
    if (qv.input) setTimeout(function () { try { qv.input.focus(); } catch (e) { } }, 60);
  }

  /* ---------- Série de 6 transformations (mock Use of English) ---------- */
  function runKwtSet(u, done) {
    var i = 0, ids = u.ids;
    (function step() {
      if (i >= ids.length) return done();
      var idx = i++;
      var unit = { k: 'q', id: ids[idx] };
      var it = C.itemById[unit.id]; if (!it) return step();
      var qv, btnBar;
      qv = buildQ(it, { onChange: function () { btnBar._btn.disabled = !qv.answered(); }, onEnter: function () { if (qv.answered()) go(); } });
      function go() {
        var res = qv.check(); if (!res) return; tick();
        var xp = E.record(engineQ(it), res.ok, {}); R.xp += xp;
        R.results.push({ id: it.id, s: it.s, ok: res.ok, user: res.user, correct: res.correct, all: res.all, e: it.e, q: it.q, t: 'kwt', marks: res.marks, part: 'U4', k: it.k, g: it.g });
        E.markKind('U4'); E.save(); step();
      }
      btnBar = actionBar('Valider', go, true);
      show(h('div', { class: 'meta' }, h('span', { class: 'chip' }, PART_LABEL.U4), h('span', { class: 'chip ghost' }, (idx + 1) + ' / ' + ids.length)),
        h('div', { class: 'card qcard' }, qv.root), btnBar);
      if (qv.input) setTimeout(function () { try { qv.input.focus(); } catch (e) { } }, 60);
    })();
  }

  /* ---------- Tâches (textes, écoute, trous) ---------- */
  function playerBlock(lines, label, opts) {
    opts = opts || {};
    var plays = 0, max = opts.max || 2, status = h('span', { class: 'mut' }, '');
    var btn = h('button', { type: 'button', class: 'btn playbtn' });
    function paint() { btn.innerHTML = U.icon('play', 18) + '<span>' + (label || 'Écouter') + '</span>'; status.textContent = plays + '/' + max; btn.disabled = plays >= max || C.Tts.playing; }
    btn.addEventListener('click', function () {
      if (plays >= max) return;
      if (!C.Tts.ok()) { status.textContent = 'Voix indisponible sur cet appareil : utilise « Afficher le script ».'; return; }
      plays++; btn.disabled = true; btn.classList.add('on');
      C.Tts.play(lines, function () { btn.classList.remove('on'); paint(); if (opts.onEnd) opts.onEnd(); });
      status.textContent = 'Lecture…';
    });
    paint();
    var scriptBox = h('div', { class: 'script hidden' }, lines.map(function (l) { return h('p', null, h('b', null, l[0] + ': '), l[1]); }));
    var wrap = h('div', { class: 'player' }, h('div', { class: 'row gap center' }, btn, status), scriptBox);
    wrap.showScript = function () { scriptBox.classList.remove('hidden'); };
    wrap.stop = function () { C.Tts.stop(); };
    return wrap;
  }

  function taskHeader(t) {
    var lab = PART_LABEL[E.PARTOF[t.kind]] || 'Exercice';
    return h('div', { class: 'meta' }, h('span', { class: 'chip' }, lab), t.title ? h('span', { class: 'chip ghost' }, t.title) : null);
  }

  /* Rendu de tâches : chaque fonction renvoie {nodes, check(), count, scripts} */
  function mcqList(qs, startAt, o) {
    o = o || {};
    var views = qs.map(function (q, i) {
      var it = { t: 'mcq', q: q.q, o: q.o, a: q.a, id: q.id };
      var v = buildQ(it, { onChange: o.onChange, shuffle: true });
      var wrap = h('div', { class: 'tq' }, h('div', { class: 'tqn' }, String(startAt + i)), v.root);
      return { v: v, wrap: wrap, q: q };
    });
    return views;
  }

  function buildTask(t) {
    var kind = t.kind, nodes = [], checkers = [], players = [], onChange = function () { if (Run._chg) Run._chg(); };
    var expl = [];
    function pushMcq(views, extraKeyBase) {
      views.forEach(function (x) {
        nodes.push(x.wrap);
      });
    }
    if (kind === 'rmini' || kind === 'read5') {
      nodes.push(h('div', { class: 'passage' }, h('h4', null, t.title || ''), paragraphs(t.text)));
      var views = mcqList(t.qs, 1, { onChange: onChange }); pushMcq(views);
      checkers = views.map(function (x) { return function () { return x.v.check(); }; });
      expl = t.qs.map(function (q) { return q.e; });
    } else if (kind === 'read6') {
      t.texts.forEach(function (tx, i) { nodes.push(h('div', { class: 'passage short' }, h('h4', null, 'Text ' + 'ABCD'[i]), paragraphs(tx))); });
      var v6 = mcqList(t.qs, 1, { onChange: onChange }); pushMcq(v6);
      checkers = v6.map(function (x) { return function () { return x.v.check(); }; });
      expl = t.qs.map(function (q) { return q.e; });
    } else if (kind === 'list1' || kind === 'lmini') {
      var exts = t.ext || [{ ctx: t.ctx, lines: t.lines, qs: t.qs }], n = 1;
      exts.forEach(function (x, xi) {
        var pl = playerBlock(x.lines, 'Écouter' + (exts.length > 1 ? ' · extrait ' + (xi + 1) : ''), { max: 2 }); players.push(pl);
        nodes.push(h('div', { class: 'ctx' }, x.ctx), pl);
        var vv = mcqList(x.qs, n, { onChange: onChange }); n += x.qs.length; pushMcq(vv);
        vv.forEach(function (y) { checkers.push(function () { return y.v.check(); }); });
        x.qs.forEach(function (q) { expl.push(q.e); });
      });
    } else if (kind === 'list3') {
      var pl3 = playerBlock(t.lines, 'Écouter l\'interview', { max: 2 }); players.push(pl3);
      nodes.push(h('div', { class: 'ctx' }, t.ctx), pl3);
      var v3 = mcqList(t.qs, 1, { onChange: onChange }); pushMcq(v3);
      checkers = v3.map(function (x) { return function () { return x.v.check(); }; });
      expl = t.qs.map(function (q) { return q.e; });
    } else if (kind === 'list2') {
      var pl2 = playerBlock(t.lines, 'Écouter l\'exposé', { max: 2 }); players.push(pl2);
      nodes.push(h('div', { class: 'ctx' }, t.ctx), pl2);
      t.gaps.forEach(function (g, i) {
        var it = { t: 'gap', q: g.q, a: g.a, id: t.id + '#' + i };
        var v = buildQ(it, { onChange: onChange });
        nodes.push(h('div', { class: 'tq' }, h('div', { class: 'tqn' }, String(i + 1)), v.root));
        checkers.push(function () { return v.check(); });
        expl.push(g.e);
      });
    } else if (kind === 'list4') {
      var scripts = [];
      var all = []; t.speakers.forEach(function (sp, i) { sp.lines.forEach(function (l) { all.push([String(i + 1), l[1]]); }); });
      var pl4 = playerBlock(all.map(function (l, i) { return [l[0], l[1]]; }), 'Écouter les 5 extraits', { max: 2 }); players.push(pl4);
      nodes.push(h('div', { class: 'ctx' }, t.ctx), pl4);
      t.tasks.forEach(function (tk, ti) {
        var sels = [];
        nodes.push(h('div', { class: 'matchbox' }, h('p', { class: 'mut' }, tk.prompt),
          h('ul', { class: 'optlist' }, tk.opts.map(function (o, oi) { return h('li', null, h('b', null, 'ABCDEFGH'[oi] + '  '), o); }))));
        tk.ans.forEach(function (a, si) {
          var sel = h('select', { class: 'sel', onchange: onChange }, h('option', { value: '' }, '—'), tk.opts.map(function (o, oi) { return h('option', { value: oi }, 'ABCDEFGH'[oi]); }));
          sels.push(sel);
          nodes.push(h('div', { class: 'selrow' }, h('span', null, 'Speaker ' + (si + 1)), sel));
          checkers.push(function () {
            if (sel.value === '') return null; var ok = parseInt(sel.value, 10) === a; sel.disabled = true; sel.classList.add(ok ? 'right' : 'wrong');
            return { ok: ok, user: 'ABCDEFGH'[sel.value], correct: 'ABCDEFGH'[a], marks: 1 };
          });
          expl.push(tk.e && tk.e[si]);
        });
      });
    } else if (kind === 'read7') {
      var txt = t.text, sels7 = [];
      var body = h('div', { class: 'passage' }, h('h4', null, t.title || ''));
      t.text.split(/\n\n+/).forEach(function (p) {
        var para = h('p'); var pieces = p.split(/(\{\d+\})/);
        pieces.forEach(function (pc) {
          var m = /^\{(\d+)\}$/.exec(pc);
          if (m) {
            var gi = parseInt(m[1], 10) - 1;
            var sel = h('select', { class: 'sel inline', onchange: onChange }, h('option', { value: '' }, m[1]), t.paras.map(function (o, oi) { return h('option', { value: oi }, 'ABCDEFG'[oi]); }));
            sels7[gi] = sel; para.appendChild(sel);
          } else para.appendChild(document.createTextNode(pc));
        });
        body.appendChild(para);
      });
      nodes.push(body);
      nodes.push(h('div', { class: 'matchbox' }, h('p', { class: 'mut' }, 'Paragraphes à replacer (un seul ne sert pas) :'),
        t.paras.map(function (p, i) { return h('div', { class: 'para' }, h('b', null, 'ABCDEFG'[i]), h('span', null, p)); })));
      t.ans.forEach(function (a, i) {
        checkers.push(function () {
          var sel = sels7[i]; if (!sel || sel.value === '') return null;
          var ok = parseInt(sel.value, 10) === a; sel.disabled = true; sel.classList.add(ok ? 'right' : 'wrong');
          return { ok: ok, user: 'ABCDEFG'[sel.value], correct: 'ABCDEFG'[a], marks: 2 };
        });
        expl.push(t.exp && t.exp[i]);
      });
    } else if (kind === 'read8') {
      t.sections.forEach(function (s) { nodes.push(h('div', { class: 'passage short' }, h('h4', null, s.id), paragraphs(s.text))); });
      t.qs.forEach(function (q, i) {
        var sel = h('select', { class: 'sel', onchange: onChange }, h('option', { value: '' }, '—'), t.sections.map(function (s) { return h('option', { value: s.id }, s.id); }));
        nodes.push(h('div', { class: 'tq' }, h('div', { class: 'tqn' }, String(i + 1)), h('div', { class: 'stem' }, q.q), sel));
        checkers.push(function () {
          if (sel.value === '') return null; var ok = sel.value === q.a; sel.disabled = true; sel.classList.add(ok ? 'right' : 'wrong');
          return { ok: ok, user: sel.value, correct: q.a, marks: 1 };
        });
        expl.push(q.e);
      });
    } else if (kind === 'cloze1' || kind === 'cloze2' || kind === 'wordform') {
      var inputs = [];
      var bodyc = h('div', { class: 'passage cloze' }, h('h4', null, t.title || ''));
      t.text.split(/\n\n+/).forEach(function (p) {
        var para = h('p');
        p.split(/(\{\d+\})/).forEach(function (pc) {
          var m = /^\{(\d+)\}$/.exec(pc);
          if (!m) { para.appendChild(document.createTextNode(pc)); return; }
          var gi = parseInt(m[1], 10) - 1, g = t.gaps[gi], el;
          if (kind === 'cloze1') {
            el = h('select', { class: 'sel inline', onchange: onChange }, h('option', { value: '' }, m[1]), U.shuffle(g.o.map(function (_, i) { return i; })).map(function (oi, pos) { return h('option', { value: oi }, 'ABCD'[pos] + '  ' + g.o[oi]); }));
          } else {
            el = h('input', { type: 'text', class: 'gapin inline', placeholder: m[1], autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', spellcheck: 'false', oninput: onChange });
          }
          inputs[gi] = el;
          para.appendChild(el);
          if (kind === 'wordform' && g.b) para.appendChild(h('span', { class: 'baseinl' }, g.b));
        });
        bodyc.appendChild(para);
      });
      nodes.push(bodyc);
      t.gaps.forEach(function (g, i) {
        checkers.push(function () {
          var el = inputs[i]; if (!el || el.value === '' || (el.value.trim && !el.value.trim())) return null;
          if (kind === 'cloze1') {
            var ok1 = parseInt(el.value, 10) === g.a; el.disabled = true; el.classList.add(ok1 ? 'right' : 'wrong');
            return { ok: ok1, user: g.o[el.value], correct: g.o[g.a], marks: 1 };
          }
          var u = U.norm(el.value), acc = accepted(t.id + '#' + i, g.a);
          var ok = acc.some(function (a) { return U.norm(a) === u; });
          var note = null;
          if (!ok && acc.some(function (a) { var n = U.norm(a); return n.length >= 5 && U.lev(n, u) === 1; })) note = 'Presque : vérifie l\'orthographe.';
          el.readOnly = true; el.classList.add(ok ? 'right' : 'wrong');
          return { ok: ok, user: el.value.trim(), correct: g.a[0], all: g.a, note: note, marks: 1 };
        });
        expl.push(g.e);
      });
    }
    return { nodes: nodes, checkers: checkers, players: players, expl: expl };
  }

  function runTask(u, done) {
    var t = C.taskById[u.id]; if (!t) return done();
    var built = buildTask(t), checked = false, btnBar, qs = E.taskQs(t), results = [];
    function allAnswered() {
      // vérifier sans verrouiller : on teste simplement via état des champs
      return built._ready ? built._ready() : true;
    }
    var host = h('div', { class: 'taskbody' }, built.nodes);
    var fbHost = h('div');
    function ready() {
      var inputs = U.$$('input.gapin, select.sel', host), qInputs = U.$$('.opts', host);
      var empty = 0;
      inputs.forEach(function (el) { if (el.value === '' || !String(el.value).trim()) empty++; });
      qInputs.forEach(function (o) { if (!U.$('.opt.sel', o)) empty++; });
      return empty;
    }
    Run._chg = function () { if (btnBar && !checked) { var e = ready(); btnBar._btn.disabled = e > 0; btnBar._btn.textContent = e > 0 ? ('Il reste ' + e + ' réponse' + (e > 1 ? 's' : '') + ' à donner') : 'Vérifier'; } };
    function doCheck() {
      if (checked) return; checked = true; tick();
      built.players.forEach(function (p) { p.stop(); });
      var okN = 0, lines = [];
      built.checkers.forEach(function (fn, i) {
        var r = fn() || { ok: false, user: '', correct: '?', marks: 0 };
        var q = qs[i] || { key: t.id + '#' + i, s: 'G14', d: 3, type: 'gap' };
        var xp = (R.mode === 'mock' ? 0 : 0) || 0;
        var gain = E.record(q, r.ok, {}); R.xp += gain;
        if (r.ok) okN++;
        var e = built.expl[i];
        results.push({ id: q.key, s: q.s, ok: r.ok, user: r.user, correct: r.correct, all: r.all, e: e, q: (t.kind + ' ' + (i + 1)), t: q.type, marks: r.ok ? (q.marks || 1) : 0, max: q.marks || 1, part: E.PARTOF[t.kind], task: t.id });
        lines.push({ i: i, r: r, e: e });
      });
      E.markKind(t.kind); E.save();
      results.forEach(function (r) { R.results.push(r); });
      if (R.mode === 'mock') { return done(); }
      var tot = built.checkers.length;
      var box = h('div', { class: 'fb ' + (okN === tot ? 'ok' : 'ko') }, h('b', null, okN + ' / ' + tot + ' juste' + (okN > 1 ? 's' : '')));
      fbHost.appendChild(box);
      var list = h('div', { class: 'explist' });
      lines.forEach(function (l) {
        if (l.r.ok && !l.e) return;
        list.appendChild(h('div', { class: 'exline ' + (l.r.ok ? 'ok' : 'ko') },
          h('span', { class: 'tqn' }, String(l.i + 1)),
          h('div', null,
            l.r.ok ? h('b', null, 'Juste.') : h('span', null, h('b', null, l.r.all && l.r.all.length > 1 ? l.r.all.join('  ·  ') : l.r.correct), l.r.user ? h('span', { class: 'mut' }, '   (toi : ' + l.r.user + ')') : null),
            l.r.note ? h('div', { class: 'note' }, l.r.note) : null,
            l.e ? h('p', { class: 'why' }, l.e) : null)));
      });
      fbHost.appendChild(list);
      if (built.players.length) {
        var sb = h('button', { type: 'button', class: 'linkbtn', onclick: function () { built.players.forEach(function (p) { p.showScript(); }); sb.remove(); } }, 'Afficher le script');
        fbHost.appendChild(sb);
      }
      btnBar._btn.textContent = 'Continuer'; btnBar._btn.disabled = false; btnBar._btn.onclick = function () { done(); };
      scrollBtn();
    }
    function scrollBtn() { try { fbHost.scrollIntoView({ behavior: 'smooth', block: 'start' }); } catch (e) { } }
    btnBar = actionBar('Vérifier', doCheck, true);
    show(taskHeader(t), h('div', { class: 'card taskcard' }, host), fbHost, btnBar);
    Run._chg();
  }

  /* ---------- Correction : leçon + question jumelle ---------- */
  function reviewPlan() {
    var errs = R.results.filter(function (r) { return !r.ok && !r.twin; });
    var bySkill = {};
    errs.forEach(function (r) { (bySkill[r.s] = bySkill[r.s] || []).push(r); });
    var skills = Object.keys(bySkill).sort(function (a, b) { return bySkill[b].length - bySkill[a].length; }).slice(0, 4);
    var units = [];
    skills.forEach(function (s) {
      units.push({ k: 'lesson', s: s, errs: bySkill[s] });
      var first = C.itemById[bySkill[s].filter(function (e) { return C.itemById[e.id]; }).map(function (e) { return e.id; })[0]];
      if (first) {
        var used = Object.assign({}, R.used);
        var tw = E.twinFor(first, used);
        if (tw) { R.used[tw.id] = 1; units.push({ k: 'q', id: tw.id, twin: true }); }
        if (bySkill[s].length >= 2) {
          var tw2 = E.twinFor(first, R.used);
          if (tw2) { R.used[tw2.id] = 1; units.push({ k: 'q', id: tw2.id, twin: true }); }
        }
      }
    });
    R.reviewN = units.length;
    return units;
  }

  function runLesson(u, done) {
    var L = C.lessons && C.lessons[u.s], sk = C.skillMap[u.s];
    var card = h('div', { class: 'card lesson' },
      h('div', { class: 'kicker' }, 'Point à revoir · ' + u.s),
      h('h2', null, L ? L.title : sk.fr));
    if (L) {
      paragraphs(L.rule).forEach(function (p) { card.appendChild(p); });
      if (L.ex && L.ex.length) card.appendChild(h('div', { class: 'exbox' }, h('div', { class: 'kicker' }, 'Exemples'), h('ul', null, L.ex.map(function (x) { return h('li', null, x); }))));
      if (L.traps && L.traps.length) card.appendChild(h('div', { class: 'exbox' }, h('div', { class: 'kicker' }, 'Pièges fréquents'), h('ul', null, L.traps.map(function (x) { return h('li', null, x); }))));
      if (L.tip) card.appendChild(h('p', { class: 'tip' }, h('b', null, 'Réflexe examen : '), L.tip));
    } else {
      card.appendChild(h('p', { class: 'mut' }, sk.d));
    }
    var mine = h('div', { class: 'card mine' }, h('div', { class: 'kicker' }, 'Tes erreurs sur ce point'));
    u.errs.slice(0, 3).forEach(function (e) {
      mine.appendChild(h('div', { class: 'exline ko' }, h('div', null,
        h('div', { class: 'mut' }, (e.q || '').slice(0, 140)),
        h('div', null, h('b', null, e.all && e.all.length > 1 ? e.all.join('  ·  ') : e.correct), h('span', { class: 'mut' }, '   (toi : ' + (e.user || '—') + ')')),
        e.e ? h('p', { class: 'why' }, e.e) : null)));
    });
    show(card, mine, actionBar('J\'ai compris, on vérifie', function () { tick(); done(); }));
  }

  /* ---------- Fin de séance ---------- */
  function finish(complete) {
    tick(); clearInterval(R.timer); C.Tts.stop();
    var ans = R.results.length, ok = R.results.filter(function (r) { return r.ok; }).length;
    if (R.mode !== 'mock') { E.addSeconds(R.sec); } else E.addSeconds(R.sec);
    var cardsSeen = 0; R.units.forEach(function (u, i) { if (u.k === 'card' && i < R.idx) cardsSeen++; });
    if (ans > 0 || cardsSeen > 0) E.finishSession({ kind: R.plan.kind, sec: R.sec, ans: ans, ok: ok, xp: R.xp, complete: complete });
    if (R.plan.diag && complete) {
      var st = E.S.diag; st.stage = Math.max(st.stage || 0, R.plan.diag); if (st.stage >= 2) st.done = true; E.save();
    }
    if (R.plan.diag && !complete && ans >= 10) { /* demi-diagnostic conservé */ }
    document.body.classList.remove('running');
    if (root && root.parentNode) root.parentNode.removeChild(root);
    var cb = R.onExit; R = null;
    if (cb) cb(complete);
  }

  function results() {
    tick(); clearInterval(R.timer);
    var res = R.results, ans = res.length, ok = res.filter(function (r) { return r.ok; }).length;
    var pred1 = null;
    /* enregistre d'abord pour que la prédiction tienne compte de la séance */
    var plan = R.plan;
    var mockLine = null;
    if (R.mode === 'mock') {
      var raw = 0, max = 0;
      res.forEach(function (r) { raw += r.marks || 0; max += r.max || (r.t === 'kwt' ? 2 : 1); });
      E.recordMock(plan.comp, raw, max); E.addXP(60);
      var est = E.scaleFromRaw(plan.comp, raw / max * C.components[plan.comp].max);
      mockLine = { raw: raw, max: max, est: est };
    }
    E.addSeconds(R.sec);
    E.finishSession({ kind: plan.kind, sec: R.sec, ans: ans, ok: ok, xp: R.xp, complete: true });
    if (plan.diag) { var st = E.S.diag; st.stage = Math.max(st.stage || 0, plan.diag); if (st.stage >= 2) st.done = true; E.save(); }
    pred1 = E.predict(); E.snapshot(); E.save();
    var st2 = E.streak();
    var acc = ans ? Math.round(ok / ans * 100) : 0;

    var head = h('div', { class: 'card resultcard' },
      h('div', { class: 'kicker' }, plan.diag ? 'Test de niveau · étape ' + plan.diag : (R.mode === 'mock' ? 'Mock terminé' : 'Séance terminée')),
      h('div', { class: 'bignum' }, ok + ' / ' + ans),
      h('div', { class: 'mut' }, acc + ' % de réussite · ' + U.mmss(R.sec) + ' · +' + (R.xp + 25) + ' XP'));
    var blocks = [head];
    if (mockLine) {
      blocks.push(h('div', { class: 'card' },
        h('div', { class: 'kicker' }, 'Estimation d\'épreuve'),
        h('div', { class: 'bignum' }, Math.round(mockLine.est)),
        h('div', { class: 'mut' }, mockLine.raw + ' / ' + mockLine.max + ' points. Équivalent sur l\'échelle Cambridge pour ' + C.components[plan.comp].name + '. Indicatif : les seuils réels varient selon la session.')));
    }
    var d = pred1.overall - R.pred0.overall;
    if (pred1.enough) {
      blocks.push(h('div', { class: 'card' },
        h('div', { class: 'kicker' }, 'Note estimée aujourd\'hui'),
        h('div', { class: 'row between' },
          h('div', { class: 'bignum' }, Math.round(pred1.overall)),
          h('div', { class: 'delta ' + (d >= 0 ? 'up' : 'down') }, (d >= 0 ? '+' : '') + d.toFixed(1))),
        h('div', { class: 'mut' }, 'Fiabilité ' + pred1.confLabel + ' · ' + Math.round(pred1.pPass * 100) + ' % de chances d\'atteindre 180')));
    }
    var weak = {};
    res.forEach(function (r) { if (!r.ok) weak[r.s] = (weak[r.s] || 0) + 1; });
    var wk = Object.keys(weak).sort(function (a, b) { return weak[b] - weak[a]; }).slice(0, 3);
    if (wk.length) {
      blocks.push(h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'À retravailler'),
        wk.map(function (s) { return h('div', { class: 'row between line' }, h('span', null, C.skillMap[s].fr), h('span', { class: 'mut' }, weak[s] + ' faute' + (weak[s] > 1 ? 's' : ''))); })));
    }
    blocks.push(h('div', { class: 'card streakline' }, h('span', { html: U.icon('flame', 20) }), h('b', null, st2.cur + ' jour' + (st2.cur > 1 ? 's' : '') + ' de série'), h('span', { class: 'mut' }, st2.todayDone ? 'Aujourd\'hui est validé.' : '')));
    if (R.mode === 'mock') {
      var errs = res.filter(function (r) { return !r.ok; });
      if (errs.length) {
        var lst = h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Corrections'));
        errs.slice(0, 20).forEach(function (e) {
          lst.appendChild(h('div', { class: 'exline ko' }, h('div', null, h('div', { class: 'mut' }, (e.q || '').slice(0, 120)), h('b', null, e.all && e.all.length > 1 ? e.all.join('  ·  ') : e.correct), h('span', { class: 'mut' }, '   (toi : ' + (e.user || '—') + ')'), e.e ? h('p', { class: 'why' }, e.e) : null)));
        });
        blocks.push(lst);
      }
    }
    var nxt = plan.diag === 1 ? 'Étape 2 demain (ou maintenant)' : 'Terminer';
    blocks.push(actionBar('Terminer', function () {
      document.body.classList.remove('running'); if (root.parentNode) root.parentNode.removeChild(root);
      var cb = R.onExit; R = null; if (cb) cb(true);
    }));
    show.apply(null, blocks);
    R.units = []; headEl.querySelector('.segs').innerHTML = '';
  }
})();
