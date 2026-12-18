"use client";

import React, { useEffect, useMemo, useState } from "react";
import { Save, Upload, ImageOff, Pipette, RotateCcw } from "lucide-react";
import { API_BASE, apiFetch } from "@/lib/api";
import { resolveImageUrl } from "@/lib/images";
import { addDaysISO, todayISO } from "@/lib/format";
import { normalizeProfile, paperData } from "@/lib/invoice";
import { sampleBrandColor } from "@/lib/brandColor";
import { play } from "@/lib/sound";
import { useToast } from "@/components/fx/Toaster";
import InvoicePaper from "@/components/paper/InvoicePaper";
import { businessProfileStyles as s } from "@/assets/dummyStyles";

const EMPTY = {
  businessName: "",
  email: "",
  address: "",
  phone: "",
  taxId: "", // EIN (US) or VAT (Europe)
  signatureOwnerName: "",
  signatureOwnerTitle: "",
  defaultTaxPercent: 0,
  brandColor: "",
  udyamNumber: "",
  enterpriseType: "",
};

const ENTERPRISE_TYPES = [
  ["", "Not registered / not sure"],
  ["micro", "Micro"],
  ["small", "Small"],
  ["medium", "Medium"],
];

const IMAGE_FIELD = { logo: "logoUrl", stamp: "stampUrl", signature: "signatureUrl" };

// A sample invoice so people can see their branding on paper while they edit.
const SAMPLE = {
  invoiceNumber: "INV-SAMPLE",
  issueDate: todayISO(),
  dueDate: addDaysISO(todayISO(), 14),
  status: "draft",
  currency: "USD",
  client: { name: "Northwind Cafe", email: "hello@northwind.example" },
  items: [
    { id: "a", description: "Website redesign", qty: 1, unitPrice: 1200 },
    { id: "b", description: "Hosting setup", qty: 1, unitPrice: 150 },
  ],
};

function fromServer(data) {
  return {
    meta: {
      businessName: data.businessName ?? "",
      email: data.email ?? "",
      address: data.address ?? "",
      phone: data.phone ?? "",
      taxId: data.taxId ?? data.gst ?? "", // legacy GST field
      signatureOwnerName: data.signatureOwnerName ?? "",
      signatureOwnerTitle: data.signatureOwnerTitle ?? "",
      defaultTaxPercent: data.defaultTaxPercent ?? 0,
      brandColor: data.brandColor ?? "",
      udyamNumber: data.udyamNumber ?? "",
      enterpriseType: data.enterpriseType ?? "",
    },
    id: data._id ?? null,
    images: {
      logo: resolveImageUrl(data.logoUrl),
      stamp: resolveImageUrl(data.stampUrl),
      signature: resolveImageUrl(data.signatureUrl),
    },
  };
}

const BusinessProfile = () => {
  const toast = useToast();
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState({ meta: EMPTY, id: null, images: { logo: null, stamp: null, signature: null } });
  const [meta, setMeta] = useState(EMPTY);
  const [images, setImages] = useState({ logo: null, stamp: null, signature: null }); // what is shown
  const [files, setFiles] = useState({ logo: null, stamp: null, signature: null }); // picked, not yet uploaded
  const [removed, setRemoved] = useState({}); // images to clear on save
  const [saving, setSaving] = useState(false);
  const [sampling, setSampling] = useState(false);

  useEffect(() => {
    let cancelled = false;
    apiFetch(`${API_BASE}/api/businessProfile/me`)
      .then((r) => (r.ok ? r.json() : null))
      .catch(() => null)
      .then((json) => {
        if (cancelled) return;
        if (json?.data) {
          const st = fromServer(json.data);
          setSaved(st);
          setMeta(st.meta);
          setImages(st.images);
        }
        setLoaded(true);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const set = (field, value) => setMeta((m) => ({ ...m, [field]: value }));

  async function pickColorFrom(src, { quiet = false } = {}) {
    setSampling(true);
    const color = await sampleBrandColor(src);
    setSampling(false);
    if (color) {
      set("brandColor", color);
      if (!quiet) toast({ message: "Picked your brand colour from the logo.", tone: "success", duration: 3000 });
    } else if (!quiet) {
      toast({ message: "We couldn't find a clear colour in that logo. Choose one with the colour picker.", tone: "info" });
    }
  }

  function pickFile(kind, file) {
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      toast({ message: "That image is over 5 MB. Choose a smaller one.", tone: "error" });
      return;
    }
    const url = URL.createObjectURL(file);
    setFiles((f) => ({ ...f, [kind]: file }));
    setImages((im) => {
      if (im[kind]?.startsWith("blob:")) URL.revokeObjectURL(im[kind]);
      return { ...im, [kind]: url };
    });
    setRemoved((r) => ({ ...r, [kind]: false }));
    // A new logo suggests a new accent; keep a colour the person chose by hand.
    if (kind === "logo" && (!meta.brandColor || meta.brandColor === saved.meta.brandColor)) pickColorFrom(url);
  }

  function removeImage(kind) {
    setImages((im) => {
      if (im[kind]?.startsWith("blob:")) URL.revokeObjectURL(im[kind]);
      return { ...im, [kind]: null };
    });
    setFiles((f) => ({ ...f, [kind]: null }));
    setRemoved((r) => ({ ...r, [kind]: true }));
  }

  function discard() {
    Object.values(images).forEach((src) => src?.startsWith("blob:") && URL.revokeObjectURL(src));
    setMeta(saved.meta);
    setImages(saved.images);
    setFiles({ logo: null, stamp: null, signature: null });
    setRemoved({});
  }

  async function handleSave(e) {
    e?.preventDefault();
    if (!meta.businessName.trim()) {
      toast({ message: "Add your business name first. It goes at the top of every invoice.", tone: "error" });
      document.getElementById("bp-name")?.focus();
      return;
    }
    setSaving(true);
    const fd = new FormData();
    Object.entries(meta).forEach(([k, v]) => fd.append(k, v ?? ""));
    Object.entries(IMAGE_FIELD).forEach(([kind, field]) => {
      if (files[kind]) fd.append(kind, files[kind]);
      else if (removed[kind]) fd.append(field, ""); // clears it on the server
    });
    try {
      const url = saved.id ? `${API_BASE}/api/businessProfile/${saved.id}` : `${API_BASE}/api/businessProfile`;
      const res = await apiFetch(url, { method: saved.id ? "PUT" : "POST", body: fd });
      const json = await res.json().catch(() => null);
      if (!res.ok) throw new Error(json?.message || "");
      const st = fromServer(json?.data || {});
      Object.values(images).forEach((src) => src?.startsWith("blob:") && URL.revokeObjectURL(src));
      setSaved(st);
      setMeta(st.meta);
      setImages(st.images);
      setFiles({ logo: null, stamp: null, signature: null });
      setRemoved({});
      play("pop");
      toast({ message: "Business profile saved. New invoices will use it.", tone: "success" });
    } catch (err) {
      toast({ message: err?.message || "The profile couldn't be saved. Check your connection and try again.", tone: "error" });
    } finally {
      setSaving(false);
    }
  }

  const dirty =
    JSON.stringify(meta) !== JSON.stringify(saved.meta) || Object.values(files).some(Boolean) || Object.values(removed).some(Boolean);

  const sample = useMemo(
    () =>
      paperData(
        { ...SAMPLE, taxPercent: Number(meta.defaultTaxPercent) || 0 },
        normalizeProfile({
          ...meta,
          logoUrl: images.logo,
          stampUrl: images.stamp,
          signatureUrl: images.signature,
        })
      ),
    [meta, images]
  );

  if (!loaded) {
    return <div className="paper h-[520px] animate-pulse" aria-busy="true" />;
  }

  return (
    <form onSubmit={handleSave} className="pb-24 lg:pb-0">
      <div className={s.header}>
        <div>
          <h1 className={s.title}>Business profile</h1>
          <p className={s.subtitle}>This goes on every new invoice. The sample invoice shows how it looks.</p>
        </div>
        <div className="hidden sm:flex gap-2">
          {dirty && (
            <button type="button" onClick={discard} className={s.secondaryButton}>
              <RotateCcw className="w-4 h-4" aria-hidden="true" /> Discard changes
            </button>
          )}
          <button type="submit" disabled={saving} className={s.primaryButton}>
            <Save className="w-4 h-4" aria-hidden="true" /> {saving ? "Saving…" : "Save profile"}
          </button>
        </div>
      </div>

      <div className="grid gap-8 xl:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] items-start">
        <div className="flex flex-col gap-6 min-w-0">
          <section className={s.card} aria-labelledby="bp-you">
            <h2 id="bp-you" className={s.cardTitle}>Your business</h2>
            <div className={s.grid2}>
              <div className="sm:col-span-2">
                <label className={s.label} htmlFor="bp-name">Business name</label>
                <input id="bp-name" value={meta.businessName} onChange={(e) => set("businessName", e.target.value)} placeholder="e.g. Greenleaf Studio" className={s.input} required />
              </div>
              <div>
                <label className={s.label} htmlFor="bp-email">Email</label>
                <input id="bp-email" type="email" value={meta.email} onChange={(e) => set("email", e.target.value)} placeholder="you@business.com" className={s.input} />
              </div>
              <div>
                <label className={s.label} htmlFor="bp-phone">Phone</label>
                <input id="bp-phone" value={meta.phone} onChange={(e) => set("phone", e.target.value)} placeholder="Optional" className={s.input} />
              </div>
              <div className="sm:col-span-2">
                <label className={s.label} htmlFor="bp-address">Address</label>
                <textarea id="bp-address" rows={2} value={meta.address} onChange={(e) => set("address", e.target.value)} placeholder="Optional" className={s.textarea} />
              </div>
              <div>
                <label className={s.label} htmlFor="bp-tax-id">Tax ID (GSTIN, EIN or VAT)</label>
                <input id="bp-tax-id" value={meta.taxId} onChange={(e) => set("taxId", e.target.value)} placeholder="e.g. 27ABCDE1234F1Z5" className={s.input} />
              </div>
              <div>
                <label className={s.label} htmlFor="bp-tax">Usual tax rate</label>
                <div className="relative">
                  <input
                    id="bp-tax"
                    inputMode="decimal"
                    value={String(meta.defaultTaxPercent ?? "")}
                    onChange={(e) => {
                      const t = e.target.value.trim();
                      if (/^\d*\.?\d{0,2}$/.test(t) && Number(t || 0) <= 100) set("defaultTaxPercent", t);
                    }}
                    className={`${s.input} pr-9`}
                    aria-describedby="bp-tax-hint"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-soft" aria-hidden="true">%</span>
                </div>
                <p id="bp-tax-hint" className={s.hint}>Filled in on new invoices. You can change it per invoice.</p>
              </div>
            </div>
          </section>

          <section className={s.card} aria-labelledby="bp-msme">
            <h2 id="bp-msme" className={s.cardTitle}>MSME registration (India)</h2>
            <p className={s.hint}>
              With a Udyam number, late-paying clients owe you interest under the MSMED Act. We use it for interest, demand notices and the delayed-payment filing pack (MSME ODR portal).
            </p>
            <div className={s.grid2}>
              <div>
                <label className={s.label} htmlFor="bp-udyam">Udyam registration number</label>
                <input id="bp-udyam" value={meta.udyamNumber} onChange={(e) => set("udyamNumber", e.target.value.toUpperCase())} placeholder="e.g. UDYAM-MH-01-0001234" className={s.input} />
              </div>
              <div>
                <label className={s.label} htmlFor="bp-enterprise">Enterprise type</label>
                <select id="bp-enterprise" value={meta.enterpriseType} onChange={(e) => set("enterpriseType", e.target.value)} className={s.input}>
                  {ENTERPRISE_TYPES.map(([v, label]) => (
                    <option key={v} value={v}>{label}</option>
                  ))}
                </select>
              </div>
            </div>
            {meta.enterpriseType === "medium" && (
              <p className={s.hint}>Medium enterprises can still claim interest, but only micro and small enterprises can file a delayed-payment application on the MSME ODR portal.</p>
            )}
          </section>

          <section className={s.card} aria-labelledby="bp-brand">
            <h2 id="bp-brand" className={s.cardTitle}>Logo and colour</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
              <ImagePicker kind="logo" label="Logo" hint="PNG or JPG, up to 5 MB" src={images.logo} onPick={pickFile} onRemove={removeImage} />
              <div>
                <p className={s.label}>Accent colour</p>
                <div className="flex items-center gap-3">
                  <label className={s.swatch} style={{ background: meta.brandColor || "#1C2442" }}>
                    <span className="sr-only">Choose an accent colour</span>
                    <input type="color" value={meta.brandColor || "#1C2442"} onChange={(e) => set("brandColor", e.target.value.toUpperCase())} className="opacity-0 w-full h-full cursor-pointer" />
                  </label>
                  <div className="min-w-0">
                    <p className="m-0 font-bold tabular">{meta.brandColor || "Ink (default)"}</p>
                    <p className="m-0 text-sm text-ink-soft">Used for the bar and title on your invoices.</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {images.logo && (
                    <button type="button" onClick={() => pickColorFrom(images.logo)} disabled={sampling} className={s.smallButton}>
                      <Pipette className="w-3.5 h-3.5" aria-hidden="true" /> {sampling ? "Looking…" : "Pick from logo"}
                    </button>
                  )}
                  {meta.brandColor && (
                    <button type="button" onClick={() => set("brandColor", "")} className={s.smallButton}>
                      Use the default
                    </button>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className={s.card} aria-labelledby="bp-sign">
            <h2 id="bp-sign" className={s.cardTitle}>Signature and stamp</h2>
            <div className="mt-4 grid gap-5 sm:grid-cols-2">
              <ImagePicker kind="signature" label="Signature" hint="A PNG with a clear background works best" src={images.signature} onPick={pickFile} onRemove={removeImage} />
              <ImagePicker kind="stamp" label="Company stamp" hint="A PNG with a clear background works best" src={images.stamp} onPick={pickFile} onRemove={removeImage} />
            </div>
            <div className={s.grid2}>
              <div>
                <label className={s.label} htmlFor="bp-sig-name">Signed by</label>
                <input id="bp-sig-name" value={meta.signatureOwnerName} onChange={(e) => set("signatureOwnerName", e.target.value)} placeholder="Your name" className={s.input} />
              </div>
              <div>
                <label className={s.label} htmlFor="bp-sig-title">Title</label>
                <input id="bp-sig-title" value={meta.signatureOwnerTitle} onChange={(e) => set("signatureOwnerTitle", e.target.value)} placeholder="e.g. Director" className={s.input} />
              </div>
            </div>
          </section>
        </div>

        <aside className="min-w-0 xl:sticky xl:top-24" aria-label="Sample invoice">
          <p className="m-0 mb-2 text-sm font-bold text-ink-soft">Sample invoice</p>
          <InvoicePaper data={sample} compact />
        </aside>
      </div>

      <div className={s.mobileBar}>
        {dirty && (
          <button type="button" onClick={discard} className={s.secondaryButton} aria-label="Discard changes">
            <RotateCcw className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
        <button type="submit" disabled={saving} className={`${s.primaryButton} flex-1`}>
          <Save className="w-4 h-4" aria-hidden="true" /> {saving ? "Saving…" : "Save profile"}
        </button>
      </div>
    </form>
  );
};

function ImagePicker({ kind, label, hint, src, onPick, onRemove }) {
  const id = `bp-file-${kind}`;
  return (
    <div>
      <p className={s.label}>{label}</p>
      <div className={s.imageBox}>
        {src ? (
          <img src={src} alt="" className="max-h-20 max-w-full object-contain" onError={(e) => (e.currentTarget.style.display = "none")} />
        ) : (
          <ImageOff className="w-7 h-7 text-ink-faint" aria-hidden="true" />
        )}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 mt-2">
        <label htmlFor={id} className={`${s.smallButton} cursor-pointer`}>
          <Upload className="w-3.5 h-3.5" aria-hidden="true" /> {src ? "Change" : "Upload"}
        </label>
        <input
          id={id}
          type="file"
          accept="image/*"
          className="sr-only"
          onChange={(e) => {
            onPick(kind, e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {src && (
          <button type="button" onClick={() => onRemove(kind)} className={s.smallButton}>
            Remove
          </button>
        )}
      </div>
      <p className={s.hint}>{hint}</p>
    </div>
  );
}

export default BusinessProfile;
