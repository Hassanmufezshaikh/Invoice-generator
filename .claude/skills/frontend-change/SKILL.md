---
name: frontend-change
description: Frontend work in this repo's Next.js 16 app (frontend/). Use when adding or changing a page, route, component, styling/Tailwind, auth UI, or fixing a UI bug. For a field that must also be stored by the API, use invoice-data-change.
---

# Frontend change

Reference: [docs/frontend.md](../../../docs/frontend.md) (routes → components, repeated patterns, styling).

1. **Check Next.js 16.** Before using any Next API (routing, layouts, `next/navigation`, metadata, config), read its guide in `frontend/node_modules/next/dist/docs/`. If `node_modules` is missing, run `npm run install:all` first. Done when the API you use matches the installed docs.
2. **Locate.** Map the route to its component with the table in docs/frontend.md. Route files in `app/` stay thin; the work goes in `components/`.
3. **Match the sibling component.** Use `"use client"`, the local `API_BASE` + `obtainToken` + `apiFetch` (from `@/lib/apiFetch`, never bare `fetch`) pattern, `resolveImageUrl` for every image URL, `setNavState` / `getNavState` with a server-fetch fallback for passing data between pages, and class strings added to the component's object in `assets/dummyStyles.js`. A new `/app/*` page also gets a nav entry in `components/AppShell.jsx`.
4. **Verify.** Run `npm run lint` in `frontend/` (and `npm run build` if you touched routing, layouts or config). Then load the page in the running app, signed in, per [docs/verification.md](../../../docs/verification.md). Done when lint is clean and the page renders and behaves correctly with no console errors.
