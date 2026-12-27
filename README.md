# Weekly Schedule

A drag-and-drop weekly planner built with React, TypeScript and Vite.

**Live demo:** https://iansucode.github.io/weekly-schedule/

## Features

- **Activity list**: create, edit and delete reusable activities (title, description, place, duration, color).
- **Weekly grid**: Sunday to Saturday, 6 AM to 8 PM, in 5-minute steps.
- **Add to schedule**: an activity drops into the first free slot of the week.
- **Drag and resize**: move an item to another day or time, or drag its bottom edge to change its length. Items cannot overlap.
- **Saved in the browser**: activities and the schedule are kept in `localStorage`, so they survive a page reload. Editing an activity updates its name and color on the schedule too.
- **Clear**: empty the whole week with one button.

## Tech stack

- React 19 + TypeScript
- Vite 6
- Tailwind CSS 4
- [react-grid-layout](https://github.com/react-grid-layout/react-grid-layout) for the drag-and-drop grid
- [Headless UI](https://headlessui.com/) for dialogs

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Then open http://localhost:5173.

Other scripts:

| Command | What it does |
| --- | --- |
| `npm run build` | Type-check and build to `dist/` |
| `npm run preview` | Serve the built app |
| `npm run lint` | Run ESLint |

## Project structure

```
src/
  App.tsx                    App settings, schedule state, "add to schedule" logic
  components/
    ActivityList.tsx         Activity cards with edit / delete / add buttons
    ActivityForm.tsx         Create / edit form
    WeeklySchedule.tsx       The weekly grid (react-grid-layout)
  hooks/usePersistentState.ts  useState backed by localStorage
  defaultActivities.ts       Sample activities for the first visit
```

Settings such as the first hour, number of hours, step size and colors are in `src/App.tsx`.

## Deployment

The live demo is a copy of a `main` build kept in the [iansucode.github.io](https://github.com/ianSuCode/iansucode.github.io) repository under `weekly-schedule/`.

Every push to `main` also runs `.github/workflows/deploy.yml`, which lints, builds and publishes `dist/` to the `gh-pages` branch. To serve the app from this repository instead, set **Settings → Pages → Source** to the `gh-pages` branch.
