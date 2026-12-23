# Steps

## How to use (agent)
- When the user says "next", do only the first unchecked step. Read no other steps in detail.
- After finishing, mark it [x] in this file.
- Before the git block, write: "Next: step N, <title>. Test, commit, then start a new chat and send: next"
- Never start the next step on your own.

## Phase 1: frontend with mock data (turf-client)
- [x] 1. Design tokens and fonts. `chore: set up next app and design tokens`
- [x] 2. Navbar, footer, shared UI states. `feat: add navbar, footer and shared UI states`
- [x] 3. Mock data and data functions in lib/api. `feat: add mock data and data functions`
- [x] 4. Home page. `feat: add home page`
- [x] 5. Turf listing: search, filter, sort, pagination. `feat: add turf listing page`
- [x] 6. Turf details, slot picker, reviews. `feat: add turf details and slot picker`
- [x] 7. Login and register with validation. `feat: add login and register pages`
- [x] 8. Payment result page. `feat: add payment result page`
- [x] 9. Dashboard layout with menu per role. `feat: add dashboard layout`
- [x] 10. Player overview and bookings. `feat: add player pages`
- [x] 11. Owner overview and my turfs. `feat: add owner overview and turfs`
- [x] 12. Add and edit turf form. `feat: add turf form pages`
- [x] 13. Booking requests. `feat: add booking requests page`
- [x] 14. Admin overview, users, payments. `feat: add admin pages`

## Phase 2: backend in TypeScript (turf-server)
- [ ] 15. Express, TypeScript, Prisma schema, unique booking index. `chore: set up express and prisma`
- [ ] 16. Register, login, logout, me, JWT and role middleware. `feat: add auth and role middleware`
- [ ] 17. USER TASK: deploy server and client. Agent only lists the settings needed.
- [ ] 18. Google login. `feat: add google login`
- [ ] 19. Turf CRUD and listing query. `feat: add turf CRUD and listing query`
- [ ] 20. Booking rules and slots. `feat: add booking rules and slots`
- [ ] 21. SSLCommerz payment with server validation. `feat: add sslcommerz payment`
- [ ] 22. Reviews API. `feat: add reviews`
- [ ] 23. Stats and admin APIs. `feat: add stats and admin APIs`
- [ ] 24. Seed data and demo accounts. `chore: add seed data`

## Phase 3: integration and release
- [ ] 25. Connect auth and protect routes. `feat: connect auth and protect routes`
- [ ] 26. Connect turfs and reviews. `feat: connect turfs and reviews`
- [ ] 27. Connect bookings and payment. `feat: connect bookings and payment`
- [ ] 28. Connect dashboards and admin. `feat: connect dashboards`
- [ ] 29. Responsive and error states. `fix: responsive and error states`
- [ ] 30. README as listed in docs/PRD.md. `docs: add README`
- [ ] 31. USER TASK: test the live site (three roles, payment, double booking, blocked user, route reload).