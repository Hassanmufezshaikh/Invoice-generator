"use client";

import React from "react";
import { PenLine, Highlighter, Stamp as StampIcon, Palette, UserRoundSearch, Command, History, Copy, Mail } from "lucide-react";
import { featuresStyles as s } from "@/assets/dummyStyles";
import Boop from "@/components/fx/Boop";

// A real sequence (describe → check → get paid), so it is numbered.
const STEPS = [
  {
    Icon: PenLine,
    title: "Describe the job",
    body: "Write it the way you'd tell a friend: who it's for, what you did, what it costs, when it's due.",
  },
  {
    Icon: Highlighter,
    title: "Check what the AI filled in",
    body: "Everything the AI added is highlighted, so you know exactly what to double-check before it goes out.",
  },
  {
    Icon: StampIcon,
    title: "Send it and get paid",
    body: "Email it with a ready-made message, then stamp it paid when the money lands. Late ones stand out.",
  },
];

const EXTRAS = [
  { Icon: Palette, title: "Your colours", body: "Upload your logo and your invoices pick up its colour." },
  { Icon: UserRoundSearch, title: "Remembers clients", body: "Start typing a past client and their details fill in." },
  { Icon: Copy, title: "Bill again", body: "Repeat work? Copy an invoice with fresh dates in one click." },
  { Icon: Mail, title: "Reminder drafts", body: "Friendly or firm reminder emails, written for you." },
  { Icon: History, title: "Payment history", body: "See when each invoice was created, sent and paid." },
  { Icon: Command, title: "Keyboard friendly", body: "Press Ctrl K to find any invoice or client instantly." },
];

const Features = () => (
  <>
    <section id="how" className={s.section}>
      <div className={s.container}>
        <h2 className={s.title}>Three steps from words to paid</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3 list-none p-0 m-0">
          {STEPS.map(({ Icon, title, body }, i) => (
            <li key={title} className={s.step}>
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-ink text-white font-display font-bold flex items-center justify-center" aria-hidden="true">
                  {i + 1}
                </span>
                <Boop rotate={-10}>
                  <Icon className="w-6 h-6 text-ultra" aria-hidden="true" />
                </Boop>
              </div>
              <h3 className="m-0 mt-4 text-xl font-bold">{title}</h3>
              <p className="m-0 mt-2 text-ink-soft">{body}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>

    <section id="features" className={`${s.section} pt-0`}>
      <div className={s.container}>
        <h2 className={s.title}>Small things that save you time</h2>
        <ul className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3 list-none p-0 m-0">
          {EXTRAS.map(({ Icon, title, body }) => (
            <li key={title} className="flex gap-3">
              <Boop y={-2} rotate={6}>
                <span className="w-10 h-10 rounded-xl bg-paper shadow-soft flex items-center justify-center">
                  <Icon className="w-5 h-5 text-ink" aria-hidden="true" />
                </span>
              </Boop>
              <div>
                <h3 className="m-0 text-base font-bold font-body">{title}</h3>
                <p className="m-0 mt-0.5 text-ink-soft text-[15px]">{body}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  </>
);

export default Features;
