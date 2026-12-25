export interface ContractClause {
  readonly id: string;
  readonly title: string;
  readonly bodyMarkdown: string;
}

export type ContractCategory =
  | "WEB_DEVELOPMENT"
  | "MOBILE_APP"
  | "DEVOPS_CLOUD"
  | "CODE_AUDIT"
  | "SLA_MAINTENANCE"
  | "DATABASE_ARCHITECTURE";

export interface ContractTemplate {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly category: ContractCategory;
  readonly language?: "es" | "en";
  readonly clauses: readonly ContractClause[];
}

export const CATEGORY_LABELS_ES: Record<string, string> = {
  WEB_DEVELOPMENT: "Desarrollo Web & SaaS",
  DEVOPS_CLOUD: "Cloud & DevOps SRE",
  SLA_MAINTENANCE: "Mantenimiento & SLA",
  CODE_AUDIT: "Auditoría de Código",
  MOBILE_APP: "Desarrollo Mobile",
  DATABASE_ARCHITECTURE: "Arquitectura de Bases de Datos",
  IT_SERVICE: "Servicios de TI",
};

export const CATEGORY_LABELS_EN: Record<string, string> = {
  WEB_DEVELOPMENT: "Web & SaaS Development",
  DEVOPS_CLOUD: "Cloud & DevOps SRE",
  SLA_MAINTENANCE: "SLA & Maintenance",
  CODE_AUDIT: "Code Audit & Security",
  MOBILE_APP: "Mobile Applications",
  DATABASE_ARCHITECTURE: "Database Architecture & Optimization",
  IT_SERVICE: "IT Services",
};

export function getCategoryLabel(
  category: string,
  locale: "es" | "en" = "en",
): string {
  const map = locale === "es" ? CATEGORY_LABELS_ES : CATEGORY_LABELS_EN;
  const match = map[category];
  if (match) {
    return match;
  }
  return category
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

export const IT_TEMPLATES_EN: readonly ContractTemplate[] = [
  {
    id: "web-development",
    title: "Full-Stack Web Development",
    description:
      "Standard contract for building modern web applications with frontend, backend, and API requirements.",
    category: "WEB_DEVELOPMENT",
    language: "en",
    clauses: [
      {
        id: "clause-web-1",
        title: "Scope of Work & Change Management",
        bodyMarkdown:
          "The Developer agrees to build the software application according to the agreed technical specifications. Any requirement outside this documented scope requires a separate cryptographically signed Addendum.",
      },
      {
        id: "clause-web-2",
        title: "Intellectual Property Holdback",
        bodyMarkdown:
          "All moral and economic intellectual property rights, source code copyrights, and production deployment licenses remain the exclusive property of the Developer until the receipt and bank clearance of 100% of the agreed milestone funds.",
      },
    ],
  },
  {
    id: "devops-cloud",
    title: "DevOps & Cloud Architecture",
    description:
      "Infrastructure setup, automated CI/CD pipelines, Kubernetes orchestration, and cloud architecture.",
    category: "DEVOPS_CLOUD",
    language: "en",
    clauses: [
      {
        id: "clause-devops-1",
        title: "Infrastructure Costs & Direct Cloud Billing",
        bodyMarkdown:
          "The Client is strictly and directly responsible for all third-party cloud infrastructure consumption costs (AWS, GCP, Azure). The Developer holds zero financial liability for cloud resource usage or overages.",
      },
      {
        id: "clause-devops-2",
        title: "Access Credentials & Least-Privilege IAM",
        bodyMarkdown:
          "The Client must grant least-privilege IAM roles and access tokens required for the delivery of infrastructure as code. Developer shall not store or retain cloud root credentials.",
      },
      {
        id: "clause-devops-3",
        title: "Intellectual Property Holdback on IaC Scripts",
        bodyMarkdown:
          "Terraform manifests, Helm charts, and deployment automation pipelines remain under Developer IP Holdback until the complete settlement of all agreed infrastructure milestones.",
      },
    ],
  },
  {
    id: "sla-maintenance",
    title: "Monthly SLA & Retainer Support",
    description:
      "Ongoing software maintenance, patch management, security monitoring, and guaranteed response times.",
    category: "SLA_MAINTENANCE",
    language: "en",
    clauses: [
      {
        id: "clause-sla-1",
        title: "Guaranteed Incident Response Windows",
        bodyMarkdown:
          "The Developer guarantees response within 1 hour for P1 critical outages, 4 hours for P2 major degradations, and next-business-day for P3 minor defects during agreed coverage hours.",
      },
      {
        id: "clause-sla-2",
        title: "Advance Monthly Retainer Billing",
        bodyMarkdown:
          "Monthly support hours are billed in advance on the 1st of each calendar month. Unused hours do not roll over to subsequent billing cycles.",
      },
      {
        id: "clause-sla-3",
        title: "Immediate Service Suspension on Payment Default",
        bodyMarkdown:
          "Failure to remit monthly retainer payments within 5 business days triggers immediate suspension of SLA monitoring, incident response, and patch delivery.",
      },
      {
        id: "clause-sla-4",
        title: "Intellectual Property Holdback on Custom Patches & Automation",
        bodyMarkdown:
          "All custom automation scripts, hotfixes, monitoring dashboards, and internal tooling developed under this maintenance agreement remain under Developer IP Holdback until monthly invoices are cleared.",
      },
    ],
  },
  {
    id: "code-audit",
    title: "Security Audit & Code Review",
    description:
      "Static analysis, dependency vulnerability scanning, architecture review, and cryptographic assessment.",
    category: "CODE_AUDIT",
    language: "en",
    clauses: [
      {
        id: "clause-audit-1",
        title: "Confidentiality & Non-Disclosure of Vulnerabilities",
        bodyMarkdown:
          "All proprietary code, system architectures, and discovered security vulnerabilities will remain strictly confidential under non-disclosure obligations.",
      },
      {
        id: "clause-audit-2",
        title: "Remediation Scope & Independent Contracting",
        bodyMarkdown:
          "The delivery consists solely of the technical vulnerability audit report and executive summary. Implementation of fixes or architectural refactoring requires a separate scoped contract.",
      },
      {
        id: "clause-audit-3",
        title: "Intellectual Property Holdback on Audit Reports",
        bodyMarkdown:
          "The formal signed and certified Security Assessment Report remains the exclusive property of the Auditor under IP Holdback until 100% of audit fees are fully settled.",
      },
    ],
  },
  {
    id: "mobile-app",
    title: "Mobile App Development (iOS & Android)",
    description:
      "Cross-platform or native mobile application engineering, store submission preparation, and release management.",
    category: "MOBILE_APP",
    language: "en",
    clauses: [
      {
        id: "clause-mobile-1",
        title: "Store Submission & Policy Compliance",
        bodyMarkdown:
          "The Developer guarantees technical adherence to Apple App Store and Google Play guidelines at delivery. Rejections arising from client business model, trademarks, or third-party store policy shifts do not delay milestone clearance.",
      },
      {
        id: "clause-mobile-2",
        title: "Intellectual Property Holdback on Release Binaries",
        bodyMarkdown:
          "Distribution certificates, release keystores, compiled binaries (.ipa and .aab), and underlying repository access remain under Developer IP Holdback until the final release milestone is 100% funded and cleared.",
      },
    ],
  },
  {
    id: "database-architecture",
    title: "Database Architecture & Cloud Migration",
    description:
      "High-availability schema design, sharding, indexing, ETL pipelines, and zero-downtime database migration.",
    category: "DATABASE_ARCHITECTURE",
    language: "en",
    clauses: [
      {
        id: "clause-db-1",
        title: "Zero-Downtime Migration & Data Integrity SLA",
        bodyMarkdown:
          "The Data Architect will perform staging rehearsals and execute zero-downtime database migrations with automated rollback procedures. The Client maintains responsibility for verifying pre-migration backups.",
      },
      {
        id: "clause-db-2",
        title: "Intellectual Property Holdback on Schema DDL & ETL Pipelines",
        bodyMarkdown:
          "All custom database schemas, DDL scripts, migration triggers, query optimization scripts, and ETL extractors remain the exclusive property of the Data Architect under IP Holdback until 100% contract milestone liquidation.",
      },
    ],
  },
];

export const IT_TEMPLATES_ES: readonly ContractTemplate[] = [
  {
    id: "web-development",
    title: "Desarrollo Web Full-Stack",
    description:
      "Contrato profesional para aplicaciones web modernas con arquitectura frontend, backend y APIs.",
    category: "WEB_DEVELOPMENT",
    language: "es",
    clauses: [
      {
        id: "clause-web-1",
        title: "Alcance Técnico y Control de Cambios",
        bodyMarkdown:
          "El Desarrollador ejecutará la aplicación de software de acuerdo con las especificaciones técnicas estipuladas. Cualquier requerimiento fuera de este alcance requiere un Addendum firmado criptográficamente.",
      },
      {
        id: "clause-web-2",
        title: "Retención de Propiedad Intelectual (IP Holdback)",
        bodyMarkdown:
          "Todos los derechos morales y patrimoniales de propiedad intelectual, derechos de autor sobre el código fuente y licencias de despliegue permanecen bajo propiedad exclusiva del Desarrollador hasta la acreditación bancaria del 100% de los fondos acordados.",
      },
    ],
  },
  {
    id: "devops-cloud",
    title: "Infraestructura Cloud y DevOps SRE",
    description:
      "Aprovisionamiento de infraestructura, pipelines CI/CD, clusters Kubernetes y arquitectura en la nube.",
    category: "DEVOPS_CLOUD",
    language: "es",
    clauses: [
      {
        id: "clause-devops-1",
        title: "Costos de Infraestructura y Facturación Directa",
        bodyMarkdown:
          "El Cliente es directa y exclusivamente responsable por el pago de consumo de nube a terceros (AWS, GCP, Azure). El Desarrollador no asume responsabilidad financiera por cargos de infraestructura.",
      },
      {
        id: "clause-devops-2",
        title: "Accesos y Políticas de Privilegio Mínimo (IAM)",
        bodyMarkdown:
          "El Cliente proveerá roles IAM restringidos bajo el principio de menor privilegio. El Desarrollador no custodiará credenciales maestras (root) de cuentas de nube.",
      },
      {
        id: "clause-devops-3",
        title: "Retención de Propiedad Intelectual en Código IaC",
        bodyMarkdown:
          "Los manifiestos Terraform, charts de Helm y pipelines de despliegue quedan bajo cláusula de IP Holdback hasta la liquidación total de los hitos de infraestructura pactados.",
      },
    ],
  },
  {
    id: "sla-maintenance",
    title: "Mantenimiento Mensual y Soporte SLA",
    description:
      "Mantenimiento correctivo y preventivo, gestión de parches, monitoreo y tiempos de respuesta garantizados.",
    category: "SLA_MAINTENANCE",
    language: "es",
    clauses: [
      {
        id: "clause-sla-1",
        title: "Ventanas de Respuesta a Incidentes (SLA)",
        bodyMarkdown:
          "El Desarrollador garantiza respuesta en 1 hora para incidentes críticos P1, 4 horas para incidentes mayores P2, y siguiente día hábil para defectos menores P3 durante el horario pactado.",
      },
      {
        id: "clause-sla-2",
        title: "Facturación Anticipada de Horas de Retainer",
        bodyMarkdown:
          "La tarifa mensual se factura por adelantado el primer día de cada mes calendario. Las horas no consumidas en el período no son acumulables para meses posteriores.",
      },
      {
        id: "clause-sla-3",
        title: "Suspensión Inmediata por Mora en Pagos",
        bodyMarkdown:
          "El retraso en el pago de la tarifa mensual superior a 5 días hábiles facultará al Desarrollador a suspender de inmediato los servicios de soporte, guardia y entrega de parches.",
      },
      {
        id: "clause-sla-4",
        title:
          "Retención de Propiedad Intelectual en Parches y Automatizaciones (IP Holdback)",
        bodyMarkdown:
          "Todos los scripts de automatización, parches correctivos y herramientas desarrolladas bajo este servicio quedan bajo retención de propiedad intelectual (IP Holdback) hasta la liquidación de las facturas del período.",
      },
    ],
  },
  {
    id: "code-audit",
    title: "Auditoría de Seguridad y Pentesting",
    description:
      "Análisis estático de código, detección de vulnerabilidades OWASP, revisión de arquitectura y criptografía.",
    category: "CODE_AUDIT",
    language: "es",
    clauses: [
      {
        id: "clause-audit-1",
        title: "Confidencialidad y Secreto Profesional",
        bodyMarkdown:
          "Todo el código fuente examinado, arquitectura de servidores y vulnerabilidades descubiertas gozan de estricta confidencialidad bajo deber de secreto profesional.",
      },
      {
        id: "clause-audit-2",
        title: "Alcance Exclusivo de Diagnóstico",
        bodyMarkdown:
          "El servicio comprende únicamente la elaboración del informe técnico de vulnerabilidades. La remediación o refactorización del código requiere un contrato independiente.",
      },
      {
        id: "clause-audit-3",
        title: "Retención de Propiedad Intelectual en Informes (IP Holdback)",
        bodyMarkdown:
          "El Informe Certificado de Auditoría queda retenido bajo propiedad del Auditor (IP Holdback) hasta el pago íntegro del 100% de los honorarios pactados.",
      },
    ],
  },
  {
    id: "mobile-app",
    title: "Desarrollo de Apps Móviles (iOS y Android)",
    description:
      "Desarrollo multiplataforma o nativo, preparación para publicación en App Store y Google Play.",
    category: "MOBILE_APP",
    language: "es",
    clauses: [
      {
        id: "clause-mobile-1",
        title: "Políticas de Publicación en Tiendas",
        bodyMarkdown:
          "El Desarrollador garantiza cumplimiento de directrices técnicas de Apple App Store y Google Play al momento del release. Rechazos por modelo de negocio del Cliente o disputas de marca no postergan los pagos.",
      },
      {
        id: "clause-mobile-2",
        title: "Retención de Propiedad Intelectual en Binarios de Release",
        bodyMarkdown:
          "Los certificados de distribución, keystores de release, binarios compilados y repositorios quedan bajo IP Holdback hasta la liquidación final del 100% de los hitos acordados.",
      },
    ],
  },
  {
    id: "database-architecture",
    title: "Arquitectura de Base de Datos y Migración Cloud",
    description:
      "Diseño de esquemas de alta concurrencia, indexación, pipelines ETL y migración de bases de datos sin tiempo de inactividad.",
    category: "DATABASE_ARCHITECTURE",
    language: "es",
    clauses: [
      {
        id: "clause-db-1",
        title: "Migración Sin Inactividad y Verificación de Integridad",
        bodyMarkdown:
          "El Arquitecto de Datos ejecutará ensayos previos en staging y migraciones sin tiempo de inactividad mediante procedimientos automatizados de rollback. El Cliente es responsable de validar los backups previos.",
      },
      {
        id: "clause-db-2",
        title:
          "Retención de Propiedad Intelectual en Esquemas DDL y ETL (IP Holdback)",
        bodyMarkdown:
          "Todos los esquemas de base de datos, scripts DDL, triggers de migración, optimización de consultas y extractores ETL permanecen bajo propiedad del Arquitecto (IP Holdback) hasta la liquidación total de los hitos.",
      },
    ],
  },
];

// Default export maintained for backwards compatibility
export const IT_TEMPLATES: readonly ContractTemplate[] = IT_TEMPLATES_EN;

export function getTemplatesByLocale(
  locale: "es" | "en" = "en",
): readonly ContractTemplate[] {
  return locale === "es" ? IT_TEMPLATES_ES : IT_TEMPLATES_EN;
}

export function getTemplateById(
  id: string,
  locale: "es" | "en" = "en",
): ContractTemplate | undefined {
  const list = getTemplatesByLocale(locale);
  return (
    list.find((template) => template.id === id) ??
    IT_TEMPLATES_EN.find((t) => t.id === id)
  );
}
