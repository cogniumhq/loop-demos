# Principles — erp-invoices

An iDempiere-style invoice lookup used to walk one change through the Cognium loop.

- Document numbers arrive from callers and are untrusted until bound.
- Every change carries its requirement id (R-...) in the commit message.
- A fix is done only when the engine re-check shows the finding gone.
