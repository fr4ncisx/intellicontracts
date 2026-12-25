import React from "react";
import type { Metadata } from "next";
import { KeyManagementSettings } from "@/features/crypto/components/KeyManagementSettings";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("keys", "/settings/keys", undefined, {
    index: false,
    follow: false,
  });
}

export default function KeyManagementSettingsPage() {
  return <KeyManagementSettings />;
}
