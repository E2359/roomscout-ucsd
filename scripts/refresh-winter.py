#!/usr/bin/env python3
"""Refresh WI27 from public UCSD catalog and public TSS++ room snapshots.

Requires curl. No login, credentials, instructor emails, or private data are saved.
Room data is used only when the event ID, days and times match the UCSD catalog.
"""
import argparse
import datetime as dt
import json
import re
import subprocess
import time
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parents[1]
CATALOG = 'https://classplanner.apps.ucsd.edu/api/v1/public/catalog/courses/search'
TSS = 'https://tssplusplus-api.onrender.com/api/courses'
BUILDINGS = {
    'Center Hall': 'CENTR', 'Coalition Building': 'COA',
    'Cognitive Science Building': 'CSB', 'Catalyst': 'CAT',
    'Design and Innovation Building': 'DIB', 'Franklin Antonio Hall': 'FAH',
    'Halicioglu Data Science Institute': 'HDSI',
    'Humanities and Social Sciences': 'HSS', 'Ledden Auditorium': 'LEDDN',
    'Mandeville Center': 'MANDE', 'Mosaic': 'MOS', 'Pepper Canyon Hall': 'PCYNH',
    'Podemos': 'PODEM', 'Warren Lecture Hall': 'WLH',
}
DAYS = {'M': 'M', 'Tu': 'T', 'W': 'W', 'Th': 'R', 'F': 'F', 'Sa': 'S', 'Su': 'U'}


def request(url, body=None):
    cmd = ['curl', '--fail', '--silent', '--show-error', '--max-time', '60']
    if body is not None:
        cmd += ['-H', 'Content-Type: application/json', '--data', json.dumps(body)]
    return json.loads(subprocess.check_output(cmd + [url]))


def minutes(value):
    m = re.fullmatch(r'(\d{1,2}):(\d{2})\s*([ap]m)', value or '', re.I)
    if not m:
        return None
    hour, minute = int(m[1]) % 12, int(m[2])
    return hour * 60 + minute + (720 if m[3].lower() == 'pm' else 0)


def room_candidate(meeting):
    line = (meeting.get('sched') or '').split('\n')[0]
    m = re.fullmatch(r'(.+?) (\d{1,2}:\d{2} [AP]M) - (\d{1,2}:\d{2} [AP]M) In Person @ (.+?) Room (.+)', line, re.I)
    if not m:
        return None
    days = [DAYS.get(d.strip()) for d in m[1].split(',')]
    if not all(days):
        return None
    code = BUILDINGS.get(m[4])
    if not code:
        return None
    return {'days': set(days), 'start': minutes(m[2]), 'end': minutes(m[3]),
            'code': code, 'building': m[4], 'room': m[5].strip()}


def matched_location(section, candidates):
    match = re.search(r'(\d+)$', section['section_id'])
    if not match:
        return None
    rows = candidates.get(str(int(match[1])), [])
    class_meetings = [m for m in section.get('meetings', []) if m.get('meeting_kind') == 'class']
    if not rows or not class_meetings:
        return None
    expected = {(m.get('day_code'), minutes(m.get('start_time_display')), minutes(m.get('end_time_display')))
                for m in class_meetings}
    valid = []
    for row in rows:
        actual = {(day, row['start'], row['end']) for day in row['days']}
        if actual == expected:
            valid.append((row['code'], row['building'], row['room']))
    if len(set(valid)) != 1:
        return None
    code, building, room = valid[0]
    return {'building_code': code, 'building_name': building, 'room_number': room}


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--cache', type=Path, help='Read the three local development snapshots instead of fetching')
    parser.add_argument('--date', default=dt.datetime.now(ZoneInfo('America/Los_Angeles')).date().isoformat())
    args = parser.parse_args()
    if args.cache:
        official = json.loads((args.cache / 'roomscout-wi27-official.json').read_text())['courses']
        tss = json.loads((args.cache / 'roomscout-wi27-tss-sanitized.json').read_text())
    else:
        official = []
        offset = 0
        while True:
            page = request(CATALOG, {'term_code': 'WI27', 'subject_code': ['DSC'], 'offset': offset, 'limit': 48})
            official.extend(page['courses'])
            offset += len(page['courses'])
            if offset >= page['total'] or not page['courses']:
                break
        # Limit requests to the public offered-course list and pause between calls.
        offered = request(TSS + '?term=wi27&dept=DSC&offered=true')
        tss = []
        for course in offered:
            tss.append(request(TSS + '/' + course['module_id'] + '?term=wi27'))
            time.sleep(.35)
    candidates = {}
    for course in tss:
        for section in course.get('sections', []):
            for meeting in section.get('meetings', []):
                if meeting.get('teaching_method') != 'LE':
                    continue
                candidate = room_candidate(meeting)
                event_id = str(meeting.get('event_objid') or '')
                if candidate and event_id:
                    candidates.setdefault(str(int(event_id)), []).append(candidate)
    listings, records = [], []
    for index, course in enumerate(official):
        if course.get('subject_code') != 'DSC':
            continue
        code = course['course_code']
        sections = []
        for section in course.get('sections', []):
            if section.get('instruction_type_name') != 'lecture':
                continue
            clean = {k: section.get(k) for k in ['section_id', 'section_code', 'instruction_type_name', 'instructors']}
            clean['meetings'] = [{k: m.get(k) for k in ['meeting_kind', 'day_code', 'day_name', 'start_time_display',
                                  'end_time_display', 'is_remote', 'is_tba']}
                                 for m in section.get('meetings', [])]
            location = matched_location(section, candidates)
            if location:
                clean['location'] = location
            sections.append(clean)
        title = course.get('course_title') or course.get('module_name') or code
        # Use a full title when the public TSS list has a matching course number.
        normal = lambda value: re.sub(r'^0+(?=\d)', '', value.upper())
        tss_match = next((c for c in tss if normal(c['code'].split()[-1].split('/')[0]) == normal(code)), None)
        if tss_match and not course.get('is_topic_course'):
            title = tss_match['name']
        instructors = course.get('instructors') or []
        listing_id = 'wi27-dsc-' + code.lower() + ('-' + re.sub(r'\W', '', sections[0]['section_id']).lower() if course.get('is_topic_course') and sections else '')
        listings.append({'id': listing_id, 'course': 'DSC ' + code, 'name': title,
                         'topic': 'Instructor: ' + ', '.join(instructors) if course.get('is_topic_course') and instructors else '',
                         'units': (re.search(r'\d+', course.get('units_display') or '') or [''])[0], 'level': {'LD':'Lower division','UD':'Upper division','GR':'Graduate'}.get(course.get('academic_level'), 'Course'),
                         'instructors': instructors, 'sectionIds': [s['section_id'] for s in sections],
                         'dataType': 'catalog', 'term': 'WI27',
                         'plannerUrl': 'https://classplanner.apps.ucsd.edu/workspace?term=WI27&q=DSC%20' + code})
        records.append({'subject_code': 'DSC', 'course_code': code, 'sections': sections})
    count = sum(len(r['sections']) for r in records)
    mapped = sum(bool(s.get('location')) for r in records for s in r['sections'])
    if not listings or not count or not mapped:
        raise SystemExit('Refusing to replace snapshot with empty or unmapped data')
    output = '// Generated from public UCSD catalog and TSS++ room data.\n'
    output += 'window.wi27DscCourses = ' + json.dumps(listings, ensure_ascii=False, separators=(',', ':')) + ';\n'
    output += 'window.wi27LectureCatalog = ' + json.dumps({'term_code':'WI27', 'retrieved':args.date, 'courses':records},
                                                         ensure_ascii=False, separators=(',', ':')) + ';\n'
    (ROOT / 'wi27-data.js').write_text(output, encoding='utf-8')
    print(f'{len(listings)} listings, {count} lectures, {mapped} matched rooms, {count-mapped} without matched rooms')


if __name__ == '__main__':
    main()
