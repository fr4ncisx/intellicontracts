"use client";

import React from "react";
import { ErrorStatusCard } from "@/shared/components/ErrorStatusCard";
import { useI18n } from "@/shared/i18n/i18n-context";

interface ErrorPageProps {
  readonly error: Error & { digest?: string };
  readonly reset: () => void;
}

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  const { t } = useI18n();

  return (
    <ErrorStatusCard
      statusCode={500}
      title={t.errors.serverErrorTitle}
      description={t.errors.serverErrorDesc}
      diagnosticLabel={t.errors.diagnosticContext}
      technicalDetails={
        error.digest ? `Digest: ${error.digest}` : error.message
      }
      primaryAction={{
        label: t.errors.retryOperation,
        onClick: () => reset(),
      }}
      secondaryAction={{
        label: t.errors.goHome,
        href: "/",
      }}
    />
  );
}
