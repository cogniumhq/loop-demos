# LabLoan — spec

A booking app for a college lab's shared equipment (oscilloscopes, Arduino kits, cameras): students book an item for a time slot, lab assistants hand it out and take it back.

## Requirements

<!--block:req {"id":"req-001","status":"pending"}-->
- [ ] A lab assistant adds an item with a name, a category and an asset tag.

<!--block:req {"id":"req-002","status":"pending"}-->
- [ ] A student books an item for a start and end time, giving their student ID.

<!--block:req {"id":"req-003","status":"pending"}-->
- [ ] A student sees which items are free for a chosen start and end time.

<!--block:req {"id":"req-004","status":"pending"}-->
- [ ] A lab assistant marks a booking as picked up, and later as returned.

<!--block:req {"id":"req-005","status":"pending"}-->
- [ ] The home page lists overdue bookings: picked up and not returned after their end time.

<!--block:req {"id":"req-006","status":"pending"}-->
- [ ] A student cancels their own booking before it starts.

<!--block:req {"id":"req-007","status":"pending"}-->
- [ ] An item's page shows its booking history, newest first, with who changed what and when.

## Edge Cases

<!--block:edge {"id":"edge-001"}-->
- A booking that overlaps another booking of the same item → refused, naming the slot it clashes with.

<!--block:edge {"id":"edge-002"}-->
- A booking whose end is not after its start, or longer than MAX_BOOKING_DAYS → refused.

<!--block:edge {"id":"edge-003"}-->
- A second item with the same asset tag (any letter case) → refused.

<!--block:edge {"id":"edge-004"}-->
- Deleting an item that is picked up and not returned → refused; deleting any other item asks first.

<!--block:edge {"id":"edge-005"}-->
- A name or note containing HTML or script → saved as typed and shown as plain text.

<!--block:edge {"id":"edge-006"}-->
- An assistant action without the right ASSISTANT_PIN → refused, and nothing changes.

<!--block:edge {"id":"edge-007"}-->
- A student cancelling someone else's booking, or one that has started → refused.

<!--block:edge {"id":"edge-008"}-->
- A time typed in a form without a time zone → read as the lab's time zone (LAB_TZ), not the server's.
