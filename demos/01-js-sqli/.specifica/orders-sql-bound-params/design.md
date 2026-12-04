# Design — orders SQL input handling

## Key Decisions

1. Parameterized query (`$1` placeholder) instead of escaping: escaping rules differ per driver and drift; placeholders cannot drift.
2. Validate-then-query in the handler, not the route: one place owns the 400 contract.

## Components

- `src/orders.js` — `findOrders(req, res)` handler, querying through `pg` `Pool.query(text, params)` so the bound parameter is visible to analysis as well as to reviewers.
