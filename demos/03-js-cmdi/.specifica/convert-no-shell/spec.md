# Convert without a shell (R-CMD-01)

## Requirements

- [ ] R-CMD-01: the requested file reaches the converter as an argument-vector entry, never through shell string interpolation.
- [ ] R-CMD-02: only workspace-relative paths convert — anything escaping the workspace is refused with 400.

## Edge Cases

- `file` is `a.png; rm -rf /` → refused or treated as one literal name, never executed.
- `file` is `../../etc/passwd` → 400, nothing runs.
