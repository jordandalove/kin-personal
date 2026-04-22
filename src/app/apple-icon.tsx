import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/**
 * Apple touch icon — 180×180, solid edge-to-edge cream. iOS rounds the
 * corners itself, so we deliberately don't pre-round the square.
 */
export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#FBF4E8",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <svg
          width="130"
          height="130"
          viewBox="0 0 80 80"
          xmlns="http://www.w3.org/2000/svg"
        >
          <g transform="translate(40, 40)">
            <circle
              cx="0"
              cy="0"
              r="36"
              fill="none"
              stroke="#2A1F18"
              strokeWidth="2.5"
            />
            <circle cx="-12" cy="-7" r="11" fill="#C85A3C" />
            <circle cx="9" cy="-9" r="9.5" fill="#8BA583" />
            <circle
              cx="0"
              cy="8"
              r="8.5"
              fill="#F5E6C8"
              stroke="#2A1F18"
              strokeWidth="1.5"
            />
          </g>
        </svg>
      </div>
    ),
    size
  );
}
