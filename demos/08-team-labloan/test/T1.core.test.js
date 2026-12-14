// Every test name starts with the spec id it checks (SKILL.md section 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore, RuleError } from '../src/core.js';

const PIN = 'lab-pin-1234';
let clock = new Date('2026-12-14T09:00:00Z');
const fresh = (opts = {}) => openStore({ assistantPin: PIN, now: () => clock, ...opts });
const rule = (code) => (err) => err instanceof RuleError && err.code === code;
const scope = (s) => s.addItem({ name: 'Oscilloscope', category: 'Electronics', assetTag: 'EL-001' }, PIN);


test('req-001 a lab assistant adds an item with name, category and asset tag', () => {
  const s = fresh();
  const item = scope(s);
  assert.deepEqual(
    { name: item.name, category: item.category, asset_tag: item.asset_tag },
    { name: 'Oscilloscope', category: 'Electronics', asset_tag: 'EL-001' },
  );
  assert.equal(s.listItems().length, 1);
});

test('req-001 adding an item needs every field', () => {
  const s = fresh();
  assert.throws(() => s.addItem({ name: ' ', category: 'x', assetTag: 'y' }, PIN), rule('missing_field'));
});

test('edge-003 a second item with the same asset tag in any letter case is refused', () => {
  const s = fresh();
  scope(s);
  assert.throws(() => s.addItem({ name: 'Other', category: 'X', assetTag: 'el-001' }, PIN), rule('duplicate_asset_tag'));
  assert.equal(s.listItems().length, 1);
});

test('edge-004 deleting a picked-up item is refused; other deletes ask first', () => {
  const s = fresh();
  const item = scope(s);
  const b = s.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  s.pickUp(b.id, PIN);
  assert.throws(() => s.deleteItem(item.id, PIN, { confirm: true }), rule('item_checked_out'));
  s.returnItem(b.id, PIN);
  assert.throws(() => s.deleteItem(item.id, PIN), rule('confirm_required'));
  assert.equal(s.listItems().length, 1, 'nothing deleted without confirming');
  s.deleteItem(item.id, PIN, { confirm: true });
  assert.equal(s.listItems().length, 0);
});
