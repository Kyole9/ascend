# ASCEND

A private, offline-first self-mastery system: a daily command centre with habits, a discipline score, an alcohol-free support module, training, money, creative and spiritual practice, and a coach that reads your own records. An installable PWA, designed for iPhone first.

## Run it

```bash
npm install
npm run dev          # development
npm run build        # installable PWA in dist/
npm run build:single # one self-contained HTML file in dist-single/
npm test             # engine tests
npm run build && npm run test:e2e   # browser tests (needs Playwright with Chromium)
```

`dist/` is static: serve it from any HTTPS host. HTTPS is required for install, offline use and encryption.

**On iPhone:** open the address in Safari, tap Share, then Add to Home Screen, and start from the new icon. Do this *before* onboarding: iOS keeps the installed app's storage separate from Safari's.

## Hosting on GitHub Pages

`.github/workflows/pages.yml` tests, builds and deploys every push to `main`. Turn it on once in the repository: Settings → Pages → Source: **GitHub Actions**. A private repository needs a paid GitHub plan for Pages. The site itself is public either way; it contains the app's code and never anyone's records.

All Pages sites under one `username.github.io` share browser storage, so do not host untrusted code under the same account. A custom domain avoids this.

## Claude coach

Off until the user adds their own Anthropic API key in Preferences. Then:

- Messages typed to the coach, plus the record groups the user switched on, go straight from the device to Anthropic. Alcohol and sexual records are off by default. Preferences shows the exact text that is sent.
- Crisis, medical-emergency and detox questions are answered on the device first and never wait for the network. They are included as context if the conversation then continues with Claude.
- If Claude is offline, out of credit or declines, the built-in coach answers instead.
- The key is stored with the records (encrypted when a passcode is set), left out of backups, and removed by Disconnect or Delete everything. A Content-Security-Policy limits the hosted app to its own origin and `api.anthropic.com`.
- **Never put an API key in this repository or its build.** The site is public.

## Architecture

| Layer | Choice | Why |
| --- | --- | --- |
| UI | React + TypeScript, Vite | Small, typed, no UI framework |
| Data | One versioned document in `localStorage` | No server of our own, so nothing private can leak from one |
| AI | Optional: `@anthropic-ai/sdk`, called from the device with the user's own key | No key in the code, no middleman |
| Encryption | WebCrypto: PBKDF2 (600k) → AES-256-GCM | Optional passcode; the key lives only in memory |
| Offline | Service worker (`vite-plugin-pwa`) | Everything, fonts included, is precached |
| Charts | Hand-written SVG | Tooltip, keyboard reading and a table view on each |

```
src/lib/engine.ts    scores, streaks, sobriety, risk check, programme, insights, reports (pure functions)
src/lib/coach.ts     rule-based replies; crisis and medical checks run first
src/lib/claude.ts    optional Claude coach: instructions, what is shared, errors
src/lib/store.ts     state, persistence, passcode lock, backup validation
src/lib/content.ts   passages, strategies, helplines
src/ui/              form engine, record lists, sheets, charts, timers
src/pages/           one file per area
```

## Behaviour worth knowing

- **Discipline score** is a weighted share of what was due. One miss costs only its own share. A lapse never lowers it.
- **Runs** forgive one missed day; two in a row end them. Weekly habits become due only when time is running out.
- **Alcohol safety**: a higher-risk assessment removes "starting today", puts medical advice first in the programme and gates the counter. The app never gives a detox or tapering schedule.
- **A lapse** resets the current run but never the total of alcohol-free days.
- **Reminders** appear while the app is open. With no server of its own there are no push notifications, so Preferences exports repeating calendar alarms instead.
- **Stoic passages** are plain-English renderings with references, not published translations. Scripture is the King James Version.

ASCEND is not a medical device and does not diagnose. Have the risk check and safety wording reviewed by a clinician before offering it to other people.
