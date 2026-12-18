/* C1 Coach — atelier d'écriture (Writing) et entraînement oral (Speaking) */
(function () {
  'use strict';
  var C = window.C1, E = C.E, h = U.h, Run = C.Run, V = C.V;
  var WS = (C.WS = {});

  var CRIT = [
    ['WC', 'Contenu', 'As-tu traité tous les points demandés, sans hors-sujet ni remplissage ?',
      ['Hors sujet ou points manquants', 'Une partie des points seulement, lecteur peu informé', 'Points traités, quelques manques ou digressions', 'Points bien traités, lecteur informé', 'Tous les points, développés et pertinents']],
    ['WA', 'Registre et conventions', 'Le ton, le niveau de formalité et la forme (essay, email, proposal, report, review) conviennent-ils au lecteur visé ?',
      ['Registre inadapté, forme ignorée', 'Registre souvent inadapté', 'Registre globalement adapté, conventions partielles', 'Registre et conventions bien tenus', 'Ton maîtrisé, conventions parfaites, lecteur convaincu']],
    ['WO', 'Organisation', 'Paragraphes clairs, idées enchaînées, connecteurs variés ?',
      ['Texte confus', 'Paragraphes mal définis, enchaînements pauvres', 'Structure claire, connecteurs de base', 'Texte bien structuré, connecteurs variés', 'Texte fluide, cohésion naturelle et variée']],
    ['WL', 'Langue', 'Vocabulaire et structures variés, peu d\'erreurs gênantes ?',
      ['Erreurs fréquentes qui gênent la lecture', 'Langue simple, erreurs répétées', 'Langue correcte, structures assez simples, erreurs occasionnelles', 'Vocabulaire et structures variés, rares erreurs', 'Langue riche et précise, erreurs très rares']]
  ];
  var SCRIT = [
    ['SG', 'Grammaire et vocabulaire', 'Variété et précision des structures et du lexique',
      ['Langue très limitée', 'Beaucoup d\'erreurs, lexique pauvre', 'Correct, structures simples', 'Varié, peu d\'erreurs', 'Riche, précis, très peu d\'erreurs']],
    ['SD', 'Construction du discours', 'Longueur, cohérence, idées développées sans hésitations excessives',
      ['Phrases isolées', 'Hésitations fréquentes, propos décousu', 'Cohérent, quelques hésitations', 'Fluide, bien enchaîné', 'Très fluide, idées développées avec logique']],
    ['SP', 'Prononciation', 'Intelligibilité, accentuation, intonation, rythme',
      ['Difficile à comprendre', 'Effort de l\'auditeur nécessaire', 'Compréhensible, accent français marqué', 'Clair, accentuation correcte', 'Naturel, intonation et rythme maîtrisés']],
    ['SI', 'Interaction', 'Réagir à l\'autre, relancer, négocier, tour de parole',
      ['Aucune interaction', 'Interaction passive', 'Réagit, peu de relances', 'Interagit bien, relance et réagit', 'Dirige et relance naturellement, très à l\'aise']]
  ];

  var LINKERS = ['however', 'nevertheless', 'nonetheless', 'moreover', 'furthermore', 'in addition', 'consequently', 'as a result', 'therefore', 'whereas', 'while', 'although', 'even though', 'despite', 'in spite of', 'on the one hand', 'on the other hand', 'by contrast', 'in contrast', 'admittedly', 'to a large extent', 'in particular', 'as far as', 'that said', 'having said that', 'for instance', 'for example', 'in conclusion', 'to sum up', 'all things considered', 'not only', 'what is more', 'otherwise', 'provided that', 'unless', 'given that', 'owing to', 'due to', 'in order to', 'so as to'];
  var SOPH = [
    [/\b(hardly|scarcely|barely)\b[^.]{0,30}\b(when|before)\b|\b(never|rarely|seldom|little|not only|no sooner|under no circumstances)\b\s+(had|have|has|did|do|does|would|could|can|is|are|was|were)\b/i, 'inversion'],
    [/\b(had|were|should)\s+(i|you|we|they|he|she|it|there)\b[^.]{0,40},/i, 'conditionnel inversé'],
    [/\bif\b[^.]{0,40}\bwould have\b|\bwould have\b[^.]{0,40}\bif\b/i, 'conditionnel passé'],
    [/\b(it is|it was)\b[^.]{0,30}\b(that|who)\b/i, 'phrase clivée'],
    [/\b(is|are|was|were|been|being)\s+\w+ed\b|\bhave been\b\s+\w+ed/i, 'passif'],
    [/\b(whose|whereby|in which|of which|to whom|by which)\b/i, 'relative élaborée'],
    [/^\s*(having|being|given|considering|provided)\b|,\s*(having|being)\s+\w+/im, 'participiale'],
    [/\b(might|may|could)\s+well\b|\bmust have\b|\bcan\'t have\b|\bshould have\b|\bneedn\'t have\b|\bought to have\b/i, 'modal perfectif'],
    [/\b(the more|the less|the better|the fewer)\b[^.]{0,40},\s*the\b/i, 'comparatif corrélé'],
    [/\b(as far as|so long as|insofar as|in so far as|to the extent that)\b/i, 'subordonnant soutenu']
  ];
  var BASIC_REP = ['good', 'bad', 'very', 'really', 'a lot', 'thing', 'things', 'important', 'nice', 'big', 'get', 'got'];

  function analyse(text, type) {
    var out = [], w = U.words(text), low = text.toLowerCase();
    var paras = text.split(/\n\s*\n/).filter(function (p) { return p.trim(); }).length;
    var formal = ['essay', 'proposal', 'report', 'review'].indexOf(type) >= 0 || type === 'letter';
    if (w < 200) out.push({ l: 'ko', t: w + ' mots : trop court. Vise 220 à 260 mots, un texte trop court perd sur le contenu et la langue.' });
    else if (w < 220) out.push({ l: 'warn', t: w + ' mots : légèrement sous 220. Ajoute une idée développée.' });
    else if (w <= 260) out.push({ l: 'ok', t: w + ' mots : dans la fourchette 220 à 260.' });
    else if (w <= 290) out.push({ l: 'warn', t: w + ' mots : un peu long. À l\'examen, le surplus est toléré mais un texte dense est plus risqué.' });
    else out.push({ l: 'ko', t: w + ' mots : trop long. Resserre, tu perds en clarté et en temps.' });
    if (paras < 3) out.push({ l: 'ko', t: 'Seulement ' + paras + ' paragraphe(s). Vise 4 à 5 : introduction, 2 ou 3 développements, conclusion.' });
    else out.push({ l: 'ok', t: paras + ' paragraphes.' });
    var lk = LINKERS.filter(function (x) { return low.indexOf(x) >= 0; });
    if (lk.length < 4) out.push({ l: 'warn', t: lk.length + ' connecteur(s) variés repérés (' + (lk.join(', ') || 'aucun') + '). Vise 6 ou plus : however, whereas, consequently, admittedly…' });
    else out.push({ l: 'ok', t: lk.length + ' connecteurs variés : ' + lk.slice(0, 8).join(', ') + '.' });
    var sf = [];
    SOPH.forEach(function (r) { if (r[0].test(text)) sf.push(r[1]); });
    if (sf.length < 3) out.push({ l: 'warn', t: 'Structures avancées repérées : ' + (sf.length ? sf.join(', ') : 'aucune') + '. Place 3 ou 4 structures C1 : inversion, conditionnel inversé, phrase clivée, passif soutenu, participiale.' });
    else out.push({ l: 'ok', t: 'Structures avancées repérées : ' + sf.join(', ') + '.' });
    if (formal) {
      var con = text.match(/\b\w+(n't|'re|'ve|'ll|'d|'m)\b/gi) || [];
      if (con.length) out.push({ l: 'warn', t: con.length + ' contraction(s) (' + con.slice(0, 3).join(', ') + '). À éviter dans un texte formel : écris les formes complètes.' });
    }
    var sentences = text.split(/[.!?]+\s+/).filter(function (s) { return s.trim().length > 2; });
    if (sentences.length > 3) {
      var lens = sentences.map(function (s) { return U.words(s); }), avg = lens.reduce(function (a, b) { return a + b; }, 0) / lens.length;
      var sd = Math.sqrt(lens.reduce(function (a, b) { return a + Math.pow(b - avg, 2); }, 0) / lens.length);
      if (sd < 4.5) out.push({ l: 'warn', t: 'Phrases de longueur très régulière (moyenne ' + Math.round(avg) + ' mots). Alterne phrases courtes et phrases complexes.' });
      else out.push({ l: 'ok', t: 'Longueur des phrases variée (moyenne ' + Math.round(avg) + ' mots).' });
    }
    var cnt = {}, stop = 'the and that with this have from they will would there their what about which when were been more also than them into your some only other could such these because while where being those'.split(' ');
    (low.match(/[a-z']{5,}/g) || []).forEach(function (x) { if (stop.indexOf(x) < 0) cnt[x] = (cnt[x] || 0) + 1; });
    var rep = Object.keys(cnt).filter(function (k) { return cnt[k] >= 4; }).sort(function (a, b) { return cnt[b] - cnt[a]; }).slice(0, 4);
    if (rep.length) out.push({ l: 'warn', t: 'Mots répétés : ' + rep.map(function (k) { return k + ' ×' + cnt[k]; }).join(', ') + '. Cherche des synonymes ou reformule.' });
    var basic = BASIC_REP.filter(function (b) { return new RegExp('\\b' + b + '\\b', 'i').test(text); });
    if (basic.length >= 3) out.push({ l: 'warn', t: 'Mots passe-partout : ' + basic.join(', ') + '. Remplace-les par un lexique plus précis (beneficial, detrimental, substantial, crucial…).' });
    if (!/^\s*(dear|hello|hi)\b/i.test(text) && (type === 'email' || type === 'letter')) out.push({ l: 'warn', t: 'Pas de salutation d\'ouverture repérée (Dear …).' });
    var first = text.split(/\s+/).slice(0, 25).join(' ');
    if (/\bnowadays\b|\bin today's world\b|\bsince the dawn of time\b/i.test(first)) out.push({ l: 'warn', t: 'Introduction trop générale (« nowadays », « in today\'s world »). Entre directement dans le sujet.' });
    return out;
  }
  WS.analyse = analyse;

  /* ---------- Atelier d'écriture ---------- */
  function overlay(cls) {
    var o = h('div', { class: 'run ' + (cls || '') }); document.body.appendChild(o); document.body.classList.add('running'); return o;
  }
  function close(o, cb) { if (o.parentNode) o.parentNode.removeChild(o); document.body.classList.remove('running'); if (cb) cb(); }

  WS.pickWriting = function () {
    var prompts = (C.writing && C.writing.prompts) || [];
    var body = h('div');
    if (!prompts.length) { body.appendChild(h('p', { class: 'mut' }, 'Aucun sujet disponible.')); return V.sheet('Atelier d\'écriture', body); }
    var done = {}; E.S.writing.forEach(function (w) { done[w.id] = (done[w.id] || 0) + 1; });
    var dlg;
    var names = { essay: 'Essay (Part 1)', letter: 'Letter', email: 'Email', proposal: 'Proposal', report: 'Report', review: 'Review' };
    body.appendChild(h('p', { class: 'mut small' }, 'Texte de 220 à 260 mots, 45 minutes. Écris sans aide, puis fais-le corriger par Claude : notes par critère, erreurs, réécritures.'));
    prompts.forEach(function (p) {
      body.appendChild(h('div', { class: 'trow', onclick: function () { dlg.remove(); WS.write(p); } },
        h('div', { class: 'grow' }, h('div', null, p.title), h('div', { class: 'mut small' }, (names[p.type] || p.type) + (done[p.id] ? ' · fait ' + done[p.id] + ' fois' : ''))),
        h('span', { class: 'mut', html: U.icon('arrow', 16) })));
    });
    dlg = V.sheet('Atelier d\'écriture', body);
  };

  WS.write = function (p) {
    var o = overlay('writer'), startedAt = Date.now(), draft = E.S.draft && E.S.draft.id === p.id ? E.S.draft.text : '';
    var ta = h('textarea', { class: 'essay', placeholder: 'Écris ici…', spellcheck: 'false', autocapitalize: 'sentences', autocorrect: 'off', rows: 14 });
    ta.value = draft;
    var wc = h('div', { class: 'wc' }), clock = h('div', { class: 'clock' }, '00:00');
    function count() {
      var n = U.words(ta.value); wc.textContent = n + ' mots';
      wc.className = 'wc ' + (n >= 220 && n <= 260 ? 'ok' : (n >= 190 && n <= 290 ? 'mid' : ''));
      E.S.draft = { id: p.id, text: ta.value }; saveSoon();
    }
    var tmr = null; function saveSoon() { clearTimeout(tmr); tmr = setTimeout(function () { E.save(); }, 800); }
    ta.addEventListener('input', count);
    var iv = setInterval(function () { clock.textContent = U.mmss((Date.now() - startedAt) / 1000); }, 1000);
    var head = h('div', { class: 'runhead' }, h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Fermer', onclick: function () { clearInterval(iv); E.save(); close(o, function () { V.refresh(); }); }, html: U.icon('close', 20) }), h('div', { class: 'segs' }, h('b', { class: 'ttl' }, 'Writing')), clock);
    var task = h('div', { class: 'card taskcard' },
      h('div', { class: 'kicker' }, p.part === 1 ? 'Part 1 · essay obligatoire' : 'Part 2 · ' + p.type),
      h('h3', null, p.title),
      h('p', { class: 'prompt' }, p.task),
      p.points ? h('ul', { class: 'pts' }, p.points.map(function (x) { return h('li', null, x); })) : null,
      p.opinions ? h('div', { class: 'opinions' }, p.opinions.map(function (x) { return h('p', null, x); })) : null,
      p.note ? h('p', { class: 'mut small' }, p.note) : null);
    var stage = h('div', { class: 'runstage' }, task, ta, wc,
      h('div', { class: 'actbar' }, h('button', { type: 'button', class: 'btn primary block', onclick: function () { if (U.words(ta.value) < 40) { Run.toast('Écris au moins quelques phrases.'); return; } clearInterval(iv); review(); } }, 'Terminer et analyser')));
    o.appendChild(head); o.appendChild(stage); count();
    var sec0 = 0;

    function review() {
      var sec = Math.min(3 * 3600, Math.round((Date.now() - startedAt) / 1000)), text = ta.value, res = analyse(text, p.type), band = {};
      U.clear(stage);
      stage.appendChild(h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Analyse automatique'), h('p', { class: 'mut small' }, 'Elle repère des signaux de forme, pas la qualité réelle de ton texte. Elle ne remplace pas un lecteur.'),
        res.map(function (r) { return h('div', { class: 'ana ' + r.l }, h('i'), h('span', null, r.t)); })));
      var pend = function () {
        var o2 = { t: 'W', id: p.id, part: p.part, type: p.type, title: p.title, words: U.words(text), sec: sec, d: U.today(), prompt: writingPrompt(p, text, sec) };
        return o2;
      };
      var buttons = h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Correction par Claude'),
        h('p', { class: 'mut small' }, 'Une vraie correction d\'examinateur avec ton abonnement Claude : une note par critère Cambridge, tes erreurs les plus coûteuses et des phrases réécrites. Ton bilan nourrit ensuite tes axes de progrès.'),
        claudeSteps(pend, [
          'Copie la demande (elle contient ton texte).',
          'Ouvre Claude, colle-la, envoie.',
          'Reviens ici et colle sa réponse complète.'
        ], function () { close(o, function () { WS.importBilan(); }); }),
        h('a', { class: 'link', href: 'https://writeandimprove.com/', target: '_blank', rel: 'noopener' }, 'Autre avis gratuit : Write & Improve (Cambridge)'));
      stage.appendChild(buttons);
      if (p.model) {
        var mbox = h('div', { class: 'card hidden' }, h('div', { class: 'kicker' }, 'Texte modèle · ' + U.words(p.model) + ' mots'), p.model.split(/\n\n+/).map(function (x) { return h('p', { class: 'serif' }, x); }),
          p.model_note ? h('p', { class: 'tip' }, h('b', null, 'À retenir : '), p.model_note) : null);
        stage.appendChild(h('div', { class: 'actbar' }, h('button', { type: 'button', class: 'btn block', onclick: function (ev) { mbox.classList.remove('hidden'); ev.target.remove(); mbox.scrollIntoView({ behavior: 'smooth' }); } }, 'Voir un texte modèle (après avoir écrit)')));
        stage.appendChild(mbox);
      }
      var rate = h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Sans Claude : auto-évaluation (0 à 5)'), h('p', { class: 'mut small' }, 'Moins fiable qu\'une correction. Sois dur : l\'appli corrige à la baisse les notes auto-attribuées.'));
      var saveBtn;
      CRIT.forEach(function (c) { rate.appendChild(ratingRow(c, band, function () { saveBtn.disabled = Object.keys(band).length < 4; })); });
      saveBtn = h('button', { type: 'button', class: 'btn primary block', disabled: true, onclick: function () {
        var row = { d: U.today(), id: p.id, part: p.part, type: p.type, words: U.words(text), sec: sec, b: band, src: 'self' };
        E.logWriting(row); E.S.draft = null; E.save();
        Run.toast('Texte enregistré. +40 XP');
        close(o, function () { V.refresh(); });
      } }, 'Enregistrer');
      stage.appendChild(rate); stage.appendChild(h('div', { class: 'actbar' }, saveBtn));
      stage.scrollTop = 0; window.scrollTo(0, 0);
    }
  };

  function ratingRow(c, band, onSet) {
    var desc = h('div', { class: 'mut small rdesc' }, 'Touche une note.');
    var wrap = h('div', { class: 'rrow' }, h('div', { class: 'row between' }, h('b', null, c[1])), h('div', { class: 'mut small' }, c[2]));
    var btns = h('div', { class: 'rbtns' });
    for (var i = 0; i <= 5; i++) (function (i) {
      var b = h('button', { type: 'button', class: 'rb', onclick: function () {
        band[c[0]] = i; U.$$('.rb', btns).forEach(function (x) { x.classList.remove('on'); }); b.classList.add('on');
        desc.textContent = i + ' : ' + c[3][i]; onSet();
      } }, String(i));
      btns.appendChild(b);
    })(i);
    wrap.appendChild(btns); wrap.appendChild(desc); return wrap;
  }

  function copyToClipboard(txt, okMsg) {
    function fallback() { var t = h('textarea', { style: { position: 'fixed', opacity: 0 } }, txt); document.body.appendChild(t); t.select(); try { document.execCommand('copy'); Run.toast(okMsg); } catch (e) { Run.toast('Copie impossible'); } t.remove(); }
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(function () { Run.toast(okMsg); }, fallback); else fallback(); } catch (e) { fallback(); }
  }
  /* ---------- Correction par Claude : demande, lecture du bilan ---------- */
  var CLAUDE_URL = 'https://claude.ai/new';
  function skillCodes() {
    return C.skills.filter(function (s) { return s.area === 'G' || s.area === 'V'; }).map(function (s) { return s.id + ' ' + s.en; }).join(' ; ');
  }
  function writingPrompt(p, text, sec) {
    var L = [];
    L.push('Tu es examinateur Cambridge C1 Advanced (Writing), strict et précis. Corrige le texte d\'un lycéen français de 16 ans qui vise le grade A. Pas de flatterie : une note juste vaut mieux qu\'une note agréable.');
    L.push('SUJET (Part ' + p.part + ', ' + p.type + ') :\n' + p.task + (p.points ? '\n' + p.points.join('\n') : '') + (p.opinions ? '\n' + p.opinions.join('\n') : ''));
    L.push('MON TEXTE (' + U.words(text) + ' mots, écrit en ' + Math.max(1, Math.round(sec / 60)) + ' min) :\n=== DÉBUT DU TEXTE ===\n' + text.trim() + '\n=== FIN DU TEXTE ===');
    L.push('Réponds en français (les phrases d\'exemple et corrigées en anglais), dans cet ordre, court et dense :\n' +
      '1. NOTES de 0 à 5, par demi-points (échelle Cambridge : 3 = niveau C1 satisfaisant, 5 = nettement au-dessus) pour Content, Communicative Achievement, Organisation, Language. Une phrase de justification par critère.\n' +
      '2. LES 6 ERREURS LES PLUS COÛTEUSES : ma phrase, la correction, la règle en une ligne.\n' +
      '3. TROIS PHRASES À RÉÉCRIRE à un niveau plus avancé (même idée), avec ce qui change.\n' +
      '4. VERDICT : ce texte atteindrait-il 180 (C1) ? 193 et plus (grade B) ? Quelle est la première chose à changer ?\n' +
      '5. Termine par une dernière ligne, seule, au format exact ci-dessous (une seule ligne, rien après) :');
    L.push('C1COACH {"t":"W","id":"' + p.id + '","b":{"WC":0,"WA":0,"WO":0,"WL":0},"ko":[],"ok":[],"note":""}');
    L.push('Dans cette ligne : b = tes notes (WC Content, WA Communicative Achievement, WO Organisation, WL Language) ; ko = codes des points de grammaire ou de vocabulaire où j\'ai fait des fautes ; ok = points bien maîtrisés (3 au maximum) ; note = ma priorité en une phrase, en français. Codes autorisés : ' + skillCodes() + '.');
    return L.join('\n\n');
  }
  function speakingPrompt(sp, item) {
    var L = [];
    L.push('Tu es examinateur Cambridge C1 Advanced (Speaking). On fait un entraînement ORAL en anglais, à voix haute (ou dicté au clavier). Je suis un lycéen français de 16 ans qui vise le grade A.');
    L.push('PENDANT L\'EXERCICE : parle uniquement en anglais, par tours très courts (une ou deux phrases), avec le ton neutre d\'un examinateur. Ne me corrige pas, ne me félicite pas, ne commente pas, n\'énumère pas de listes à voix haute : fais avancer l\'épreuve comme un vrai examinateur. Attends que je réponde.');
    var part;
    if (sp.kind === 'qs' && sp.n === 1) {
      part = 'PART 1 (interview, 2 minutes). Pose-moi ces questions une par une, et relance si ma réponse est trop courte :\n- ' + (item.qs || []).join('\n- ');
    } else if (sp.kind === 'qs') {
      part = 'PART 4 (discussion, 4 minutes). Pose-moi ces questions une par une, avec des relances naturelles (Why? Could you give an example? Do you think everybody would agree?) et ajoute 2 questions de ton cru sur le même thème :\n- ' + (item.qs || []).join('\n- ');
    } else if (sp.kind === 'photos') {
      part = 'PART 2 (long turn). Décris-moi à l\'oral deux photos, puis pose-moi la question. Photo 1 : ' + (item.photos || [])[0] + ' Photo 2 : ' + (item.photos || [])[1] + '\nQuestion : ' + item.q + '\nJe parle une minute sans interruption. Ensuite, pose-moi cette question courte, que je traite en 30 secondes : ' + (item.q2 || 'Which of these would you prefer? Why?');
    } else {
      part = 'PART 3 (collaborative task, 4 minutes). Tu joues mon partenaire de discussion (le candidat B), en même temps que l\'examinateur. Lance la discussion avec cette consigne : ' + item.prompt + '\nIdées à discuter : ' + (item.opts || []).join(' / ') + '.\nDiscute avec moi pendant 2 minutes : donne tes propres opinions, réagis à ce que je dis, relance-moi, sois parfois en désaccord, sans mener toute la discussion. Ensuite, pendant 1 minute, demande-nous de décider : ' + (item.decide || 'Which one would be the best, in your opinion? Decide together.');
    }
    L.push(part);
    L.push('QUAND JE DIS « bilan » : arrête l\'exercice et réponds par écrit, en FRANÇAIS (exemples en anglais), sans lire ce bilan à voix haute :\n' +
      '1. NOTES de 0 à 5, par demi-points (3 = niveau C1 satisfaisant, 5 = nettement au-dessus) pour Grammar and Vocabulary, Discourse Management, Interactive Communication, avec une phrase de justification chacune. Ne note pas la prononciation : je la note moi-même.\n' +
      '2. MES 5 ERREURS DE LANGUE LES PLUS FRÉQUENTES : ce que j\'ai dit, la correction, la règle.\n' +
      '3. TROIS FORMULATIONS PLUS AVANCÉES que j\'aurais pu employer.\n' +
      '4. La première chose à changer.\n' +
      '5. Termine par une dernière ligne, seule, au format exact ci-dessous (une seule ligne, rien après) :');
    L.push('C1COACH {"t":"S","id":"' + item.id + '","b":{"SG":0,"SD":0,"SI":0},"ko":[],"ok":[],"note":""}');
    L.push('Dans cette ligne : b = tes notes (SG Grammar and Vocabulary, SD Discourse Management, SI Interactive Communication) ; ko = codes des points de grammaire ou de vocabulaire où j\'ai fait des fautes ; ok = points bien maîtrisés (3 au maximum) ; note = ma priorité en une phrase, en français. Codes autorisés : ' + skillCodes() + '.');
    L.push('Commence maintenant : dis uniquement « Hello, I\'m your examiner. Let\'s begin. » puis lance l\'épreuve.');
    return L.join('\n\n');
  }
  WS.writingPrompt = writingPrompt; WS.speakingPrompt = speakingPrompt;

  /* Lecture tolérante de la dernière ligne C1COACH : on cherche les valeurs plutôt que d'exiger un JSON parfait */
  function roundHalf(v) { return Math.round(v * 2) / 2; }
  function codes(str) {
    var out = [], m = String(str || '').toUpperCase().match(/\b[GV]\d{2}\b/g) || [];
    m.forEach(function (c) { if (C.skillMap[c] && out.indexOf(c) < 0) out.push(c); });
    return out;
  }
  WS.parseBilan = function (raw, kind) {
    var txt = String(raw || '').replace(/\u00A0/g, ' ');
    var at = txt.toUpperCase().lastIndexOf('C1COACH');
    if (at < 0) return { err: 'nomark' };
    var tail = txt.slice(at + 7, at + 7 + 2500);
    var ni = tail.search(/["“”']?\s*note\s*["“”']?\s*[:=]/i), head = ni >= 0 ? tail.slice(0, ni) : tail;
    var tm = head.match(/["“”']?t["“”']?\s*[:=]\s*["“”']?([WS])\b/i);
    if (tm && tm[1].toUpperCase() !== kind) return { err: 'kind', got: tm[1].toUpperCase() };
    var keys = kind === 'W' ? ['WC', 'WA', 'WO', 'WL'] : ['SG', 'SD', 'SI', 'SP'], b = {}, missing = [];
    keys.forEach(function (k) {
      var m = head.match(new RegExp('["“”\']?' + k + '["“”\']?\\s*[:=]\\s*["“”\']?(\\d(?:[.,]\\d+)?)', 'i'));
      var v = m ? parseFloat(m[1].replace(',', '.')) : NaN;
      if (isNaN(v) || v < 0 || v > 5) { if (!(kind === 'S' && k === 'SP')) missing.push(k); }
      else b[k] = U.clamp(roundHalf(v), 0, 5);
    });
    if (missing.length) return { err: 'missing', missing: missing };
    var kom = head.match(/["“”']?ko["“”']?\s*[:=]\s*\[([^\]]*)\]/i), okm = head.match(/["“”']?ok["“”']?\s*[:=]\s*\[([^\]]*)\]/i);
    var note = '';
    if (ni >= 0) { var nm = tail.slice(ni).match(/note["“”']?\s*[:=]\s*["“”]([\s\S]*?)["“”][\s}\]`]*$/i); if (nm) note = nm[1].replace(/\s+/g, ' ').trim().slice(0, 220); }
    return { b: b, ko: kom ? codes(kom[1]).slice(0, 8) : [], ok: okm ? codes(okm[1]).slice(0, 3) : [], note: note };
  };

  function copyToClipboardThen(txt, okMsg) { copyToClipboard(txt, okMsg); }
  function claudeSteps(makePending, steps, onPaste) {
    var wrap = h('div', { class: 'steps' });
    function arm() { var o = makePending(); E.S.pending = o; E.save(); return o; }
    wrap.appendChild(h('div', { class: 'stp' }, h('b', null, '1'), h('div', { class: 'grow' }, h('div', null, steps[0]),
      h('button', { type: 'button', class: 'btn', onclick: function () { copyToClipboardThen(arm().prompt, 'Demande copiée.'); } }, 'Copier la demande'))));
    wrap.appendChild(h('div', { class: 'stp' }, h('b', null, '2'), h('div', { class: 'grow' }, h('div', null, steps[1]),
      h('a', { class: 'btn', href: CLAUDE_URL, target: '_blank', rel: 'noopener' }, 'Ouvrir Claude'))));
    wrap.appendChild(h('div', { class: 'stp' }, h('b', null, '3'), h('div', { class: 'grow' }, h('div', null, steps[2]),
      h('button', { type: 'button', class: 'btn primary', onclick: function () { arm(); onPaste(); } }, 'Coller le bilan'))));
    return wrap;
  }

  /* Carte « bilan en attente » pour l'écran Aujourd'hui */
  WS.pendingCard = function () {
    var pd = E.S.pending; if (!pd) return null;
    return h('section', { class: 'card pend' }, h('div', { class: 'kicker' }, 'Bilan de Claude en attente'),
      h('p', null, (pd.t === 'W' ? 'Écriture' : 'Oral') + ' · ' + (pd.title || pd.id) + '. Colle la réponse de Claude pour l\'enregistrer et mettre à jour tes axes de progrès.'),
      h('div', { class: 'row gap wrap' },
        h('button', { type: 'button', class: 'btn primary', onclick: function () { WS.importBilan(); } }, 'Coller le bilan'),
        h('button', { type: 'button', class: 'btn', onclick: function () { copyToClipboardThen(pd.prompt || '', 'Demande copiée.'); } }, 'Copier la demande'),
        h('a', { class: 'btn', href: CLAUDE_URL, target: '_blank', rel: 'noopener' }, 'Ouvrir Claude'),
        h('button', { type: 'button', class: 'btn ghost', onclick: function () { E.S.pending = null; E.save(); V.refresh(); } }, 'Annuler')));
  };

  WS.importBilan = function () {
    var pd = E.S.pending; if (!pd) { Run.toast('Aucun bilan en attente.'); return; }
    var kind = pd.t, o = overlay('writer'), crit = kind === 'W' ? CRIT : SCRIT;
    var head = h('div', { class: 'runhead' }, h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Fermer', onclick: function () { close(o, function () { V.refresh(); }); }, html: U.icon('close', 20) }), h('div', { class: 'segs' }, h('b', { class: 'ttl' }, 'Bilan de Claude')), h('div'));
    var stage = h('div', { class: 'runstage' }); o.appendChild(head); o.appendChild(stage);
    var ta = h('textarea', { class: 'essay', rows: 8, placeholder: 'Colle ici toute la réponse de Claude, jusqu\'à la dernière ligne (celle qui commence par C1COACH)…', spellcheck: 'false' });
    var msg = h('p', { class: 'mut small' }), result = h('div'), manual = h('div');
    stage.appendChild(h('div', { class: 'card' }, h('div', { class: 'kicker' }, (kind === 'W' ? 'Écriture' : 'Oral') + ' · ' + (pd.title || pd.id)),
      h('p', { class: 'mut small' }, 'Dans Claude, touche la réponse pour la sélectionner et copie-la en entier, puis colle-la ci-dessous.'),
      h('div', { class: 'row gap wrap' },
        h('button', { type: 'button', class: 'btn', onclick: function () { copyToClipboardThen(pd.prompt || '', 'Demande copiée.'); } }, 'Copier à nouveau la demande'),
        h('a', { class: 'btn', href: CLAUDE_URL, target: '_blank', rel: 'noopener' }, 'Ouvrir Claude')),
      ta, msg,
      h('button', { type: 'button', class: 'btn primary block', onclick: read }, 'Lire le bilan')));
    stage.appendChild(result); stage.appendChild(manual);

    function bandRows(b) {
      return h('div', null, crit.filter(function (c) { return b[c[0]] != null; }).map(function (c) {
        return h('div', { class: 'row between line' }, h('span', null, c[1]), h('b', null, b[c[0]] + ' / 5'));
      }));
    }
    function read() {
      U.clear(result); U.clear(manual); msg.textContent = '';
      var r = WS.parseBilan(ta.value, kind);
      if (r.err) {
        msg.textContent = r.err === 'nomark' ? 'Je ne trouve pas la ligne finale « C1COACH ». Colle la réponse complète. Si Claude ne l\'a pas écrite, demande-lui : « Ajoute la dernière ligne C1COACH au format demandé. »'
          : (r.err === 'kind' ? 'Ce bilan est celui d\'un autre type d\'exercice (' + (r.got === 'W' ? 'écriture' : 'oral') + ').' : 'Il manque une note dans la ligne C1COACH : ' + r.missing.join(', ') + '. Demande à Claude de la compléter.');
        manualEntry(); return;
      }
      show(r.b, r.ko, r.ok, r.note);
    }
    function show(b0, ko, okc, note) {
      var b = {}; Object.keys(b0).forEach(function (k) { b[k] = b0[k]; });
      U.clear(result);
      var card = h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Notes de Claude'), bandRows(b));
      if (ko.length) card.appendChild(h('div', null, h('div', { class: 'kicker', style: { marginTop: '14px' } }, 'Points à retravailler'), h('div', { class: 'chips' }, ko.map(function (id) { return h('span', { class: 'chip' }, C.skillMap[id].fr.split(' (')[0]); }))));
      if (okc.length) card.appendChild(h('div', null, h('div', { class: 'kicker', style: { marginTop: '14px' } }, 'Points solides'), h('div', { class: 'chips' }, okc.map(function (id) { return h('span', { class: 'chip' }, C.skillMap[id].fr.split(' (')[0]); }))));
      if (note) card.appendChild(h('p', { class: 'tip' }, h('b', null, 'Priorité : '), note));
      result.appendChild(card);
      var saveBtn;
      if (kind === 'S' && b.SP == null) {
        var spc = h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Prononciation : à noter toi-même'),
          h('p', { class: 'mut small' }, 'Claude travaille sur le texte de ta voix : il ne juge pas ta prononciation. Réécoute-toi si tu t\'es enregistré, sinon sois exigeant.'));
        spc.appendChild(ratingRow(SCRIT[2], b, function () { saveBtn.disabled = b.SP == null; }));
        result.appendChild(spc);
      }
      saveBtn = h('button', { type: 'button', class: 'btn primary block', disabled: kind === 'S' && b.SP == null, onclick: function () { save(b, ko, okc, note); } }, 'Enregistrer');
      result.appendChild(h('div', { class: 'actbar' }, saveBtn));
      result.scrollIntoView({ behavior: 'smooth' });
    }
    function manualEntry() {
      U.clear(manual);
      var band = {}, card = h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Ou saisis ses notes à la main'), h('p', { class: 'mut small' }, 'Reporte les notes que Claude t\'a données (0 à 5).'));
      var btn;
      crit.forEach(function (c) { card.appendChild(ratingRow(c, band, function () { btn.disabled = Object.keys(band).length < 4; })); });
      btn = h('button', { type: 'button', class: 'btn primary block', disabled: true, onclick: function () { save(band, [], [], ''); } }, 'Enregistrer');
      manual.appendChild(card); manual.appendChild(h('div', { class: 'actbar' }, btn));
    }
    function save(b, ko, okc, note) {
      var row = { d: U.today(), id: pd.id, part: pd.part, sec: pd.sec || 0, b: b, src: 'ai', ko: ko, ok: okc, note: note };
      if (kind === 'W') { row.type = pd.type; row.words = pd.words; }
      E.logReview(kind, row);
      E.S.pending = null; if (kind === 'W' && E.S.draft && E.S.draft.id === pd.id) E.S.draft = null; E.save();
      Run.toast((kind === 'W' ? 'Texte' : 'Oral') + ' enregistré. +' + (kind === 'W' ? 40 : 15) + ' XP');
      U.clear(stage);
      var done = h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Enregistré'), h('p', null, 'Tes notes et tes points faibles sont pris en compte dans ton estimation.'));
      if (ko.length) {
        done.appendChild(h('p', { class: 'mut small' }, 'Travaille maintenant le point le plus utile :'));
        ko.slice(0, 3).forEach(function (id) {
          done.appendChild(h('div', { class: 'trow', onclick: function () { close(o, function () { V.refresh(); V.drillSkill(id); }); } },
            h('div', { class: 'grow' }, h('div', null, C.skillMap[id].fr.split(' (')[0]), h('div', { class: 'mut small' }, '10 questions ciblées')), h('span', { class: 'mut', html: U.icon('arrow', 16) })));
        });
      }
      stage.appendChild(done);
      stage.appendChild(h('div', { class: 'actbar' }, h('button', { type: 'button', class: 'btn block', onclick: function () { close(o, function () { V.refresh(); }); } }, 'Fermer')));
    }
  };

  /* ---------- Entraînement oral ---------- */
  var SP_PARTS = [
    { id: 'part1', n: 1, name: 'Part 1 · Interview', sec: 120, brief: 'Des questions personnelles. Réponds en 3 ou 4 phrases, pas en un mot, et justifie.', kind: 'qs' },
    { id: 'part2', n: 2, name: 'Part 2 · Long turn', sec: 60, brief: 'Compare deux photos pendant 1 minute, puis réponds à la question. Ne décris pas : compare, spécule, réagis.', kind: 'photos' },
    { id: 'part3', n: 3, name: 'Part 3 · Collaborative task', sec: 180, brief: '2 minutes de discussion à deux, puis 1 minute pour décider. Relance ton partenaire, reformule, négocie.', kind: 'task' },
    { id: 'part4', n: 4, name: 'Part 4 · Discussion', sec: 240, brief: 'Questions plus abstraites. Donne ton avis, nuance, donne un exemple, change de point de vue.', kind: 'qs' }
  ];
  WS.pickSpeaking = function () {
    var sets = C.speaking || {}, body = h('div'), dlg;
    body.appendChild(h('p', { class: 'mut small' }, 'Le plus efficace : parler à Claude en mode vocal, qui joue l\'examinateur et ton partenaire, puis te corrige. Tu peux aussi t\'entraîner seul avec le minuteur.'));
    SP_PARTS.forEach(function (sp) {
      var n = (sets[sp.id] || []).length;
      body.appendChild(h('div', { class: 'trow', onclick: function () { if (!n) return; dlg.remove(); WS.speak(sp); } },
        h('div', { class: 'grow' }, h('div', null, sp.name), h('div', { class: 'mut small' }, n ? n + ' sujets · ' + Math.round(sp.sec / 60 * 10) / 10 + ' min' : 'bientôt')), h('span', { class: 'mut', html: U.icon('arrow', 16) })));
    });
    dlg = V.sheet('Entraînement oral', body);
  };

  WS.speak = function (sp) {
    var sets = C.speaking[sp.id] || [], done = {};
    E.S.speaking.forEach(function (r) { if (r.id) done[r.id] = (done[r.id] || 0) + 1; });
    var item = sets.slice().sort(function (a, b) { return (done[a.id] || 0) - (done[b.id] || 0) + (Math.random() - 0.5) * 0.4; })[0];
    var o = overlay('speaker'), startedAt = Date.now(), left = sp.sec, running = false, iv = null, rec = null, chunks = [], stream = null, audioUrl = null;
    var clock = h('div', { class: 'clock big' }, U.mmss(left));
    var head = h('div', { class: 'runhead' }, h('button', { type: 'button', class: 'iconbtn', 'aria-label': 'Fermer', onclick: function () { stopAll(); close(o, function () { V.refresh(); }); }, html: U.icon('close', 20) }), h('div', { class: 'segs' }, h('b', { class: 'ttl' }, sp.name)), h('div'));
    var stage = h('div', { class: 'runstage' });
    o.appendChild(head); o.appendChild(stage);
    function stopAll() { clearInterval(iv); running = false; try { if (rec && rec.state === 'recording') rec.stop(); } catch (e) { } try { if (stream) stream.getTracks().forEach(function (t) { t.stop(); }); } catch (e) { } }
    var recSupported = !!(window.MediaRecorder && navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
    var playHost = h('div'), startBtn, recChk = recSupported ? h('input', { type: 'checkbox', id: 'recchk' }) : null;

    var card = h('div', { class: 'card taskcard' }, h('div', { class: 'kicker' }, sp.name), h('p', { class: 'mut small' }, sp.brief));
    if (sp.kind === 'qs') {
      card.appendChild(h('div', { class: 'qlist' }, (item.qs || []).map(function (q) { return h('p', { class: 'sq' }, q); })));
    } else if (sp.kind === 'photos') {
      card.appendChild(h('p', { class: 'mut small' }, 'Imagine ces deux photos (pas d\'image dans l\'appli, décris-les-toi) :'));
      card.appendChild(h('div', { class: 'photos' }, (item.photos || []).map(function (x, i) { return h('div', { class: 'ph' }, h('b', null, 'Photo ' + (i + 1)), h('span', null, x)); })));
      card.appendChild(h('p', { class: 'sq' }, item.q));
      card.appendChild(h('p', { class: 'mut small' }, 'Partenaire, ensuite en 30 s : ' + (item.q2 || 'Which of these would you prefer? Why?')));
    } else {
      card.appendChild(h('p', { class: 'sq' }, item.prompt));
      card.appendChild(h('div', { class: 'optchips' }, (item.opts || []).map(function (x) { return h('span', { class: 'chip' }, x); })));
      card.appendChild(h('p', { class: 'sq' }, item.decide || 'Which one would be the best, in your opinion? Decide together.'));
    }
    var helpers = (C.speaking && C.speaking.phrases && C.speaking.phrases[sp.id]) || [];
    var help = helpers.length ? h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Phrases utiles'), h('ul', { class: 'phr' }, helpers.map(function (x) { return h('li', null, x); }))) : null;

    startBtn = h('button', { type: 'button', class: 'btn primary block', onclick: begin }, 'Lancer le chronomètre');
    stage.appendChild(card);
    if (help) stage.appendChild(help);
    stage.appendChild(h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Corrigé par Claude (recommandé)'),
      h('p', { class: 'mut small' }, 'Claude joue l\'examinateur (et ton partenaire en Part 3), puis te donne des notes, tes erreurs et des formulations plus avancées. Sa transcription de ta voix suffit : la prononciation, tu la notes toi-même.'),
      claudeSteps(function () { return { t: 'S', id: item.id, part: sp.n, title: sp.name, sec: sp.sec + 180, d: U.today(), prompt: speakingPrompt(sp, item) }; }, [
        'Copie la demande pour Claude.',
        'Ouvre Claude, colle-la, puis parle-lui en mode vocal (ou dicte avec le micro du clavier). Dis « bilan » quand tu as fini.',
        'Reviens ici et colle son bilan.'
      ], function () { stopAll(); close(o, function () { WS.importBilan(); }); })));
    stage.appendChild(h('div', { class: 'kicker', style: { margin: '18px 4px 0' } }, 'Ou entraîne-toi seul avec le minuteur'));
    if (recSupported) stage.appendChild(h('label', { class: 'chk' }, recChk, h('span', null, 'M\'enregistrer (le son reste sur le téléphone)')));
    stage.appendChild(h('div', { class: 'card center' }, clock));
    stage.appendChild(h('div', { class: 'actbar' }, startBtn));
    stage.appendChild(playHost);

    function begin() {
      if (running) { return finish(); }
      running = true; left = sp.sec; startBtn.textContent = 'Terminer'; clock.textContent = U.mmss(left); startedAt = Date.now();
      iv = setInterval(function () { left--; clock.textContent = U.mmss(Math.max(0, left)); if (left === 15) clock.classList.add('warn'); if (left <= 0) { finish(); } }, 1000);
      if (recSupported && recChk && recChk.checked) {
        navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
          stream = s; chunks = []; try { rec = new MediaRecorder(s); } catch (e) { return; }
          rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
          rec.onstop = function () { try { var blob = new Blob(chunks, { type: rec.mimeType || 'audio/webm' }); audioUrl = URL.createObjectURL(blob); showPlayback(); } catch (e) { } };
          rec.start();
        }, function () { Run.toast('Micro refusé : on continue sans enregistrement.'); });
      }
    }
    function showPlayback() {
      U.clear(playHost);
      playHost.appendChild(h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Réécoute-toi'), h('audio', { controls: true, src: audioUrl, class: 'audio' }), h('p', { class: 'mut small' }, 'Écoute : hésitations, mots répétés, phrases trop courtes, prononciation.')));
    }
    function finish() {
      var sec = Math.round((Date.now() - startedAt) / 1000); stopAll();
      U.clear(stage);
      var band = {}, rate = h('div', { class: 'card' }, h('div', { class: 'kicker' }, 'Auto-évaluation (0 à 5)'),
        h('p', { class: 'mut small' }, 'Idéalement, fais-toi noter par un adulte anglophone. Sinon, sois exigeant.'));
      var saveBtn;
      SCRIT.forEach(function (c) { rate.appendChild(ratingRow(c, band, function () { saveBtn.disabled = Object.keys(band).length < 4; })); });
      saveBtn = h('button', { type: 'button', class: 'btn primary block', disabled: true, onclick: function () {
        E.logSpeaking({ d: U.today(), id: item.id, part: sp.n, sec: sec, b: band, src: 'self', rec: !!audioUrl });
        Run.toast('Oral enregistré. +15 XP'); close(o, function () { V.refresh(); });
      } }, 'Enregistrer');
      if (audioUrl) { stage.appendChild(playHost); showPlayback(); }
      stage.appendChild(rate); stage.appendChild(h('div', { class: 'actbar' }, saveBtn));
    }
  };
})();
