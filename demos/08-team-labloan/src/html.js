// Design D5: every value shown to a user goes through escapeHtml().
const MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
export const escapeHtml = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => MAP[c]);

export function when(isoUtc, timeZone = 'UTC') {
  return new Intl.DateTimeFormat('en-GB', { timeZone, dateStyle: 'medium', timeStyle: 'short' }).format(new Date(isoUtc));
}

// edge-008: a form's datetime-local value ("2026-12-20T10:00") has no zone; read it as the lab's zone.
// Values that already carry a zone (Z or +hh:mm) are left as they are.
export function labTimeToUtc(value, timeZone = 'UTC') {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(String(value ?? '').trim());
  if (!m) return value;
  const [y, mo, d, h, mi, s] = m.slice(1).map((x) => Number(x ?? 0));
  const wall = Date.UTC(y, mo - 1, d, h, mi, s);
  const offsetAt = (t) => {
    const p = Object.fromEntries(
      new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
        .formatToParts(new Date(t)).filter((x) => x.type !== 'literal').map((x) => [x.type, Number(x.value)]),
    );
    return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - t;
  };
  let utc = wall - offsetAt(wall);
  utc = wall - offsetAt(utc); // second pass settles DST edges
  return new Date(utc).toISOString();
}

export function page(title, body) {
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapeHtml(title)} · LabLoan</title>
<style>
  body{font:16px/1.45 system-ui,sans-serif;margin:0;padding:1rem;max-width:44rem;margin-inline:auto;color:#1b1b1b}
  h1{font-size:1.4rem} h2{font-size:1.1rem;margin-top:1.6rem}
  form{display:grid;gap:.5rem;margin:.5rem 0 1rem} input,select,button{font:inherit;padding:.5rem}
  button{cursor:pointer} table{width:100%;border-collapse:collapse} td,th{padding:.35rem;border-bottom:1px solid #ddd;text-align:left}
  .error{background:#fde8e8;border:1px solid #f5b5b5;padding:.6rem} .ok{background:#e8f6ee;border:1px solid #a8dcbc;padding:.6rem}
  .row{display:flex;gap:.5rem;flex-wrap:wrap} .row>*{flex:1 1 9rem}
</style></head>
<body><p><a href="/">LabLoan</a></p>${body}</body></html>`;
}
