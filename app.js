const requestedTerm = new URLSearchParams(location.search).get('term');
const activeTerm = requestedTerm === 'FA26' ? 'FA26' : 'WI27';
const winterSnapshot = window.wi27LectureCatalog?.retrieved;
const winterSnapshotLabel = winterSnapshot
  ? new Date(winterSnapshot + 'T12:00:00Z').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  : 'date unavailable';
const termInfo = activeTerm === 'FA26'
  ? { label: 'Fall 2026', snapshot: 'Nov 30, 2026', start: [2026, 8, 24], end: [2026, 11, 4], holidays: ['20261111','20261126','20261127'] }
  : { label: 'Winter 2027', snapshot: winterSnapshotLabel, start: [2027, 0, 4], end: [2027, 2, 12], holidays: ['20270118','20270215'] };
const storageKey = name => activeTerm === 'FA26' ? 'roomscout-' + name : 'roomscout-wi27-' + name;
const classes = [
  { id: 'dsc190', course: 'DSC 190', name: 'Tools of the Trade', room: '2305', buildingCode: 'HDSI · BUILDING 1', building: 'Halıcıoğlu Data Science Institute', floor: 2, time: 'Mon & Wed · 2:00 PM', duration: '50 min', roomType: 'CLASSROOM', route: 'Straight down the hall · about 2 min', amenities: 'Water refill · quiet study · restroom' },
  { id: 'cse11', course: 'CSE 11', name: 'Accelerated Intro to Programming', room: '3301', buildingCode: 'CSE · BUILDING 4', building: 'Computer Science & Engineering', floor: 3, time: 'Tue & Thu · 9:30 AM', duration: '50 min', roomType: 'LECTURE HALL', route: 'Take the elevator to level 3 · about 3 min', amenities: 'Restroom · water refill · elevator' },
  { id: 'math18', course: 'MATH 18', name: 'Linear Algebra', room: '1202', buildingCode: 'CENTER HALL · BUILDING 2', building: 'Center Hall', floor: 1, time: 'Mon, Wed & Fri · 11:00 AM', duration: '50 min', roomType: 'LECTURE HALL', route: 'Turn left from the main entry · about 1 min', amenities: 'Restroom · seating · step-free entrance' },
  { id: 'ethn1', course: 'ETHN 1', name: 'Introduction to Ethnic Studies', room: '2208', buildingCode: 'SOLIS · BUILDING 3', building: 'Solis Hall', floor: 2, time: 'Tue & Thu · 12:30 PM', duration: '80 min', roomType: 'CLASSROOM', route: 'Follow the central corridor · about 2 min', amenities: 'Restroom · water refill · nearby cafe' },
  { id: 'cogs18', course: 'COGS 18', name: 'Introduction to MATLAB', room: '1304', buildingCode: 'HDSI · BUILDING 1', building: 'Halıcıoğlu Data Science Institute', floor: 1, time: 'Wed · 4:00 PM', duration: '50 min', roomType: 'COMPUTER LAB', route: 'Room is just off the lobby · about 1 min', amenities: 'Water refill · quiet study · restroom' },
];
classes.forEach(item => { item.demo = true; });
const catalogClasses = (activeTerm === 'FA26' ? window.fa26DscCourses : window.wi27DscCourses) || [];
const catalogSectionData = new Map();
const selectedSections = new Map(JSON.parse(localStorage.getItem(storageKey('sections')) || '[]'));
const bundledLectureCourses = (activeTerm === 'FA26' ? window.fa26LectureCatalog : window.wi27LectureCatalog)?.courses || [];
const officialCampusMapBase = 'https://experience.arcgis.com/experience/c97d6e2efd7947d38738d5184b2debc7/';
const campusBuildingsDataSource = 'dataSource_5-19c96a4e091-layer-70';
const campusBuildingNames = {
  CSB: 'Cognitive Science Building', CAT: 'Catalyst', LEDDN: 'Ledden Auditorium',
  CENTR: 'Center Hall', COA: 'Coalition Building', DIB: 'Design and Innovation Building',
  FAH: 'Franklin Antonio Hall', HDSI: 'Halıcıoğlu Data Science Institute', HSS: 'Humanities and Social Sciences Building',
  MANDE: 'Mandeville Center', MOS: 'Mosaic Building', PCYNH: 'Pepper Canyon Hall', PODEM: 'Podemos', WLH: 'Warren Lecture Hall'
};
let sectionDataStatus = bundledLectureCourses.length ? 'ready' : 'error';
bundledLectureCourses.forEach(record => {
  const key = `${record.subject_code} ${record.course_code}`;
  if (!catalogSectionData.has(key)) catalogSectionData.set(key, []);
  catalogSectionData.get(key).push(record);
});
let activeClass = catalogClasses.find(item => item.course === 'DSC 010') || catalogClasses[0] || classes[0];
let activeFloor = activeClass.floor;
let isCampusView = false;
let zoomLevel = 1;
let toastTimer;
let savedIds = JSON.parse(localStorage.getItem(storageKey('saved')) || '[]');
let customClasses = JSON.parse(localStorage.getItem(storageKey('classes')) || '[]');
let scheduleIds = JSON.parse(localStorage.getItem(storageKey('schedule')) || '[]');
const scheduleSections = new Map(JSON.parse(localStorage.getItem(storageKey('schedule-sections')) || '[]'));
function scheduledSection(id) { return scheduleSections.get(id) || selectedSections.get(id)?.lecture; }
let routeMode = 'standard';

const $ = (selector) => document.querySelector(selector);
const esc = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const search = $('#courseSearch');
const resultList = $('#resultList');

function announce(message) {
  const toast = $('#toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2400);
}

function sectionCourseKey(course) {
  const match = String(course).match(/^([A-Z]+)\s+(.+)$/);
  return match ? `${match[1]} ${match[2]}` : String(course);
}

function meetingLocations(section) {
  const classMeetings = (section.meetings || []).filter(meeting => meeting.meeting_kind === 'class');
  const read = value => typeof value === 'string' ? value : (value?.name || value?.label || value?.long_name || value?.code || '');
  const sectionLocation = section.location || section.room_location || {};
  const locations = classMeetings.map(meeting => {
    const location = meeting.location || meeting.facility || meeting.room_location || {};
    const building = read(meeting.building_name || meeting.facility_name || meeting.building || location.building_name || location.buildingName || location.building || location.facility_name || sectionLocation.building_name || sectionLocation.building);
    const code = read(meeting.building_code || meeting.facility_code || location.building_code || location.buildingCode || location.code || (typeof meeting.location === 'string' ? meeting.location : '') || sectionLocation.building_code || sectionLocation.buildingCode || sectionLocation.code);
    const room = read(meeting.room_name || meeting.room_number || meeting.room_code || meeting.room || location.room_name || location.roomNumber || location.room || location.number || sectionLocation.room_name || sectionLocation.room_number || sectionLocation.roomNumber || sectionLocation.room);
    return { building, code, room };
  }).filter(location => location.building || location.code);
  return [...new Map(locations.map(location => [`${location.building}|${location.code}|${location.room}`, location])).values()];
}

function sectionLocationStatus(section) {
  const meetings = (section.meetings || []).filter(meeting => meeting.meeting_kind === 'class');
  if (meetings.some(meeting => meeting.is_remote)) return 'Remote lecture · no campus building to show.';
  if (meetings.some(meeting => meeting.is_tba) || !meetingLocations(section).length) return 'No room is available in this snapshot. Confirm in Class Planner.';
  return '';
}

function campusMapUrl(locations = []) {
  const selections = locations.map(location => {
    const safe = value => String(value).replace(/'/g, "''");
    const gisNames = { HDSI: 'Halicioglu Data Science Institute', COA: 'Coalition',
      PCYNH: 'Pepper Canyon Hall', MOS: 'Mosaic', LEDDN: 'Humanities and Social Sciences' };
    const buildingName = gisNames[location.code] || roomScoutBuildings[location.code]?.[0] || location.building;
    const where = buildingName
      ? `FacilityLongName='${safe(buildingName)}'`
      : `BuildingAliases LIKE '%${safe(location.code)}%'`;
    return `where:${campusBuildingsDataSource}:${encodeURIComponent(where)}`;
  });
  const params = selections.length ? `data_s=${selections.join(',')}&zoom_to_selection=true` : '';
  return params ? `${officialCampusMapBase}#${params}` : officialCampusMapBase;
}

function formatSectionMeetings(section) {
  const meetings = (section.meetings || []).filter(meeting => meeting.meeting_kind === 'class');
  if (!meetings.length || meetings.some(meeting => meeting.is_tba)) return 'Meeting time TBA';
  if (meetings.some(meeting => meeting.is_remote)) return 'Remote';
  const days = sectionDays(section).join('/');
  const start = meetings[0].start_time_display;
  const end = meetings[0].end_time_display;
  return [days, start && end ? `${start}–${end}` : 'Time TBA'].filter(Boolean).join(' · ');
}

function sectionDays(section) {
  const order = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  return [...new Set((section.meetings || [])
    .filter(meeting => meeting.meeting_kind === 'class')
    .map(meeting => meeting.day_name?.slice(0, 3)).filter(Boolean))]
    .sort((a, b) => order.indexOf(a) - order.indexOf(b));
}

function sectionTimeForInput(display) {
  const match = String(display || '').match(/^(\d{1,2}):(\d{2})(am|pm)$/i);
  if (!match) return '';
  let hour = Number(match[1]) % 12;
  if (match[3].toLowerCase() === 'pm') hour += 12;
  return `${String(hour).padStart(2, '0')}:${match[2]}`;
}

function sectionMeetingMinutes(display) {
  const value = sectionTimeForInput(display);
  if (!value) return null;
  const [hour, minute] = value.split(':').map(Number);
  return hour * 60 + minute;
}

function sectionDuration(section) {
  const meeting = (section.meetings || []).find(item => item.meeting_kind === 'class');
  const start = sectionMeetingMinutes(meeting?.start_time_display);
  const end = sectionMeetingMinutes(meeting?.end_time_display);
  return start !== null && end !== null && end > start ? `${end - start} min` : 'Duration varies';
}

function sectionLabel(section) {
  const type = String(section.instruction_type_name || 'section').replace(/\b\w/g, char => char.toUpperCase());
  const rawCode = String(section.section_code || '').replace(/-(LE|DI|LA|SE|IN)$/i, '');
  const code = type.toLowerCase() === 'lecture' ? rawCode.split('-')[0] : rawCode;
  return `${type} ${code || section.section_id}`;
}

function sectionsForCourse(item) {
  const records = catalogSectionData.get(sectionCourseKey(item.course)) || [];
  const allLectures = records.flatMap(record => record.sections || [])
    .filter(section => String(section.instruction_type_name || '').toLowerCase() === 'lecture')
    .filter(section => !item.sectionIds || item.sectionIds.includes(section.section_id));
  if (item.sectionIds || !item.instructors?.length) return allLectures;
  const wanted = item.instructors.map(name => name.toLowerCase()).filter(name => !name.startsWith('+'));
  const matched = allLectures.filter(section => (section.instructors || []).some(name => wanted.includes(name.toLowerCase())));
  return matched.length ? matched : (item.topic ? [] : allLectures);
}

function renderSectionPicker(item) {
  const picker = $('#sectionPicker');
  const selects = $('#sectionSelects');
  picker.hidden = item.dataType !== 'catalog';
  selects.innerHTML = '';
  $('#lectureChoices').replaceChildren();
  if (item.dataType !== 'catalog') return;
  $('#sectionPlannerLink').href = item.plannerUrl;
  $('#addVerifiedRoom').disabled = true;
  $('#addVerifiedRoom').textContent = 'Choose a lecture first';

  if (sectionDataStatus === 'loading') {
    $('#sectionPickerNote').textContent = 'Loading official lecture options…';
    return;
  }
  if (sectionDataStatus === 'error') {
    $('#sectionPickerNote').textContent = 'Lecture options are temporarily unavailable. Open Class Planner to choose the official lecture.';
    return;
  }

  const sections = sectionsForCourse(item);
  if (!sections.length) {
    $('#sectionPickerNote').textContent = 'No lecture options are listed for this course. Check Class Planner for its available sections.';
    return;
  }
  const grouped = new Map();
  sections.forEach(section => {
    const type = section.instruction_type_name || 'section';
    if (!grouped.has(type)) grouped.set(type, []);
    grouped.get(type).push(section);
  });
  let chosen = selectedSections.get(item.id) || {};
  // A single lecture has no ambiguity, so show its building immediately.
  if (sections.length === 1 && !chosen.lecture) {
    chosen = { ...chosen, lecture: sections[0].section_id };
    selectedSections.set(item.id, chosen);
    localStorage.setItem(storageKey('sections'), JSON.stringify([...selectedSections]));
  }
  const choices = $('#lectureChoices');
  choices.replaceChildren();
  for (const [type, options] of grouped) {
    const label = document.createElement('label');
    label.className = 'section-select-label';
    label.textContent = type.replace(/\b\w/g, char => char.toUpperCase());
    const select = document.createElement('select');
    select.className = 'section-select';
    select.dataset.component = type;
    const first = document.createElement('option');
    first.value = '';
    first.textContent = 'Choose a lecture';
    select.appendChild(first);
    options.forEach(section => {
      const option = document.createElement('option');
      option.value = section.section_id;
      option.textContent = `${sectionLabel(section)} · ${formatSectionMeetings(section)}`;
      option.dataset.label = sectionLabel(section);
      option.dataset.meeting = formatSectionMeetings(section);
      option.dataset.instructor = (section.instructors || []).join(', ');
      option.dataset.duration = sectionDuration(section);
      option.dataset.locations = JSON.stringify(meetingLocations(section));
      option.dataset.locationStatus = sectionLocationStatus(section);
      select.appendChild(option);
    });
    if (chosen[type] && !options.some(option => option.section_id === chosen[type])) {
      delete chosen[type];
      selectedSections.set(item.id, chosen);
      localStorage.setItem(storageKey('sections'), JSON.stringify([...selectedSections]));
    }
    select.value = chosen[type] || options[0].section_id;
    label.appendChild(select);
    selects.appendChild(label);
    options.forEach(section => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'lecture-choice';
      const location = meetingLocations(section)[0];
      const name = document.createElement('strong');
      name.textContent = sectionLabel(section);
      const time = document.createElement('span');
      time.textContent = formatSectionMeetings(section);
      const place = document.createElement('small');
      place.textContent = location ? [campusBuildingNames[location.code] || location.building || location.code, location.room && 'Room ' + location.room].filter(Boolean).join(' · ') : sectionLocationStatus(section) || 'Location unavailable';
      button.append(name, time, place);
      button.setAttribute('aria-pressed', String(select.value === section.section_id));
      button.addEventListener('click', () => {
        select.value = section.section_id;
        select.dispatchEvent(new Event('change', { bubbles: true }));
        if (window.matchMedia('(max-width: 680px)').matches) {
          $('.visual-panel').scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      });
      choices.appendChild(button);
    });
  }
  updateSelectedSectionSummary(item);
}

function updateSelectedSectionSummary(item) {
  const selects = [...$('#sectionSelects').querySelectorAll('select')];
  const selected = selects.map(select => ({ type: select.dataset.component, option: select.selectedOptions[0] }))
    .filter(entry => entry.option?.value)
    .map(entry => `${entry.option.dataset.label} · ${entry.option.dataset.meeting}${entry.option.dataset.instructor ? ` · ${entry.option.dataset.instructor}` : ''}`);
  const confirmed = Boolean(selectedSections.get(item.id)?.lecture);
  $('#sectionPickerNote').textContent = selected.length
    ? `${confirmed ? 'Selected' : 'Preview'}: ${selected.join('  /  ')}. ${confirmed ? '' : 'Choose your enrolled lecture to save or share it. '} ${selects.map(select => select.selectedOptions[0]?.dataset.locationStatus).filter(Boolean).join(' ')}${selects.some(select => select.selectedOptions[0]?.value && JSON.parse(select.selectedOptions[0].dataset.locations || '[]').length) ? ' The map highlights the assigned building.' : ''}`
    : sectionDataStatus === 'loading' ? 'Loading official lecture options…' : 'Choose your lecture to show its building on the map.';
  const primary = selects.map(select => select.selectedOptions[0]).find(option => option?.value);
  const locations = selects.map(select => select.selectedOptions[0])
    .filter(option => option?.value)
    .flatMap(option => JSON.parse(option.dataset.locations || '[]'));
  const buildingNames = [...new Set(locations.map(location => campusBuildingNames[location.code] || location.building || location.code))];
  const rooms = [...new Set(locations.map(location => location.room).filter(Boolean))];
  const locationStatus = primary?.dataset.locationStatus || '';
  window.RoomMap.show(locations);
  const buildingPoint = locations.map(location => roomScoutBuildings[location.code]).find(Boolean);
  const walkLink = $('#walkToBuilding');
  walkLink.hidden = !buildingPoint;
  if (buildingPoint) walkLink.href = `https://www.google.com/maps/dir/?api=1&destination=${buildingPoint[1]},${buildingPoint[2]}&travelmode=walking`;
  $('#lectureChoices').querySelectorAll('button').forEach((button, index) => {
    const section = sectionsForCourse(item)[index];
    button.setAttribute('aria-pressed', String(Boolean(section && section.section_id === selectedSections.get(item.id)?.lecture)));
  });
  const mapLink = $('#officialCampusMapLink');
  if (mapLink) {
    mapLink.href = locations.length ? campusMapUrl(locations) : 'https://campusmap.ucsd.edu/';
    mapLink.textContent = locations.length ? 'Open highlighted map ↗' : 'Campus map';
  }
  $('#addVerifiedRoom').disabled = !confirmed || !locations.length;
  $('#addVerifiedRoom').textContent = confirmed ? '＋ Add this lecture’s room to RoomScout' : 'Choose your lecture first';
  const lectureCount = sectionsForCourse(item).length;
  $('#roomName').textContent = primary ? `${primary.dataset.label}${rooms.length ? ` · Room ${rooms.join(', ')}` : ''}` : 'SELECT A SECTION';
  $('#buildingName').textContent = buildingNames.length ? buildingNames.join(' · ') : (locationStatus || 'Building depends on lecture section');
  $('#classTime').textContent = primary ? primary.dataset.meeting : `${item.units} units · ${item.level}`;
  $('#classDuration').textContent = primary ? primary.dataset.duration : `${lectureCount} lecture option${lectureCount === 1 ? '' : 's'}`;
  $('#mapBuildingName').textContent = locations.length ? [...new Set(locations.map(location => `${campusBuildingNames[location.code] || location.building || location.code} (${location.code})`))].join(' · ') : (locationStatus || 'Choose a lecture to show its building');
  $('#planCaption').textContent = locations.length ? 'CAMPUS BUILDING LOCATION' : 'BUILDING UNAVAILABLE';
  $('#mapSummaryTitle').textContent = primary ? `${item.course} · ${primary.dataset.label}` : 'Select your lecture';
  $('#routeSummary').textContent = locations.length
    ? locations.map(location => [campusBuildingNames[location.code] || location.building || location.code, location.room && `Room ${location.room}`].filter(Boolean).join(' · ')).join(' / ')
    : (locationStatus || 'Select a lecture above to focus its building on the UCSD map.');
  $('#scheduleAdd').hidden = false;
  $('#shareButton').hidden = !confirmed;
  $('#shareButton').setAttribute('aria-label', primary ? 'Copy a link to this lecture section' : 'Choose a lecture section to share');
  updateScheduleButton();
  if (scheduleIds.includes(item.id)) renderSchedule();
}

function renderResults(query) {
  const q = query.trim().toLowerCase();
  if (!q) { resultList.classList.remove('show'); resultList.innerHTML = ''; return; }
  const normalize = value => String(value).toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  const compact = value => normalize(value).replace(/ /g, '');
  const tokens = normalize(q).split(' ').filter(Boolean);
  const matches = [...catalogClasses, ...customClasses].filter(item => {
    const course = compact(item.course);
    const haystack = normalize([item.course, item.name, item.topic, ...(item.instructors || []), item.room, item.building].filter(Boolean).join(' '));
    return course.includes(compact(q)) || tokens.every(token => haystack.includes(token));
  });
  resultList.innerHTML = matches.length ? matches.map((item, index) => {
    const lectureCount = item.dataType === 'catalog' ? sectionsForCourse(item).length : 0;
    const subtitle = item.dataType === 'catalog' ? item.level + ' · ' + (lectureCount ? lectureCount + ' lecture option' + (lectureCount === 1 ? '' : 's') : 'no lecture listed') + ' · ' + item.instructors.slice(0, 2).join(', ') : (item.demo ? 'Illustrative example · ' : 'Your saved class · ') + item.building;
    const suffix = item.dataType === 'catalog' ? activeTerm : (item.demo ? 'DEMO' : item.room);
    return '<button class="result-option" role="option" aria-selected="' + (index === 0) + '" data-id="' + esc(item.id) + '"><span><span class="option-title">' + esc(item.course) + ' <span style="font-weight:400">· ' + esc(item.name) + (item.topic ? ' · ' + esc(item.topic) : '') + '</span></span><span class="option-sub">' + esc(subtitle) + '</span></span><span class="option-room">' + esc(suffix) + '</span></button>';
  }).join('') : '<div class="no-results">No matches yet. Add your class details or check the official UCSD schedule.</div>';
  resultList.classList.add('show');
}

function renderClass(item) {
  activeClass = item;
  const isCatalogListing = item.dataType === 'catalog';
  activeFloor = Number(item.floor) || 1;
  if (isCampusView) showPlan();
  $('#courseTitle').textContent = item.course;
  $('#courseName').textContent = item.name + (item.topic ? ' · ' + item.topic : '') + (item.section ? ' · ' + item.section : '');
  $('#roomName').textContent = isCatalogListing ? 'SELECT A SECTION' : ((item.buildingCode || item.building).split(' · ')[0] + ' ' + item.room);
  $('#buildingName').textContent = isCatalogListing ? 'Room depends on the lecture section' : item.building;
  $('#classTime').textContent = isCatalogListing ? (item.units + ' units · ' + item.level) : (item.time || 'Meeting time not added');
  const lectureCount = isCatalogListing ? sectionsForCourse(item).length : 0;
  $('#classDuration').textContent = isCatalogListing ? (lectureCount + ' lecture option' + (lectureCount === 1 ? '' : 's')) : (item.duration || '');
  $('#floorLabel').textContent = isCatalogListing ? termInfo.label.toUpperCase() + ' LISTING' : ordinal(activeFloor) + ' FLOOR';
  $('#mapBuildingOverline').textContent = isCatalogListing ? 'UCSD · CAMPUS MAP' : (item.buildingCode || 'YOUR SAVED LOCATION');
  $('#mapBuildingName').textContent = isCatalogListing ? 'Explore the UC San Diego campus' : item.building;
  $('#planCaption').textContent = isCatalogListing ? 'SEARCH UCSD BUILDINGS' : ('LEVEL 0' + activeFloor + ' · ROOM ' + item.room);
  $('#svgRoomType').textContent = isCatalogListing ? 'COURSE' : item.roomType;
  $('#svgRoomNum').textContent = isCatalogListing ? item.course.replace('DSC ', '') : item.room;
  $('#routeSummary').textContent = isCatalogListing ? 'Search or zoom the official map to find your lecture building.' : (item.route || ('Follow signs to floor ' + activeFloor + ' · schematic route'));
  $('#mapSummaryTitle').textContent = isCatalogListing ? 'Campus map is ready' : 'From the main entrance';
  $('#amenityText').textContent = item.amenities || 'Amenities not verified for this location';
  $('#accessText').textContent = 'Check building signage for the step-free entrance and elevator';
  $('#planTitle').textContent = isCatalogListing ? (item.course + ', ' + termInfo.label + ' course listing') : (item.building + ', level ' + activeFloor);
  $('#planDesc').textContent = isCatalogListing ? 'Room information varies by section and is not shown in this course listing.' : ('Simplified floor plan with room ' + item.room + ' highlighted. Example data only.');
  $('#mapSectionTitle').textContent = isCatalogListing ? 'EXPLORE CAMPUS' : 'EXPLORE THE BUILDING';
  if (isCatalogListing) {
    $('#officialCampusMap').hidden = true;
    window.RoomMap.show([]);
    $('#walkToBuilding').hidden = true;
    $('#officialCampusMapLink').href = 'https://campusmap.ucsd.edu/';
    $('#officialCampusMapLink').textContent = 'Campus map';
  }
  renderSectionPicker(item);
  $('#mapScale').hidden = isCatalogListing;
  $('#mapBottom').hidden = false;
  $('#mapMode').hidden = isCatalogListing;
  $('#expandMap').hidden = isCatalogListing;
  $('.map-controls').hidden = isCatalogListing;
  $('.floor-switch').hidden = isCatalogListing;
  $('.floorplan').style.display = isCatalogListing ? 'none' : 'block';
  $('#officialCampusMap').hidden = true;
  $('#campusViewport').hidden = !isCatalogListing;
  if (!isCatalogListing) $('#walkToBuilding').hidden = true;
  $('#routeButton').hidden = isCatalogListing;
  $('#directionsButton').hidden = isCatalogListing;
  $('#saveButton').hidden = false;
  $('#shareButton').hidden = isCatalogListing && !selectedSections.get(item.id)?.lecture;
  if (!isCatalogListing) {
    $('#officialCampusMapLink').href = 'https://campusmap.ucsd.edu/';
    $('#officialCampusMapLink').textContent = 'Campus map';
  }
  if (isCatalogListing) {
    $('#scheduleAdd').hidden = false;
    $('#dataNote').querySelector('p').innerHTML = 'Catalog snapshot · ' + esc(termInfo.snapshot) + '. ' +
      (activeTerm === 'WI27' ? 'Room data matched to <a href="https://tssplusplus.vercel.app/" target="_blank" rel="noreferrer">TSS++</a> by section and meeting time. ' : '') +
      'Confirm assignments in <a href="' + esc(item.plannerUrl) + '" target="_blank" rel="noreferrer">UCSD Class Planner</a>.';
    // Preserve the focused map link set by the lecture preview.
  } else if (item.demo) {
    $('#scheduleAdd').hidden = false;
    $('#dataNote').querySelector('p').innerHTML = '<strong>Prototype data</strong> — example courses and rooms help you explore the experience. Confirm your actual classroom in the UCSD schedule.';
  } else {
    $('#scheduleAdd').hidden = false;
    $('#dataNote').querySelector('p').innerHTML = 'Your saved room details stay on this device. Check them against your official UCSD listing; use the <a href="https://facilities.ucsd.edu/NA/ClassroomAttributes/Default.htm?view=ClassroomAttributes" target="_blank" rel="noreferrer">official classroom plans</a> to confirm the layout.';
  }
  updateFloorButtons();
  updateSavedButton();
  updateScheduleButton();
  $('#routeRoom').textContent = (item.buildingCode?.split(' · ')[0] || item.building || '') + ' ' + (item.room || '');
  $('#routeDetails').hidden = true;
  $('#routeButton').setAttribute('aria-expanded', 'false');
  search.value = item.course;
  resultList.classList.remove('show');
  resultList.innerHTML = '';
  updateFloorVisual();
  if (!isCatalogListing) {
    const match = Object.entries(roomScoutBuildings).find(([code, building]) =>
      [code, building[0]].some(value => value.toLowerCase() === String(item.building || '').toLowerCase()));
    $('#campusViewport').hidden = false;
    window.RoomMap.show(match ? [{ code: match[0] }] : []);
    if (!match) $('#campusEmpty').textContent = 'No saved map coordinates for this building. Use the directions link to search for it.';
    $('.floorplan').style.display = 'none';
    $('.floor-switch').hidden = true;
    $('.map-controls').hidden = true;
    $('#mapMode').hidden = true;
    $('#expandMap').hidden = true;
    $('#routeButton').hidden = true;
    $('#directionsButton').hidden = true;
    $('#planCaption').textContent = item.demo ? 'ILLUSTRATIVE CLASS · BUILDING LOCATION' : 'SAVED CLASS · BUILDING LOCATION';
    $('#mapBuildingName').textContent = item.building;
    $('#mapSummaryTitle').textContent = item.course + (item.section ? ' · ' + item.section : '');
    $('#routeSummary').textContent = [item.building, 'Room ' + item.room, 'Floor ' + item.floor].join(' · ');
    const walk = $('#walkToBuilding');
    walk.hidden = false;
    walk.href = 'https://www.google.com/maps/dir/?api=1&travelmode=walking&destination=' + encodeURIComponent(item.building + ', UC San Diego');
  }
}

function ordinal(number) {
  return ({ 1: '1ST', 2: '2ND', 3: '3RD' })[number] || `${number}TH`;
}

function updateFloorButtons() {
  document.querySelectorAll('.floor-switch button').forEach(button => {
    button.classList.toggle('active', Number(button.dataset.floor) === activeFloor);
    button.setAttribute('aria-pressed', Number(button.dataset.floor) === activeFloor ? 'true' : 'false');
  });
}

function updateFloorVisual() {
  if (activeClass.dataType === 'catalog') {
    $('#officialCampusMap').hidden = true;
    $('#campusViewport').hidden = false;
    $('.floorplan').style.display = 'none';
    if (!$('#planCaption').textContent) $('#planCaption').textContent = 'CAMPUS BUILDING LOCATION';
    return;
  }
  $('#officialCampusMap').hidden = true;
  $('#campusViewport').hidden = true;
  const sameFloor = activeFloor === activeClass.floor;
  $('.room[data-room="selected"]').classList.toggle('off-floor', !sameFloor);
  $('#planCaption').textContent = 'LEVEL 0' + activeFloor + ' · ' + (sameFloor ? 'ROOM ' + activeClass.room : 'FLOOR OVERVIEW');
  $('#svgRoomNum').textContent = sameFloor ? activeClass.room : ['LOBBY', 'STUDY', 'LOUNGE'][activeFloor - 1];
  $('#svgRoomType').textContent = sameFloor ? activeClass.roomType : ['ENTRY', 'COMMON', 'STUDY'][activeFloor - 1];
  $('.you-pin').style.opacity = sameFloor ? '1' : '.18';
  $('.route-path').style.opacity = sameFloor ? '1' : '.18';
  $('#routeSummary').textContent = sameFloor ? activeClass.route : 'Take the elevator to level ' + activeClass.floor + ' · then follow signs';
  $('#floorLabel').textContent = ordinal(activeClass.floor) + ' FLOOR';
}

function updateSavedButton() {
  const isSaved = savedIds.includes(activeClass.id);
  $('#saveButton').classList.toggle('saved', isSaved);
  $('#saveButton').textContent = isSaved ? '★' : '☆';
  $('#saveButton').setAttribute('aria-pressed', String(isSaved));
  $('#savedCount').textContent = String(savedIds.length);
  $('#savedToggle').setAttribute('aria-pressed', String($('#savedPanel').hidden === false));
}

function renderSaved() {
  const saved = allClasses().filter(item => savedIds.includes(item.id));
  $('#savedList').innerHTML = saved.length ? saved.map(item => `<button class="saved-item" data-id="${esc(item.id)}"><span><strong>${esc(item.course)}</strong><span>${esc(item.dataType === 'catalog' ? activeTerm + ' · ' + item.name : item.building)}</span></span><span>${esc(item.dataType === 'catalog' ? activeTerm : item.room)} ↗</span></button>`).join('') : '<div class="empty-saved">Save a class with ☆ and it will be easy to find here.</div>';
  $('#savedCount').textContent = String(saved.length);
}

function allClasses() { return [...catalogClasses, ...classes, ...customClasses]; }
function updateScheduleButton() {
  $('#scheduleAdd').hidden = false;
  const included = scheduleIds.includes(activeClass.id);
  const currentSection = selectedSections.get(activeClass.id)?.lecture;
  const changedSection = included && activeClass.dataType === 'catalog' && currentSection && scheduledSection(activeClass.id) !== currentSection;
  const hasSelectedLecture = activeClass.dataType !== 'catalog' || Boolean(currentSection);
  $('#scheduleAdd').disabled = !included && !hasSelectedLecture;
  $('#scheduleAdd').classList.toggle('added', included);
  $('#scheduleAdd').textContent = changedSection ? '↻ Update My day to this lecture' : included ? '✓ Added to My day · remove' : (activeClass.dataType === 'catalog' ? '＋ Add selected lecture to My day' : '＋ Add to My day');
  $('#scheduleAdd').setAttribute('aria-pressed', String(included));
  $('#scheduleCount').textContent = String(scheduleIds.length);
}
function toMinutes(value) {
  if (!value) return null;
  const match = String(value).match(/(\d{1,2}):(\d{2})\s*(AM|PM)?/i);
  if (!match) return null;
  let hour = Number(match[1]);
  const minute = Number(match[2]);
  if (match[3]) { const meridiem = match[3].toUpperCase(); hour = (hour % 12) + (meridiem === 'PM' ? 12 : 0); }
  return hour * 60 + minute;
}
function entryDays(item) {
  if (item.days) return item.days.toLowerCase();
  const schedulePart = (item.time || '').split('·')[0].toLowerCase();
  return ['mon','tue','wed','thu','fri','sat','sun'].filter(day => schedulePart.includes(day)).join(' ');
}
function scheduleEntry(item) {
  if (item.dataType !== 'catalog') return item;
  const selectedId = scheduledSection(item.id);
  const lecture = sectionsForCourse(item).find(section => section.section_id === selectedId);
  if (!lecture) return item;
  const meeting = (lecture.meetings || []).find(value => value.meeting_kind === 'class');
  const location = meetingLocations(lecture)[0];
  return {
    ...item,
    section: sectionLabel(lecture),
    days: sectionDays(lecture).join(', '),
    time: [sectionDays(lecture).join('/'), meeting?.start_time_display || 'Time TBA'].filter(Boolean).join(' · '),
    duration: sectionDuration(lecture),
    durationMinutes: (() => {
      const start = sectionMeetingMinutes(meeting?.start_time_display);
      const end = sectionMeetingMinutes(meeting?.end_time_display);
      return start !== null && end !== null && end > start ? end - start : 50;
    })(),
    building: location ? (campusBuildingNames[location.code] || location.building || location.code) : (meeting?.is_remote ? 'Remote' : 'Location TBA'),
    room: location?.room || ''
  };
}
function renderSchedule() {
  const entries = scheduleIds.map(id => allClasses().find(item => item.id === id)).filter(Boolean).map(scheduleEntry);
  $('#scheduleCount').textContent = String(entries.length);
  if (!entries.length) {
    $('#scheduleList').innerHTML = '<div class="empty-saved">Add classes to My day to see your weekly plan and spot time overlaps.</div>';
    return;
  }
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const html = days.map(day => {
    const list = entries.filter(item => entryDays(item).includes(day.toLowerCase())).sort((a,b) => (toMinutes(a.time) ?? 0) - (toMinutes(b.time) ?? 0));
    if (!list.length) return '';
    const rows = list.map((item, index) => {
      const start = toMinutes(item.time), end = start == null ? null : start + Number(item.durationMinutes || parseInt(item.duration, 10) || 50);
      const conflict = list.slice(0, index).some(other => {
        const otherStart = toMinutes(other.time), otherEnd = otherStart == null ? null : otherStart + Number(other.durationMinutes || parseInt(other.duration, 10) || 50);
        return start != null && otherStart != null && start < otherEnd && otherStart < end;
      });
      const row = `<button class="schedule-item ${conflict ? 'conflict' : ''}" data-id="${esc(item.id)}"><span><strong>${esc(item.course)}${item.section ? ' · ' + esc(item.section) : ''}</strong><span>${esc(item.time || 'Time not added')} · ${esc(item.building)} ${esc(item.room)}</span></span><span>${conflict ? '⚠ overlap' : 'View ↗'}</span></button>`;
      const next = list[index + 1];
      if (!next) return row;
      const nextStart = toMinutes(next.time);
      const gap = end === null || nextStart === null ? null : nextStart - end;
      return row + renderWalkTransition(item, next, gap);
    }).join('');
    return `<div class="schedule-day"><h4>${day}</h4>${rows}</div>`;
  }).join('');
  const noDays = entries.filter(item => !entryDays(item)).map(item => `<button class="schedule-item" data-id="${esc(item.id)}"><span><strong>${esc(item.course)}${item.section ? ' · ' + esc(item.section) : ''}</strong><span>${esc(item.time || 'Time not added')} · ${esc(item.building)} ${esc(item.room)}</span></span><span>View ↗</span></button>`).join('');
  $('#scheduleList').innerHTML = html + (noDays ? `<div class="schedule-day"><h4>Days not set</h4>${noDays}</div>` : '');
}
function renderWalkTransition(from, to, gap) {
  const minutes = gap === null ? 'Time gap unavailable' : gap < 0 ? `${Math.abs(gap)} min overlap` : `${gap} min gap · compare with Maps’ walking ETA`;
  const tight = gap !== null && gap >= 0 && gap < 15;
  const knownBuilding = item => item.building && !/^(remote|location tba|your saved location)$/i.test(item.building.trim());
  const heading = tight ? 'Tight turnaround' : 'Next class';
  if (from.demo || to.demo) {
    return `<div class="walk-transition walk-transition-muted"><span class="walk-icon">↗</span><span><strong>Example route</strong><small>${esc(minutes)} · sample classes use illustrative locations.</small></span></div>`;
  }
  if (!knownBuilding(from) || !knownBuilding(to)) {
    return `<div class="walk-transition walk-transition-muted"><span class="walk-icon">↗</span><span><strong>Route unavailable</strong><small>${esc(minutes)} · a class location is not confirmed.</small></span></div>`;
  }
  if (from.building.toLowerCase() === to.building.toLowerCase()) {
    return `<div class="walk-transition walk-transition-same"><span class="walk-icon">↗</span><span><strong>${tight ? 'Tight room change' : 'Same building'}</strong><small>${esc(minutes)} · ${esc(from.building)}.</small></span></div>`;
  }
  const params = new URLSearchParams({
    api: '1',
    origin: `${from.building}, UC San Diego, La Jolla, CA`,
    destination: `${to.building}, UC San Diego, La Jolla, CA`,
    travelmode: 'walking'
  });
  const directionsUrl = `https://www.google.com/maps/dir/?${params.toString()}`;
  const tightClass = tight ? ' walk-transition-tight' : '';
  return `<div class="walk-transition${tightClass}"><span class="walk-icon">↗</span><span><strong>${heading}</strong><small>${esc(from.building)} → ${esc(to.building)} · ${esc(minutes)}</small></span><a href="${esc(directionsUrl)}" target="_blank" rel="noreferrer">Walking directions ↗</a></div>`;
}
function updateRouteSteps() {
  const floor = Number(activeClass.floor) || 1;
  const room = `${activeClass.buildingCode?.split(' · ')[0] || activeClass.building} ${activeClass.room}`;
  const steps = routeMode === 'stepfree'
    ? ['Enter using the building’s signed accessible entrance.', `Use the elevator to reach floor ${floor}.`, `Follow floor signs to room ${room}.`]
    : ['Enter through the main entrance.', ...(floor > 1 ? [`Take the stairs or elevator to floor ${floor}.`] : []), `Follow floor signs to room ${room}.`];
  $('#routeSteps').innerHTML = steps.map((step, i) => `<li><span>${String(i + 1).padStart(2, '0')}</span>${esc(step)}</li>`).join('');
}
function classShareUrl() {
  if (activeClass.dataType === 'catalog') {
    const lecture = selectedSections.get(activeClass.id)?.lecture;
    if (!lecture) return `${location.origin}${location.pathname}`;
    const params = new URLSearchParams({ term: activeTerm, course: activeClass.course, listing: activeClass.id, section: lecture });
    return `${location.origin}${location.pathname}?${params.toString()}`;
  }
  const params = new URLSearchParams({ course: activeClass.course, building: activeClass.building, room: activeClass.room, floor: String(activeClass.floor) });
  if (activeClass.days) params.set('days', activeClass.days);
  if (activeClass.time) params.set('time', activeClass.time);
  return `${location.origin}${location.pathname}?${params.toString()}`;
}

search.addEventListener('input', () => renderResults(search.value));
search.addEventListener('keydown', event => {
  if (event.key === 'Escape') resultList.classList.remove('show');
  if (event.key === 'ArrowDown') {
    const first = resultList.querySelector('.result-option');
    if (first) { event.preventDefault(); first.focus(); }
  }
  if (event.key === 'Enter') {
    const first = resultList.querySelector('.result-option');
    if (first) { event.preventDefault(); renderClass(allClasses().find(item => item.id === first.dataset.id)); }
  }
});
resultList.addEventListener('keydown', event => {
  if (!['ArrowDown', 'ArrowUp', 'Escape'].includes(event.key)) return;
  event.preventDefault();
  if (event.key === 'Escape') { resultList.classList.remove('show'); search.focus(); return; }
  const options = [...resultList.querySelectorAll('.result-option')];
  const index = options.indexOf(document.activeElement);
  const next = index + (event.key === 'ArrowDown' ? 1 : -1);
  if (next < 0) search.focus();
  else options[Math.min(next, options.length - 1)]?.focus();
});
resultList.addEventListener('click', event => {
  const option = event.target.closest('.result-option');
  if (option) renderClass(allClasses().find(item => item.id === option.dataset.id));
});
document.querySelectorAll('.suggestion').forEach(button => button.addEventListener('click', () => {
  const item = catalogClasses.find(item => item.course === button.dataset.query) || classes.find(item => item.course === button.dataset.query);
  if (item) renderClass(item);
}));
document.addEventListener('click', event => {
  if (!event.target.closest('.search-panel')) resultList.classList.remove('show');
});

$('#saveButton').addEventListener('click', () => {
  if (savedIds.includes(activeClass.id)) savedIds = savedIds.filter(id => id !== activeClass.id);
  else savedIds.push(activeClass.id);
  localStorage.setItem(storageKey('saved'), JSON.stringify(savedIds));
  updateSavedButton();
  renderSaved();
  announce(savedIds.includes(activeClass.id) ? `${activeClass.course} saved to My places` : `${activeClass.course} removed from My places`);
});
$('#savedToggle').addEventListener('click', () => {
  $('#savedPanel').hidden = !$('#savedPanel').hidden;
  $('#savedToggle').setAttribute('aria-pressed', String(!$('#savedPanel').hidden));
  renderSaved();
});
$('#closeSaved').addEventListener('click', () => { $('#savedPanel').hidden = true; $('#savedToggle').setAttribute('aria-pressed', 'false'); });
$('#savedList').addEventListener('click', event => {
  const item = event.target.closest('.saved-item');
  if (item) { renderClass(allClasses().find(course => course.id === item.dataset.id)); $('#savedPanel').hidden = true; }
});
$('#scheduleToggle').addEventListener('click', () => {
  $('#schedulePanel').hidden = !$('#schedulePanel').hidden;
  $('#scheduleToggle').setAttribute('aria-pressed', String(!$('#schedulePanel').hidden));
  renderSchedule();
});
$('#closeSchedule').addEventListener('click', () => { $('#schedulePanel').hidden = true; $('#scheduleToggle').setAttribute('aria-pressed', 'false'); });
$('#scheduleAdd').addEventListener('click', () => {
  if (activeClass.dataType === 'catalog' && !selectedSections.get(activeClass.id)?.lecture) { announce('Choose a lecture first'); return; }
  const id = activeClass.id;
  const currentSection = selectedSections.get(id)?.lecture;
  const updating = scheduleIds.includes(id) && activeClass.dataType === 'catalog' && scheduledSection(id) !== currentSection;
  if (updating) scheduleSections.set(id, currentSection);
  else if (scheduleIds.includes(id)) { scheduleIds = scheduleIds.filter(value => value !== id); scheduleSections.delete(id); }
  else { scheduleIds.push(id); if (currentSection) scheduleSections.set(id, currentSection); }
  localStorage.setItem(storageKey('schedule'), JSON.stringify(scheduleIds));
  localStorage.setItem(storageKey('schedule-sections'), JSON.stringify([...scheduleSections]));
  updateScheduleButton(); renderSchedule();
  announce(scheduleIds.includes(activeClass.id) ? 'Added to My day' : 'Removed from My day');
});
$('#scheduleList').addEventListener('click', event => {
  const row = event.target.closest('.schedule-item');
  if (row) { const item = allClasses().find(course => course.id === row.dataset.id); if (item) {
    const section = scheduledSection(item.id);
    if (section && item.dataType === 'catalog') {
      selectedSections.set(item.id, { lecture: section });
      localStorage.setItem(storageKey('sections'), JSON.stringify([...selectedSections]));
    }
    renderClass(item);
  } $('#schedulePanel').hidden = true; }
});
$('#schedulePanel').addEventListener('click', event => {
  const row = event.target.closest('.schedule-item');
  if (row) $('#schedulePanel').hidden = true;
});
$('#addClassToggle').addEventListener('click', () => { $('#classEntry').hidden = !$('#classEntry').hidden; if (!$('#classEntry').hidden) $('#classEntry').elements.course.focus(); });
$('#closeEntry').addEventListener('click', () => { $('#classEntry').hidden = true; });
$('#addVerifiedRoom').addEventListener('click', () => {
  const chosen = selectedSections.get(activeClass.id) || {};
  const lecture = sectionsForCourse(activeClass).find(section => section.section_id === chosen.lecture);
  if (!lecture) { announce('Choose a lecture first'); return; }
  const meetings = (lecture.meetings || []).filter(meeting => meeting.meeting_kind === 'class');
  const location = meetingLocations(lecture)[0];
  $('#classEntry').hidden = false;
  $('#classEntry').elements.course.value = activeClass.course;
  $('#classEntry').elements.name.value = activeClass.name + (activeClass.topic ? ' · ' + activeClass.topic : '');
  $('#classEntry').elements.namedItem('section').value = sectionLabel(lecture);
  $('#classEntry').elements.days.value = sectionDays(lecture).join(', ');
  $('#classEntry').elements.time.value = sectionTimeForInput(meetings[0]?.start_time_display);
  const start = sectionMeetingMinutes(meetings[0]?.start_time_display);
  const end = sectionMeetingMinutes(meetings[0]?.end_time_display);
  $('#classEntry').elements.duration.value = start !== null && end !== null && end > start ? end - start : '';
  if (location) {
    $('#classEntry').elements.building.value = campusBuildingNames[location.code] || location.building || location.code;
    $('#classEntry').elements.room.value = location.room || '';
  }
  $('#classEntry').elements.building.focus();
});
$('#sectionSelects').addEventListener('change', event => {
  const select = event.target.closest('select[data-component]');
  if (!select || activeClass.dataType !== 'catalog') return;
  const chosen = selectedSections.get(activeClass.id) || {};
  if (select.value) chosen[select.dataset.component] = select.value;
  else delete chosen[select.dataset.component];
  selectedSections.set(activeClass.id, chosen);
  localStorage.setItem(storageKey('sections'), JSON.stringify([...selectedSections]));
  updateSelectedSectionSummary(activeClass);
});
$('#classEntry').addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(event.currentTarget);
  const course = String(data.get('course')).trim();
  const building = String(data.get('building')).trim();
  const room = String(data.get('room')).trim();
  const floor = Number(data.get('floor'));
  const days = String(data.get('days')).trim();
  const time = String(data.get('time')).trim();
  const durationMinutes = Number(data.get('duration')) || 50;
  const section = String(data.get('section')).trim();
  const item = { id: `custom-${Date.now()}`, course, name: String(data.get('name')).trim() || course, section, building, buildingCode: 'YOUR SAVED LOCATION', room, floor, days, time, duration: `${durationMinutes} min`, durationMinutes, roomType: 'CLASSROOM', route: `Follow building signs to floor ${floor} · schematic route`, amenities: '' };
  customClasses.push(item); localStorage.setItem(storageKey('classes'), JSON.stringify(customClasses));
  event.currentTarget.reset(); $('#classEntry').hidden = true; renderClass(item); announce(`${course} saved on this device`);
});
$('#shareButton').addEventListener('click', async () => {
  const url = classShareUrl();
  try { await navigator.clipboard.writeText(url); announce('Lecture link copied'); }
  catch { window.prompt('Copy this class link', url); }
});
function exportCalendar() {
  const firstDay = new Date(Date.UTC(...termInfo.start));
  const lastDay = new Date(Date.UTC(...termInfo.end));
  const weekdays = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 0 };
  const holidays = new Set(termInfo.holidays);
  const escapeIcs = value => String(value || '').replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/,/g, '\\,').replace(/;/g, '\\;');
  const dateKey = date => `${date.getUTCFullYear()}${String(date.getUTCMonth()+1).padStart(2,'0')}${String(date.getUTCDate()).padStart(2,'0')}`;
  const icsTime = value => { const mins = sectionMeetingMinutes(value); return mins === null ? '' : `${String(Math.floor(mins/60)).padStart(2,'0')}${String(mins%60).padStart(2,'0')}00`; };
  const meetingsFor = item => {
    if (item.dataType === 'catalog') {
      const sectionId = scheduledSection(item.id);
      const section = sectionsForCourse(item).find(value => value.section_id === sectionId);
      const location = section ? meetingLocations(section)[0] : null;
      return (section?.meetings || []).filter(m => m.meeting_kind === 'class' && !m.is_tba && !m.is_remote).map(m => ({ day: m.day_name?.slice(0,3), start: m.start_time_display, end: m.end_time_display, location }));
    }
    const start = String(item.time || '').split('·').pop().trim();
    const startMinutes = sectionMeetingMinutes(start);
    if (startMinutes === null) return [];
    const endMinutes = startMinutes + Number(item.durationMinutes || parseInt(item.duration,10) || 50);
    const display = mins => `${(Math.floor((mins%1440)/60)%12)||12}:${String(mins%60).padStart(2,'0')}${mins%1440>=720?'pm':'am'}`;
    return entryDays(item).split(/[,\s]+/).filter(Boolean).map(day => ({ day: day.slice(0,3).replace(/^./,c=>c.toUpperCase()), start, end: display(endMinutes), location: { building: item.building, room: item.room } }));
  };
  const events = [];
  scheduleIds.map(id => allClasses().find(item => item.id === id)).filter(Boolean).forEach(item => {
    for (const meeting of meetingsFor(item)) {
      const startTime = icsTime(meeting.start), endTime = icsTime(meeting.end);
      if (!startTime || !endTime || weekdays[meeting.day] === undefined) continue;
      for (let date = new Date(firstDay); date <= lastDay; date.setUTCDate(date.getUTCDate()+1)) {
        if (date.getUTCDay() !== weekdays[meeting.day]) continue;
        const ymd = dateKey(date); if (holidays.has(ymd)) continue;
        const place = [meeting.location?.building || campusBuildingNames[meeting.location?.code], meeting.location?.room && `Room ${meeting.location.room}`].filter(Boolean).join(' ');
        const stamp = new Date().toISOString().replace(/[-:]/g,'').replace(/\.\d{3}/,'');
        events.push(['BEGIN:VEVENT',`UID:roomscout-${encodeURIComponent(item.id)}-${ymd}-${startTime}@roomscout`,`DTSTAMP:${stamp}`,`DTSTART;TZID=America/Los_Angeles:${ymd}T${startTime}`,`DTEND;TZID=America/Los_Angeles:${ymd}T${endTime}`,`SUMMARY:${escapeIcs(`${item.course}${item.section ? ` · ${item.section}` : ''}`)}`,`LOCATION:${escapeIcs(place)}`,`DESCRIPTION:${escapeIcs(`${item.name || item.course} · ${termInfo.label}. Confirm the current room in UCSD Class Planner.`)}`,'END:VEVENT'].join('\r\n'));
      }
    }
  });
  if (!events.length) { announce('Add a class with a meeting time before exporting'); return; }
  const calendar = ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//RoomScout//My Day//EN','CALSCALE:GREGORIAN','METHOD:PUBLISH',`X-WR-CALNAME:RoomScout My Day - ${termInfo.label}`,...events,'END:VCALENDAR'].join('\r\n');
  const url = URL.createObjectURL(new Blob([calendar], { type: 'text/calendar;charset=utf-8' }));
  const link = document.createElement('a'); link.href = url; link.download = `roomscout-my-day-${activeTerm.toLowerCase()}.ics`; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  announce(`Calendar exported · ${events.length} class meetings`);
}
$('#calendarExport').addEventListener('click', exportCalendar);
$('#routeButton').addEventListener('click', () => {
  if (isCampusView) showPlan();
  updateRouteSteps(); $('#routeDetails').hidden = false; $('#routeButton').setAttribute('aria-expanded', 'true');
  $('.visual-panel').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('#directionsButton').addEventListener('click', () => {
  updateRouteSteps(); $('#routeDetails').hidden = false; $('#routeButton').setAttribute('aria-expanded', 'true');
  $('#routeDetails').scrollIntoView({ behavior: 'smooth', block: 'center' });
});
$('#closeRoute').addEventListener('click', () => { $('#routeDetails').hidden = true; $('#routeButton').setAttribute('aria-expanded', 'false'); });
document.querySelectorAll('.route-option').forEach(button => button.addEventListener('click', () => {
  routeMode = button.dataset.routeMode;
  document.querySelectorAll('.route-option').forEach(option => { const active = option === button; option.classList.toggle('active', active); option.setAttribute('aria-pressed', String(active)); });
  updateRouteSteps();
}));
$('#themeToggle').addEventListener('click', () => {
  const dark = document.body.classList.toggle('dark-theme');
  localStorage.setItem('roomscout-theme', dark ? 'dark' : 'light');
  $('#themeToggle').setAttribute('aria-pressed', String(dark));
  $('#themeToggle').setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
});
document.querySelectorAll('.floor-switch button').forEach(button => button.addEventListener('click', () => {
  activeFloor = Number(button.dataset.floor);
  isCampusView = false;
  // Keep the selected floor visible while switching views.
  updateFloorButtons();
  updateFloorVisual();
  showPlan();
}));

function showPlan() {
  $('#campusSchematic')?.remove();
  $('.floorplan').style.display = 'block';
  $('.floor-switch').style.display = 'flex';
  $('#mapMode').innerHTML = '<span class="globe-icon">◎</span> Schematic campus view';
  isCampusView = false;
}

function showCampus() {
  $('.floorplan').style.display = 'none';
  $('.floor-switch').style.display = 'none';
  $('#campusSchematic')?.remove();
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('id', 'campusSchematic');
  svg.setAttribute('viewBox', '0 0 740 340');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', `Schematic campus map. ${activeClass.building} is highlighted.`);
  svg.innerHTML = `<defs><pattern id="campusGrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#e7ebe5" stroke-width=".7"/></pattern></defs><rect width="740" height="340" fill="url(#campusGrid)"/><path d="M80 280 180 224 284 250 372 177 477 190 590 95 660 122" fill="none" stroke="#dce8df" stroke-width="34" stroke-linecap="round"/><path d="M80 280 180 224 284 250 372 177 477 190 590 95 660 122" fill="none" stroke="#f7faf6" stroke-width="25" stroke-linecap="round"/><path d="M92 268 185 220 280 241 372 169 475 183 586 101" fill="none" stroke="#5ba88e" stroke-width="3" stroke-dasharray="6 6"/><g fill="#edf3ed" stroke="#d5e0d6"><rect x="118" y="65" width="118" height="57" rx="8"/><rect x="293" y="55" width="101" height="60" rx="8"/><rect x="480" y="55" width="108" height="50" rx="8"/><rect x="506" y="236" width="116" height="54" rx="8"/></g><g fill="#71877c" font-family="DM Sans,sans-serif" font-size="9" font-weight="700" text-anchor="middle"><text x="177" y="97">PRICE CENTER</text><text x="343" y="89">GEISEL LIBRARY</text><text x="534" y="84">MOSHER ALUMNI</text><text x="564" y="268">TRITON CENTER</text></g><g transform="translate(372 169)"><circle r="29" fill="#dff3e9"/><circle r="17" fill="#21846b"/><path d="M0-7v14M-7 0h14" stroke="white" stroke-width="2" stroke-linecap="round"/><rect x="392" y="-25" width="168" height="42" rx="8" fill="#fff" stroke="#dbe5dc"/><text x="405" y="-7" fill="#173a34" font-family="DM Sans,sans-serif" font-size="10" font-weight="700">${esc(activeClass.building)}</text><text x="405" y="7" fill="#75867d" font-family="DM Sans,sans-serif" font-size="8">YOUR CLASS · ROOM ${esc(activeClass.room)}</text></g><g fill="#e99b60"><circle cx="80" cy="280" r="7"/><circle cx="660" cy="122" r="7"/></g><g fill="#84948c" font-family="DM Sans,sans-serif" font-size="8" font-weight="700"><text x="64" y="302">YOU ARE HERE</text><text x="635" y="145">NORTH</text></g><text x="36" y="32" fill="#95a39b" font-family="DM Sans,sans-serif" font-size="8" font-weight="700" letter-spacing="1">CAMPUS ROUTE · SCHEMATIC</text>`;
  $('.plan-stage').appendChild(svg);
  $('#mapMode').innerHTML = '<span class="globe-icon">⌂</span> Schematic floor plan';
  isCampusView = true;
}
$('#mapMode').addEventListener('click', () => isCampusView ? showPlan() : showCampus());
$('#expandMap').addEventListener('click', () => {
  const panel = $('.visual-panel');
  panel.classList.toggle('map-fullscreen');
  $('#expandMap').textContent = panel.classList.contains('map-fullscreen') ? '×' : '⤢';
  $('#expandMap').setAttribute('aria-label', panel.classList.contains('map-fullscreen') ? 'Close expanded map' : 'Expand map');
});
$('#zoomIn').addEventListener('click', () => {
  zoomLevel = Math.min(1.35, zoomLevel + .1);
  $('.floorplan').style.transform = `scale(${zoomLevel})`;
  announce(`Map zoom ${Math.round(zoomLevel * 100)}%`);
});
$('#zoomOut').addEventListener('click', () => {
  zoomLevel = Math.max(.85, zoomLevel - .1);
  $('.floorplan').style.transform = `scale(${zoomLevel})`;
  announce(`Map zoom ${Math.round(zoomLevel * 100)}%`);
});
$('#locateButton').addEventListener('click', () => announce('Route centered on the main entrance'));

if (localStorage.getItem('roomscout-theme') === 'dark') { document.body.classList.add('dark-theme'); $('#themeToggle').setAttribute('aria-pressed', 'true'); $('#themeToggle').setAttribute('aria-label', 'Switch to light theme'); }
const shared = new URLSearchParams(location.search);
if (shared.get('term') === activeTerm && shared.has('section') && shared.has('course')) {
  const item = catalogClasses.find(value =>
    value.course.toLowerCase() === shared.get('course').toLowerCase() &&
    (!shared.has('listing') || value.id === shared.get('listing')) &&
    sectionsForCourse(value).some(section => section.section_id === shared.get('section')));
  if (item) {
    const lecture = sectionsForCourse(item).find(value => value.section_id === shared.get('section'));
    if (lecture) {
      const type = lecture.instruction_type_name || 'lecture';
      selectedSections.set(item.id, { ...(selectedSections.get(item.id) || {}), [type]: lecture.section_id, lecture: lecture.section_id });
      localStorage.setItem(storageKey('sections'), JSON.stringify([...selectedSections]));
      activeClass = item;
    }
  }
}
if (!shared.has('section') && shared.has('course') && shared.has('building') && shared.has('room')) {
  const item = { id: `shared-${Date.now()}`, course: shared.get('course'), name: shared.get('course'), building: shared.get('building'), buildingCode: 'SHARED CLASS', room: shared.get('room'), floor: Math.min(30, Math.max(1, Number(shared.get('floor')) || 1)), days: shared.get('days') || '', time: shared.get('time') || '', duration: '', roomType: 'CLASSROOM', route: 'Follow building signs · schematic route', amenities: '' };
  activeClass = item;
}
renderSaved();
renderSchedule();
renderClass(activeClass);
if (activeClass.dataType === 'catalog') renderSectionPicker(activeClass);
$('#termSelect').value = activeTerm;
$('#termBadge').textContent = termInfo.label.toUpperCase();
$('#searchHint').textContent = `${termInfo.label} · ${catalogClasses.length} DSC listings · snapshot from ${termInfo.snapshot}`;
$('#termSelect').addEventListener('change', event => {
  location.href = location.pathname + '?term=' + encodeURIComponent(event.target.value);
});
