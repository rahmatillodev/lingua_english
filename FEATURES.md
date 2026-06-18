# Lingua — English Hub: Features & How It Works

A single-user English-learning app (English ↔ Uzbek). Everything you see is
**derived from what you actually do** — there is no seed or mock data. The app
runs entirely in the browser: all state lives in `localStorage`, and AI features
call the Google Gemini API directly.

- **Stack:** React 19 + Vite, plain CSS design system (light/dark), no router
  (in-app route state), no backend.
- **AI:** Google AI Studio (Gemini `gemini-2.5-flash`) via REST with structured
  output. Ported from the previous `../work` project.
- **Persistence:** one `localStorage` key (`elh_store_v3`) for data, one
  (`elh_tweaks_v1`) for appearance preferences.

---

## The core idea: one activity log, everything derived

There is **no fake streak, no fake history, no placeholder stats.** The store
keeps the raw things you create plus a single append-only **event log**, and
every screen *computes* its numbers from that.

```
events:  [ { id, type, label, date } … ]   // the source of truth
            type ∈ translate | save | write | speak | review
vocab:        [ … words you saved/added … ]
translations: [ … translation history … ]
writing:      [ … submitted essays with scores … ]
mistakes:     [ … {original, correction, explanation, type, topic, date} … ]
speaking:     [ … {text, accuracy, fluency, date} … ]
goalActions:  8            // daily goal
settings:     { voice, sound }
name:         'Learner'
```

Derived on the fly (in `src/store.jsx`), never stored:

| Derived value | How |
|---|---|
| **Current streak** | consecutive days (ending today/yesterday) that have ≥1 event |
| **Best streak** | longest run of consecutive active days in the whole log |
| **Heatmap** (17 weeks) | events bucketed per day → intensity 0–4 |
| **Daily-goal progress** | count of today's events vs `goalActions` |
| **Sparklines / growth** | cumulative weekly counts from item dates |

Because it's all derived, the data is always internally consistent and a fresh
install starts genuinely empty (with guiding empty states everywhere).

---

## Features

### Translator
English ↔ Uzbek translation powered by Gemini (`translate(text, direction)`).
Returns the translation, part of speech, a short explanation, an example
sentence, and synonyms. You can **save any word straight to your vocabulary
bank**, and every translation is recorded in history.

- Falls back to a small **offline dictionary** if the key/network is
  unavailable, so the UI never hard-fails.
- Saving a word logs a `save` event; translating logs a `translate` event.

### Vocabulary bank
Your saved/added words, searchable and filterable by status
(`new` / `learning` / `known`). Add, edit, delete, and hear pronunciation
(Web Speech API). This collection is the backbone for Flashcards and Speaking.

### Flashcards
Spaced-repetition review built **directly from your vocabulary** — no separate
deck. Cards that are *due* (by `due` date) come up first; if none are due it
falls back to a sample of your words. Flip EN→UZ or UZ→EN, then mark
"I knew it" / "Still learning":

- "I knew it" advances the card's status and pushes its next review further out;
  "Still learning" brings it back sooner (`reviewWord` updates SRS state).
- Finishing a session logs a single `review` event with the count.
- If you have no words yet, you get an empty state pointing to the Translator.

### Writing
Pick a curated prompt (or generate one with **`generateTopic`**), write, and get
structured AI feedback via **`checkWriting`**. The Gemini result is mapped to the
UI shape:

- `scores {ideas, vocabulary, grammar}` (1–5) → Grammar / Vocabulary / Coherence
  bars (out of 10) and an overall 0–100 score.
- `errors[]` → inline corrections (wrong → right + why) and suggestions.
- On submit, the essay is saved **and each mistake is persisted** (with its
  category and source topic) to feed the Grammar screen. The prompt's required
  words are stored as `vocabUsed` to feed Speaking.
- Logs a `write` event.

### Grammar — personalized from your mistakes
This screen has **no static lessons**. It reads `mistakes` (collected from your
writing feedback), groups them by category (`verb tense`, `article`, `spelling`,
`preposition`, …), and renders one expandable lesson card per category showing
your actual wrong → right corrections, the explanations, and which essay each
came from. Empty until you've written something.

### Speaking — prompts from your own data
Prompts are built from real collections (deduped):

- example sentences / words from your **saved (translated) vocabulary**, and
- the **required vocabulary from essays you wrote** (`vocabUsed`).

You read a prompt aloud; the Web Speech API transcribes it and scores
word-by-word **accuracy** + **fluency** (recognised words turn green, missed
ones red). Each attempt is saved to your session history and logs a `speak`
event. If speech recognition is unavailable, it simulates a result so the flow
still works. Empty until you have words or essays.

### Progress
Pure analytics over real data: streak + best streak, the full activity calendar,
writing-score trend, weekly vocabulary growth, a skill breakdown
(**Vocabulary** = mastered ratio, **Writing** = avg score, **Grammar** = inverse
mistake-rate, **Speaking** = avg accuracy), and achievements that unlock from
thresholds (50 words saved, first essay 80+, 100 reviews, 7- and 30-day streaks,
speaking 90%+). Empty state until there's any activity.

### Settings
Display name, daily-goal target (actions/day), pronunciation voice, sound
toggle, **Export** (download all data as JSON), and **Reset** (clear back to an
empty slate).

### Shell & extras
- **Sidebar nav** with a live "due" badge on Flashcards.
- **Command palette** (`⌘K` / `Ctrl+K`) to jump between screens.
- **Appearance panel** (sliders icon): accent color, light/dark theme, UI font,
  density, and dashboard layout — persisted separately in `localStorage`.

---

## Data flow at a glance

```
Translate a word ─┬─▶ translations (history)
                  └─▶ (save) ─▶ vocab ─┬─▶ Flashcards deck
                                       ├─▶ Speaking prompts (example sentences)
                                       └─▶ Progress: vocab growth / mastery

Write an essay ───▶ writing (score) ─┬─▶ mistakes ─▶ Grammar (grouped lessons)
                                     └─▶ vocabUsed ─▶ Speaking prompts

Every action ─────▶ events log ─▶ streak · heatmap · daily goal · recent activity · achievements
```

---

## Project structure

```
src/
  main.jsx              entry — mounts App, imports styles.css
  App.jsx               shell: sidebar, topbar, command palette, theme, appearance panel
  styles.css            full design system (monochrome + single accent, light/dark)
  store.jsx             localStorage store, event log, derived selectors, DICT, topics, speak()
  api/gemini.js         Gemini calls: translate / generateTopic / checkWriting
  components/
    Icon.jsx            line-icon set
    ui.jsx              Card, Btn, Chip, Badge, Ring, Progress, Sparkline, Empty, …
    Tweaks.jsx          useTweaks hook + Appearance panel controls
  pages/                Dashboard, Translator, Writing, Vocabulary, Flashcards,
                        Speaking, Grammar, Progress, Settings
```

---

## Running it

```bash
npm install
# .env holds VITE_GEMINI_API_KEY (git-ignored). Get a key:
#   https://aistudio.google.com/apikey
npm run dev      # dev server
npm run build    # production build
npm run lint     # eslint (clean)
```

> **Security note:** the Gemini key ships to the browser — acceptable for a
> single-user personal app. To harden, proxy the calls through a serverless
> function and keep the key server-side; the `{ prompt, schema }` contract stays
> identical, so the UI doesn't change.

---

## Design notes / tradeoffs

- **No mock data by choice.** New users see empty states that explain how to
  create the data, so the app is honest about what's yours.
- **Curated content kept:** the 3 starter writing prompts and the offline
  fallback dictionary are *content*, not fake user activity. Writing topics can
  also be generated live with the "New AI topic" button.
- **Resilient AI:** Translator and Writing both degrade gracefully (offline dict
  / heuristic score) when the API is unreachable.
- **`localStorage` only:** no accounts, no server — your data stays on your
  device. Use Settings → Export to back it up.
```
