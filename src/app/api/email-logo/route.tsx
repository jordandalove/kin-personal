import { ImageResponse } from "next/og";

/**
 * PNG-rendered Kin icon for embedding in emails. Most email clients don't
 * render SVG reliably, so we serve PNG. Query params:
 *
 *   ?variant=terracotta  (default) — warm brand-forward, good for invites
 *   ?variant=cream                  — light, good for light-mode emails
 *   ?variant=night                  — dark, good for security/OTP emails
 *
 * Output is always 240x240 so it renders crisply on retina when displayed at
 * ~120px in the email.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const variant = searchParams.get("variant") ?? "terracotta";

  const palette = resolveVariant(variant);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: palette.background,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          borderRadius: 56,
        }}
      >
        <svg
          width="200"
          height="200"
          viewBox="0 0 110 110"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g transform="translate(55, 55)">
            <circle
              cx="0"
              cy="0"
              r="36"
              fill="none"
              stroke={palette.ring}
              strokeWidth="2.5"
            />
            <circle cx="-12" cy="-7" r="11" fill={palette.c1} />
            <circle cx="9" cy="-9" r="9.5" fill={palette.c2} />
            <circle
              cx="0"
              cy="8"
              r="8.5"
              fill={palette.c3}
              stroke={palette.c3Stroke ?? "none"}
              strokeWidth={palette.c3Stroke ? "1.5" : "0"}
            />
          </g>
        </svg>
      </div>
    ),
    {
      width: 240,
      height: 240,
      headers: {
        // Long cache — logos don't change. If they do, we'll rev the URL.
        "cache-control": "public, immutable, max-age=31536000",
      },
    }
  );
}

type Palette = {
  background: string;
  ring: string;
  c1: string;
  c2: string;
  c3: string;
  c3Stroke: string | null;
};

function resolveVariant(variant: string): Palette {
  switch (variant) {
    case "cream":
      return {
        background: "#FBF4E8",
        ring: "#2A1F18",
        c1: "#C85A3C",
        c2: "#8BA583",
        c3: "#F5E6C8",
        c3Stroke: "#2A1F18",
      };
    case "night":
      return {
        background: "#2A1F18",
        ring: "#F5E6C8",
        c1: "#E8A07A",
        c2: "#8BA583",
        c3: "#F5E6C8",
        c3Stroke: null,
      };
    case "terracotta":
    default:
      return {
        background: "#C85A3C",
        ring: "#FBF4E8",
        c1: "#F5E6C8",
        c2: "#E8A07A",
        c3: "#FBF4E8",
        c3Stroke: null,
      };
  }
}
