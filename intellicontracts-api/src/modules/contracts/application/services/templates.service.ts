import { Injectable, NotFoundException, Optional } from "@nestjs/common";
import { CacheService } from "../../../../shared/cache/cache.service";
import {
  ContractTemplate,
  CompiledDocument,
  TemplateClause,
  DefaultMilestone,
} from "../../domain/entities/contract-template.entity";

export interface ContractTemplateSummaryDto {
  readonly id: string;
  readonly version: string;
  readonly category: string;
  readonly canonicalCode: string;
  readonly title: string;
  readonly summary: string;
  readonly clausesCount: number;
}

export interface ContractTemplateDetailDto {
  readonly id: string;
  readonly version: string;
  readonly category: string;
  readonly canonicalCode: string;
  readonly title: string;
  readonly summary: string;
  readonly reunidos: string;
  readonly exponen: string;
  readonly clauses: readonly TemplateClause[];
  readonly defaultMilestones: readonly DefaultMilestone[];
}

const TEMPLATES_CATALOG: readonly ContractTemplate[] = [
  new ContractTemplate({
    id: "desarrollo-web-completo",
    version: "1.0.0",
    category: "SOFTWARE_DEVELOPMENT",
    canonicalCode: "CTR-2026-849",
    titles: {
      es: "Contrato Mercantil de Prestación de Servicios de Desarrollo de Software y Arquitectura Web",
      en: "Commercial Agreement for Full-Stack Software Development & System Architecture",
    },
    summaries: {
      es: "Desarrollo frontend, backend, microservicios, bases de datos y APIs REST con retención de propiedad intelectual estricta.",
      en: "Frontend, backend, microservices, databases, and REST APIs with strict intellectual property holdback.",
    },
    reunidos: {
      es: "En la ciudad de {city}, a {date}, comparecen de una parte {providerName}, titular del N.I.F./C.I.F. {providerTaxId}, en calidad de Prestador Tecnológico, y de otra parte {clientName}, titular del N.I.F./C.I.F. {clientTaxId}, en calidad de Cliente, reconociéndose recíprocamente la capacidad legal necesaria para el otorgamiento del presente contrato.",
      en: "In the city of {city}, on {date}, by and between {providerName}, Tax ID {providerTaxId}, as Technology Provider, and {clientName}, Tax ID {clientTaxId}, as Client, mutually acknowledging the requisite legal capacity to execute this binding agreement.",
    },
    exponen: {
      es: "I. Que el Prestador es especialista cualificado en ingeniería y arquitectura de software. II. Que el Cliente desea contratar los servicios de desarrollo descritos en las cláusulas de este contrato.",
      en: "I. That the Provider is a qualified specialist in software engineering and systems architecture. II. That the Client desires to engage the development services detailed in the clauses herein.",
    },
    clauses: [
      {
        number: 1,
        title: "Objeto y Alcance del Desarrollo",
        canonicalText:
          "El Prestador se compromete a realizar el diseño, implementación técnica y despliegue del sistema informático conforme a las especificaciones técnicas acordadas.",
        tags: ["SCOPE_CONTROL", "DELIVERABLES"],
      },
      {
        number: 2,
        title: "Retención de Propiedad Intelectual y Código Fuente",
        canonicalText:
          "La totalidad de los derechos morales y patrimoniales de explotación del software desarrollado, código fuente, ejecutables, diagramas y dependencias privativas, permanecerán bajo titularidad exclusiva del Prestador hasta la liquidación íntegra de la totalidad de los honorarios pactados.",
        tags: ["IP_HOLDBACK", "PROTECTION"],
      },
      {
        number: 3,
        title: "Custodia de Fondos y Liberación por Hitos",
        canonicalText:
          "Los pagos correspondientes a cada fase se liquidarán de acuerdo con la aprobación formal de cada hito verificable.",
        tags: ["PAYMENT_CUSTODY", "MILESTONES"],
      },
      {
        number: 4,
        title: "Protección Contra Desviación de Alcance (Scope Creep)",
        canonicalText:
          "Cualquier solicitud de modificación técnica, adición funcional o cambio de requerimientos que exceda el alcance estipulado requerirá una adenda formal firmada asimétricamente.",
        tags: ["SCOPE_CONTROL"],
      },
      {
        number: 5,
        title: "Ventana de Validación y Aceptación Tácita",
        canonicalText:
          "El Cliente dispondrá de un plazo improrrogable de 72 horas para auditar y reportar discrepancias. Transcurrido dicho plazo sin objeciones fehacientes, el hito se considerará aceptado a todos los efectos legales.",
        tags: ["TIMELINESS", "ACCEPTANCE"],
      },
      {
        number: 6,
        title: "Firma Electrónica y No Repudio Criptográfico",
        canonicalText:
          "Las partes otorgan plena validez probatoria a las firmas asimétricas generadas mediante el estándar ECDSA sobre curva P-256.",
        tags: ["CRYPTOGRAPHY", "EVIDENCE"],
      },
    ],
    defaultMilestones: [
      {
        title: "Hito 1: Scaffolding, Arquitectura Limpia y Pipeline CI/CD",
        deliverableCriteria:
          "Repositorio privado configurado, arquitectura desacoplada, pruebas unitarias mínimas y staging desplegado.",
        amountCents: 250000,
        currency: "EUR",
      },
      {
        title: "Hito 2: Módulos Core de Negocio, Autenticación y APIs REST",
        deliverableCriteria:
          "Lógica de dominio implementada, endpoints documentados y cobertura de seguridad OWASP Top 10.",
        amountCents: 350000,
        currency: "EUR",
      },
      {
        title:
          "Hito 3: Puesta en Producción, Entrega de Credenciales y Acta Final",
        deliverableCriteria:
          "Despliegue verificado en producción, entrega de claves maestras y firma del certificado de liberación de código.",
        amountCents: 200000,
        currency: "EUR",
      },
    ],
  }),
  new ContractTemplate({
    id: "cloud-devops-infra",
    version: "1.0.0",
    category: "CLOUD_DEVOPS",
    canonicalCode: "CTR-2026-912",
    titles: {
      es: "Contrato de Ingeniería DevOps, Infraestructura como Código (IaC) y Kubernetes",
      en: "Cloud Infrastructure as Code (IaC), Kubernetes & DevOps Engineering Agreement",
    },
    summaries: {
      es: "Automatización de infraestructura en AWS/GCP, clústeres Kubernetes, pipelines CI/CD y políticas de seguridad Zero-Trust.",
      en: "Infrastructure automation on AWS/GCP, Kubernetes clusters, CI/CD pipelines, and Zero-Trust cloud security policies.",
    },
    reunidos: {
      es: "En la ciudad de {city}, a {date}, comparecen de una parte {providerName}, con N.I.F./C.I.F. {providerTaxId}, Ingeniero Consultor Cloud, y de otra parte {clientName}, con N.I.F./C.I.F. {clientTaxId}.",
      en: "In the city of {city}, on {date}, by and between {providerName}, Tax ID {providerTaxId}, Cloud Consultant Engineer, and {clientName}, Tax ID {clientTaxId}.",
    },
    exponen: {
      es: "I. Que el Prestador cuenta con certificaciones avanzadas en arquitecturas cloud y seguridad en la nube. II. Que el Cliente precisa aprovisionar y securizar su infraestructura técnica.",
      en: "I. That the Provider maintains advanced certifications in cloud architecture and security. II. That the Client requires provisioning and securing its technical infrastructure.",
    },
    clauses: [
      {
        number: 1,
        title: "Alcance de la Automatización y Aprovisionamiento Cloud",
        canonicalText:
          "El Prestador implementará módulos declarativos de Infraestructura como Código y configurará clústeres de contenedores con alta disponibilidad.",
        tags: ["INFRASTRUCTURE", "IAC"],
      },
      {
        number: 2,
        title: "Retención de Módulos IaC y Políticas de Seguridad",
        canonicalText:
          "Los módulos de aprovisionamiento, scripts de automatización y plantillas de políticas permanecerán restringidos hasta la liquidación total de los honorarios.",
        tags: ["IP_HOLDBACK", "SECURITY"],
      },
      {
        number: 3,
        title: "Seguridad Zero-Trust y Gestión de Secretos",
        canonicalText:
          "Toda la arquitectura implementará rotación periódica de claves, aislamiento de redes y mínimo privilegio.",
        tags: ["SECURITY", "ZERO_TRUST"],
      },
      {
        number: 4,
        title: "Pruebas de Resiliencia y Recuperación ante Desastres",
        canonicalText:
          "El Prestador ejecutará pruebas de conmutación por error y entrega de manual de contingencia.",
        tags: ["DISASTER_RECOVERY"],
      },
    ],
    defaultMilestones: [
      {
        title: "Hito 1: Aprovisionamiento de Red VPC, IAM y Módulos Base",
        deliverableCriteria:
          "VPC multi-AZ con subredes privadas, políticas IAM restrictivas y estado remoto cifrado.",
        amountCents: 300000,
        currency: "USD",
      },
      {
        title:
          "Hito 2: Clúster Kubernetes, GitOps y Observabilidad Centralizada",
        deliverableCriteria:
          "Clúster operativo con escalado automático, pipelines GitOps y panel de métricas activado.",
        amountCents: 450000,
        currency: "USD",
      },
    ],
  }),
  new ContractTemplate({
    id: "mantenimiento-sla-soporte",
    version: "1.0.0",
    category: "MAINTENANCE_SLA",
    canonicalCode: "SLA-2026-403",
    titles: {
      es: "Acuerdo de Nivel de Servicio (SLA), Soporte Crítico y Mantenimiento Continuo de Software",
      en: "Critical Software Maintenance & Service Level Agreement (SLA)",
    },
    summaries: {
      es: "Soporte preventivo, correctivo y evolutivo con tiempos de respuesta garantizados, parches de seguridad y custodia de backups.",
      en: "Preventive, corrective, and evolutionary support with guaranteed response times, security patches, and backup custody.",
    },
    reunidos: {
      es: "En la ciudad de {city}, a {date}, comparecen de una parte {providerName}, con N.I.F./C.I.F. {providerTaxId}, y de otra parte {clientName}, con N.I.F./C.I.F. {clientTaxId}.",
      en: "In the city of {city}, on {date}, by and between {providerName}, Tax ID {providerTaxId}, and {clientName}, Tax ID {clientTaxId}.",
    },
    exponen: {
      es: "I. Que el Cliente opera una plataforma en producción con alta concurrencia. II. Que el Prestador ofrece garantías de soporte técnico y resolución de incidencias.",
      en: "I. That the Client operates a production platform with high concurrency. II. That the Provider provides technical support and incident resolution guarantees.",
    },
    clauses: [
      {
        number: 1,
        title: "Tiempos de Respuesta y Clasificación de Severidad (SLA)",
        canonicalText:
          "Las incidencias de Severidad 1 (Crítica) tendrán un tiempo máximo de respuesta de 30 minutos y resolución continua hasta su contención.",
        tags: ["SLA", "SUPPORT"],
      },
      {
        number: 2,
        title: "Compromiso de Disponibilidad del 99.9%",
        canonicalText:
          "El Prestador auditará la disponibilidad mensual y aplicará penalizaciones proporcionales en caso de incumplimiento imputable.",
        tags: ["UPTIME", "GUARANTEE"],
      },
      {
        number: 3,
        title: "Actualizaciones de Seguridad y Parches de Vulnerabilidades",
        canonicalText:
          "Todo parche para CVE de severidad alta o crítica será desplegado en un plazo no superior a 24 horas tras su publicación.",
        tags: ["PATCHING", "OWASP"],
      },
    ],
    defaultMilestones: [
      {
        title: "Periodo Mensual de Cobertura SLA - Mes en Curso",
        deliverableCriteria:
          "Disponibilidad comprobada >= 99.9%, informe mensual de incidencias y parches de seguridad aplicados.",
        amountCents: 180000,
        currency: "EUR",
      },
    ],
  }),
];

@Injectable()
export class TemplatesService {
  constructor(@Optional() private readonly cacheService?: CacheService) {}

  async getTemplates(
    locale: string = "es",
  ): Promise<ContractTemplateSummaryDto[]> {
    const cacheKey = `templates:summary:${locale}`;
    if (this.cacheService) {
      const cached = await this.cacheService.get<ContractTemplateSummaryDto[]>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const result = TEMPLATES_CATALOG.map((tpl) => ({
      id: tpl.id,
      version: tpl.version,
      category: tpl.category,
      canonicalCode: tpl.canonicalCode,
      title: tpl.getTitle(locale),
      summary: tpl.getSummary(locale),
      clausesCount: tpl.clauses.length,
    }));

    if (this.cacheService) {
      await this.cacheService.set(cacheKey, result, 3600);
    }

    return result;
  }

  async getTemplateById(
    id: string,
    locale: string = "es",
  ): Promise<ContractTemplateDetailDto> {
    const cacheKey = `templates:detail:${id}:${locale}`;
    if (this.cacheService) {
      const cached = await this.cacheService.get<ContractTemplateDetailDto>(cacheKey);
      if (cached) {
        return cached;
      }
    }

    const template = TEMPLATES_CATALOG.find((tpl) => tpl.id === id);
    if (!template) {
      throw new NotFoundException(`Template with ID '${id}' was not found.`);
    }

    const result: ContractTemplateDetailDto = {
      id: template.id,
      version: template.version,
      category: template.category,
      canonicalCode: template.canonicalCode,
      title: template.getTitle(locale),
      summary: template.getSummary(locale),
      reunidos: template.getReunidos(locale),
      exponen: template.getExponen(locale),
      clauses: template.clauses,
      defaultMilestones: template.defaultMilestones,
    };

    if (this.cacheService) {
      await this.cacheService.set(cacheKey, result, 3600);
    }

    return result;
  }

  async compilePreview(
    id: string,
    variables: Record<string, string>,
    locale: string = "es",
  ): Promise<CompiledDocument> {
    const template = TEMPLATES_CATALOG.find((tpl) => tpl.id === id);
    if (!template) {
      throw new NotFoundException(`Template with ID '${id}' was not found.`);
    }

    return template.compile(variables, locale);
  }
}
