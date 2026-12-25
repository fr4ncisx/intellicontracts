import React from "react";
import type { Metadata } from "next";
import { ContractDetailView } from "@/features/contracts/components/ContractDetailView";
import { getDictionary } from "@/shared/i18n/server";

interface ContractDetailPageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export async function generateMetadata({
  params,
}: ContractDetailPageProps): Promise<Metadata> {
  const [{ id }, t] = await Promise.all([params, getDictionary()]);
  const shortId = id.length > 8 ? `${id.slice(0, 8)}...` : id;
  return {
    title: `${t.titles.contractDetail} #${shortId}`,
    description: `Inspect milestones, legal terms, zero-knowledge IP holdback, and cryptographic signatures for agreement ${id}.`,
    alternates: {
      canonical: `/contracts/${id}`,
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function ContractDetailPage({
  params,
}: Readonly<ContractDetailPageProps>) {
  const { id } = await params;
  return <ContractDetailView contractId={id} />;
}
