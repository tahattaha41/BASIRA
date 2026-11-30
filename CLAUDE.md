# BASIRA — Canonical Project Instructions

## Project identity
BASIRA | بصيرة is a standalone Arabic-first knowledge and interactive games experience. The intended concept is **Think. Discover. Play.** Do not confuse this repository with BAYAN, Smart Choice, or any other project.

## Rebuild directive
The repository has been cleared for a fresh rebuild. Start with requirements, architecture, and UX planning, then implement a coherent product. Do not resurrect old files or copy previous implementations unless the owner explicitly asks.

## Known failures to prevent
- Project/repository contamination: never mix files, branding, code, or requirements from BAYAN, Smart Choice, or other projects.
- Design promises without implementation: deliver working UI, code, interactions and separate playable game experiences—not mockups or superficial cards.
- Games must not all be clones of one template. Each game should have its own visual identity, mechanics, responsive layout, and meaningful interactions.
- Games must open as dedicated experiences, not merely expand inside the home page.
- Avoid placeholder buttons, fake scores, inert controls, empty pages, or claimed features that aren't implemented.
- Avoid weak/basic design and static layouts. Aim for polished, animated, character-driven interactions, optional sounds (with user control), mobile-first accessibility, and meaningful feedback.
- Don't blindly trust CI as proof of live-site deployment or that the Blogger template was updated. Verify the actual target and deployment evidence separately.
- Keep Blogger integration and portability in mind; Blogger is the initial platform, not a reason to tightly couple the whole application.
- Optional accounts; guest-first experience. Free-first and no paid services or subscriptions unless owner explicitly approves.
- Arabic/English toggle and proper RTL/LTR handling.
- Do not focus on admin/auth before the core public experience unless explicitly prioritized.
- Avoid repeated failed attempts, unverified claims, and analysis without actionable deliverables. Clearly distinguish implemented, tested, untested, and blocked.
- Don't add analytics, secrets, external services, or credentials without approval and secure handling.

## Workflow and safety
1. Read docs/RESET_CONTEXT.md first and maintain it as the durable record of mistakes, decisions, and lessons.
2. Work only in this repository and confirm repository/branch before actions.
3. Build incrementally with separate game modules/pages, shared systems only where appropriate, and tests.
4. Use one focused branch/PR for a requested task; do not merge, publish, or deploy unless explicitly requested.
5. No destructive operations outside this repository. Do not delete user data or secrets.
6. Never claim a site is live or a task tested unless you have direct evidence.
7. Before work, outline acceptance criteria and inspect relevant files. After work, report exact changes, tests and gaps.
8. Never fabricate assets, sources, scores, or test results.

## Product direction
High-quality whole-site experience; distinct standalone game designs, engaging movement/animation and character feedback; optional sound settings; mobile-first; Arabic and English; guest play; clear accessibility and performance. Build a real functioning product, not a list of ideas.