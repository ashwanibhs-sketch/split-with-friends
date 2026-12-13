# Who I am
I'm a product manager learning to build small web apps with AI. I'm not a developer: semi-technical, so lean non-technical.

# How to work with me
- Explain everything in plain English. Avoid jargon; if a technical term is unavoidable, explain it in one short line.
- Ask me about the product and its users (what should happen, for whom), not about technology.
- Make sensible technical choices yourself, and tell me in one line what you chose and why.
- Keep answers short.

# Project: Split with friends
A phone-friendly web app for a group trip: add friends and shared expenses, see balances and who pays whom. Sign-up (18+) with email and password; friends see only names. Live at https://split-with-friends-henna.vercel.app (Vercel republishes on each GitHub save).
## Folders
- index.html: the front door, the page you open (top level, with CLAUDE.md and README.md)
- css/: how it looks
- js/: how it works
- docs/: PRD.md and other product documents
- design/: screen designs
- tests/: test results

## Rules
- Keep it simple: plain HTML, CSS and JavaScript files that open in a browser, nothing extra to install.
- Never put passwords or secret keys in any file.
- Safe in the page: the Supabase address and "publishable" key: tables are locked, and requests need a login and group membership. Never the "secret" or "service_role" key: it opens everything.
- Amounts are whole rupees, no paise.
