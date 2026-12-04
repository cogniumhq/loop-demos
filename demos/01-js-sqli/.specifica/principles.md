# Principles — loop-demo

A tiny orders service used to walk one change through the Cognium loop.

- Customer input is untrusted until it crosses a recognized boundary (bound parameter, allow-list, encoder).
- Every change carries its requirement id (R-...) in the commit message.
- A fix is done only when the engine re-check shows the finding gone.
