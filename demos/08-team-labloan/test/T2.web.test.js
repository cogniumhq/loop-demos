// Web-level checks for the ids whose behaviour shows on a page.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openStore } from '../src/core.js';
import { createApp } from '../src/app.js';

const PIN = 'lab-pin-1234';
let clock = new Date('2026-12-15T16:00:00Z');
const store = openStore({ assistantPin: PIN, now: () => clock });
let server;
let base;

before(async () => {
  server = createApp(store, { timeZone: 'Asia/Kolkata' }).listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}`;
});
after(() => server.close());

const post = (path, form) =>
  fetch(base + path, { method: 'POST', body: new URLSearchParams(form), redirect: 'manual' });


test('edge-001 the booking form refuses a clash with 409 and names the slot', async () => {
  const item = store.addItem({ name: 'Signal generator', category: 'Electronics', assetTag: 'EL-90' }, PIN);
  store.createBooking({ itemId: item.id, studentId: 'S1', start: '2026-12-20T10:00:00Z', end: '2026-12-20T12:00:00Z' });
  const res = await post('/bookings', { item_id: item.id, student_id: 'S2', start: '2026-12-20T11:00:00Z', end: '2026-12-20T13:00:00Z' });
  assert.equal(res.status, 409);
  assert.match(await res.text(), /already booked from 2026-12-20T10:00:00.000Z to 2026-12-20T12:00:00.000Z/);
});
