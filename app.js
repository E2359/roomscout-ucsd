const classes = [
  { id: 'dsc190', course: 'DSC 190', name: 'Tools of the Trade', room: '2305', buildingCode: 'HDSI · BUILDING 1', building: 'Halıcıoğlu Data Science Institute', floor: 2, time: 'Mon & Wed · 2:00 PM', duration: '50 min', roomType: 'CLASSROOM', route: 'Straight down the hall · about 2 min', amenities: 'Water refill · quiet study · restroom' },
  { id: 'cse11', course: 'CSE 11', name: 'Accelerated Intro to Programming', room: '3301', buildingCode: 'CSE · BUILDING 4', building: 'Computer Science & Engineering', floor: 3, time: 'Tue & Thu · 9:30 AM', duration: '50 min', roomType: 'LECTURE HALL', route: 'Take the elevator to level 3 · about 3 min', amenities: 'Restroom · water refill · elevator' },
  { id: 'math18', course: 'MATH 18', name: 'Linear Algebra', room: '1202', buildingCode: 'CENTER HALL · BUILDING 2', building: 'Center Hall', floor: 1, time: 'Mon, Wed & Fri · 11:00 AM', duration: '50 min', roomType: 'LECTURE HALL', route: 'Turn left from the main entry · about 1 min', amenities: 'Restroom · seating · step-free entrance' },
  { id: 'ethn1', course: 'ETHN 1', name: 'Introduction to Ethnic Studies', room: '2208', buildingCode: 'SOLIS · BUILDING 3', building: 'Solis Hall', floor: 2, time: 'Tue & Thu · 12:30 PM', duration: '80 min', roomType: 'CLASSROOM', route: 'Follow the central corridor · about 2 min', amenities: 'Restroom · water refill · nearby cafe' },
  { id: 'cogs18', course: 'COGS 18', name: 'Introduction to MATLAB', room: '1304', buildingCode: 'HDSI · BUILDING 1', building: 'Halıcıoğlu Data Science Institute', floor: 1, time: 'Wed · 4:00 PM', duration: '50 min', roomType: 'COMPUTER LAB', route: 'Room is just off the lobby · about 1 min', amenities: 'Water refill · quiet study · restroom' },
];
let activeClass = classes[0];
let activeFloor = activeClass.floor;
let isCampusView = false;
let zoomLevel = 1;
let toastTimer;
let savedIds = JSON.parse(localStorage.getItem('roomscout-saved') || '[]');
let customClasses = JSON.parse(localStorage.getItem('roomscout-classes') || '[]');
let scheduleIds = JSON.parse(localStorage.getItem('roomscout-schedule') || '[]');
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

function renderResults(query) {
  const q = query.trim().toLowerCase();
  if (!q) {
    resultList.classList.remove('show');
    resultList.innerHTML = '';
    return;
  }
  const matches = [...classes, ...customClasses].filter(item => `${item.course} ${item.name} ${item.room} ${item.building}`.toLowerCase().includes(q));
  resultList.innerHTML = matches.length
    ? matches.map((item, index) => `<button class="result-option" role="option" aria-selected="${index === 0}" data-id="${esc(item.id)}"><span><span class="option-title">${esc(item.course)} <span style="font-weight:400">· ${esc(item.name)}</span></span><span class="option-sub">${esc(item.building)}</span></span><span class="option-room">${esc(item.room)}</span></button>`).join('')
    : '<div class="no-results">No matches yet. Add your class details or check the official UCSD schedule.</div>';
  resultList.classList.add('show');
}

function renderClass(item) {
  activeClass = item;
  activeFloor = item.floor;
  if (isCampusView) showPlan();
  $('#courseTitle').textContent = item.course;
  $('#courseName').textContent = item.name;
  $('#roomName').textContent = `${(item.buildingCode || item.building).split(' · ')[0]} ${item.room}`;
  $('#buildingName').textContent = item.building;
  $('#classTime').textContent = item.time || 'Meeting time not added';
  $('#classDuration').textContent = item.duration || '';
  $('#floorLabel').textContent = `${ordinal(item.floor)} FLOOR`;
  $('#mapBuildingOverline').textContent = item.buildingCode || 'YOUR SAVED LOCATION';
  $('#mapBuildingName').textContent = item.building;
  $('#planCaption').textContent = `LEVEL 0${item.floor} · ROOM ${item.room}`;
  $('#svgRoomType').textContent = item.roomType;
  $('#svgRoomNum').textContent = item.room;
  $('#routeSummary').textContent = item.route || `Follow signs to floor ${item.floor} · schematic route`;
  $('#amenityText').textContent = item.amenities || 'Amenities not verified for this location';
  $('#accessText').textContent = 'Check building signage for the step-free entrance and elevator';
  $('#planTitle').textContent = `${item.building}, level ${item.floor}`;
  $('#planDesc').textContent = `Simplified floor plan with room ${item.room} highlighted. Example data only.`;
  updateFloorButtons();
  updateSavedButton();
  updateScheduleButton();
  $('#routeRoom').textContent = `${item.buildingCode?.split(' · ')[0] || item.building} ${item.room}`;
  $('#routeDetails').hidden = true;
  search.value = item.course;
  resultList.classList.remove('show');
  renderResults('');
  updateFloorVisual();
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
  const sameFloor = activeFloor === activeClass.floor;
  $('.room[data-room="selected"]').classList.toggle('off-floor', !sameFloor);
  $('#planCaption').textContent = `LEVEL 0${activeFloor} · ${sameFloor ? `ROOM ${activeClass.room}` : 'FLOOR OVERVIEW'}`;
  $('#svgRoomNum').textContent = sameFloor ? activeClass.room : ['LOBBY', 'STUDY', 'LOUNGE'][activeFloor - 1];
  $('#svgRoomType').textContent = sameFloor ? activeClass.roomType : ['ENTRY', 'COMMON', 'STUDY'][activeFloor - 1];
  $('.you-pin').style.opacity = sameFloor ? '1' : '.18';
  $('.route-path').style.opacity = sameFloor ? '1' : '.18';
  $('#routeSummary').textContent = sameFloor ? activeClass.route : `Take the elevator to level ${activeClass.floor} · then follow signs`;
  $('#floorLabel').textContent = `${ordinal(activeClass.floor)} FLOOR`;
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
  const saved = [...classes, ...customClasses].filter(item => savedIds.includes(item.id));
  $('#savedList').innerHTML = saved.length ? saved.map(item => `<button class="saved-item" data-id="${esc(item.id)}"><span><strong>${esc(item.course)}</strong><span>${esc(item.building)}</span></span><span>${esc(item.room)} ↗</span></button>`).join('') : '<div class="empty-saved">Save a class with ☆ and it will be easy to find here.</div>';
  $('#savedCount').textContent = String(saved.length);
}

function allClasses() { return [...classes, ...customClasses]; }
function updateScheduleButton() {
  const included = scheduleIds.includes(activeClass.id);
  $('#scheduleAdd').classList.toggle('added', included);
  $('#scheduleAdd').textContent = included ? '✓ Added to My day' : '＋ Add to My day';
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
function renderSchedule() {
  const entries = allClasses().filter(item => scheduleIds.includes(item.id));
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
      return `<button class="schedule-item ${conflict ? 'conflict' : ''}" data-id="${esc(item.id)}"><span><strong>${esc(item.course)}</strong><span>${esc(item.time || 'Time not added')} · ${esc(item.building)} ${esc(item.room)}</span></span><span>${conflict ? '⚠ overlap' : 'View ↗'}</span></button>`;
    }).join('');
    return `<div class="schedule-day"><h4>${day}</h4>${rows}</div>`;
  }).join('');
  const noDays = entries.filter(item => !entryDays(item)).map(item => `<button class="schedule-item" data-id="${esc(item.id)}"><span><strong>${esc(item.course)}</strong><span>${esc(item.time || 'Time not added')} · ${esc(item.building)} ${esc(item.room)}</span></span><span>View ↗</span></button>`).join('');
  $('#scheduleList').innerHTML = html + (noDays ? `<div class="schedule-day"><h4>Days not set</h4>${noDays}</div>` : '');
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
resultList.addEventListener('click', event => {
  const option = event.target.closest('.result-option');
  if (option) renderClass(allClasses().find(item => item.id === option.dataset.id));
});
document.querySelectorAll('.suggestion').forEach(button => button.addEventListener('click', () => {
  const item = classes.find(item => item.course === button.dataset.query);
  if (item) renderClass(item);
}));
document.addEventListener('click', event => {
  if (!event.target.closest('.search-panel')) resultList.classList.remove('show');
});

$('#saveButton').addEventListener('click', () => {
  if (savedIds.includes(activeClass.id)) savedIds = savedIds.filter(id => id !== activeClass.id);
  else savedIds.push(activeClass.id);
  localStorage.setItem('roomscout-saved', JSON.stringify(savedIds));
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
  if (scheduleIds.includes(activeClass.id)) scheduleIds = scheduleIds.filter(id => id !== activeClass.id);
  else scheduleIds.push(activeClass.id);
  localStorage.setItem('roomscout-schedule', JSON.stringify(scheduleIds));
  updateScheduleButton(); renderSchedule();
  announce(scheduleIds.includes(activeClass.id) ? 'Added to My day' : 'Removed from My day');
});
$('#scheduleList').addEventListener('click', event => {
  const row = event.target.closest('.schedule-item');
  if (row) { const item = allClasses().find(course => course.id === row.dataset.id); if (item) renderClass(item); $('#schedulePanel').hidden = true; }
});
$('#schedulePanel').addEventListener('click', event => {
  const row = event.target.closest('.schedule-item');
  if (row) $('#schedulePanel').hidden = true;
});
$('#addClassToggle').addEventListener('click', () => { $('#classEntry').hidden = !$('#classEntry').hidden; if (!$('#classEntry').hidden) $('#classEntry').elements.course.focus(); });
$('#closeEntry').addEventListener('click', () => { $('#classEntry').hidden = true; });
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
  const item = { id: `custom-${Date.now()}`, course, name: String(data.get('name')).trim() || course, building, buildingCode: 'YOUR SAVED LOCATION', room, floor, days, time, duration: `${durationMinutes} min`, durationMinutes, roomType: 'CLASSROOM', route: `Follow building signs to floor ${floor} · schematic route`, amenities: '' };
  customClasses.push(item); localStorage.setItem('roomscout-classes', JSON.stringify(customClasses));
  event.currentTarget.reset(); $('#classEntry').hidden = true; renderClass(item); announce(`${course} saved on this device`);
});
$('#shareButton').addEventListener('click', async () => {
  const url = classShareUrl();
  try { await navigator.clipboard.writeText(url); announce('Share link copied'); }
  catch { window.prompt('Copy this class link', url); }
});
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
  $('#mapMode').innerHTML = '<span class="globe-icon">◎</span> Campus view';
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
  $('#mapMode').innerHTML = '<span class="globe-icon">⌂</span> Floor plan';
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
$('#directionsButton').addEventListener('click', () => {
  updateRouteSteps(); $('#routeDetails').hidden = false; $('#routeButton').setAttribute('aria-expanded', 'true');
  $('#routeDetails').scrollIntoView({ behavior: 'smooth', block: 'center' });
});

if (localStorage.getItem('roomscout-theme') === 'dark') { document.body.classList.add('dark-theme'); $('#themeToggle').setAttribute('aria-pressed', 'true'); $('#themeToggle').setAttribute('aria-label', 'Switch to light theme'); }
const shared = new URLSearchParams(location.search);
if (shared.has('course') && shared.has('building') && shared.has('room')) {
  const item = { id: `shared-${Date.now()}`, course: shared.get('course'), name: shared.get('course'), building: shared.get('building'), buildingCode: 'SHARED CLASS', room: shared.get('room'), floor: Math.min(3, Math.max(1, Number(shared.get('floor')) || 1)), days: shared.get('days') || '', time: shared.get('time') || '', duration: '', roomType: 'CLASSROOM', route: 'Follow building signs · schematic route', amenities: '' };
  activeClass = item;
}
renderSaved();
renderSchedule();
renderClass(activeClass);
