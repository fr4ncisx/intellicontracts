import React from "react";
import type { Metadata } from "next";
import { SecuritySettings } from "@/features/auth/components/SecuritySettings";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("security", "/settings/security", undefined, {
    index: false,
    follow: false,
  });
}

export default function SecuritySettingsPage() {
  return <SecuritySettings />;
}
