# Lingua — English Hub (englishfull)

A React + Vite implementation of the **English Hub** design (from Claude Design),
wired to the real AI APIs from the previous `../work` project.

## What it is

A single-user English-learning app with a sidebar shell and these screens:

- **Dashboard** — greeting, streak, daily-goal ring, stat cards, quick tools, activity heatmap
- **Translator** — English ↔ Uzbek, powered by Gemini, save any word to the vocab bank
- **Writing** — pick (or AI-generate) a topic, write, get structured AI feedback
- **Vocabulary** — searchable/filterable word bank with add/edit/delete
- **Flashcards** — spaced-repetition review (EN→UZ / UZ→EN), session summary
- **Speaking** — read-aloud practice scored via the Web Speech API
- **Grammar** — reference lessons
- **Progress** — analytics (score trend, vocab growth, skills, achievements)
- **Settings** — profile, speech, export/reset data

Plus a command palette (`⌘K`), light/dark themes, and an **Appearance** panel
(accent, theme, UI font, density, dashboard layout) — all persisted to
`localStorage`.

## AI wiring (from `../work`)

`src/api/gemini.js` is ported verbatim from the previous project. It calls the
Google AI Studio (Gemini) REST API with structured output:

- `translate(text, direction)` → powers the **Translator** (`translation`,
  `wordType`, `explanation`, `examples`, `synonyms`).
- `generateTopic(difficulty)` → the **New AI topic** button in Writing.
- `checkWriting({ topic, userText })` → the **Writing** feedback
  (`correctedText`, `errors`, `scores`, `overallComment`), mapped onto the
  design's score/corrections/suggestions shape.

If the key or network is unavailable, the Translator falls back to a small
offline dictionary and Writing falls back to a heuristic score, so the UI never
hard-fails.

## Setup

```bash
npm install
# .env already holds VITE_GEMINI_API_KEY (git-ignored). Get a key at
# https://aistudio.google.com/apikey
npm run dev      # start dev server
npm run build    # production build
npm run lint     # eslint
```

> Security note: the Gemini key ships to the browser — fine for a single-user
> personal project. To harden, proxy the calls through a serverless function and
> keep the key server-side; the `{ prompt, schema }` shape stays identical.

## Structure

```
src/
  main.jsx              app entry (mounts App, imports styles.css)
  App.jsx               shell: sidebar nav, topbar, command palette, theme, appearance panel
  styles.css            the full design system (monochrome + single accent, light/dark)
  store.jsx             localStorage-backed store, seed data, speak(), DICT, topics, lessons
  api/gemini.js         Gemini API calls (translate / generateTopic / checkWriting)
  components/
    Icon.jsx            line-icon set
    ui.jsx              Card, Btn, Chip, Badge, Ring, Progress, Sparkline, …
    Tweaks.jsx          useTweaks + Appearance panel controls
  pages/                Dashboard, Translator, Writing, Vocabulary, Flashcards,
                        Speaking, Grammar, Progress, Settings
```
