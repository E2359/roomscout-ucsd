# RoomScout — UCSD Classroom Finder

RoomScout is a browser-only UC San Diego classroom finder concept. It helps students who know their course but not the building or floor find their way to a classroom. Search by course, building, or room; explore a schematic floor plan or campus route; check accessibility and nearby essentials; and save places in the browser.

## Try it

- **App:** [Open RoomScout](https://e2359.github.io/roomscout-ucsd/)
- **Project page:** [What it does and how to use it](https://e2359.github.io/roomscout-ucsd/project.html)
- **Repository:** [E2359/roomscout-ucsd](https://github.com/E2359/roomscout-ucsd)

Search any of the **41 Fall 2026 DSC course listings** (for example, **DSC 010**, **DSC 102**, or **DSC 190**). Choose a lecture section to see its verified building and room, then open the focused UCSD map or add the lecture directly to My Day. Share a link to the exact lecture section, or export My Day as an `.ics` calendar file. My Day links consecutive classes to Google Maps walking directions and flags gaps under 15 minutes. Compare the schedule gap with Maps’ current route estimate; RoomScout does not calculate its own walking time. Remote and TBA sections are labeled without a campus building. Class selections stay in this browser using local storage.

## Project notes

See [`project.html`](project.html) for the problem, features, examples, and data limitations.

## Data status

The Fall 2026 DSC course listings in fa26-courses.js come from the official Class Planner search. Lecture choices in fa26-lectures.js are a snapshot of the public Class Planner API for term FA26, retrieved 2026-11-30; room assignments were read from the signed-in Class Planner workspace on the same date. This release supports FA26 DSC only; broader department and quarter coverage needs current catalog and room data. Refresh the catalog and room assignments when UCSD updates the quarter schedule. The site links to UCSD's [official classroom photos and floor plans](https://facilities.ucsd.edu/NA/ClassroomAttributes/Default.htm?view=ClassroomAttributes) and [campus map](https://campusmap.ucsd.edu/). RoomScout's built-in room diagrams and step-by-step room routes remain schematic; Google Maps opens building-to-building walking directions. Check UCSD's map for current campus paths and access information. The five other built-in examples, their room assignments, and amenities are illustrative; they are not official UCSD classroom data. Confirm exact rooms in the [official Class Planner](https://classplanner.apps.ucsd.edu/search). Student-added class details stay in this browser.

## Run locally

Open `index.html` in a browser. The app is static HTML, CSS, and JavaScript; it needs no build step or account.
