# RoomScout — UCSD Classroom Finder

RoomScout is a browser-only UC San Diego classroom finder concept. It helps students who know their course but not the building or floor find their way to a classroom. Search by course, building, or room; explore a schematic floor plan or campus route; check accessibility and nearby essentials; and save places in the browser.

## Try it

- **App:** [Open RoomScout](https://e2359.github.io/roomscout-ucsd/)
- **Project page:** [What it does and how to use it](https://e2359.github.io/roomscout-ucsd/project.html)
- **Repository:** [E2359/roomscout-ucsd](https://github.com/E2359/roomscout-ucsd)

Search any of the **41 Fall 2026 DSC course listings** (for example, **DSC 010**, **DSC 102**, or **DSC 190**). The app includes official listing titles, instructors, units, and section counts. Open a course in the [official UCSD Class Planner](https://classplanner.apps.ucsd.edu/search) to choose your exact section and verify its room. Add that room in RoomScout to visualize it. Your classes, saved places, weekly plan, and theme preference stay in this browser using local storage.

## Project notes

See [`project.html`](project.html) for the problem, features, examples, and data limitations.

## Data status

The Fall 2026 DSC course listings in fa26-courses.js come from the official Class Planner search. The five other built-in examples, their meeting times, room assignments, amenities, and all diagrams are illustrative; they are not official UCSD classroom or architectural data. A course can have multiple lecture sections and room assignments, so verify the exact section in the [official Class Planner](https://classplanner.apps.ucsd.edu/search). Student-added class details stay in this browser. Directions and maps are schematic and should not be used as authoritative wayfinding.

## Run locally

Open `index.html` in a browser. The app is static HTML, CSS, and JavaScript; it needs no build step or account.
