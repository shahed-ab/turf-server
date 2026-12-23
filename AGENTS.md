# Rules
- When I say "next", follow steps.md.
- Use TypeScript (.ts and .tsx). Keep types simple. No "any".
- Read only the files needed for the current task. Do not scan the whole repo.
- Do only the task asked. No extra features, packages, tests or refactors.
- Do not open the browser, take screenshots or run dev servers. I test myself.
- Edit only the changed lines. Do not rewrite whole files.
- Follow docs/PRD.md and DESIGN.md. Read only the section you need.
- Mock data must use the same field names as prisma/schema.prisma.
- Components get data only through functions in lib/api, never by importing mock files.
- Never run git commit or git push. End with one commit message.
- Reply in at most 5 lines: files changed, how to test, commit message.
- Save tokens: this is the top priority. No long explanations, plans or summaries.
- Never run git add, git commit or git push yourself. I run them.
- Reply briefly: files changed and how to test (max 3 lines). Then end with exactly this block, using a real commit message:
```powershell
git add .
git commit -m "feat: short description"
git push
```

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
