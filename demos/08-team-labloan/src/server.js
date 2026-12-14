// Entry point. Config keys come from .specifica/environment.md.
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { openStore } from './core.js';
import { createApp } from './app.js';

const port = Number(process.env.PORT ?? 3000);
const dbPath = process.env.DB_PATH ?? './data/labloan.db';
const maxBookingDays = Number(process.env.MAX_BOOKING_DAYS ?? 7);
const timeZone = process.env.LAB_TZ ?? 'UTC';

if (dbPath !== ':memory:') mkdirSync(dirname(dbPath), { recursive: true });
const store = openStore({ dbPath, maxBookingDays, assistantPin: process.env.ASSISTANT_PIN });
if (!process.env.ASSISTANT_PIN) console.warn('ASSISTANT_PIN is not set: assistant actions are switched off.');

createApp(store, { timeZone }).listen(port, () => console.log(`LabLoan on http://localhost:${port}`));
