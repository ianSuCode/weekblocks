# Weekblocks

Plan a typical week by placing reusable activities on a drag-and-drop grid. Everything stays in your browser: no account, no server.

![A week planned in Weekblocks](docs/screenshot.png)

Weekblocks is the finished, redesigned successor to `weekly-schedule`. The commit history carries over from that project.

## What it does

- **Activities**: create the things you do every week, with a usual length, color, place and description.
- **Three ways to schedule**: drag an activity onto the week, click an empty time, or press + for the next opening.
- **No overlaps**: dropping on an occupied time slides the block to the nearest opening that day.
- **Adjust**: drag a block to move it, drag its bottom edge to change its length, or open it to type exact times.
- **Repeat and annotate**: copy a block to other days, and give each one its own note.
- **Undo and redo** for every change.
- **Phone layout**: one day at a time; long-press a block to drag it.
- **Settings**: visible hours, first day of the week, 12- or 24-hour clock. Light and dark follow your system.

### Keyboard

| Key | Action |
| --- | --- |
| Enter | Open the focused block |
| Arrow keys | Move it by 5 minutes or a day |
| Shift + Up / Down | Shorten or lengthen it |
| Delete | Remove it |
| Ctrl/Cmd + Z, Ctrl/Cmd + Shift + Z | Undo, redo |

## Run locally

Requires Node.js 22.12 or newer.

```bash
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built app |
| `npm test` | Run the unit tests |
| `npm run lint` | Run ESLint |

Built with React 19, TypeScript, Vite and Tailwind CSS 4.

## Project structure

```
src/
  App.tsx              State, dialogs and every edit to the plan
  components/          Week grid, activity list, forms
  hooks/
    useBlockDrag.ts    Mouse and touch dragging, auto-scroll
    usePlan.ts         The plan, with undo and saving
  lib/
    schedule.ts        Pure time logic: gaps, conflicts, snapping
    storage.ts         Loading, validating and converting saved data
```

## Data

The plan is stored in `localStorage` under `weekblocks:plan`. On first run, data saved by `weekly-schedule` is imported if it exists on the same origin (for example, both apps served from the same `github.io` domain). The old data is left untouched.

## Deployment

Every push to `main` lints, tests and builds the app, then publishes `dist/` to the `gh-pages` branch. To serve it, set **Settings → Pages → Source** to the `gh-pages` branch once.
