// Every test name starts with the spec id it checks (SKILL.md section 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore, RuleError } from '../src/core.js';

const PIN = 'lab-pin-1234';
let clock = new Date('2026-12-14T09:00:00Z');
const fresh = (opts = {}) => openStore({ assistantPin: PIN, now: () => clock, ...opts });
const rule = (code) => (err) => err instanceof RuleError && err.code === code;
const scope = (s) => s.addItem({ name: 'Oscilloscope', category: 'Electronics', assetTag: 'EL-001' }, PIN);


test('req-002 a student books an item for a start and end time with their student ID', () => {
  const s = fresh();
  const item = scope(s);
  const b = s.createBooking({ itemId: item.id, studentId: 'S123', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  assert.equal(b.status, 'booked');
  assert.equal(b.student_id, 'S123');
  assert.equal(b.start_utc, '2026-12-15T10:00:00.000Z');
});

test('edge-001 an overlapping booking is refused, naming the slot it clashes with', () => {
  const s = fresh();
  const item = scope(s);
  s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  assert.throws(
    () => s.createBooking({ itemId: item.id, studentId: 'S2', start: '2026-12-15T11:30:00Z', end: '2026-12-15T13:00:00Z' }),
    (err) => rule('slot_clash')(err) && err.details.start === '2026-12-15T10:00:00.000Z' && /10:00:00.000Z to 2026-12-15T12:00/.test(err.message),
  );
});

test('edge-002 an end not after the start, or longer than the maximum, is refused', () => {
  const s = fresh({ maxBookingDays: 7 });
  const item = scope(s);
  assert.throws(() => s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T10:00:00Z' }), rule('bad_slot'));
  assert.throws(() => s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T09:00:00Z' }), rule('bad_slot'));
  assert.throws(() => s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-22T10:00:01Z' }), rule('too_long'));
  assert.throws(() => s.createBooking({ itemId: item.id, studentId: 'S1', start: 'soon', end: 'later' }), rule('bad_time'));
  assert.equal(s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-22T10:00:00Z' }).status, 'booked');
});
