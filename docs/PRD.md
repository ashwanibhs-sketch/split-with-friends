# Split with friends: Product Requirements (PRD)

Draft, 13 December 2026

## Problem statement
On a group trip, different people pay for different things. By the end, nobody is sure who owes what. Working it out from memory, chats and screenshots is slow, error-prone and awkward among friends.

## Target users
Groups of friends or family in India, about 3 to 15 people, on a short trip, mostly using their phones. They want to settle up fairly, with a quick sign-up (18 and above).

## User personas

| | Priya, the organiser | Arjun, the friend |
|---|---|---|
| Role on the trip | Books the stay, pays the big bills, chases money | Pays for some meals and cabs |
| Wants | Everyone to settle quickly, without arguments | To add an expense in seconds and see what is owed |
| Frustration | Doing the maths alone at the end | Not trusting a total that cannot be checked |

## User journey
1. **Before the trip:** Priya creates a trip and shares the link in the group chat.
2. **Joining:** Friends open the link, sign up or log in, and join the group.
3. **During the trip:** Whoever pays adds what it was for, who paid, the amount in ₹, and who shares it.
4. **Checking:** Anyone can see each person's balance and the expenses behind it.
5. **End of trip:** The group follows the "who pays whom" list and pays each other outside the app (UPI or cash).

*Version 3 adds accounts and a new design. A "group" is the app's word for a trip.*

## Key pain points
- Expenses get forgotten if they are not noted right away.
- Not everyone joins every expense, so "divide the total by everyone" is unfair.
- Many small back-and-forth payments are a nuisance.
- People distrust a balance they cannot trace.
- Signing up or installing an app puts friends off.

## Success metrics
The app collects no usage data, so we check these by watching real people try it.

| Measure | Target |
|---|---|
| Create a trip and add 4 friends | Under 2 minutes, without help |
| Add one expense on a phone | Under 30 seconds |
| Balances match a hand calculation | 100% of test cases |
| Payments needed to settle | Never more than (number of people − 1) |
| Test users who would use it on their next trip | At least 4 out of 5 |

## MVP scope
MVP means the smallest version worth using.

**Version 1 (this browser only):** create a trip, add friends, add, change and delete expenses, see balances and the settle-up list. Data is still there after closing and reopening the browser.

**Version 2 (online):** the same app, where everyone with the link sees and edits the same trip from their own phone. This is needed before a real group can rely on it.

**Version 3 (accounts):** sign up with name, age, phone, email and password; a home screen with your groups; invite links that need an account.

**Out of scope:** password reset, email verification, payments inside the app, other currencies, unequal splits, receipt photos, installable phone app.

## Features

### Must-have
| Feature | What should happen |
|---|---|
| Sign up and log in | Name, age (18+), phone, email, password; friends see only your name |
| Create a trip | Enter a name; you are added to it and get an invite link |
| Share the link | One tap to copy it (works on any phone) |
| Add friends | Add by name; two friends cannot have the same name |
| Add an expense | What for, who paid, amount in ₹, split between whom (everyone ticked by default) |
| Equal split | Divided equally among those ticked; whole rupees only, with leftover rupees given one each so totals add up (₹100 among 3 is ₹34, ₹33, ₹33) |
| Expense list | All expenses, newest first |
| Edit or delete an expense | Fix mistakes; balances update at once; deleting asks "Are you sure?" |
| Balances | Each person shows "gets back ₹X", "owes ₹X" or "settled" |
| Settle up | A short list of "A pays B ₹X" |
| Phone friendly | Readable without zooming; large buttons; one hand use |

### Nice-to-have (later)
- Mark a payment as done
- Send the settle-up summary to WhatsApp
- Rename or remove friends and trips
- Unequal splits (by share or exact amount)
- Total trip spend and spend per person

## Assumptions
- One person can pay for others without being in the split.
- Each expense has exactly one payer.
- Everyone who joins with the link is trusted: they can add, change or delete expenses. A forwarded link lets others join.
- "Your groups" follows your account to any phone.
- The app needs internet; offline use is not planned.
- Friends settle the money themselves; the app only does the sums.
