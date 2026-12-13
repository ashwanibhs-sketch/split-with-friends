# How I built "Split with friends" with AI

A phone-friendly web app for splitting group trip expenses. 13 December 2026.
Live: https://split-with-friends-henna.vercel.app

## 1. AI tools used

| Tool | What it was for |
|---|---|
| Claude Code (Claude Sonnet 5.5), inside the VS Code editor | Wrote the documents and code, ran the tests, saved the work to GitHub |
| Claude's design canvas | Showed four looks for the main screen side by side |
| Claude's Supabase connector (a plug-in that lets the AI work in another service) | Set up the online database |
| My own saved skills (reusable instructions for the AI) | "ai-workflow-doc" wrote this page. "write-prd" was made from this project's PRD work, for future projects |

Helpers that are not AI: GitHub (keeps the code), Supabase (online database), Vercel (puts the app on the web), Microsoft Edge (used for testing).

## 2. The most important prompts

| What I asked (quoted) | What it produced |
|---|---|
| "I'm a product manager learning to build small web apps with AI... Explain everything in plain English." | CLAUDE.md: standing instructions the AI reads in every session |
| "Write a PRD of at most 2 pages... Then propose a step-by-step build plan. Don't write any code yet." | docs/PRD.md and a six-step plan |
| "Give me 4 clearly different visual directions for this one screen" | Quiet Ledger, Blue Sky, Night Market and Holiday Poster |
| "Build version 1 from the plan... save everything in the browser" | The first working app |
| "Write docs/ACCEPTANCE.md... test the app against every check, in the browser, clicking and typing like a real user" | Pass or fail checks, screenshots and dated results |
| "Before we touch Supabase: propose how the app's data should be stored online... Don't create anything yet." | The table and access design, agreed before anything was built |
| "Tell me the cost and wait for my yes before creating anything. Keep anything secret out of the app" | Online saving at ₹0, with the database locked down |
| "Update the design of my app, keep all functionality same... I need login screen" (with screenshots) | A new bold design, accounts, groups and invite links, shown for approval before going live |

## 3. What I changed or decided myself
- The product: shared group expenses, equal splits, rupees, must work well on a phone.
- First no login; later I changed my mind and asked for sign-up with name, age, phone and email.
- Password log-in, private details, friends must sign up to join, 18 and above only.
- A new Gen Z look from my reference screenshots, approved before going live.
- The way of working: plain English, short answers, questions about users and not technology.
- The folder structure, and plain files with nothing to install.
- Amounts are whole rupees, no paise. This changed the first PRD.
- One exact test the app had to pass: Meera pays Asha 1200, Ravi pays Asha 600.
- Plan and price first: no building before I had seen the data design and cost.
- Online, anyone with the link can change or delete an expense.
- Public code on GitHub, without secrets or my personal AI settings.
- **Not actively chosen:** the first look. I did not pick a direction then, so the AI built its recommendation, Quiet Ledger, which I later replaced.

## 4. Key trade-offs

| Chosen | Given up |
|---|---|
| Sign-up with password: a real account, private details | Friends take a little longer to join; no password reset yet |
| Anyone can fix a mistake | Anyone can also delete, with no undo |
| Plain files, no building tools | Some conveniences that larger app toolkits give |
| Built in the browser first, online later | Trips made in version 1 did not move online |
| Refresh to see others' additions | Instant live updates |
| Equal splits in whole rupees | Unequal splits and paise |
| Short "who pays whom" list (never more than the number of people minus one) | A guarantee of the fewest possible payments |
| Free plans | Supabase may pause after a quiet week |

## 5. Technical concepts, in plain words

| Concept | What it means | Where it shows up here |
|---|---|---|
| PRD | A short document saying what to build, for whom and why. | docs/PRD.md |
| MVP | The smallest version worth using. | The "MVP scope" section of the PRD |
| Design system | The agreed colours, text sizes and button styles, so screens look alike. | design/DESIGN.md, css/styles.css |
| HTML, CSS, JavaScript | The page's content, its looks and its behaviour. | index.html, css/, js/ |
| localStorage | A small notebook inside one browser, not shared with other devices. | Version 1 saved trips there; now it keeps you logged in |
| Git commit | A saved snapshot of the project with a note. | "First commit", "Save trips online" |
| GitHub repository | The online home of the project and its snapshots. | The public "split-with-friends" project |
| Database table | Like a spreadsheet tab, with fixed columns and rules. | Trips, friends, expenses and shares (docs/database.sql) |
| Database request (function) | A fixed action the database offers, such as "add a friend". | The app can use only a fixed set, after log-in |
| Public key and its rules | A key that is safe to show in the page, because the database limits what it can do. | js/store.js; the tables are locked against it |
| Secret key | A master key that opens everything and must never be in the app. | Not used in any file; the rule is in CLAUDE.md |
| Long random code | An address too hard to guess. Anyone given it can sign up and join. | The end of every invite link |
| Deployment | Putting the app on the web for others to use. | Vercel republishes after each save to GitHub |
| Acceptance test | "When I do X, I should see Y", checked before calling it done. | docs/ACCEPTANCE.md, tests/ |

## Still open
- Not yet tried on two real phones or with real friends.
- In one test run a friend was not added. The cause is unknown and it did not recur in the next two runs.
