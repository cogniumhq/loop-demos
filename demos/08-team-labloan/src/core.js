// LabLoan domain logic (design D6): no HTTP here, so tests call it directly.
import { DatabaseSync } from 'node:sqlite';
import { createHash, timingSafeEqual } from 'node:crypto';

export class RuleError extends Error {
  constructor(code, message, details = {}) {
    super(message);
    this.code = code;
    this.details = details;
  }
}

const ACTIVE = "('booked','picked_up')";
const DAY_MS = 24 * 60 * 60 * 1000;

function toUtc(value, label) {
  const d = new Date(value);
  if (value === undefined || value === null || value === '' || Number.isNaN(d.getTime())) {
    throw new RuleError('bad_time', `The ${label} time is missing or not a date.`);
  }
  return d.toISOString();
}

function required(value, label) {
  const s = typeof value === 'string' ? value.trim() : '';
  if (!s) throw new RuleError('missing_field', `Please fill in the ${label}.`);
  return s;
}

function sameSecret(a, b) {
  // Design D4: constant-time comparison of equal-length digests.
  const ha = createHash('sha256').update(String(a ?? '')).digest();
  const hb = createHash('sha256').update(String(b ?? '')).digest();
  return timingSafeEqual(ha, hb);
}

export function openStore({ dbPath = ':memory:', maxBookingDays = 7, assistantPin, now = () => new Date() } = {}) {
  const db = new DatabaseSync(dbPath);
  db.exec(`
    PRAGMA foreign_keys = ON;
    CREATE TABLE IF NOT EXISTS items (
      id INTEGER PRIMARY KEY,
      name TEXT NOT NULL,
      category TEXT NOT NULL,
      asset_tag TEXT NOT NULL,
      asset_tag_key TEXT NOT NULL UNIQUE
    );
    CREATE TABLE IF NOT EXISTS bookings (
      id INTEGER PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      student_id TEXT NOT NULL,
      start_utc TEXT NOT NULL,
      end_utc TEXT NOT NULL,
      status TEXT NOT NULL CHECK (status IN ('booked','picked_up','returned','cancelled'))
    );
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY,
      item_id INTEGER NOT NULL REFERENCES items(id) ON DELETE CASCADE,
      booking_id INTEGER,
      actor TEXT NOT NULL,
      action TEXT NOT NULL,
      at_utc TEXT NOT NULL
    );
  `);

  const nowIso = () => now().toISOString();
  const logEvent = (itemId, bookingId, actor, action) =>
    db.prepare('INSERT INTO events (item_id, booking_id, actor, action, at_utc) VALUES (?, ?, ?, ?, ?)')
      .run(itemId, bookingId, actor, action, nowIso());

  function tx(fn) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = fn();
      db.exec('COMMIT');
      return result;
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  }

  function checkPin(pin) {
    if (!assistantPin) throw new RuleError('pin_not_configured', 'Assistant actions are switched off: ASSISTANT_PIN is not set.');
    if (!sameSecret(pin, assistantPin)) throw new RuleError('bad_pin', 'That assistant PIN is not right. Nothing was changed.');
  }

  function slot(start, end) {
    const startUtc = toUtc(start, 'start');
    const endUtc = toUtc(end, 'end');
    if (endUtc <= startUtc) throw new RuleError('bad_slot', 'The end time must be after the start time.');
    if (Date.parse(endUtc) - Date.parse(startUtc) > maxBookingDays * DAY_MS) {
      throw new RuleError('too_long', `A booking can last at most ${maxBookingDays} days.`);
    }
    return { startUtc, endUtc };
  }

  function getItem(id) {
    const item = db.prepare('SELECT id, name, category, asset_tag FROM items WHERE id = ?').get(Number(id));
    if (!item) throw new RuleError('not_found', 'There is no such item.');
    return item;
  }

  function getBooking(id) {
    const b = db.prepare('SELECT * FROM bookings WHERE id = ?').get(Number(id));
    if (!b) throw new RuleError('not_found', 'There is no such booking.');
    return b;
  }

  function clashFor(itemId, startUtc, endUtc) {
    // Design D3: a.start < b.end && b.start < a.end; only active bookings clash.
    return db.prepare(
      `SELECT id, start_utc, end_utc FROM bookings
       WHERE item_id = ? AND status IN ${ACTIVE} AND start_utc < ? AND ? < end_utc
       ORDER BY start_utc LIMIT 1`
    ).get(itemId, endUtc, startUtc);
  }

  return {
    db,

    // req-001, edge-003
    addItem({ name, category, assetTag }, pin) {
      checkPin(pin);
      const n = required(name, 'name');
      const c = required(category, 'category');
      const tag = required(assetTag, 'asset tag');
      return tx(() => {
        const key = tag.toLowerCase();
        const dup = db.prepare('SELECT id, asset_tag FROM items WHERE asset_tag_key = ?').get(key);
        if (dup) throw new RuleError('duplicate_asset_tag', `Asset tag ${dup.asset_tag} is already used by another item.`, { itemId: dup.id });
        const { lastInsertRowid } = db.prepare('INSERT INTO items (name, category, asset_tag, asset_tag_key) VALUES (?, ?, ?, ?)').run(n, c, tag, key);
        logEvent(Number(lastInsertRowid), null, 'assistant', 'added item');
        return getItem(lastInsertRowid);
      });
    },

    listItems() {
      return db.prepare('SELECT id, name, category, asset_tag FROM items ORDER BY name COLLATE NOCASE, id').all();
    },

    getItem,
    getBooking,

    // edge-004
    deleteItem(id, pin, { confirm = false } = {}) {
      checkPin(pin);
      const item = getItem(id);
      const out = db.prepare("SELECT id FROM bookings WHERE item_id = ? AND status = 'picked_up' LIMIT 1").get(item.id);
      if (out) throw new RuleError('item_checked_out', `${item.name} is picked up and not returned, so it cannot be deleted.`);
      if (!confirm) throw new RuleError('confirm_required', `Delete ${item.name} and its booking history? Confirm to go ahead.`, { itemId: item.id });
      db.prepare('DELETE FROM items WHERE id = ?').run(item.id);
      return item;
    },

    // req-002, edge-001, edge-002
    createBooking({ itemId, studentId, start, end }) {
      const sid = required(studentId, 'student ID');
      const { startUtc, endUtc } = slot(start, end);
      return tx(() => {
        const item = getItem(itemId);
        const clash = clashFor(item.id, startUtc, endUtc);
        if (clash) {
          throw new RuleError('slot_clash', `${item.name} is already booked from ${clash.start_utc} to ${clash.end_utc}.`, {
            start: clash.start_utc,
            end: clash.end_utc,
          });
        }
        const { lastInsertRowid } = db.prepare(
          "INSERT INTO bookings (item_id, student_id, start_utc, end_utc, status) VALUES (?, ?, ?, ?, 'booked')"
        ).run(item.id, sid, startUtc, endUtc);
        logEvent(item.id, Number(lastInsertRowid), sid, `booked ${startUtc} to ${endUtc}`);
        return getBooking(lastInsertRowid);
      });
    },

    // req-003
    availability({ start, end }) {
      const { startUtc, endUtc } = slot(start, end);
      return this.listItems().map((item) => {
        const clash = clashFor(item.id, startUtc, endUtc);
        return { ...item, free: !clash, clash: clash ?? null };
      });
    },

    // req-004, edge-006
    pickUp(bookingId, pin) {
      checkPin(pin);
      return tx(() => {
        const b = getBooking(bookingId);
        if (b.status !== 'booked') throw new RuleError('bad_state', `This booking is ${b.status.replace('_', ' ')}, so it cannot be picked up.`);
        db.prepare("UPDATE bookings SET status = 'picked_up' WHERE id = ?").run(b.id);
        logEvent(b.item_id, b.id, 'assistant', 'marked picked up');
        return getBooking(b.id);
      });
    },

    returnItem(bookingId, pin) {
      checkPin(pin);
      return tx(() => {
        const b = getBooking(bookingId);
        if (b.status !== 'picked_up') throw new RuleError('bad_state', `This booking is ${b.status.replace('_', ' ')}, so it cannot be returned.`);
        db.prepare("UPDATE bookings SET status = 'returned' WHERE id = ?").run(b.id);
        logEvent(b.item_id, b.id, 'assistant', 'marked returned');
        return getBooking(b.id);
      });
    },

    // req-006, edge-007
    cancel(bookingId, studentId) {
      const sid = required(studentId, 'student ID');
      return tx(() => {
        const b = getBooking(bookingId);
        if (b.student_id !== sid) throw new RuleError('not_owner', 'Only the student who made a booking can cancel it.');
        if (b.status !== 'booked' || nowIso() >= b.start_utc) {
          throw new RuleError('already_started', 'This booking has already started or ended, so it cannot be cancelled.');
        }
        db.prepare("UPDATE bookings SET status = 'cancelled' WHERE id = ?").run(b.id);
        logEvent(b.item_id, b.id, sid, 'cancelled');
        return getBooking(b.id);
      });
    },

    // req-005
    overdue() {
      return db.prepare(
        `SELECT b.id, b.student_id, b.start_utc, b.end_utc, i.id AS item_id, i.name AS item_name, i.asset_tag
         FROM bookings b JOIN items i ON i.id = b.item_id
         WHERE b.status = 'picked_up' AND b.end_utc < ?
         ORDER BY b.end_utc`
      ).all(nowIso());
    },

    // req-007
    history(itemId) {
      const item = getItem(itemId);
      const events = db.prepare(
        'SELECT id, booking_id, actor, action, at_utc FROM events WHERE item_id = ? ORDER BY at_utc DESC, id DESC'
      ).all(item.id);
      const bookings = db.prepare(
        'SELECT id, student_id, start_utc, end_utc, status FROM bookings WHERE item_id = ? ORDER BY start_utc DESC, id DESC'
      ).all(item.id);
      return { item, events, bookings };
    },

    close() {
      db.close();
    },
  };
}
