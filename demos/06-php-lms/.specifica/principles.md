# Principles — shop-orders

A Moodle-style local plugin used to walk one change through the Cognium loop.

- DML takes placeholders, never interpolation.
- Every change carries its requirement id (R-...) in the commit message.
- A fix is done only when the check shows the pattern gone.
