"use client";

import React from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { pricingStyles as s } from "@/assets/dummyStyles";
import { useAuth } from "@/context/AuthContext";
import UpgradeCard from "@/components/UpgradeCard";

// Placeholder prices: paid plans have no checkout yet. People join the
// waitlist (POST /api/waitlist), which tells us whether to add payments.
const PLANS = [
  {
    title: "Free",
    price: "₹0",
    per: "forever",
    description: "For freelancers and small businesses",
    features: [
      "Unlimited invoices in ₹, $ or €",
      "AI: describe the job, get the invoice",
      "Your logo, stamp and signature",
      "WhatsApp and email reminders, in English or Hindi",
      "1 recovery pack included",
    ],
  },
  {
    title: "Recovery pack",
    price: "₹299",
    per: "per unpaid invoice",
    description: "When a client is badly late",
    isPopular: true,
    feature: "recovery_pack",
    features: [
      "Interest under the MSMED Act, worked out for you",
      "Final notice with the interest due",
      "Printable demand notice",
      "Filing pack for the government's MSME ODR portal",
      "Reminder log to use as evidence",
    ],
  },
  {
    title: "Pro",
    price: "₹399",
    per: "per month",
    description: "For businesses that chase many clients",
    feature: "pro",
    features: ["Everything in Free", "Unlimited recovery packs", "Combine a client's invoices in one notice", "Priority support"],
  },
];

const Pricing = () => {
  const { isSignedIn } = useAuth();
  const router = useRouter();

  function startFree() {
    router.push(isSignedIn ? "/app/create-invoice" : "/signup");
  }

  return (
    <section id="pricing" className={s.section}>
      <div className={s.container}>
        <h2 className={s.title}>Simple pricing</h2>
        <p className={s.lead}>Invoicing is free. Pay only when you need help getting a late client to pay.</p>

        <div className="mt-10 grid gap-6 lg:grid-cols-3 items-stretch">
          {PLANS.map((plan) => (
            <article key={plan.title} className={`${s.card} ${plan.isPopular ? s.cardPopular : ""}`}>
              {plan.isPopular && <p className={s.popular}>Pays for itself</p>}
              <h3 className="m-0 text-2xl font-bold">{plan.title}</h3>
              <p className="m-0 mt-1 text-ink-soft">{plan.description}</p>
              <p className="m-0 mt-6 flex items-baseline gap-1.5">
                <span className="font-display font-extrabold text-5xl tabular">{plan.price}</span>
                <span className="text-ink-soft">{plan.per}</span>
              </p>
              <ul className="mt-6 flex flex-col gap-2.5 list-none p-0 m-0 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex gap-2.5 text-[15px]">
                    <Check className="w-5 h-5 shrink-0 text-stamp-paid" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              {plan.feature ? (
                <div className="mt-6">
                  <p className="m-0 text-sm font-bold text-ink-soft">Coming soon. Pre-order to get the launch price.</p>
                  <UpgradeCard status="waitlist" feature={plan.feature} source={`pricing_${plan.feature}`} compact />
                </div>
              ) : (
                <button type="button" onClick={startFree} className={`mt-8 ${s.ctaSecondary}`}>
                  Start free
                </button>
              )}
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Pricing;
