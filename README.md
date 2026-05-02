# Study Timer

A focused, single-page study timer built with Angular. Tracks your daily study sessions, survives page refreshes, and auto-resets at the start of each new day.

---

## Screenshots

### Dark Theme (Espresso)
<!-- Add screenshot: docs/dark-theme.png -->
![Dark Theme](docs/dark-theme.png)

### Light Theme
<!-- Add screenshot: docs/light-theme.png -->
![Light Theme](docs/light-theme.png)

### Study Log
<!-- Add screenshot: docs/study-log.png -->
![Study Log](docs/study-log.png)

---

## Features

- **Countdown timer** — set a duration in hours and minutes, timer starts immediately
- **Pause & Resume** — stop and continue without losing progress
- **Reset** — logs elapsed time and resets to the original duration
- **Survives refresh** — timer keeps running correctly across page reloads using timestamps
- **Auto-resets daily** — on first load of a new day, the previous session is logged and the timer clears
- **Study log** — history of completed sessions with total time per day
- **Reset today** — wipe today's timer and log entry with a single click
- **Light / Dark themes** — warm espresso brown (dark) and lavender indigo (light), toggled from the header and persisted across sessions
- **SVG progress ring** — colour-shifts from amber → orange → red as time runs out

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Angular 21](https://angular.dev) (standalone components) |
| Language | TypeScript |
| Styling | CSS custom properties (variables) |
| Reactive state | RxJS `BehaviorSubject` |
| Persistence | Browser `localStorage` |
| Build tool | Angular CLI + Vite |
| Node | v22 (via nvm) |

---

## Getting Started

### Prerequisites

- Node.js v18+
- Angular CLI — `npm install -g @angular/cli`

### Run locally

```bash
git clone https://github.com/Shravya-Siluveru/study-timer.git
cd study-timer
npm install
ng serve
```

Open [http://localhost:4200](http://localhost:4200).

### Build for production

```bash
ng build
```

Output goes to `dist/study-timer/`.

---

## How It Works

1. Enter hours and minutes, click **Set & Start** — countdown begins immediately
2. Use **Pause / Resume** to take breaks without losing progress
3. **Reset** logs your elapsed time for the day and returns to the full duration
4. When the timer hits 00:00:00 it auto-stops and logs the full session
5. On your next visit after midnight, the previous day's time is saved to the log and the timer clears

---

## Project Structure

```
src/
├── app/
│   ├── app.ts            # Root component — UI logic, theme toggle
│   ├── app.html          # Template (SVG ring, controls, log)
│   ├── app.css           # Component styles using CSS variables
│   ├── app.config.ts     # Angular bootstrap config
│   └── timer.service.ts  # Timer state, persistence, study log
├── styles.css            # Global CSS variables for dark & light themes
└── index.html
```
