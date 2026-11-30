# RoomScout — UCSD Classroom Finder

RoomScout is a browser-only UC San Diego classroom finder concept. It helps students who know their course but not the building or floor find their way to a classroom. Search by course, building, or room; explore a schematic floor plan or campus route; check accessibility and nearby essentials; and save places in the browser.

## Try it

- **App:** [Open RoomScout](https://e2359.github.io/roomscout-ucsd/)
- **Project page:** [What it does and how to use it](https://e2359.github.io/roomscout-ucsd/project.html)
- **Repository:** [E2359/roomscout-ucsd](https://github.com/E2359/roomscout-ucsd)

Search **DSC 190**, **CSE 11**, or **MATH 18**. Select a result to update the destination, switch floors, toggle between the indoor plan and campus view, zoom the map, and save the sample class. Saved places stay in the same browser using local storage.

## Project notes

See [`project.html`](project.html) for the problem, features, examples, and data limitations.

## Data status

Course times, classroom assignments, building labels, amenities, and diagrams are illustrative demo content. They are not an official UC San Diego schedule or architectural plan. Replace the entries in `app.js` and the schematic with verified data before students rely on the app.

## Run locally

Open `index.html` in a browser. The app is static HTML, CSS, and JavaScript; it needs no build step or account.
