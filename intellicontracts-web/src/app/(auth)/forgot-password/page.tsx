import React from "react";
import type { Metadata } from "next";
import { ForgotPasswordForm } from "@/features/auth/components/ForgotPasswordForm";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("forgotPassword", "/forgot-password");
}

export default function ForgotPasswordPage() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-canvas flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="relative z-10">
        <ForgotPasswordForm />
      </div>
    </main>
  );
}
