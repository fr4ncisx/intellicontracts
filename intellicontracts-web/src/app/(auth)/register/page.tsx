import React from "react";
import type { Metadata } from "next";
import { RegisterForm } from "@/features/auth/components/RegisterForm";
import { AuthSplitLayout } from "@/features/auth/components/AuthSplitLayout";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("register", "/register");
}

export default function RegisterPage() {
  return (
    <AuthSplitLayout>
      <RegisterForm />
    </AuthSplitLayout>
  );
}
