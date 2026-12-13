/* Mera Sathi · preview/next page logic. Separate from public/app.js: nothing here touches the live app.
 * Storage key prefix 'meraNext.' (the live app uses 'mera.'), so the two never share data. */
(function () {
  'use strict';
  var S = window.MeraNextSafety, SCH = window.MeraNextSchemes, V = window.MeraVoice || null;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  function h(tag, props) {
    var el = document.createElement(tag);
    Object.keys(props || {}).forEach(function (k) {
      var v = props[k]; if (v == null || v === false) return;
      if (k === 'text') el.textContent = v; else if (k === 'class') el.className = v;
      else if (k.indexOf('on') === 0) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
    });
    for (var i = 2; i < arguments.length; i++) [].concat(arguments[i]).forEach(function (c) { if (c == null || c === false) return; el.append(c.nodeType ? c : document.createTextNode(String(c))); });
    return el;
  }
  var store = {
    get: function (k, d) { try { var v = localStorage.getItem('meraNext.' + k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem('meraNext.' + k, JSON.stringify(v)); return true; } catch (e) { return false; } },
    del: function (k) { try { localStorage.removeItem('meraNext.' + k); } catch (e) { /* ignore */ } }
  };
  function toast(msg) { var t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(function () { t.hidden = true; }, 4000); }
  function fmt(d) { try { return new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (e) { return String(d); } }

  /* ---------------- tabs ---------------- */
  var TABS = ['pregnancy', 'ask', 'schemes', 'nearby', 'status'];
  function show() {
    var id = (location.hash || '#pregnancy').slice(1); if (TABS.indexOf(id) === -1) id = 'pregnancy';
    TABS.forEach(function (t) { $('#' + t).hidden = t !== id; var a = $('[data-tab="' + t + '"]'); a.setAttribute('aria-current', t === id ? 'page' : 'false'); });
  }
  window.addEventListener('hashchange', show);

  /* ---------------- pregnancy ---------------- */
  function profile() { return store.get('profile', null); }
  function preg() { var p = profile(); return p ? S.pregnancyFrom({ lmp: p.lmp, edd: p.edd }) : null; }
  function renderPreg() {
    var p = profile(), g = preg(), box = $('#pregSummary'); box.innerHTML = '';
    if (!p) {
      box.append(h('div', { class: 'nx-card nx-hero' }, h('p', { text: 'Tell me a little about your pregnancy and I will show your week, due date and a simple timeline. Everything stays on this phone.' })));
      $('#pregFormBox').open = true;
    } else if (!g) {
      box.append(h('div', { class: 'nx-card nx-hero' }, h('p', { text: 'Saved. Add your last period date or your doctor\'s due date to see your pregnancy week.' })));
    } else if (g.invalid) {
      box.append(h('div', { class: 'nx-card nx-hero' }, h('p', { text: 'These dates do not look right for a current pregnancy. Please check them.' })));
    } else {
      box.append(h('div', { class: 'nx-card nx-hero' },
        h('p', { class: 'nx-big' }, (p.name ? p.name + ', you are ' : 'You are ') + 'in week ' + g.week + (g.days ? ' (+' + g.days + ' days)' : '')),
        h('p', {}, 'Trimester ' + g.trimester + ' · Due date about ' + fmt(g.edd) + (g.source === 'clinician' ? ' (from your doctor)' : ' (estimated from your last period: confirm with your doctor)')),
        g.trimester >= 2 ? h('p', { class: 'nx-fine' }, 'PMSMA: free check-up at government facilities on the 9th of every month. ', h('a', { href: '#schemes' }, 'Details')) : null));
    }
    var f = $('#pregForm'); if (p) ['name', 'lmp', 'edd', 'first', 'risk', 'facility'].forEach(function (k) { if (p[k] != null) f.elements[k].value = p[k]; });
    if (p) f.elements.consent.checked = true;
    renderTimeline();
  }
  function renderTimeline() {
    var ol = $('#timeline'); ol.innerHTML = '';
    var items = store.get('events', []).map(function (e) { return { date: e.date, text: e.what, kind: e.kind || 'doctor' }; });
    var g = preg();
    if (g && !g.invalid) {
      items.push({ date: new Date().toISOString().slice(0, 10), text: 'Today · week ' + g.week, kind: 'now' });
      items.push({ date: g.edd.toISOString().slice(0, 10), text: 'Estimated due date', kind: 'milestone' });
      var pp = new Date(g.edd.getTime() + 42 * 86400000);
      items.push({ date: pp.toISOString().slice(0, 10), text: 'About 6 weeks after birth: postnatal check (your doctor will confirm)', kind: 'milestone' });
    }
    if (!items.length) { ol.append(h('li', { class: 'nx-empty', text: 'Nothing here yet.' })); return; }
    items.sort(function (a, b) { return a.date < b.date ? -1 : 1; }).forEach(function (it) {
      ol.append(h('li', { class: 'nx-t ' + it.kind }, h('time', { datetime: it.date, text: fmt(it.date) }), h('span', { text: it.text }),
        it.kind === 'concern' ? h('small', { text: ' · you told Sathi' }) : null));
    });
  }
  $('#pregForm').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target;
    if (!f.elements.consent.checked) return toast('Please tick the box to agree to saving on this device.');
    var p = {}; ['name', 'lmp', 'edd', 'first', 'risk', 'facility'].forEach(function (k) { p[k] = f.elements[k].value.trim(); });
    p.consentAt = new Date().toISOString();
    store.set('profile', p); $('#pregFormBox').open = false; renderPreg(); toast('Saved on this device.');
  });
  $('#pregDelete').addEventListener('click', function () {
    if (!window.confirm('Delete your pregnancy details and timeline from this device? This cannot be undone.')) return;
    store.del('profile'); store.del('events'); $('#pregForm').reset(); renderPreg(); toast('Deleted.');
  });
  $('#apptForm').addEventListener('submit', function (e) {
    e.preventDefault(); var f = e.target, ev = store.get('events', []);
    ev.push({ what: f.elements.what.value.trim(), date: f.elements.date.value, kind: 'doctor' });
    store.set('events', ev); f.reset(); renderTimeline(); toast('Added to your timeline.');
  });

  /* ---------------- ask / symptoms ---------------- */
  var T = {
    urgent: { en: 'This can be a danger sign in pregnancy. Please go to the nearest hospital now or call 108. Do not wait.', hi: 'यह गर्भावस्था में ख़तरे का संकेत हो सकता है। अभी पास के अस्पताल जाइए या 108 पर फ़ोन कीजिए। इंतज़ार मत कीजिए।' },
    severeQ: { en: 'Is it severe, or getting worse?', hi: 'क्या यह बहुत ज़्यादा है, या बढ़ता जा रहा है?' },
    contact: { en: 'Please tell your doctor or ANM about this today. If it gets worse, or you also have bleeding, severe pain, fits or trouble breathing, call 108.', hi: 'आज ही अपने डॉक्टर या ANM को यह बताइए। अगर बढ़ जाए, या साथ में खून, तेज़ दर्द, दौरा या साँस की तकलीफ़ हो, तो 108 पर फ़ोन कीजिए।' },
    missed: { en: 'Please ask your doctor or ANM what to do about the missed dose. Do not take extra or change the dose on your own.', hi: 'छूटी हुई दवा के बारे में अपने डॉक्टर या ANM से पूछिए। अपने-आप ज़्यादा दवा मत लीजिए।' },
    movementEarly: { en: 'Before about 20 weeks many mothers do not feel movement yet. Please ask your doctor or ANM at your next visit, sooner if you are worried.', hi: 'लगभग 20 हफ़्ते से पहले कई माँओं को हलचल महसूस नहीं होती। अगली जाँच में डॉक्टर या ANM से पूछिए, चिंता हो तो पहले ही।' },
    checkup: { en: 'Here is your timeline with the check-ups you added.', hi: 'यह आपकी टाइमलाइन है, जिसमें आपके जोड़े हुए चेकअप हैं।' },
    schemes: { en: 'Let me show government help you may get.', hi: 'चलिए, देखते हैं आपको कौन-सी सरकारी मदद मिल सकती है।' },
    hospital: { en: 'Opening nearby care. In an emergency call 108.', hi: 'पास का अस्पताल खोल रही हूँ। आपात स्थिति में 108 पर फ़ोन कीजिए।' },
    unknown: { en: 'Sorry, I did not understand. Please say it again in simple words. If you feel very unwell, call 108.', hi: 'माफ़ कीजिए, मैं समझ नहीं पाई। फिर से आसान शब्दों में बताइए। तबीयत बहुत ख़राब हो तो 108 पर फ़ोन कीजिए।' },
    saved: { en: 'Save this to my timeline', hi: 'इसे मेरी टाइमलाइन में जोड़ें' },
    noReply: { en: 'I understood your language, but replies in it are not ready yet in this preview. Showing Hindi.', hi: '' }
  };
  var lastLang = store.get('lang', null);
  function replyLang(text) {
    var sel = $('#langSel').value;
    if (sel !== 'auto') return { lang: sel, note: '' };
    var d = S.detectLang(text), note = '';
    if (d.lang === 'gu' || d.lang === 'kn') return { lang: 'hi', note: (d.lang === 'gu' ? 'Gujarati' : 'Kannada') + ' detected. ' + T.noReply.en };
    if (d.lang === 'unknown') return { lang: lastLang || 'hi', note: '' };
    if (d.confidence < 0.7 && lastLang && lastLang !== d.lang) return { lang: lastLang, note: 'Not sure of the language, so I kept ' + (lastLang === 'hi' ? 'Hindi' : 'English') + '. Change it above if needed.', unsure: true };
    note = 'Detected: ' + (d.lang === 'hi' ? (d.romanised ? 'Hindi (typed in English letters)' : 'Hindi') : 'English') + '.';
    return { lang: d.lang, note: note };
  }
  function say(text, lang) { if (V && V.speak) { try { V.speak(text, lang); } catch (e) { /* text is always on screen */ } } }

  function handle(text) {
    text = String(text || '').trim(); if (!text) return;
    var rl = replyLang(text), L = rl.lang; lastLang = L; store.set('lang', L);
    $('#langNote').textContent = rl.note;
    var g = preg(), r = S.assess(text, { week: g && !g.invalid ? g.week : null });
    var box = $('#answer'); box.innerHTML = '';
    box.append(h('p', { class: 'nx-you' }, h('b', { text: 'You said: ' }), text));
    var msg;
    if (r.level === 'urgent') msg = urgentCard(L);
    else if (r.level === 'contact' && r.followUp === 'severe') {
      msg = h('div', { class: 'banner yellow nx-ans' }, h('p', { class: 'nx-big', text: T.severeQ[L] }),
        h('div', { class: 'nx-row' },
          h('button', { class: 'btn yes small', type: 'button', onclick: function () { box.replaceChild(urgentCard(L), msg); say(T.urgent[L], L); } }, L === 'hi' ? 'हाँ' : 'Yes'),
          h('button', { class: 'btn no small', type: 'button', onclick: function () { var c = contactCard(L, T.contact[L], text); box.replaceChild(c, msg); say(T.contact[L], L); } }, L === 'hi' ? 'नहीं' : 'No')));
      say(T.severeQ[L], L);
      box.append(msg); return;
    } else if (r.level === 'contact') {
      var t = r.signs.indexOf('missed_medicine') !== -1 ? T.missed[L] : r.signs.indexOf('reduced_movement') !== -1 ? T.movementEarly[L] : T.contact[L];
      msg = contactCard(L, t, text);
    } else if (r.level === 'info') {
      var key = r.topic === 'next_checkup' ? 'checkup' : r.topic;
      msg = h('div', { class: 'banner unclear nx-ans' }, h('p', { text: T[key][L] }));
      setTimeout(function () { location.hash = r.topic === 'next_checkup' ? '#pregnancy' : r.topic === 'schemes' ? '#schemes' : '#nearby'; }, 1600);
    } else msg = h('div', { class: 'banner unclear nx-ans' }, h('p', { text: T.unknown[L] }), sosRow());
    box.append(msg);
    say(msg.querySelector('p').textContent, L);
  }
  function sosRow() { return h('div', { class: 'nx-row' }, h('a', { class: 'btn danger small', href: 'tel:108' }, 'Call 108'), h('a', { class: 'btn outline-danger small', href: '#nearby' }, 'Nearest hospital')); }
  function urgentCard(L) { return h('div', { class: 'banner red nx-ans', role: 'alert' }, h('p', { class: 'nx-big', text: T.urgent[L] }), sosRow(), h('p', { class: 'nx-fine', text: 'Mera Sathi has not contacted anyone. You need to call.' })); }
  function contactCard(L, t, text) {
    var card = h('div', { class: 'banner yellow nx-ans' }, h('p', { text: t }), sosRow());
    if (profile()) card.append(h('button', { class: 'btn ghost small', type: 'button', onclick: function (e) {
      var ev = store.get('events', []); ev.push({ what: 'Told Sathi: ' + text, date: new Date().toISOString().slice(0, 10), kind: 'concern' }); store.set('events', ev);
      e.target.disabled = true; e.target.textContent = '✓'; renderTimeline(); toast('Saved to your timeline.');
    } }, T.saved[L]));
    return card;
  }
  $('#askForm').addEventListener('submit', function (e) { e.preventDefault(); handle($('#askInput').value); $('#askInput').value = ''; });
  ['Mujhe aaj pet mein dard ho raha hai', 'Baby ki movement kam lag rahi hai', 'Mujhe chakkar aa rahe hain', 'Maine kal ki medicine nahi li', 'Mera next check-up kab hai?', 'I have bleeding', 'मुझे सरकार से क्या मदद मिल सकती है?']
    .forEach(function (s) { $('#samples').append(h('button', { class: 'chip', type: 'button', onclick: function () { handle(s); } }, s)); });

  var mic = $('#micBtn');
  mic.addEventListener('click', function () {
    if (!V || !V.listen) return toast('Voice is not available in this browser. Please type.');
    if (mic.getAttribute('data-state') === 'listening') { V.stopListening(); mic.setAttribute('data-state', 'idle'); return; }
    var sel = $('#langSel').value, lang = sel !== 'auto' ? sel : (lastLang || 'hi');
    var ctl = V.listen({ lang: lang, onstart: function () { mic.setAttribute('data-state', 'listening'); }, oninterim: function (t) { $('#askInput').value = t; } });
    ctl.promise.then(function (res) { mic.setAttribute('data-state', 'idle'); $('#askInput').value = ''; handle(res && res.text); },
      function (err) { mic.setAttribute('data-state', 'idle'); toast('Could not listen (' + ((err && err.code) || 'error') + '). Please type instead.'); });
  });

  /* ---------------- schemes ---------------- */
  var answers = store.get('elig', {});
  function renderElig() {
    var box = $('#eligQs'); box.innerHTML = '';
    SCH.QUESTIONS.forEach(function (q) {
      var row = h('fieldset', { class: 'nx-q' }, h('legend', {}, q.en, h('br'), h('small', { lang: 'hi', text: q.hi })));
      [['yes', 'Yes · हाँ'], ['no', 'No · नहीं'], ['unknown', "Don't know"]].forEach(function (o) {
        var id = 'q_' + q.id + '_' + o[0];
        var inp = h('input', { type: 'radio', name: 'q_' + q.id, id: id, value: o[0], onchange: function () { answers[q.id] = o[0]; } });
        if (answers[q.id] === o[0]) inp.checked = true;
        row.append(h('label', { for: id, class: 'nx-radio' }, inp, o[1]));
      });
      box.append(row);
    });
  }
  var LABEL = { likely: ['Likely eligible', 'ok'], possibly: ['Possibly eligible', 'warn'], not: ['Not eligible on what you told us', 'off'], cannot: ['Cannot be determined: check officially', 'off'], open: ['Open to everyone', 'ok'] };
  function renderSchemes(withResult) {
    var list = $('#schemeList'); list.innerHTML = '';
    SCH.SCHEMES.forEach(function (s) {
      var res = withResult ? SCH.evaluate(s, answers) : null;
      list.append(h('details', { class: 'nx-card nx-scheme' },
        h('summary', {}, h('b', { text: s.short.en }), h('span', { class: 'nx-fine', text: ' · ' + s.name }), res ? h('span', { class: 'nx-s ' + LABEL[res][1], text: LABEL[res][0] }) : null),
        h('p', { text: s.what.en }), h('p', { lang: 'hi', class: 'nx-hi', text: s.what.hi }),
        h('h3', { text: 'Who can benefit' }), h('p', { text: s.who.en }),
        s.documents.en.length ? h('h3', { text: 'Documents' }) : null, s.documents.en.length ? h('ul', {}, s.documents.en.map(function (d) { return h('li', { text: d }); })) : null,
        h('h3', { text: 'How to apply' }), h('p', { text: s.how.en }),
        h('p', { class: 'nx-fine' }, 'Official source: ', h('a', { href: s.source, target: '_blank', rel: 'noopener', text: s.sourceLabel }), s.helpline ? ' · Helpline ' + s.helpline : '', ' · ', h('b', { text: s.verified ? 'Verified' : 'Not yet re-verified' }))));
    });
  }
  $('#eligRun').addEventListener('click', function () { store.set('elig', answers); renderSchemes(true); $('#schemeList').scrollIntoView({ behavior: 'smooth' }); toast('This is a guide, not an approval. Confirm on the official source.'); });

  /* ---------------- nearby ---------------- */
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-map]'); if (!b) return;
    var q = encodeURIComponent(b.getAttribute('data-map'));
    var open = function (u) { var w = null; try { w = window.open(u, '_blank', 'noopener'); } catch (x) { /* blocked */ } if (!w) toast('Could not open the map. Please search in your maps app.'); };
    if (!navigator.geolocation) return open('https://www.google.com/maps/search/' + q + '+near+me');
    navigator.geolocation.getCurrentPosition(function (p) { open('https://www.google.com/maps/search/' + q + '/@' + p.coords.latitude.toFixed(3) + ',' + p.coords.longitude.toFixed(3) + ',13z'); },
      function () { open('https://www.google.com/maps/search/' + q + '+near+me'); }, { timeout: 6000 });
  });

  renderPreg(); renderElig(); renderSchemes(false); show();
  if (lastLang && lastLang !== 'auto') $('#langNote').textContent = 'Last reply language: ' + (lastLang === 'hi' ? 'Hindi' : 'English');
})();
