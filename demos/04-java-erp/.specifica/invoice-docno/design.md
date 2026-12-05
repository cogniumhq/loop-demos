# Design — invoice lookup binds its document number

## Key Decisions

1. `PreparedStatement` with a `?` placeholder: the iDempiere `DB` layer offers the same, but the placeholder is what the analysis — and the reviewer — can verify locally.
2. Blank check first: one guard owns the no-query contract.

## Components

- `src/InvoiceLookup.java` — `grandTotalOf(documentNo)`.
