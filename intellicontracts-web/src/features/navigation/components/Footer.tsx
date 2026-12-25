"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ShieldCheck, Lock, FileText, Scale } from "lucide-react";
import { useI18n } from "@/shared/i18n/i18n-context";
import { useAuthStore } from "@/features/auth/stores/auth-store";

export function Footer() {
  const pathname = usePathname();
  const { t } = useI18n();
  const { isAuthenticated } = useAuthStore();

  if (pathname === "/how-it-works") {
    return null;
  }

  return (
    <footer className="border-t border-border bg-canvas-subtle py-12 px-4 sm:px-6 lg:px-8 text-xs text-ink-muted mt-auto">
      <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-8 pb-12 border-b border-border">
        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-ink font-semibold uppercase tracking-wider text-[11px]">
            <FileText
              className="w-3.5 h-3.5 text-ink-muted shrink-0"
              aria-hidden="true"
            />
            <h4>{t.footer.platform}</h4>
          </div>
          <ul className="space-y-2">
            {isAuthenticated ? (
              <>
                <li>
                  <Link
                    href="/contracts"
                    className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
                  >
                    {t.nav.contracts}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/contracts/new"
                    className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
                  >
                    {t.nav.newContract}
                  </Link>
                </li>
              </>
            ) : (
              <>
                <li>
                  <Link
                    href="/#features"
                    className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
                  >
                    {t.nav.features}
                  </Link>
                </li>
                <li>
                  <Link
                    href="/#templates"
                    className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
                  >
                    {t.nav.templates}
                  </Link>
                </li>
              </>
            )}
            <li>
              <Link
                href="/verify"
                className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
              >
                {t.nav.verify}
              </Link>
            </li>
            <li>
              <Link
                href="/settings/keys"
                className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
              >
                {t.nav.keys}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-ink font-semibold uppercase tracking-wider text-[11px]">
            <Scale
              className="w-3.5 h-3.5 text-ink-muted shrink-0"
              aria-hidden="true"
            />
            <h4>{t.footer.legal}</h4>
          </div>
          <ul className="space-y-2">
            <li>
              <Link
                href="/terms"
                className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
              >
                {t.footer.termsLink}
              </Link>
            </li>
            <li>
              <Link
                href="/privacy"
                className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
              >
                {t.footer.privacyLink}
              </Link>
            </li>
            <li>
              <Link
                href="/gdpr"
                className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
              >
                {t.footer.gdprLink}
              </Link>
            </li>
            <li>
              <Link
                href="/terms#sla"
                className="hover:text-ink transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded"
              >
                {t.footer.templateSLA}
              </Link>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-ink font-semibold uppercase tracking-wider text-[11px]">
            <Lock
              className="w-3.5 h-3.5 text-ink-muted shrink-0"
              aria-hidden="true"
            />
            <h4>{t.footer.security}</h4>
          </div>
          <ul className="space-y-2">
            <li>{t.footer.cryptographicSignatures}</li>
            <li>{t.footer.immutableIntegrity}</li>
            <li>{t.footer.certifiedTimestamping}</li>
            <li>{t.footer.secureInfrastructure}</li>
          </ul>
        </div>

        <div className="space-y-3">
          <div className="flex items-center gap-1.5 text-ink font-semibold uppercase tracking-wider text-[11px]">
            <ShieldCheck
              className="w-3.5 h-3.5 text-ink-muted shrink-0"
              aria-hidden="true"
            />
            <h4>{t.footer.trust}</h4>
          </div>
          <ul className="space-y-2">
            <li>{t.footer.intellectualPropertyCustody}</li>
            <li>{t.footer.nonRepudiationTerms}</li>
            <li>{t.footer.independentAudit}</li>
            <li>{t.footer.disasterRecovery}</li>
          </ul>
        </div>
      </div>

      <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-ink-faint text-[11px]">
        <p>{t.footer.copyright}</p>
        <div className="flex flex-wrap items-center gap-4 sm:gap-6">
          <Link
            href="/terms"
            className="hover:text-ink-muted transition-colors focus-visible:outline-none focus-visible:underline"
          >
            {t.footer.termsLink}
          </Link>
          <Link
            href="/privacy"
            className="hover:text-ink-muted transition-colors focus-visible:outline-none focus-visible:underline"
          >
            {t.footer.privacyLink}
          </Link>
          <Link
            href="/gdpr"
            className="hover:text-ink-muted transition-colors focus-visible:outline-none focus-visible:underline"
          >
            {t.footer.gdprLink}
          </Link>
          <span>{t.footer.sla}</span>
          <span>{t.footer.zk}</span>
        </div>
      </div>
    </footer>
  );
}
