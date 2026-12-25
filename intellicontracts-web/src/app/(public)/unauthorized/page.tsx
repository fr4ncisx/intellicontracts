import React from "react";
import type { Metadata } from "next";
import { ErrorStatusCard } from "@/shared/components/ErrorStatusCard";
import { getDictionary, getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("unauthorized", "/unauthorized", undefined, {
    index: false,
    follow: false,
  });
}

export default async function UnauthorizedPage() {
  const t = await getDictionary();

  return (
    <ErrorStatusCard
      statusCode={401}
      title={t.errors.unauthorizedTitle}
      description={t.errors.unauthorizedDesc}
      primaryAction={{
        label: t.errors.goToLogin,
        href: "/login",
      }}
      secondaryAction={{
        label: t.errors.goHome,
        href: "/",
      }}
    />
  );
}
