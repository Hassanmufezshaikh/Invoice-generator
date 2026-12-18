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
TOKEN=$(curl -s -X POST $API/api/auth/register -H "Content-Type: application/json" \
  -d "{\"name\":\"Dev\",\"email\":\"$EMAIL\",\"password\":\"password123\"}" \
  | node -e "process.stdin.on('data',d=>console.log(JSON.parse(d).token))")
AUTH="Authorization: Bearer $TOKEN"

curl -s $API/api/auth/me -H "$AUTH"
curl -s -X POST $API/api/invoices -H "$AUTH" -H "Content-Type: application/json" \
  -d '{"client":{"name":"Acme"},"items":[{"description":"Consulting","qty":2,"unitPrice":100}],"taxPercent":10}'
curl -s "$API/api/invoices" -H "$AUTH"
curl -s -o /dev/null -w "%{http_code}\n" $API/api/businessProfile/me -H "$AUTH"   # 204 = no profile yet
```

Expected: the created invoice has `subtotal: 200, tax: 20, total: 220` and an auto-generated `invoiceNumber`.

## 3. Frontend

- `cd frontend && npm run lint` passes with no errors.
- `cd frontend && npm run build` succeeds when you changed routing, layouts or `next.config.js`.
- In the browser at http://localhost:5173, sign up, then use the page you changed. If Claude in Chrome is available, drive it there and check the console for errors.

## 4. Report

Say which of the steps above you ran and what they returned. If MongoDB or a Gemini key wasn't available, say so instead of claiming the change works.
