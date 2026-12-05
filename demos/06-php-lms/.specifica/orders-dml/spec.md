# Order lookup uses DML placeholders (R-LMS-01)

## Requirements

- [ ] R-LMS-01: `$customer` reaches `get_records_sql` as a bound `?` parameter with a params array, never `.`-concatenated.
- [ ] R-LMS-02: an empty customer returns no rows without querying.

## Edge Cases

- `$customer` contains a quote (`O'Brien`) → matched literally, no SQL break-out.
- `$customer` empty → empty result, no query executed.
