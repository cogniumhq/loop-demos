# Principles — warehouse-jobs

A Databricks-style batch purge used to walk one change through the Cognium loop.

- Trigger parameters are untrusted until bound.
- Destructive warehouse statements take bound parameters, never interpolation.
- Every change carries its requirement id (R-...) in the commit message.
- A fix is done only when the engine re-check shows the finding gone.
