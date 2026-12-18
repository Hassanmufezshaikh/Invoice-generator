"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { pricingStyles as s } from "@/assets/dummyStyles";
import { useAuth } from "@/context/AuthContext";

const FEATURES = {
  Starter: ["5 invoices per month", "Basic AI parsing", "Standard templates", "Email support", "PDF export"],
  Professional: [
    "Unlimited invoices",
    "Advanced AI parsing",
    "Custom branding",
    "Priority support",
    "Advanced analytics",
    "Team collaboration (3 members)",
    "API access",
  ],
  Enterprise: [
    "Everything in Professional",
    "Unlimited team members",
    "Custom workflows",
    "Dedicated account manager",
    "SLA guarantee",
    "White-label solutions",
    "Advanced security",
  ],
};

const PLANS = {
  monthly: [
    { title: "Starter", price: "$0", description: "For freelancers and small projects", cta: "Start free", priceId: null },
    { title: "Professional", price: "$29", description: "For growing businesses and agencies", cta: "Choose Professional", isPopular: true, priceId: "price_professional_monthly" },
    { title: "Enterprise", price: "$99", description: "For large teams with custom needs", cta: "Choose Enterprise", priceId: "price_enterprise_monthly" },
  ],
  annual: [
    { title: "Starter", price: "$0", description: "For freelancers and small projects", cta: "Start free", priceId: null },
    { title: "Professional", price: "$24", description: "For growing businesses and agencies", cta: "Choose Professional", isPopular: true, priceId: "price_professional_annual" },
    { title: "Enterprise", price: "$79", description: "For large teams with custom needs", cta: "Choose Enterprise", priceId: "price_enterprise_annual" },
  ],
};

const Pricing = () => {
  const [billingPeriod, setBillingPeriod] = useState("monthly");
  const { isSignedIn } = useAuth();
  const router = useRouter();

  function handleCtaClick() {
    if (!isSignedIn) {
      router.push(`/login?from=${encodeURIComponent("/app/create-invoice")}`);
      return;
    }
    router.push("/app/create-invoice");
  }

  return (
    <section id="pricing" className={s.section}>
      <div className={s.container}>
        <h2 className={s.title}>Simple pricing</h2>
        <p className={s.lead}>Start free and upgrade when you need more. No hidden fees.</p>

        <div className={s.toggle} role="group" aria-label="Billing period">
          {[
            ["monthly", "Monthly"],
            ["annual", "Yearly, save 20%"],
          ].map(([key, label]) => (
            <button
              key={key}
              type="button"
              aria-pressed={billingPeriod === key}
              onClick={() => setBillingPeriod(key)}
              className={`${s.toggleButton} ${billingPeriod === key ? s.toggleActive : s.toggleInactive}`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="mt-10 grid gap-6 lg:grid-cols-3 items-stretch">
          {PLANS[billingPeriod].map((plan) => (
            <article key={plan.title} className={`${s.card} ${plan.isPopular ? s.cardPopular : ""}`}>
              {plan.isPopular && <p className={s.popular}>Most popular</p>}
              <h3 className="m-0 text-2xl font-bold">{plan.title}</h3>
              <p className="m-0 mt-1 text-ink-soft">{plan.description}</p>
              <p className="m-0 mt-6 flex items-baseline gap-1">
                <span className="font-display font-extrabold text-5xl tabular">{plan.price}</span>
                <span className="text-ink-soft">per month{billingPeriod === "annual" && plan.price !== "$0" ? ", billed yearly" : ""}</span>
              </p>
              <ul className="mt-6 flex flex-col gap-2.5 list-none p-0 m-0 flex-1">
                {FEATURES[plan.title].map((f) => (
                  <li key={f} className="flex gap-2.5 text-[15px]">
                    <Check className="w-5 h-5 shrink-0 text-stamp-paid" aria-hidden="true" />
                    {f}
                  </li>
                ))}
              </ul>
              <button type="button" onClick={handleCtaClick} className={`mt-8 ${plan.isPopular ? s.ctaPrimary : s.ctaSecondary}`}>
                {plan.cta}
              </button>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Pricing;
