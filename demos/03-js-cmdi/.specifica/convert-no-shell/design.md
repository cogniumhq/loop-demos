# Design — convert without a shell

## Key Decisions

1. `execFile` with an argument array instead of `exec` with a string: no shell, so metacharacters are data.
2. Resolve-then-contain for the path: `path.resolve` against the workspace root and refuse anything outside it — a lexical check, no filesystem oracle needed.

## Components

- `src/convert.js` — `convert(req, res)` handler.
