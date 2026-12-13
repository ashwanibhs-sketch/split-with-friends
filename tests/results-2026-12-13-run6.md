# Test results, 13 December 2026, run 6 (new design and accounts)

Visible Edge window, real clicks and typing, two separate browser profiles (removed afterwards). Screenshots: tests/screenshots/ (names containing "run6").

- PASS 1. Sign-up refuses missing details and under-18s
- PASS 2. Sign up
- PASS 3. Goa: Meera pays Asha ₹1,200, Ravi pays Asha ₹600 (*)
- PASS 4. Wrong amount refused; change and delete an expense (*)
- PASS 5. Home shows what you are owed
- PASS 6. Profile, log out, wrong password, log in
- PASS 7. Friend opens invite link, signs up, claims a name; sees no private details
- PASS 8. Friend adds an expense
- PASS 9. First person sees it
- PASS 10. No internet shows a message

(*) The script reported "3 payments, expected 2" for checks 3 and 4 because it counted the heading "Who pays whom". The screenshot shows exactly two payments.

## Access rules (tried directly, without the app)
Under-18 sign-up refused by the database. A logged-in outsider sees only a group's name and unclaimed names, and cannot add to it. Each person can read only their own details and cannot change anyone's. Logged-out requests are refused.
