import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#7469e8",
        }}
      >
        <div style={{ color: "#ffffff", fontSize: 90, fontWeight: 700, fontFamily: "sans-serif" }}>
          A
        </div>
      </div>
    ),
    { ...size }
  );
}
