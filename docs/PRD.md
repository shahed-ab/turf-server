TurfBook: PRD and build plan
1. Product
Players book turfs by the hour and pay online. Owners manage turfs and approve bookings. Admins manage users and see payments. The main goal is to meet every requirement of Hiring Task 1.
Stack: Next.js (App Router) and Tailwind in turf-client; Express, Prisma 6, PostgreSQL and Zod in turf-server; SSLCommerz sandbox; Google login.
Not building: maps, chat, wallet, photo galleries, automatic refunds, dark mode.
2. Roles and pages
Role	Routes
Public	/, /turfs, /turfs/[id], /login, /register, /payment/result
Player	/player, /player/bookings
Owner	/owner, /owner/turfs, /owner/turfs/new, /owner/turfs/[id]/edit, /owner/requests
Admin	/admin, /admin/users, /admin/payments
3. Business rules
• One non-cancelled booking per turf, date and hour, enforced by a database unique index.
• Status: Pending, Paid, Approved, Completed, or Cancelled.
• An unpaid Pending booking expires after 10 minutes.
• Past slots cannot be booked. Times are Bangladesh time.
• The server sets the price and validates every payment with SSLCommerz (amount and transaction ID).
• Declining or cancelling a paid booking marks the payment Refund due.
• Users change only their own data. Owners act only on their own turfs.
• Players can review a turf after a completed booking, once per turf.
• Deleting a turf hides it. Only unpaid cancelled bookings can be deleted.
• Register as Player or Owner only. Blocked users are refused on every private API.
4. Technical decisions
• JWT is stored in an httpOnly cookie, so page scripts cannot read it. Next.js rewrites /api/* to Express, keeping the cookie on one domain.
• Google login: the client gets a Google ID token, the server verifies it and issues our JWT.
• Auth middleware reads role and blocked status from the database on each request.
• Frontend private routes redirect to /login?next=... and return after login.
• Every list has loading, empty and error states. All pages are responsive.
5. API
Area	Endpoints
Auth	POST /api/auth/register, /login, /google, /logout; GET /api/auth/me
Turfs	GET /api/turfs (search, filter, sort, page), GET /api/turfs/:id, GET /api/turfs/:id/slots, POST, PATCH, DELETE; GET /api/owner/turfs
Bookings	POST, GET, PATCH, DELETE /api/bookings; POST /api/bookings/:id/pay; PATCH /api/bookings/:id/status
Payment	POST /api/payments/success, /fail, /cancel, /ipn
Reviews	GET, POST, PATCH, DELETE /api/reviews
Stats	GET /api/stats (by role)
Admin	GET /api/admin/users, PATCH /api/admin/users/:id, GET /api/admin/payments
6. Build plan
Each line is one Antigravity task and one commit.
Phase 1: frontend with mock data (time-box to 1 day)
1.  chore: set up next app and design tokens
2.  feat: add navbar, footer and shared UI states
3.  feat: add mock data and data functions
4.  feat: add home page
5.  feat: add turf listing page
6.  feat: add turf details and slot picker
7.  feat: add login and register pages
8.  feat: add payment result page
9.  feat: add dashboard layout
10.  feat: add player pages
11.  feat: add owner overview and turfs
12.  feat: add turf form pages
13.  feat: add booking requests page
14.  feat: add admin pages
Phase 2: backend
1.  chore: set up express, prisma and schema
2.  feat: add auth and role middleware
3.  feat: add google login
4.  feat: add turf CRUD and listing query
5.  feat: add booking rules and slots
6.  feat: add sslcommerz payment
7.  feat: add reviews
8.  feat: add stats and admin APIs
9.  chore: add seed data and demo accounts
Deploy right after step 2, so cookie and hosting problems show up early.
Phase 3: integration and release
1.  feat: connect auth and protect routes
2.  feat: connect turfs and reviews
3.  feat: connect bookings and payment
4.  feat: connect dashboards
5.  fix: responsive and error states
6.  docs: add README (problem, roles, features, stack, live links, admin login, token storage, one design decision)
Final check on the live site: all three roles, a sandbox payment, double booking, a blocked user, and reloading a private route.
7. AGENTS.md (put in the root of both repos)
# Rules
- Read only the files needed for the current task. Do not scan the whole repo.
- Do only the task asked. No extra features, packages, tests or refactors.
- Do not open the browser, take screenshots or run dev servers. I test myself.
- Edit only the changed lines. Do not rewrite whole files.
- Follow docs/PRD.md and DESIGN.md. Read only the section you need.
- Mock data must use the same field names as prisma/schema.prisma.
- Components get data only through functions in lib/api, never by importing mock files.
- Never run git commit or git push. End with one commit message.
- Reply in at most 5 lines: files changed, how to test, commit message.
8. Saving tokens in Antigravity
• Start a new chat for each task, so old history is not resent.
• Save this doc as docs/PRD.md in both repos. Copy schema.prisma into turf-client/prisma/ for field names.
• Attach only the Stitch screen and files that the task needs.
• Use a lighter model for UI pages and a stronger one for auth, booking and payment.
• Paste only the relevant error lines, not the whole log.
Task prompt:
Task: Phase 1, step 5, turf listing page.
Design: attached Stitch HTML. Follow AGENTS.md.
Before each commit, read the changed code. If you cannot explain a part, ask about that part only.