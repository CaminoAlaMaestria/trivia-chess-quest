# Plan: Add multi-language support

## Goal
Make the landing page and the chess-trivia game available in Spanish and English, with an easy language switcher, so the project works for international chess clubs and mobile app stores.

## Why this first
- The user explicitly wants "multi idioma para app movil".
- It is a bounded, high-impact feature that does not alter game rules.
- It sets up the i18n structure for adding more languages later (French, German, Catalan, etc.).

## What will change

### 1. Landing page (`src/routes/index.tsx`)
- Add a lightweight i18n setup using `react-i18next` (or a small custom hook if we want zero new deps).
- Extract all Spanish strings into translation files (`locales/es.json`, `locales/en.json`).
- Add a language switcher in the header/hero area.
- Persist the chosen language in `localStorage` and reflect it in `<html lang>`.

### 2. Static game (`public/juego/index.html`)
- The game is a single HTML file, so we will add a small inline i18n script.
- Extract visible UI strings into a `translations` object (es/en).
- Read `?lang=` URL parameter and `localStorage` key so the landing page and game share the same preference.
- Keep the question bank (`data/preguntas.json`) in Spanish for now; a future plan can add translated question sets.

### 3. SEO / metadata
- Update route `head()` to include `hreflang` links or at least set the language-aware title/description.
- Keep existing Spanish as the default (`es`).

## Out of scope for this plan
- Translating the actual chess questions (large content task; can be a follow-up).
- Backend / user accounts / leaderboards.
- Major visual redesign.

## Verification
- Build passes.
- Landing page renders in Spanish by default and switches to English when the toggle is used.
- Opening `/juego/index.html?lang=en` shows English UI labels.
- Language choice survives a page reload.
