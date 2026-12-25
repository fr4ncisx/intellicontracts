import React from "react";
import type { Metadata } from "next";
import { LoginForm } from "@/features/auth/components/LoginForm";
import { AuthSplitLayout } from "@/features/auth/components/AuthSplitLayout";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("login", "/login");
}

export default function LoginPage() {
  return (
    <AuthSplitLayout>
      <LoginForm />
    </AuthSplitLayout>
  );
}
