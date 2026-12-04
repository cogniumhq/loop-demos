# Design — orders SQL input handling

## Key Decisions

1. `PreparedStatement` with a `?` placeholder instead of escaping: escaping rules differ per driver and drift; placeholders cannot drift.
2. Null/blank check in the handler, returning 400: one place owns the contract.

## Components

- `src/OrderController.java` — `find(customer)` handler.
