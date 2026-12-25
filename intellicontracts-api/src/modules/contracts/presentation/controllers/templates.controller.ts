import { Controller, Get, Post, Param, Query, Body } from "@nestjs/common";
import {
  TemplatesService,
  ContractTemplateSummaryDto,
  ContractTemplateDetailDto,
} from "../../application/services/templates.service";
import { CompiledDocument } from "../../domain/entities/contract-template.entity";

export interface CompilePreviewBodyDto {
  readonly variables?: Record<string, string>;
}

@Controller("contracts/templates")
export class TemplatesController {
  constructor(private readonly templatesService: TemplatesService) {}

  @Get()
  async getAllTemplates(
    @Query("locale") locale?: string,
  ): Promise<ContractTemplateSummaryDto[]> {
    return this.templatesService.getTemplates(locale || "es");
  }

  @Get(":id")
  async getTemplateById(
    @Param("id") id: string,
    @Query("locale") locale?: string,
  ): Promise<ContractTemplateDetailDto> {
    return this.templatesService.getTemplateById(id, locale || "es");
  }

  @Post(":id/preview")
  async compilePreview(
    @Param("id") id: string,
    @Body() body: CompilePreviewBodyDto,
    @Query("locale") locale?: string,
  ): Promise<CompiledDocument> {
    return this.templatesService.compilePreview(
      id,
      body.variables || {},
      locale || "es",
    );
  }
}
