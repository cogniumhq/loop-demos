// Every test name starts with the spec id it checks (SKILL.md section 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore, RuleError } from '../src/core.js';

const PIN = 'lab-pin-1234';
let clock = new Date('2026-12-14T09:00:00Z');
const fresh = (opts = {}) => openStore({ assistantPin: PIN, now: () => clock, ...opts });
const rule = (code) => (err) => err instanceof RuleError && err.code === code;
const scope = (s) => s.addItem({ name: 'Oscilloscope', category: 'Electronics', assetTag: 'EL-001' }, PIN);


test('req-004 a lab assistant marks a booking picked up, then returned', () => {
  const s = fresh();
  const item = scope(s);
  const b = s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  assert.equal(s.pickUp(b.id, PIN).status, 'picked_up');
  assert.throws(() => s.pickUp(b.id, PIN), rule('bad_state'));
  assert.equal(s.returnItem(b.id, PIN).status, 'returned');
  assert.throws(() => s.returnItem(b.id, PIN), rule('bad_state'));
});

test('req-006 a student cancels their own booking before it starts', () => {
  const s = fresh();
  const item = scope(s);
  const b = s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  assert.equal(s.cancel(b.id, 'S1').status, 'cancelled');
  const again = s.createBooking({ itemId: item.id, studentId: 'S2', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  assert.equal(again.status, 'booked', 'a cancelled booking frees the slot');
});

test('edge-006 an assistant action without the right PIN is refused and changes nothing', () => {
  const s = fresh();
  assert.throws(() => s.addItem({ name: 'A', category: 'B', assetTag: 'C' }, 'wrong'), rule('bad_pin'));
  assert.equal(s.listItems().length, 0);
  const item = scope(s);
  const b = s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  assert.throws(() => s.pickUp(b.id, ''), rule('bad_pin'));
  assert.throws(() => s.deleteItem(item.id, undefined, { confirm: true }), rule('bad_pin'));
  assert.equal(s.getBooking(b.id).status, 'booked');
  const noPin = openStore({});
  assert.throws(() => noPin.addItem({ name: 'A', category: 'B', assetTag: 'C' }, ''), rule('pin_not_configured'));
});

test("edge-007 cancelling someone else's booking, or one that has started, is refused", () => {
  const s = fresh();
  const item = scope(s);
  const b = s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  assert.throws(() => s.cancel(b.id, 'S2'), rule('not_owner'));
  clock = new Date('2026-12-15T10:00:00Z');
  try {
    assert.throws(() => s.cancel(b.id, 'S1'), rule('already_started'));
  } finally {
    clock = new Date('2026-12-14T09:00:00Z');
  }
  assert.equal(s.getBooking(b.id).status, 'booked');
});
