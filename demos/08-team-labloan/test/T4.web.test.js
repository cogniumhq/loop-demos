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


test('edge-006 a wrong PIN on the web is refused with 403 and changes nothing', async () => {
  const before = store.listItems().length;
  const res = await post('/items', { name: 'X', category: 'Y', asset_tag: 'Z-1', pin: 'nope' });
  assert.equal(res.status, 403);
  assert.equal(store.listItems().length, before);
});
