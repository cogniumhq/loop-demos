// Every test name starts with the spec id it checks (SKILL.md section 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore, RuleError } from '../src/core.js';

const PIN = 'lab-pin-1234';
let clock = new Date('2026-12-14T09:00:00Z');
const fresh = (opts = {}) => openStore({ assistantPin: PIN, now: () => clock, ...opts });
const rule = (code) => (err) => err instanceof RuleError && err.code === code;
const scope = (s) => s.addItem({ name: 'Oscilloscope', category: 'Electronics', assetTag: 'EL-001' }, PIN);


test('req-003 a student sees which items are free for a chosen time', () => {
  const s = fresh();
  const a = scope(s);
  const b = s.addItem({ name: 'Arduino kit', category: 'Kits', assetTag: 'KT-01' }, PIN);
  s.createBooking({ itemId: a.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  const rows = s.availability({ start: '2026-12-15T11:00:00Z', end: '2026-12-15T13:00:00Z' });
  assert.equal(rows.find((r) => r.id === a.id).free, false);
  assert.equal(rows.find((r) => r.id === b.id).free, true);
  const later = s.availability({ start: '2026-12-15T12:00:00Z', end: '2026-12-15T13:00:00Z' });
  assert.equal(later.find((r) => r.id === a.id).free, true, 'back-to-back slots do not clash');
});
