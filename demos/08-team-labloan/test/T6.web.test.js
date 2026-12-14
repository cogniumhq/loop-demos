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


test('edge-005 script in a name is shown as plain text on every page', async () => {
  const evil = '<script>alert(1)</script>';
  const item = store.addItem({ name: evil, category: '<b>x</b>', assetTag: '"><svg onload=alert(1)>' }, PIN);
  for (const path of ['/', `/items/${item.id}`]) {
    const html = await (await fetch(base + path)).text();
    assert.ok(!html.includes(evil), `${path} must not contain raw script`);
    assert.ok(!html.includes('<svg onload'), `${path} must not contain raw svg`);
    assert.ok(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), `${path} shows the escaped text`);
  }
});
