// Blog articles as plain data, so one source feeds the article pages, the blog
// index, the sitemap, llms.txt / llms-full.txt and the JSON-LD.
//
// A post is { slug, title, description, date, updated?, readMinutes, tags,
// intro, sections: [{ heading, blocks }] }. Block types:
//   { p: "text" }            paragraph
//   { ul: ["a", "b"] }       bullet list
//   { ol: ["a", "b"] }       numbered list
//   { tip: "text" }          highlighted tip
//   { example: "multi\nline" } a sample (an email, an invoice line), shown as-is
//
// Add a post by appending to POSTS; it appears everywhere on the next build.

export const POSTS = [
  {
    slug: "what-to-put-on-an-invoice",
    title: "What to put on an invoice: a checklist for freelancers",
    description:
      "The details every invoice needs so clients can pay it without a single follow-up question: who, what, how much, by when, and how to pay.",
    date: "2026-12-18",
    readMinutes: 6,
    tags: ["Invoicing basics", "Freelancing"],
    intro:
      "An invoice has one job: to get you paid without anyone needing to ask a question first. Every missing detail is a reason for it to sit in someone's inbox. This checklist covers what to include, why each part matters, and the small extras that make an invoice easy to approve.",
    sections: [
      {
        heading: "The must-haves",
        blocks: [
          { p: "These are the parts a client's accounts team looks for first. Leave one out and the invoice usually comes back to you." },
          {
            ul: [
              "The word \"Invoice\" at the top, so nobody mistakes it for a quote or an estimate.",
              "A unique invoice number. It is how you and your client refer to this bill in every later conversation.",
              "The issue date and the due date. A due date written as a date (\"15 January 2027\") is clearer than a rule (\"net 30\") alone.",
              "Your business name, address and contact email, plus a tax ID if you are registered for one.",
              "Your client's name, company and billing address, and the person or team who approves invoices if you know it.",
              "A line for each piece of work: a short description, the quantity or hours, the rate and the line total.",
              "The subtotal, any tax shown as its own line with the rate, and the total due.",
              "How to pay: bank details, a payment link, or whatever method you accept.",
            ],
          },
        ],
      },
      {
        heading: "Write line items the client will recognise",
        blocks: [
          { p: "The person approving your invoice may not be the person you worked with. Describe each line in the words the client used for the job, not internal shorthand." },
          { example: "Weak:   Design work, $1,200\nBetter: Homepage redesign, 3 pages (agreed 2 Dec), $1,200" },
          { p: "If the work was agreed in a proposal or a purchase order, put that reference on the invoice. Many companies cannot pay an invoice that does not quote their PO number." },
        ],
      },
      {
        heading: "Taxes, currency and totals",
        blocks: [
          { p: "Show tax as its own line with the rate, so the client can see exactly what they are paying for and reclaim it if they are able to. State the currency next to every amount when you work across borders: \"$\" alone can mean several currencies." },
          { p: "Tax rules differ by country and by the kind of work you do. If you are unsure whether you should charge tax, or which rate applies, check with your local tax office or an accountant before you send the first invoice." },
        ],
      },
      {
        heading: "The extras that speed up payment",
        blocks: [
          {
            ul: [
              "A short thank-you note. It costs nothing and makes the invoice feel less like a demand.",
              "Your logo and brand colour, so the invoice is instantly recognisable in a crowded inbox.",
              "A signature or company stamp if your clients' finance teams expect one.",
              "Late-payment terms, stated politely, if you have agreed them with the client in advance.",
            ],
          },
          { tip: "Send the invoice as a PDF attached to a short email that repeats the total and the due date in the first line. Many people decide whether to act from the email preview alone." },
        ],
      },
      {
        heading: "A quick final check before you send",
        blocks: [
          {
            ol: [
              "Is the invoice number new, and does it follow on from the last one?",
              "Do the line totals add up to the subtotal, and does the tax use the right rate?",
              "Is the due date a real date in the future?",
              "Are the client's name and email spelled correctly?",
              "Do your payment details work? Try the link or double-check the account number.",
            ],
          },
          { p: "PromptToInvoice fills in your business details, numbering, dates and totals for you, so the check above mostly comes down to reading the line items once." },
        ],
      },
    ],
  },
  {
    slug: "invoice-payment-terms",
    title: "Invoice payment terms explained: due on receipt, net 15, net 30",
    description:
      "What common invoice payment terms mean, how to choose between them, and how to word them so clients pay on time.",
    date: "2026-12-18",
    readMinutes: 5,
    tags: ["Invoicing basics", "Getting paid"],
    intro:
      "Payment terms tell your client when you expect the money. They are a small line on the invoice, but they shape how quickly you get paid. Here is what the common terms mean and how to pick the right one.",
    sections: [
      {
        heading: "The common terms",
        blocks: [
          {
            ul: [
              "Due on receipt: payment is expected as soon as the client gets the invoice. Common for small, one-off jobs.",
              "Net 7, net 15, net 30: payment is due 7, 15 or 30 days after the invoice date. Net 30 is the usual default for business clients.",
              "End of month (EOM): payment is due at the end of the month the invoice was issued in.",
              "Net 30 EOM: payment is due 30 days after the end of the month the invoice was issued in.",
              "Upfront or deposit: part or all of the fee is paid before the work starts, often 30 to 50 percent on larger projects.",
            ],
          },
        ],
      },
      {
        heading: "How to choose",
        blocks: [
          { p: "Shorter terms get you paid sooner, but some clients cannot move faster than their own payment run. Match the term to the client:" },
          {
            ul: [
              "Individuals and small businesses can usually pay on receipt or within 7 days.",
              "Larger companies often pay on a fixed cycle. Ask what their standard is before you start, and agree terms in writing.",
              "For long projects, split the fee into milestones so you are never waiting on one large invoice.",
            ],
          },
          { tip: "Whatever you agree, write the actual due date on the invoice as well as the term. \"Due 15 January 2027 (net 30)\" leaves nothing to interpret." },
        ],
      },
      {
        heading: "Early-payment discounts and late fees",
        blocks: [
          { p: "Some businesses offer a small discount for paying early, written as \"2/10 net 30\": 2 percent off if paid within 10 days, otherwise the full amount is due in 30. It can speed up payment from clients who watch their costs." },
          { p: "Late fees work the other way, but only agree them up front and keep them reasonable. Rules on what you may charge differ between countries, so check what applies to you before you add one." },
        ],
      },
      {
        heading: "Make the terms easy to follow",
        blocks: [
          {
            ol: [
              "Agree the terms before the work starts, in the proposal or contract.",
              "Repeat them on every invoice, next to the due date.",
              "Send the invoice the day the work is done. Every day you wait is a day added to the term.",
              "Send a friendly reminder a few days before the due date for larger amounts.",
            ],
          },
          { p: "In PromptToInvoice you can set the due date when you describe the job (\"due in 30 days\") and the dashboard shows what is due this week and what is late, so you know exactly who to remind." },
        ],
      },
    ],
  },
  {
    slug: "how-to-chase-a-late-invoice",
    title: "How to chase a late invoice without souring the relationship",
    description:
      "A calm, step-by-step way to follow up on overdue invoices, with three reminder emails you can copy: friendly, firm and final.",
    date: "2026-12-18",
    readMinutes: 7,
    tags: ["Getting paid", "Templates"],
    intro:
      "Most late invoices are not refusals. They are forgotten, stuck in an approval queue, or sent to the wrong person. A clear, polite follow-up fixes the majority of them. Here is a schedule that works and the wording to use at each step.",
    sections: [
      {
        heading: "Before it is late",
        blocks: [
          { p: "The best reminder is the one you send before the due date. For larger invoices, a short note three to five days before the due date catches problems early, such as a missing PO number or a change in who approves payments." },
          {
            ul: [
              "Check the invoice reached the right person.",
              "Make sure the total and due date are in the first line of your email.",
              "Attach the invoice again so nobody has to search for it.",
            ],
          },
        ],
      },
      {
        heading: "A follow-up schedule",
        blocks: [
          {
            ol: [
              "1 to 3 days after the due date: a friendly reminder. Assume it was missed.",
              "About 10 days late: a firmer note with a specific date to pay by.",
              "About 30 days late: a final notice that says what happens next.",
            ],
          },
          { p: "Space them out, keep each one short, and always reply in the same email thread so the history is easy to follow." },
        ],
      },
      {
        heading: "Email 1: the friendly reminder",
        blocks: [
          { example: "Subject: Friendly reminder: invoice INV-1042\n\nHi Sam,\n\nJust a friendly reminder that invoice INV-1042 for $1,800.00 was due on 4 January. If you've already paid, thank you, and please ignore this note.\n\nI've attached the invoice again in case it's handy.\n\nThanks,\nMaya" },
        ],
      },
      {
        heading: "Email 2: the firm follow-up",
        blocks: [
          { example: "Subject: Overdue: invoice INV-1042 ($1,800.00)\n\nHello Sam,\n\nInvoice INV-1042 for $1,800.00 is now overdue. Please arrange payment by 20 January.\n\nIf there is a problem with the invoice, reply to this email and I'll sort it out straight away.\n\nThanks,\nMaya" },
          { tip: "Give a specific date to pay by. \"As soon as possible\" is easy to put off; \"by 20 January\" is a commitment." },
        ],
      },
      {
        heading: "Email 3: the final notice",
        blocks: [
          { example: "Subject: Final notice: invoice INV-1042\n\nHello Sam,\n\nInvoice INV-1042 for $1,800.00 is now 30 days overdue, and I haven't been able to reach anyone about it.\n\nPlease pay by 3 February. After that date I'll pause any further work and follow up through other channels.\n\nRegards,\nMaya" },
          { p: "Only state consequences you are willing to follow through on, such as pausing work or late fees you agreed in advance. If an invoice stays unpaid after this, it may be time to call, or to get advice on formal recovery options where you live." },
        ],
      },
      {
        heading: "Keep track without a spreadsheet",
        blocks: [
          { p: "PromptToInvoice shows each unpaid invoice with how many days late it is, and the invoice page drafts all three reminder emails for you, with the client, amount and dates already filled in. When the money arrives, mark it paid and it leaves your list." },
        ],
      },
    ],
  },
  {
    slug: "how-to-number-invoices",
    title: "How to number invoices: simple systems that scale",
    description:
      "Why invoice numbers matter, four numbering systems that work, and the rules that keep your records clean as you grow.",
    date: "2026-12-18",
    readMinutes: 4,
    tags: ["Invoicing basics", "Bookkeeping"],
    intro:
      "An invoice number looks like a formality, but it is the key your client's accounts team, your bookkeeping and any tax review will use to find a payment. A good system is unique, in order and easy to read.",
    sections: [
      {
        heading: "The rules that matter",
        blocks: [
          {
            ul: [
              "Every invoice gets its own number, and a number is never reused, even if an invoice is cancelled.",
              "Numbers go up in order, so a gap or a duplicate is easy to spot.",
              "Keep the format the same once you start.",
            ],
          },
          { p: "If you need to correct an invoice that has already been sent, many businesses issue a credit note and a new invoice rather than editing the old one. Requirements vary by country, so check what your tax rules expect." },
        ],
      },
      {
        heading: "Four systems that work",
        blocks: [
          {
            ol: [
              "Simple sequence: INV-0001, INV-0002, INV-0003. Easy and clear for most freelancers.",
              "Year and sequence: INV-2027-001. Restarts each year and shows the year at a glance.",
              "Date-based: INV-20270115-01. Sorts by date naturally and suits people who send several invoices a day.",
              "Client prefix: ACME-007. Useful when you invoice a few clients very often, but keep a global sequence too so numbers stay unique.",
            ],
          },
          { tip: "Pick the shortest format that will still be unique in five years. Long numbers get mistyped in payment references." },
        ],
      },
      {
        heading: "Let the software do it",
        blocks: [
          { p: "PromptToInvoice gives every new invoice a unique, date-based number automatically, and you can change it before you send if you already use your own system. Invoices are found by their number everywhere in the app, including the search and the command palette." },
        ],
      },
    ],
  },
  {
    slug: "create-an-invoice-from-one-sentence",
    title: "Create an invoice from one sentence with AI",
    description:
      "How PromptToInvoice turns a plain-language description of a job into a complete invoice, and what to check before you send it.",
    date: "2026-12-18",
    readMinutes: 4,
    tags: ["Product", "AI"],
    intro:
      "Most invoices start as a sentence in your head: \"ten hours of bookkeeping for Rivera and Co at 45 an hour, plus tax\". PromptToInvoice lets you type exactly that and turns it into a finished invoice. Here is how it works and how to get the best results.",
    sections: [
      {
        heading: "How it works",
        blocks: [
          {
            ol: [
              "Open Create with AI and describe the job the way you would tell a friend: who it is for, what you did, and how much.",
              "The AI reads your description and fills in the client, line items, quantities, prices, tax and due date.",
              "Your business details, logo, signature and usual tax rate are added from your business profile.",
              "The invoice opens in the editor, with every field the AI filled marked in highlighter yellow so you know exactly what to check.",
            ],
          },
        ],
      },
      {
        heading: "Write descriptions that work well",
        blocks: [
          {
            ul: [
              "Name the client: \"for Northwind Cafe\".",
              "Give quantities and rates: \"3 pages at $400 each\" or \"10 hours at $45 an hour\".",
              "Mention tax and timing if they differ from your usual: \"8% tax, due in two weeks\".",
              "Add the client's email if you have it, so the invoice is ready to send.",
            ],
          },
          { example: "Website redesign for Northwind Cafe: 3 pages at $400 each, plus hosting setup $150. Due in 30 days." },
        ],
      },
      {
        heading: "Always check before you send",
        blocks: [
          { p: "AI is fast, but it can misread an amount or a name. The highlighter shows every field the AI filled in; each highlight disappears as soon as you edit that field, so when nothing is highlighted you have looked at everything. The paper preview beside the form shows exactly what your client will receive." },
          { tip: "You need an account to use AI generation. You can always create or edit any invoice by hand as well." },
        ],
      },
      {
        heading: "After it is sent",
        blocks: [
          { p: "Mark the invoice paid when the money arrives and a rubber stamp lands on it. Unpaid invoices show up on your dashboard with their due dates, and the invoice page can draft a friendly or firm reminder email for you." },
        ],
      },
    ],
  },
];

export function getPost(slug) {
  return POSTS.find((p) => p.slug === slug) || null;
}

// Newest first.
export function allPosts() {
  return [...POSTS].sort((a, b) => (b.updated || b.date).localeCompare(a.updated || a.date));
}

export function postPath(post) {
  return `/blog/${post.slug}`;
}

export function formatPostDate(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

// Plain-text Markdown of a post, for llms-full.txt.
export function postToMarkdown(post, url) {
  const out = [`# ${post.title}`, "", `> ${post.description}`, "", `URL: ${url}`, `Published: ${post.date}`, "", post.intro, ""];
  for (const section of post.sections) {
    out.push(`## ${section.heading}`, "");
    for (const b of section.blocks) {
      if (b.p) out.push(b.p, "");
      if (b.tip) out.push(`Tip: ${b.tip}`, "");
      if (b.ul) out.push(...b.ul.map((i) => `- ${i}`), "");
      if (b.ol) out.push(...b.ol.map((i, n) => `${n + 1}. ${i}`), "");
      if (b.example) out.push("```", b.example, "```", "");
    }
  }
  return out.join("\n");
}
