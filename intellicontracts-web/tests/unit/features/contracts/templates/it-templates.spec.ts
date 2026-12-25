import { describe, it, expect } from "bun:test";
import {
  getTemplateById,
  getTemplatesByLocale,
  IT_TEMPLATES,
  IT_TEMPLATES_ES,
  IT_TEMPLATES_EN,
  getCategoryLabel,
} from "../../../../../src/features/contracts/templates/it-templates";

describe("IT Templates Catalog & Localization", () => {
  it("must expose all 6 specialized IT templates in both languages", () => {
    expect(IT_TEMPLATES).toHaveLength(6);
    expect(IT_TEMPLATES_EN).toHaveLength(6);
    expect(IT_TEMPLATES_ES).toHaveLength(6);
  });

  it("must retrieve templates by ID in English and Spanish", () => {
    const webDevEn = getTemplateById("web-development", "en");
    expect(webDevEn).toBeDefined();
    expect(webDevEn?.title).toBe("Full-Stack Web Development");

    const webDevEs = getTemplateById("web-development", "es");
    expect(webDevEs).toBeDefined();
    expect(webDevEs?.title).toBe("Desarrollo Web Full-Stack");

    const codeAudit = getTemplateById("code-audit", "en");
    expect(codeAudit).toBeDefined();
    expect(codeAudit?.category).toBe("CODE_AUDIT");

    const mobileApp = getTemplateById("mobile-app", "en");
    expect(mobileApp).toBeDefined();
    expect(mobileApp?.category).toBe("MOBILE_APP");

    const dbArch = getTemplateById("database-architecture", "es");
    expect(dbArch).toBeDefined();
    expect(dbArch?.category).toBe("DATABASE_ARCHITECTURE");
  });

  it("must return undefined for an invalid template ID", () => {
    const invalidTemplate = getTemplateById("non-existent-template");
    expect(invalidTemplate).toBeUndefined();
  });

  it("must provide human-readable category labels without enum leakages", () => {
    expect(getCategoryLabel("WEB_DEVELOPMENT", "es")).toBe("Desarrollo Web & SaaS");
    expect(getCategoryLabel("WEB_DEVELOPMENT", "en")).toBe("Web & SaaS Development");
    expect(getCategoryLabel("DATABASE_ARCHITECTURE", "es")).toBe("Arquitectura de Bases de Datos");
    expect(getCategoryLabel("DATABASE_ARCHITECTURE", "en")).toBe("Database Architecture & Optimization");
  });

  it("must include a mandatory IP Holdback clause in every template across all locales", () => {
    const allTemplates = [
      ...getTemplatesByLocale("en"),
      ...getTemplatesByLocale("es"),
    ];

    allTemplates.forEach((template) => {
      const hasIpHoldbackClause = template.clauses.some(
        (clause) =>
          clause.title.includes("Intellectual Property") ||
          clause.title.includes("IP Holdback") ||
          clause.title.includes("Propiedad Intelectual"),
      );
      expect(hasIpHoldbackClause).toBe(true);
      expect(template.clauses.length).toBeGreaterThanOrEqual(2);
    });
  });
});
