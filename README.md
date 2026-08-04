# RepTimer — Gym Coach Timer

A production-ready, mobile-first PWA built for gym coaches, personal trainers,
CrossFit instructors and boxing trainers. RepTimer gives you a huge animated
countdown ring, voice announcements, vibration feedback, and one-tap rest
buttons so you can run sets without ever fumbling with the phone.

> **Stack:** React 18 · Vite 5 · TailwindCSS 3 · Framer Motion · Web Speech API · Vibration API · Wake Lock API · Vite PWA (Workbox) · React Router

---

## Features

- **Huge animated countdown ring** — visible from across a gym, with color
  phases (green → yellow → red), a smooth circular progress arc and a
  final-10-second pulse.
- **One-tap rest buttons** — 1, 2, and 3 minute presets plus a custom timer.
- **Exercise stopwatch** — start, pause, resume, reset.
- **Workout rounds counter** — increment / decrement / reset.
- **Interval mode** — auto-alternating work / rest with prep and N rounds.
- **Circuit mode** — same as interval, but rotates through a list of
  custom-named exercises round by round.
- **Voice cues** — *"Rest time is over"*, *"3, 2, 1, Go"* via the Web Speech API.
- **Audio beeps** — synthesised with WebAudio (no audio file downloads).
- **Vibration alerts** on supported devices.
- **Fullscreen gym mode** — dark, distraction-free.
- **Screen wake-lock** — keeps the phone awake during a workout.
- **Saved routines + workout history** — stored entirely in `localStorage`.
- **Strength Progression Tracker** — log weight & reps (manually or mid-workout), calculate Estimated One-Rep Max (1RM) using the Epley formula, and view interactive SVG charts showing 1RM, Max Weight, and Volume over time.
- **PWA** — installable on Android and iPhone, fully offline after install,
  app manifest, service worker, dark theme color.
- **Background-resilient timing** — the countdown is computed from absolute
  timestamps so it stays correct when the screen turns off or the browser
  throttles timers.

---

## Project structure

```
reptimer/
├─ public/
│  ├─ favicon.svg
│  ├─ robots.txt
│  └─ icons/
│     ├─ icon.svg
│     ├─ icon-192.png
│     └─ icon-512.png
├─ src/
│  ├─ components/
│  │  ├─ CountdownTimer.jsx        # Huge animated ring
│  │  ├─ Stopwatch.jsx              # Exercise stopwatch
│  │  ├─ QuickRestButtons.jsx       # 1/2/3 minute presets
│  │  ├─ CustomTimerInput.jsx       # Custom minutes:seconds
│  │  ├─ RoundsCounter.jsx
│  │  ├─ ExerciseNameDisplay.jsx
│  │  ├─ ModeSwitch.jsx             # Manual / Interval / Circuit
│  │  ├─ IntervalControls.jsx
│  │  ├─ FullscreenOverlay.jsx
│  │  ├─ NavBar.jsx
│  │  └─ PageHeader.jsx
│  ├─ pages/
│  │  ├─ Landing.jsx
│  │  ├─ Timer.jsx                  # Main workout screen
│  │  ├─ Routines.jsx
│  │  ├─ Progress.jsx               # Strength tracking and SVG charts
│  │  └─ Settings.jsx
│  ├─ hooks/
│  │  ├─ useTimer.js                # rAF + timestamp-based countdown
│  │  ├─ useStopwatch.js
│  │  ├─ useWakeLock.js
│  │  └─ useLocalStorage.js
│  ├─ utils/
│  │  ├─ audio.js                   # WebAudio beeps
│  │  ├─ voice.js                   # Web Speech API
│  │  ├─ vibration.js
│  │  └─ format.js
│  ├─ context/SettingsContext.jsx
│  ├─ App.jsx
│  ├─ main.jsx
│  └─ index.css
├─ index.html
├─ tailwind.config.js
├─ postcss.config.js
├─ vite.config.js
├─ Dockerfile
├─ render.yaml
└─ package.json
```

---

## Local development

Requirements: **Node.js ≥ 18** and npm.

```bash
npm install
npm run dev        # http://localhost:5173
```

To test the production build locally (including PWA + service worker):

```bash
npm run build
npm run preview    # http://localhost:4173
```

> **Tip:** PWA install prompts and the Wake Lock API only work over `https` or
> `http://localhost`. Use `localhost` (not `127.0.0.1`) on iOS.

---

## Deploying to Render (free Static Site)

RepTimer is a pure SPA — Render's **Static Site** plan is free and perfect for
it.

### Option A — One-click via the included `render.yaml` blueprint

1. Push this folder to a new GitHub / GitLab / Bitbucket repository.
2. Go to <https://dashboard.render.com> → **New +** → **Blueprint**.
3. Select your repository. Render auto-detects `render.yaml` and proposes the
   `reptimer` service.
4. Click **Apply**. First build takes ~1 minute. Render returns a URL like
   `https://reptimer-xxxx.onrender.com`.

The blueprint already configures:

- `buildCommand: npm install && npm run build`
- `staticPublishPath: ./dist`
- SPA rewrite (`/* → /index.html`) so deep links work
- Long cache for hashed assets, no-cache for `sw.js` and `manifest.webmanifest`
- Sensible security headers + `Permissions-Policy: screen-wake-lock=(self)`

### Option B — Manual setup (no blueprint)

1. Dashboard → **New +** → **Static Site**.
2. Connect your repo and pick the branch.
3. Settings:
   - **Build Command:** `npm install && npm run build`
   - **Publish Directory:** `dist`
4. Under **Redirects/Rewrites** add a rule:
   - Source: `/*` · Destination: `/index.html` · Type: **Rewrite**
5. Under **Headers** add:
   - `/sw.js` → `Cache-Control: no-cache`
   - `/manifest.webmanifest` → `Cache-Control: no-cache`
   - `/assets/*` → `Cache-Control: public, max-age=31536000, immutable`
6. **Create Static Site**.

### Custom domain

Render → your service → **Settings → Custom Domains**. Add a CNAME at your DNS
provider pointing to the Render hostname. HTTPS is provisioned automatically.

---

## Deploying with Docker (optional)

```bash
docker build -t reptimer .
docker run --rm -p 8080:80 reptimer
# → http://localhost:8080
```

The image builds a static bundle and serves it with nginx (SPA fallback, gzip,
PWA-friendly caching). Use it on Fly.io, Railway, Cloud Run, etc.

---

## Installing as a PWA

- **Android (Chrome):** Open the URL → menu (⋮) → **Install app**.
- **iOS (Safari):** Open the URL → Share → **Add to Home Screen**.
- After install, RepTimer launches in standalone mode, runs offline and uses
  the dark theme color.

> If you update the deployed app and don't see changes on an installed device,
> the service worker auto-updates on next launch. To force-refresh, open the
> URL once in a browser tab.

---

## Customising

- **App name + colors:** edit `tailwind.config.js` and the manifest block in
  `vite.config.js`.
- **Default voice / language:** `src/context/SettingsContext.jsx` (`voiceLang`).
- **Quick rest presets:** `src/components/QuickRestButtons.jsx`.
- **Final-second cue logic:** `src/pages/Timer.jsx` → `handleSecond` /
  `handleEnd`.

---

## License

MIT — feel free to ship it under your own gym brand.
