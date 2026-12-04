# Principles — java-orders

A Spring orders controller used to walk one change through the Cognium loop.

- Request input is untrusted until it crosses a recognized boundary (bound parameter, allow-list, encoder).
- Every change carries its requirement id (R-...) in the commit message.
- A fix is done only when the engine re-check shows the finding gone.
