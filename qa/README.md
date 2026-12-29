# QA scripts · v5.4.0

Start the prototype first (`npm run dev` in the project root, http://127.0.0.1:4173), then run these from the project root:

```bash
npm run qa:v5         # v5 end-to-end checks (Chrome, fresh browser context)
npm run qa:a11y       # axe-core WCAG A/AA checks for 41 v5 states
npm run qa:capture    # refresh docs/screenshots/ with the v5 views
npm run build         # TypeScript + production build
```

The scripts use the locally installed Google Chrome through `playwright-core` and launch a fresh browser context. They clear the demo's localStorage on that context before starting, so they do not affect the browser you are using for manual review. The v5 QA script also checks that no page overflows horizontally at 1440 / 1280 / 1024 / 768 / 390 px.

## What v5 QA covers

- Unauthenticated guard and account-based login: no role tabs, generated brand logo, form starts blank, CAPTCHA validated.
- Ordinary-user workspace: own application usage, own API requests, name + subsidiary in the top-right.
- Shared application hub: only approved `shared=true`, `running` apps appear; search, category, empty state and launch counting work.
- Ordinary-user upload: three-step quality-control application upload, creates `APP-009`, does not appear in the shared hub before publication.
- Role boundaries: ordinary users only see their own applications and requests and cannot enter admin routes.
- System management (RuoYi model, 13 modules): user management (search / reset / create / status switch / delete), menu tree (search / builtin protection / create, duplicate-perms validation, delete), role management (role list, menu & button permission tree save, data scope, member assignment), and the nested log management submenu (operation log / login log).
- RBAC in action: revoking a menu from the ordinary-user role removes the sidebar item and blocks the route via the guard.
- Admin approval → gateway debug `200` → audit trace deep link.
- Admin review: open the uploaded `APP-009` in 应用管理, click「审核通过并共享」, see it become `运行中` + `已共享至应用广场`, then appear as the sixth shared card at `/home`.
- Admin and ordinary-user routes stay within the viewport from desktop to mobile.

## Last verified

2026-12-29 · v5.4.0

- `npm run qa:v5`: 18 check groups passed.
- `npm run qa:a11y`: 41 states scanned; 0 axe-core WCAG A/AA violations.
- `npm run build`: passed (`tsc -b` + `vite build`), bundle warning only.
- Chrome headless on macOS; no console or page errors.
- Login checks include the redesigned reference-style page with CAPTCHA refresh and per-attempt validation.

The v5 QA inherits the v4 interaction checks and adds the RuoYi-style shell, new palette, tags view and responsive shell checks. The earlier v4 scripts and screenshots remain archived in `versions/v4.0.0/`; use the three current scripts above against v5.
