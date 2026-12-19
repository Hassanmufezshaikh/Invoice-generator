# Verifying a change

There are no tests. A change is **verified** when the affected path has been run against the live app and gave the expected response or screen.

## 1. Start

```bash
npm run dev          # repo root: backend :4000 + frontend :5173
```

Wait for both `DB CONNECTED` (backend; it exits if MongoDB is unreachable) and Next's `Ready`.

## 2. Backend smoke test (Git Bash)

```bash
API=http://localhost:4000
EMAIL="dev$(date +%s)@example.test"
JAR=$(mktemp)                        # cookie jar: the session is an httpOnly cookie
CSRF="X-Requested-With: XMLHttpRequest"   # required on every POST/PUT/PATCH/DELETE

curl -s -i -c $JAR -X POST $API/api/auth/register -H "$CSRF" -H "Content-Type: application/json" \
  -d "{\"name\":\"Dev\",\"email\":\"$EMAIL\",\"password\":\"password123\"}" | grep -i set-cookie

curl -s -b $JAR $API/api/auth/me
curl -s -b $JAR -X POST $API/api/invoices -H "$CSRF" -H "Content-Type: application/json" \
  -d '{"client":{"name":"Acme"},"items":[{"description":"Consulting","qty":2,"unitPrice":100}],"taxPercent":10}'
curl -s -b $JAR "$API/api/invoices"
curl -s -o /dev/null -w "%{http_code}\n" -b $JAR $API/api/businessProfile/me   # 204 = no profile yet

# CSRF: both must be 403
curl -s -o /dev/null -w "%{http_code}\n" -b $JAR -X POST $API/api/invoices -H "Content-Type: application/json" -d '{}'
curl -s -o /dev/null -w "%{http_code}\n" -b $JAR -X POST $API/api/invoices -H "$CSRF" -H "Origin: http://evil.example" -d '{}'

curl -s -b $JAR -c $JAR -X POST $API/api/auth/logout -H "$CSRF"
curl -s -b $JAR $API/api/auth/me     # 401 after logout
```

Expected: register sets `token=...; HttpOnly; SameSite=Strict` and returns no token in the body; the created invoice has `subtotal: 200, tax: 20, total: 220` and an auto-generated `invoiceNumber`; the two CSRF probes return 403; `/me` is 401 after logout.

### Get paid endpoints

Same `$JAR` / `$CSRF`; `$ID` is an invoice of that user, `$ID2` a second one, `$OTHER_JAR` another account.

```bash
curl -s -o /dev/null -w "%{http_code}\n" -b $JAR -X POST $API/api/invoices/$ID/reminders -H "$CSRF" -H "Content-Type: application/json" -d '{"stage":"friendly","channel":"whatsapp"}'   # 200
curl -s -o /dev/null -w "%{http_code}\n" -b $JAR -X POST $API/api/invoices/$ID/reminders -H "$CSRF" -H "Content-Type: application/json" -d '{"stage":"spam","channel":"whatsapp"}'       # 400
curl -s -o /dev/null -w "%{http_code}\n" -b $OTHER_JAR -X POST $API/api/invoices/$ID/reminders -H "$CSRF" -H "Content-Type: application/json" -d '{"stage":"firm","channel":"email"}'  # 404
curl -s -b $JAR -X POST $API/api/recovery/start -H "$CSRF" -H "Content-Type: application/json" -d "{\"invoiceId\":\"$ID\"}"    # 200, freeLeft 0
curl -s -b $JAR -X POST $API/api/recovery/start -H "$CSRF" -H "Content-Type: application/json" -d "{\"invoiceId\":\"$ID2\"}"   # 402 needsUpgrade
curl -s -X POST $API/api/waitlist -H "$CSRF" -H "Content-Type: application/json" -d '{"email":"a@example.test","feature":"pro"}'   # 200; repeat → 200; 6th call in an hour → 429
```

### Modules and paperwork

Start the backend with `ADMIN_EMAILS=<a test account>` (and optionally `PRO_EMAILS`). Then:

- `GET /api/modules` → defaults `{getPaid: true, paperwork: false}`; `/api/paperwork/quotes` → 404 while off.
- `PUT /api/admin/modules` as a non-admin → 404; bad body → 400; as admin `{"paperwork":true}` → 200.
- Create a quote (totals come from the server, client `total`/`status: converted` ignored), convert it (draft invoice with the same total and `brandColor`; a second convert returns the same number), another user → 404.
- Free account: a 3rd employee → 402; batch slips → 402. Pro: batch creates one slip per employee, a repeat creates 0. A second slip for the same employee and month → 409.
- Switch `paperwork` off again → 404, on again → the data is still there. **Put the switches back** when you're done: they live in the shared database.

The waitlist limit is in memory: restart the backend to reset it before testing the waitlist in the browser.

## 3. Frontend

- `cd frontend && npm run lint` passes with no errors.
- `cd frontend && npm run build` succeeds when you changed routing, layouts or `next.config.js`.
- Dynamic routes such as `/app/invoices/[id]` can return 500 under `next dev` on Windows. If they do, check on a production build instead: `npx next build && npx next start -p 5180`, with the backend started as `PORT=4100 CORS_ORIGIN=http://localhost:5180 node server.js` and the build made with `NEXT_PUBLIC_API_BASE=http://localhost:4100` if :4000 is taken.
- In the browser at http://localhost:5173, sign up, then use the page you changed. For auth changes also check: reload keeps you signed in, `localStorage` has no `token`, `document.cookie` is empty (the cookie is httpOnly), and Logout followed by a reload sends you to `/login`. If Claude in Chrome is available, drive it there and check the console for errors.

## 4. Report

Say which of the steps above you ran and what they returned. If MongoDB or a Gemini key wasn't available, say so instead of claiming the change works.
