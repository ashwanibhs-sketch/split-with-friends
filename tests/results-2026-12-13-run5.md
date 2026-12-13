# Acceptance results, 13 December 2026, runs 3 to 5 (online saving)

Visible Edge window, real clicks and typing, temporary browser profiles. Checks: docs/ACCEPTANCE.md.

## Run 5 (final): all passed
- PASS 1. Empty trip
- PASS 2. Goa
- PASS 3. Only some friends
- PASS 4. Leftover rupee
- PASS 5. Fixing a mistake
- PASS 6. Wrong amount
- PASS 7. Coming back later
- PASS 8. Another browser
- PASS Extra: no internet shows "Check your internet"

## Earlier runs
- Run 3: checks 2, 7 and 8 failed because the third friend was not added in "Goa". Cause unknown.
- Run 4: all passed. Run 5 followed two small fixes (half-typed name kept on refresh; whole trips can be deleted).

## Database locks (tried with the public key)
Reading or writing the tables directly was refused. One trip's code could not change or delete another trip's expense. A wrong code returned nothing.
