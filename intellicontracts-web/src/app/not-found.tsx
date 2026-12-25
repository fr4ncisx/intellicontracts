import React from "react";
import type { Metadata } from "next";
import { ErrorStatusCard } from "@/shared/components/ErrorStatusCard";
import { getDictionary } from "@/shared/i18n/server";

export const metadata: Metadata = {
  title: "404",
  robots: {
    index: false,
    follow: false,
  },
};

export default async function NotFoundPage() {
  const t = await getDictionary();

  return (
    <>
      <title>{`IntelliContracts -- ${t.titles.notFound}`}</title>
      <ErrorStatusCard
        statusCode={404}
        title={t.errors.notFoundTitle}
        description={t.errors.notFoundDesc}
        primaryAction={{
          label: t.errors.goHome,
          href: "/",
        }}
        secondaryAction={{
          label: t.errors.publicVerifier,
          href: "/verify",
        }}
      />
    </>
  );
}
