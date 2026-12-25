import * as crypto from "node:crypto";

export interface LocalizedString {
  readonly es: string;
  readonly en: string;
}

export interface TemplateClause {
  readonly number: number;
  readonly title: string;
  readonly canonicalText: string;
  readonly tags: readonly string[];
}

export interface DefaultMilestone {
  readonly title: string;
  readonly deliverableCriteria: string;
  readonly amountCents: number;
  readonly currency: string;
}

export interface ContractTemplateProps {
  readonly id: string;
  readonly version: string;
  readonly category: string;
  readonly canonicalCode: string;
  readonly titles: LocalizedString;
  readonly summaries: LocalizedString;
  readonly reunidos: LocalizedString;
  readonly exponen: LocalizedString;
  readonly clauses: readonly TemplateClause[];
  readonly defaultMilestones: readonly DefaultMilestone[];
}

export interface CompiledDocument {
  readonly templateId: string;
  readonly version: string;
  readonly title: string;
  readonly reunidos: string;
  readonly exponen: string;
  readonly clauses: readonly TemplateClause[];
  readonly defaultMilestones: readonly DefaultMilestone[];
  readonly canonicalHashSha256: string;
}

function sanitizeText(input: string): string {
  return input
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#x27;")
    .replaceAll(/on\w+\s*=/gi, "blocked-attr=");
}

export class ContractTemplate {
  readonly id: string;
  readonly version: string;
  readonly category: string;
  readonly canonicalCode: string;
  readonly titles: LocalizedString;
  readonly summaries: LocalizedString;
  readonly reunidos: LocalizedString;
  readonly exponen: LocalizedString;
  readonly clauses: readonly TemplateClause[];
  readonly defaultMilestones: readonly DefaultMilestone[];

  constructor(props: ContractTemplateProps) {
    this.id = props.id;
    this.version = props.version;
    this.category = props.category;
    this.canonicalCode = props.canonicalCode;
    this.titles = props.titles;
    this.summaries = props.summaries;
    this.reunidos = props.reunidos;
    this.exponen = props.exponen;
    this.clauses = props.clauses;
    this.defaultMilestones = props.defaultMilestones;
  }

  getTitle(locale: string = "es"): string {
    return locale === "en" ? this.titles.en : this.titles.es;
  }

  getSummary(locale: string = "es"): string {
    return locale === "en" ? this.summaries.en : this.summaries.es;
  }

  getReunidos(locale: string = "es"): string {
    return locale === "en" ? this.reunidos.en : this.reunidos.es;
  }

  getExponen(locale: string = "es"): string {
    return locale === "en" ? this.exponen.en : this.exponen.es;
  }

  compile(
    variables: Record<string, string>,
    locale: string = "es",
  ): CompiledDocument {
    let reunidosCompiled = this.getReunidos(locale);
    let exponenCompiled = this.getExponen(locale);

    for (const [key, value] of Object.entries(variables)) {
      const sanitized = sanitizeText(value);
      const placeholder = `{${key}}`;
      reunidosCompiled = reunidosCompiled.replaceAll(placeholder, sanitized);
      exponenCompiled = exponenCompiled.replaceAll(placeholder, sanitized);
    }

    const title = this.getTitle(locale);
    const clausesPayload = this.clauses
      .map((c) => `${c.number}. ${c.title}: ${c.canonicalText}`)
      .join("\n");

    const fullCanonicalPayload = `${title}\n${reunidosCompiled}\n${exponenCompiled}\n${clausesPayload}`;
    const canonicalHashSha256 = crypto
      .createHash("sha256")
      .update(fullCanonicalPayload, "utf8")
      .digest("hex");

    return {
      templateId: this.id,
      version: this.version,
      title,
      reunidos: reunidosCompiled,
      exponen: exponenCompiled,
      clauses: this.clauses,
      defaultMilestones: this.defaultMilestones,
      canonicalHashSha256,
    };
  }
}
