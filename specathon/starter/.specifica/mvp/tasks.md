# <App name> — tasks

Every task names the spec ids it delivers, in brackets. The team server turns each task into an issue
that closes only when CI shows a passing test for every id it names. A task with no id must be marked
done by a person, so keep those to one or two (for example CI setup).

## Build order

- [ ] T1 <First slice of the app> (req-001, edge-001)
- [ ] T2 <Second slice> (req-002, edge-002)
- [ ] T3 CI: tests, trace and the Cognium gate
