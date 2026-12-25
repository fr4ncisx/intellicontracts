import React from "react";
import type { Metadata } from "next";
import { ErrorStatusCard } from "@/shared/components/ErrorStatusCard";
import { getDictionary, getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("rateLimited", "/rate-limited", undefined, {
    index: false,
    follow: false,
  });
}

export default async function RateLimitedPage() {
  const t = await getDictionary();

  return (
    <ErrorStatusCard
      statusCode={429}
      title={t.errors.rateLimitedTitle}
      description={t.errors.rateLimitedDesc}
      primaryAction={{
        label: t.errors.goHome,
        href: "/",
      }}
      secondaryAction={{
        label: t.errors.publicVerifier,
        href: "/verify",
      }}
    />
  );
}
