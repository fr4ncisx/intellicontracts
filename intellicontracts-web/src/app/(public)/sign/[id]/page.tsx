import React from "react";
import type { Metadata } from "next";
import { SignerPortal } from "../../../../features/signing/components/SignerPortal";
import { getDictionary } from "@/shared/i18n/server";

interface SignPageProps {
  readonly params: Promise<{ readonly id: string }>;
}

export async function generateMetadata({
  params,
}: SignPageProps): Promise<Metadata> {
  const [{ id }, t] = await Promise.all([params, getDictionary()]);
  return {
    title: t.titles.sign,
    description:
      "Review terms, capture visual handwritten signature, and execute agreement using browser WebCrypto ECDSA P-256.",
    alternates: {
      canonical: `/sign/${id}`,
    },
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default async function SignPage({ params }: Readonly<SignPageProps>) {
  const { id } = await params;

  return (
    <main className="min-h-screen bg-black text-zinc-100 py-12 px-4 sm:px-6 lg:px-8">
      <SignerPortal contractId={id} />
    </main>
  );
}
