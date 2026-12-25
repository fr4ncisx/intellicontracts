"use client";

import { ParallaxLayer } from "@/features/landing/components/ParallaxLayer";
import { useI18n } from "@/shared/i18n/i18n-context";

export function HeroContractShowcase() {
  const { locale } = useI18n();
  const isEs = locale === "es";

  const milestones = isEs
    ? [
        {
          label: "Etapa 1 · Diseño y base del proyecto",
          amount: "$6,000",
          status: "Pagado",
          isPaid: true,
          tone: "text-ink",
        },
        {
          label: "Etapa 2 · Desarrollo principal",
          amount: "$7,500",
          status: "En curso",
          isPaid: false,
          tone: "text-ink",
        },
        {
          label: "Etapa 3 · Entrega final del código",
          amount: "$5,000",
          status: "Al finalizar",
          isPaid: false,
          tone: "text-ink-muted",
        },
      ]
    : [
        {
          label: "Stage 1 · Design & project setup",
          amount: "$6,000",
          status: "Paid",
          isPaid: true,
          tone: "text-ink",
        },
        {
          label: "Stage 2 · Core development",
          amount: "$7,500",
          status: "In progress",
          isPaid: false,
          tone: "text-ink",
        },
        {
          label: "Stage 3 · Final source code handoff",
          amount: "$5,000",
          status: "On completion",
          isPaid: false,
          tone: "text-ink-muted",
        },
      ];

  return (
    <div className="relative py-4 sm:py-6">
      <ParallaxLayer speed={-0.06} maxOffset={36}>
        <div className="rounded-xl bg-surface border border-border p-6 sm:p-8 shadow-soft space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-border pb-5">
            <div className="space-y-1">
              <p className="text-[11px] uppercase tracking-wider text-ink-faint">
                {isEs ? "Acuerdo activo · #8492" : "Active agreement · #8492"}
              </p>
              <h2 className="text-base sm:text-lg font-semibold text-ink">
                {isEs
                  ? "Desarrollo de Aplicación Web"
                  : "Web Application Development"}
              </h2>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-surface-elevated border border-border text-xs font-medium text-ink shrink-0">
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                aria-hidden="true"
              />
              {isEs ? "Firmado por ambos" : "Signed by both"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="space-y-1">
              <span className="text-ink-faint block">
                {isEs ? "Quiénes firman" : "Parties"}
              </span>
              <span className="text-ink font-medium block">
                Studio Dev → ACME Corp
              </span>
            </div>
            <div className="space-y-1 text-right">
              <span className="text-ink-faint block">
                {isEs ? "Monto acordado" : "Agreed total"}
              </span>
              <span className="text-ink font-semibold block tabular-nums">
                $18,500 USD
              </span>
            </div>
          </div>

          <div className="divide-y divide-border-subtle border-t border-border-subtle pt-1">
            {milestones.map((item) => (
              <div
                key={item.label}
                className="py-3 flex items-center justify-between gap-4 text-xs"
              >
                <span className="text-ink-muted truncate">{item.label}</span>
                <div className="flex items-center gap-4 shrink-0">
                  <span className="text-ink font-medium tabular-nums">
                    {item.amount}
                  </span>
                  <span
                    className={`inline-flex items-center justify-end gap-1.5 font-medium w-24 text-right ${item.tone}`}
                  >
                    {item.isPaid && (
                      <span
                        className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                        aria-hidden="true"
                      />
                    )}
                    {item.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </ParallaxLayer>

      <ParallaxLayer
        speed={0.14}
        maxOffset={56}
        className="mt-4 lg:mt-0 lg:absolute lg:-bottom-6 lg:-left-6 lg:w-80 z-10"
      >
        <div className="rounded-xl bg-canvas-subtle border border-border p-4 shadow-elevated space-y-1.5">
          <p className="text-xs font-medium text-ink">
            {isEs
              ? "Tu código queda protegido hasta cobrar"
              : "Your code stays protected until paid"}
          </p>
          <p className="text-xs text-ink-muted leading-relaxed">
            {isEs
              ? "Nadie puede cambiar precios ni entregas sin la aprobación de ambas partes."
              : "Nobody can change pricing or deliverables without both parties agreeing."}
          </p>
        </div>
      </ParallaxLayer>
    </div>
  );
}
