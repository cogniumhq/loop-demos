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


test('req-005 the home page shows overdue bookings', async () => {
  const item = store.addItem({ name: 'Thermal camera', category: 'Cameras', assetTag: 'CM-5' }, PIN);
  const b = store.createBooking({ itemId: item.id, studentId: 'S42', start: '2026-12-15T10:00:00Z', end: '2026-12-15T12:00:00Z' });
  store.pickUp(b.id, PIN);
  const html = await (await fetch(base + '/')).text();
  const overdue = html.slice(html.indexOf('id="overdue"'), html.indexOf('</table>', html.indexOf('id="overdue"')));
  assert.match(overdue, /Thermal camera/);
  assert.match(overdue, /S42/);
  assert.match(overdue, /15 Dec 2026, 17:30/, 'due time shown in the lab time zone (12:00 UTC = 17:30 IST)');
});

test('req-007 the item page shows its history newest first', async () => {
  const item = store.addItem({ name: 'Microscope', category: 'Optics', assetTag: 'OP-2' }, PIN);
  const b = store.createBooking({ itemId: item.id, studentId: 'S7', start: '2026-12-16T10:00:00Z', end: '2026-12-16T11:00:00Z' });
  clock = new Date('2026-12-15T16:05:00Z');
  store.cancel(b.id, 'S7');
  clock = new Date('2026-12-15T16:00:00Z');
  const html = await (await fetch(`${base}/items/${item.id}`)).text();
  const hist = html.slice(html.indexOf('id="history"'));
  assert.ok(hist.indexOf('cancelled') < hist.indexOf('booked') && hist.indexOf('booked') < hist.indexOf('added item'));
});
