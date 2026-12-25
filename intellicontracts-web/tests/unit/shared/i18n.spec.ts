import { describe, it, expect } from "bun:test";
import { es } from "../../../src/shared/i18n/locales/es";
import { en } from "../../../src/shared/i18n/locales/en";
import type { Dictionary } from "../../../src/shared/i18n/types";

function compareObjectKeys(
  objA: Record<string, unknown>,
  objB: Record<string, unknown>,
  path = "",
): void {
  const keysA = Object.keys(objA).sort();
  const keysB = Object.keys(objB).sort();

  expect(keysA).toEqual(keysB);

  for (const key of keysA) {
    const valA = objA[key];
    const valB = objB[key];
    const currentPath = path ? `${path}.${key}` : key;

    expect(typeof valA).toBe(typeof valB);

    if (typeof valA === "object" && valA !== null) {
      compareObjectKeys(
        valA as Record<string, unknown>,
        valB as Record<string, unknown>,
        currentPath,
      );
    } else {
      expect(typeof valA).toBe("string");
      expect((valA as string).length).toBeGreaterThan(0);
      expect((valB as string).length).toBeGreaterThan(0);
    }
  }
}

describe("Internationalization (i18n) Engine", () => {
  it("must have strict 100% key parity between Spanish and English dictionaries", () => {
    compareObjectKeys(
      es as unknown as Record<string, unknown>,
      en as unknown as Record<string, unknown>,
    );
  });

  it("must contain translations for all critical modules", () => {
    const modules: (keyof Dictionary)[] = [
      "common",
      "nav",
      "hero",
      "auth",
      "contracts",
      "drafting",
      "signing",
      "verify",
      "keys",
      "errors",
    ];

    for (const mod of modules) {
      expect(es[mod]).toBeDefined();
      expect(en[mod]).toBeDefined();
      expect(Object.keys(es[mod]).length).toBeGreaterThan(0);
    }
  });

  it("must have non-empty values for all error and auth messages", () => {
    expect(es.auth.signInTitle.trim().length).toBeGreaterThan(0);
    expect(en.auth.signInTitle.trim().length).toBeGreaterThan(0);
    expect(es.errors.notFoundTitle).toContain("404");
    expect(en.errors.notFoundTitle).toContain("404");
  });

  it("must contain differentiated localized titles for all application routes", () => {
    const titleKeys = Object.keys(es.titles) as (keyof Dictionary["titles"])[];
    expect(titleKeys.length).toBeGreaterThanOrEqual(19);

    for (const key of titleKeys) {
      expect(es.titles[key].length).toBeGreaterThan(0);
      expect(en.titles[key].length).toBeGreaterThan(0);
      expect(es.titles[key]).not.toEqual(en.titles[key]);
    }

    expect(es.titles.login).toBe("Iniciar Sesión");
    expect(en.titles.login).toBe("Sign In");
    expect(es.titles.register).toBe("Crear Cuenta");
    expect(en.titles.register).toBe("Create Account");
    expect(es.titles.contracts).toBe("Bóveda de Contratos");
    expect(en.titles.contracts).toBe("Contracts Vault");
    expect(es.titles.verify).toBe("Verificador de Contratos");
    expect(en.titles.verify).toBe("Contract Verifier");
  });

  it("must ensure all route titles are concise and within UX length constraints (<= 30 chars)", () => {
    const titleKeys = Object.keys(es.titles) as (keyof Dictionary["titles"])[];
    for (const key of titleKeys) {
      expect(es.titles[key].length).toBeLessThanOrEqual(30);
      expect(en.titles[key].length).toBeLessThanOrEqual(30);
    }
  });
});
