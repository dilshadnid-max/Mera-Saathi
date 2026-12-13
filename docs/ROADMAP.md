# Mera Sathi: audit, plan and phase status

*Last updated 13 December 2026, end of Phase 1.*

## 1. Audit of the existing application (before Phase 1)

| Area | What exists | Real, mocked or missing |
|---|---|---|
| Stack | Plain JavaScript, no framework, **zero dependencies**. `server.js` (Node `http`) is optional. | Real |
| Engine | `extract.js` (rule-based understanding) → `triage.js` + `rules.json` (WHO / health-ministry rules) → `dialog.js` → `scripts.json` (spoken wording). Bundled into `public/engine.js` by `build-engine.js`; the same files run in Node for tests. | Real. Rules marked *pending clinician review*. |
| Voice | `public/voice.js`: browser speech recognition (`hi-IN`, `gu-IN`, `en-IN`), speech synthesis, a built-in Gujarati voice pack (eSpeak NG clips), automatic language detection (listen, check, retry in the next language), microphone self-test. | Real. Chrome and Edge only for listening. |
| Diarrhoea flow | Free speech or examples → at most 5 yes/no questions → red / yellow / green / unclear result, ORS steps, zinc dose by age, feeding, danger signs, Call 108, map search for a health centre, 4-hour check. | Real |
| Cases ("ASHA dashboard") | `My cases`: every case, most urgent first, details, listen, mark seen, follow-up, delete with spoken confirmation. `asha.html` and `#/asha` lead here. Optional server sync (`/api/cases`) between devices. | Real list. **Nothing is sent to an ASHA worker** (no alerting, no accounts). |
| Storage | Browser `localStorage`; server writes `data/cases.json`. No names, no recordings. | Real, unencrypted, single device unless the server is used |
| Auth, roles | None | Missing |
| Help | FAQ assistant by voice or text, microphone diagnosis, privacy text | Real |
| Tests | `node --test` (engine, strings, assistant, server, build), `tools/ui-check.js` (jsdom), `tools/browser-check.js` (real Chromium). | Real. The last two need `jsdom` / `puppeteer-core` installed. |
| Builds | `dist/mera-saathi.html`: one self-contained file (3.9 MB, mostly the Gujarati voice pack). | Real |

## 2. Phase 1: brand and core UI/UX (done in this pass)

| Item | Where |
|---|---|
| Brand guidelines and design tokens (semantic colour, type, space, radius, elevation, motion; light and dark) | `docs/DESIGN-SYSTEM.md`, top of `public/app.css` |
| The two-hearts mark in code, app icon, favicon | `public/art.js` (`mark`, `appIcon`) |
| Splash: hearts draw, part, sway like Kathputli and meet; about 2.8 s, skippable, reduced-motion safe, once per visit | `index.html` (`#splash`), `app.css`, `initSplash()` in `app.js` |
| Kathputli illustration system (Sathi puppet, textile motif, journey icons) | `public/art.js` |
| New **Home**: voice first (big microphone), emergency strip (108 and 112), three journeys, nearby care, schemes | `#viewHome`, `renderHome()` |
| **My child** hub: start the diarrhoea check, ORS guide, danger signs, my cases, find a health centre | `#viewChild`, `renderChild()` |
| **Nearby** care: 108 / 112, map search for the nearest health centre (existing behaviour) | `#viewNearby` |
| Honest *coming next* pages for pregnancy, family and schemes (no fake data) | `#viewSoon`, `renderSoon()` |
| Navigation: Home · My cases · **Speak** (centre, from any screen) · Nearby · Help; routes `#/`, `#/talk`, `#/child`, `#/pregnancy`, `#/family`, `#/nearby`, `#/schemes`, `#/cases`, `#/help` | `index.html`, `setView()` |
| **Kannada** as the fourth language across UI strings, help answers, medical scripts, understanding (`extract.js`), voice commands (`assistant.js`) and speech (`kn-IN`) | `strings.js`, `scripts.json`, `extract.js`, `assistant.js`, `public/voice.js` |
| Voice commands to open the new areas ("गर्भावस्था", "ನನ್ನ ಕುಟುಂಬ", "पास का अस्पताल", …) | `assistant.js` |

**Kept unchanged in behaviour:** the whole diarrhoea conversation, triage rules, results, ORS and zinc, 108, cases, delete confirmation, help, microphone test, automatic language detection, keypad shortcuts, the Gujarati voice pack and the single-file build.

## 3. Decisions that need your approval before the later phases

1. **Where health records live (Phases 2–3).** Today nothing personal is stored. Pregnancy and family records are personal health data under the DPDP Act. *Recommendation:* start **on the device only** (IndexedDB, encrypted with a key held on the phone, PIN lock for shared phones), with explicit, revocable sharing; add a server with accounts only together with ABHA linking. *Implication:* no cross-device sync until the server exists.
2. **Clinical content owner.** Pregnancy danger signs, nutrition guidance and the ANC schedule need sign-off by a named clinician (obstetrician or medical officer) before release, like the diarrhoea rules. The Phase 1 pregnancy page shows only the standard WHO danger-sign list, pointing to 108, and is marked for review.
3. **Hospital directory source (Phase 4).** Options: ABDM **Health Facility Registry** (official; needs NHA integration approval), the **data.gov.in** facility datasets (open, can be stale), or a maps API (Google Places or Mappls: cost, server-side key, data is not verified). *Recommendation:* HFR plus PIN-code lookup, with the maps search as a fallback that is clearly labelled.
4. **Government schemes content (Phase 4).** Needs a curated dataset with source URL and "last verified" date per scheme and state, and a person who owns re-verification (suggested: quarterly).
5. **Wispr Care Notes (consultation memory).** This needs a long-form speech-to-text service with speaker separation and a server-side summariser. The browser recogniser used today is for short utterances and cannot do this. Also needed: a legal review of recording consent (patient *and* doctor), retention rules, and a decision on whether audio is stored at all (recommendation: no; keep only the approved structured summary). Proposed as its own phase, after Phase 3, because it depends on records storage.
6. **Kannada and the two older Indian languages** were drafted by AI. A native speaker should review all four before any pilot.

## 4. Next phases (plan)

- **Phase 2: maternal health.** Onboarding (voice-friendly, optional fields), due date from LMP (Naegele's rule: +280 days), week and trimester, ANC visit reminders, voice food log ("आज मैंने दाल, रोटी और हरी सब्ज़ी खाई" → food groups), BP, weight, Hb and sugar log with trends (no diagnosis; danger signs → 108 first), doctor details and consent-based sharing (a summary the patient shows or sends, not an automatic connection).
- **Phase 3: family records.** Profiles (mother, father, children, elders), conditions and allergies, documents (photo of prescription, report, vaccination card) on the device, timeline, consent and guardian rules, an ABHA linking *interface* (no raw Aadhaar is ever stored; ABHA optional and never needed for emergency care).
- **Phase 4: hospitals and schemes.** PIN code / state / district / GPS (with permission) → up to 10 facilities (government first). Scheme finder by state and life stage, with eligibility shown as "may be eligible" plus documents, source and date.
- **Phase 5: ASHA and quality.** ASHA view with maternal follow-ups and visits, role-based access, end-to-end, accessibility and low-end-Android performance testing.
- **Phase 6: Wispr Care Notes** (see decision 5).

## 5. Backend integrations required (none are configured)

| Need | Phase | Notes |
|---|---|---|
| Accounts and role-based access (mother, ASHA, doctor) | 2–5 | Today there are none; the server API is open on the local network. |
| ASHA alerting (SMS / WhatsApp / app push) | 5 | Today a case is only *recorded*; the app says so honestly. |
| Health Facility Registry or maps API | 4 | Server-side key only. |
| ABDM / ABHA (M1 linking, consent manager) | 3+ | Requires NHA sandbox registration. |
| Scheme content store | 4 | Curated JSON plus a review workflow. |
| Long-form STT, diarisation, summariser | 6 | Server-side; keys never in the page. |
| Natural Kannada / Hindi TTS voice | any | Today: the device voice if present; Gujarati has a robotic built-in pack. |
