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

## 3. Frontend

- `cd frontend && npm run lint` passes with no errors.
- `cd frontend && npm run build` succeeds when you changed routing, layouts or `next.config.js`.
- In the browser at http://localhost:5173, sign up, then use the page you changed. For auth changes also check: reload keeps you signed in, `localStorage` has no `token`, `document.cookie` is empty (the cookie is httpOnly), and Logout followed by a reload sends you to `/login`. If Claude in Chrome is available, drive it there and check the console for errors.

## 4. Report

Say which of the steps above you ran and what they returned. If MongoDB or a Gemini key wasn't available, say so instead of claiming the change works.
