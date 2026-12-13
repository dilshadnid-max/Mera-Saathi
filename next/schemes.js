/* Mera Sathi · preview/next · government scheme catalogue (DATA, not code).
 *
 * STATUS: DRAFT. Written from public MoHFW / NHM / NHA / MWCD information known to the author, NOT yet
 * re-verified against the official portals by a named person. Every entry therefore carries
 * verified: false, and the page tells the user to confirm on the official source before acting.
 * Amounts and rules change: update this file (or move it to a server-side table) without touching app code.
 *
 * eligibility: a list of questions (ids from QUESTIONS) and how each answer counts:
 *   'need'   the answer must be yes, else "not eligible on what you told us"
 *   'helps'  yes makes eligibility more likely; no/unknown leaves it "possibly"
 * The result is never "approved": only the government system can confirm.
 */
(function (global) {
  'use strict';

  var QUESTIONS = [
    { id: 'pregnant', en: 'Are you pregnant now, or did you give birth in the last year?', hi: 'क्या आप अभी गर्भवती हैं, या पिछले एक साल में बच्चा हुआ है?' },
    { id: 'govtFacility', en: 'Will you deliver (or did you deliver) at a government hospital or health centre?', hi: 'क्या डिलीवरी सरकारी अस्पताल या स्वास्थ्य केंद्र में होगी (या हुई)?' },
    { id: 'firstChild', en: 'Is this your first child?', hi: 'क्या यह आपका पहला बच्चा है?' },
    { id: 'secondGirl', en: 'Is this your second child, and is the baby a girl?', hi: 'क्या यह आपका दूसरा बच्चा है और बेटी है?' },
    { id: 'pmjayCard', en: 'Does your family have an Ayushman card, or is it on the PM-JAY list?', hi: 'क्या आपके परिवार के पास आयुष्मान कार्ड है, या नाम PM-JAY सूची में है?' },
    { id: 'senior70', en: 'Is anyone in your family aged 70 or above?', hi: 'क्या परिवार में कोई 70 साल या उससे ऊपर का है?' }
  ];

  var SCHEMES = [
    {
      id: 'jssk', name: 'Janani Shishu Suraksha Karyakram (JSSK)', short: { en: 'Free delivery at government hospitals', hi: 'सरकारी अस्पताल में मुफ़्त डिलीवरी' },
      kind: 'entitlement', lifeStage: ['pregnancy', 'newborn'],
      what: { en: 'At government health facilities: free normal delivery and C-section, free medicines and consumables, free tests, free food during the stay, free blood if needed, and free transport from home to the facility, between facilities and back home. Sick newborns and infants also get free treatment.', hi: 'सरकारी अस्पताल में: मुफ़्त सामान्य डिलीवरी और ऑपरेशन, मुफ़्त दवाइयाँ, मुफ़्त जाँच, भर्ती के दौरान मुफ़्त खाना, ज़रूरत पर मुफ़्त खून, और घर से अस्पताल व वापस घर तक मुफ़्त गाड़ी। बीमार नवजात और छोटे बच्चे का इलाज भी मुफ़्त।' },
      who: { en: 'All pregnant women delivering in public health institutions, and sick newborns/infants there. No income limit.', hi: 'सरकारी अस्पताल में डिलीवरी कराने वाली हर गर्भवती महिला। आय की कोई सीमा नहीं।' },
      eligibility: [{ q: 'pregnant', rule: 'need' }, { q: 'govtFacility', rule: 'need' }],
      documents: { en: ['None required to receive free care. Carry your MCP (mother and child protection) card if you have one.'], hi: ['मुफ़्त इलाज के लिए कोई कागज़ ज़रूरी नहीं। MCP (माँ-बच्चा सुरक्षा) कार्ड हो तो साथ रखें।'] },
      how: { en: 'Go to any government hospital or health centre for delivery. Ask for JSSK free services. Call 108/102 for free transport (varies by state).', hi: 'डिलीवरी के लिए किसी भी सरकारी अस्पताल जाएँ, JSSK की मुफ़्त सेवा माँगें। मुफ़्त गाड़ी के लिए 108/102 पर फ़ोन करें (राज्य के अनुसार)।' },
      source: 'https://nhm.gov.in', sourceLabel: 'National Health Mission, MoHFW', verified: false
    },
    {
      id: 'jsy', name: 'Janani Suraksha Yojana (JSY)', short: { en: 'Cash help for delivering in a hospital', hi: 'अस्पताल में डिलीवरी पर पैसे की मदद' },
      kind: 'cash', lifeStage: ['pregnancy'],
      what: { en: 'Cash assistance to the mother for an institutional delivery. The amount depends on your state category and whether you live in a rural or urban area.', hi: 'अस्पताल में डिलीवरी कराने पर माँ को नकद मदद। रकम राज्य और गाँव/शहर के हिसाब से अलग है।' },
      who: { en: 'Pregnant women delivering in a government or accredited private facility. In most states the benefit is for BPL / SC / ST women; in low-performing states it covers all women. Confirm the rule for your state.', hi: 'सरकारी या मान्य निजी अस्पताल में डिलीवरी। ज़्यादातर राज्यों में BPL / SC / ST महिलाओं के लिए; कुछ राज्यों में सभी के लिए। अपने राज्य का नियम पक्का करें।' },
      eligibility: [{ q: 'pregnant', rule: 'need' }, { q: 'govtFacility', rule: 'helps' }], maxResult: 'possibly', // depends on state category and BPL/SC/ST status, which we do not ask
      documents: { en: ['MCP card / JSY card', 'Bank account details (benefit is paid by direct transfer)', 'BPL or caste certificate where your state requires it'], hi: ['MCP कार्ड / JSY कार्ड', 'बैंक खाते की जानकारी', 'राज्य के नियम के अनुसार BPL या जाति प्रमाणपत्र'] },
      how: { en: 'Register your pregnancy with your ASHA or ANM. The ASHA helps with the JSY form; payment is made after delivery.', hi: 'अपनी आशा या ANM के पास गर्भावस्था दर्ज कराएँ। आशा JSY फ़ॉर्म में मदद करती है; पैसा डिलीवरी के बाद मिलता है।' },
      source: 'https://nhm.gov.in', sourceLabel: 'National Health Mission, MoHFW', verified: false
    },
    {
      id: 'pmsma', name: 'Pradhan Mantri Surakshit Matritva Abhiyan (PMSMA)', short: { en: 'Free check-up on the 9th of every month', hi: 'हर महीने की 9 तारीख़ को मुफ़्त जाँच' },
      kind: 'entitlement', lifeStage: ['pregnancy'],
      what: { en: 'A free antenatal check-up by a doctor or specialist at government facilities on the 9th of every month, including tests, for women in the 2nd and 3rd trimester. High-risk pregnancies are identified and followed up.', hi: 'हर महीने की 9 तारीख़ को सरकारी अस्पताल में डॉक्टर से मुफ़्त जाँच और टेस्ट, दूसरी और तीसरी तिमाही की महिलाओं के लिए। हाई-रिस्क गर्भावस्था की पहचान और देखभाल।' },
      who: { en: 'Pregnant women in the second or third trimester (from about 4 months).', hi: 'दूसरी या तीसरी तिमाही की गर्भवती महिलाएँ (लगभग 4 महीने से)।' },
      eligibility: [{ q: 'pregnant', rule: 'need' }],
      documents: { en: ['MCP card if you have one', 'Previous reports'], hi: ['MCP कार्ड हो तो', 'पुरानी रिपोर्ट'] },
      how: { en: 'On the 9th of the month go to your nearest participating government facility. Ask your ASHA which one.', hi: 'महीने की 9 तारीख़ को पास के सरकारी अस्पताल जाएँ। कौन-सा, यह आशा से पूछें।' },
      source: 'https://pmsma.mohfw.gov.in', sourceLabel: 'PMSMA, MoHFW', verified: false
    },
    {
      id: 'pmmvy', name: 'Pradhan Mantri Matru Vandana Yojana (PMMVY)', short: { en: 'Maternity cash benefit', hi: 'मातृत्व के लिए पैसे की मदद' },
      kind: 'cash', lifeStage: ['pregnancy'],
      what: { en: 'Cash benefit paid to the mother\'s bank account: ₹5,000 for the first child (in instalments), and ₹6,000 for a second child if the baby is a girl (after birth). Amounts as per PMMVY 2.0 guidelines; confirm on the portal.', hi: 'माँ के बैंक खाते में पैसा: पहले बच्चे पर ₹5,000 (किस्तों में), और दूसरा बच्चा बेटी हो तो ₹6,000 (जन्म के बाद)। PMMVY 2.0 के अनुसार; पोर्टल पर पक्का करें।' },
      who: { en: 'Pregnant and breastfeeding women for the first child, or the second child if a girl. Some government employees are excluded. Income and category conditions apply.', hi: 'पहले बच्चे के लिए, या दूसरा बच्चा बेटी हो तो। कुछ सरकारी कर्मचारी शामिल नहीं। आय/श्रेणी की शर्तें लागू।' },
      eligibility: [{ q: 'pregnant', rule: 'need' }, { q: 'firstChild', rule: 'helps', orQ: 'secondGirl' }], maxResult: 'possibly', // income, category and employment conditions are not asked
      documents: { en: ['Aadhaar (or the alternative ID the portal allows)', 'Bank or post office account', 'MCP card', 'Proof of category, if asked'], hi: ['आधार (या पोर्टल पर मान्य दूसरा पहचान पत्र)', 'बैंक या डाकघर खाता', 'MCP कार्ड', 'माँगा जाए तो श्रेणी का प्रमाण'] },
      how: { en: 'Apply through your Anganwadi worker or ASHA, or on the official PMMVY portal.', hi: 'आंगनवाड़ी कार्यकर्ता या आशा के ज़रिए, या PMMVY पोर्टल पर आवेदन करें।' },
      source: 'https://pmmvy.wcd.gov.in', sourceLabel: 'Ministry of Women and Child Development', verified: false
    },
    {
      id: 'pmjay', name: 'Ayushman Bharat PM-JAY', short: { en: 'Free hospital treatment up to ₹5 lakh a year', hi: 'साल में ₹5 लाख तक का मुफ़्त अस्पताल इलाज' },
      kind: 'insurance', lifeStage: ['pregnancy', 'family', 'senior'],
      what: { en: 'Cashless hospital treatment (secondary and tertiary care) up to ₹5 lakh per family per year at empanelled government and private hospitals. Senior citizens aged 70+ are covered regardless of income under the 2024 expansion.', hi: 'मान्य सरकारी और निजी अस्पतालों में प्रति परिवार प्रति वर्ष ₹5 लाख तक का कैशलेस इलाज। 70 साल से ऊपर के बुज़ुर्ग आय की परवाह किए बिना शामिल (2024 का विस्तार)।' },
      who: { en: 'Families listed in the scheme database (based on SECC and state lists), and all citizens aged 70+. Check your name; do not assume.', hi: 'योजना की सूची में दर्ज परिवार, और 70+ उम्र के सभी नागरिक। अपना नाम जाँचें।' },
      eligibility: [{ q: 'pmjayCard', rule: 'helps', orQ: 'senior70' }],
      documents: { en: ['Ayushman card, or ID to check your name (ration card / Aadhaar, as the portal asks)'], hi: ['आयुष्मान कार्ड, या नाम जाँचने के लिए पहचान पत्र (राशन कार्ड / आधार)'] },
      how: { en: 'Check your name on the official beneficiary portal, or ask the Ayushman Mitra at an empanelled hospital. Helpline 14555.', hi: 'सरकारी पोर्टल पर नाम जाँचें, या मान्य अस्पताल में आयुष्मान मित्र से पूछें। हेल्पलाइन 14555।' },
      helpline: '14555', source: 'https://beneficiary.nha.gov.in', sourceLabel: 'National Health Authority', verified: false
    },
    {
      id: 'abha', name: 'ABHA (Ayushman Bharat Health Account)', short: { en: 'Your digital health ID, not insurance', hi: 'आपकी डिजिटल हेल्थ आईडी, बीमा नहीं' },
      kind: 'id', lifeStage: ['pregnancy', 'family', 'senior'],
      what: { en: 'A 14-digit health ID that lets you link and share your health records with doctors, with your consent. It does NOT give free treatment or insurance by itself.', hi: '14 अंकों की हेल्थ आईडी, जिससे आप अपनी मर्ज़ी से अपने रिकॉर्ड डॉक्टर के साथ जोड़ और बाँट सकती हैं। इससे अपने-आप मुफ़्त इलाज या बीमा नहीं मिलता।' },
      who: { en: 'Any resident of India. Optional, never required for emergency care.', hi: 'भारत का कोई भी निवासी। वैकल्पिक; आपात इलाज के लिए कभी ज़रूरी नहीं।' },
      eligibility: [],
      documents: { en: ['Aadhaar or driving licence, and a mobile number'], hi: ['आधार या ड्राइविंग लाइसेंस, और मोबाइल नंबर'] },
      how: { en: 'Create it yourself on the official ABHA website or app.', hi: 'सरकारी ABHA वेबसाइट या ऐप पर ख़ुद बनाएँ।' },
      source: 'https://abha.abdm.gov.in', sourceLabel: 'Ayushman Bharat Digital Mission', verified: false
    },
    {
      id: 'ka_state', name: 'Karnataka state programmes (e.g. Thayi Bhagya)', short: { en: 'Status not verified', hi: 'स्थिति की पुष्टि नहीं' },
      kind: 'state', state: 'KA', lifeStage: ['pregnancy'],
      what: { en: 'Karnataka has run maternal programmes such as Thayi Bhagya, and merged its state health cover with PM-JAY. We have NOT confirmed which are active today, so we do not show benefits or eligibility.', hi: 'कर्नाटक में थायी भाग्य जैसी योजनाएँ रही हैं। आज कौन-सी चालू है, यह हमने पक्का नहीं किया है, इसलिए लाभ या पात्रता नहीं दिखा रहे।' },
      who: { en: 'Ask your ASHA, ANM or the district health office.', hi: 'अपनी आशा, ANM या ज़िला स्वास्थ्य कार्यालय से पूछें।' },
      eligibility: null,
      documents: { en: [], hi: [] }, how: { en: 'Confirm with the Karnataka Health and Family Welfare Department.', hi: 'कर्नाटक स्वास्थ्य एवं परिवार कल्याण विभाग से पक्का करें।' },
      source: 'https://hfwcom.karnataka.gov.in', sourceLabel: 'Karnataka Health & Family Welfare (to confirm)', verified: false
    }
  ];

  /** yes / no / unknown answers -> 'likely' | 'possibly' | 'not' | 'cannot' | 'open' */
  function evaluate(scheme, answers) {
    if (!scheme.eligibility) return 'cannot';
    if (!scheme.eligibility.length) return 'open'; // open to every resident; nothing to "approve"
    var result = 'likely';
    for (var i = 0; i < scheme.eligibility.length; i++) {
      var e = scheme.eligibility[i];
      var a = answers[e.q], b = e.orQ ? answers[e.orQ] : undefined;
      var yes = a === 'yes' || b === 'yes';
      var no = a === 'no' && (!e.orQ || b === 'no');
      if (e.rule === 'need') { if (no) return 'not'; if (!yes) result = 'possibly'; }
      if (e.rule === 'helps' && !yes) result = 'possibly';
    }
    if (scheme.maxResult === 'possibly' && result === 'likely') result = 'possibly';
    return result;
  }

  var api = { QUESTIONS: QUESTIONS, SCHEMES: SCHEMES, evaluate: evaluate };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else global.MeraNextSchemes = api;
})(typeof window !== 'undefined' ? window : globalThis);
