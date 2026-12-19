// tools/verify.js — §14 data checks for THE SEALED SCHOOL. Run: node tools/verify.js
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const readJSON = rel => JSON.parse(fs.readFileSync(path.join(ROOT, rel), 'utf8'));
const results = [];
let failed = 0;
function check(name, fn) {
  try {
    const detail = fn();
    results.push({ ok: true, name, detail: detail || '' });
  } catch (e) {
    failed += 1;
    results.push({ ok: false, name, detail: e.message || String(e) });
  }
}
function assert(cond, msg) { if (!cond) throw new Error(msg); }

// 1. 66 ledger entries with exact ID sets.
check('1. data/scares.json = 66 entries, exact ID sets', () => {
  const s = readJSON('data/scares.json');
  assert(Array.isArray(s), 'scares.json is not an array');
  const expected = [];
  const defs = [['S', 16], ['M', 10], ['D', 12], ['N', 11], ['L', 11], ['F', 6]];
  for (const [p, n] of defs) for (let i = 1; i <= n; i++) expected.push(p + '-' + String(i).padStart(2, '0'));
  const ids = s.map(x => x.id);
  const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert(dup.length === 0, 'duplicate IDs: ' + dup.join(', '));
  assert(s.length === 66, 'expected 66 entries, found ' + s.length);
  const missing = expected.filter(id => ids.indexOf(id) < 0);
  const extra = ids.filter(id => expected.indexOf(id) < 0);
  assert(missing.length === 0, 'missing IDs: ' + missing.join(', '));
  assert(extra.length === 0, 'unexpected IDs: ' + extra.join(', '));
  const counts = defs.map(([p]) => p + ':' + ids.filter(id => id.startsWith(p + '-')).length).join(' ');
  return '66 entries · ' + counts + ' · unique IDs, exact sets S-01…S-16, M-01…M-10, D-01…D-12, N-01…N-11, L-01…L-11, F-01…F-06';
});

// 2. Exactly 65 guaranteed + 1 conditional (S-12).
check('2. exactly 65 guaranteed + 1 conditional (S-12)', () => {
  const s = readJSON('data/scares.json');
  const cond = s.filter(x => x.guaranteed !== true);
  const guar = s.filter(x => x.guaranteed === true);
  assert(guar.length === 65, 'expected 65 guaranteed, found ' + guar.length);
  assert(cond.length === 1, 'expected 1 conditional, found ' + cond.length + ' (' + cond.map(x => x.id).join(', ') + ')');
  assert(cond[0].id === 'S-12', 'the conditional entry is ' + cond[0].id + ', expected S-12');
  return 'guaranteed 65 · conditional 1 = S-12';
});

// 3. Zero Math.random in src/ and data/.
check('3. zero Math.random occurrences in src/ and data/', () => {
  const hits = [];
  const walk = dir => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.(js|json|css|html)$/i.test(ent.name)) {
        const txt = fs.readFileSync(p, 'utf8');
        const lines = txt.split(/\r?\n/);
        lines.forEach((ln, i) => { if (txt.includes('Math.random') && ln.includes('Math.random')) hits.push(path.relative(ROOT, p) + ':' + (i + 1)); });
      }
    }
  };
  walk(path.join(ROOT, 'src'));
  walk(path.join(ROOT, 'data'));
  assert(hits.length === 0, 'Math.random found at ' + hits.join(', '));
  return 'src/ and data/ scanned: 0 occurrences';
});

// 4. data/items.json counts, placements, key list, bells, no duplicates.
check('4. data/items.json: 14 batteries, 7 bandages, 13 tapes, 5 bells, 8 keys, frozen locations, no duplicates', () => {
  const it = readJSON('data/items.json');
  const cats = ['batteries', 'bandages', 'tapes', 'keys', 'bells'];
  assert(cats.every(c => Array.isArray(it[c])), 'missing item categories');
  assert(it.batteries.length === 14, 'batteries = ' + it.batteries.length + ', expected 14');
  assert(it.bandages.length === 7, 'bandages = ' + it.bandages.length + ', expected 7');
  assert(it.tapes.length === 13, 'tapes = ' + it.tapes.length + ', expected 13');
  assert(it.bells.length === 5, 'bells = ' + it.bells.length + ', expected 5');
  assert(it.keys.length === 8, 'keys = ' + it.keys.length + ', expected 8');
  const all = cats.flatMap(c => it[c]);
  const ids = all.map(x => x.id);
  const dupIds = ids.filter((id, i) => ids.indexOf(id) !== i);
  assert(dupIds.length === 0, 'duplicate item IDs: ' + dupIds.join(', '));
  // Keys and bells must each sit at a unique location; other categories may share a desk/room (e.g. Library Office desk holds a battery and Tape 5).
  for (const c of ['keys', 'bells']) {
    const locs = it[c].map(x => x.location);
    const dup = locs.filter((l, i) => locs.indexOf(l) !== i);
    assert(dup.length === 0, 'duplicate ' + c + ' locations: ' + dup.join(', '));
  }
  // Check a multiset of locations exactly matches the frozen placements (§§8–9).
  const expectLoc = {
    batteries: [
      'under-stairs-cupboard', 'staff-room-desk', 'classroom-3a-teacher-desk-drawer', 'locker-alcove-top-of-lockers',
      'library-office-desk', 'library-catalogue-drawer', 'landing-window-alcove',
      'matron-flat-drawer', 'dormitory-bathroom-shelf', 'landing-linen-cupboard',
      'kitchen-office-drawer', 'pantry-top-shelf', 'science-prep-room', 'lab-bench'
    ],
    bandages: [
      'staff-room-first-aid-box', 'classroom-3b-first-aid-box', 'library-office-first-aid-box',
      'dormitory-bathroom-cabinet', 'matron-flat', 'kitchen-first-aid-box', 'prep-room-first-aid-box'
    ],
    tapes: [
      'entrance-hall-floor-after-s-02', 'staff-room', 'library-returns-cage', 'library-ceiling-vent', 'library-office-desk',
      'matron-flat-chair', 'dormitory-bathroom-cubicle-gap', 'under-dormitory-bed-19', 'cold-store',
      'kitchen-office-desk', 'specimens-room-cabinet', 'lab-bench-drawer', 'under-cellar-register-book'
    ],
    keys: [
      'flooded-corridor-fuse-box-cabinet', 'staff-room-hook', 'classroom-3c-hook', 'under-lesson-bell-room-3b',
      'library-returns-cage', 'with-wake-bell-dormitory-door', 'dining-hall-table', 'cellar-lectern'
    ],
    bells: [
      'classroom-3b-teacher-desk', 'library-returns-cage', 'above-dormitory-door', 'above-serving-hatch-dining-hall', 'coal-cellar-under-coal'
    ]
  };
  for (const c of cats) {
    const got = it[c].map(x => x.location).slice().sort();
    const exp = expectLoc[c].slice().sort();
    assert(JSON.stringify(got) === JSON.stringify(exp), c + ' locations mismatch. got=[' + got.join(', ') + '] expected=[' + exp.join(', ') + ']');
  }
  // Tapes 1..13 in order.
  const tNums = it.tapes.map(t => Number(t.tape)).sort((a, b) => a - b);
  assert(JSON.stringify(tNums) === JSON.stringify([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13]), 'tape numbers are not 1..13: ' + tNums.join(','));
  // Frozen key list: brass, Room 3C, spare 3B, Stairwell, Dormitory, Dining, Science, Tower.
  const keyIds = it.keys.map(k => k.id).sort();
  assert(JSON.stringify(keyIds) === JSON.stringify(['key-3b', 'key-3c', 'key-brass', 'key-dining', 'key-dormitory', 'key-science', 'key-stairwell', 'key-tower']), 'key IDs mismatch: ' + keyIds.join(', '));
  const keyPairs = {
    'key-brass': 'flooded-corridor-fuse-box-cabinet', 'key-3c': 'staff-room-hook', 'key-3b': 'classroom-3c-hook',
    'key-stairwell': 'under-lesson-bell-room-3b', 'key-dormitory': 'library-returns-cage',
    'key-dining': 'with-wake-bell-dormitory-door', 'key-science': 'dining-hall-table', 'key-tower': 'cellar-lectern'
  };
  for (const k of it.keys) assert(keyPairs[k.id] === k.location, k.id + ' at wrong location: ' + k.location);
  // Frozen bell list/order: 1 Lesson, 2 Study, 3 Wake, 4 Dinner, 5 Lab.
  const bellIds = it.bells.map(b => b.id).sort();
  assert(JSON.stringify(bellIds) === JSON.stringify(['bell-dinner', 'bell-lab', 'bell-lesson', 'bell-study', 'bell-wake']), 'bell IDs mismatch: ' + bellIds.join(', '));
  // Every item has a chapter and a numeric [x,y,z] position.
  for (const x of all) {
    assert(typeof x.chapter === 'string' && x.chapter.length > 0, x.id + ' missing chapter');
    assert(Array.isArray(x.position) && x.position.length === 3 && x.position.every(Number.isFinite), x.id + ' bad position');
  }
  return 'batteries 14 · bandages 7 · tapes 13 · bells 5 · keys 8 (brass, 3C, 3B, Stairwell, Dormitory, Dining, Science, Tower) · all locations match frozen lists · no duplicate IDs/locations';
});

// 5. Patrol points + 6 save telephones.
check('5. every patrol point exists in data/map.json; all 6 save telephones exist', () => {
  const m = readJSON('data/map.json');
  const p = readJSON('data/patrol.json');
  const pp = (m.patrolPoints || []).map(q => q.x + ',' + q.z);
  assert(pp.length > 0, 'map.patrolPoints missing');
  const rooms = [].concat(m.rooms || [], m.extraRooms || []);
  let checked = 0;
  for (const [cid, ch] of Object.entries(p.chapters || {})) {
    for (const q of (ch.nodes || []).concat(ch.route || [])) {
      checked += 1;
      assert(pp.indexOf(q.x + ',' + q.z) >= 0, cid + ' patrol point (' + q.x + ',' + q.z + ') missing from map.patrolPoints');
    }
  }
  // Top-level scripts/spawn points too (must be inside an authored room or listed patrol point).
  const inMap = q => pp.indexOf(q.x + ',' + q.z) >= 0 || rooms.some(r => q.x >= r.x1 && q.x <= r.x2 && q.z >= r.z1 && q.z <= r.z2);
  for (const k of ['door3b', 'door3bGlass']) if (p[k]) { checked += 1; assert(inMap(p[k]), k + ' (' + p[k].x + ',' + p[k].z + ') not in map'); }
  for (const [k, q] of Object.entries(p.spawns || {})) { checked += 1; assert(inMap(q), 'spawn ' + k + ' (' + q.x + ',' + q.z + ') not in map'); }
  // Telephones: exactly these six.
  const phones = m.saveTelephones || [];
  assert(phones.length === 6, 'expected 6 save telephones, found ' + phones.length);
  const wantRooms = ['staff-room', 'library-office', 'matron-flat', 'kitchen-office', 'prep-room', 'tower-base'];
  const gotRooms = phones.map(t => t.room).sort();
  assert(JSON.stringify(gotRooms) === JSON.stringify(wantRooms.slice().sort()), 'telephone rooms mismatch: ' + gotRooms.join(', '));
  const wantChapters = ['chapter1', 'chapter2', 'chapter3', 'chapter4', 'chapter5', 'finale'];
  const gotChapters = phones.map(t => t.chapter).sort();
  assert(JSON.stringify(gotChapters) === JSON.stringify(wantChapters.slice().sort()), 'telephone chapters mismatch: ' + gotChapters.join(', '));
  for (const t of phones) {
    const r = rooms.find(rr => rr.id === t.room);
    assert(!!r, 'telephone room not found: ' + t.room);
    assert(t.x >= r.x1 && t.x <= r.x2 && t.z >= r.z1 && t.z <= r.z2, 'telephone ' + t.id + ' is outside room ' + t.room);
  }
  return checked + ' patrol/route/spawn points verified in map · 6 telephones: Staff Room, Library Office, Matron\'s Flat, Kitchen Office, Prep Room, Bell Tower Base';
});

// Print results.
console.log('THE SEALED SCHOOL — tools/verify.js');
console.log('='.repeat(72));
let n = 0;
for (const r of results) {
  n += 1;
  console.log((r.ok ? 'PASS' : 'FAIL') + '  Check ' + n + ': ' + r.name);
  console.log('      ' + r.detail);
}
console.log('='.repeat(72));
console.log(failed === 0 ? 'ALL CHECKS PASSED (' + results.length + ' / ' + results.length + ')' : failed + ' CHECK(S) FAILED');
process.exit(failed === 0 ? 0 : 1);
