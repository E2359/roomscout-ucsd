const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const context = vm.createContext({ window: {} });
for (const file of ['fa26-courses.js', 'fa26-lectures.js']) vm.runInContext(read(file), context);
const buildings = vm.runInNewContext(read('campus-map.js').split('window.RoomMap =')[0] + '\nroomScoutBuildings');
const courses = context.window.fa26DscCourses;
const records = context.window.fa26LectureCatalog.courses;

test('course listing IDs are unique and term is consistent', () => {
  assert.equal(new Set(courses.map(c => c.id)).size, courses.length);
  assert.ok(courses.every(c => c.term === 'FA26'));
});
test('every assigned lecture building has a mapped UCSD point', () => {
  for (const section of records.flatMap(record => record.sections || [])) {
    const code = section.location?.building_code;
    if (!code) continue;
    assert.ok(buildings[code], 'Missing building: ' + code);
    const [, lat, lng] = buildings[code];
    assert.ok(lat > 32.86 && lat < 32.89 && lng > -117.25 && lng < -117.21, code);
  }
});
test('lecture IDs are unique', () => {
  const ids = records.flatMap(record => record.sections || []).map(section => section.section_id);
  assert.equal(new Set(ids).size, ids.length);
});
test('local scripts parse and referenced application assets exist', () => {
  for (const file of ['app.js', 'campus-map.js']) new vm.Script(read(file), { filename: file });
  for (const file of ['styles.css', 'app.js', 'campus-map.js', 'fa26-courses.js', 'fa26-lectures.js']) {
    assert.ok(read('index.html').includes(file), file);
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
});
