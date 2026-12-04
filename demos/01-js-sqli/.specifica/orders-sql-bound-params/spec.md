# Orders SQL input handling (R-SQL-01)

## Requirements

- [ ] R-SQL-01: customer input reaches the SQL query as a bound parameter, never string-interpolated.
- [ ] R-SQL-02: the orders lookup returns 400 on a missing `customer` parameter instead of querying.

## Edge Cases

- `customer` contains a quote (`O'Brien`) → returned literally, no SQL break-out.
- `customer` missing → 400, no query executed.
