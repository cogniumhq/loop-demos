# Orders SQL input handling (R-JAVA-01)

## Requirements

- [ ] R-JAVA-01: customer input reaches the SQL query as a bound parameter (`PreparedStatement`), never string-interpolated.
- [ ] R-JAVA-02: the orders lookup returns 400 on a missing `customer` parameter instead of querying.

## Edge Cases

- `customer` contains a quote (`O'Brien`) → returned literally, no SQL break-out.
- `customer` missing → 400, no query executed.
