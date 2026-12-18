---
name: ai-invoice-generation
description: Work on this repo's AI (Google Gemini) invoice generation. Use when changing the prompt, the Gemini model list or SDK call, JSON parsing, AI error handling, the AiInvoiceModal / generate-from-text UI, or debugging "AI generation failed" / quota / key errors.
---

# AI invoice generation

Reference: [docs/ai-generation.md](../../../docs/ai-generation.md) (full flow, error classification, and a **known bug** in the save step).

1. **Trace the flow.** Read `backend/routes/aiInvoiceRouter.js` in full, then `handleGenerateFromAI` in `frontend/components/Invoices.jsx` and `AiInvoiceModal.jsx`. Done when you know which of the seven flow steps in the doc your change touches.
2. **Change it.** Prompt rules and output shape live in `buildInvoicePrompt` / `invoiceTemplate`; the template *is* the contract. Keep `classifyGeminiError`'s fatal-vs-fallthrough split. Any new output field also needs the invoice API to store it; for that, follow the invoice-data-change skill.
3. **Verify.** With a real `GEMINI_API_KEY`, run the curl in docs/ai-generation.md and check that `data` matches `invoiceTemplate`. Then generate from the UI and confirm it lands on the edit page with the items filled in. Done when both pass. If no key is available, say that the generation step was not run.
