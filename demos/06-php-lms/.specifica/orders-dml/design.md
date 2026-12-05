# Design — order lookup uses DML placeholders

## Key Decisions

1. `?` placeholder plus params array, the Moodle DML convention: the database binds, so quoting rules cannot drift.
2. Empty check first: one guard owns the no-query contract.

## Components

- `src/orders.php` — `local_orders_find($customer)`.
- `check.mjs` — the demo's committed lint (PHP has no engine analyser; the loop accepts any check as evidence).
