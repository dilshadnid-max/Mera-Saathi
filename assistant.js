'use strict';
/**
 * Help assistant and voice-command router. No network, no keys.
 *
 *   route("मेरा माइक काम क्यों नहीं कर रहा है?")      -> { type:'faq', id:'mic_not_working' }
 *   route("मेरा नया केस बनाओ।")                        -> { type:'cmd', cmd:'new_case' }
 *   route("નવો કેસ કેવી રીતે બનાવવો?")                 -> { type:'faq', id:'new_case' }      (a question: explain it)
 *   route("મારા જૂના કેસ બતાવો.")                      -> { type:'cmd', cmd:'cases' }
 *   route("मेरा केस कैसे डिलीट करूं?")                  -> { type:'faq', id:'delete_case' }
 *   route("इस केस को डिलीट करो")                        -> { type:'cmd', cmd:'delete' }       (the app then ASKS first)
 *   route("ನನ್ನ ಹೊಸ ಕೇಸ್ ಮಾಡಿ")                          -> { type:'cmd', cmd:'new_case' }
 *   route("ಕೇಸ್ ಹೇಗೆ ಅಳಿಸುವುದು?")                        -> { type:'faq', id:'delete_case' }
 *
 * Rule of thumb: an imperative ("create", "show", "delete") does it; a "how/why" question explains it.
 * Anything destructive is never executed here: the app always asks for a yes first.
 */

const { normalise, tokenise, parseYesNo, knNegSuffix } = require('./extract');

// All word lists are in normalised form (see extract.normalise): no nukta, anusvara instead of chandrabindu.
const W = {
  mic: ['mic', 'mike', 'microphone', 'mik', 'माइक', 'माईक', 'मायक', 'मिक', 'માઇક', 'માઈક', 'માયક', 'ಮೈಕ್', 'ಮೈಕು', 'ಮೈಕ', 'ಮೈಕ್ರೋಫೋನ್', 'ಮೈಕ್ರೊಫೋನ್'],
  broken: ['काम', 'चल', 'चलता', 'चलती', 'नहीं', 'नही', 'बंद', 'खराब', 'दिक्कत', 'समस्या', 'problem', 'issue', 'working', 'broken', 'not', 'nahi', 'nahin', 'nathi', 'kaam', 'band', 'નથી', 'ખરાબ', 'બંધ', 'કામ', 'સમસ્યા', 'ચાલતું', 'ચાલતો', 'ચાલે', 'ಕೆಲಸ', 'ಇಲ್ಲ', 'ಸಮಸ್ಯೆ', 'ತೊಂದರೆ', 'ಕೆಟ್ಟ', 'ಹಾಳಾಗ', 'ಬಂದ್', 'kelasa', 'illa'],
  perm: ['permission', 'अनुमति', 'इजाज़त', 'इजाजत', 'परमिशन', 'anumati', 'ijazat', 'allow', 'પરવાનગી', 'પરમિશન', 'ಅನುಮತಿ', 'ಪರ್ಮಿಷನ್', 'anumati', 'anumathi'],
  newer: ['नया', 'नयी', 'नई', 'नए', 'new', 'naya', 'nayi', 'nai', 'નવો', 'નવી', 'નવું', 'નવા', 'navo', 'navi', 'ಹೊಸ', 'ಹೊಸದು', 'ಹೊಸದಾಗಿ', 'ಹೊಸದೊಂದು', 'hosa'],
  kase: ['केस', 'केसेस', 'केसों', 'case', 'cases', 'kes', 'मामला', 'मामले', 'કેસ', 'કેસો', 'કેસને', 'કેસની', 'કેસમાં', 'કેસનો', 'મામલો', 'ಕೇಸ್', 'ಕೇಸು', 'ಕೇಸನ', 'ಕೇಸಿ', 'ಕೇಸ', 'ಕೇಸ್ಗಳು', 'ಪ್ರಕರಣ'],
  create: ['बनाओ', 'बनाना', 'बनाऊ', 'बनाऊं', 'बनाएं', 'बनाइए', 'बनानी', 'banao', 'banana', 'create', 'make', 'start', 'शुरू', 'शुरु', 'चालू', 'chalu', 'shuru', 'બનાવ', 'શરૂ', 'શરુ', 'કરો', 'કરવો', 'કરું', 'ಮಾಡಿ', 'ಮಾಡು', 'ಮಾಡೋಣ', 'ಮಾಡುವುದ', 'ಮಾಡೋದು', 'ಮಾಡಲಿ', 'ಮಾಡಬೇಕು', 'ಮಾಡಲು', 'ಶುರು', 'ಆರಂಭ', 'ಪ್ರಾರಂಭ', 'madi', 'shuru'],
  old: ['पुराने', 'पुराना', 'पुरानी', 'purane', 'purana', 'old', 'existing', 'पिछले', 'જૂના', 'જૂનો', 'જૂની', 'પાછલા', 'junaa', 'ಹಳೆಯ', 'ಹಳೇ', 'ಹಳೆ', 'ಹಿಂದಿನ', 'haleya', 'hale', 'hindina'],
  show: ['दिखाओ', 'दिखाना', 'दिखा', 'दिखाइए', 'बताओ', 'देखना', 'देखो', 'देखूं', 'show', 'see', 'view', 'list', 'open', 'खोलो', 'खोलना', 'dikhao', 'batao', 'dekhna', 'dekho', 'બતાવો', 'બતાવ', 'જુઓ', 'જોવા', 'ખોલો', 'batavo', 'ತೋರಿಸ', 'ನೋಡಿ', 'ನೋಡು', 'ನೋಡಲು', 'ನೋಡಬೇಕು', 'ತೆರೆ', 'torisi', 'thorisi', 'nodi'],
  dash: ['डैशबोर्ड', 'dashboard', 'dashbord', 'ડેશબોર્ડ', 'ડૅશબોર્ડ', 'ಡ್ಯಾಶ್', 'ಡ್ಯಾಶ್ಬೋರ್ಡ್', 'ಡ್ಯಾಷ್ಬೋರ್ಡ್', 'ಡ್ಯಾಷ್'],
  del: ['डिलीट', 'delete', 'हटाओ', 'हटाना', 'हटाऊं', 'हटाइए', 'हटाएं', 'मिटाओ', 'मिटाना', 'मिटाऊं', 'remove', 'erase', 'hatao', 'mitao', 'ડિલીટ', 'કાઢી', 'કાઢો', 'કાઢવો', 'હટાવો', 'ભૂંસ', 'ભૂસ', 'ભુસી', 'ಅಳಿಸ', 'ಡಿಲೀಟ್', 'ತೆಗೆದುಹಾಕ', 'ತೆಗೆದು', 'alisi', 'alisu'],
  how: ['कैसे', 'कैसा', 'तरीका', 'तरह', 'kaise', 'tarika', 'how', 'કેવી', 'કેવું', 'કેવો', 'રીતે', 'rite', 'keevi', 'ಹೇಗೆ', 'ಹ್ಯಾಗೆ', 'ಹೆಂಗೆ', 'ರೀತಿ', 'hege', 'hyage', 'henge'],
  why: ['क्यों', 'क्यूं', 'kyun', 'kyon', 'why', 'કેમ', 'શા', 'શાથી', 'ಯಾಕೆ', 'ಏಕೆ', 'ಯಾಕ್', 'yaake', 'yake'],
  help: ['मदद', 'सहायता', 'help', 'madad', 'sahayata', 'મદદ', 'સહાય', 'ಸಹಾಯ', 'ನೆರವು', 'sahaya'],
  langw: ['भाषा', 'language', 'bhasha', 'bhasa', 'ભાષા', 'ಭಾಷೆ', 'bhashe'],
  sound: ['आवाज', 'awaaz', 'awaz', 'sound', 'volume', 'वॉल्यूम', 'स्पीकर', 'speaker', 'सुनाई', 'સ્પીકર', 'અવાજ', 'સંભળાય', 'સંભળાતો', 'સંભળાતું', 'ಧ್ವನಿ', 'ದನಿ', 'ಶಬ್ದ', 'ಸದ್ದು', 'ಸೌಂಡ್', 'ವಾಲ್ಯೂಮ್', 'ಸ್ಪೀಕರ್', 'ಕೇಳಿಸ'],
  priv: ['सुरक्षित', 'privacy', 'प्राइवेसी', 'निजता', 'डेटा', 'data', 'safe', 'સુરક્ષિત', 'ગોપનીયતા', 'ડેટા', 'ಸುರಕ್ಷಿತ', 'ಗೌಪ್ಯತೆ', 'ಖಾಸಗಿ', 'ಡೇಟಾ'],
  emerg: ['108', 'emergency', 'इमरजेंसी', 'एम्बुलेंस', 'ambulance', 'हालत', 'haalat', 'खतरा', 'खतरे', 'khatra', 'बीमार', 'bimar', 'unwell', 'serious', 'हालत', 'ગંભીર', 'બીમાર', 'જોખમ', 'ખતરો', 'હાલત', 'एमरजेंसी', 'ઇમરજન્સી', 'ತುರ್ತು', 'ಆಂಬುಲೆನ್ಸ್', 'ಅಂಬುಲೆನ್ಸ್', 'ಗಂಭೀರ', 'ಅಪಾಯ', 'ಸ್ಥಿತಿ', 'ಹುಷಾರಿಲ್ಲ', 'ಕಾಯಿಲೆ'],
  urgent: ['जरूरी', 'जरुरी', 'urgent', 'important', 'तुरंत', 'તાત્કાલિક', 'જરૂરી', 'अर्जेंट', 'ತುರ್ತು', 'ಮುಖ್ಯ', 'ಅರ್ಜೆಂಟ್', 'ಜರೂರ'],
  what: ['क्या', 'kya', 'what', 'શું', 'करता', 'karta', 'કરે', 'ಏನು', 'ಏನ್', 'ಮಾಡುತ್ತದೆ', 'ಮಾಡುತ್ತೆ'],
  app: ['ऐप', 'एप', 'app', 'એપ', 'application', 'ಆ್ಯಪ', 'ಆಪ್', 'ಆ್ಯಪ್', 'ಅಪ್ಲಿಕೇಶನ್'],
  keypad: ['keypad', 'कीपैड', 'बटनवाले', 'बटन', 'साधारण', 'બટનવાળા', 'કીપેડ', 'કીપૅડ', 'basic', 'ಕೀಪ್ಯಾಡ್', 'ಬಟನ್'],
  under: ['समझ', 'samajh', 'understand', 'સમજ', 'पहचान', 'pehchan', 'recognise', 'recognize', 'ओળખ', 'ઓળખ', 'सुन', 'sun', 'સાંભળ', 'ಅರ್ಥ', 'ತಿಳಿಯ', 'ಗುರುತಿಸ', 'ಕೇಳಿಸಿಕೊಳ್ಳ'],
  seen: ['देख', 'seen', 'visited', 'જોઈ', 'જોયું', 'dekh', 'ನೋಡಿದೆ', 'ನೋಡಿದ್ದೇನೆ', 'ನೋಡಿದ್ದೀನಿ', 'ನೋಡಿಯಾಯಿತು', 'ನೋಡಿದ್ದಾಯಿತು'],
  me: ['मेरा', 'मेरी', 'मैं', 'mera', 'meri', 'મારો', 'મારી', 'મારું', 'મારા', 'main', 'ನನ್ನ', 'ನಾನು', 'ನನಗೆ', 'ನಂಗೆ'],
};

// Opening the life areas of the app (Phase 1 navigation). Only words that name the area, so a description of
// the child ("बच्चे को दस्त है") never lands here; the app also checks the extractor before treating speech as a command.
const NAV = {
  pregnancy: ['गर्भ', 'गर्भवती', 'गर्भावस्था', 'प्रेगनेंसी', 'pregnancy', 'pregnant', 'garbh', 'garbhavati', 'ગર્ભ', 'ગર્ભવતી', 'ગર્ભાવસ્થા', 'ಗರ್ಭ', 'ಗರ್ಭಿಣಿ', 'ಗರ್ಭಾವಸ್ಥೆ', 'ಬಸುರಿ'],
  family: ['परिवार', 'family', 'parivar', 'પરિવાર', 'ಕುಟುಂಬ'],
  nearby: ['अस्पताल', 'हॉस्पिटल', 'hospital', 'aspatal', 'clinic', 'दवाखाना', 'दवाखाने', 'દવાખાનું', 'દવાખાને', 'દવાખાના', 'હોસ્પિટલ', 'ಆಸ್ಪತ್ರೆ', 'ದವಾಖಾನೆ'],
  schemes: ['योजना', 'योजनाएं', 'scheme', 'schemes', 'yojana', 'યોજના', 'યોજનાઓ', 'ಯೋಜನೆ', 'ಯೋಜನೆಗಳು'],
  home: ['होम', 'home', 'હોમ', 'ಮುಖಪುಟ'],
};
Object.keys(NAV).forEach((k) => { NAV[k] = NAV[k].map((w) => normalise(w)); });

const ORDINALS = [
  { n: 1, w: ['पहला', 'पहले', 'पहली', 'pehla', 'pehle', 'first', 'પહેલો', 'પહેલા', 'પહેલી', 'ऊपर', 'ઉપર', 'top', 'ಮೊದಲ', 'ಒಂದನೇ', 'ಮೇಲಿನ'] },
  { n: 2, w: ['दूसरा', 'दूसरे', 'दूसरी', 'doosra', 'dusra', 'second', 'બીજો', 'બીજા', 'બીજી', 'ಎರಡನೇ', 'ಎರಡನೆ'] },
  { n: 3, w: ['तीसरा', 'तीसरे', 'तीसरी', 'teesra', 'third', 'ત્રીજો', 'ત્રીજા', 'ત્રીજી', 'ಮೂರನೇ', 'ಮೂರನೆ'] },
  { n: 4, w: ['चौथा', 'चौथे', 'chautha', 'fourth', 'ચોથો', 'ચોથા', 'ನಾಲ್ಕನೇ', 'ನಾಲ್ಕನೆ'] },
  { n: 5, w: ['पांचवां', 'पाँचवां', 'paanchva', 'fifth', 'પાંચમો', 'પાંચમા', 'ಐದನೇ', 'ಐದನೆ'] },
];

const LANG_WORDS = {
  hi: ['hindi', 'हिंदी', 'हिन्दी', 'હિન્દી', 'હિંદી'],
  gu: ['gujarati', 'gujrati', 'गुजराती', 'ગુજરાતી'],
  en: ['english', 'angrezi', 'अंग्रेजी', 'अंग्रेज़ी', 'इंग्लिश', 'અંગ્રેજી', 'ઇંગ્લિશ'],
  kn: ['kannada', 'kannad', 'ಕನ್ನಡ', 'कन्नड', 'કન્નડ'],
};
// Language names in Kannada script, matched as WHOLE words only: "ಹಿಂದಿನ" (previous) must not mean Hindi.
const LANG_WORDS_EXACT = {
  hi: ['ಹಿಂದಿ', 'ಹಿಂದಿಯಲ್ಲಿ', 'ಹಿಂದಿಗೆ'],
  gu: ['ಗುಜರಾತಿ', 'ಗುಜರಾತಿಯಲ್ಲಿ', 'ಗುಜರಾತಿಗೆ'],
  en: ['ಇಂಗ್ಲಿಷ್', 'ಇಂಗ್ಲೀಷ್', 'ಇಂಗ್ಲಿಷಿನಲ್ಲಿ'],
  kn: [],
};

// Words that show someone is talking about a child and diarrhoea (any of our languages). Used to tell
// "the recogniser understood her" from "the recogniser guessed the wrong language and produced nonsense".
const CHILD_TALK = [
  'बच्चा', 'बच्चे', 'बच्ची', 'बेटा', 'बेटी', 'दस्त', 'पतले', 'पतला', 'पॉटी', 'पोटी', 'बुखार', 'उल्टी', 'उलटी', 'खून', 'सुस्त', 'बीमार', 'दिन', 'महीने', 'महीना', 'पानी', 'दूध', 'तबीयत',
  'બાળક', 'બાળકને', 'દીકરો', 'દીકરી', 'ઝાડા', 'તાવ', 'ઊલટી', 'ઉલટી', 'લોહી', 'સુસ્ત', 'બીમાર', 'દિવસ', 'મહિના', 'મહિનો', 'પાણી', 'દૂધ',
  'baby', 'child', 'kid', 'loose', 'motion', 'motions', 'diarrhoea', 'diarrhea', 'fever', 'vomit', 'vomiting', 'blood', 'sick', 'days', 'day', 'months', 'month', 'water', 'milk',
  'bachcha', 'bacha', 'baccha', 'bachchi', 'dast', 'potty', 'patle', 'bukhar', 'ulti', 'khoon', 'sust', 'bimar', 'din', 'mahine', 'paani', 'pani', 'doodh', 'dudh', 'balak', 'dikro', 'dikri', 'zada', 'jhada',
  'ಮಗು', 'ಮಗುವ', 'ಮಗ', 'ಮಗಳು', 'ಕೂಸು', 'ಭೇದಿ', 'ಬೇಧಿ', 'ಬೇದಿ', 'ಭೇಧಿ', 'ಅತಿಸಾರ', 'ಕಕ್ಕ', 'ಮಲ', 'ಜ್ವರ', 'ವಾಂತಿ', 'ರಕ್ತ', 'ಸುಸ್ತ', 'ಹುಷಾರಿಲ್ಲ', 'ದಿನ', 'ದಿನದ', 'ದಿನಗಳ', 'ತಿಂಗಳ', 'ನೀರು', 'ಹಾಲು', 'ಎದೆಹಾಲ',
  'magu', 'maguvige', 'bhedi', 'bedhi', 'jvara', 'jwara', 'vanti', 'vaanti', 'rakta', 'dina', 'neeru', 'haalu',
];
/** true if the text mentions a child, diarrhoea or the usual symptoms. */
function looksLikeChildTalk(text) {
  const tokens = tokenise(normalise(text));
  return tokens.some((t) => CHILD_TALK.some((k) => t === k || (k.length >= 4 && t.startsWith(k))));
}

function match(tok, k) {
  if (tok === k) return true;
  return k.length >= 4 && tok.startsWith(k);
}
function has(tokens, list) {
  return tokens.some((t) => list.some((k) => match(t, k)));
}

function faq(id) { return { type: 'faq', id }; }
function cmd(name, extra) { return Object.assign({ type: 'cmd', cmd: name }, extra || {}); }

function ordinalOf(tokens) {
  for (const o of ORDINALS) if (has(tokens, o.w)) return o.n;
  for (const t of tokens) if (/^[1-9]$/.test(t)) return parseInt(t, 10);
  return null;
}

/**
 * ctx: { view: 'talk' | 'cases' | 'help', caseOpen: boolean, expectYesNo: boolean }
 * Returns one of: {type:'faq',id} | {type:'cmd',cmd,...} | {type:'lang',lang} | {type:'yesno',value} | {type:'unknown'}
 */
function route(text, ctx) {
  ctx = ctx || {};
  const tokens = tokenise(normalise(text));
  if (tokens.length === 0) return { type: 'unknown' };

  // a pending yes/no question (delete confirmation) takes priority over everything
  if (ctx.expectYesNo) {
    const yn = parseYesNo(text);
    if (yn && yn.confidence >= 0.7) return { type: 'yesno', value: yn.value };
  }

  // switching language: "gujarati", "ગુજરાતી", "भाषा गुजराती"
  for (const [lang, words] of Object.entries(LANG_WORDS)) {
    const named = has(tokens, words) || tokens.some((t) => LANG_WORDS_EXACT[lang].includes(t));
    if (named && (tokens.length <= 4 || has(tokens, W.langw))) return { type: 'lang', lang };
  }

  const how = has(tokens, W.how) || has(tokens, W.why);
  const isCase = has(tokens, W.kase);
  // "not working / not coming": Kannada negates with a suffix (ಮಾಡುತ್ತಿಲ್ಲ, ಕೇಳಿಸುತ್ತಿಲ್ಲ), so count those too
  const broken = has(tokens, W.broken) || tokens.some(knNegSuffix);

  if (has(tokens, W.del)) return how ? faq('delete_case') : cmd('delete');

  if ((has(tokens, W.newer) && isCase) || (has(tokens, W.create) && isCase && !has(tokens, W.old))) {
    return how ? faq('new_case') : cmd('new_case');
  }

  if (isCase && has(tokens, W.urgent)) return how ? faq('find_case') : cmd('urgent');

  const nth = ordinalOf(tokens);
  if (isCase && nth && has(tokens, W.show)) return cmd('open', { n: nth });

  if (isCase && has(tokens, W.seen) && !how && ctx.caseOpen) return cmd('seen');

  if ((isCase && has(tokens, W.old)) || has(tokens, W.dash) || (isCase && has(tokens, W.show))) {
    return how ? faq('find_case') : cmd('cases');
  }

  // problems and questions about the device
  if (has(tokens, W.perm)) return faq('mic_permission_why');
  if (has(tokens, W.mic)) return faq('mic_not_working');
  if (has(tokens, W.sound) && (broken || how)) return faq('sound_not_working');
  if (has(tokens, W.langw)) return faq('change_language');
  if (has(tokens, W.under) && broken) return faq('voice_fails');
  if (has(tokens, W.keypad)) return faq('keypad');
  if (has(tokens, W.priv)) return faq('privacy');
  if (has(tokens, W.emerg)) return faq('emergency');
  if (has(tokens, W.what) && has(tokens, W.app)) return faq('what_is_this');
  for (const to of ['pregnancy', 'family', 'schemes', 'nearby', 'home']) if (has(tokens, NAV[to])) return cmd('go', { to });
  if (has(tokens, W.help)) return cmd('help');
  if (isCase) return how ? faq('find_case') : cmd('cases');

  return { type: 'unknown' };
}

module.exports = { route, looksLikeChildTalk, ORDINALS, W, NAV };
