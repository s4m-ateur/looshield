import { ImageResponse } from "next/og";

// Link-preview image (WhatsApp, X, Slack…): 1200×630, built once at build time.
// Latin text only, so the built-in font is enough and nothing is fetched at runtime.
export const alt = "LooShield: is it safe to work today? Heat-safety times for outdoor workers in India.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const LEVELS = [
  { label: "Safe", color: "#15803d" },
  { label: "Caution", color: "#ca8a04" },
  { label: "Danger", color: "#dc2626" },
  { label: "Extreme", color: "#18181b" },
];

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          color: "white",
          background: "linear-gradient(135deg, #7c2d12 0%, #c2410c 45%, #ea580c 75%, #f59e0b 100%)",
          position: "relative",
        }}
      >
        {/* Sun */}
        <div
          style={{
            position: "absolute",
            right: -90,
            top: -90,
            width: 420,
            height: 420,
            borderRadius: 9999,
            background: "radial-gradient(circle, #fde047 0%, #facc15 45%, rgba(250,204,21,0) 70%)",
          }}
        />
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 34, fontWeight: 700, color: "#fef08a", letterSpacing: 2 }}>HEAT SAFETY FOR OUTDOOR WORKERS</div>
          <div style={{ fontSize: 132, fontWeight: 800, lineHeight: 1.05, marginTop: 12 }}>LooShield</div>
          <div style={{ fontSize: 50, fontWeight: 700, marginTop: 14, maxWidth: 900, lineHeight: 1.2 }}>
            Is it safe to work today?
          </div>
          <div style={{ fontSize: 32, marginTop: 14, color: "#ffedd5", maxWidth: 900, lineHeight: 1.3 }}>
            Hour-by-hour heat risk, safe work windows and a simple safety plan, in English and Hindi.
          </div>
        </div>
        <div style={{ display: "flex", gap: 16 }}>
          {LEVELS.map((l) => (
            <div
              key={l.label}
              style={{
                display: "flex",
                alignItems: "center",
                padding: "12px 26px",
                borderRadius: 9999,
                background: l.color,
                border: "3px solid rgba(255,255,255,0.85)",
                fontSize: 30,
                fontWeight: 700,
              }}
            >
              {l.label}
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size },
  );
}
