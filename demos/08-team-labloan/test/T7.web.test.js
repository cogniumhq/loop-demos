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


test('edge-008 a form time without a zone is read in the lab time zone', async () => {
  const item = store.addItem({ name: 'Spectrometer', category: 'Optics', assetTag: 'OP-9' }, PIN);
  const res = await post('/bookings', { item_id: item.id, student_id: 'S8', start: '2026-12-21T10:00', end: '2026-12-21T12:00' });
  assert.equal(res.status, 303);
  const b = store.history(item.id).bookings[0];
  assert.equal(b.start_utc, '2026-12-21T04:30:00.000Z', '10:00 in Asia/Kolkata is 04:30 UTC');
  assert.equal(b.end_utc, '2026-12-21T06:30:00.000Z');
  const html = await (await fetch(`${base}/items/${item.id}`)).text();
  assert.match(html, /21 Dec 2026, 10:00 – 21 Dec 2026, 12:00/, 'shown back exactly as typed');
});

test('edge-008 a time that already has a zone is kept as given', async () => {
  const { labTimeToUtc } = await import('../src/html.js');
  assert.equal(labTimeToUtc('2026-12-21T10:00:00Z', 'Asia/Kolkata'), '2026-12-21T10:00:00Z');
  assert.equal(labTimeToUtc('2026-03-29T02:30', 'Europe/Berlin').slice(0, 13), '2026-03-29T01', 'DST gap resolves to a real instant');
});
