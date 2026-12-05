# Purge binds its batch id (R-DATA-01)

## Requirements

- [ ] R-DATA-01: the batch id reaches the warehouse DELETE as a bound parameter (`%s`), never string-interpolated.
- [ ] R-DATA-02: a missing batch id refuses the run before any statement executes.

## Edge Cases

- `batch_id` is `1' OR '1'='1` → matched literally or refused, never executed.
- `batch_id` missing → error, nothing deleted.
