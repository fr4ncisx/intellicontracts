"use client";

import { useEffect, useRef } from "react";

export type ContractEventType =
  | "CONTRACT_PUBLISHED"
  | "SIGNATURE_SUBMITTED"
  | "CONTRACT_FULLY_SIGNED"
  | "MILESTONE_ACCEPTED"
  | "ADDENDUM_CREATED"
  | "ESCROW_DEPOSITED"
  | "ESCROW_RELEASED"
  | "IP_RELEASE_ISSUED";

export interface ContractStreamEvent {
  readonly contractId: string;
  readonly eventType: ContractEventType;
  readonly timestampUtc: string;
  readonly payload: Record<string, unknown>;
}

import { getInternalApiUrl } from "@/shared/config/env";

export function useContractEvents(
  contractId: string | null,
  onEvent: (event: ContractStreamEvent) => void,
) {
  const onEventRef = useRef(onEvent);
  onEventRef.current = onEvent;

  useEffect(() => {
    if (!contractId || typeof window === "undefined") return;

    const apiBase = getInternalApiUrl();
    const sseUrl = `${apiBase}/api/v1/contracts/${contractId}/events`;

    const eventSource = new EventSource(sseUrl);

    eventSource.onmessage = (e) => {
      try {
        const parsed = JSON.parse(e.data) as ContractStreamEvent;
        onEventRef.current(parsed);
      } catch {
        // Ignore unparseable frames
      }
    };

    eventSource.onerror = () => {
      // Native EventSource automatically retries on disconnect
    };

    return () => {
      eventSource.close();
    };
  }, [contractId]);
}
