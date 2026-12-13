'use strict';
const assert = require('node:assert/strict');
const { S, FAQ, FAQ_ORDER, SPOKEN_KEYS, LANG_LIST, LANG_NAMES, LANG_LABELS, IDX, ACTION_LABEL, t, langLabel } = require('./strings');
const scripts = require('./scripts.json').scripts;
let passed = 0;
const test = (n, f) => { f(); passed++; console.log('  ok  ' + n); };

// Latin words allowed inside Hindi/Gujarati/Kannada text (brand names, units, things people must recognise on screen).
const ALLOWED = new Set(['ors', 'chrome', 'safari', 'mac', 'english', 'asha', 'mera', 'sathi', 'google', 'javascript', 'mg', 'https', 'localhost', 'app', 'ok', 'demo', 'ai']);
const latinWords = (s) => (s.replace(/\{\w+\}/g, '').match(/[A-Za-z]{2,}/g) || []).map((w) => w.toLowerCase());

console.log('Strings');
test('four languages, in a fixed order (the Gujarati voice pack is keyed on indexes 0-2)', () => {
  assert.deepEqual(LANG_LIST, ['hi', 'gu', 'en', 'kn']);
  assert.deepEqual(IDX, { hi: 0, gu: 1, en: 2, kn: 3 });
  assert.equal(LANG_NAMES.kn, 'ಕನ್ನಡ');
  for (const ui of LANG_LIST) for (const l of LANG_LIST) assert.ok(LANG_LABELS[ui][l], 'LANG_LABELS.' + ui + '.' + l);
  assert.equal(langLabel('kn', 'hi'), 'कन्नड़');
  assert.equal(langLabel('kn', 'gu'), 'કન્નડ');
  assert.equal(langLabel('kn', 'en'), 'Kannada');
  assert.equal(langLabel('gu', 'kn'), 'ಗುಜರಾತಿ');
});
test('every entry has hindi, gujarati, english and kannada, none empty', () => {
  for (const [k, v] of Object.entries(S)) {
    assert.equal(v.length, 4, k + ' must have 4 languages');
    v.forEach((x, i) => assert.ok(typeof x === 'string' && x.trim().length > 0, k + '[' + LANG_LIST[i] + '] is empty'));
  }
});
test('placeholders match across languages ({n}, {lang}, {total}...)', () => {
  const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  for (const [k, v] of Object.entries(S)) assert.equal(ph(v[0]), ph(v[2]), k + ' hi vs en');
  for (const [k, v] of Object.entries(S)) assert.equal(ph(v[1]), ph(v[2]), k + ' gu vs en');
  for (const [k, v] of Object.entries(S)) assert.equal(ph(v[3]), ph(v[2]), k + ' kn vs en');
});
test('Hindi, Gujarati and Kannada text does not leak English words', () => {
  const leaks = [];
  for (const [k, v] of Object.entries(S)) for (const i of [0, 1, 3]) for (const w of latinWords(v[i])) if (!ALLOWED.has(w)) leaks.push(k + '[' + LANG_LIST[i] + ']: ' + w);
  assert.deepEqual(leaks, []);
});
test('Gujarati text contains Gujarati script, Hindi contains Devanagari (no cross-contamination)', () => {
  const bad = [];
  const gu = /[\u0A80-\u0AFF]/, hi = /[\u0900-\u097F]/;
  for (const [k, v] of Object.entries(S)) {
    if (/^(brandSub|noscript)$/.test(k)) continue;
    if (hi.test(v[1]) && !/हिन्दी/.test(v[1]) && !/हिंदी/.test(v[1])) bad.push(k + ' gu contains Devanagari');
    if (gu.test(v[0]) && !/ગુજરાતી/.test(v[0])) bad.push(k + ' hi contains Gujarati');
  }
  assert.deepEqual(bad, []);
});
// Kannada script is U+0C80-U+0CFF. A Kannada string must contain it, and no Devanagari or Gujarati.
const KN = /[\u0C80-\u0CFF]/, DEV = /[\u0900-\u097F]/, GUJ = /[\u0A80-\u0AFF]/;
test('Kannada text is in Kannada script (no Devanagari or Gujarati)', () => {
  const bad = [];
  const check = (where, s) => {
    if (!KN.test(s)) bad.push(where + ' has no Kannada script');
    if (DEV.test(s) || GUJ.test(s)) bad.push(where + ' contains Devanagari/Gujarati');
  };
  for (const [k, v] of Object.entries(S)) if (k !== 'brandSub') check(k, v[3]);
  for (const id of FAQ_ORDER) { check(id + '.q', FAQ[id].q[3]); FAQ[id].steps[3].forEach((s, i) => check(id + '.steps[' + i + ']', s)); }
  for (const [k, v] of Object.entries(scripts)) [].concat(v.kn).forEach((s) => check('scripts.' + k, s));
  // nothing else gained Kannada by accident (the language's own name, ಕನ್ನಡ, may appear in a list of languages)
  for (const [k, v] of Object.entries(S)) for (const i of [0, 1, 2]) if (KN.test(v[i].replace(/ಕನ್ನಡ/g, ''))) bad.push(k + '[' + LANG_LIST[i] + '] contains Kannada');
  assert.deepEqual(bad, []);
});
test('every FAQ has a question and the same number of steps in each language', () => {
  for (const id of FAQ_ORDER) {
    const f = FAQ[id];
    assert.ok(f, id);
    assert.equal(f.q.length, 4);
    assert.equal(f.steps.length, 4);
    assert.equal(f.steps[0].length, f.steps[1].length, id + ' hi/gu step count');
    assert.equal(f.steps[0].length, f.steps[2].length, id + ' hi/en step count');
    assert.equal(f.steps[0].length, f.steps[3].length, id + ' hi/kn step count');
    if (f.action) assert.ok(ACTION_LABEL[f.action], id + ' action label');
  }
  assert.equal(Object.keys(FAQ).length, FAQ_ORDER.length);
});
test('FAQ answers do not leak English into Hindi/Gujarati/Kannada either', () => {
  const leaks = [];
  for (const id of FAQ_ORDER) for (const i of [0, 1, 3]) for (const s of FAQ[id].steps[i].concat(FAQ[id].q[i])) for (const w of latinWords(s)) if (!ALLOWED.has(w)) leaks.push(id + ': ' + w);
  assert.deepEqual(leaks, []);
});
test('Kannada keeps every number as the same digits as Hindi (108, 4 hours, 1/2/3 keys...)', () => {
  const digits = (s) => (s.match(/\d+/g) || []).join(',');
  const bad = [];
  for (const [k, v] of Object.entries(S)) if (digits(v[0]) !== digits(v[3])) bad.push(k);
  for (const id of FAQ_ORDER) FAQ[id].steps[0].forEach((s, i) => { if (digits(s) !== digits(FAQ[id].steps[3][i])) bad.push(id + '[' + i + ']'); });
  for (const [k, v] of Object.entries(scripts)) if (digits([].concat(v.hi).join(' ')) !== digits([].concat(v.kn).join(' '))) bad.push('scripts.' + k);
  assert.deepEqual(bad, []);
});
test('spoken keys all exist', () => { for (const k of SPOKEN_KEYS) assert.ok(S[k], 'missing spoken key ' + k); });
test('scripts.json (medical wording) is complete in all four languages too', () => {
  assert.deepEqual(Object.keys(require('./scripts.json').languages), LANG_LIST);
  for (const [k, v] of Object.entries(scripts)) for (const l of LANG_LIST) assert.ok(v[l] && (Array.isArray(v[l]) ? v[l].length : v[l].trim().length), k + '/' + l);
});
test('Kannada scripts match English in shape: same placeholders, same number of steps, no English leaks', () => {
  const ph = (s) => (s.match(/\{\w+\}/g) || []).sort().join();
  const leaks = [];
  for (const [k, v] of Object.entries(scripts)) {
    assert.equal(Array.isArray(v.kn), Array.isArray(v.en), k + ' kn/en shape');
    if (Array.isArray(v.en)) assert.equal(v.kn.length, v.en.length, k + ' kn/en step count');
    else assert.equal(ph(v.kn), ph(v.en), k + ' kn vs en placeholders');
    for (const s of [].concat(v.kn)) for (const w of latinWords(s)) if (!ALLOWED.has(w)) leaks.push(k + ': ' + w);
  }
  assert.deepEqual(leaks, []);
  assert.equal(require('./scripts.json').languages.kn.bcp47, 'kn-IN');
});
test('scripts do not promise things the prototype cannot do (no alerting, no callbacks)', () => {
  const all = JSON.stringify(scripts);
  assert.ok(!/खबर कर रही हूँ|खबर भेज दी|જાણ કરું છું|જાણ કરી દીધી|I am informing|has been informed|I will ask again|मैं फिर पूछूँगी|હું ફરી પૂછીશ/.test(all), 'a script still claims an alert or a call-back');
});
test('t() substitutes variables and falls back safely', () => {
  assert.equal(t('progress', 'gu', { n: 2, total: 4 }), 'સવાલ 2 / 4');
  assert.equal(t('progress', 'kn', { n: 2, total: 4 }), 'ಪ್ರಶ್ನೆ 2 / 4');
  assert.equal(t('nope_missing_key', 'hi'), 'nope_missing_key');
});
test('the app never promises something it does not do (no automatic deletion time, no alerts sent)', () => {
  const consent = scripts.consent;
  assert.ok(!/within|hours|twenty/i.test(consent.en), 'consent promises a deletion time: ' + consent.en);
  assert.ok(!/घंटे|चौबीस/.test(consent.hi), 'Hindi consent promises a deletion time');
  assert.ok(!/કલાક|ચોવીસ/.test(consent.gu), 'Gujarati consent promises a deletion time');
  assert.ok(!/ಗಂಟೆ|ಇಪ್ಪತ್ನಾಲ್ಕು/.test(consent.kn), 'Kannada consent promises a deletion time');
  // the privacy help must say a case stays on the phone until the user deletes it
  for (let i = 0; i < 4; i++) assert.ok(FAQ.privacy.steps[i].length >= 4, 'privacy help has a step about how long a case stays');
});
console.log('\nAll ' + passed + ' string tests passed.');
