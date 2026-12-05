# Design — purge binds its batch id

## Key Decisions

1. `%s` placeholder with a parameter tuple: psycopg2 binds server-side; quoting rules cannot drift.
2. Presence check first: one guard owns the refuse-before-delete contract.

## Components

- `src/purge.py` — `purge_batch(request)`.
