# RoomScout

A UC San Diego classroom finder for Fall 2026 Data Science lectures. Search by course code, title, topic, or instructor, choose your enrolled lecture, and see its building and room.

**Live app:** [RoomScout](https://e2359.github.io/roomscout-ucsd/)  
**Project overview:** [About RoomScout](project.html)

## Features

- Direct lecture choices with meeting times, building names, and room numbers
- A pannable, zoomable campus map that centers the selected building
- Walking directions, official UCSD map and classroom resources
- My places and My day saved on the current device
- Shareable lecture links and calendar export for scheduled meetings
- Responsive layout, keyboard controls, and light and dark themes

## Data and limitations

Course and lecture data are a Fall 2026 snapshot from UCSD Class Planner, checked November 30, 2026. Some listings have no lecture, and remote or unassigned sections have no campus pin. Confirm your current room in [Class Planner](https://classplanner.apps.ucsd.edu/search).

Building coordinates come from [UCSD Building Points Public](https://admin-enterprise-gis.ucsd.edu/server/rest/services/BaseData/Campus_Map_Vector/MapServer/26). The pin indicates the building, not an indoor room position. Map tiles are provided by Esri and its contributors and require an internet connection. Walking directions open Google Maps. RoomScout does not calculate travel times or verify accessible entrances.

Student-entered classes, saved places, and selections are stored in the browser. The app does not require a UCSD login. Calendar export uses the Fall 2026 instructional date range and excludes listed holidays. Check exported events against your schedule.

## Run locally

Serve this directory with any static web server, for example

```sh
python3 -m http.server 8765
```

Open http://localhost:8765. No build step is required.

## Check the snapshot

```sh
node --test tests/catalog.test.cjs
```

To update the term, refresh the course and lecture snapshots, building coordinate mapping, term labels, share parameters, and calendar dates together.
