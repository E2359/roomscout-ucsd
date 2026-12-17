const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.join(__dirname, '..');
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const context = vm.createContext({ window: {} });
for (const file of ['fa26-courses.js', 'fa26-lectures.js', 'wi27-data.js']) vm.runInContext(read(file), context);
const buildings = vm.runInNewContext(read('campus-map.js').split('window.RoomMap =')[0] + '\nroomScoutBuildings');
const terms = [
  ['FA26', context.window.fa26DscCourses, context.window.fa26LectureCatalog.courses],
  ['WI27', context.window.wi27DscCourses, context.window.wi27LectureCatalog.courses]
];

for (const [term, courses, records] of terms) {
  test(term + ' has unique listing IDs and valid term data', () => {
    assert.ok(courses.length > 0);
    assert.equal(new Set(courses.map(c => c.id)).size, courses.length);
    assert.ok(courses.every(c => c.term === term));
  });
  test(term + ' lecture IDs are unique and mapped buildings have coordinates', () => {
    const sections = records.flatMap(record => record.sections || []);
    assert.ok(sections.length > 0);
    assert.equal(new Set(sections.map(s => s.section_id)).size, sections.length);
    for (const section of sections) {
      const code = section.location?.building_code;
      if (!code) continue;
      assert.ok(buildings[code], 'Missing building: ' + code);
      const [, lat, lng] = buildings[code];
      assert.ok(lat > 32.86 && lat < 32.89 && lng > -117.25 && lng < -117.21, code);
    }
  });
}
test('scripts parse and application assets exist', () => {
  for (const file of ['app.js', 'campus-map.js']) new vm.Script(read(file), { filename: file });
  for (const file of ['styles.css', 'app.js', 'campus-map.js', 'fa26-courses.js', 'fa26-lectures.js', 'wi27-data.js']) {
    assert.ok(read('index.html').includes(file), file);
    assert.ok(fs.existsSync(path.join(root, file)), file);
  }
});
