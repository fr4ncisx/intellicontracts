import { describe, it, expect, beforeEach } from "bun:test";
import { TemplatesService } from "../../../../../../src/modules/contracts/application/services/templates.service";

describe("TemplatesService Application Service", () => {
  let service: TemplatesService;

  beforeEach(() => {
    service = new TemplatesService();
  });

  it("should return list of standard IT contract templates for Spanish locale", async () => {
    const templates = await service.getTemplates("es");
    expect(templates.length).toBeGreaterThanOrEqual(3);
    const ids = templates.map((t) => t.id);
    expect(ids).toContain("desarrollo-web-completo");
    expect(ids).toContain("cloud-devops-infra");
    expect(ids).toContain("mantenimiento-sla-soporte");
  });

  it("should return localized templates for English locale", async () => {
    const templates = await service.getTemplates("en");
    expect(templates.length).toBeGreaterThanOrEqual(3);
    const devTemplate = templates.find((t) => t.id === "desarrollo-web-completo");
    expect(devTemplate?.title).toContain("Full-Stack Software Development");
  });

  it("should return detailed template by id with default milestones and clauses", async () => {
    const template = await service.getTemplateById("desarrollo-web-completo", "es");
    expect(template.id).toBe("desarrollo-web-completo");
    expect(template.clauses.length).toBeGreaterThanOrEqual(5);
    expect(template.defaultMilestones.length).toBeGreaterThanOrEqual(2);
  });

  it("should throw NotFoundException for unknown template id", async () => {
    await expect(service.getTemplateById("non-existent-template-id")).rejects.toThrow();
  });

  it("should compile preview and return canonical document with SHA-256 hash", async () => {
    const preview = await service.compilePreview("desarrollo-web-completo", {
      providerName: "Lucas Morales",
      providerTaxId: "ES-B99887766",
      clientName: "HexaCloud S.A.",
      clientTaxId: "ES-A11223344",
      city: "Valencia",
      date: "12 de septiembre de 2026",
    }, "es");

    expect(preview.title).toContain("Desarrollo de Software");
    expect(preview.reunidos).toContain("Lucas Morales");
    expect(preview.reunidos).toContain("HexaCloud S.A.");
    expect(preview.canonicalHashSha256).toHaveLength(64);
    expect(preview.clauses.length).toBeGreaterThanOrEqual(5);
  });
});
