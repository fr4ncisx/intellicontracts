import type { Locale } from "@/shared/i18n/types";

export type SimulationStep = 1 | 2 | 3 | 4 | 5;

export type SimulationScenarioId = "web-app" | "consulting" | "security-audit";

export type PartyPresetId =
  "studio-corp" | "freelance-startup" | "consultancy-bank";

export type PaymentSplitId = "balanced" | "two-stage" | "delivery-heavy";

export type SimulationClauseId = "ipHoldback" | "scopeCreep" | "nda" | "sla";

export interface SimulationMilestone {
  readonly id: string;
  readonly label: string;
  readonly percent: number;
  readonly amount: number;
  readonly deliverable: string;
}

export interface SimulationScenario {
  readonly id: SimulationScenarioId;
  readonly badge: string;
  readonly title: string;
  readonly summary: string;
  readonly durationLabel: string;
  readonly baseTotal: number;
  readonly modules: readonly [string, string, string];
  readonly defaultClauses: Record<SimulationClauseId, boolean>;
}

export interface PartyPreset {
  readonly id: PartyPresetId;
  readonly label: string;
  readonly providerName: string;
  readonly providerRole: string;
  readonly clientName: string;
  readonly clientRole: string;
}

export interface PaymentSplitPreset {
  readonly id: PaymentSplitId;
  readonly label: string;
  readonly subtitle: string;
  readonly stages: readonly {
    readonly id: string;
    readonly label: string;
    readonly percent: number;
    readonly deliverable: string;
  }[];
}

export interface SimulationClauseMeta {
  readonly id: SimulationClauseId;
  readonly weight: number;
  readonly title: string;
  readonly shortLabel: string;
  readonly description: string;
}

export interface SimulationState {
  readonly scenarioId: SimulationScenarioId;
  readonly partyPresetId: PartyPresetId;
  readonly paymentSplitId: PaymentSplitId;
  readonly projectTitle: string;
  readonly baseTotal: number;
  readonly providerName: string;
  readonly providerRole: string;
  readonly clientName: string;
  readonly clientRole: string;
  readonly milestones: readonly SimulationMilestone[];
  readonly clauses: Record<SimulationClauseId, boolean>;
}

const SCENARIOS_ES: readonly SimulationScenario[] = [
  {
    id: "web-app",
    badge: "Software & Producto",
    title: "Desarrollo de Aplicación Web",
    summary:
      "Plataforma fullstack con entregas por etapa y retención de código hasta el pago final.",
    durationLabel: "8 semanas",
    baseTotal: 18000,
    modules: [
      "Diseño & Arquitectura",
      "Desarrollo API + Web",
      "Despliegue & IP",
    ],
    defaultClauses: {
      ipHoldback: true,
      scopeCreep: true,
      nda: true,
      sla: false,
    },
  },
  {
    id: "consulting",
    badge: "Cloud & DevOps",
    title: "Migración Cloud y CI/CD",
    summary:
      "Infraestructura como código, pipelines automatizados y traspaso seguro de credenciales.",
    durationLabel: "6 semanas",
    baseTotal: 12000,
    modules: ["Auditoría Cloud", "Terraform + CI/CD", "Handover Producción"],
    defaultClauses: {
      ipHoldback: true,
      scopeCreep: true,
      nda: true,
      sla: true,
    },
  },
  {
    id: "security-audit",
    badge: "Ciberseguridad",
    title: "Auditoría de Seguridad OWASP",
    summary:
      "Pruebas de intrusión, informe confidencial de hallazgos y validación de parches.",
    durationLabel: "4 semanas",
    baseTotal: 10000,
    modules: [
      "Análisis Estático",
      "Pentesting & Reporte",
      "Retest Certificado",
    ],
    defaultClauses: {
      ipHoldback: true,
      scopeCreep: false,
      nda: true,
      sla: true,
    },
  },
];

const SCENARIOS_EN: readonly SimulationScenario[] = [
  {
    id: "web-app",
    badge: "Software & Product",
    title: "Web Application Development",
    summary:
      "Fullstack platform with staged deliveries and source code holdback until final payment.",
    durationLabel: "8 weeks",
    baseTotal: 18000,
    modules: [
      "Design & Architecture",
      "API + Web Build",
      "Launch & IP Transfer",
    ],
    defaultClauses: {
      ipHoldback: true,
      scopeCreep: true,
      nda: true,
      sla: false,
    },
  },
  {
    id: "consulting",
    badge: "Cloud & DevOps",
    title: "Cloud Migration & CI/CD",
    summary:
      "Infrastructure as code, automated pipelines, and controlled credential handover.",
    durationLabel: "6 weeks",
    baseTotal: 12000,
    modules: ["Cloud Audit", "Terraform + CI/CD", "Production Handover"],
    defaultClauses: {
      ipHoldback: true,
      scopeCreep: true,
      nda: true,
      sla: true,
    },
  },
  {
    id: "security-audit",
    badge: "Cybersecurity",
    title: "OWASP Security Audit",
    summary:
      "Penetration testing, confidential findings report, and post-patch verification.",
    durationLabel: "4 weeks",
    baseTotal: 10000,
    modules: ["Static Analysis", "Pentest & Report", "Certified Retest"],
    defaultClauses: {
      ipHoldback: true,
      scopeCreep: false,
      nda: true,
      sla: true,
    },
  },
];

const PARTY_PRESETS_ES: readonly PartyPreset[] = [
  {
    id: "studio-corp",
    label: "Estudio Dev ↔ Empresa",
    providerName: "Norte Studio Dev",
    providerRole: "Proveedor de Software",
    clientName: "ACME Latam S.A.",
    clientRole: "Cliente Contratante",
  },
  {
    id: "freelance-startup",
    label: "Freelancer ↔ Startup",
    providerName: "Valentina Ruiz",
    providerRole: "Ingeniera Fullstack",
    clientName: "PulseAI Labs",
    clientRole: "Startup Contratante",
  },
  {
    id: "consultancy-bank",
    label: "Consultora ↔ Fintech",
    providerName: "RedShield Security",
    providerRole: "Consultora Especializada",
    clientName: "NovaPay Digital",
    clientRole: "Entidad Fintech",
  },
];

const PARTY_PRESETS_EN: readonly PartyPreset[] = [
  {
    id: "studio-corp",
    label: "Dev Studio ↔ Enterprise",
    providerName: "North Studio Dev",
    providerRole: "Software Provider",
    clientName: "ACME Corp",
    clientRole: "Hiring Client",
  },
  {
    id: "freelance-startup",
    label: "Freelancer ↔ Startup",
    providerName: "Elena Brooks",
    providerRole: "Fullstack Engineer",
    clientName: "PulseAI Labs",
    clientRole: "Hiring Startup",
  },
  {
    id: "consultancy-bank",
    label: "Consultancy ↔ Fintech",
    providerName: "RedShield Security",
    providerRole: "Security Consultancy",
    clientName: "NovaPay Digital",
    clientRole: "Fintech Client",
  },
];

const PAYMENT_SPLITS_ES: readonly PaymentSplitPreset[] = [
  {
    id: "balanced",
    label: "30% / 40% / 30% · Equilibrado",
    subtitle:
      "3 etapas con avance progresivo y liberación de código al cierre.",
    stages: [
      {
        id: "m1",
        label: "Inicio y arquitectura",
        percent: 30,
        deliverable: "Especificación técnica y prototipo",
      },
      {
        id: "m2",
        label: "Desarrollo principal",
        percent: 40,
        deliverable: "Entorno staging funcional",
      },
      {
        id: "m3",
        label: "Entrega final e IP",
        percent: 30,
        deliverable: "Repositorio completo + transferencia IP",
      },
    ],
  },
  {
    id: "two-stage",
    label: "50% / 50% · Dos etapas",
    subtitle:
      "Anticipo al firmar y saldo restante al aprobar la entrega final.",
    stages: [
      {
        id: "m1",
        label: "Anticipo e implementación",
        percent: 50,
        deliverable: "Versión beta verificable en staging",
      },
      {
        id: "m2",
        label: "Aprobación y entrega de IP",
        percent: 50,
        deliverable: "Producción + cesión total de código",
      },
    ],
  },
  {
    id: "delivery-heavy",
    label: "20% / 30% / 50% · Contra entrega",
    subtitle:
      "Mayor peso al hito final para proyectos con validación estricta.",
    stages: [
      {
        id: "m1",
        label: "Kickoff y diseño",
        percent: 20,
        deliverable: "Plan de ejecución aprobado",
      },
      {
        id: "m2",
        label: "Construcción intermedia",
        percent: 30,
        deliverable: "Demo técnica integrada",
      },
      {
        id: "m3",
        label: "Aceptación final e IP",
        percent: 50,
        deliverable: "Entrega completa y liberación IP",
      },
    ],
  },
];

const PAYMENT_SPLITS_EN: readonly PaymentSplitPreset[] = [
  {
    id: "balanced",
    label: "30% / 40% / 30% · Balanced",
    subtitle:
      "3 progressive stages with source code release on final approval.",
    stages: [
      {
        id: "m1",
        label: "Kickoff & architecture",
        percent: 30,
        deliverable: "Technical spec & prototype",
      },
      {
        id: "m2",
        label: "Core development",
        percent: 40,
        deliverable: "Working staging environment",
      },
      {
        id: "m3",
        label: "Final delivery & IP",
        percent: 30,
        deliverable: "Full repository + IP transfer",
      },
    ],
  },
  {
    id: "two-stage",
    label: "50% / 50% · Two stages",
    subtitle:
      "Upfront deposit on signing and remaining balance on final handoff.",
    stages: [
      {
        id: "m1",
        label: "Deposit & core build",
        percent: 50,
        deliverable: "Verifiable staging release",
      },
      {
        id: "m2",
        label: "Approval & IP handoff",
        percent: 50,
        deliverable: "Production launch + full IP release",
      },
    ],
  },
  {
    id: "delivery-heavy",
    label: "20% / 30% / 50% · Delivery-weighted",
    subtitle: "Larger final payout for strict acceptance-gated engagements.",
    stages: [
      {
        id: "m1",
        label: "Kickoff & blueprint",
        percent: 20,
        deliverable: "Approved execution plan",
      },
      {
        id: "m2",
        label: "Midpoint build",
        percent: 30,
        deliverable: "Integrated technical demo",
      },
      {
        id: "m3",
        label: "Final sign-off & IP",
        percent: 50,
        deliverable: "Full handoff & IP unlock",
      },
    ],
  },
];

const CLAUSES_ES: readonly SimulationClauseMeta[] = [
  {
    id: "ipHoldback",
    weight: 35,
    title: "Retención de Propiedad Intelectual",
    shortLabel: "IP Holdback",
    description:
      "El código fuente sigue siendo del proveedor hasta acreditar el 100% del pago.",
  },
  {
    id: "scopeCreep",
    weight: 25,
    title: "Control de Cambios (±10%)",
    shortLabel: "Alcance ±10%",
    description:
      "Extras fuera de alcance requieren una adenda aprobada antes de desarrollarse.",
  },
  {
    id: "nda",
    weight: 20,
    title: "Confidencialidad Técnica (NDA)",
    shortLabel: "NDA técnico",
    description:
      "Protege repositorios, credenciales y arquitectura durante todo el acuerdo.",
  },
  {
    id: "sla",
    weight: 20,
    title: "Garantía y SLA Post-Entrega",
    shortLabel: "SLA soporte",
    description:
      "Define ventanas claras de corrección y tiempos de respuesta acotados.",
  },
];

const CLAUSES_EN: readonly SimulationClauseMeta[] = [
  {
    id: "ipHoldback",
    weight: 35,
    title: "Intellectual Property Holdback",
    shortLabel: "IP Holdback",
    description:
      "Source code stays owned by the provider until 100% of fees are settled.",
  },
  {
    id: "scopeCreep",
    weight: 25,
    title: "Scope Creep Guard (±10%)",
    shortLabel: "Scope ±10%",
    description:
      "Out-of-scope requests require a signed addendum before work starts.",
  },
  {
    id: "nda",
    weight: 20,
    title: "Technical Confidentiality (NDA)",
    shortLabel: "Technical NDA",
    description:
      "Protects repositories, credentials, and architecture across the engagement.",
  },
  {
    id: "sla",
    weight: 20,
    title: "Post-Launch Warranty & SLA",
    shortLabel: "Response SLA",
    description:
      "Sets clear bug-fix windows and bounded response times after launch.",
  },
];

export function getSimulationScenarios(
  locale: Locale,
): readonly SimulationScenario[] {
  return locale === "en" ? SCENARIOS_EN : SCENARIOS_ES;
}

export function getPartyPresets(locale: Locale): readonly PartyPreset[] {
  return locale === "en" ? PARTY_PRESETS_EN : PARTY_PRESETS_ES;
}

export function getPaymentSplitPresets(
  locale: Locale,
): readonly PaymentSplitPreset[] {
  return locale === "en" ? PAYMENT_SPLITS_EN : PAYMENT_SPLITS_ES;
}

export function getSimulationClauses(
  locale: Locale,
): readonly SimulationClauseMeta[] {
  return locale === "en" ? CLAUSES_EN : CLAUSES_ES;
}

export function buildMilestones(
  baseTotal: number,
  split: PaymentSplitPreset,
): readonly SimulationMilestone[] {
  return split.stages.map((stage) => ({
    id: stage.id,
    label: stage.label,
    percent: stage.percent,
    amount: Math.round((baseTotal * stage.percent) / 100),
    deliverable: stage.deliverable,
  }));
}

export function createSimulationState(
  scenario: SimulationScenario,
  party: PartyPreset,
  split: PaymentSplitPreset,
  clausesOverride?: Record<SimulationClauseId, boolean>,
): SimulationState {
  return {
    scenarioId: scenario.id,
    partyPresetId: party.id,
    paymentSplitId: split.id,
    projectTitle: scenario.title,
    baseTotal: scenario.baseTotal,
    providerName: party.providerName,
    providerRole: party.providerRole,
    clientName: party.clientName,
    clientRole: party.clientRole,
    milestones: buildMilestones(scenario.baseTotal, split),
    clauses: clausesOverride
      ? { ...clausesOverride }
      : { ...scenario.defaultClauses },
  };
}

export function calculateProtectionScore(
  clauses: Record<SimulationClauseId, boolean>,
  clauseMeta: readonly SimulationClauseMeta[],
): number {
  return clauseMeta.reduce(
    (sum, item) => (clauses[item.id] ? sum + item.weight : sum),
    0,
  );
}

export function formatUsd(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(Number.isFinite(amount) ? Math.max(0, amount) : 0);
}

function fallbackHexHash(input: string): string {
  let h1 = 0xdeadbeef;
  let h2 = 0x41c6ce57;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  const part1 = ((h1 >>> 0).toString(16) + (h2 >>> 0).toString(16)).padStart(
    16,
    "0",
  );
  return part1.repeat(4).slice(0, 64);
}

export async function computeContractSha256(
  state: SimulationState,
  tampered: boolean,
): Promise<string> {
  const canonicalPayload = JSON.stringify({
    scenarioId: state.scenarioId,
    projectTitle: state.projectTitle,
    providerName: state.providerName,
    clientName: state.clientName,
    milestones: state.milestones.map((m, idx) => ({
      id: m.id,
      percent: m.percent,
      amount: tampered && idx === 0 ? m.amount + 1 : m.amount,
    })),
    clauses: state.clauses,
  });

  if (typeof crypto !== "undefined" && crypto.subtle) {
    const encoded = new TextEncoder().encode(canonicalPayload);
    const buffer = await crypto.subtle.digest("SHA-256", encoded);
    return Array.from(new Uint8Array(buffer))
      .map((byte) => byte.toString(16).padStart(2, "0"))
      .join("");
  }

  return fallbackHexHash(canonicalPayload);
}
