// Thin web layer over core.js (design D1, D6).
import express from 'express';
import { RuleError } from './core.js';
import { escapeHtml, labTimeToUtc, page, when } from './html.js';

const STATUS = {
  not_found: 404,
  bad_pin: 403,
  pin_not_configured: 403,
  not_owner: 403,
  slot_clash: 409,
  duplicate_asset_tag: 409,
  item_checked_out: 409,
  confirm_required: 409,
  already_started: 409,
  bad_state: 409,
};

export function createApp(store, { timeZone = 'UTC' } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.set({
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; frame-ancestors 'none'; base-uri 'none'",
      'Referrer-Policy': 'no-referrer',
    });
    next();
  });
  app.use(express.urlencoded({ extended: false, limit: '10kb' }));

  const fail = (res, err) => {
    if (!(err instanceof RuleError)) throw err;
    res.status(STATUS[err.code] ?? 400).send(page('Not done', `<p class="error">${escapeHtml(err.message)}</p><p><a href="/">Back to LabLoan</a></p>`));
  };

  app.get('/health', (_req, res) => res.json({ ok: true }));

  // req-005 (overdue list) + forms for req-001, req-002, req-003
  app.get('/', (_req, res) => {
    const overdue = store.overdue();
    const items = store.listItems();
    const overdueRows = overdue.length
      ? overdue.map((b) => `<tr><td><a href="/items/${escapeHtml(b.item_id)}">${escapeHtml(b.item_name)}</a> (${escapeHtml(b.asset_tag)})</td><td>${escapeHtml(b.student_id)}</td><td>${escapeHtml(when(b.end_utc, timeZone))}</td></tr>`).join('')
      : '<tr><td colspan="3">Nothing is overdue.</td></tr>';
    const itemOptions = items.map((i) => `<option value="${escapeHtml(i.id)}">${escapeHtml(i.name)} (${escapeHtml(i.asset_tag)})</option>`).join('');
    res.send(page('Home', `
      <h1>Lab equipment</h1>
      <h2>Overdue</h2>
      <table id="overdue"><tr><th>Item</th><th>Student</th><th>Was due</th></tr>${overdueRows}</table>
      <h2>Find a free item</h2>
      <form method="get" action="/availability" class="row">
        <label>From <input type="datetime-local" name="start" required></label>
        <label>To <input type="datetime-local" name="end" required></label>
        <button>Show free items</button>
      </form>
      <h2>Book an item</h2>
      <form method="post" action="/bookings">
        <select name="item_id" required>${itemOptions}</select>
        <input name="student_id" placeholder="Your student ID" required>
        <div class="row"><label>From <input type="datetime-local" name="start" required></label>
        <label>To <input type="datetime-local" name="end" required></label></div>
        <button>Book</button>
      </form>
      <h2>All items</h2>
      <ul>${items.map((i) => `<li><a href="/items/${escapeHtml(i.id)}">${escapeHtml(i.name)}</a> · ${escapeHtml(i.category)} · ${escapeHtml(i.asset_tag)}</li>`).join('') || '<li>No items yet.</li>'}</ul>
      <h2>Add an item (lab assistants)</h2>
      <form method="post" action="/items">
        <input name="name" placeholder="Name" required><input name="category" placeholder="Category" required>
        <input name="asset_tag" placeholder="Asset tag" required><input name="pin" type="password" placeholder="Assistant PIN" required>
        <button>Add item</button>
      </form>`));
  });

  app.get('/availability', (req, res) => {
    try {
      const rows = store.availability({ start: labTimeToUtc(req.query.start, timeZone), end: labTimeToUtc(req.query.end, timeZone) });
      // Plain loop, not rows.map(): cognium 5.2.0 does not see escapeHtml() inside .map() callbacks.
      let body = '';
      for (const r of rows) {
        const state = r.free ? 'Free' : 'Booked until ' + escapeHtml(when(r.clash.end_utc, timeZone));
        body += '<tr><td><a href="/items/' + escapeHtml(r.id) + '">' + escapeHtml(r.name) + '</a></td><td>' + state + '</td></tr>';
      }
      res.send(page('Free items', '<h1>Items for that time</h1><table><tr><th>Item</th><th>Free?</th></tr>' + body + '</table>'));
    } catch (err) { fail(res, err); }
  });

  app.post('/items', (req, res) => {
    try {
      const item = store.addItem({ name: req.body.name, category: req.body.category, assetTag: req.body.asset_tag }, req.body.pin);
      res.redirect(303, `/items/${Number(item.id)}`);
    } catch (err) { fail(res, err); }
  });

  // req-007
  app.get('/items/:id', (req, res) => {
    try {
      const { item, events, bookings } = store.history(req.params.id);
      const pinField = '<input name="pin" type="password" placeholder="Assistant PIN" required>';
      // Plain loops, not .map(): see the note in /availability.
      let bookingRows = '';
      for (const b of bookings) {
        const actions = [];
        if (b.status === 'booked') {
          actions.push('<form method="post" action="/bookings/' + escapeHtml(b.id) + '/pickup">' + pinField + '<button>Picked up</button></form>');
          actions.push('<form method="post" action="/bookings/' + escapeHtml(b.id) + '/cancel"><input name="student_id" placeholder="Your student ID" required><button>Cancel</button></form>');
        }
        if (b.status === 'picked_up') actions.push('<form method="post" action="/bookings/' + escapeHtml(b.id) + '/return">' + pinField + '<button>Returned</button></form>');
        bookingRows += '<tr><td>' + escapeHtml(b.student_id) + '</td><td>' + escapeHtml(when(b.start_utc, timeZone)) + ' – ' + escapeHtml(when(b.end_utc, timeZone)) + '</td><td>' + escapeHtml(b.status.replace('_', ' ')) + '</td><td>' + actions.join('') + '</td></tr>';
      }
      let historyItems = '';
      for (const ev of events) historyItems += '<li>' + escapeHtml(when(ev.at_utc, timeZone)) + ' · ' + escapeHtml(ev.actor) + ' · ' + escapeHtml(ev.action) + '</li>';
      res.send(page(item.name, `
        <h1>${escapeHtml(item.name)}</h1><p>${escapeHtml(item.category)} · asset tag ${escapeHtml(item.asset_tag)}</p>
        <h2>Bookings</h2><table><tr><th>Student</th><th>When</th><th>Status</th><th></th></tr>${bookingRows || '<tr><td colspan="4">No bookings.</td></tr>'}</table>
        <h2>History</h2><ol id="history">${historyItems}</ol>
        <h2>Delete this item</h2>
        <form method="post" action="/items/${escapeHtml(item.id)}/delete">${pinField}<label><input type="checkbox" name="confirm" value="yes"> Yes, delete it and its history</label><button>Delete</button></form>`));
    } catch (err) { fail(res, err); }
  });

  app.post('/items/:id/delete', (req, res) => {
    try {
      store.deleteItem(req.params.id, req.body.pin, { confirm: req.body.confirm === 'yes' });
      res.redirect(303, '/');
    } catch (err) { fail(res, err); }
  });

  app.post('/bookings', (req, res) => {
    try {
      const b = store.createBooking({ itemId: req.body.item_id, studentId: req.body.student_id, start: labTimeToUtc(req.body.start, timeZone), end: labTimeToUtc(req.body.end, timeZone) });
      res.redirect(303, `/items/${Number(b.item_id)}`);
    } catch (err) { fail(res, err); }
  });

  for (const [path, fn] of [['pickup', 'pickUp'], ['return', 'returnItem']]) {
    app.post(`/bookings/:id/${path}`, (req, res) => {
      try {
        const b = store[fn](req.params.id, req.body.pin);
        res.redirect(303, `/items/${Number(b.item_id)}`);
      } catch (err) { fail(res, err); }
    });
  }

  app.post('/bookings/:id/cancel', (req, res) => {
    try {
      const b = store.cancel(req.params.id, req.body.student_id);
      res.redirect(303, `/items/${Number(b.item_id)}`);
    } catch (err) { fail(res, err); }
  });

  return app;
}
