'use strict';
const assert = require('node:assert/strict');
const { route, looksLikeChildTalk } = require('./assistant');
let passed = 0;
const test = (n, f) => { f(); passed++; console.log('  ok  ' + n); };
const eq = (text, expected, ctx) => { const r = route(text, ctx); assert.deepEqual(r, expected, JSON.stringify(text) + ' -> ' + JSON.stringify(r)); };

console.log('Help assistant and voice commands');
test('the exact examples from the brief', () => {
  eq('मेरा माइक काम क्यों नहीं कर रहा है?', { type: 'faq', id: 'mic_not_working' });
  eq('મારે નવો કેસ કેવી રીતે બનાવવો?', { type: 'faq', id: 'new_case' });
  eq('मेरा नया केस बनाओ।', { type: 'cmd', cmd: 'new_case' });
  eq('મારા જૂના કેસ બતાવો.', { type: 'cmd', cmd: 'cases' });
  eq('मुझे मेरा डैशबोर्ड दिखाओ।', { type: 'cmd', cmd: 'cases' });
  eq('मेरा केस कैसे डिलीट करूं?', { type: 'faq', id: 'delete_case' });
  eq('મને મદદ જોઈએ છે.', { type: 'cmd', cmd: 'help' });
});
test('"do it" vs "explain it": the same words as a question explain, as an order act', () => {
  eq('नया केस बनाओ', { type: 'cmd', cmd: 'new_case' });
  eq('नया केस कैसे बनाऊँ', { type: 'faq', id: 'new_case' });
  eq('create a new case', { type: 'cmd', cmd: 'new_case' });
  eq('how do I create a new case', { type: 'faq', id: 'new_case' });
  eq('delete this case', { type: 'cmd', cmd: 'delete' });
  eq('how do I delete a case', { type: 'faq', id: 'delete_case' });
  eq('કેસ કાઢી નાખો', { type: 'cmd', cmd: 'delete' });
  eq('કેસ કેવી રીતે કાઢી નાખું', { type: 'faq', id: 'delete_case' });
});
test('romanised Hindi and Gujarati (how people actually type and speak into a phone)', () => {
  eq('mic kaam nahi kar raha', { type: 'faq', id: 'mic_not_working' });
  eq('naya case banao', { type: 'cmd', cmd: 'new_case' });
  eq('purane case dikhao', { type: 'cmd', cmd: 'cases' });
  eq('case kaise delete karu', { type: 'faq', id: 'delete_case' });
  eq('madad chahiye', { type: 'cmd', cmd: 'help' });
});
test('Kannada: the same commands and questions route like their Hindi/Gujarati equivalents', () => {
  eq('ನನ್ನ ಹೊಸ ಕೇಸ್ ಮಾಡಿ', { type: 'cmd', cmd: 'new_case' });
  eq('ಹೊಸ ಕೇಸ್ ಹೇಗೆ ಮಾಡುವುದು?', { type: 'faq', id: 'new_case' });
  eq('ನನ್ನ ಹಳೆಯ ಕೇಸ್ ತೋರಿಸಿ', { type: 'cmd', cmd: 'cases' });
  eq('ನನ್ನ ಕೇಸ್‌ಗಳನ್ನು ತೋರಿಸಿ', { type: 'cmd', cmd: 'cases' });
  eq('ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ತೋರಿಸಿ', { type: 'cmd', cmd: 'cases' });
  eq('ನನ್ನ ಮೈಕ್ ಯಾಕೆ ಕೆಲಸ ಮಾಡುತ್ತಿಲ್ಲ?', { type: 'faq', id: 'mic_not_working' });
  eq('ಕೇಸ್ ಹೇಗೆ ಅಳಿಸುವುದು?', { type: 'faq', id: 'delete_case' });
  eq('ಈ ಕೇಸ್ ಅಳಿಸಿ', { type: 'cmd', cmd: 'delete' });
  eq('ನನಗೆ ಸಹಾಯ ಬೇಕು', { type: 'cmd', cmd: 'help' });
  eq('ತುರ್ತು ಕೇಸ್ ತೋರಿಸಿ', { type: 'cmd', cmd: 'urgent' });
  eq('ಎರಡನೇ ಕೇಸ್ ತೆರೆಯಿರಿ', { type: 'cmd', cmd: 'open', n: 2 });
  eq('ಮೈಕ್ ಅನುಮತಿ ಯಾಕೆ ಕೇಳುತ್ತಿದೆ?', { type: 'faq', id: 'mic_permission_why' });
  eq('ಧ್ವನಿ ಕೇಳಿಸುತ್ತಿಲ್ಲ', { type: 'faq', id: 'sound_not_working' });
  eq('ಭಾಷೆ ಹೇಗೆ ಬದಲಾಯಿಸುವುದು?', { type: 'faq', id: 'change_language' });
  eq('ನನ್ನ ಮಾತು ಅರ್ಥವಾಗುತ್ತಿಲ್ಲ', { type: 'faq', id: 'voice_fails' });
  eq('ಮಗುವಿನ ಸ್ಥಿತಿ ತುಂಬಾ ಕೆಟ್ಟಿದೆ', { type: 'faq', id: 'emergency' });
  eq('ಈ ಆ್ಯಪ್ ಏನು ಮಾಡುತ್ತದೆ?', { type: 'faq', id: 'what_is_this' });
  eq('ಕೇಸ್ ನೋಡಿದೆ', { type: 'cmd', cmd: 'seen' }, { caseOpen: true });
  eq('ಹೌದು', { type: 'yesno', value: true }, { expectYesNo: true });
  eq('ಇಲ್ಲ', { type: 'yesno', value: false }, { expectYesNo: true });
  eq('ಮಗುವಿಗೆ ಎರಡು ದಿನದಿಂದ ಭೇದಿ', { type: 'unknown' });
});
test('every Kannada help question routes to its own answer, exactly as the Hindi one does', () => {
  const { FAQ, FAQ_ORDER } = require('./strings');
  for (const id of FAQ_ORDER) assert.deepEqual(route(FAQ[id].q[3]), route(FAQ[id].q[0]), id);
});
test('device problems map to the right answer', () => {
  eq('माइक की अनुमति क्यों माँग रहा है', { type: 'faq', id: 'mic_permission_why' });
  eq('आवाज़ सुनाई नहीं दे रही', { type: 'faq', id: 'sound_not_working' });
  eq('અવાજ સંભળાતો નથી', { type: 'faq', id: 'sound_not_working' });
  eq('भाषा कैसे बदलूँ', { type: 'faq', id: 'change_language' });
  eq('मेरी बात समझ नहीं आ रही', { type: 'faq', id: 'voice_fails' });
  eq('बच्चे की हालत बहुत खराब है', { type: 'faq', id: 'emergency' });
  eq('यह ऐप क्या करता है', { type: 'faq', id: 'what_is_this' });
});
test('language switching by voice', () => {
  eq('gujarati', { type: 'lang', lang: 'gu' });
  eq('ગુજરાતી', { type: 'lang', lang: 'gu' });
  eq('हिंदी', { type: 'lang', lang: 'hi' });
  eq('english please', { type: 'lang', lang: 'en' });
  eq('भाषा बदलकर गुजराती करो', { type: 'lang', lang: 'gu' });
  eq('ಕನ್ನಡ', { type: 'lang', lang: 'kn' });
  eq('kannada', { type: 'lang', lang: 'kn' });
  eq('कन्नड़', { type: 'lang', lang: 'kn' });
  eq('કન્નડ', { type: 'lang', lang: 'kn' });
  eq('ಹಿಂದಿ', { type: 'lang', lang: 'hi' });
  eq('ಭಾಷೆ ಗುಜರಾತಿಗೆ ಬದಲಾಯಿಸಿ', { type: 'lang', lang: 'gu' });
  // "ಹಿಂದಿನ" means "previous", not Hindi
  eq('ಹಿಂದಿನ ಕೇಸ್ ತೋರಿಸಿ', { type: 'cmd', cmd: 'cases' });
});
test('urgent filter and opening the n-th case', () => {
  eq('जरूरी केस दिखाओ', { type: 'cmd', cmd: 'urgent' });
  eq('पहला केस खोलो', { type: 'cmd', cmd: 'open', n: 1 });
  eq('બીજો કેસ ખોલો', { type: 'cmd', cmd: 'open', n: 2 });
  eq('open the third case', { type: 'cmd', cmd: 'open', n: 3 });
});
test('mark as seen only when a case is open', () => {
  eq('केस देख लिया', { type: 'cmd', cmd: 'seen' }, { caseOpen: true });
});
test('while a yes/no question is pending, yes/no wins over everything else', () => {
  eq('हाँ', { type: 'yesno', value: true }, { expectYesNo: true });
  eq('નહીં', { type: 'yesno', value: false }, { expectYesNo: true });
  eq('no', { type: 'yesno', value: false }, { expectYesNo: true });
});
test('delete is only ever a request: it never carries a case id', () => {
  const r = route('delete case');
  assert.equal(r.cmd, 'delete');
  assert.equal(r.id, undefined);
});
test('nonsense and empty input are unknown, not a wrong guess', () => {
  eq('', { type: 'unknown' });
  eq('blah blah xyz', { type: 'unknown' });
  eq('बच्चा दो दिन से दस्त', { type: 'unknown' });
});
test('looksLikeChildTalk: real descriptions pass, wrong-language nonsense does not', () => {
  for (const ok of ['बच्चे को दस्त हो रहे हैं', 'બાળકને ઝાડા થાય છે', 'my baby has loose motions', 'bachcha paani nahi pi raha', 'दो दिन से पतले पॉटी', 'ಮಗುವಿಗೆ ಭೇದಿ ಆಗುತ್ತಿದೆ', 'ಎರಡು ದಿನದಿಂದ ಜ್ವರ', 'magu ge bhedi']) assert.equal(looksLikeChildTalk(ok), true, ok);
  for (const bad of ['टायर पंखा सीढ़ी', 'કંઈક ખબર નથી', 'hmm what', '', 'ನನಗೆ ಗೊತ್ತಿಲ್ಲ']) assert.equal(looksLikeChildTalk(bad), false, bad);
});
test('life areas open by voice in all four languages, child talk never does', () => {
  for (const [text, to] of [['गर्भावस्था खोलो', 'pregnancy'], ['ગર્ભાવસ્થા', 'pregnancy'], ['ಗರ್ಭಿಣಿ ಆರೈಕೆ', 'pregnancy'], ['my pregnancy', 'pregnancy'],
    ['परिवार', 'family'], ['ಕುಟುಂಬ', 'family'], ['पास का अस्पताल दिखाओ', 'nearby'], ['ಹತ್ತಿರದ ಆಸ್ಪತ್ರೆ', 'nearby'], ['નજીકનું દવાખાનું', 'nearby'],
    ['सरकारी योजना', 'schemes'], ['ಯೋಜನೆಗಳು', 'schemes'], ['home', 'home'], ['ಮುಖಪುಟ', 'home']]) eq(text, { type: 'cmd', cmd: 'go', to });
  for (const child of ['बच्चे को दस्त है', 'ಮಗುವಿಗೆ ಭೇದಿ ಆಗುತ್ತಿದೆ', 'baby has loose motions']) assert.notEqual(route(child).cmd, 'go', child);
});
console.log('\nAll ' + passed + ' assistant tests passed.');
