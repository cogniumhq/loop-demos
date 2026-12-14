# LabLoan — design

## Data

```mermaid
erDiagram
  ITEM ||--o{ BOOKING : has
  BOOKING ||--o{ EVENT : logs
  ITEM {
    int id
    string name
    string category
    string asset_tag "unique, compared without case"
  }
  BOOKING {
    int id
    int item_id
    string student_id
    string start_utc
    string end_utc
    string status "booked | picked_up | returned | cancelled"
  }
  EVENT {
    int id
    int booking_id
    string actor "student id or 'assistant'"
    string action
    string at_utc
  }
```

## Booking flow

```mermaid
flowchart LR
  Booked --> PickedUp[Picked up]
  Booked --> Cancelled
  PickedUp --> Returned
```

## Key Decisions

- D1. One Node process, Express for HTTP, server-rendered HTML; no front-end build step, so any student laptop runs it.
- D2. SQLite through node:sqlite; one file, no server to install.
- D3. Two slots overlap when `a.start < b.end && b.start < a.end`; cancelled and returned bookings never clash.
- D4. Assistant actions need the PIN from ASSISTANT_PIN, sent in a form field; compared in constant time.
- D5. All output goes through one escape helper; SQL only through prepared statements.
- D6. The domain logic lives in `src/core.js` with no HTTP, so tests call it directly; `src/app.js` is a thin web layer.
