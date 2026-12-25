import type { Metadata } from "next";
import { ContractSimulator } from "@/features/how-it-works/components/ContractSimulator";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("howItWorks", "/how-it-works");
}

export default function HowItWorksPage() {
  return <ContractSimulator />;
}
