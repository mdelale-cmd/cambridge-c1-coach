/* C1 Coach — écrans principaux */
(function () {
  'use strict';
  var C = window.C1, E = C.E, h = U.h, Run = C.Run;
  var V = (C.V = {});
  var current = 'today';
  var TABS = [['today', 'Aujourd\'hui', 'today'], ['progress', 'Progrès', 'progress'], ['train', 'S\'entraîner', 'train'], ['cards', 'Cartes', 'cards'], ['settings', 'Réglages', 'settings']];

  /* ---------- Briques ---------- */
  function kicker(t) { return h('div', { class: 'kicker' }, t); }
  function chip(t, cls) { return h('span', { class: 'chip ' + (cls || '') }, t); }
  function bar(p, cls) { return h('div', { class: 'bar ' + (cls || '') }, h('i', { style: { width: Math.round(U.clamp(p, 0, 1) * 100) + '%' } })); }
  function sheet(title, body) {
    var dlg = h('div', { class: 'modal', onclick: function (e) { if (e.target === dlg) dlg.remove(); } },
      h('div', { class: 'sheet' },
        h('div', { class: 'row between' }, h('h3', null, title), h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Fermer', onclick: function () { dlg.remove(); }, html: U.icon('close', 18) })),
        body));
    document.body.appendChild(dlg); return dlg;
  }
  V.sheet = sheet;
  function ring(p, label, sub) {
    var r = 34, c = 2 * Math.PI * r, off = c * (1 - U.clamp(p, 0, 1));
    return h('div', { class: 'ring' },
      h('div', { html: '<svg width="84" height="84" viewBox="0 0 84 84"><circle cx="42" cy="42" r="' + r + '" class="rbg"/><circle cx="42" cy="42" r="' + r + '" class="rfg" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + off.toFixed(1) + '" transform="rotate(-90 42 42)"/></svg>' }),
      h('div', { class: 'rtx' }, h('b', null, label), sub ? h('small', null, sub) : null));
  }
  function verdictChip(p) { return h('span', { class: 'verdict ' + p.level }, p.enough ? p.verdict + (p.confLabel === 'faible' ? ' · provisoire' : '') : 'Test de niveau requis'); }
  function emptyState(t) { return h('div', { class: 'card mut center' }, t); }

  /* ---------- Navigation ---------- */
  V.go = function (name) { current = name; try { if (location.hash !== '#' + name) history.replaceState(null, '', '#' + name); } catch (e) { } V.refresh(); };
  V.refresh = function () {
    var main = U.$('#main'); if (!main) return;
    U.clear(main);
    var fn = { today: Today, progress: Progress, train: Train, cards: Cards, settings: Settings }[current] || Today;
    fn(main);
    U.$$('#tabs button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === current); });
    window.scrollTo(0, 0);
  };
  V.buildTabs = function () {
    var t = U.$('#tabs'); U.clear(t);
    TABS.forEach(function (x) {
      t.appendChild(h('button', { type: 'button', 'data-t': x[0], onclick: function () { V.go(x[0]); } }, h('span', { html: U.icon(x[2], 22) }), h('span', { class: 'tl' }, x[1])));
    });
  };
  V.setCurrent = function (n) { if (['today', 'progress', 'train', 'cards', 'settings'].indexOf(n) >= 0) current = n; };

  function startPlan(plan) { Run.start(plan, { onExit: function () { V.refresh(); } }); }
  V.startPlan = startPlan;

  /* ---------- Aujourd'hui ---------- */
  function Today(main) {
    var S = E.S, left = E.daysLeft(), pred = E.predict(), st = E.streak(), ph = E.phase(), wk = E.weekStats(), day = E.dayRec();
    var total = Math.max(1, U.daysBetween(S.created, S.settings.examDate)), elapsed = U.clamp(U.daysBetween(S.created, U.today()), 0, total);
    var hello = S.settings.name ? 'Bonjour ' + S.settings.name : 'Bonjour';
    main.appendChild(h('header', { class: 'hero' },
      h('div', { class: 'kicker' }, 'C1 Advanced · ' + U.dateFr(S.settings.examDate)),
      h('div', { class: 'count' }, left > 0 ? 'J-' + left : (left === 0 ? 'Jour J' : 'Terminé')),
      h('div', { class: 'row gap center' }, chip(E.PHASE[ph]), h('span', { class: 'mut' }, hello)),
      bar(elapsed / total, 'thin')));

    /* Carte principale */
    var cta = h('section', { class: 'card main' });
    var goalSec = S.settings.goalMin * 60;
    if (ph === 'diag') {
      var stage = Math.min(2, (S.diag.stage || 0) + 1), plan = E.buildDiag(stage);
      cta.appendChild(kicker('Test de niveau · étape ' + stage + ' sur 2'));
      cta.appendChild(h('h2', null, stage === 1 ? 'Grammaire et vocabulaire' : 'Lecture et écoute'));
      cta.appendChild(h('p', { class: 'mut' }, 'Il sert à calibrer tout le reste : ce que tu sais déjà, ce qu\'il faut travailler en premier. Réponds sans tricher, une erreur ici ne coûte rien. ≈ ' + Math.max(5, Math.round(plan.est / 60 * 1.1)) + ' min.'));
      cta.appendChild(h('button', { type: 'button', class: 'btn primary block', onclick: function () { startPlan(plan); } }, 'Commencer l\'étape ' + stage));
    } else if (ph === 'over') {
      cta.appendChild(h('h2', null, 'L\'examen est passé'));
      cta.appendChild(h('p', { class: 'mut' }, 'Bravo d\'avoir tenu. Tu peux changer la date dans les réglages si l\'examen est reporté.'));
    } else {
      var dow = U.dow(U.today()), plan2 = E.buildDaily();
      var done = day.done;
      cta.appendChild(kicker(done ? 'Séance du jour validée' : 'Séance du jour'));
      cta.appendChild(h('h2', null, ph === 'dday' ? 'Dernier échauffement' : (E.phase() === 'sharp' ? 'Affûtage' : (E.phase() === 'intens' ? 'Exercices chronométrés' : 'Travail des points faibles'))));
      var nCards = plan2.units.filter(function (u) { return u.k === 'card'; }).length, nQ = plan2.units.filter(function (u) { return u.k === 'q'; }).length, nT = plan2.units.filter(function (u) { return u.k === 'task'; }).length;
      var focusNames = (plan2.focus || []).map(function (id) { return C.skillMap[id].fr.split(' (')[0]; });
      cta.appendChild(h('div', { class: 'plan' },
        nCards ? h('div', { class: 'pl' }, h('b', null, nCards), ' cartes') : null,
        nQ ? h('div', { class: 'pl' }, h('b', null, nQ), ' exercices') : null,
        nT ? h('div', { class: 'pl' }, h('b', null, nT), ' texte' + (nT > 1 ? 's' : '') + ' ou écoute') : null,
        h('div', { class: 'pl' }, h('b', null, '≈ ' + Math.round(plan2.est / 60 * 1.15)), ' min')));
      if (focusNames.length) cta.appendChild(h('p', { class: 'mut small' }, 'Au programme : ' + focusNames.join(' · ')));
      cta.appendChild(h('button', { type: 'button', class: 'btn primary block', onclick: function () { startPlan(done ? E.buildDaily({ salt: Date.now() % 997 }) : plan2); } }, done ? 'Séance bonus' : 'Commencer'));
      if (!plan2.units.length) { cta.appendChild(h('p', { class: 'mut small' }, 'Contenu en cours de chargement.')); }
      if (!S.diag.done) cta.appendChild(h('p', { class: 'mut small' }, ''));
    }
    var pc = C.WS && C.WS.pendingCard ? C.WS.pendingCard() : null;
    if (pc) main.appendChild(pc);
    main.appendChild(cta);

    /* Série et semaine */
    var weekRow = h('div', { class: 'weekrow' }, wk.cells.map(function (c, i) {
      return h('div', { class: 'wd' + (c.done ? ' on' : '') + (c.today ? ' today' : '') + (c.future ? ' fut' : '') }, h('span', null, 'LMMJVSD'[i]), h('i'));
    }));
    main.appendChild(h('section', { class: 'card' },
      h('div', { class: 'row between' },
        h('div', { class: 'streak' }, h('span', { class: st.todayDone ? 'flame on' : 'flame', html: U.icon('flame', 26) }), h('div', null, h('b', { class: 'num' }, st.cur), h('div', { class: 'mut small' }, 'jour' + (st.cur > 1 ? 's' : '') + ' de série'))),
        ring(day.sec / goalSec, Math.round(day.sec / 60) + '', 'sur ' + S.settings.goalMin + ' min'),
        h('div', { class: 'xp' }, h('b', { class: 'num' }, S.xp), h('div', { class: 'mut small' }, 'XP'))),
      weekRow,
      st.cur > 0 && !st.todayDone ? h('p', { class: 'warn small' }, 'La série de ' + st.cur + ' jour' + (st.cur > 1 ? 's' : '') + ' est en jeu aujourd\'hui.') : null));

    /* Estimation */
    var est = h('section', { class: 'card tap', onclick: function () { V.go('progress'); } });
    est.appendChild(h('div', { class: 'row between' }, kicker('Où tu en es'), h('span', { class: 'mut', html: U.icon('arrow', 16) })));
    if (pred.enough) {
      est.appendChild(h('div', { class: 'row between center' }, h('div', { class: 'bignum' }, Math.round(pred.overall)), verdictChip(pred)));
      est.appendChild(h('div', { class: 'mut small' }, '180 = C1 · 193 = Grade B · 200 = Grade A. Fiabilité ' + pred.confLabel + ' (' + pred.covered + ' / ' + pred.total + ' compétences mesurées).'));
    } else {
      est.appendChild(h('p', { class: 'mut' }, 'Fais le test de niveau pour obtenir une première estimation de ta note.'));
    }
    main.appendChild(est);

    /* Cette semaine : écriture, oral, mock */
    var rows = h('div', { class: 'weeklist' });
    rows.appendChild(weeklyRow('Atelier d\'écriture', wk.writing, 2, 'Écrire', function () { C.WS.pickWriting(); }, 'pen'));
    rows.appendChild(weeklyRow('Oral', wk.speaking, 3, 'Parler', function () { C.WS.pickSpeaking(); }, 'mic'));
    var dow2 = U.dow(U.today());
    var mockKind = dow2 === 5 ? 'uoe' : (dow2 === 6 ? ((Math.floor(U.daysBetween('2026-01-05', U.today()) / 7) % 2) ? 'reading' : 'listening') : null);
    if (mockKind && ph !== 'diag') {
      var names = { uoe: 'Mini-mock Use of English · 22 min', reading: 'Mock Reading · 25 min', listening: 'Mock Listening · 20 min' };
      rows.appendChild(weeklyRow(names[mockKind], wk.mocks, 1, 'Lancer', function () { startPlan(E.buildMock(mockKind)); }, 'clock'));
    }
    main.appendChild(h('section', { class: 'card' }, kicker('Cette semaine'), rows));
    if (!U.store.ok) main.appendChild(h('div', { class: 'card alert' }, h('b', null, 'Sauvegarde automatique indisponible. '), 'Ouvre l\'appli depuis l\'écran d\'accueil, ou utilise « Sauvegarde » dans les réglages.'));
  }
  function weeklyRow(label, n, goal, btn, fn, icon) {
    return h('div', { class: 'wk' },
      h('span', { html: U.icon(icon, 20), class: 'wkic' }),
      h('div', { class: 'grow' }, h('div', null, label), h('div', { class: 'mut small' }, n + ' / ' + goal + ' cette semaine'), bar(n / goal, 'thin')),
      h('button', { type: 'button', class: 'btn sm', onclick: fn }, btn));
  }

  /* ---------- Progrès ---------- */
  function scaleBar(mu, sd) {
    var lo = 160, hi = 210, pos = function (v) { return U.clamp((v - lo) / (hi - lo), 0, 1) * 100; };
    var w = h('div', { class: 'sbar' });
    [[160, 180, 'z1'], [180, 193, 'z2'], [193, 200, 'z3'], [200, 210, 'z4']].forEach(function (z) {
      w.appendChild(h('i', { class: 'zone ' + z[2], style: { left: pos(z[0]) + '%', width: (pos(z[1]) - pos(z[0])) + '%' } }));
    });
    w.appendChild(h('i', { class: 'band', style: { left: pos(mu - sd) + '%', width: (pos(mu + sd) - pos(mu - sd)) + '%' } }));
    w.appendChild(h('i', { class: 'mark', style: { left: pos(mu) + '%' } }));
    var lab = h('div', { class: 'slab' });
    [180, 193, 200].forEach(function (v) { lab.appendChild(h('span', { style: { left: pos(v) + '%' } }, v)); });
    return h('div', null, w, lab);
  }
  function compRow(cid, c) {
    var pos = function (v) { return U.clamp((v - 142) / (210 - 142), 0, 1) * 100; };
    var note = c.mock ? 'mock inclus' : '';
    if (cid === 'W' || cid === 'S') {
      var lst = (cid === 'W' ? E.S.writing : E.S.speaking).slice(-3), nAi = lst.filter(function (r) { return r.src === 'ai'; }).length;
      note = !c.measured ? 'pas encore mesuré' : (nAi === lst.length ? 'corrigé par Claude' : (nAi ? 'Claude + auto-évaluation' : 'auto-évaluation'));
    }
    return h('div', { class: 'comp' },
      h('div', { class: 'row between' }, h('span', null, C.components[cid].name), h('b', { class: 'num' }, Math.round(c.scale))),
      h('div', { class: 'cbar' },
        h('i', { class: 'tick', style: { left: pos(180) + '%' } }), h('i', { class: 'tick', style: { left: pos(193) + '%' } }), h('i', { class: 'tick', style: { left: pos(200) + '%' } }),
        h('i', { class: 'fill', style: { width: pos(c.scale) + '%' } })),
      note ? h('div', { class: 'mut small' }, note) : null);
  }
  function sparkline(hist) {
    if (hist.length < 2) return h('p', { class: 'mut small' }, 'La courbe apparaît après deux jours de données.');
    var pts = hist.slice(-40), min = Math.min.apply(null, pts.map(function (p) { return p.o; })) - 3, max = Math.max.apply(null, pts.map(function (p) { return p.o; })) + 3;
    var W = 300, H = 70;
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + (i / (pts.length - 1) * W).toFixed(1) + ' ' + (H - (p.o - min) / (max - min) * H).toFixed(1); }).join(' ');
    var y180 = H - (180 - min) / (max - min) * H;
    return h('div', { html: '<svg viewBox="0 0 ' + W + ' ' + H + '" class="spark" preserveAspectRatio="none"><line x1="0" x2="' + W + '" y1="' + y180 + '" y2="' + y180 + '" class="l180"/><path d="' + d + '" /></svg>' });
  }
  function heatmap() {
    var S = E.S, start = U.weekKey(U.addDays(U.today(), -63)), grid = h('div', { class: 'heat' });
    for (var i = 0; i < 70; i++) {
      var d = U.addDays(start, i), r = S.days[d], m = r ? r.sec / 60 : 0;
      var lv = d > U.today() ? 'f' : (m <= 0 ? '0' : (m < 5 ? '1' : (m < 10 ? '2' : (m < 15 ? '3' : '4'))));
      grid.appendChild(h('i', { class: 'hc l' + lv, title: d }));
    }
    return grid;
  }
  function Progress(main) {
    var p = E.predict(), S = E.S;
    main.appendChild(h('h1', null, 'Progrès'));
    var top = h('section', { class: 'card' });
    if (!p.enough) {
      top.appendChild(kicker('Estimation de ta note'));
      top.appendChild(h('p', { class: 'mut' }, 'Termine le test de niveau (2 séances) pour voir ta note estimée, tes chances de réussite et tes axes de progrès.'));
    } else {
      top.appendChild(kicker('Note estimée à l\'examen'));
      top.appendChild(h('div', { class: 'row between center' }, h('div', { class: 'bignum xl' }, Math.round(p.overall)), h('div', { class: 'mut right' }, '± ' + Math.round(p.sd), h('br'), 'échelle Cambridge')));
      top.appendChild(verdictChip(p));
      top.appendChild(scaleBar(p.overall, p.sd));
      top.appendChild(h('div', { class: 'probs' },
        [['C1 (180)', p.pPass], ['Grade B (193)', p.pB], ['Grade A (200)', p.pA]].map(function (x) { return h('div', { class: 'prob' }, h('b', { class: 'num' }, Math.round(x[1] * 100) + ' %'), h('span', { class: 'mut small' }, x[0])); })));
      var gap = 193 - p.overall;
      top.appendChild(h('p', { class: 'mut' }, gap > 0 ? 'Pour atteindre 193 avec une marge, il te manque environ ' + Math.round(gap) + ' points d\'échelle en moyenne. Les axes ci-dessous sont classés par gain potentiel.' : 'Tu es au-dessus de 193 dans l\'estimation. Garde la régularité et surveille Writing et Speaking, qui restent les moins fiables.'));
      top.appendChild(h('p', { class: 'mut small' }, 'Fiabilité ' + p.confLabel + ' · ' + p.nAns + ' réponses analysées · Estimation indicative : Cambridge ne publie pas de seuils exacts par session.'));
    }
    main.appendChild(top);
    if (p.enough) {
      main.appendChild(h('section', { class: 'card' }, kicker('Par épreuve (20 % chacune)'), ['R', 'U', 'W', 'L', 'S'].map(function (cid) { return compRow(cid, p.comps[cid]); }),
        h('p', { class: 'mut small' }, 'Writing et Speaking reposent sur tes 3 derniers bilans. Les bilans de Claude comptent presque tels quels, tes auto-évaluations sont corrigées à la baisse : fais-toi corriger par Claude pour un chiffre fiable.')));
      var weak = E.weak().filter(function (w) { return w.pot > 0.01; }).slice(0, 6);
      var wl = h('section', { class: 'card' }, kicker('Axes de progrès'));
      weak.forEach(function (w) {
        var sk = C.skillMap[w.id];
        wl.appendChild(h('div', { class: 'axis' },
          h('div', { class: 'grow' }, h('div', null, sk.fr), h('div', { class: 'mut small' }, w.n < 3 ? 'peu mesuré' : Math.round(w.p * 100) + ' % de réussite estimée'), bar(w.p, 'thin')),
          h('button', { type: 'button', class: 'btn sm', onclick: function () { drillSkill(w.id); } }, 'Travailler')));
      });
      main.appendChild(wl);
    }
    /* compétences */
    var skills = h('section', { class: 'card' }, kicker('Toutes les compétences'));
    Object.keys(C.areas).forEach(function (a) {
      if ('GVRL'.indexOf(a) < 0) return;
      skills.appendChild(h('div', { class: 'area' }, C.areas[a]));
      C.skills.filter(function (s) { return s.area === a; }).forEach(function (s) {
        var n = E.skillN(s.id), pe = E.pExam(s.id);
        skills.appendChild(h('div', { class: 'srow', onclick: function () { skillSheet(s); } },
          h('span', { class: 'sid' }, s.id), h('span', { class: 'grow' }, s.fr.split(' (')[0]),
          h('span', { class: 'sbarw' }, bar(n ? pe : 0, n ? '' : 'empty thin')), h('span', { class: 'sp num' }, n ? Math.round(pe * 100) : '–')));
      });
    });
    main.appendChild(skills);
    main.appendChild(h('section', { class: 'card' }, kicker('Activité (10 dernières semaines)'), heatmap(), h('div', { class: 'legend mut small' }, 'moins ', [0, 1, 2, 3, 4].map(function (l) { return h('i', { class: 'hc l' + l }); }), ' plus')));
    main.appendChild(h('section', { class: 'card' }, kicker('Évolution de la note estimée'), sparkline(S.hist)));
    main.appendChild(h('section', { class: 'card' }, kicker('Repères'), h('div', { class: 'badges' }, E.badges().map(function (b) {
      return h('div', { class: 'badge' + (b.on ? ' on' : '') }, h('b', null, b.n), h('span', { class: 'mut small' }, b.d));
    }))));
  }
  function skillSheet(s) {
    var L = C.lessons && C.lessons[s.id], n = E.skillN(s.id);
    var body = h('div', null, h('p', { class: 'mut' }, s.d), h('p', null, n ? 'Réussite estimée : ' + Math.round(E.pExam(s.id) * 100) + ' % (' + n + ' réponses)' : 'Pas encore mesuré.'));
    if (L) { body.appendChild(h('p', { class: 'mut small' }, L.rule.split('\n')[0])); }
    var dlg = sheet(s.fr, body);
    body.appendChild(h('div', { class: 'row gap' },
      L ? h('button', { type: 'button', class: 'btn', onclick: function () { dlg.remove(); lessonSheet(s.id); } }, 'Lire la leçon') : null,
      h('button', { type: 'button', class: 'btn primary', onclick: function () { dlg.remove(); drillSkill(s.id); } }, 'S\'entraîner')));
  }
  function lessonSheet(id) {
    var L = C.lessons[id], b = h('div', { class: 'lesson' });
    String(L.rule).split(/\n\n+/).forEach(function (p) { b.appendChild(h('p', null, p)); });
    if (L.ex) b.appendChild(h('div', { class: 'exbox' }, kicker('Exemples'), h('ul', null, L.ex.map(function (x) { return h('li', null, x); }))));
    if (L.traps) b.appendChild(h('div', { class: 'exbox' }, kicker('Pièges fréquents'), h('ul', null, L.traps.map(function (x) { return h('li', null, x); }))));
    if (L.tip) b.appendChild(h('p', { class: 'tip' }, h('b', null, 'Réflexe examen : '), L.tip));
    sheet(L.title, b);
  }
  V.lessonSheet = lessonSheet;
  function drillSkill(id) {
    var plan = E.buildFocus(id);
    if (!plan.units.length) { Run.toast('Pas encore d\'exercices pour ce point. Utilise l\'onglet S\'entraîner.'); return; }
    startPlan(plan);
  }
  V.drillSkill = drillSkill;

  /* ---------- S'entraîner ---------- */
  var OFFICIAL = [
    ['Reading and Use of English (numérique)', 'https://ceq.inspera.com/player/?assessmentRunId=539247015&context=exam'],
    ['Listening (numérique, vrais audios)', 'https://ceq.inspera.com/player/?assessmentRunId=539246788&context=exam'],
    ['Writing (numérique)', 'https://ceq.inspera.com/player/?assessmentRunId=539336439&context=exam'],
    ['Sample papers 1 (papier, audio, oral)', 'https://www.cambridgeenglish.org/Images/174025-advanced-2015-sample-papers-1.zip'],
    ['Sample papers 2 (papier, audio, oral)', 'https://www.cambridgeenglish.org/Images/178484-advanced-2015-sample-papers-2.zip'],
    ['Corrigé Reading and Use of English (sample 1)', 'https://www.cambridgeenglish.org/Images/697501-c1-advanced-reading-use-of-english-test-sample-1-answer-key.pdf'],
    ['Corrigé et script Listening (sample 1)', 'https://www.cambridgeenglish.org/Images/697499-c1-advanced-listening-sample-1-answer-key.pdf'],
    ['Commentaires d\'examinateurs sur l\'oral', 'https://www.cambridgeenglish.org/Images/710737-c1-advanced-examiner-comments-marta-giovanna-and-anna.pdf'],
    ['Check-list Writing du C1', 'https://www.cambridgeenglish.org/Images/286979-improve-your-english-checklist-c1.pdf'],
    ['Write & Improve (correction d\'écrit gratuite)', 'https://writeandimprove.com/']
  ];
  var REAL = [
    ['BBC Learning English : 6 Minute English', 'https://www.bbc.co.uk/learningenglish/english/features/6-minute-english'],
    ['BBC Radio 4 : podcasts (accents et rythme réels)', 'https://www.bbc.co.uk/sounds/radio4'],
    ['TED Talks avec transcription', 'https://www.ted.com/talks']
  ];
  var PARTS = ['R1', 'U2', 'U3', 'U4', 'R5', 'R6', 'R7', 'R8', 'L1', 'L2', 'L3', 'L4'];
  function Train(main) {
    main.appendChild(h('h1', null, 'S\'entraîner'));
    var ph = E.phase();
    main.appendChild(h('section', { class: 'card' }, kicker('Séances'),
      trainRow('Séance libre', '15 à 20 min, mêmes règles que la séance du jour', function () { startPlan(E.buildDaily({ salt: 1 })); }),
      trainRow('Mini-mock Use of English', 'Parties 2, 3 et 4 · 22 min · converti en note', function () { startPlan(E.buildMock('uoe')); }),
      trainRow('Mock Reading', 'Parties 1, 5, 7, 8 · ≈ 25 min', function () { startPlan(E.buildMock('reading')); }),
      trainRow('Mock Listening', 'Parties 1, 2, 3 · ≈ 20 min', function () { startPlan(E.buildMock('listening')); }),
      trainRow('Atelier d\'écriture', 'Texte noté par Claude : critères, erreurs, réécritures', function () { C.WS.pickWriting(); }),
      trainRow('Entraînement oral', 'Parties 1 à 4 avec Claude en mode vocal', function () { C.WS.pickSpeaking(); })));
    var parts = h('section', { class: 'card' }, kicker('Par partie de l\'examen'));
    PARTS.forEach(function (pid) {
      var P = C.parts[pid], tasks = (C.tasks || []).concat(C.minis || []).filter(function (t) { return E.PARTOF[t.kind] === pid; });
      var micro = (C.items || []).filter(function (x) { return x.p === pid; });
      var n = tasks.length + (micro.length ? 1 : 0);
      parts.appendChild(h('div', { class: 'trow', onclick: function () { partSheet(pid, tasks, micro); } },
        h('div', { class: 'grow' }, h('div', null, P.name.replace('Use of English', 'UoE')), h('div', { class: 'mut small' }, P.label + ' · ' + P.marks + ' points')),
        h('span', { class: 'mut small' }, n ? (tasks.length + (micro.length ? ' + série' : '')) : 'bientôt')));
    });
    main.appendChild(parts);
    var off = h('section', { class: 'card' }, kicker('Épreuves officielles Cambridge (gratuites)'),
      h('p', { class: 'mut small' }, 'À faire en conditions réelles, une fois par semaine : ce sont les seules vraies épreuves accessibles légalement, avec les vrais audios. Compte tes points puis convertis-les avec le guide de Cambridge.'),
      OFFICIAL.map(function (l) { return h('a', { class: 'link', href: l[1], target: '_blank', rel: 'noopener' }, l[0]); }));
    main.appendChild(off);
    main.appendChild(h('section', { class: 'card' }, kicker('Écoutes réelles (5 min par jour en plus)'), REAL.map(function (l) { return h('a', { class: 'link', href: l[1], target: '_blank', rel: 'noopener' }, l[0]); }),
      h('p', { class: 'mut small' }, 'Les voix de synthèse de l\'appli entraînent à la méthode, pas à l\'oreille. Pour l\'oreille, il faut des voix réelles, avec des accents variés.')));
  }
  function trainRow(t, sub, fn) {
    return h('div', { class: 'trow', onclick: fn }, h('div', { class: 'grow' }, h('div', null, t), h('div', { class: 'mut small' }, sub)), h('span', { class: 'mut', html: U.icon('arrow', 16) }));
  }
  function partSheet(pid, tasks, micro) {
    var body = h('div'), P = C.parts[pid];
    body.appendChild(h('p', { class: 'mut small' }, P.label + ' · ' + P.marks + ' points sur ' + C.components[P.comp].max + ' pour ' + C.components[P.comp].name));
    var dlg = sheet(P.name, body);
    if (micro.length) {
      body.appendChild(h('div', { class: 'trow', onclick: function () { dlg.remove(); startPlan(E.buildPartSet(pid)); } }, h('div', { class: 'grow' }, h('div', null, 'Série de 10 questions'), h('div', { class: 'mut small' }, micro.length + ' exercices disponibles')), h('span', { class: 'mut', html: U.icon('arrow', 16) })));
    }
    tasks.forEach(function (t, i) {
      var last = E.S.seen[t.id + '#0'];
      body.appendChild(h('div', { class: 'trow', onclick: function () { dlg.remove(); startPlan({ units: [{ k: 'task', id: t.id }], est: E.taskCost(t), kind: 'free', phase: E.phase() }); } },
        h('div', { class: 'grow' }, h('div', null, t.title || (P.label + ' ' + (i + 1))), h('div', { class: 'mut small' }, '≈ ' + Math.max(2, Math.round(E.taskCost(t) / 60)) + ' min' + (last ? ' · fait le ' + U.dateFr(last, { day: 'numeric', month: 'short' }) : ''))),
        h('span', { class: 'mut', html: U.icon('arrow', 16) })));
    });
    if (!micro.length && !tasks.length) body.appendChild(h('p', { class: 'mut' }, 'Pas encore de contenu pour cette partie.'));
  }

  /* ---------- Cartes ---------- */
  function Cards(main) {
    var S = E.S, due = E.dueKeys('c').filter(function (k) { return C.cardById[k.slice(2)]; }), all = C.cards || [], seen = all.filter(function (c) { return S.srs['c:' + c.id]; });
    main.appendChild(h('h1', null, 'Cartes'));
    var hero = h('section', { class: 'card main' }, kicker('Révision espacée'), h('div', { class: 'row between center' },
      h('div', null, h('div', { class: 'bignum' }, due.length), h('div', { class: 'mut' }, 'à revoir aujourd\'hui')),
      h('div', { class: 'right' }, h('div', { class: 'bignum sm' }, seen.length + ' / ' + all.length), h('div', { class: 'mut small' }, 'cartes vues'))));
    var queue = due.slice(0, 15).map(function (k) { return k.slice(2); });
    if (queue.length < 8) queue = queue.concat(E.newCards(8 - queue.length));
    hero.appendChild(h('button', { type: 'button', class: 'btn primary block', onclick: function () { startPlan({ units: queue.map(function (id) { return { k: 'card', id: id }; }), est: queue.length * 10, kind: 'free', phase: E.phase() }); }, disabled: !queue.length }, queue.length ? 'Réviser ' + queue.length + ' cartes' : 'Rien à réviser'));
    main.appendChild(hero);
    var tags = {}; all.forEach(function (c) { var t = c.tag || 'autre'; tags[t] = tags[t] || { n: 0, seen: 0 }; tags[t].n++; if (S.srs['c:' + c.id]) tags[t].seen++; });
    var deck = h('section', { class: 'card' }, kicker('Paquets'));
    Object.keys(tags).forEach(function (t) { deck.appendChild(h('div', { class: 'row between line' }, h('span', null, t), h('span', { class: 'mut' }, tags[t].seen + ' / ' + tags[t].n))); });
    main.appendChild(deck);
    var list = h('section', { class: 'card' }, kicker('Parcourir'));
    var q = h('input', { type: 'search', class: 'gapin wide', placeholder: 'Chercher un mot ou une expression', autocapitalize: 'off', autocomplete: 'off' });
    var out = h('div');
    function paint() {
      U.clear(out); var s = q.value.trim().toLowerCase(), n = 0;
      all.forEach(function (c) {
        if (n >= 40) return;
        if (s && (c.back + ' ' + c.front + ' ' + (c.fr || '')).toLowerCase().indexOf(s) < 0) return;
        n++;
        out.appendChild(h('div', { class: 'brow' }, h('b', null, c.back), h('span', { class: 'mut small' }, c.fr || c.front.replace('____', '…'))));
      });
      if (!n) out.appendChild(h('p', { class: 'mut small' }, 'Aucun résultat.'));
    }
    q.addEventListener('input', paint); paint();
    list.appendChild(q); list.appendChild(out); main.appendChild(list);
  }

  /* ---------- Réglages ---------- */
  function Settings(main) {
    var S = E.S;
    main.appendChild(h('h1', null, 'Réglages'));
    var date = h('input', { type: 'date', class: 'gapin', value: S.settings.examDate, onchange: function (e) { if (e.target.value) { S.settings.examDate = e.target.value; E.save(); } } });
    var name = h('input', { type: 'text', class: 'gapin', value: S.settings.name || '', onchange: function (e) { S.settings.name = e.target.value.trim(); E.save(); } });
    var goal = h('select', { class: 'sel', onchange: function (e) { S.settings.goalMin = parseInt(e.target.value, 10); E.save(); } }, [15, 17, 20, 25].map(function (m) { return h('option', { value: m, selected: m === S.settings.goalMin }, m + ' minutes'); }));
    var rem = h('input', { type: 'time', class: 'gapin', value: S.settings.remind, onchange: function (e) { S.settings.remind = e.target.value || '18:30'; E.save(); } });
    var ncards = h('select', { class: 'sel', onchange: function (e) { S.settings.newCards = parseInt(e.target.value, 10); E.save(); } }, [2, 4, 6, 8].map(function (m) { return h('option', { value: m, selected: m === S.settings.newCards }, m + ' par jour'); }));
    main.appendChild(h('section', { class: 'card form' },
      field('Prénom', name), field('Date de l\'examen', date), field('Durée visée par séance', goal), field('Nouvelles cartes', ncards), field('Heure du rappel', rem)));
    var ics = h('section', { class: 'card' }, kicker('Rappel quotidien'),
      h('p', { class: 'mut' }, 'Crée un événement quotidien dans le calendrier du téléphone, avec alarme, jusqu\'au jour de l\'examen. Sur iPhone : ouvre le fichier, puis « Ajouter tout ».'),
      h('button', { type: 'button', class: 'btn', onclick: function () { downloadIcs(); } }, 'Ajouter le rappel au calendrier'));
    main.appendChild(ics);
    var backup = h('section', { class: 'card' }, kicker('Sauvegarde'),
      h('p', { class: 'mut' }, 'Tes données restent sur ce téléphone. Fais une sauvegarde de temps en temps, et colle-la ici si tu changes d\'appareil.'),
      h('div', { class: 'row gap' },
        h('button', { type: 'button', class: 'btn', onclick: function () { showBackup(); } }, 'Exporter'),
        h('button', { type: 'button', class: 'btn', onclick: function () { showRestore(); } }, 'Restaurer')));
    main.appendChild(backup);
    main.appendChild(h('section', { class: 'card' }, kicker('Installer sur le téléphone'),
      h('p', { class: 'mut' }, h('b', null, 'iPhone : '), 'ouvre cette page dans Safari, touche le bouton Partager, puis « Sur l\'écran d\'accueil ». Sans cette étape, Safari peut effacer tes données.'),
      h('p', { class: 'mut' }, h('b', null, 'Android : '), 'dans Chrome, menu ⋮ puis « Installer l\'application ».')));
    var flags = S.flags.length;
    main.appendChild(h('section', { class: 'card' }, kicker('À propos'),
      h('p', { class: 'mut' }, 'C1 Advanced Coach · version ' + (C.meta ? C.meta.version : '0') + ' · ' + (C.items || []).length + ' exercices, ' + (C.tasks || []).length + ' tâches, ' + (C.cards || []).length + ' cartes.'),
      h('p', { class: 'mut small' }, flags ? flags + ' exercice(s) signalé(s), mis de côté.' : 'Aucun exercice signalé.'),
      h('button', { type: 'button', class: 'btn danger sm', onclick: confirmReset }, 'Tout effacer')));
  }
  function field(l, el) { return h('label', { class: 'field' }, h('span', null, l), el); }
  function downloadIcs() {
    var txt = E.ics();
    try {
      var blob = new Blob([txt], { type: 'text/calendar;charset=utf-8' }), url = URL.createObjectURL(blob);
      var a = h('a', { href: url, download: 'c1-coach-rappel.ics' }); document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
      Run.toast('Fichier de rappel prêt.');
    } catch (e) { }
    var ta = h('textarea', { class: 'gapin wide mono', rows: 8, readonly: true }, txt);
    sheet('Rappel quotidien', h('div', null, h('p', { class: 'mut small' }, 'Si rien ne s\'est ouvert, copie ce texte dans un fichier « rappel.ics » puis ouvre-le.'), ta));
  }
  function showBackup() {
    var txt = E.exportText(), ta = h('textarea', { class: 'gapin wide mono', rows: 10, readonly: true }, txt);
    var body = h('div', null, h('p', { class: 'mut small' }, 'Copie tout ce texte et garde-le dans tes notes ou envoie-le toi par message.'), ta,
      h('button', { type: 'button', class: 'btn primary block', onclick: function () { ta.select(); try { navigator.clipboard.writeText(txt).then(function () { Run.toast('Copié.'); }, function () { document.execCommand('copy'); }); } catch (e) { try { document.execCommand('copy'); } catch (e2) { } } } }, 'Copier'));
    sheet('Sauvegarde', body);
  }
  function showRestore() {
    var ta = h('textarea', { class: 'gapin wide mono', rows: 8, placeholder: 'Colle ici la sauvegarde' }), msg = h('p', { class: 'mut small' });
    var body = h('div', null, ta, msg, h('button', { type: 'button', class: 'btn primary block', onclick: function () { try { E.importText(ta.value.trim()); E.load(); Run.toast('Sauvegarde restaurée.'); V.refresh(); document.querySelector('.modal').remove(); } catch (e) { msg.textContent = 'Texte non reconnu.'; } } }, 'Restaurer'));
    sheet('Restaurer', body);
  }
  function confirmReset() {
    var dlg = sheet('Tout effacer ?', h('div', null, h('p', { class: 'mut' }, 'Progression, série et estimations seront supprimées de cet appareil. Sans sauvegarde, c\'est définitif.'),
      h('div', { class: 'row gap' }, h('button', { class: 'btn', type: 'button', onclick: function () { dlg.remove(); } }, 'Annuler'), h('button', { class: 'btn danger', type: 'button', onclick: function () { E.reset(); dlg.remove(); V.go('today'); } }, 'Effacer'))));
  }

  /* ---------- Bienvenue (première ouverture) ---------- */
  V.welcome = function () {
    var S = E.S; if (S.welcomed) return;
    var body = h('div', { class: 'lesson' },
      h('p', null, 'Voici ton entraînement au C1 Advanced. Le principe tient en quatre points :'),
      h('ul', null,
        h('li', null, 'Une séance de 15 à 20 minutes par jour, sur téléphone.'),
        h('li', null, 'Chaque faute déclenche un rappel de règle, puis un exercice jumeau pour vérifier que c\'est compris.'),
        h('li', null, 'L\'appli estime ta note avec une marge d\'erreur et te dit où gagner des points.'),
        h('li', null, 'Le compte à rebours part du 15 février. La série ne se rattrape pas, alors on ne saute pas un jour.')),
      h('p', { class: 'mut small' }, 'D\'abord, un test de niveau en deux étapes.'),
      h('button', { type: 'button', class: 'btn primary block', onclick: function () { S.welcomed = true; E.save(); d.remove(); } }, 'C\'est parti'));
    var d = sheet('Bienvenue', body);
  };
})();
