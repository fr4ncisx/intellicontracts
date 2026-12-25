import React from "react";
import type { Metadata } from "next";
import { OnboardingForm } from "@/features/auth/components/OnboardingForm";
import { getLocalizedPageMetadata } from "@/shared/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return getLocalizedPageMetadata("onboarding", "/onboarding");
}

export default function OnboardingPage() {
  return (
    <main className="min-h-[calc(100vh-4rem)] bg-canvas flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
      <div className="relative z-10">
        <OnboardingForm />
      </div>
    </main>
  );
}
