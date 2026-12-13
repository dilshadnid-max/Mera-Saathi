# Mera Sathi design system

*Version 1 · Phase 1 · tokens live in `public/app.css` (top of file), art in `public/art.js`.*

## 1. Brand

**Mera Sathi means "my companion".** It should feel like a trusted woman from the community who knows about health, not like a hospital system.

| We are | We are not |
|---|---|
| Warm, calm, reassuring | Cute, childish, playful about illness |
| Indian in colour, pattern and character | Generic Silicon Valley health dashboard |
| Plain spoken, short sentences, voice first | Dense text, jargon, forms first |
| Honest about limits ("this part is not live yet") | Pretending, guaranteeing, diagnosing |

**Voice and tone.** Spoken first, read second. One idea per sentence. The assistant speaks as a woman in the first person in Hindi, Gujarati and Kannada (as the existing scripts do). Never blame ("you did it wrong"); always give the next step.

## 2. The mark

Two hearts, each pointing at the other, crossing in the middle: **two companions forming one figure**. It is drawn in code (`MeraArt.mark()`), never as a bitmap.

- Colour: a single gradient from saffron-orange `#EE6B2D` to deep red `#A71F1A`. The rising stroke passes over the falling one, with a small shadow.
- Clear space: the height of one lobe on every side. Minimum size: 28 px tall.
- On colour: use the app icon (`MeraArt.appIcon()`, mark on a cream tile). Do not recolour the mark, outline it, add effects or set text inside it.
- Wordmark: the name in the user's language (मेरा साथी · મારો સાથી · ಮೇರಾ ಸಾಥಿ · Mera Sathi) in heavy weight, indigo, beside or under the mark.

**Splash (about 2.8 s).** The mark draws itself, the two hearts step apart and sway once, as Kathputli puppets do on their strings, then meet again with a soft saffron glow, and the name appears. Tap or any key skips it. It shows once per visit and never in automated browsers. With *reduced motion* it is a still mark and name for about one second. It is pure CSS, so it ends by itself even if a script fails.

## 3. Colour

Inspired by textiles: indigo (*neel*), saffron, terracotta, cream cotton. **Status colours carry health meaning only**: never use red, amber or green decoratively.

| Token | Light | Use |
|---|---|---|
| `--color-primary` | indigo `#2F2C7A` | Main actions, voice button (idle), links, selected nav |
| `--color-secondary` | teal `#2A7C7D` | Health information, the app *speaking* |
| `--color-accent` | saffron `#E8891C` | Highlights, the app *listening*, "coming soon" tags. Never body text (use `--color-accent-ink`) |
| `--color-illustration` | terracotta `#C2583A` | Illustrations and motifs only |
| `--color-bg` / `--color-surface` | cream `#FBF6EC` / white | Page / cards |
| `--color-text` / `--color-text-muted` | charcoal `#1E1C28` / `#57536A` | Body / secondary text (both ≥ 7:1 and ≥ 4.5:1 on cream) |
| `--color-critical` | red `#C62828` | Danger, "go now", 108/112, delete |
| `--color-warning` | amber `#F2B01E` (text on it: `#3B2900`) | "Watch closely" |
| `--color-success` | green `#2E7D32` | Care at home, done, "Yes" |
| `--color-info` | blue `#2560A8` | Neutral information (ORS guide) |
| `--color-disabled-*` | | Disabled controls (also `aria-disabled`) |

Every semantic token has a dark-mode value (`prefers-color-scheme: dark`). Old variable names (`--brand`, `--red`, …) are aliases of the semantic tokens, so existing components follow automatically; new code uses the semantic names.

**Voice states have fixed colours everywhere** (home, talk, help, bottom bar): idle = indigo, listening = saffron with pulsing rings and bars, speaking = teal, working = grey with a spinner, problem = dark amber. Red is not used for "recording" because in this product red means danger.

## 4. Type

- **No web fonts.** The stack uses each phone's own Indic fonts (Noto on Android, Kohinoor and Sangam on Apple, Nirmala UI on Windows), so there is no download on a slow network and every script renders correctly: Devanagari, Gujarati, Kannada, Latin.
- Scale (px): 14 · 16 · **19 body** · 22 · 26 · 32 · 40. Body is 19 px (not 16) for low vision and outdoor light.
- Line height 1.5 for Latin and **1.6 for Hindi, Gujarati and Kannada** (`:lang()` rules), because matras and conjuncts need room. Headings 1.2 (Latin) / 1.32 (Indic).
- Weight: 800 for headings and buttons, 600–700 for labels, 400 for reading text. Never all-caps for Indic scripts.
- Design for length: Kannada and Gujarati labels run up to about 40% longer than English. Buttons wrap rather than truncate.

## 5. Space, shape, elevation, motion

- 4 px grid: `--sp-1` … `--sp-10` (4 → 40 px).
- Radius: 12 (small controls) · 16 (buttons) · 22 (cards) · 28 (hero cards, sheets) · pill.
- Elevation: `--shadow-1` (resting card), `--shadow-2` (hover, toasts), `--shadow-primary` (the voice button only).
- Motion: 150 / 250 / 400 ms, `--ease-out`. Motion explains a state change (listening, speaking, a card arriving) and never decorates. All animation stops under `prefers-reduced-motion`.
- Touch targets: at least 48 px (`--tap-min`), primary actions 56–96 px. Nothing needs a swipe, drag or long-press.

## 6. Components

| Component | Class / function | Notes |
|---|---|---|
| Button | `.btn` + `.primary` `.danger` `.outline-danger` `.ghost` `.small` `.yes` `.no` | 60 px tall; `.small` 52 px. Icon + text, never icon alone for an action. |
| Voice button | `.orb` (`data-state`) | The product's signature. 148–176 px on home and talk. |
| Speak button (nav) | `.nav-speak` | Centre of the bottom bar on every screen. Follows the voice state colours. |
| Bottom navigation | `.bottom`, `.nav` | Five slots: Home · My cases · **Speak** · Nearby · Help. |
| Journey card | `.journey` | One per life area (child, pregnancy, family). Icon, title, one line, chevron. |
| Quick tile / hub tile | `.qtile`, `.tile` | Two per row. Short label plus one line. |
| Voice call-to-action | `.cta-voice` | Big full-width "start" action in a hub. |
| Emergency strip | `.sos`, `.ecall` | Red border, direct `tel:` links. On Home, Nearby and the pregnancy page. |
| Status banner | `.banner.red/.yellow/.green/.unclear` | Result of a check. Flat colour, no gradient, no illustration. |
| Bottom sheet / dialog | `openSheet()` | Focus-trapped, Esc closes; `alert: true` for destructive confirmation. |
| Toast | `toast()` | Also spoken through `respond()`. |
| Empty / coming-soon state | `.empty`, `.soon-hero`, `.note-soon` | Puppet art allowed. Always says honestly what is not live. |
| Status pill | `.st.ok/.bad/.maybe/.info`, `.tag` | |
| Language picker | `buildLangGate()` | Each language written in its own script. "Detect automatically" first. |

## 7. Illustration: Kathputli-inspired

`MeraArt.puppet()`: **Sathi**, a Rajasthani string puppet, drawn flat and calm. Signature details: long almond kohl eyes, bindi, nose ring, odhni with a printed border, a flared ghagra with block-print bands, strings to a wooden control bar.

- **Use** on welcome and home, empty states, onboarding, "coming soon" pages, health guidance, pregnancy milestones (Phase 2) and voice-assistant moments.
- **Never** on risk results, danger banners, emergency screens, forms, consent screens or medical records.
- One illustration per screen, at most. No speech bubbles or jokes.
- Palette: terracotta, saffron, indigo, cream, and warm brown skin tones. Flat fills, no outlines, no gradients.
- Textile motif (`--motif`): a diamond-and-dot block-print band, used as a 6 px band under the top bar. Never behind text.

## 8. Accessibility checklist (every screen)

Contrast ≥ 4.5:1 for text and ≥ 3:1 for focus rings and controls · targets ≥ 48 px · every action has a text label and an accessible name · voice, tap, typing and keypad all work (1/2 = yes/no, 0 = microphone, * = help, # = repeat) · Esc closes dialogs and focus stays inside them · no horizontal scroll at 320 px · reduced motion respected · `lang` attribute follows the selected language.
