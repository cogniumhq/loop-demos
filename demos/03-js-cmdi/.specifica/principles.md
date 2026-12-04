# Principles — thumbor-local

A tiny file-conversion service used to walk one change through the Cognium loop.

- Request input is untrusted until it crosses a recognized boundary (argument vector, allow-list, encoder).
- Every change carries its requirement id (R-...) in the commit message.
- A fix is done only when the engine re-check shows the finding gone.
