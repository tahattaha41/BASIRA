# BASIRA — Reset Context & Lessons (Canonical)

## Reset
This repository's prior contents were cleared due to repeated cross-project contamination and failed implementations. This document and CLAUDE.md are intentionally retained as the source of truth. Git history remains available.

## Identity / scope
- Name: BASIRA | بصيرة
- Concept: free knowledge and engaging skill/knowledge games.
- Tagline direction: **Think. Discover. Play.**
- Standalone project; not BAYAN and not Smart Choice.
- Blogger is the first platform, with a portable architecture in mind.
- Arabic/English; RTL/LTR.
- Guest-first, optional accounts.
- Free-first: no paid APIs, services, subscriptions, or upgrades without explicit owner approval.

## Lessons from previous attempts (must not repeat)
1. **Repository contamination:** unrelated projects, names, and code were mixed. Confirm repository identity and project scope before every workflow; never cross-import.
2. **Design was not delivered:** user asked for genuinely redesigned games, motion, characters, separate game pages, and working gameplay. Instructions and promises alone are not deliverables.
3. **Games felt boring and generic:** game-specific mechanics, visual language, animations, levels, feedback and responsive controls are required. Avoid a uniform list/card UI that merely labels games.
4. **Separate game experiences:** each game should have its own dedicated route/page or equivalent standalone view and must actually load and play.
5. **False completion signals:** CI passing, a commit, a preview, or a generated template is not evidence the live Blogger site changed. Verify each layer separately and report evidence.
6. **Blogger/template integration failures:** repository code may not be the template served by the live blog. Verify template application and actual site behavior, not just repository output.
7. **Unfinished/inert UI:** no dummy buttons, dead links, placeholder interactions, fake stats, or empty feature screens. Implement or clearly mark blocked.
8. **Prioritize public core experience:** do not over-invest in admin/login before home, game UX, and playable mechanics are sound.
9. **User communication:** concise, actionable status; state what was changed, what was tested, what wasn't, and the precise blocker. No repeated cycles or unsupported claims.
10. **Mobile experience:** responsive touch-first controls and clear typography; animations must respect reduced-motion and sound must be optional/mutable.
11. **Scope discipline:** avoid adding unrelated features or projects. Keep architecture modular, game modules independent, shared systems reusable, and tests meaningful.
12. **Approval boundaries:** no merge, live publish/deploy, paid service, or destructive action outside this repository without explicit approval.

## Build expectations
- Plan and acceptance criteria first, but move quickly into code.
- Create distinct, polished games rather than prototypes presented as finished.
- Include character/mascot behavior and meaningful animated feedback where it enhances gameplay.
- Each game: start, instructions, playable interaction, state/score/progression as appropriate, end/retry, responsive behavior, accessibility and tests.
- Provide a whole-site design system with cohesive brand and purposeful variation between games.
- Ensure no old project artifacts remain in the rebuilt product.
- Keep this file updated as new decisions, bugs, and lessons are confirmed.

## Initial state after reset
- Source code and prior assets intentionally removed from current main tree.
- This reset does not erase git history.
- No new implementation or deployment has been performed yet.
- Next step: design and implement a clean, standalone BASIRA architecture and product incrementally, with evidence-based checks.