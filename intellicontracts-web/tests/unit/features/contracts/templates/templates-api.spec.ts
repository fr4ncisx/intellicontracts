import { describe, it, expect, afterEach } from "bun:test";
import { fetchTemplates } from "../../../../../src/features/contracts/services/templates.api";

describe("Templates API Client (SSR & Resilience)", () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it("should return parsed templates when backend API responds successfully", async () => {
    const mockSummaries = [{ id: "desarrollo-web-completo" }];
    const mockDetail = {
      id: "desarrollo-web-completo",
      version: "1.0.0",
      category: "SOFTWARE_DEVELOPMENT",
      canonicalCode: "CTR-2026-849",
      title: "Contrato Mercantil de Software",
      summary: "Desarrollo frontend y backend",
      reunidos: "En Madrid...",
      exponen: "I. Que el Prestador...",
      clauses: [{ number: 1, title: "Objeto", canonicalText: "...", tags: [] }],
      defaultMilestones: [
        { title: "Hito 1", deliverableCriteria: "MVP", amountCents: 100000, currency: "EUR" },
      ],
    };

    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const urlStr = String(input);
      if (urlStr.includes("/templates?")) {
        return new Response(JSON.stringify(mockSummaries), {
          status: 200,
          headers: { "Content-Type": "application/json" },
        });
      }
      return new Response(JSON.stringify(mockDetail), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }) as unknown as typeof fetch;

    const templates = await fetchTemplates("es");
    expect(templates).toBeDefined();
    expect(templates.length).toBe(1);
    expect(templates[0]?.canonicalCode).toBe("CTR-2026-849");
    expect(templates[0]?.clauses.length).toBe(1);
  });

  it("should return empty array gracefully when backend API fails or is unreachable", async () => {
    globalThis.fetch = (async () => {
      throw new Error("Backend connection refused");
    }) as unknown as typeof fetch;

    const templates = await fetchTemplates("en");
    expect(templates).toBeDefined();
    expect(Array.isArray(templates)).toBe(true);
    expect(templates.length).toBe(0);
  });
});
