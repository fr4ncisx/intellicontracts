import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ContractBuilder } from "../../../../features/contracts/components/ContractBuilder";
import { getLocalizedPageMetadata, getDictionary } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("newContract", "/contracts/new");
}

export default async function NewContractPage() {
  const t = await getDictionary();

  return (
    <main className="min-h-screen bg-black py-10 px-4 sm:px-6 lg:px-8 text-ink">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center gap-2 text-xs text-ink-faint font-medium">
          <Link
            href="/contracts"
            className="hover:text-ink-muted flex items-center gap-1.5 transition"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{t.nav.contracts}</span>
          </Link>
          <span className="text-zinc-700">/</span>
          <span className="text-ink-muted">{t.nav.newContract}</span>
        </div>

        <div className="text-center mb-8">
          <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
            {t.drafting.assemblyTitle}
          </h1>
          <p className="mt-3 text-sm text-ink-muted max-w-2xl mx-auto leading-relaxed">
            {t.drafting.assemblyDesc}
          </p>
        </div>

        <ContractBuilder />
      </div>
    </main>
  );
}
