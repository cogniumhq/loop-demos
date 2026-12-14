// Every test name starts with the spec id it checks (SKILL.md section 3).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openStore, RuleError } from '../src/core.js';

const PIN = 'lab-pin-1234';
let clock = new Date('2026-12-14T09:00:00Z');
const fresh = (opts = {}) => openStore({ assistantPin: PIN, now: () => clock, ...opts });
const rule = (code) => (err) => err instanceof RuleError && err.code === code;
const scope = (s) => s.addItem({ name: 'Oscilloscope', category: 'Electronics', assetTag: 'EL-001' }, PIN);


test('edge-005 a name with HTML or script is saved exactly as typed', () => {
  const s = fresh();
  const evil = '<script>alert(1)</script><img src=x onerror=alert(2)>';
  const item = s.addItem({ name: evil, category: 'X', assetTag: 'XSS-1' }, PIN);
  assert.equal(s.getItem(item.id).name, evil);
});
