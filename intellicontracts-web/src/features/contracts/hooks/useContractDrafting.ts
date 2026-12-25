"use client";

import { useState, useTransition } from "react";
import { IT_TEMPLATES, ContractTemplate } from "../templates/it-templates";
import { createContract, publishContract } from "../services/contract-api";
import { CreateContractSchema } from "@intellicontracts/schemas";
import { safeValidate } from "@/shared/utils/zod-helpers";
import {
  generateKeyPair,
  exportPublicKey,
  signData,
} from "../../crypto/engine/webCrypto";
import {
  getKeyPair,
  storeKeyPair,
} from "../../crypto/storage/indexedDbKeystore";
import { canonicalize } from "../../crypto/canonicalizer/rfc8785";

export interface MilestoneDraft {
  readonly id: string;
  readonly title: string;
  readonly description: string;
  readonly deliverableCriteria: string;
  readonly amount: number;
  readonly currency: string;
}

export function useContractDrafting() {
  const [isPending, startTransition] = useTransition();
  const [selectedTemplate, setSelectedTemplate] =
    useState<ContractTemplate | null>(IT_TEMPLATES[0] ?? null);

  const [freelancerName, setFreelancerName] = useState("");
  const [freelancerEmail, setFreelancerEmail] = useState("");
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientTaxId, setClientTaxId] = useState("");

  const [currency, setCurrency] = useState("USD");
  const [ipHoldback, setIpHoldback] = useState(true);
  const [scopeCreepProtection, setScopeCreepProtection] = useState(true);
  const [feedbackTimeoutHours, setFeedbackTimeoutHours] = useState(72);
  const [expiresInHours, setExpiresInHours] = useState(168);

  const [milestones, setMilestones] = useState<MilestoneDraft[]>([
    {
      id: "m1",
      title: "Milestone 1: Architectural Foundation & CI/CD",
      description:
        "Clean Architecture scaffolding, domain entities, and automated deployment pipeline.",
      deliverableCriteria:
        "Passes automated tests and staging deployment URL verified.",
      amount: 2500,
      currency: "USD",
    },
    {
      id: "m2",
      title: "Milestone 2: Core Feature Implementation & Sign-off",
      description:
        "Production-ready modules, security hardening, and OWASP audit review.",
      deliverableCriteria:
        "100% test coverage for critical paths and staging sign-off.",
      amount: 3500,
      currency: "USD",
    },
  ]);

  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [createdContractId, setCreatedContractId] = useState<string | null>(
    null,
  );
  const [visualSignature, setVisualSignature] = useState<{
    dataUrl: string;
    hashSha256: string;
  } | null>(null);

  const addMilestone = () => {
    const newId = `m-${Date.now()}`;
    setMilestones((prev) => [
      ...prev,
      {
        id: newId,
        title: `Milestone ${prev.length + 1}: Deliverable`,
        description: "Detailed scope item description.",
        deliverableCriteria: "Acceptance verification criteria.",
        amount: 1500,
        currency,
      },
    ]);
  };

  const removeMilestone = (id: string) => {
    if (milestones.length <= 1) return;
    setMilestones((prev) => prev.filter((m) => m.id !== id));
  };

  const updateMilestone = (
    id: string,
    field: "title" | "amount" | "description" | "deliverableCriteria",
    value: string | number,
  ) => {
    setMilestones((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m)),
    );
  };

  const totalAmount = milestones.reduce(
    (sum, m) => sum + (Number(m.amount) || 0),
    0,
  );

  const submitDraft = () => {
    if (!selectedTemplate) return;
    if (!visualSignature) {
      setErrorMessage(
        "Please draw and bind your visual handwritten signature in the dual-layer signature box below before publishing.",
      );
      return;
    }

    startTransition(async () => {
      setErrorMessage(null);
      setStatusMessage(
        "Step 1/4: Generating or loading local ECDSA P-256 cryptographic identity...",
      );

      try {
        let keyPair = await getKeyPair("issuer_identity");
        if (!keyPair) {
          keyPair = await generateKeyPair();
          await storeKeyPair(keyPair, "issuer_identity");
        }
        const publicKeyJwk = await exportPublicKey(keyPair.publicKey);

        setStatusMessage(
          "Step 2/4: Registering draft contract and compiling canonical payload...",
        );

        const payload = {
          title: selectedTemplate.title,
          category: selectedTemplate.category,
          freelancerEmail: freelancerEmail.trim(),
          freelancerName: freelancerName.trim(),
          clientEmail: clientEmail.trim(),
          clientName: clientName.trim(),
          clientTaxId: clientTaxId.trim(),
          currency: currency as "USD" | "EUR" | "GBP",
          terms: {
            ipOwnershipHoldback: ipHoldback,
            scopeCreepProtection,
            feedbackTimeoutHours,
            visualSignatureHash: visualSignature?.hashSha256,
          },
          milestones: milestones.map((m) => ({
            title: m.title,
            description: m.description,
            deliverableCriteria: m.deliverableCriteria,
            amountCents: Math.round(Number(m.amount) * 100),
            currency,
          })),
        };

        const validation = safeValidate(CreateContractSchema, payload);
        if (!validation.success) {
          const firstErr =
            Object.values(validation.errors)[0] ||
            "Por favor revise los datos del contrato.";
          setErrorMessage(firstErr);
          setStatusMessage(null);
          return;
        }

        const contract = await createContract(validation.data);

        const rawId =
          typeof contract.id === "string" ? contract.id : contract.id.value;

        setStatusMessage(
          "Step 3/4: Computing P-256 WebCrypto digital signature...",
        );
        const payloadToSign = canonicalize(contract.canonicalPayload);
        const signatureBase64 = await signData(
          keyPair.privateKey,
          payloadToSign,
        );

        setStatusMessage(
          "Step 4/4: Sealing contract with SHA-256 and dispatching signing invitation...",
        );
        const expiresAt = new Date(
          Date.now() + expiresInHours * 3600 * 1000,
        ).toISOString();
        const clientSignBaseUrl =
          typeof window !== "undefined"
            ? `${window.location.origin}/sign`
            : undefined;

        await publishContract(rawId, {
          freelancerPublicKeyJwk: publicKeyJwk as unknown as {
            readonly [key: string]: unknown;
          },
          signatureBase64,
          expiresAtUtc: expiresAt,
          clientSignBaseUrl,
          visualSignatureBase64: visualSignature.dataUrl,
          visualSignatureHash: visualSignature.hashSha256,
        });

        setCreatedContractId(rawId);
        setStatusMessage("Contract successfully sealed and published!");
      } catch (err) {
        setErrorMessage(
          err instanceof Error ? err.message : "An unexpected error occurred.",
        );
      }
    });
  };

  return {
    isPending,
    selectedTemplate,
    setSelectedTemplate,
    freelancerName,
    setFreelancerName,
    freelancerEmail,
    setFreelancerEmail,
    clientName,
    setClientName,
    clientEmail,
    setClientEmail,
    clientTaxId,
    setClientTaxId,
    currency,
    setCurrency,
    ipHoldback,
    setIpHoldback,
    scopeCreepProtection,
    setScopeCreepProtection,
    feedbackTimeoutHours,
    setFeedbackTimeoutHours,
    expiresInHours,
    setExpiresInHours,
    milestones,
    addMilestone,
    removeMilestone,
    updateMilestone,
    totalAmount,
    statusMessage,
    errorMessage,
    createdContractId,
    visualSignature,
    setVisualSignature,
    submitDraft,
  };
}
