import { ImageResponse } from "next/og";
import { SITE_NAME } from "@/lib/site";

// Social share card (1200x630) in the app's "paper on the desk" look: a white
// sheet with the brand bar, the title, and a PAID stamp. next/og is built into
// Next.js, so no extra package. Only flexbox layouts work inside ImageResponse.
export const OG_SIZE = { width: 1200, height: 630 };

export function ogImage({ eyebrow, title, footer }) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#EEF2F8", padding: 56 }}>
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            background: "#FFFFFF",
            borderRadius: 24,
            borderTop: "14px solid #3346F0",
            padding: "48px 64px",
            boxShadow: "0 24px 48px rgba(28,36,66,0.14)",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", fontSize: 30, fontWeight: 700, color: "#3346F0" }}>{eyebrow}</div>
          <div
            style={{
              display: "flex",
              marginTop: 24,
              fontSize: title.length > 60 ? 56 : 68,
              fontWeight: 800,
              lineHeight: 1.08,
              color: "#1C2442",
              letterSpacing: -1.5,
              maxWidth: 860,
            }}
          >
            {title}
          </div>
          <div style={{ display: "flex", marginTop: "auto", alignItems: "center", fontSize: 28, color: "#4A5478" }}>
            <div style={{ display: "flex", fontWeight: 800, color: "#1C2442", marginRight: 16 }}>{SITE_NAME}</div>
            {footer}
          </div>
          <div
            style={{
              position: "absolute",
              right: 56,
              bottom: 64,
              display: "flex",
              padding: "10px 28px",
              border: "6px solid #1E9E6A",
              borderRadius: 14,
              color: "#1E9E6A",
              fontSize: 52,
              fontWeight: 800,
              letterSpacing: 4,
              transform: "rotate(-10deg)",
            }}
          >
            PAID
          </div>
        </div>
      </div>
    ),
    OG_SIZE
  );
}
