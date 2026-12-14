import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#08090a",
          position: "relative",
        }}
      >
        {/* corner brackets */}
        <div style={{ position: "absolute", top: 50, left: 50, width: 60, height: 60, borderTop: "5px solid #ff3b3b", borderLeft: "5px solid #ff3b3b" }} />
        <div style={{ position: "absolute", top: 50, right: 50, width: 60, height: 60, borderTop: "5px solid #ff3b3b", borderRight: "5px solid #ff3b3b" }} />
        <div style={{ position: "absolute", bottom: 50, left: 50, width: 60, height: 60, borderBottom: "5px solid #ff3b3b", borderLeft: "5px solid #ff3b3b" }} />
        <div style={{ position: "absolute", bottom: 50, right: 50, width: 60, height: 60, borderBottom: "5px solid #ff3b3b", borderRight: "5px solid #ff3b3b" }} />

        <div style={{ display: "flex", alignItems: "center", gap: 16, marginBottom: 28 }}>
          <div style={{ width: 20, height: 20, borderRadius: "50%", background: "#ff3b3b" }} />
          <div style={{ color: "#ff3b3b", fontSize: 32, fontWeight: 700, letterSpacing: 4 }}>
            LIVE
          </div>
        </div>

        <div
          style={{
            color: "#e7e6e2",
            fontSize: 88,
            fontWeight: 700,
            letterSpacing: 10,
            display: "flex",
          }}
        >
          ALL EYES ON ME
        </div>

        <div style={{ color: "#7a7d82", fontSize: 30, marginTop: 24, display: "flex" }}>
          a live desk-cam · now-playing sync · ask-me-anything chatbot
        </div>
      </div>
    ),
    { ...size }
  );
}
