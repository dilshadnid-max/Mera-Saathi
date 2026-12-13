/* Mera Sathi · preview/next · maternal safety rules.
 *
 * Deterministic keyword rules. No AI model decides severity. Every rule is a DRAFT pending clinician review.
 * Fail-safe design: a match on any danger sign escalates, even if the sentence also contains "no" or "not"
 * (we prefer over-escalation to a missed emergency). Unknown pregnancy week is treated as the riskier case.
 *
 * Works in the browser (window.MeraNextSafety) and in Node (require) for tests.
 */
(function (global) {
  'use strict';

  // Danger signs (WHO / MoHFW standard list, to be confirmed by a named clinician).
  // Each phrase is matched as a lowercase substring of the normalised text.
  var URGENT = [
    { id: 'bleeding', en: ['bleed', 'blood from', 'spotting heavy'], hi: ['खून', 'ब्लीडिंग', 'रक्तस्राव', 'khoon', 'khun aa', 'bleeding'] },
    { id: 'severe_abdominal_pain', en: ['severe pain in my stomach', 'severe abdominal', 'severe stomach pain', 'severe belly pain', 'severe pain'], hi: ['तेज़ दर्द', 'तेज दर्द', 'बहुत दर्द', 'bahut dard', 'tez dard', 'पेट में बहुत दर्द', 'pet mein bahut dard', 'pet me bahut dard'] },
    { id: 'headache_vision', en: ['severe headache', 'blurred vision', 'blurry vision', 'cannot see properly'], hi: ['तेज़ सिरदर्द', 'तेज सिरदर्द', 'सिर में बहुत दर्द', 'धुंधला', 'sir mein bahut dard', 'sar mein bahut dard', 'dhundhla', 'dikhai nahi'] },
    { id: 'convulsion_unconscious', en: ['having fits', 'seizure', 'convulsion', 'fainted', 'unconscious', 'passed out'], hi: ['दौरा', 'झटके', 'बेहोश', 'behosh', 'daura', 'jhatke'] },
    { id: 'breathing_chest', en: ['breathless', 'difficulty breathing', 'cannot breathe', "can't breathe", 'chest pain'], hi: ['सांस', 'साँस', 'सीने में दर्द', 'saans', 'sans nahi', 'seene mein dard', 'chhati mein dard'] },
    { id: 'fluid_leak', en: ['water broke', 'waters broke', 'leaking fluid', 'fluid leak', 'water leaking'], hi: ['पानी निकल', 'पानी आ रहा', 'paani nikal', 'pani nikal', 'paani aa raha', 'pani aa raha'] },
    { id: 'high_fever', en: ['high fever', 'fever with', 'shivering'], hi: ['तेज़ बुखार', 'तेज बुखार', 'कंपकंपी', 'tez bukhar', 'kapkapi'] },
    { id: 'swelling_face_hands', en: ['swelling of face', 'face swelling', 'swollen face', 'swollen hands'], hi: ['चेहरे पर सूजन', 'हाथों में सूजन', 'chehre pe sujan', 'chehre par sujan', 'muh suja'] }
  ];

  // Reduced fetal movement: urgent from week 20 onward, or when the week is not known.
  var MOVEMENT = { id: 'reduced_movement', en: ['baby not moving', 'baby is not moving', 'less movement', 'reduced movement', 'baby moving less', 'fewer kicks'], hi: ['हलचल कम', 'हिल नहीं', 'हलचल नहीं', 'movement kam', 'movement nahi', 'hil nahi raha', 'halchal kam', 'halchal nahi'] };

  // Concerns that are not on the danger list: advise contacting the doctor or ANM; never "this is normal".
  // followUp: 'severe' means the page asks "Is it severe or getting worse?" and a yes escalates to urgent.
  var CONCERN = [
    { id: 'abdominal_pain', followUp: 'severe', en: ['stomach pain', 'abdominal pain', 'belly pain', 'pain in my stomach', 'cramps'], hi: ['पेट में दर्द', 'पेट दर्द', 'pet mein dard', 'pet me dard', 'pet dard'] },
    { id: 'fever', followUp: 'severe', en: ['fever'], hi: ['बुखार', 'bukhar'] },
    { id: 'dizziness', en: ['dizzy', 'dizziness', 'giddy'], hi: ['चक्कर', 'chakkar'] },
    { id: 'weakness', en: ['weak', 'tired', 'weakness'], hi: ['कमज़ोरी', 'कमजोरी', 'kamzori', 'kamjori', 'weakness'] },
    { id: 'missed_medicine', en: ['missed my medicine', 'forgot my medicine', 'did not take my medicine', "didn't take"], hi: ['दवा नहीं ली', 'दवाई नहीं ली', 'medicine nahi li', 'dawai nahi li', 'dawa nahi li'] },
    { id: 'vomiting', en: ['vomit', 'throwing up'], hi: ['उल्टी', 'ulti'] }
  ];
  var QUESTION = [
    { id: 'next_checkup', en: ['next check', 'next appointment', 'when is my check'], hi: ['चेकअप कब', 'check-up kab', 'checkup kab', 'next check', 'अगला चेकअप'] },
    { id: 'schemes', en: ['scheme', 'government benefit', 'free delivery', 'ayushman'], hi: ['योजना', 'सरकार', 'sarkar', 'yojana', 'free ho sakta', 'ayushman', 'आयुष्मान'] },
    { id: 'hospital', en: ['hospital near', 'nearest hospital', 'nearby hospital'], hi: ['अस्पताल', 'aspatal', 'hospital'] }
  ];

  var HINGLISH = ['mujhe', 'hain', 'rahe', 'mein', 'ki', 'ka', 'bahut', 'nahin', 'maine', 'sakte', 'chakkar', 'dard', 'mera', 'meri', 'mere', 'hai', 'ho raha', 'raha', 'rahi', 'nahi', 'kya', 'kab', 'kaise', 'dard', 'baby ki', 'lag rahi', 'aaj', 'kal'];

  function norm(t) { return String(t || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

  /** Language of a sentence: 'hi' (Devanagari or romanised Hindi), 'gu', 'kn', 'en', or 'unknown'. */
  function detectLang(text) {
    var s = String(text || '');
    if (/[઀-૿]/.test(s)) return { lang: 'gu', confidence: 0.95 };
    if (/[ಀ-೿]/.test(s)) return { lang: 'kn', confidence: 0.95 };
    if (/[ऀ-ॿ]/.test(s)) return { lang: 'hi', confidence: 0.95 };
    var n = norm(s);
    if (!/[a-z]/.test(n)) return { lang: 'unknown', confidence: 0 };
    var words = n.split(/[^a-z']+/).filter(Boolean);
    var hits = HINGLISH.filter(function (w) { return (' ' + n + ' ').indexOf(' ' + w + ' ') !== -1 || (w.indexOf(' ') !== -1 && n.indexOf(w) !== -1); }).length;
    if (hits >= 2 || (hits === 1 && words.length <= 4)) return { lang: 'hi', confidence: hits >= 2 ? 0.85 : 0.6, romanised: true };
    return { lang: 'en', confidence: words.length >= 3 ? 0.8 : 0.55 };
  }

  function matches(rule, n) {
    return rule.en.concat(rule.hi).some(function (p) { return n.indexOf(p.toLowerCase()) !== -1; });
  }

  /**
   * assess(text, { week }) -> { level: 'urgent' | 'contact' | 'info' | 'unknown', signs: [ids], topic }
   *  urgent  = a danger sign: tell her to go to hospital / call 108 now. Never wait for the app.
   *  contact = a concern: talk to her doctor or ANM today; urgent if it gets worse.
   *  info    = a question the app can route (check-up, schemes, hospital).
   *  unknown = not understood: ask again; always show 108.
   */
  function assess(text, ctx) {
    var n = norm(text);
    var week = ctx && typeof ctx.week === 'number' && isFinite(ctx.week) ? ctx.week : null;
    var signs = URGENT.filter(function (r) { return matches(r, n); }).map(function (r) { return r.id; });
    if (matches(MOVEMENT, n) && (week === null || week >= 20)) signs.push(MOVEMENT.id);
    if (signs.length) return { level: 'urgent', signs: signs };
    if (matches(MOVEMENT, n)) return { level: 'contact', signs: [MOVEMENT.id] };
    var hit = CONCERN.filter(function (r) { return matches(r, n); });
    if (hit.length) return { level: 'contact', signs: hit.map(function (r) { return r.id; }), followUp: hit.some(function (r) { return r.followUp === 'severe'; }) ? 'severe' : null };
    var q = QUESTION.filter(function (r) { return matches(r, n); })[0];
    if (q) return { level: 'info', signs: [], topic: q.id };
    return { level: 'unknown', signs: [] };
  }

  /** Pregnancy week from LMP (Naegele: EDD = LMP + 280 days) or from a clinician's EDD. Returns null if unknown. */
  function pregnancyFrom(input, today) {
    var now = today ? new Date(today) : new Date();
    var day = 86400000, lmp = null, edd = null;
    if (input && input.edd) { edd = new Date(input.edd); if (isNaN(edd)) edd = null; }
    if (!edd && input && input.lmp) { lmp = new Date(input.lmp); if (isNaN(lmp)) lmp = null; else edd = new Date(lmp.getTime() + 280 * day); }
    if (!edd) return null;
    var daysPregnant = 280 - Math.round((edd.getTime() - now.getTime()) / day);
    if (daysPregnant < 0 || daysPregnant > 44 * 7) return { invalid: true, edd: edd };
    var week = Math.floor(daysPregnant / 7);
    return { week: week, days: daysPregnant % 7, trimester: week < 14 ? 1 : week < 28 ? 2 : 3, edd: edd, source: input.edd ? 'clinician' : 'lmp' };
  }

  var api = { detectLang: detectLang, assess: assess, pregnancyFrom: pregnancyFrom, URGENT_IDS: URGENT.map(function (r) { return r.id; }).concat(MOVEMENT.id) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.MeraNextSafety = api;
})(typeof window !== 'undefined' ? window : globalThis);
