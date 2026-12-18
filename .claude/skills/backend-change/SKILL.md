---
name: backend-change
description: Backend work in this repo's Express/Mongoose API (backend/). Use when adding or changing an endpoint, controller, model, auth/JWT, multer upload, or fixing a backend bug. For a field that must also appear in the UI, use invoice-data-change; for Gemini prompt/model work, use ai-invoice-generation.
---

# Backend change

Reference: [docs/backend.md](../../../docs/backend.md) (endpoints, conventions, known issues), [docs/data-model.md](../../../docs/data-model.md).

1. **Locate.** Find the router in `backend/routes/`, its controller and its model. Read the whole controller function you are changing. Done when you can name every file the change touches.
2. **Match the pattern.** Write the code the way `controllers/invoiceController.js` does: check `req.userId`, scope queries by `owner: userId`, coerce the body by hand, use `body.x ?? existing.x` on update, return `{ success, data | message }`, and catch errors into 500. Use ESM imports with the `.js` extension. A new router is mounted in `server.js` under `/api/<resource>`.
3. **Keep compatibility.** Keep every legacy alias the handler already accepts (`fromGst`, `gst`, `logo`, `aiSource`, string `client`, JSON-string `items`), and keep the response shape the frontend reads. Done when `grep -rn "<endpoint path>" frontend/components` shows no caller that would break.
4. **Verify.** Start the backend and exercise the changed endpoint with curl as in [docs/verification.md](../../../docs/verification.md), covering the success case and one auth or validation failure. Done when both responses match what you expect.
