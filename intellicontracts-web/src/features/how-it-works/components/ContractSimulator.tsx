"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  FileCode2,
  FlaskConical,
  Milestone,
  PenTool,
  RotateCcw,
  ShieldCheck,
  Users,
} from "lucide-react";
import { useI18n } from "@/shared/i18n/i18n-context";
import {
  buildMilestones,
  computeContractSha256,
  createSimulationState,
  formatUsd,
  getPartyPresets,
  getPaymentSplitPresets,
  getSimulationClauses,
  getSimulationScenarios,
  type PartyPresetId,
  type PaymentSplitId,
  type SimulationClauseId,
  type SimulationScenarioId,
  type SimulationState,
  type SimulationStep,
} from "../data/scenarios";
import { SimulatorVisualPanel } from "./SimulatorVisualPanel";

export function ContractSimulator() {
  const { locale } = useI18n();
  const isEs = locale === "es";

  const scenarios = useMemo(() => getSimulationScenarios(locale), [locale]);
  const partyPresets = useMemo(() => getPartyPresets(locale), [locale]);
  const paymentSplits = useMemo(() => getPaymentSplitPresets(locale), [locale]);
  const clauseMeta = useMemo(() => getSimulationClauses(locale), [locale]);

  const [step, setStep] = useState<SimulationStep>(1);
  const [state, setState] = useState<SimulationState>(() =>
    createSimulationState(scenarios[0], partyPresets[0], paymentSplits[0]),
  );
  const [currentHash, setCurrentHash] = useState<string>(
    "0000000000000000000000000000000000000000000000000000000000000000",
  );
  const [providerSigned, setProviderSigned] = useState(false);
  const [clientSigned, setClientSigned] = useState(false);
  const [sealedHash, setSealedHash] = useState<string | null>(null);
  const [isTampered, setIsTampered] = useState(false);
  const [prevLocale, setPrevLocale] = useState(locale);

  if (prevLocale !== locale) {
    setPrevLocale(locale);
    const matchedScenario =
      scenarios.find((s) => s.id === state.scenarioId) ?? scenarios[0];
    const matchedParty =
      partyPresets.find((p) => p.id === state.partyPresetId) ?? partyPresets[0];
    const matchedSplit =
      paymentSplits.find((p) => p.id === state.paymentSplitId) ??
      paymentSplits[0];
    setState(
      createSimulationState(
        matchedScenario,
        matchedParty,
        matchedSplit,
        state.clauses,
      ),
    );
    setProviderSigned(false);
    setClientSigned(false);
    setSealedHash(null);
    setIsTampered(false);
  }

  useEffect(() => {
    let active = true;
    void computeContractSha256(state, isTampered).then((hash) => {
      if (active) {
        setCurrentHash(hash);
      }
    });
    return () => {
      active = false;
    };
  }, [state, isTampered]);

  const activeScenario =
    scenarios.find((s) => s.id === state.scenarioId) ?? scenarios[0];

  const resetSignatures = () => {
    setProviderSigned(false);
    setClientSigned(false);
    setSealedHash(null);
    setIsTampered(false);
  };

  const handleSelectScenario = (scenarioId: SimulationScenarioId) => {
    const chosenScenario = scenarios.find((s) => s.id === scenarioId);
    const currentParty =
      partyPresets.find((p) => p.id === state.partyPresetId) ?? partyPresets[0];
    const currentSplit =
      paymentSplits.find((p) => p.id === state.paymentSplitId) ??
      paymentSplits[0];
    if (!chosenScenario) return;
    setState(createSimulationState(chosenScenario, currentParty, currentSplit));
    resetSignatures();
  };

  const handleSelectParty = (partyId: PartyPresetId) => {
    const chosenParty = partyPresets.find((p) => p.id === partyId);
    if (!chosenParty) return;
    setState((prev) => ({
      ...prev,
      partyPresetId: chosenParty.id,
      providerName: chosenParty.providerName,
      providerRole: chosenParty.providerRole,
      clientName: chosenParty.clientName,
      clientRole: chosenParty.clientRole,
    }));
    resetSignatures();
  };

  const handleSelectSplit = (splitId: PaymentSplitId) => {
    const chosenSplit = paymentSplits.find((p) => p.id === splitId);
    if (!chosenSplit) return;
    setState((prev) => ({
      ...prev,
      paymentSplitId: chosenSplit.id,
      milestones: buildMilestones(prev.baseTotal, chosenSplit),
    }));
    resetSignatures();
  };

  const handleToggleClause = (clauseId: SimulationClauseId) => {
    setState((prev) => ({
      ...prev,
      clauses: {
        ...prev.clauses,
        [clauseId]: !prev.clauses[clauseId],
      },
    }));
    resetSignatures();
  };

  const handleSignParty = (party: "provider" | "client") => {
    const nextProvider = party === "provider" ? true : providerSigned;
    const nextClient = party === "client" ? true : clientSigned;
    setProviderSigned(nextProvider);
    setClientSigned(nextClient);
    setIsTampered(false);
    if (nextProvider && nextClient) {
      setSealedHash(currentHash);
    }
  };

  const handleRestart = () => {
    setState(
      createSimulationState(scenarios[0], partyPresets[0], paymentSplits[0]),
    );
    resetSignatures();
    setStep(1);
  };

  const steps: readonly {
    readonly id: SimulationStep;
    readonly label: string;
    readonly icon: React.ComponentType<{ className?: string }>;
  }[] = isEs
    ? [
        { id: 1, label: "Plantilla", icon: FileCode2 },
        { id: 2, label: "Partes", icon: Users },
        { id: 3, label: "Hitos", icon: Milestone },
        { id: 4, label: "Cláusulas", icon: ShieldCheck },
        { id: 5, label: "Firma", icon: PenTool },
      ]
    : [
        { id: 1, label: "Template", icon: FileCode2 },
        { id: 2, label: "Parties", icon: Users },
        { id: 3, label: "Milestones", icon: Milestone },
        { id: 4, label: "Clauses", icon: ShieldCheck },
        { id: 5, label: "Sign", icon: PenTool },
      ];

  const bothSigned = providerSigned && clientSigned;

  return (
    <div className="flex-1 bg-canvas text-ink lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden flex flex-col px-4 sm:px-6 lg:px-8 py-4">
      <div className="max-w-7xl w-full mx-auto flex-1 min-h-0 flex flex-col gap-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <span className="text-[11px] uppercase tracking-[0.14em] text-ink-muted font-semibold shrink-0">
              {isEs ? "Simulador" : "Simulator"}
            </span>
            <h1 className="text-base sm:text-lg font-semibold text-ink tracking-tight truncate">
              {isEs
                ? "Cómo se construye y sella un contrato inteligente"
                : "How a smart contract is built and sealed"}
            </h1>
          </div>

          <nav
            aria-label={isEs ? "Pasos de la simulación" : "Simulation steps"}
            className="grid grid-cols-5 gap-1.5 shrink-0"
          >
            {steps.map((item) => {
              const Icon = item.icon;
              const isActive = step === item.id;
              const isCompleted =
                step > item.id || (item.id === 5 && bothSigned);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setStep(item.id)}
                  aria-current={isActive ? "step" : undefined}
                  className={`flex items-center justify-center sm:justify-start gap-1.5 px-2.5 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust ${
                    isActive
                      ? "bg-surface border-primary text-ink shadow-xs"
                      : "bg-canvas-subtle border-border text-ink-muted hover:text-ink hover:bg-surface"
                  }`}
                >
                  <span
                    className={`w-5 h-5 rounded flex items-center justify-center shrink-0 ${
                      isActive
                        ? "bg-primary text-primary-ink"
                        : isCompleted
                          ? "bg-surface-elevated text-emerald-400"
                          : "bg-surface text-ink-faint"
                    }`}
                  >
                    {isCompleted && !isActive ? (
                      <CheckCircle2 className="w-3 h-3" aria-hidden="true" />
                    ) : (
                      <Icon className="w-3 h-3" aria-hidden="true" />
                    )}
                  </span>
                  <span className="hidden sm:inline truncate">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 flex-1 min-h-0">
          <div className="lg:col-span-5 rounded-2xl bg-surface border border-border shadow-soft p-5 flex flex-col justify-between gap-4 min-h-0">
            <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
              {step === 1 && (
                <div className="space-y-3 animate-fade-in-up">
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-ink">
                      {isEs
                        ? "1. Elige el tipo de proyecto IT"
                        : "1. Pick an IT project template"}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {isEs
                        ? "Selecciona un escenario para ver cómo se estructura el contrato."
                        : "Select a scenario to inspect how the contract is structured."}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {scenarios.map((scenario) => {
                      const selected = state.scenarioId === scenario.id;
                      return (
                        <button
                          key={scenario.id}
                          type="button"
                          onClick={() => handleSelectScenario(scenario.id)}
                          aria-pressed={selected}
                          className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust ${
                            selected
                              ? "bg-canvas-subtle border-primary"
                              : "bg-canvas border-border hover:bg-canvas-subtle"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] uppercase tracking-wider text-ink-muted font-semibold">
                              {scenario.badge}
                            </span>
                            <span className="text-[11px] font-semibold text-ink tabular-nums">
                              {formatUsd(scenario.baseTotal)}
                            </span>
                          </div>
                          <p className="text-xs font-semibold text-ink mt-1">
                            {scenario.title}
                          </p>
                          <p className="text-[11px] text-ink-muted mt-0.5 leading-relaxed">
                            {scenario.summary}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-3 animate-fade-in-up">
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-ink">
                      {isEs
                        ? "2. Selecciona las partes del acuerdo"
                        : "2. Select agreement parties"}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {isEs
                        ? "Prueba distintas combinaciones de proveedor y cliente sin escribir nada."
                        : "Switch between provider and client setups in one click."}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {partyPresets.map((preset) => {
                      const selected = state.partyPresetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleSelectParty(preset.id)}
                          aria-pressed={selected}
                          className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust ${
                            selected
                              ? "bg-canvas-subtle border-primary"
                              : "bg-canvas border-border hover:bg-canvas-subtle"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[10px] uppercase tracking-wider text-ink-muted font-semibold">
                              {preset.label}
                            </span>
                            {selected && (
                              <CheckCircle2
                                className="w-4 h-4 text-primary shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <div className="grid grid-cols-2 gap-3 mt-2 text-xs">
                            <div className="min-w-0">
                              <span className="text-[10px] text-ink-faint block">
                                {isEs ? "Proveedor" : "Provider"}
                              </span>
                              <span className="font-semibold text-ink truncate block">
                                {preset.providerName}
                              </span>
                            </div>
                            <div className="min-w-0">
                              <span className="text-[10px] text-ink-faint block">
                                {isEs ? "Cliente" : "Client"}
                              </span>
                              <span className="font-semibold text-ink truncate block">
                                {preset.clientName}
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 3 && (
                <div className="space-y-3 animate-fade-in-up">
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-ink">
                      {isEs
                        ? "3. Elige un esquema de pagos por hitos"
                        : "3. Choose a milestone payment split"}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {isEs
                        ? "Compara cómo se reparten los desembolsos y cuándo se libera el código."
                        : "Compare how payouts split and when source code ownership unlocks."}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {paymentSplits.map((split) => {
                      const selected = state.paymentSplitId === split.id;
                      return (
                        <button
                          key={split.id}
                          type="button"
                          onClick={() => handleSelectSplit(split.id)}
                          aria-pressed={selected}
                          className={`w-full text-left rounded-xl border p-3.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust ${
                            selected
                              ? "bg-canvas-subtle border-primary"
                              : "bg-canvas border-border hover:bg-canvas-subtle"
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-ink">
                              {split.label}
                            </span>
                            {selected && (
                              <CheckCircle2
                                className="w-4 h-4 text-primary shrink-0"
                                aria-hidden="true"
                              />
                            )}
                          </div>
                          <p className="text-[11px] text-ink-muted mt-1 leading-relaxed">
                            {split.subtitle}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 4 && (
                <div className="space-y-3 animate-fade-in-up">
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-ink">
                      {isEs
                        ? "4. Activa o desactiva cláusulas"
                        : "4. Toggle protection clauses"}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {isEs
                        ? "Observa cómo impacta cada cláusula en el medidor de blindaje."
                        : "See how each clause impacts the protection coverage meter."}
                    </p>
                  </div>
                  <div className="space-y-2">
                    {clauseMeta.map((item) => {
                      const active = state.clauses[item.id];
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => handleToggleClause(item.id)}
                          aria-pressed={active}
                          className={`w-full text-left rounded-xl border p-3 transition-colors cursor-pointer flex items-start justify-between gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust ${
                            active
                              ? "bg-canvas-subtle border-primary"
                              : "bg-canvas border-border hover:bg-canvas-subtle"
                          }`}
                        >
                          <div className="space-y-0.5">
                            <p className="text-xs font-semibold text-ink">
                              {item.title}
                            </p>
                            <p className="text-[11px] text-ink-muted leading-snug">
                              {item.description}
                            </p>
                          </div>
                          <span
                            aria-hidden="true"
                            className={`mt-0.5 w-8 h-4.5 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                              active ? "bg-primary" : "bg-border"
                            }`}
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded-full bg-surface transition-transform duration-200 ${
                                active ? "translate-x-3.5" : "translate-x-0"
                              }`}
                            />
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {step === 5 && (
                <div className="space-y-3.5 animate-fade-in-up">
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-semibold text-ink">
                      {isEs
                        ? "5. Sella el acuerdo y comprueba su integridad"
                        : "5. Seal the agreement & verify integrity"}
                    </h2>
                    <p className="text-xs text-ink-muted">
                      {isEs
                        ? "Firma como ambas partes para sellar el hash SHA-256."
                        : "Sign as both parties to lock the SHA-256 fingerprint."}
                    </p>
                  </div>

                  <div className="space-y-2">
                    {providerSigned ? (
                      <div className="w-full px-3.5 py-2.5 rounded-lg bg-canvas-subtle border border-border flex items-center justify-between gap-2 text-xs">
                        <span className="text-ink font-medium truncate">
                          {state.providerName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-ink font-semibold shrink-0">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-400"
                            aria-hidden="true"
                          />
                          {isEs ? "Firmado" : "Signed"}
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSignParty("provider")}
                        className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                      >
                        <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isEs
                            ? `Firmar como Proveedor (${state.providerName})`
                            : `Sign as Provider (${state.providerName})`}
                        </span>
                      </button>
                    )}

                    {clientSigned ? (
                      <div className="w-full px-3.5 py-2.5 rounded-lg bg-canvas-subtle border border-border flex items-center justify-between gap-2 text-xs">
                        <span className="text-ink font-medium truncate">
                          {state.clientName}
                        </span>
                        <span className="inline-flex items-center gap-1 text-ink font-semibold shrink-0">
                          <CheckCircle2
                            className="w-3.5 h-3.5 text-emerald-400"
                            aria-hidden="true"
                          />
                          {isEs ? "Firmado" : "Signed"}
                        </span>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleSignParty("client")}
                        className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-surface hover:bg-surface-hover border border-ink-faint/35 text-ink text-xs font-semibold transition-colors cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                      >
                        <PenTool className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>
                          {isEs
                            ? `Firmar como Cliente (${state.clientName})`
                            : `Sign as Client (${state.clientName})`}
                        </span>
                      </button>
                    )}
                  </div>

                  {bothSigned && (
                    <div className="pt-3 border-t border-border space-y-2.5 animate-fade-in-up">
                      <button
                        type="button"
                        onClick={() => setIsTampered((prev) => !prev)}
                        className="w-full min-h-[40px] px-4 py-2 rounded-lg bg-surface hover:bg-surface-hover border border-ink-faint/35 text-ink text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                      >
                        <FlaskConical
                          className="w-3.5 h-3.5 text-ink-muted"
                          aria-hidden="true"
                        />
                        <span>
                          {isTampered
                            ? isEs
                              ? "Restaurar contrato original"
                              : "Restore original contract"
                            : isEs
                              ? "Simular modificación indebida (+$1)"
                              : "Simulate unauthorized edit (+$1)"}
                        </span>
                      </button>

                      <Link
                        href="/register"
                        className="w-full min-h-[42px] px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold transition-colors flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                      >
                        <span>
                          {isEs
                            ? "Crear mi primer contrato gratis"
                            : "Create my first free contract"}
                        </span>
                        <ArrowRight
                          className="w-3.5 h-3.5 shrink-0"
                          aria-hidden="true"
                        />
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between gap-3 shrink-0">
              {step > 1 ? (
                <button
                  type="button"
                  onClick={() =>
                    setStep((prev) => (prev - 1) as SimulationStep)
                  }
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface hover:bg-surface-hover border border-border text-xs font-medium text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEs ? "Anterior" : "Previous"}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium text-ink-muted hover:text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEs ? "Reiniciar" : "Reset"}</span>
                </button>
              )}

              {step < 5 ? (
                <button
                  type="button"
                  onClick={() =>
                    setStep((prev) => (prev + 1) as SimulationStep)
                  }
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink text-xs font-semibold transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                >
                  <span>{isEs ? "Siguiente paso" : "Next step"}</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleRestart}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-surface hover:bg-surface-hover border border-border text-xs font-medium text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{isEs ? "Reiniciar" : "Reset"}</span>
                </button>
              )}
            </div>
          </div>

          <div className="lg:col-span-7 min-h-0">
            <SimulatorVisualPanel
              locale={locale}
              step={step}
              state={state}
              scenario={activeScenario}
              clauseMeta={clauseMeta}
              currentHash={currentHash}
              sealedHash={sealedHash}
              providerSigned={providerSigned}
              clientSigned={clientSigned}
              isTampered={isTampered}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
