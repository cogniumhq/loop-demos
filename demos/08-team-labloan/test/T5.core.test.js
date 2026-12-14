// Every test name starts with the spec id it checks (SKILL.md section 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore, RuleError } from '../src/core.js';

const PIN = 'lab-pin-1234';
let clock = new Date('2026-12-14T09:00:00Z');
const fresh = (opts = {}) => openStore({ assistantPin: PIN, now: () => clock, ...opts });
const rule = (code) => (err) => err instanceof RuleError && err.code === code;
const scope = (s) => s.addItem({ name: 'Oscilloscope', category: 'Electronics', assetTag: 'EL-001' }, PIN);


test('req-005 overdue lists bookings picked up and not returned after their end time', () => {
  const s = fresh();
  const item = scope(s);
  const late = s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  const back = s.createBooking({ itemId: item.id, studentId: 'S2', start: '2026-12-15T13:00:00Z', end: '2026-12-15T14:00:00Z' });
  const notYet = s.createBooking({ itemId: item.id, studentId: 'S3', start: '2026-12-15T15:00:00Z', end: '2026-12-15T18:00:00Z' });
  s.pickUp(late.id, PIN); s.pickUp(back.id, PIN); s.returnItem(back.id, PIN); s.pickUp(notYet.id, PIN);
  clock = new Date('2026-12-15T16:00:00Z');
  try {
    assert.deepEqual(s.overdue().map((r) => r.id), [late.id]);
  } finally {
    clock = new Date('2026-12-14T09:00:00Z');
  }
});

test('req-007 an item history lists who changed what, newest first', () => {
  const s = fresh();
  const item = scope(s);
  clock = new Date('2026-12-14T09:01:00Z');
  const b = s.createBooking({ itemId: item.id, studentId: 'S9', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  clock = new Date('2026-12-15T10:05:00Z');
  s.pickUp(b.id, PIN);
  clock = new Date('2026-12-14T09:00:00Z');
  const { events } = s.history(item.id);
  assert.deepEqual(events.map((e) => [e.actor, e.action.split(' ')[0]]), [['assistant', 'marked'], ['S9', 'booked'], ['assistant', 'added']]);
  assert.ok(events.every((e) => /Z$/.test(e.at_utc)), 'every event has a UTC time');
});
