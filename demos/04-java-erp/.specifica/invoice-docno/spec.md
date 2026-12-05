# Invoice lookup binds its document number (R-ERP-01)

## Requirements

- [ ] R-ERP-01: the document number reaches the C_Invoice query as a bound parameter, never string-interpolated.
- [ ] R-ERP-02: a blank document number returns empty without querying.

## Edge Cases

- `documentNo` contains a quote (`INV'O-1`) → matched literally, no SQL break-out.
- `documentNo` blank → empty result, no query executed.
