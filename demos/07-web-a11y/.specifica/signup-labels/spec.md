# Signup email has a label (R-A11Y-01)

## Requirements

- [ ] R-A11Y-01: the email input has a programmatically associated `<label>` so assistive technology announces its purpose.
- [ ] R-A11Y-02: the label text names the expected input ("Email address").

## Edge Cases

- Placeholder text alone → not a label; the check still fails.
- Label present but unassociated (`for` missing) → the check still fails.
