import React from "react";
import type { Metadata } from "next";
import { VerificationPortal } from "@/features/verification/components/VerificationPortal";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("verify", "/verify");
}

interface VerifyIndexPageProps {
  readonly searchParams?: Promise<{
    readonly hash?: string;
    readonly id?: string;
    readonly code?: string;
  }>;
}

export default async function VerifyIndexPage({
  searchParams,
}: Readonly<VerifyIndexPageProps>) {
  const resolvedParams = searchParams ? await searchParams : undefined;
  const initialQuery =
    resolvedParams?.hash || resolvedParams?.id || resolvedParams?.code || "";

  return (
    <main className="bg-canvas text-ink py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <VerificationPortal hashQuery={initialQuery} />
    </main>
  );
}
