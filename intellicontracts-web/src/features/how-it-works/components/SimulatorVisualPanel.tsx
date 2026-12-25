"use client";

import React from "react";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Unlock,
  CheckCircle2,
  AlertTriangle,
  Fingerprint,
} from "lucide-react";
import type { Locale } from "@/shared/i18n/types";
import {
  calculateProtectionScore,
  formatUsd,
  type SimulationClauseMeta,
  type SimulationScenario,
  type SimulationState,
  type SimulationStep,
} from "../data/scenarios";

interface SimulatorVisualPanelProps {
  readonly locale: Locale;
  readonly step: SimulationStep;
  readonly state: SimulationState;
  readonly scenario: SimulationScenario;
  readonly clauseMeta: readonly SimulationClauseMeta[];
  readonly currentHash: string;
  readonly sealedHash: string | null;
  readonly providerSigned: boolean;
  readonly clientSigned: boolean;
  readonly isTampered: boolean;
}

function formatHashBlocks(hash: string): string {
  const chunks: string[] = [];
  for (let i = 0; i < hash.length; i += 8) {
    chunks.push(hash.slice(i, i + 8));
  }
  return chunks.join(" ").toUpperCase();
}

export function SimulatorVisualPanel({
  locale,
  step,
  state,
  scenario,
  clauseMeta,
  currentHash,
  sealedHash,
  providerSigned,
  clientSigned,
  isTampered,
}: SimulatorVisualPanelProps) {
  const isEs = locale === "es";
  const totalAmount = state.milestones.reduce((acc, m) => acc + m.amount, 0);
  const protectionScore = calculateProtectionScore(state.clauses, clauseMeta);
  const bothSigned = providerSigned && clientSigned;
  const integrityValid = !sealedHash || sealedHash === currentHash;

  const gaugeRadius = 52;
  const gaugeCircumference = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset =
    gaugeCircumference - (protectionScore / 100) * gaugeCircumference;

  return (
    <div className="rounded-2xl bg-surface border border-border shadow-soft overflow-hidden flex flex-col justify-between h-full min-h-0">
      <div className="px-5 py-3 border-b border-border bg-canvas-subtle flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="text-[11px] uppercase tracking-[0.12em] text-ink-muted font-semibold shrink-0">
            {isEs ? `Paso ${step}/5` : `Step ${step}/5`}
          </span>
          <span className="text-border" aria-hidden="true">
            ·
          </span>
          <p className="text-xs sm:text-sm font-semibold text-ink truncate">
            {state.projectTitle}
          </p>
        </div>
        <span className="text-xs font-semibold tabular-nums px-2.5 py-1 rounded-md bg-surface border border-border text-ink shrink-0">
          {formatUsd(totalAmount)} USD
        </span>
      </div>

      <div className="p-5 flex-1 min-h-0 overflow-y-auto flex flex-col justify-center">
        {step === 1 && (
          <div className="space-y-4 animate-fade-in-up">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-ink">
                {isEs
                  ? "Anatomía modular de la plantilla seleccionada"
                  : "Modular blueprint of the selected template"}
              </h3>
              <p className="text-xs text-ink-muted">
                {isEs
                  ? "Cada plantilla ensambla entregables, hitos de pago y sello criptográfico en un solo documento verificable."
                  : "Each template assembles deliverables, payout gates, and a cryptographic seal into one verifiable agreement."}
              </p>
            </div>

            <div className="rounded-xl bg-canvas-subtle border border-border p-4">
              <svg
                viewBox="0 0 640 250"
                className="w-full h-auto"
                role="img"
                aria-label={
                  isEs
                    ? "Esquema modular del contrato inteligente seleccionado"
                    : "Modular schematic of the selected smart contract"
                }
              >
                <rect
                  x="20"
                  y="16"
                  width="600"
                  height="54"
                  rx="12"
                  fill="var(--color-surface)"
                  stroke="var(--color-primary)"
                  strokeWidth="1.75"
                />
                <text
                  x="40"
                  y="39"
                  fill="var(--color-ink-muted)"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="1.2"
                >
                  {scenario.badge.toUpperCase()}
                </text>
                <text
                  x="40"
                  y="58"
                  fill="var(--color-ink)"
                  fontSize="14"
                  fontWeight="600"
                >
                  {scenario.title}
                </text>
                <text
                  x="600"
                  y="48"
                  textAnchor="end"
                  fill="var(--color-ink-muted)"
                  fontSize="12"
                  fontWeight="600"
                >
                  {scenario.durationLabel} · {formatUsd(scenario.baseTotal)}
                </text>

                <line
                  x1="120"
                  y1="70"
                  x2="120"
                  y2="102"
                  stroke="var(--color-border)"
                  strokeWidth="2"
                />
                <line
                  x1="320"
                  y1="70"
                  x2="320"
                  y2="102"
                  stroke="var(--color-border)"
                  strokeWidth="2"
                />
                <line
                  x1="520"
                  y1="70"
                  x2="520"
                  y2="102"
                  stroke="var(--color-border)"
                  strokeWidth="2"
                />

                {scenario.modules.map((mod, idx) => {
                  const xPos = 20 + idx * 206;
                  return (
                    <g key={mod}>
                      <rect
                        x={xPos}
                        y="102"
                        width="188"
                        height="68"
                        rx="12"
                        fill="var(--color-surface)"
                        stroke="var(--color-border)"
                        strokeWidth="1.5"
                      />
                      <text
                        x={xPos + 16}
                        y="126"
                        fill="var(--color-ink-faint)"
                        fontSize="10"
                        fontWeight="600"
                        letterSpacing="1"
                      >
                        {isEs ? `FASE 0${idx + 1}` : `PHASE 0${idx + 1}`}
                      </text>
                      <text
                        x={xPos + 16}
                        y="148"
                        fill="var(--color-ink)"
                        fontSize="12"
                        fontWeight="600"
                      >
                        {mod}
                      </text>
                      <line
                        x1={xPos + 94}
                        y1="170"
                        x2={xPos + 94}
                        y2="196"
                        stroke="var(--color-accent)"
                        strokeWidth="1.75"
                        strokeDasharray="4 3"
                      />
                    </g>
                  );
                })}

                <rect
                  x="20"
                  y="196"
                  width="600"
                  height="40"
                  rx="10"
                  fill="var(--color-surface)"
                  stroke="var(--color-border)"
                  strokeWidth="1.5"
                />
                <text
                  x="320"
                  y="221"
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize="12"
                  fontWeight="600"
                >
                  {isEs
                    ? "Documento canónico listo para sellado SHA-256 + firma bilateral ECDSA"
                    : "Canonical document ready for SHA-256 seal + bilateral ECDSA signing"}
                </text>
              </svg>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-fade-in-up">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-ink">
                {isEs
                  ? "Flujo bilateral con custodia Zero-Knowledge"
                  : "Bilateral flow with Zero-Knowledge custody"}
              </h3>
              <p className="text-xs text-ink-muted">
                {isEs
                  ? "Cada parte genera su clave privada localmente en su navegador; IntelliContracts nunca tiene acceso a ellas."
                  : "Each party generates a private key locally in their browser; IntelliContracts never accesses it."}
              </p>
            </div>

            <div className="rounded-xl bg-canvas-subtle border border-border p-4">
              <svg
                viewBox="0 0 640 240"
                className="w-full h-auto"
                role="img"
                aria-label={
                  isEs
                    ? "Diagrama de custodia neutral entre proveedor y cliente"
                    : "Neutral custody diagram between provider and client"
                }
              >
                <defs>
                  <marker
                    id="sim-arrow-2"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6"
                    markerHeight="6"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="var(--color-accent)" />
                  </marker>
                </defs>

                <line
                  x1="190"
                  y1="100"
                  x2="246"
                  y2="100"
                  stroke="var(--color-accent)"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  markerEnd="url(#sim-arrow-2)"
                />
                <line
                  x1="394"
                  y1="100"
                  x2="450"
                  y2="100"
                  stroke="var(--color-accent)"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  markerEnd="url(#sim-arrow-2)"
                />
                <path
                  d="M 450 138 C 378 196, 262 196, 190 138"
                  fill="none"
                  stroke="var(--color-success)"
                  strokeWidth="2"
                  markerEnd="url(#sim-arrow-2)"
                />

                <rect
                  x="16"
                  y="36"
                  width="174"
                  height="124"
                  rx="14"
                  fill="var(--color-surface)"
                  stroke="var(--color-border)"
                  strokeWidth="1.5"
                />
                <text
                  x="103"
                  y="64"
                  textAnchor="middle"
                  fill="var(--color-ink-muted)"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="1.2"
                >
                  {isEs ? "PROVEEDOR" : "PROVIDER"}
                </text>
                <text
                  x="103"
                  y="94"
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize="13"
                  fontWeight="600"
                >
                  {state.providerName}
                </text>
                <text
                  x="103"
                  y="116"
                  textAnchor="middle"
                  fill="var(--color-ink-muted)"
                  fontSize="11"
                >
                  {state.providerRole}
                </text>
                <text
                  x="103"
                  y="142"
                  textAnchor="middle"
                  fill="var(--color-ink-faint)"
                  fontSize="10"
                >
                  {isEs ? "Clave local ECDSA P-256" : "Local ECDSA P-256 key"}
                </text>

                <rect
                  x="248"
                  y="24"
                  width="144"
                  height="148"
                  rx="16"
                  fill="var(--color-surface)"
                  stroke="var(--color-primary)"
                  strokeWidth="2"
                />
                <text
                  x="320"
                  y="56"
                  textAnchor="middle"
                  fill="var(--color-ink-muted)"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="1.2"
                >
                  INTELLICONTRACTS
                </text>
                <text
                  x="320"
                  y="88"
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize="13"
                  fontWeight="600"
                >
                  {isEs ? "Custodia Neutral" : "Neutral Custody"}
                </text>
                <text
                  x="320"
                  y="114"
                  textAnchor="middle"
                  fill="var(--color-ink-muted)"
                  fontSize="11"
                >
                  {isEs ? "Valida firmas públicas" : "Verifies public keys"}
                </text>
                <text
                  x="320"
                  y="146"
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize="11"
                  fontWeight="600"
                >
                  Zero-Knowledge
                </text>

                <rect
                  x="450"
                  y="36"
                  width="174"
                  height="124"
                  rx="14"
                  fill="var(--color-surface)"
                  stroke="var(--color-border)"
                  strokeWidth="1.5"
                />
                <text
                  x="537"
                  y="64"
                  textAnchor="middle"
                  fill="var(--color-ink-muted)"
                  fontSize="10"
                  fontWeight="700"
                  letterSpacing="1.2"
                >
                  {isEs ? "CLIENTE" : "CLIENT"}
                </text>
                <text
                  x="537"
                  y="94"
                  textAnchor="middle"
                  fill="var(--color-ink)"
                  fontSize="13"
                  fontWeight="600"
                >
                  {state.clientName}
                </text>
                <text
                  x="537"
                  y="116"
                  textAnchor="middle"
                  fill="var(--color-ink-muted)"
                  fontSize="11"
                >
                  {state.clientRole}
                </text>
                <text
                  x="537"
                  y="142"
                  textAnchor="middle"
                  fill="var(--color-ink-faint)"
                  fontSize="10"
                >
                  {isEs ? "Clave local ECDSA P-256" : "Local ECDSA P-256 key"}
                </text>

                <text
                  x="320"
                  y="218"
                  textAnchor="middle"
                  fill="var(--color-ink-muted)"
                  fontSize="11"
                  fontWeight="600"
                >
                  {isEs
                    ? "Liquidación 100% confirmada → Cesión automática de propiedad intelectual"
                    : "100% settlement confirmed → Automatic intellectual property handoff"}
                </text>
              </svg>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4 animate-fade-in-up">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-ink">
                {isEs
                  ? "Curva de desembolsos y compuerta de liberación IP"
                  : "Payout schedule & IP release gate"}
              </h3>
              <p className="text-xs text-ink-muted">
                {isEs
                  ? "Cada pago parcial libera el siguiente tramo; la titularidad del código se transfiere únicamente al llegar al 100%."
                  : "Each stage payment unlocks the next phase; full source code ownership transfers only at 100%."}
              </p>
            </div>

            <div className="rounded-xl bg-canvas-subtle border border-border p-4 space-y-3.5">
              <div className="w-full h-4 rounded-full bg-surface border border-border overflow-hidden flex">
                {state.milestones.map((m, idx) => {
                  const isFinal = idx === state.milestones.length - 1;
                  return (
                    <div
                      key={m.id}
                      style={{ width: `${m.percent}%` }}
                      className={`h-full transition-all duration-300 border-r last:border-r-0 border-canvas ${
                        isFinal
                          ? "bg-success"
                          : idx === 0
                            ? "bg-primary"
                            : "bg-accent"
                      }`}
                    />
                  );
                })}
              </div>

              <div className="space-y-2.5">
                {state.milestones.map((milestone, idx) => {
                  const isFinal = idx === state.milestones.length - 1;
                  const cumulativePct = state.milestones
                    .slice(0, idx + 1)
                    .reduce((sum, item) => sum + item.percent, 0);

                  return (
                    <div
                      key={milestone.id}
                      className="rounded-lg bg-surface border border-border px-3.5 py-2.5 flex items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-6 h-6 rounded-md text-[11px] font-semibold flex items-center justify-center shrink-0 tabular-nums bg-canvas-subtle text-ink border border-border">
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-ink truncate">
                            {milestone.label}
                          </p>
                          <p className="text-[11px] text-ink-faint truncate">
                            {milestone.deliverable}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-md bg-canvas-subtle border border-border text-ink-muted">
                          {isFinal ? (
                            <>
                              <Unlock
                                className="w-3 h-3 text-emerald-400"
                                aria-hidden="true"
                              />
                              <span className="text-ink">
                                {isEs
                                  ? "Libera IP (100%)"
                                  : "Unlocks IP (100%)"}
                              </span>
                            </>
                          ) : (
                            <>
                              <Lock
                                className="w-3 h-3 text-ink-muted"
                                aria-hidden="true"
                              />
                              {isEs
                                ? `IP retenida (${cumulativePct}%)`
                                : `IP held (${cumulativePct}%)`}
                            </>
                          )}
                        </span>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-ink tabular-nums">
                            {formatUsd(milestone.amount)}
                          </p>
                          <p className="text-[11px] text-ink-muted tabular-nums">
                            {milestone.percent}%
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4 animate-fade-in-up">
            <div className="space-y-0.5">
              <h3 className="text-sm font-semibold text-ink">
                {isEs
                  ? "Medidor de cobertura contractual"
                  : "Contract protection coverage meter"}
              </h3>
              <p className="text-xs text-ink-muted">
                {isEs
                  ? "Cada cláusula protege contra un riesgo concreto: impago, cambios sin presupuesto o fugas técnicas."
                  : "Each clause mitigates a concrete risk: non-payment, scope creep, or technical leaks."}
              </p>
            </div>

            <div className="rounded-xl bg-canvas-subtle border border-border p-4 flex flex-col sm:flex-row items-center gap-5">
              <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
                <svg
                  viewBox="0 0 130 130"
                  className="w-full h-full -rotate-90"
                  role="img"
                  aria-label={
                    isEs
                      ? `Cobertura de protección del ${protectionScore} por ciento`
                      : `${protectionScore} percent protection coverage`
                  }
                >
                  <circle
                    cx="65"
                    cy="65"
                    r={gaugeRadius}
                    fill="none"
                    stroke="var(--color-border)"
                    strokeWidth="11"
                  />
                  <circle
                    cx="65"
                    cy="65"
                    r={gaugeRadius}
                    fill="none"
                    stroke={
                      protectionScore >= 75
                        ? "var(--color-success)"
                        : protectionScore >= 45
                          ? "var(--color-primary)"
                          : "var(--color-warning)"
                    }
                    strokeWidth="11"
                    strokeLinecap="round"
                    strokeDasharray={gaugeCircumference}
                    strokeDashoffset={gaugeDashOffset}
                    className="transition-all duration-300 ease-out"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="text-xl font-bold text-ink tabular-nums">
                    {protectionScore}%
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-ink-faint font-medium">
                    {isEs ? "Blindaje" : "Coverage"}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5 flex-1 w-full">
                {clauseMeta.map((item) => {
                  const enabled = state.clauses[item.id];
                  return (
                    <div
                      key={item.id}
                      className={`rounded-lg border border-border p-3 transition-colors ${
                        enabled ? "bg-surface" : "bg-surface/40 opacity-65"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-ink">
                          {item.shortLabel}
                        </span>
                        {enabled ? (
                          <ShieldCheck
                            className="w-4 h-4 text-success shrink-0"
                            aria-hidden="true"
                          />
                        ) : (
                          <ShieldAlert
                            className="w-4 h-4 text-ink-faint shrink-0"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <p className="text-[11px] text-ink-muted mt-1 tabular-nums">
                        {enabled
                          ? isEs
                            ? `Activa (+${item.weight}%)`
                            : `Active (+${item.weight}%)`
                          : isEs
                            ? "Desactivada"
                            : "Disabled"}
                      </p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4 animate-fade-in-up" aria-live="polite">
            <div className="flex items-center justify-between gap-3">
              <div className="space-y-0.5">
                <h3 className="text-sm font-semibold text-ink">
                  {isEs
                    ? "Verificación criptográfica en vivo"
                    : "Live cryptographic verification"}
                </h3>
                <p className="text-xs text-ink-muted">
                  {isEs
                    ? "Cuando ambas partes firman, el hash SHA-256 sella el contrato. Alterar 1 solo dólar rompe la firma."
                    : "Once both parties sign, the SHA-256 hash seals the contract. Altering even $1 breaks verification."}
                </p>
              </div>
              <Fingerprint
                className={`w-6 h-6 shrink-0 ${
                  !integrityValid
                    ? "text-danger"
                    : bothSigned
                      ? "text-success"
                      : "text-ink-muted"
                }`}
                aria-hidden="true"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl border border-border bg-canvas-subtle p-3.5 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-ink-faint font-semibold">
                    {isEs ? "Proveedor" : "Provider"}
                  </span>
                  {providerSigned ? (
                    <CheckCircle2
                      className="w-4 h-4 text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock
                      className="w-3.5 h-3.5 text-ink-faint"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="text-xs font-semibold text-ink mt-1 truncate">
                  {state.providerName}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {providerSigned
                    ? "ECDSA P-256 · OK"
                    : isEs
                      ? "Pendiente de firma"
                      : "Awaiting signature"}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-canvas-subtle p-3.5 transition-colors">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[10px] uppercase tracking-wider text-ink-faint font-semibold">
                    {isEs ? "Cliente" : "Client"}
                  </span>
                  {clientSigned ? (
                    <CheckCircle2
                      className="w-4 h-4 text-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <Lock
                      className="w-3.5 h-3.5 text-ink-faint"
                      aria-hidden="true"
                    />
                  )}
                </div>
                <p className="text-xs font-semibold text-ink mt-1 truncate">
                  {state.clientName}
                </p>
                <p className="text-[11px] text-ink-muted mt-0.5">
                  {clientSigned
                    ? "ECDSA P-256 · OK"
                    : isEs
                      ? "Pendiente de firma"
                      : "Awaiting signature"}
                </p>
              </div>
            </div>

            <div
              className={`rounded-xl border border-border bg-canvas-subtle p-3.5 space-y-2 transition-colors ${
                !integrityValid
                  ? "border-l-2 border-l-danger"
                  : bothSigned
                    ? "border-l-2 border-l-success"
                    : ""
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-semibold text-ink">
                  {isEs
                    ? "Estado de integridad (SHA-256)"
                    : "Integrity status (SHA-256)"}
                </span>
                <span className="text-[11px] font-semibold inline-flex items-center gap-1 text-ink">
                  {!integrityValid ? (
                    <>
                      <AlertTriangle
                        className="w-3.5 h-3.5 text-danger"
                        aria-hidden="true"
                      />
                      {isEs
                        ? "Documento alterado — firma inválida"
                        : "Tampered — signature invalid"}
                    </>
                  ) : bothSigned ? (
                    <>
                      <ShieldCheck
                        className="w-3.5 h-3.5 text-success"
                        aria-hidden="true"
                      />
                      {isEs
                        ? "Contrato íntegro y verificable"
                        : "Intact & verifiable"}
                    </>
                  ) : (
                    <span className="text-ink-muted">
                      {isEs
                        ? "Esperando ambas firmas"
                        : "Waiting for both signatures"}
                    </span>
                  )}
                </span>
              </div>

              <p className="font-mono text-[11px] leading-relaxed text-ink break-all bg-surface border border-border rounded-lg px-3 py-2">
                {formatHashBlocks(currentHash)}
              </p>

              {sealedHash && isTampered && (
                <div className="space-y-1">
                  <p className="text-[11px] font-medium text-danger">
                    {isEs
                      ? "Se alteró +$1 en el Hito 1 tras firmar. El hash ya no coincide con el sello original:"
                      : "Stage 1 was altered by +$1 after signing. The hash no longer matches the sealed fingerprint:"}
                  </p>
                  <p className="font-mono text-[10px] leading-relaxed text-ink-muted break-all bg-surface/80 border border-border rounded-lg px-3 py-1.5">
                    {formatHashBlocks(sealedHash)}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="px-5 py-2.5 border-t border-border bg-canvas-subtle flex items-center justify-between gap-3 text-[11px] shrink-0">
        <span className="text-ink-muted">
          {isEs ? "Huella SHA-256 en vivo:" : "Live SHA-256 fingerprint:"}
        </span>
        <code className="font-mono text-ink bg-surface border border-border rounded px-2 py-0.5">
          {currentHash.slice(0, 16).toUpperCase()}…
          {currentHash.slice(-8).toUpperCase()}
        </code>
      </div>
    </div>
  );
}
