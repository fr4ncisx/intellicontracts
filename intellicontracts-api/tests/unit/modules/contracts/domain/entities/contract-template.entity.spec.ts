import { describe, it, expect } from "bun:test";
import { ContractTemplate } from "../../../../../../src/modules/contracts/domain/entities/contract-template.entity";

describe("ContractTemplate Domain Entity", () => {
  const sampleTemplateData = {
    id: "fullstack-dev-agreement",
    version: "1.0.0",
    category: "SOFTWARE_DEVELOPMENT",
    canonicalCode: "CTR-DEV-001",
    titles: {
      es: "Contrato Mercantil de Desarrollo de Software Full-Stack",
      en: "Software Engineering & Architecture Agreement",
    },
    summaries: {
      es: "Desarrollo frontend, backend, APIs y pipelines con retención de código fuente.",
      en: "Full-stack development, cloud architecture, and source code holdback.",
    },
    reunidos: {
      es: "En la ciudad de {city}, a {date}, comparecen de una parte {providerName}, con identificación {providerTaxId}, y de otra parte {clientName}, con identificación {clientTaxId}.",
      en: "In the city of {city}, on {date}, between {providerName}, Tax ID {providerTaxId}, and {clientName}, Tax ID {clientTaxId}.",
    },
    exponen: {
      es: "I. Que el Prestador es especialista en ingeniería de software. II. Que el Cliente desea encargar los servicios.",
      en: "I. Whereas the Provider is an expert software engineer. II. Whereas the Client desires such services.",
    },
    clauses: [
      {
        number: 1,
        title: "Objeto del Contrato",
        canonicalText: "El Prestador se compromete a diseñar la solución acordada para el Cliente.",
        tags: ["SCOPE_CONTROL"],
      },
      {
        number: 2,
        title: "Retención de Propiedad Intelectual",
        canonicalText: "El código fuente permanece bajo custodia hasta liquidación total.",
        tags: ["IP_HOLDBACK", "PAYMENT_PROTECTION"],
      },
    ],
    defaultMilestones: [
      {
        title: "Fase 1: Arquitectura Core",
        deliverableCriteria: "CI/CD y entorno staging desplegado.",
        amountCents: 250000,
        currency: "EUR",
      },
    ],
  };

  it("should create a template instance and access localized attributes", () => {
    const template = new ContractTemplate(sampleTemplateData);
    expect(template.id).toBe("fullstack-dev-agreement");
    expect(template.version).toBe("1.0.0");
    expect(template.getTitle("es")).toContain("Desarrollo de Software");
    expect(template.getTitle("en")).toContain("Software Engineering");
    expect(template.getSummary("es")).toContain("retención");
  });

  it("should compile template variables into canonical text and compute hash", () => {
    const template = new ContractTemplate(sampleTemplateData);
    const compiled = template.compile(
      {
        city: "Madrid",
        date: "2026-09-12",
        providerName: "Elena Rostova",
        providerTaxId: "B-88776655",
        clientName: "TechCorp S.L.",
        clientTaxId: "A-11223344",
      },
      "es",
    );

    expect(compiled.reunidos).toContain("Madrid");
    expect(compiled.reunidos).toContain("Elena Rostova");
    expect(compiled.reunidos).toContain("TechCorp S.L.");
    expect(compiled.canonicalHashSha256).toHaveLength(64);
    expect(compiled.clauses).toHaveLength(2);
  });

  it("should sanitize malicious script tags inside variables to prevent XSS", () => {
    const template = new ContractTemplate(sampleTemplateData);
    const compiled = template.compile(
      {
        city: "<script>alert('xss')</script>Barcelona",
        date: "2026-09-12",
        providerName: "Elena <img src=x onerror=alert(1)>",
        providerTaxId: "B-88776655",
        clientName: "TechCorp",
        clientTaxId: "A-11223344",
      },
      "es",
    );

    expect(compiled.reunidos).not.toContain("<script>");
    expect(compiled.reunidos).not.toContain("onerror=");
    expect(compiled.reunidos).toContain("&lt;script&gt;");
  });
});
