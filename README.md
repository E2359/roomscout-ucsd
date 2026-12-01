# RoomScout — UCSD Classroom Finder

RoomScout is a browser-only UC San Diego classroom finder concept. It helps students who know their course but not the building or floor find their way to a classroom. Search by course, building, or room; explore a schematic floor plan or campus route; check accessibility and nearby essentials; and save places in the browser.

## Try it

- **App:** [Open RoomScout](https://e2359.github.io/roomscout-ucsd/)
- **Project page:** [What it does and how to use it](https://e2359.github.io/roomscout-ucsd/project.html)
- **Repository:** [E2359/roomscout-ucsd](https://github.com/E2359/roomscout-ucsd)

Search any of the **41 Fall 2026 DSC course listings** (for example, **DSC 010**, **DSC 102**, or **DSC 190**). The app shows lecture choices with meeting times, keeping section selection simple. Lecture data is bundled with the site so the choices load on GitHub Pages, and selected lectures stay saved in this browser. The public section feed does not include classroom locations; open the [official UCSD Class Planner](https://classplanner.apps.ucsd.edu/search) to confirm a selected lecture's room. RoomScout pre-fills its meeting days and time when you add that room. Official UCSD classroom photos, floor plans, and campus maps are linked beside the schematic. Your classes, saved places, weekly plan, and theme preference stay in this browser using local storage.

## Project notes

See [`project.html`](project.html) for the problem, features, examples, and data limitations.

## Data status

The Fall 2026 DSC course listings in fa26-courses.js come from the official Class Planner search. Lecture choices in fa26-lectures.js are a snapshot of the public Class Planner API for term FA26, retrieved 2026-11-30; they include section codes, meetings, and instructors but not room numbers. Refresh the snapshot when UCSD updates its catalog. The site links to UCSD's [official classroom photos and floor plans](https://facilities.ucsd.edu/NA/ClassroomAttributes/Default.htm?view=ClassroomAttributes) and [campus map](https://campusmap.ucsd.edu/). RoomScout's built-in diagrams and routes remain schematic; use UCSD's maps for real wayfinding. The five other built-in examples, their room assignments, and amenities are illustrative; they are not official UCSD classroom data. Confirm exact rooms in the [official Class Planner](https://classplanner.apps.ucsd.edu/search). Student-added class details stay in this browser.

## Run locally

Open `index.html` in a browser. The app is static HTML, CSS, and JavaScript; it needs no build step or account.
