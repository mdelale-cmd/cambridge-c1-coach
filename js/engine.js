/* C1 Coach — moteur : état, maîtrise par compétence, répétition espacée, séances, prédiction de note */
(function () {
  'use strict';
  var C = window.C1;
  var E = (C.E = {});
  var KEY = 'c1coach.v1';
  var DELTA = 0.3;           /* calage : theta = 0 correspond à environ 58-60 % des points = note 180 */
  var IVL = [1, 2, 4, 7, 12, 20, 30];
  var EXAM_DEFAULT = '2027-02-15';
  var pad = function (n) { return n < 10 ? '0' + n : '' + n; };

  /* ---------- Index du contenu ---------- */
  E.index = function () {
    C.skillMap = {}; C.skills.forEach(function (s) { C.skillMap[s.id] = s; });
    C.itemById = {}; (C.items || []).forEach(function (x) { C.itemById[x.id] = x; });
    C.cardById = {}; (C.cards || []).forEach(function (x) { C.cardById[x.id] = x; });
    C.taskById = {}; (C.tasks || []).concat(C.minis || []).forEach(function (x) { C.taskById[x.id] = x; });
    C.writeById = {}; ((C.writing && C.writing.prompts) || []).forEach(function (x) { C.writeById[x.id] = x; });
    C.itemsBySkill = {};
    (C.items || []).forEach(function (x) { (C.itemsBySkill[x.s] = C.itemsBySkill[x.s] || []).push(x); });
  };

  /* ---------- État ---------- */
  E.def = function () {
    return {
      v: 1, created: U.today(),
      settings: { examDate: EXAM_DEFAULT, goalMin: 17, name: 'Charles', remind: '18:30', newCards: 4 },
      skills: {}, srs: {}, seen: {}, days: {}, sessions: [], mocks: [], writing: [], speaking: [],
      diag: { done: false, stage: 0 }, hist: [], flags: [], xp: 0, lastKind: {}, cardsDone: 0, best: 0, alt: {}, welcomed: false, pending: null
    };
  };
  E.load = function () {
    var raw = U.store.get(KEY), s = null;
    if (raw) { try { s = JSON.parse(raw); } catch (e) { s = null; } }
    if (!s || !s.v) s = E.def();
    var d = E.def();
    Object.keys(d).forEach(function (k) { if (s[k] == null) s[k] = d[k]; });
    Object.keys(d.settings).forEach(function (k) { if (s.settings[k] == null) s.settings[k] = d.settings[k]; });
    E.S = s;
    return s;
  };
  E.save = function () { try { U.store.set(KEY, JSON.stringify(E.S)); } catch (e) { } };
  E.reset = function () { U.store.del(KEY); E.S = E.def(); E.save(); };
  E.exportText = function () { return JSON.stringify({ app: 'c1coach', exported: new Date().toISOString(), state: E.S }); };
  E.importText = function (txt) {
    var o = JSON.parse(txt);
    var st = o && o.state ? o.state : o;
    if (!st || !st.v || !st.skills) throw new Error('Sauvegarde non reconnue');
    E.S = st; E.save(); return true;
  };

  /* ---------- Calendrier ---------- */
  E.daysLeft = function () { return U.daysBetween(U.today(), E.S.settings.examDate); };
  E.phase = function () {
    var left = E.daysLeft();
    if (left < 0) return 'over';
    if (left === 0) return 'dday';
    if (!E.S.diag.done) return 'diag';
    if (left >= 40) return 'found';
    if (left >= 15) return 'intens';
    return 'sharp';
  };
  E.PHASE = { diag: 'Diagnostic', found: 'Fondations', intens: 'Intensif', sharp: 'Affûtage', dday: 'Jour J', over: 'Terminé' };

  /* ---------- Modèle de maîtrise ---------- */
  function pItem(th, d, c) { return c + (1 - c) * U.sig(th - (d - 3) * 0.7 + DELTA); }
  E.pItem = pItem;
  E.areaOf = function (id) { return C.skillMap[id] ? C.skillMap[id].area : 'G'; };
  E.areaMean = function (area) {
    var sum = 0, n = 0;
    C.skills.forEach(function (s) {
      if (s.area !== area) return;
      var r = E.S.skills[s.id];
      if (r && r.n > 0) { sum += r.th; n++; }
    });
    return n ? sum / n : -0.35;
  };
  E.rec = function (id) {
    var r = E.S.skills[id];
    if (!r) r = E.S.skills[id] = { th: E.areaMean(E.areaOf(id)), n: 0, ok: 0, last: null, hist: [] };
    return r;
  };
  E.theta = function (id) {
    var r = E.S.skills[id], am = E.areaMean(E.areaOf(id));
    if (!r || !r.n) return am;
    return (r.n * r.th + 2 * am) / (r.n + 2);
  };
  E.skillN = function (id) { var r = E.S.skills[id]; return r ? r.n : 0; };
  E.skillSD = function (id) { return 1.15 / Math.sqrt(E.skillN(id) + 1); };
  E.pExam = function (id) { return pItem(E.theta(id), 3, 0.1); };

  E.observe = function (skill, d, c, ok, w) {
    if (!C.skillMap[skill]) return;
    var r = E.rec(skill);
    var p = pItem(r.th, d || 3, c || 0.1);
    var K = (0.55 / (1 + 0.25 * r.n) + 0.10) * (w == null ? 1 : w);
    r.th = U.clamp(r.th + K * ((ok ? 1 : 0) - p), -3, 3);
    r.n += 1; if (ok) r.ok += 1; r.last = U.today();
    r.hist.push(ok ? 1 : 0); if (r.hist.length > 30) r.hist.shift();
  };

  /* ---------- Répétition espacée ---------- */
  function capIvl(days) {
    var left = E.daysLeft();
    if (left > 0) days = Math.min(days, Math.max(1, Math.floor(left / 2)));
    return Math.max(1, days);
  }
  E.srsGet = function (key) { return E.S.srs[key] || null; };
  E.srsFail = function (key) {
    var e = E.S.srs[key] || { st: 0, n: 0, lapses: 0 };
    e.st = 0; e.lapses = (e.lapses || 0) + 1; e.n = (e.n || 0) + 1;
    e.due = U.addDays(U.today(), 1); e.last = U.today();
    E.S.srs[key] = e;
  };
  E.srsPass = function (key, bonus) {
    var e = E.S.srs[key]; if (!e) return;
    e.st = e.st + 1 + (bonus || 0); e.n = (e.n || 0) + 1; e.last = U.today();
    if (key.charAt(0) === 'q' && e.st >= 4) { delete E.S.srs[key]; return; }
    e.due = U.addDays(U.today(), capIvl(IVL[Math.min(e.st, IVL.length - 1)]));
  };
  E.dueKeys = function (prefix) {
    var t = U.today(), out = [];
    Object.keys(E.S.srs).forEach(function (k) {
      if (k.charAt(0) !== prefix) return;
      if (E.S.srs[k].due <= t) out.push(k);
    });
    out.sort(function (a, b) { return E.S.srs[a].due < E.S.srs[b].due ? -1 : 1; });
    return out;
  };
  /* rating : 0 raté, 1 difficile, 2 bien, 3 facile */
  E.rateCard = function (id, rating) {
    var key = 'c:' + id, e = E.S.srs[key];
    if (!e) e = E.S.srs[key] = { st: 0, n: 0, lapses: 0 };
    e.n = (e.n || 0) + 1; e.last = U.today();
    if (rating === 0) { e.st = 0; e.lapses = (e.lapses || 0) + 1; e.due = U.addDays(U.today(), 1); }
    else if (rating === 1) { e.st = Math.max(0, e.st); e.due = U.addDays(U.today(), capIvl(Math.max(1, IVL[Math.max(0, e.st - 1)]))); }
    else { e.st = e.st + (rating === 3 ? 2 : 1); e.due = U.addDays(U.today(), capIvl(IVL[Math.min(e.st, IVL.length - 1)])); }
    E.S.cardsDone = (E.S.cardsDone || 0) + 1;
    var c = C.cardById[id];
    if (c && c.s) E.observe(c.s, 3, 0.1, rating >= 2, 0.25);
    var xp = rating >= 2 ? 3 : (rating === 1 ? 1 : 0);
    E.addXP(xp);
    E.dayRec().cards = (E.dayRec().cards || 0) + 1;
    E.save();
    return xp;
  };
  E.newCards = function (n) {
    var out = [];
    (C.cards || []).forEach(function (c) { if (out.length < n && !E.S.srs['c:' + c.id]) out.push(c.id); });
    return out;
  };

  /* ---------- Enregistrement d'une réponse ---------- */
  E.dayRec = function (d) {
    d = d || U.today();
    var r = E.S.days[d];
    if (!r) r = E.S.days[d] = { sec: 0, ans: 0, ok: 0, xp: 0, done: false, cards: 0, kinds: {} };
    return r;
  };
  E.addXP = function (n) { E.S.xp += n; E.dayRec().xp += n; };
  /* q : {key, s, d, c, type} ; ctx : {retry, twin} */
  E.record = function (q, ok, ctx) {
    ctx = ctx || {};
    var w = ctx.twin ? 0.8 : 1;
    E.observe(q.s, q.d || 3, q.c != null ? q.c : (q.type === 'mcq' ? 0.25 : 0.03), ok, w);
    var day = E.dayRec(); day.ans++; if (ok) day.ok++;
    E.S.seen[q.key] = U.today();
    var sk = 'q:' + q.key;
    if (q.key.indexOf('#') < 0) {
      if (!ok) E.srsFail(sk);
      else if (E.S.srs[sk] && (ctx.retry)) E.srsPass(sk);
    }
    var xp = ok ? (ctx.twin ? 6 : 10) : 0;
    E.addXP(xp);
    return xp;
  };
  E.addSeconds = function (sec) { var r = E.dayRec(); r.sec += Math.round(sec); };
  E.markKind = function (kind) { E.S.lastKind[kind] = U.today(); var r = E.dayRec(); r.kinds[kind] = (r.kinds[kind] || 0) + 1; };

  E.finishSession = function (meta) {
    var r = E.dayRec();
    var goalSec = E.S.settings.goalMin * 60;
    if (meta.complete || r.sec >= goalSec * 0.6) r.done = true;
    E.S.sessions.push({ d: U.today(), kind: meta.kind, sec: meta.sec, ans: meta.ans, ok: meta.ok, xp: meta.xp });
    if (E.S.sessions.length > 400) E.S.sessions.shift();
    if (meta.complete) E.addXP(25);
    E.snapshot();
    E.save();
  };
  E.snapshot = function () {
    var p = E.predict();
    if (!p.enough) return;
    var t = U.today(), h = E.S.hist;
    var row = { d: t, o: Math.round(p.overall * 10) / 10, p: Math.round(p.pPass * 100) };
    if (h.length && h[h.length - 1].d === t) h[h.length - 1] = row; else h.push(row);
    if (h.length > 120) h.shift();
  };

  /* ---------- Série (streak) ---------- */
  E.streak = function () {
    var S = E.S, today = U.today();
    function done(d) { return S.days[d] && S.days[d].done; }
    var cur = 0, d = done(today) ? today : U.addDays(today, -1), frozen = [], guard = 0;
    while (guard++ < 400) {
      if (done(d)) { cur++; d = U.addDays(d, -1); continue; }
      var prev = U.addDays(d, -1);
      var recent = frozen.some(function (f) { return Math.abs(U.daysBetween(f, d)) < 7; });
      if (cur > 0 && done(prev) && !recent) { frozen.push(d); d = prev; continue; }
      break;
    }
    if (cur > (S.best || 0)) S.best = cur;
    return { cur: cur, best: S.best || 0, todayDone: !!done(today), jokers: frozen.length };
  };

  /* ---------- Prédiction de note ---------- */
  function scaleFromRaw(cid, raw) {
    var a = C.components[cid].anchors;
    raw = U.clamp(raw, 0, C.components[cid].max);
    for (var i = 1; i < a.length; i++) {
      if (raw <= a[i][0]) {
        var x0 = a[i - 1][0], y0 = a[i - 1][1], x1 = a[i][0], y1 = a[i][1];
        return y0 + (y1 - y0) * (raw - x0) / (x1 - x0);
      }
    }
    return a[a.length - 1][1];
  }
  E.scaleFromRaw = scaleFromRaw;
  function slopeAt(cid, raw) { return Math.max(0.6, scaleFromRaw(cid, raw + 0.5) - scaleFromRaw(cid, raw - 0.5)); }
  function normW(P) { var s = 0, k, o = []; for (k in P.w) s += P.w[k]; for (k in P.w) o.push([k, P.w[k] / s]); return o; }
  function lastBand(list, crit) {
    var rows = list.slice(-3), sum = 0, n = 0;
    rows.forEach(function (r) {
      var shift = r.src === 'self' ? -0.4 : (r.src === 'ai' ? -0.2 : 0);
      var vals = crit.map(function (c) { return r.b[c]; }).filter(function (v) { return v != null; });
      if (!vals.length) return;
      sum += vals.reduce(function (a, b) { return a + b; }, 0) / vals.length + shift; n++;
    });
    return n ? { band: U.clamp(sum / n, 0, 5), n: n } : null;
  }
  E.predict = function () {
    var S = E.S, comps = {}, now = U.today();
    ['R', 'U', 'L'].forEach(function (cid) {
      var max = C.components[cid].max, raw = 0, vr = 0;
      Object.keys(C.parts).forEach(function (pid) {
        var P = C.parts[pid]; if (P.comp !== cid) return;
        var acc = 0, v = 0;
        normW(P).forEach(function (kv) {
          var p = E.pExam(kv[0]); acc += kv[1] * p;
          var sd = 0.2 * E.skillSD(kv[0]); v += Math.pow(kv[1] * sd, 2);
        });
        raw += P.marks * acc; vr += P.marks * P.marks * v;
      });
      var mk = S.mocks.filter(function (m) { return m.comp === cid && U.daysBetween(m.d, now) <= 21; }).slice(-2);
      var wm = 0;
      if (mk.length) {
        var am = mk.reduce(function (a, m) { return a + m.raw; }, 0) / mk.reduce(function (a, m) { return a + m.max; }, 0);
        wm = Math.min(0.6, 0.3 * mk.length);
        raw = (1 - wm) * raw + wm * am * max; vr = vr * (1 - wm) * (1 - wm);
      }
      var sdRaw = Math.sqrt(vr);
      comps[cid] = { raw: raw, max: max, sdRaw: sdRaw, mock: mk.length };
    });
    var wr = lastBand(S.writing, ['WC', 'WA', 'WO', 'WL']);
    var sp = lastBand(S.speaking, ['SG', 'SD', 'SP', 'SI']);
    [['W', wr], ['S', sp]].forEach(function (pair) {
      var cid = pair[0], b = pair[1], max = C.components[cid].max;
      var band = b ? b.band : 3.0, n = b ? b.n : 0;
      comps[cid] = { raw: band / 5 * max, max: max, sdRaw: 0.9 / Math.sqrt(1 + n) / 5 * max, measured: n > 0 };
    });
    var sum = 0, vsum = 0;
    Object.keys(comps).forEach(function (cid) {
      var c = comps[cid];
      c.scale = scaleFromRaw(cid, c.raw);
      var sl = slopeAt(cid, c.raw);
      c.sd = Math.sqrt(Math.pow(sl * c.sdRaw, 2) + 16);
      c.acc = c.raw / c.max;
      sum += c.scale; vsum += c.sd * c.sd;
    });
    var overall = sum / 5, sd = Math.sqrt(vsum / 25 + 6.25);
    var auto = C.skills.filter(function (s) { return 'GVRL'.indexOf(s.area) >= 0; });
    var covered = auto.filter(function (s) { return E.skillN(s.id) >= 3; }).length;
    var nAns = 0; Object.keys(S.skills).forEach(function (k) { nAns += S.skills[k].n; });
    var pPass = U.cdf((overall - 179.5) / sd), pB = U.cdf((overall - 192.5) / sd), pA = U.cdf((overall - 199.5) / sd);
    var level = pPass >= 0.85 ? 'green' : (pPass >= 0.35 ? 'amber' : 'red');
    var verdict = { green: 'Réussite quasi certaine', amber: 'Jouable, pas encore sécurisé', red: 'Hors course à ce rythme' }[level];
    var conf = covered / auto.length;
    return {
      enough: S.diag.done || nAns >= 20, comps: comps, overall: overall, sd: sd, pPass: pPass, pB: pB, pA: pA,
      level: level, verdict: verdict, coverage: conf, covered: covered, total: auto.length, nAns: nAns,
      confLabel: nAns < 40 ? 'faible' : (conf < 0.6 ? 'moyenne' : 'bonne')
    };
  };

  /* Axes de progrès : gain potentiel en points sur 100 */
  E.weak = function () {
    var out = [];
    C.skills.forEach(function (s) {
      var pts = 0;
      if ('GVRL'.indexOf(s.area) >= 0) {
        Object.keys(C.parts).forEach(function (pid) {
          var P = C.parts[pid], w = 0, tot = 0, k;
          for (k in P.w) tot += P.w[k];
          if (P.w[s.id] != null) w = P.w[s.id] / tot;
          pts += w * (P.marks / C.components[P.comp].max) * 20;
        });
        var p = E.pExam(s.id);
        out.push({ id: s.id, p: p, n: E.skillN(s.id), pts: pts, pot: pts * Math.max(0, 0.88 - p), sd: E.skillSD(s.id) });
      }
    });
    out.sort(function (a, b) { return b.pot - a.pot; });
    return out;
  };

  /* ---------- Construction des séances ---------- */
  function microCost(x) { return { mcq: 22, gap: 28, wf: 32, kwt: 65 }[x.t] || 30; }
  var MARKS = { cloze1: 1, cloze2: 1, wordform: 1, read5: 2, rmini: 1, read6: 2, read7: 2, read8: 1, lmini: 1, list1: 1, list2: 1, list3: 1, list4: 1 };
  var PARTOF = { cloze1: 'R1', cloze2: 'U2', wordform: 'U3', read5: 'R5', rmini: 'R5', read6: 'R6', read7: 'R7', read8: 'R8', list1: 'L1', lmini: 'L1', list2: 'L2', list3: 'L3', list4: 'L4' };
  E.PARTOF = PARTOF;
  E.taskQs = function (t) {
    var out = [], mk = MARKS[t.kind] || 1;
    if (t.gaps) {
      t.gaps.forEach(function (g, gi) {
        out.push({ key: t.id + '#' + gi, s: g.s || (t.kind === 'wordform' ? 'V05' : (t.kind === 'cloze1' ? 'V01' : (t.kind === 'list2' ? 'L02' : 'G14'))), d: g.d || t.d || 3, type: t.kind === 'cloze1' ? 'mcq' : 'gap', marks: mk });
      });
    }
    if (t.ext) {
      var n = 0;
      t.ext.forEach(function (x) { x.qs.forEach(function (q) { out.push({ key: t.id + '#' + (n++), s: q.s || 'L01', d: q.d || t.d || 3, type: 'mcq', marks: mk }); }); });
    }
    if (t.qs) {
      t.qs.forEach(function (q, qi) {
        var def = { list1: 'L01', lmini: 'L01', list3: 'L03', read6: 'R61', read8: 'R81' }[t.kind];
        out.push({ key: t.id + '#' + qi, s: q.s || def || 'R51', d: q.d || t.d || 3, type: t.kind === 'read8' ? 'match' : 'mcq', c: t.kind === 'read8' ? 0.2 : undefined, marks: mk });
      });
    }
    if (t.paras && t.ans) {
      t.ans.forEach(function (a, ai) { out.push({ key: t.id + '#' + ai, s: (t.sk && t.sk[ai]) || (ai % 2 ? 'R72' : 'R71'), d: t.d || 3, type: 'match', c: 0.14, marks: mk }); });
    }
    if (t.tasks) {
      var k = 0;
      t.tasks.forEach(function (tk) { tk.ans.forEach(function () { out.push({ key: t.id + '#' + (k++), s: 'L04', d: t.d || 3, type: 'match', c: 0.15, marks: mk }); }); });
    }
    return out;
  };
  E.taskCost = function (t) {
    var n = E.taskQs(t).length, words = 0;
    if (t.text) words += U.words(t.text);
    if (t.texts) t.texts.forEach(function (x) { words += U.words(x); });
    if (t.sections) t.sections.forEach(function (x) { words += U.words(x.text); });
    if (t.paras) t.paras.forEach(function (x) { words += U.words(x); });
    var sec = words / 3.2 + n * 22;
    if (t.lines || t.ext || t.speakers) {
      var w2 = 0;
      (t.lines || []).forEach(function (l) { w2 += U.words(l[1]); });
      (t.ext || []).forEach(function (x) { (x.lines || []).forEach(function (l) { w2 += U.words(l[1]); }); });
      (t.speakers || []).forEach(function (x) { (x.lines || []).forEach(function (l) { w2 += U.words(l[1]); }); });
      sec = w2 / 2.4 * 2 + n * 12;
    }
    return Math.round(sec);
  };

  function taskKindsAvailable() {
    var m = {};
    (C.tasks || []).concat(C.minis || []).forEach(function (t) { (m[t.kind] = m[t.kind] || []).push(t); });
    return m;
  }
  /* Choix d'une tâche de lecture/écoute pour la séance : rotation par ancienneté */
  E.pickPassage = function (rand, maxSec, allowed) {
    var kinds = taskKindsAvailable(), best = null, bestScore = -1;
    Object.keys(kinds).forEach(function (k) {
      if (allowed && allowed.indexOf(k) < 0) return;
      var list = kinds[k].filter(function (t) { return E.taskCost(t) <= maxSec; });
      if (!list.length) return;
      var last = E.S.lastKind[k], age = last ? U.daysBetween(last, U.today()) : 30;
      var pot = 0;
      list.slice(0, 1).forEach(function (t) {
        E.taskQs(t).forEach(function (q) { var w = E.weakMap[q.s]; if (w) pot = Math.max(pot, w.pot); });
      });
      var score = age + pot * 6 + rand() * 1.5;
      if (score > bestScore) { bestScore = score; best = k; }
    });
    if (!best) return null;
    var cand = kinds[best].filter(function (t) { return E.taskCost(t) <= maxSec; });
    cand.sort(function (a, b) {
      var sa = E.S.seen[a.id + '#0'] || '0', sb = E.S.seen[b.id + '#0'] || '0';
      return sa < sb ? -1 : (sa > sb ? 1 : (rand() < 0.5 ? -1 : 1));
    });
    return cand[0];
  };

  E.refreshWeak = function () {
    E.weakMap = {}; E.weak().forEach(function (w) { E.weakMap[w.id] = w; });
  };

  function dTarget(id) { var b = E.theta(id) - 0.55; return U.clamp(3 + b / 0.7, 1, 5); }
  function pickMicro(skill, n, rand, usedIds) {
    var list = (C.itemsBySkill[skill] || []).filter(function (x) { return !usedIds[x.id] && !E.S.flags.some(function (f) { return f.id === x.id; }); });
    var dt = dTarget(skill);
    list.sort(function (a, b) {
      var ua = E.S.seen[a.id] ? 1 : 0, ub = E.S.seen[b.id] ? 1 : 0;
      if (ua !== ub) return ua - ub;
      if (ua === 1) { var la = E.S.seen[a.id], lb = E.S.seen[b.id]; if (la !== lb) return la < lb ? -1 : 1; }
      return Math.abs(a.d - dt) + rand() * 0.8 - (Math.abs(b.d - dt) + rand() * 0.8);
    });
    return list.slice(0, n);
  }

  E.focusSkills = function (rand, k) {
    E.refreshWeak();
    var cand = E.weak().filter(function (w) { return (C.itemsBySkill[w.id] || []).length > 0; }).map(function (w) {
      var rec = E.S.skills[w.id], stale = rec && rec.last ? Math.min(1, U.daysBetween(rec.last, U.today()) / 8) : 1;
      var unc = w.n < 3 ? 1 : 0;
      return { id: w.id, wt: w.pot * 4 + stale * 0.8 + unc * 1.2 + 0.2 };
    });
    var out = [];
    while (out.length < k && cand.length) {
      var tot = cand.reduce(function (a, c) { return a + c.wt; }, 0), r = rand() * tot, i = 0;
      for (; i < cand.length - 1; i++) { r -= cand[i].wt; if (r <= 0) break; }
      out.push(cand[i].id); cand.splice(i, 1);
    }
    return out;
  };

  /* Séance du jour */
  E.buildDaily = function (opts) {
    opts = opts || {};
    var S = E.S, today = U.today();
    var rand = U.rng(today + ':' + S.sessions.length + ':' + (opts.salt || 0));
    var goal = S.settings.goalMin * 60, budget = goal * 0.82, t = 0, units = [], used = {};
    E.refreshWeak();
    var phase = E.phase();
    /* 1. cartes à revoir + nouvelles */
    var due = E.dueKeys('c').map(function (k) { return k.slice(2); }).filter(function (id) { return C.cardById[id]; }).slice(0, 10);
    var newCap = Math.max(0, (S.settings.newCards || 4) - 0);
    var news = E.newCards(due.length >= 10 ? 0 : newCap);
    due.concat(news).forEach(function (id) { units.push({ k: 'card', id: id }); t += 10; });
    /* 2. erreurs à revoir (répétition espacée des items ratés) */
    E.dueKeys('q').slice(0, 4).forEach(function (k) {
      var id = k.slice(2), it = C.itemById[id]; if (!it) return;
      units.push({ k: 'q', id: id, retry: true }); used[id] = 1; t += microCost(it);
    });
    /* 3. passage (lecture / écoute) */
    var maxPass = Math.max(120, Math.min(budget - t - 200, phase === 'found' ? 330 : 540));
    var pass = null;
    if (!opts.noPassage) pass = E.pickPassage(rand, maxPass, opts.allowed);
    var passCost = pass ? E.taskCost(pass) : 0;
    /* 4. drill : micro-items sur les compétences à travailler */
    var remaining = budget - t - passCost;
    var focus = E.focusSkills(rand, 3);
    var drill = [], guard = 0, fi = 0;
    var pools = focus.map(function (s) { return { s: s, list: pickMicro(s, 8, rand, used) }; });
    while (remaining > 25 && guard++ < 60 && pools.some(function (p) { return p.list.length; })) {
      var p = pools[fi % pools.length]; fi++;
      var it = p.list.shift(); if (!it) continue;
      var c = microCost(it); if (c > remaining + 15) continue;
      drill.push({ k: 'q', id: it.id }); used[it.id] = 1; remaining -= c; t += c;
    }
    units = units.concat(drill);
    if (pass) { units.push({ k: 'task', id: pass.id }); t += passCost; }
    return { units: units, est: t, focus: focus, phase: phase, passage: pass ? pass.id : null, kind: 'daily' };
  };

  /* Diagnostic : étape 1 = grammaire et vocabulaire, étape 2 = lecture et écoute */
  E.buildDiag = function (stage) {
    var rand = U.rng('diag' + stage), units = [], used = {}, t = 0;
    if (stage === 1) {
      C.skills.forEach(function (s) {
        if ('GV'.indexOf(s.area) < 0) return;
        var list = pickMicro(s.id, 1, rand, used);
        list.forEach(function (it) { units.push({ k: 'q', id: it.id }); used[it.id] = 1; t += microCost(it); });
      });
    } else {
      var order = ['rmini', 'rmini', 'lmini', 'lmini', 'read7', 'list2'];
      var kinds = taskKindsAvailable(), taken = {};
      order.forEach(function (k) {
        var list = (kinds[k] || []).filter(function (x) { return !taken[x.id]; });
        if (!list.length) return;
        list.sort(function (a, b) { return a.id < b.id ? -1 : 1; });
        var tk = list[0]; taken[tk.id] = 1;
        units.push({ k: 'task', id: tk.id }); t += E.taskCost(tk);
      });
    }
    return { units: units, est: t, kind: 'diag' + stage, phase: 'diag', diag: stage };
  };

  /* Séance ciblée sur une compétence (bouton « Travailler ») */
  E.buildFocus = function (id) {
    var rand = U.rng('focus' + id + U.today() + E.S.sessions.length), used = {}, units = [], t = 0;
    pickMicro(id, 10, rand, used).forEach(function (it) { units.push({ k: 'q', id: it.id }); used[it.id] = 1; t += microCost(it); });
    var area = E.areaOf(id);
    if ('RL'.indexOf(area) >= 0 || units.length < 4) {
      var cands = (C.tasks || []).concat(C.minis || []).filter(function (tk) { return E.taskQs(tk).some(function (q) { return q.s === id; }); });
      cands.sort(function (a, b) { var sa = E.S.seen[a.id + '#0'] || '0', sb = E.S.seen[b.id + '#0'] || '0'; return sa < sb ? -1 : (sa > sb ? 1 : 0); });
      if (cands.length) { units.push({ k: 'task', id: cands[0].id }); t += E.taskCost(cands[0]); }
    }
    return { units: units, est: t, kind: 'focus', phase: E.phase(), focus: [id] };
  };
  /* Série sur une partie de l'examen (10 questions) */
  E.buildPartSet = function (pid) {
    var rand = U.rng('part' + pid + U.today() + E.S.sessions.length);
    var list = (C.items || []).filter(function (x) { return x.p === pid && !E.S.flags.some(function (f) { return f.id === x.id; }); });
    list.sort(function (a, b) {
      var ua = E.S.seen[a.id] ? 1 : 0, ub = E.S.seen[b.id] ? 1 : 0;
      if (ua !== ub) return ua - ub;
      return rand() - 0.5;
    });
    var n = pid === 'U4' ? 6 : 10, units = [], t = 0;
    list.slice(0, n).forEach(function (it) { units.push({ k: 'q', id: it.id }); t += microCost(it); });
    return { units: units, est: t, kind: 'part-' + pid, phase: E.phase() };
  };

  /* Mocks hebdomadaires */
  E.buildMock = function (which) {
    var rand = U.rng('mock' + which + U.today()), units = [], kinds = taskKindsAvailable();
    function oneOf(k) {
      var l = (kinds[k] || []).slice().sort(function (a, b) {
        var sa = E.S.seen[a.id + '#0'] || '0', sb = E.S.seen[b.id + '#0'] || '0'; return sa < sb ? -1 : (sa > sb ? 1 : 0);
      });
      return l[0];
    }
    var spec = { uoe: ['cloze2', 'wordform'], reading: ['cloze1', 'read5', 'read7', 'read8'], listening: ['list1', 'list2', 'list3'] }[which] || [];
    spec.forEach(function (k) { var t = oneOf(k); if (t) units.push({ k: 'task', id: t.id }); });
    if (which === 'uoe') {
      var ids = (C.items || []).filter(function (x) { return x.t === 'kwt'; });
      ids.sort(function (a, b) {
        var sa = E.S.seen[a.id] || '0', sb = E.S.seen[b.id] || '0'; return sa < sb ? -1 : (sa > sb ? 1 : (rand() < 0.5 ? -1 : 1));
      });
      units.push({ k: 'kwtset', ids: ids.slice(0, 6).map(function (x) { return x.id; }) });
    }
    var comp = { uoe: 'U', reading: 'R', listening: 'L' }[which];
    var est = 0; units.forEach(function (u) { est += u.k === 'task' ? E.taskCost(C.taskById[u.id]) : 6 * 65; });
    return { units: units, est: est, kind: 'mock-' + which, mock: which, comp: comp, phase: E.phase() };
  };
  E.mockAvailable = function (which) {
    var p = E.buildMock(which); return p.units.length >= (which === 'uoe' ? 2 : 2);
  };
  E.recordMock = function (comp, raw, max) { E.S.mocks.push({ d: U.today(), comp: comp, raw: raw, max: max }); if (E.S.mocks.length > 60) E.S.mocks.shift(); };

  /* Question jumelle : même compétence, jamais vue de préférence */
  E.twinFor = function (item, usedIds) {
    var list = (C.itemsBySkill[item.s] || []).filter(function (x) {
      return x.id !== item.id && !usedIds[x.id] && !E.S.flags.some(function (f) { return f.id === x.id; });
    });
    if (!list.length) return null;
    list.sort(function (a, b) {
      var sa = (E.S.seen[a.id] ? 2 : 0) + (a.sub === item.sub ? 0 : 1) + (a.t === item.t ? 0 : 0.5) + Math.abs(a.d - item.d) * 0.3;
      var sb = (E.S.seen[b.id] ? 2 : 0) + (b.sub === item.sub ? 0 : 1) + (b.t === item.t ? 0 : 0.5) + Math.abs(b.d - item.d) * 0.3;
      return sa - sb + (Math.random() - 0.5) * 0.4;
    });
    return list[0];
  };

  /* ---------- Journal d'écriture et d'oral ---------- */
  E.logWriting = function (row) {
    E.S.writing.push(row); if (E.S.writing.length > 60) E.S.writing.shift();
    var r = E.dayRec(); r.sec += row.sec || 0; r.done = true; E.addXP(40); E.snapshot(); E.save();
  };
  E.logSpeaking = function (row) {
    E.S.speaking.push(row); if (E.S.speaking.length > 60) E.S.speaking.shift();
    var r = E.dayRec(); r.sec += row.sec || 0; E.addXP(15); E.snapshot(); E.save();
  };
  /* Bilan rédigé par Claude : on enregistre les notes et on fait baisser (ou monter) les compétences citées */
  E.logReview = function (kind, row) {
    (row.ko || []).forEach(function (id) { E.observe(id, 3, 0.03, false, 0.8); });
    (row.ok || []).forEach(function (id) { E.observe(id, 3, 0.03, true, 0.4); });
    if (kind === 'W') E.logWriting(row); else E.logSpeaking(row);
  };
  E.flagItem = function (id, note) {
    if (!E.S.flags.some(function (f) { return f.id === id; })) E.S.flags.push({ id: id, note: note || '', d: U.today() });
    E.save();
  };

  /* ---------- Semaine et badges ---------- */
  E.weekStats = function () {
    var S = E.S, wk = U.weekKey(U.today()), out = { days: 0, writing: 0, speaking: 0, mocks: 0, cells: [] };
    for (var i = 0; i < 7; i++) {
      var d = U.addDays(wk, i), r = S.days[d];
      out.cells.push({ d: d, done: !!(r && r.done), today: d === U.today(), future: d > U.today() });
      if (r && r.done) out.days++;
    }
    out.writing = S.writing.filter(function (w) { return w.d >= wk; }).length;
    out.speaking = S.speaking.filter(function (w) { return w.d >= wk; }).length;
    out.mocks = S.mocks.filter(function (m) { return m.d >= wk; }).length;
    return out;
  };
  E.badges = function () {
    var S = E.S, st = E.streak(), p = E.predict();
    var best = Math.max(st.best, st.cur);
    var perfect = S.sessions.some(function (x) { return x.ans >= 10 && x.ok === x.ans; });
    var maxMock = 0; S.mocks.forEach(function (m) { maxMock = Math.max(maxMock, E.scaleFromRaw(m.comp, m.raw)); });
    return [
      { id: 'diag', n: 'Point de départ', d: 'Test de niveau terminé', on: S.diag.done },
      { id: 's3', n: '3 jours', d: 'Série de 3 jours', on: best >= 3 },
      { id: 's7', n: '7 jours', d: 'Une semaine sans trou', on: best >= 7 },
      { id: 's14', n: '14 jours', d: 'Deux semaines de suite', on: best >= 14 },
      { id: 's30', n: '30 jours', d: 'Un mois de série', on: best >= 30 },
      { id: 's60', n: '60 jours', d: 'Jusqu\'au bout', on: best >= 60 },
      { id: 'perfect', n: 'Sans faute', d: 'Séance de 10+ réponses à 100 %', on: perfect },
      { id: 'cards', n: '100 cartes', d: '100 cartes révisées', on: (S.cardsDone || 0) >= 100 },
      { id: 'w3', n: 'Plume', d: '3 textes écrits', on: S.writing.length >= 3 },
      { id: 's3x', n: 'Voix', d: '3 séances d\'oral', on: S.speaking.length >= 3 },
      { id: 'm180', n: 'Mock 180', d: 'Un mock à 180 ou plus', on: maxMock >= 180 },
      { id: 'm193', n: 'Mock 193', d: 'Un mock à 193 ou plus', on: maxMock >= 193 },
      { id: 'p85', n: 'Zone verte', d: 'Réussite estimée à 85 % ou plus', on: p.enough && p.pPass >= 0.85 }
    ];
  };

  /* ---------- Fichier de rappel quotidien (.ics) ---------- */
  E.ics = function () {
    var S = E.S, t = S.settings.remind.split(':'), start = U.today(), end = S.settings.examDate;
    function stamp(d, hh, mm) { return d.replace(/-/g, '') + 'T' + pad(hh) + pad(mm) + '00'; }
    var hh = parseInt(t[0], 10) || 18, mm = parseInt(t[1], 10) || 30;
    var endH = hh, endM = mm + S.settings.goalMin; endH += Math.floor(endM / 60); endM = endM % 60;
    var lines = [
      'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//C1 Coach//FR', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', 'UID:c1coach-daily@c1coach.local', 'DTSTAMP:' + stamp(U.today(), 0, 0) + 'Z',
      'DTSTART:' + stamp(start, hh, mm), 'DTEND:' + stamp(start, endH, endM),
      'RRULE:FREQ=DAILY;UNTIL=' + end.replace(/-/g, '') + 'T235959',
      'SUMMARY:C1 Coach : séance d\'anglais (' + S.settings.goalMin + ' min)',
      'DESCRIPTION:Ouvre C1 Coach et fais la séance du jour. La série compte.',
      'BEGIN:VALARM', 'TRIGGER:PT0M', 'ACTION:DISPLAY', 'DESCRIPTION:C1 Coach : séance du jour', 'END:VALARM',
      'BEGIN:VALARM', 'TRIGGER:PT90M', 'ACTION:DISPLAY', 'DESCRIPTION:C1 Coach : la série est en jeu', 'END:VALARM',
      'END:VEVENT', 'END:VCALENDAR'
    ];
    return lines.join('\r\n');
  };
})();
