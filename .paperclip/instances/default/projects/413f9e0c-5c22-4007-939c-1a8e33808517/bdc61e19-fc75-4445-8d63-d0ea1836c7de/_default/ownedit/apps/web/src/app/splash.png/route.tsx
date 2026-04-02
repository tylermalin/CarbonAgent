import { ImageResponse } from "next/og";

export const runtime = "edge";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: 1200,
          height: 630,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0a0a0a",
          gap: 24,
        }}
      >
        {/* Icon mark */}
        <svg
          width={120}
          height={120}
          viewBox="0 0 512 512"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient id="g" x1="0" y1="0" x2="512" y2="512" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#d946ef" />
              <stop offset="100%" stopColor="#a21caf" />
            </linearGradient>
          </defs>
          <circle cx="256" cy="256" r="208" fill="none" stroke="url(#g)" strokeWidth="64" />
          <polyline
            points="136,256 212,332 376,168"
            stroke="url(#g)"
            strokeWidth="52"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        {/* Wordmark */}
        <div
          style={{
            fontSize: 96,
            fontWeight: 800,
            color: "#c026d3",
            letterSpacing: "-3px",
            lineHeight: 1,
          }}
        >
          OwnedIt
        </div>
        {/* Tagline */}
        <div
          style={{
            fontSize: 32,
            color: "#9ca3af",
            letterSpacing: "-0.5px",
          }}
        >
          Own your audience. Get paid to create.
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
