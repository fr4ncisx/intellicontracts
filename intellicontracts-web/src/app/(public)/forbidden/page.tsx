import React from "react";
import type { Metadata } from "next";
import { ErrorStatusCard } from "@/shared/components/ErrorStatusCard";
import { getDictionary, getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("forbidden", "/forbidden", undefined, {
    index: false,
    follow: false,
  });
}

export default async function ForbiddenPage() {
  const t = await getDictionary();

  return (
    <ErrorStatusCard
      statusCode={403}
      title={t.errors.forbiddenTitle}
      description={t.errors.forbiddenDesc}
      primaryAction={{
        label: t.errors.myContracts,
        href: "/contracts",
      }}
      secondaryAction={{
        label: t.errors.publicVerifier,
        href: "/verify",
      }}
    />
  );
}
