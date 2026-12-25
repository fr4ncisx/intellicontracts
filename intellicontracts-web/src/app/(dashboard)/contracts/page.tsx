import React from "react";
import type { Metadata } from "next";
import { ContractsDashboard } from "@/features/contracts/components/ContractsDashboard";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("contracts", "/contracts");
}

export default function ContractsPage() {
  return <ContractsDashboard />;
}
