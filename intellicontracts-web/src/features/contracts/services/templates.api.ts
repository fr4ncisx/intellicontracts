import { getInternalApiUrl } from "@/shared/config/env";

export interface TemplateClauseDto {
  readonly number: number;
  readonly title: string;
  readonly canonicalText: string;
  readonly tags: readonly string[];
}

export interface DefaultMilestoneDto {
  readonly title: string;
  readonly deliverableCriteria: string;
  readonly amountCents: number;
  readonly currency: string;
}

export interface BackendContractTemplate {
  readonly id: string;
  readonly version: string;
  readonly category: string;
  readonly canonicalCode: string;
  readonly title: string;
  readonly summary: string;
  readonly reunidos: string;
  readonly exponen: string;
  readonly clauses: readonly TemplateClauseDto[];
  readonly defaultMilestones: readonly DefaultMilestoneDto[];
}

export async function fetchTemplates(
  locale: string = "es",
): Promise<readonly BackendContractTemplate[]> {
  const apiBase = getInternalApiUrl();

  try {
    const res = await fetch(
      `${apiBase}/api/v1/contracts/templates?locale=${encodeURIComponent(locale)}`,
      {
        next: { revalidate: 3600 },
        headers: { Accept: "application/json" },
      },
    );

    if (!res.ok) {
      return [];
    }

    const summaries = (await res.json()) as readonly { id: string }[];
    const detailed = await Promise.all(
      summaries.map(async (s) => {
        const detailRes = await fetch(
          `${apiBase}/api/v1/contracts/templates/${encodeURIComponent(s.id)}?locale=${encodeURIComponent(locale)}`,
          { next: { revalidate: 3600 } },
        );
        if (detailRes.ok) {
          return (await detailRes.json()) as BackendContractTemplate;
        }
        return null;
      }),
    );

    return detailed.filter((t): t is BackendContractTemplate => t !== null);
  } catch {
    return [];
  }
}
