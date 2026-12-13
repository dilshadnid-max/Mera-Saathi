'use strict';
/**
 * Keyless extractor: speech transcript -> structured fields.
 *
 * Works in Hindi, Gujarati, Kannada, English and romanised Hinglish/Gujlish/Kannada with no API key.
 * It is deliberately simple and deterministic. An LLM adapter can replace it later,
 * but the prototype never depends on one.
 *
 * Output: { lang, fields: { name: { value, confidence } }, emergency, languageCommand, tokens }
 */

const { isEmergency } = require('./triage');

// ---------- normalisation ----------

function normalise(text) {
  let t = String(text || '').toLowerCase().normalize('NFD');
  t = t.replace(/[\u093C\u0ABC\u0CBC]/g, ''); // nukta (ज़ -> ज; also Gujarati and Kannada)
  t = t.normalize('NFC');
  t = t.replace(/\u0901/g, '\u0902').replace(/\u0A81/g, '\u0A82'); // chandrabindu -> anusvara
  t = t.replace(/[\u0966-\u096F]/g, (d) => String(d.charCodeAt(0) - 0x0966)); // Devanagari digits
  t = t.replace(/[\u0AE6-\u0AEF]/g, (d) => String(d.charCodeAt(0) - 0x0AE6)); // Gujarati digits
  t = t.replace(/[\u0CE6-\u0CEF]/g, (d) => String(d.charCodeAt(0) - 0x0CE6)); // Kannada digits
  return t;
}

function tokenise(norm) {
  return norm.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
}

// ---------- vocabulary (all in normalised form) ----------

const NUMBER_WORDS = {
  // Hindi, romanised
  ek: 1, do: 2, teen: 3, char: 4, chaar: 4, panch: 5, paanch: 5, chhe: 6, chhah: 6, chah: 6,
  saat: 7, sat: 7, aath: 8, ath: 8, nau: 9, das: 10, gyarah: 11, barah: 12, terah: 13,
  chaudah: 14, pandrah: 15, solah: 16, satrah: 17, atharah: 18, unnees: 19, bees: 20,
  chaubis: 24, chhattis: 36, dedh: 1.5, dhai: 2.5,
  // Gujarati, romanised
  be: 2, tran: 3, chha: 6, nav: 9, dodh: 1.5,
  // English
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10,
  eleven: 11, twelve: 12, fourteen: 14, eighteen: 18, twenty: 20,
  // Hindi, Devanagari
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'छह': 6, 'छः': 6, 'छे': 6, 'सात': 7, 'आठ': 8,
  'नौ': 9, 'दस': 10, 'ग्यारह': 11, 'बारह': 12, 'तेरह': 13, 'चौदह': 14, 'पंद्रह': 15, 'सोलह': 16,
  'सत्रह': 17, 'अठारह': 18, 'उन्नीस': 19, 'बीस': 20, 'चौबीस': 24, 'छत्तीस': 36, 'डेढ': 1.5, 'ढाई': 2.5,
  // Gujarati
  'એક': 1, 'બે': 2, 'ત્રણ': 3, 'ચાર': 4, 'પાંચ': 5, 'છ': 6, 'સાત': 7, 'આઠ': 8, 'નવ': 9, 'દસ': 10,
  'અગિયાર': 11, 'બાર': 12, 'તેર': 13, 'ચૌદ': 14, 'પંદર': 15, 'સોળ': 16, 'સત્તર': 17, 'અઢાર': 18,
  'ઓગણીસ': 19, 'વીસ': 20, 'ચોવીસ': 24, 'છત્રીસ': 36, 'દોઢ': 1.5, 'અઢી': 2.5,
  // Kannada (with common spoken short forms: ಎರಡ್, ಮೂರ್, ನಾಕು)
  'ಒಂದು': 1, 'ಒಂದ್': 1, 'ಎರಡು': 2, 'ಎರಡ್': 2, 'ಮೂರು': 3, 'ಮೂರ್': 3, 'ನಾಲ್ಕು': 4, 'ನಾಲ್ಕ್': 4, 'ನಾಕು': 4,
  'ಐದು': 5, 'ಐದ್': 5, 'ಆರು': 6, 'ಏಳು': 7, 'ಎಂಟು': 8, 'ಒಂಬತ್ತು': 9, 'ಒಂಭತ್ತು': 9, 'ಹತ್ತು': 10,
  'ಹನ್ನೊಂದು': 11, 'ಹನ್ನೆರಡು': 12, 'ಹದಿಮೂರು': 13, 'ಹದಿನಾಲ್ಕು': 14, 'ಹದಿನೈದು': 15, 'ಹದಿನಾರು': 16,
  'ಹದಿನೇಳು': 17, 'ಹದಿನೆಂಟು': 18, 'ಹತ್ತೊಂಬತ್ತು': 19, 'ಇಪ್ಪತ್ತು': 20, 'ಇಪ್ಪತ್ನಾಲ್ಕು': 24, 'ಮೂವತ್ತಾರು': 36,
  'ಒಂದೂವರೆ': 1.5, 'ಎರಡೂವರೆ': 2.5,
  // Kannada, romanised
  ondu: 1, eradu: 2, mooru: 3, muru: 3, naalku: 4, nalku: 4, aidu: 5, aaru: 6, elu: 7, entu: 8,
  ombattu: 9, hattu: 10, hanneradu: 12, hadinalku: 14, ippattu: 20, onduvare: 1.5, eraduvare: 2.5,
};

const UNITS = {
  day: {
    exact: ['din', 'dino', 'dinon', 'divas', 'diwas', 'day', 'days', 'dina', 'dinadinda', 'dinagalinda', 'dinagalu', 'dinada'],
    stems: ['दिन', 'દિવસ', 'ದಿನ'],
  },
  week: {
    exact: ['hafta', 'hafte', 'hafton', 'haftey', 'week', 'weeks', 'athvadiya', 'athwadiya', 'vaara', 'vaaradinda', 'vaaragalinda'],
    stems: ['हफ्त', 'सप्ताह', 'અઠવાડિ', 'ವಾರ'],
  },
  month: {
    exact: ['mahina', 'mahine', 'mahinon', 'mahino', 'mahinaa', 'month', 'months', 'maas', 'mas', 'tingalu', 'tingala', 'thingalu', 'thingala', 'tingalinda'],
    stems: ['महीन', 'महिन', 'મહિન', 'મહીન', 'मास', 'માસ', 'ತಿಂಗಳ'],
  },
  year: {
    exact: ['saal', 'saalon', 'sal', 'salon', 'year', 'years', 'yr', 'yrs', 'baras', 'varsh', 'varas', 'varsha', 'varshada'],
    stems: ['साल', 'वर्ष', 'बरस', 'વર્ષ', 'વરસ', 'ವರ್ಷ', 'ವರುಷ'],
  },
};

const AGE_MARKERS = new Set(['ka', 'ki', 'ke', 'का', 'की', 'के', 'નું', 'ની', 'નો', 'old']);
// Kannada marks "old" on the unit itself (genitive): "ಎರಡು ದಿನದ ಮಗು" = a 2-day-old baby, while
// "ಎರಡು ದಿನದಿಂದ" = for 2 days. Only these exact genitive forms mean age.
const KN_AGE_UNIT_FORMS = new Set(['ದಿನದ', 'ವಾರದ', 'dinada']);

const KW = {
  blood: ['khoon', 'khun', 'blood', 'lohi', 'खून', 'रक्त', 'લોહી', 'ರಕ್ತ', 'rakta', 'raktha'],
  fever: ['bukhar', 'bukhaar', 'tav', 'taav', 'fever', 'temperature', 'बुखार', 'તાવ', 'ಜ್ವರ', 'jvara', 'jwara'],
  vomit: ['ulti', 'ultee', 'vomit', 'vomiting', 'vomited', 'उल्टी', 'उलटी', 'ઊલટી', 'ઉલટી', 'ವಾಂತಿ', 'vanti', 'vaanti', 'vanthi', 'vaanthi'],
  everything: [
    'sab', 'sabkuch', 'sara', 'har', 'everything', 'all', 'badhu', 'badhun', 'सब', 'सारा', 'हर', 'બધું', 'બધુ', 'દરેક',
    'ಎಲ್ಲ', 'ಏನೇ', 'ಏನು', 'ella', 'ellaa', 'ellavu', 'ellavannu',
  ],
  sleepy: [
    'sust', 'susti', 'behosh', 'dheela', 'dhila', 'sleepy', 'limp', 'lethargic', 'unconscious',
    'सुस्त', 'सुस्ती', 'बेहोश', 'ढीला', 'ढीली', 'સુસ્ત', 'બેભાન', 'ઢીલ',
    // Kannada: tired/weak, dull, limp/drooping, fainted. Plain "sleep" (ನಿದ್ದೆ) is handled separately below.
    'ಸುಸ್ತ', 'ಸುಸ್ತು', 'ಮಂಕು', 'ಮಂಕಾಗ', 'ನಿತ್ರಾಣ', 'ಜೋತು', 'ಜೋಲು', 'ಸಡಿಲ', 'ಮೂರ್ಛೆ', 'ಮೂರ್ಚೆ', 'ಎಬ್ಬಿಸ',
    'sustu', 'susthu', 'manku', 'nitrana',
  ],
  drinkWord: [
    'paani', 'pani', 'doodh', 'dudh', 'water', 'milk', 'kuch', 'anything',
    'पानी', 'दूध', 'कुछ', 'પાણી', 'દૂધ', 'કંઈ', 'કાંઈ',
    'ನೀರು', 'ನೀರನ್ನ', 'ಹಾಲು', 'ಹಾಲನ್ನ', 'ಎದೆಹಾಲ', 'ಏನೂ', 'ಏನನ್ನೂ', 'neeru', 'niru', 'haalu', 'halu', 'enoo',
  ],
  drinkVerb: [
    'pi', 'pee', 'peeta', 'pita', 'peena', 'drink', 'drinking', 'drank', 'le', 'leta', 'lena',
    'पी', 'पीता', 'पीती', 'पीते', 'पीना', 'पिता', 'ले', 'लेता', 'लेती', 'પી', 'પીતું', 'પીવું', 'લે', 'લેતું',
    'ಕುಡಿ', 'ಕುಡೀ', 'kudi', 'kudee',
  ],
  urine: ['peshab', 'pesab', 'urine', 'पेशाब', 'પેશાબ', 'ಮೂತ್ರ', 'ಉಚ್ಚೆ', 'mootra', 'muthra', 'mutra', 'uchche'],
  eyes: ['dhans', 'dhansi', 'sunken', 'धंस', 'धस', 'ઊંડી', 'ಗುಳಿ', 'guli'],
  // Kannada words whose NEGATION is the danger sign: "ಪ್ರಜ್ಞೆ ಇಲ್ಲ" (not conscious), "ಎಚ್ಚರ ಇಲ್ಲ" (not awake).
  awake: ['ಪ್ರಜ್ಞೆ', 'ಎಚ್ಚರ', 'prajne', 'prajnye', 'echchara', 'echara'],
  // Kannada "sleep": only a danger sign when it is "too much" sleep, never "sleeping well".
  sleep: ['ನಿದ್ದೆ', 'ನಿದ್ರೆ', 'nidde', 'nidre'],
  tooMuch: ['ತುಂಬಾ', 'ತುಂಬ', 'ಜಾಸ್ತಿ', 'ಅತಿಯಾಗಿ', 'ಯಾವಾಗಲೂ', 'ಬರೀ', 'thumba', 'tumba', 'jaasti', 'jasti'],
};

// Negation after a keyword ("khoon nahi aa raha") and before it ("no blood", "bina khoon").
const NEG_AFTER = new Set([
  'nahi', 'nahin', 'nhi', 'nai', 'na', 'not', 'no', 'never',
  'नहीं', 'नही', 'नहि', 'ना', 'નથી', 'નહિ', 'નહીં', 'નહી', 'ના', 'nathi',
  'ಇಲ್ಲ', 'ಇಲ್ಲಾ', 'ಇಲ್ಲದೆ', 'ಅಲ್ಲ', 'illa', 'illaa', 'illade', 'alla',
]);
const NEG_BEFORE = new Set(['no', 'not', 'without', 'bina', 'बिना', 'વગર', 'વિના']);

// Kannada usually negates with a SUFFIX on the verb or noun: ಕುಡಿಯುತ್ತಿಲ್ಲ (is not drinking), ಆಗಿಲ್ಲ (has not
// happened), ಜ್ವರವಿಲ್ಲ (no fever), ಕುಡಿಯಲ್ಲ, ರಕ್ತವಿಲ್ಲದೆ. Only Kannada-script tokens can match, so Hindi,
// Gujarati and English behave exactly as before. "ಎಲ್ಲ/ಎಲ್ಲಾ" (all) ends in ಲ್ಲ too but is not matched.
const KN_NEG_SUFFIX = /(\u0CBF\u0CB2\u0CCD\u0CB2|\u0C87\u0CB2\u0CCD\u0CB2|\u0C85\u0CB2\u0CCD\u0CB2|\u0CAF\u0CB2\u0CCD\u0CB2)(\u0CBE|\u0CA6\u0CC6)?$/; // (ಿಲ್ಲ|ಇಲ್ಲ|ಅಲ್ಲ|ಯಲ್ಲ)(ಾ|ದೆ)?
const KN_NEG_SUFFIX_ROMAN = /^[a-z]{3,}(illa|illade)$/; // kudiyuttilla, aagilla, jvaravilla
function knNegSuffix(tok) {
  return KN_NEG_SUFFIX.test(tok) || KN_NEG_SUFFIX_ROMAN.test(tok);
}
/** true if this token is a negation word, or (Kannada) carries a negative suffix. */
function isNeg(tok) {
  return NEG_AFTER.has(tok) || (tok !== undefined && knNegSuffix(tok));
}

const YES = new Set([
  'haan', 'han', 'ha', 'haa', 'haanji', 'hanji', 'ji', 'jee', 'yes', 'yeah', 'yep', 'sahi', 'theek',
  'हां', 'हा', 'हांजी', 'जी', 'सही', 'ठीक', 'હા', 'હાજી', 'જી', 'બરાબર', 'સાચું',
  'ಹೌದು', 'ಹೌದೌದು', 'ಹೂಂ', 'ಹೂ', 'ಹುಂ', 'ಹಾಂ', 'ಹಾ', 'ಸರಿ', 'ಆಯ್ತು', 'ಆಯಿತು', 'houdu', 'haudu', 'howdu', 'sari',
]);
const NO = new Set([
  'nahi', 'nahin', 'nhi', 'na', 'no', 'nope', 'naa', 'nathi', 'nai',
  'नहीं', 'नही', 'नहि', 'ना', 'ના', 'નથી', 'નહિ', 'નહીં', 'નહી',
  'ಇಲ್ಲ', 'ಇಲ್ಲಾ', 'ಬೇಡ', 'ಅಲ್ಲ', 'illa', 'illaa', 'beda', 'alla',
]);

const LANGUAGE_WORDS = {
  gu: ['gujarati', 'gujrati', 'ગુજરાતી', 'गुजराती'],
  hi: ['hindi', 'हिंदी', 'हिन्दी', 'હિન્દી', 'હિંદી'],
  en: ['english', 'angrezi', 'अंग्रेजी', 'अंग्रेज़ी', 'अंग्रेडी', 'અંગ્રેજી', 'ઇંગ્લિશ', 'इंग्लिश'],
  kn: ['kannada', 'kannad', 'ಕನ್ನಡ', 'ಕನ್ನಡದಲ್ಲಿ', 'ಕನ್ನಡದಲ್ಲೇ', 'ಕನ್ನಡಕ್ಕೆ', 'कन्नड', 'કન્નડ'],
};
// Other languages named in Kannada script (exact tokens only: "ಹಿಂದಿನ" means "previous", not Hindi).
LANGUAGE_WORDS.hi.push('ಹಿಂದಿ', 'ಹಿಂದಿಯಲ್ಲಿ', 'ಹಿಂದಿಗೆ');
LANGUAGE_WORDS.gu.push('ಗುಜರಾತಿ', 'ಗುಜರಾತಿಯಲ್ಲಿ', 'ಗುಜರಾತಿಗೆ');
LANGUAGE_WORDS.en.push('ಇಂಗ್ಲಿಷ್', 'ಇಂಗ್ಲೀಷ್', 'ಇಂಗ್ಲಿಷಿನಲ್ಲಿ');

const BOOLEAN_FIELDS = new Set(['danger_sign', 'blood', 'vomiting_everything', 'better']);
const NUMERIC_FIELDS = new Set(['days', 'age_months']);

// ---------- helpers ----------

function matchesKw(tok, list) {
  for (const k of list) {
    if (tok === k) return true;
    if (k.length >= 4 && tok.startsWith(k)) return true;
  }
  return false;
}

function firstIndex(tokens, list) {
  for (let i = 0; i < tokens.length; i++) if (matchesKw(tokens[i], list)) return i;
  return -1;
}

function numberAt(tok) {
  if (tok === undefined) return null;
  if (/^\d+$/.test(tok)) return parseInt(tok, 10);
  return Object.prototype.hasOwnProperty.call(NUMBER_WORDS, tok) ? NUMBER_WORDS[tok] : null;
}

function unitOf(tok) {
  if (!tok) return null;
  for (const [unit, def] of Object.entries(UNITS)) {
    if (def.exact.includes(tok)) return unit;
    if (def.stems.some((s) => tok.startsWith(s))) return unit;
  }
  return null;
}

function round1(n) {
  return Math.round(n * 10) / 10;
}

// Set of token positions that are a keyword of any kind (negation windows stop there).
function keywordPositions(tokens) {
  const lists = [KW.blood, KW.fever, KW.vomit, KW.sleepy, KW.urine, KW.eyes];
  const pos = new Set();
  tokens.forEach((t, i) => {
    if (lists.some((l) => matchesKw(t, l))) pos.add(i);
  });
  return pos;
}

function negatedAfter(tokens, i, kwPos) {
  for (let j = i + 1; j <= Math.min(tokens.length - 1, i + 3); j++) {
    if (kwPos.has(j)) break;
    if (isNeg(tokens[j])) return true;
  }
  return false;
}

function negatedBefore(tokens, i) {
  for (let j = Math.max(0, i - 2); j < i; j++) if (NEG_BEFORE.has(tokens[j])) return true;
  return false;
}

// ---------- language ----------

const MARK = {
  gu: new Set(['chhe', 'nathi', 'thay', 'thayu', 'divas', 'divasthi', 'balak', 'shu', 'ketla', 'mahino', 'tamne', 'amne', 'mane']),
  hi: new Set(['hai', 'hain', 'nahi', 'nahin', 'din', 'se', 'raha', 'rahi', 'rahe', 'bachcha', 'bacha', 'baccha', 'bachchi', 'ko', 'ka', 'ki', 'ke', 'mera', 'meri', 'kar', 'hoon', 'dast', 'bukhar', 'khoon', 'ulti', 'haan', 'ji', 'kal', 'aaj', 'mahine', 'saal']),
  en: new Set(['the', 'is', 'are', 'has', 'have', 'since', 'days', 'day', 'child', 'baby', 'fever', 'blood', 'my', 'he', 'she', 'and', 'not', 'yes', 'vomiting', 'diarrhoea', 'diarrhea', 'loose', 'motions', 'months', 'month', 'year', 'old', 'from']),
  // romanised Kannada: words that do not occur in the other three sets
  kn: new Set(['ide', 'illa', 'dina', 'dinadinda', 'dinagalinda', 'magu', 'maguvige', 'maguvina', 'jvara', 'jwara', 'bedhi', 'bhedi', 'bedi', 'vanti', 'vaanti', 'rakta', 'raktha', 'houdu', 'haudu', 'neeru', 'haalu', 'tingalu', 'tingala', 'varsha', 'kudiyuttilla', 'aagide', 'aagtide', 'agtide', 'swalpa', 'tumba', 'thumba', 'nanna', 'nange', 'nanage', 'yenu', 'hege', 'yaake', 'beda', 'aagilla', 'mooru', 'eradu', 'ondu']),
};

function detectLang(raw, tokens) {
  let dev = 0;
  let guj = 0;
  let kan = 0;
  let lat = 0;
  for (const ch of String(raw || '')) {
    const c = ch.codePointAt(0);
    if (c >= 0x0900 && c <= 0x097f) dev++;
    else if (c >= 0x0a80 && c <= 0x0aff) guj++;
    else if (c >= 0x0c80 && c <= 0x0cff) kan++;
    else if (/[a-z]/i.test(ch)) lat++;
  }
  if (dev + guj + kan > 0 && dev + guj + kan >= lat) {
    if (kan > dev && kan > guj) return 'kn';
    return dev >= guj ? 'hi' : 'gu';
  }
  if (lat === 0) return null;
  const score = { gu: 0, hi: 0, en: 0, kn: 0 };
  for (const t of tokens) for (const l of Object.keys(score)) if (MARK[l].has(t)) score[l] += 1;
  const best = Object.entries(score).sort((a, b) => b[1] - a[1]);
  if (best[0][1] > 0 && best[0][1] > best[1][1]) return best[0][0];
  return null;
}

function languageCommand(tokens) {
  if (tokens.length === 0 || tokens.length > 5) return null;
  for (const [lang, words] of Object.entries(LANGUAGE_WORDS)) {
    if (tokens.some((t) => words.includes(t))) return lang;
  }
  return null;
}

// ---------- extraction ----------

function extractQuantities(tokens, expecting, set) {
  let gotDays = false;
  let gotAge = false;

  for (let i = 0; i < tokens.length; i++) {
    const n = numberAt(tokens[i]);
    if (n === null) continue;
    const unit = unitOf(tokens[i + 1]);
    if (!unit) continue;
    const marker = tokens[i + 2];

    const ageForm = AGE_MARKERS.has(marker) || KN_AGE_UNIT_FORMS.has(tokens[i + 1]);
    if (unit === 'day') {
      if (expecting === 'age_months' || (ageForm && expecting !== 'days')) {
        set('age_months', round1(n / 30), 0.8);
        gotAge = true;
      } else {
        set('days', Math.round(n), 0.92);
        gotDays = true;
      }
    } else if (unit === 'week') {
      if (expecting === 'age_months' || (KN_AGE_UNIT_FORMS.has(tokens[i + 1]) && expecting !== 'days')) {
        set('age_months', round1((n * 7) / 30), 0.8);
        gotAge = true;
      } else {
        set('days', Math.round(n * 7), 0.9);
        gotDays = true;
      }
    } else if (unit === 'month') {
      if (expecting === 'days') {
        set('days', Math.round(n * 30), 0.6);
        gotDays = true;
      } else {
        set('age_months', round1(n), 0.92);
        gotAge = true;
      }
    } else if (unit === 'year') {
      set('age_months', round1(n * 12), 0.92);
      gotAge = true;
    }
  }

  // "kal se" / "aaj se" (since yesterday / today) -> about 1 day, low confidence so it is read back
  if (!gotDays && (expecting === 'days' || expecting === 'free')) {
    const kal = tokens.some((t) => ['kal', 'कल', 'કાલ', 'કાલથી', 'aaj', 'आज', 'આજ', 'આજથી', 'yesterday', 'today',
      'ನಿನ್ನೆ', 'ನಿನ್ನೆಯಿಂದ', 'ಇವತ್ತು', 'ಇವತ್ತಿನಿಂದ', 'ಇಂದು', 'ಇಂದಿನಿಂದ', 'ninne', 'ninneyinda', 'ivattu', 'ivathu', 'ivattininda'].includes(t));
    if (kal) set('days', 1, 0.6);
  }

  // Bare number answer to "how many days / months?"
  if ((expecting === 'days' || expecting === 'age_months') && !(expecting === 'days' ? gotDays : gotAge)) {
    const nums = tokens.map(numberAt).filter((n) => n !== null);
    if (nums.length >= 1 && tokens.length <= 3) {
      const n = nums[0];
      if (expecting === 'days') set('days', Math.round(n), 0.85);
      else set('age_months', round1(n), n === 1 ? 0.6 : 0.85); // a bare "1" could be one year
    }
  }
}

function extractFlags(tokens, set) {
  const kwPos = keywordPositions(tokens);

  tokens.forEach((tok, i) => {
    // Kannada can negate the keyword itself: "ಜ್ವರವಿಲ್ಲ" (no fever), "ರಕ್ತವಿಲ್ಲ" (no blood). Never true for hi/gu/en.
    const selfNeg = knNegSuffix(tok);
    if (matchesKw(tok, KW.blood)) {
      const neg = selfNeg || negatedAfter(tokens, i, kwPos) || negatedBefore(tokens, i);
      set('blood', !neg, neg ? 0.85 : 0.9);
    }
    if (matchesKw(tok, KW.fever)) {
      const neg = selfNeg || negatedAfter(tokens, i, kwPos) || negatedBefore(tokens, i);
      set('fever', !neg, neg ? 0.85 : 0.9);
    }
    if (matchesKw(tok, KW.vomit)) {
      const near = tokens.slice(Math.max(0, i - 3), i + 4);
      const every = near.some((t) => matchesKw(t, KW.everything));
      const neg = selfNeg || negatedAfter(tokens, i, kwPos) || negatedBefore(tokens, i);
      if (neg) set('vomiting_everything', false, 0.8);
      else if (every) set('vomiting_everything', true, 0.8);
    }
    if (matchesKw(tok, KW.sleepy)) {
      const neg = selfNeg || negatedAfter(tokens, i, kwPos) || negatedBefore(tokens, i);
      if (!neg) set('danger_sign', true, 0.85); // never inferred false from a partial negation
    }
    if (matchesKw(tok, KW.urine) && (selfNeg || negatedAfter(tokens, i, kwPos))) set('no_urine_6h', true, 0.7);
    if (matchesKw(tok, KW.eyes)) {
      const neg = selfNeg || negatedAfter(tokens, i, kwPos);
      if (!neg) set('sunken_eyes', true, 0.7);
    }
    // Kannada: "ಪ್ರಜ್ಞೆ ಇಲ್ಲ" / "ಎಚ್ಚರ ಇಲ್ಲ" (not conscious / not awake) is the danger sign, i.e. the NEGATED word
    if (matchesKw(tok, KW.awake) && (selfNeg || isNeg(tokens[i + 1]) || isNeg(tokens[i + 2]))) set('danger_sign', true, 0.85);
    // Kannada: "ತುಂಬಾ ನಿದ್ದೆ" (sleeping too much) is a danger sign; plain "ನಿದ್ದೆ" (sleeping) is not
    if (matchesKw(tok, KW.sleep) && i > 0 && matchesKw(tokens[i - 1], KW.tooMuch)) set('danger_sign', true, 0.85);
    // Kannada: the drinking verb itself negated: "ಮಗು ಕುಡಿಯುತ್ತಿಲ್ಲ", "ಕುಡಿಯಲು ಆಗುತ್ತಿಲ್ಲ", "ಕುಡಿಯಲು ಆಗದೆ"
    if (/^(ಕುಡಿ|ಕುಡೀ|kudi|kudee)/.test(tok)) {
      const next = tokens[i + 1] || '';
      const cannot = /^(ಆಗ|ಆಗೋ|aag|ag)/.test(next) && (isNeg(next) || /^(ಆಗದ|ಆಗೋದಿಲ್ಲ|ಆಗುವುದಿಲ್ಲ)/.test(next));
      if (selfNeg || /ಯದೆ$/.test(tok) || cannot) set('danger_sign', true, 0.85);
    }
  });

  // "paani nahi pi raha" / "kuch nahi pee raha": cannot drink -> danger sign
  tokens.forEach((tok, i) => {
    if (!matchesKw(tok, KW.drinkWord)) return;
    const window = tokens.slice(i + 1, i + 5);
    const hasNeg = window.some((t) => isNeg(t));
    const around = tokens.slice(Math.max(0, i - 1), i + 5);
    const hasVerb = around.some((t) => matchesKw(t, KW.drinkVerb));
    if (hasNeg && hasVerb) set('danger_sign', true, 0.85);
  });
}

/** Returns { value, confidence } for a yes/no answer, or null. */
function parseYesNo(text) {
  const tokens = tokenise(normalise(text));
  let first = null;
  let yes = 0;
  let no = 0;
  for (const t of tokens) {
    if (YES.has(t)) {
      yes += 1;
      if (first === null) first = true;
    } else if (NO.has(t)) {
      no += 1;
      if (first === null) first = false;
    }
  }
  if (yes + no === 0) return null;
  const mixed = yes > 0 && no > 0;
  return { value: first, confidence: mixed ? 0.5 : 0.95 };
}

function validate(fields) {
  const out = {};
  for (const [k, v] of Object.entries(fields)) {
    if (k === 'days' && !(v.value >= 0 && v.value <= 120)) continue;
    if (k === 'age_months' && !(v.value >= 0 && v.value <= 216)) continue;
    out[k] = v;
  }
  return out;
}

function extract(text, opts = {}) {
  const expecting = opts.expecting || 'free';
  const norm = normalise(text);
  const tokens = tokenise(norm);
  const result = {
    lang: detectLang(text, tokens),
    fields: {},
    emergency: isEmergency(text),
    languageCommand: languageCommand(tokens),
    tokens,
  };
  if (tokens.length === 0) return result;

  const set = (field, value, confidence) => {
    const cur = result.fields[field];
    if (!cur || cur.confidence < confidence) result.fields[field] = { value, confidence };
  };

  extractQuantities(tokens, expecting, set);
  extractFlags(tokens, set);

  if (BOOLEAN_FIELDS.has(expecting) && !result.fields[expecting]) {
    const yn = parseYesNo(text);
    if (yn) set(expecting, yn.value, yn.confidence);
  }

  result.fields = validate(result.fields);
  return result;
}

module.exports = { extract, parseYesNo, normalise, tokenise, detectLang, isNeg, knNegSuffix, BOOLEAN_FIELDS, NUMERIC_FIELDS };
