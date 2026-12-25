import { describe, it, expect, beforeEach } from "bun:test";
import { TemplatesController } from "../../../../../../src/modules/contracts/presentation/controllers/templates.controller";
import { TemplatesService } from "../../../../../../src/modules/contracts/application/services/templates.service";

describe("TemplatesController", () => {
  let controller: TemplatesController;
  let service: TemplatesService;

  beforeEach(() => {
    service = new TemplatesService();
    controller = new TemplatesController(service);
  });

  it("should get all active templates via GET /api/v1/contracts/templates", async () => {
    const result = await controller.getAllTemplates("es");
    expect(result).toBeDefined();
    expect(result.length).toBeGreaterThanOrEqual(3);
  });

  it("should get specific template by id via GET /api/v1/contracts/templates/:id", async () => {
    const result = await controller.getTemplateById("desarrollo-web-completo", "es");
    expect(result.id).toBe("desarrollo-web-completo");
    expect(result.clauses.length).toBeGreaterThan(0);
  });

  it("should compile preview via POST /api/v1/contracts/templates/:id/preview", async () => {
    const result = await controller.compilePreview(
      "desarrollo-web-completo",
      {
        variables: {
          providerName: "Alex Rivera",
          clientName: "Global Solutions Corp",
        },
      },
      "es",
    );

    expect(result.canonicalHashSha256).toBeDefined();
    expect(result.reunidos).toContain("Alex Rivera");
  });
});
