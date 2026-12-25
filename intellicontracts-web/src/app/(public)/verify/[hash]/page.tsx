import React from "react";
import type { Metadata } from "next";
import { VerificationPortal } from "@/features/verification/components/VerificationPortal";
import { getDictionary } from "@/shared/i18n/server";

interface VerifyPageProps {
  readonly params: Promise<{
    readonly hash: string;
  }>;
}

export async function generateMetadata({
  params,
}: VerifyPageProps): Promise<Metadata> {
  const [{ hash }, t] = await Promise.all([params, getDictionary()]);
  const shortHash = hash.length > 12 ? `${hash.slice(0, 12)}...` : hash;
  return {
    title: `${t.titles.verify} #${shortHash}`,
    description: `Inspect cryptographic non-repudiation proof, parties, and zero-knowledge status for agreement SHA-256 ${hash}.`,
    alternates: {
      canonical: `/verify/${hash}`,
    },
  };
}

export default async function VerifyHashPage({
  params,
}: Readonly<VerifyPageProps>) {
  const { hash } = await params;

  return (
    <main className="min-h-[calc(100vh-4rem)] bg-canvas text-ink py-12 px-4 sm:px-6 lg:px-8">
      <VerificationPortal hashQuery={hash} />
    </main>
  );
}
