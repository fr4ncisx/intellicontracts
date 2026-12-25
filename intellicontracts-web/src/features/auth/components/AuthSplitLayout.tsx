import type { ReactNode } from "react";
import { getLocale } from "@/shared/i18n/server";

interface AuthSplitLayoutProps {
  readonly children: ReactNode;
}

export async function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
  const locale = await getLocale();
  const isEs = locale === "es";

  const steps = isEs
    ? [
        {
          num: "01",
          title: "Define entregas claras",
          desc: "Acuerda cada etapa antes de empezar para evitar malentendidos.",
        },
        {
          num: "02",
          title: "Firma desde el navegador",
          desc: "Ambas partes aprueban el acuerdo online en segundos.",
        },
        {
          num: "03",
          title: "Entrega solo al cobrar",
          desc: "Tu trabajo y tu código quedan protegidos hasta confirmar el pago.",
        },
      ]
    : [
        {
          num: "01",
          title: "Set clear deliverables",
          desc: "Agree on each project stage up front to avoid confusion.",
        },
        {
          num: "02",
          title: "Sign in your browser",
          desc: "Both parties approve the agreement online in seconds.",
        },
        {
          num: "03",
          title: "Hand over after payment",
          desc: "Your work and source code stay protected until payment clears.",
        },
      ];

  return (
    <div className="min-h-[calc(100vh-3.5rem)] bg-canvas grid grid-cols-1 lg:grid-cols-2">
      <aside className="hidden lg:flex lg:sticky lg:top-14 lg:h-[calc(100vh-3.5rem)] flex-col justify-center bg-canvas-subtle border-r border-border px-10 xl:px-16 py-8">
        <div className="max-w-lg w-full mx-auto space-y-7">
          <div className="space-y-2.5">
            <h2 className="text-2xl xl:text-3xl font-semibold text-ink tracking-[-0.02em] leading-tight">
              {isEs
                ? "Acuerdos claros por etapas para entregar tu trabajo sin riesgos."
                : "Clear stage-by-stage agreements so you deliver work without risk."}
            </h2>
            <p className="text-sm text-ink-muted leading-relaxed">
              {isEs
                ? "Sin trámites complejos ni cambios fuera de presupuesto."
                : "No complex paperwork and no unpaid scope changes."}
            </p>
          </div>

          <div className="rounded-2xl bg-surface border border-border p-5 shadow-elevated">
            <svg
              viewBox="0 0 460 190"
              className="w-full h-auto"
              fill="none"
              role="img"
              aria-label={
                isEs
                  ? "Diagrama de flujo en tres pasos: definir etapas, firmar online y entregar al cobrar"
                  : "Three-step workflow diagram: define stages, sign online, and deliver on payment"
              }
            >
              <line
                x1="115"
                y1="74"
                x2="180"
                y2="74"
                stroke="var(--color-border)"
                strokeWidth="2"
                strokeDasharray="4 4"
              />
              <line
                x1="280"
                y1="74"
                x2="345"
                y2="74"
                stroke="var(--color-border)"
                strokeWidth="2"
                strokeDasharray="4 4"
              />

              <rect
                x="15"
                y="24"
                width="100"
                height="100"
                rx="14"
                fill="var(--color-canvas-subtle)"
                stroke="var(--color-border)"
                strokeWidth="1.5"
              />
              <rect
                x="35"
                y="48"
                width="60"
                height="6"
                rx="3"
                fill="var(--color-accent)"
                fillOpacity="0.85"
              />
              <rect
                x="35"
                y="64"
                width="48"
                height="5"
                rx="2.5"
                fill="var(--color-ink-faint)"
                fillOpacity="0.6"
              />
              <rect
                x="35"
                y="78"
                width="56"
                height="5"
                rx="2.5"
                fill="var(--color-ink-faint)"
                fillOpacity="0.45"
              />
              <rect
                x="35"
                y="96"
                width="24"
                height="8"
                rx="4"
                fill="var(--color-primary)"
                fillOpacity="0.35"
              />
              <text
                x="65"
                y="152"
                textAnchor="middle"
                fill="var(--color-ink)"
                fontSize="12"
                fontWeight="600"
              >
                {isEs ? "1. Etapas" : "1. Stages"}
              </text>
              <text
                x="65"
                y="170"
                textAnchor="middle"
                fill="var(--color-ink-faint)"
                fontSize="10"
              >
                {isEs ? "Alcance claro" : "Clear scope"}
              </text>

              <rect
                x="180"
                y="24"
                width="100"
                height="100"
                rx="14"
                fill="var(--color-canvas-subtle)"
                stroke="var(--color-trust)"
                strokeWidth="1.5"
              />
              <path
                d="M204 82 C214 60, 224 92, 236 68 C242 56, 248 76, 256 68"
                stroke="var(--color-accent)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <line
                x1="202"
                y1="96"
                x2="258"
                y2="96"
                stroke="var(--color-border)"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <text
                x="230"
                y="152"
                textAnchor="middle"
                fill="var(--color-ink)"
                fontSize="12"
                fontWeight="600"
              >
                {isEs ? "2. Firma" : "2. Sign"}
              </text>
              <text
                x="230"
                y="170"
                textAnchor="middle"
                fill="var(--color-ink-faint)"
                fontSize="10"
              >
                {isEs ? "Online en segundos" : "Online in seconds"}
              </text>

              <rect
                x="345"
                y="24"
                width="100"
                height="100"
                rx="14"
                fill="var(--color-canvas-subtle)"
                stroke="var(--color-success)"
                strokeOpacity="0.6"
                strokeWidth="1.5"
              />
              <circle
                cx="395"
                cy="74"
                r="22"
                fill="var(--color-success)"
                fillOpacity="0.14"
                stroke="var(--color-success)"
                strokeWidth="1.5"
              />
              <path
                d="M385 74.5 L392 81.5 L406 67"
                stroke="var(--color-success)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <text
                x="395"
                y="152"
                textAnchor="middle"
                fill="var(--color-ink)"
                fontSize="12"
                fontWeight="600"
              >
                {isEs ? "3. Entrega" : "3. Handoff"}
              </text>
              <text
                x="395"
                y="170"
                textAnchor="middle"
                fill="var(--color-ink-faint)"
                fontSize="10"
              >
                {isEs ? "Al confirmar pago" : "Once paid"}
              </text>
            </svg>
          </div>

          <div className="divide-y divide-border-subtle border-t border-b border-border-subtle">
            {steps.map((step) => (
              <div key={step.num} className="py-3 flex items-baseline gap-3">
                <span className="text-xs font-mono text-ink-faint shrink-0">
                  {step.num}
                </span>
                <div className="min-w-0">
                  <span className="text-xs font-semibold text-ink">
                    {step.title}
                  </span>
                  <span className="text-xs text-ink-muted"> — {step.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </aside>

      <section className="flex flex-col justify-center py-6 px-4 sm:px-6 lg:px-10">
        {children}
      </section>
    </div>
  );
}
