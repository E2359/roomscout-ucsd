# RoomScout

A UC San Diego classroom finder for Data Science lectures. Search by course code, title, topic, or instructor, choose your lecture, and see its building and room.

**Live app:** [RoomScout](https://e2359.github.io/roomscout-ucsd/)  
**Project overview:** [About RoomScout](project.html)

## Features

- Winter 2027 and Fall 2026 quarter selection, with separate saved places and schedules
- Direct lecture choices with meeting times, building names, and room numbers
- A pannable, zoomable campus map with building pins
- Walking directions and official UCSD map and classroom resources
- Shareable lecture links and calendar export
- Responsive layout, keyboard controls, and light and dark themes

## Data and limitations

Winter 2027 has 44 DSC listings and 41 lecture sections in the December 16, 2026 snapshot. UCSD's public [Class Planner](https://classplanner.apps.ucsd.edu/search) provides the catalog and meeting times. RoomScout matches 30 lecture sections to public [TSS++](https://tssplusplus.vercel.app/) room data using the event ID, meeting days, and times. Eleven sections have no matching room in the snapshot. Some may be TBA or lack a matching TSS++ record. Confirm current assignments in Class Planner. TSS++ is an independent project and its data may be older than the catalog.

Fall 2026 remains available as a historical snapshot checked November 30, 2026. Remote or unassigned sections have no campus pin.

Building coordinates come from [UCSD Building Points Public](https://admin-enterprise-gis.ucsd.edu/server/rest/services/BaseData/Campus_Map_Vector/MapServer/26). A pin marks a building, not an indoor room. Ledden Auditorium is shown at the Humanities and Social Sciences building. Map tiles are provided by Esri and its contributors and require internet access. Walking directions open Google Maps. RoomScout does not verify indoor routes, accessibility, or walking times.

Student-entered classes, saved places, and schedules stay in the current browser. No UCSD login is required. Calendar export uses the selected quarter's instructional dates and excludes UCSD holidays. Check exported events against your schedule.

## Run locally

Serve this directory with any static web server, for example

```sh
python3 -m http.server 8765
```

Open http://localhost:8765. No build step is required.

## Check and refresh

```sh
node --test tests/catalog.test.cjs
python3 scripts/refresh-winter.py
```

The refresh script requires Python 3.9+ and curl. It retrieves public catalog and TSS++ data, matches room records conservatively, and writes `wi27-data.js`. It does not use credentials or save instructor email addresses. Review changes and run the tests before publishing. Add new building coordinates from UCSD GIS when needed. For a new quarter, update the term configuration, snapshot, calendar dates, and tests together.

UCSD's [2026–27 academic calendar](https://blink.ucsd.edu/instructors/resources/academic/calendars/2026.html) supplies the export dates and holidays.
