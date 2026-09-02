import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const size = Number(searchParams.get("size") ?? 512);
  const maskable = searchParams.get("maskable") === "1";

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
          borderRadius: maskable ? 0 : size * 0.22,
        }}
      >
        <div
          style={{
            color: "#ffffff",
            fontSize: size * (maskable ? 0.36 : 0.5),
            fontWeight: 700,
            fontFamily: "sans-serif",
          }}
        >
          A
        </div>
      </div>
    ),
    { width: size, height: size }
  );
}
