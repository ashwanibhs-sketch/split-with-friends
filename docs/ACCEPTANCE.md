# Acceptance checks

The app is ready only if all of these pass. Amounts are in rupees.

1. **New group.** When I create a group and add nothing, I should see myself as its only friend, a total of ₹0, no payments and "No expenses yet".
2. **Goa.** When I create trip "Goa" with friends Asha, Ravi, Meera, and Asha pays 3000 for the hotel and Ravi pays 600 for dinner, both split between all three, I should see: Meera pays Asha 1200, Ravi pays Asha 600.
3. **Only some friends.** When Asha pays 900, split between Asha and Ravi only, I should see: Ravi pays Asha 450, and Meera shown as settled.
4. **Leftover rupee.** When Asha pays 100, split between all three, I should see the shares as 34, 33 and 33: Asha gets back 66, Ravi pays Asha 33, Meera pays Asha 33.
5. **Fixing a mistake.** When I change an expense from 1000 to 2000, I should see the total and payments update. When I delete it and confirm, I should see a total of ₹0.
6. **Wrong amount.** When I enter 10.50 as an amount, I should see a message asking for whole rupees, and nothing should be saved.
7. **Coming back later.** When I log out and log in again, I should see my groups and their expenses as I left them.
8. **Invite.** When a friend opens my invite link, they should be asked to sign up, then join and see the same group, but never my age, phone or email. What they add should show for me.
9. **Sign-up.** When someone enters an age under 18 or misses a detail, I should see why, and no account should be made.
