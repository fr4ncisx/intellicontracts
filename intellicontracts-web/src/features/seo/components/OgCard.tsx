import React from "react";

export function OgCard() {
  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "60px 80px",
        background:
          "linear-gradient(135deg, #020617 0%, #0f172a 50%, #1e1b4b 100%)",
        color: "#f8fafc",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
        <div
          style={{
            width: "56px",
            height: "56px",
            borderRadius: "16px",
            background: "linear-gradient(135deg, #2563eb, #10b981)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            boxShadow: "0 10px 25px rgba(37, 99, 235, 0.4)",
          }}
        >
          <svg
            width="32"
            height="32"
            viewBox="0 0 24 24"
            fill="none"
            stroke="#ffffff"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </div>
        <span
          style={{
            fontSize: "36px",
            fontWeight: 900,
            letterSpacing: "-0.03em",
            color: "#ffffff",
          }}
        >
          IntelliContracts
        </span>
        <span
          style={{
            fontSize: "14px",
            fontWeight: 700,
            padding: "6px 14px",
            borderRadius: "9999px",
            background: "rgba(16, 185, 129, 0.15)",
            color: "#34d399",
            border: "1px solid rgba(52, 211, 153, 0.3)",
            textTransform: "uppercase",
            letterSpacing: "0.08em",
          }}
        >
          v1.0 Production
        </span>
      </div>

      <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
        <h1
          style={{
            fontSize: "56px",
            fontWeight: 900,
            lineHeight: 1.1,
            letterSpacing: "-0.04em",
            margin: 0,
            color: "#f8fafc",
          }}
        >
          Zero-Knowledge Smart Contract Infrastructure
        </h1>
        <p
          style={{
            fontSize: "24px",
            color: "#94a3b8",
            lineHeight: 1.4,
            margin: 0,
            maxWidth: "950px",
          }}
        >
          Cryptographically verifiable agreements for tech professionals.
          In-browser ECDSA P-256 signatures, deterministic RFC 8785 hashing, and
          automated IP holdback.
        </p>
      </div>

      <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 18px",
            borderRadius: "12px",
            background: "rgba(255, 255, 255, 0.06)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            fontSize: "16px",
            fontWeight: 600,
            color: "#cbd5e1",
          }}
        >
          RFC 8785 JSON Canonicalization
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 18px",
            borderRadius: "12px",
            background: "rgba(255, 255, 255, 0.06)",
            border: "1px solid rgba(255, 255, 255, 0.12)",
            fontSize: "16px",
            fontWeight: 600,
            color: "#cbd5e1",
          }}
        >
          WebCrypto ECDSA P-256
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "8px",
            padding: "10px 18px",
            borderRadius: "12px",
            background: "rgba(16, 185, 129, 0.12)",
            border: "1px solid rgba(16, 185, 129, 0.25)",
            fontSize: "16px",
            fontWeight: 600,
            color: "#34d399",
          }}
        >
          IP Ownership Holdback
        </div>
      </div>
    </div>
  );
}
