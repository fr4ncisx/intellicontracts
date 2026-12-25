"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  generateKeyPair,
  exportPublicKey,
} from "@/features/crypto/engine/webCrypto";
import {
  getKeyPair,
  storeKeyPair,
} from "@/features/crypto/storage/indexedDbKeystore";
import {
  computeJwkThumbprint,
  exportEncryptedKeystore,
  importEncryptedKeystore,
  type KeystoreBackup,
} from "@/features/crypto/engine/keystoreBackup";
import {
  SkeletonCard,
  LoadingSpinner,
} from "@/shared/components/LoadingSkeleton";
import { useI18n } from "@/shared/i18n/i18n-context";

export const KeyManagementSettings: React.FC = () => {
  const { t } = useI18n();
  const [publicKeyJwk, setPublicKeyJwk] = useState<JsonWebKey | null>(null);
  const [thumbprint, setThumbprint] = useState<string>("");
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [showExportModal, setShowExportModal] = useState<boolean>(false);
  const [exportPassphrase, setExportPassphrase] = useState<string>("");
  const [exportPassphraseConfirm, setExportPassphraseConfirm] =
    useState<string>("");
  const [isExporting, setIsExporting] = useState<boolean>(false);

  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [importPassphrase, setImportPassphrase] = useState<string>("");
  const [importJsonText, setImportJsonText] = useState<string>("");
  const [isImporting, setIsImporting] = useState<boolean>(false);

  const loadOrCreateIdentity = async () => {
    setIsLoading(true);
    setFeedback(null);
    try {
      let keyPair = await getKeyPair();
      if (!keyPair) {
        keyPair = await generateKeyPair();
        await storeKeyPair(keyPair);
      }
      const jwk = await exportPublicKey(keyPair.publicKey);
      setPublicKeyJwk(jwk);
      const fp = await computeJwkThumbprint(jwk);
      setThumbprint(fp);
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Failed to access local cryptographic vault.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadOrCreateIdentity();
  }, []);

  const handleExportBackup = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (exportPassphrase.length < 8) {
      setFeedback({
        type: "error",
        message: "Passphrase must be at least 8 characters long.",
      });
      return;
    }
    if (exportPassphrase !== exportPassphraseConfirm) {
      setFeedback({
        type: "error",
        message: "Passphrase confirmation does not match.",
      });
      return;
    }

    setIsExporting(true);
    setFeedback(null);
    try {
      const keyPair = await getKeyPair();
      if (!keyPair) throw new Error("No active keystore found to export.");

      const backup = await exportEncryptedKeystore(keyPair, exportPassphrase);
      const dataStr =
        "data:text/json;charset=utf-8," +
        encodeURIComponent(JSON.stringify(backup, null, 2));
      const downloadAnchor = document.createElement("a");
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute(
        "download",
        `intellicontracts-keystore-${backup.fingerprint.slice(0, 8)}.json`,
      );
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();

      setShowExportModal(false);
      setExportPassphrase("");
      setExportPassphraseConfirm("");
      try {
        localStorage.setItem(
          "intellicontracts_last_backup_at",
          new Date().toISOString(),
        );
      } catch {
        return;
      }
      setFeedback({
        type: "success",
        message:
          "Encrypted backup exported securely. Store your passphrase safely.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error ? err.message : "Keystore backup export failed.",
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleImportBackup = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!importJsonText.trim()) {
      setFeedback({
        type: "error",
        message: "Please provide a valid backup JSON file or text.",
      });
      return;
    }

    setIsImporting(true);
    setFeedback(null);
    try {
      const parsed = JSON.parse(importJsonText) as KeystoreBackup;
      const restored = await importEncryptedKeystore(parsed, importPassphrase);
      await storeKeyPair(restored);

      const jwk = await exportPublicKey(restored.publicKey);
      setPublicKeyJwk(jwk);
      const fp = await computeJwkThumbprint(jwk);
      setThumbprint(fp);

      setShowImportModal(false);
      setImportJsonText("");
      setImportPassphrase("");
      setFeedback({
        type: "success",
        message: "Cryptographic identity successfully decrypted and restored.",
      });
    } catch (err) {
      setFeedback({
        type: "error",
        message:
          err instanceof Error
            ? err.message
            : "Import failed. Check your passphrase and JSON validity.",
      });
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setImportJsonText(text);
  };

  return (
    <main className="min-h-screen bg-canvas text-ink py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs text-ink-faint font-medium">
              <Link
                href="/contracts"
                className="hover:text-ink-muted transition"
              >
                {t.nav.contracts}
              </Link>
              <span className="text-slate-700">/</span>
              <span className="text-ink-muted">{t.keys.title}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-white tracking-tight mt-2">
              {t.keys.title}
            </h1>
            <p className="text-sm text-ink-muted mt-1">{t.keys.subtitle}</p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/settings/security"
              className="px-4 py-2.5 bg-surface border border-border hover:bg-surface-elevated text-ink-muted text-xs font-semibold rounded-xl shadow-sm transition"
            >
              Seguridad & 2FA
            </Link>
            <button
              type="button"
              onClick={() => setShowExportModal(true)}
              className="px-4 py-2.5 bg-primary hover:bg-primary-hover text-primary-ink text-xs font-bold rounded-xl shadow-sm transition cursor-pointer"
            >
              {t.keys.exportBackupBtn}
            </button>
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="px-4 py-2.5 bg-surface border border-border hover:bg-surface-elevated text-ink text-xs font-semibold rounded-xl shadow-sm transition cursor-pointer"
            >
              {t.keys.restoreBackupBtn}
            </button>
          </div>
        </div>

        {!showExportModal && !showImportModal && feedback && (
          <div
            className={`p-4 rounded-2xl text-sm font-medium border bg-surface-elevated text-ink border-border border-l-2 ${
              feedback.type === "success"
                ? "border-l-success"
                : "border-l-danger"
            }`}
          >
            {feedback.message}
          </div>
        )}

        <div className="p-5 bg-surface-elevated border border-border rounded-2xl space-y-2 text-xs">
          <span className="font-bold text-ink block text-sm">
            {t.keys.infoBannerTitle}
          </span>
          <p className="text-ink-muted leading-relaxed">
            {t.keys.infoBannerDesc}
          </p>
        </div>

        <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-surface-elevated border border-border text-ink-muted flex items-center justify-center font-semibold text-sm">
                EC
              </div>
              <div>
                <h2 className="text-base font-bold text-white">
                  {t.keys.activeIdentity}
                </h2>
                <p className="text-xs text-ink-muted">
                  ECDSA with Curve P-256 (secp256r1) & SHA-256
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-surface-elevated text-ink border border-border text-xs font-medium rounded-md">
              <span
                className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"
                aria-hidden="true"
              />
              {t.keys.nonExtractableBadge}
            </span>
          </div>

          {isLoading ? (
            <SkeletonCard />
          ) : (
            <div className="space-y-4">
              <div className="bg-surface rounded-2xl p-4 border border-border">
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block">
                  {t.keys.thumbprintLabel}
                </span>
                <span className="text-xs text-ink break-all font-semibold mt-1 block tracking-tight">
                  {thumbprint || "Computing thumbprint..."}
                </span>
              </div>

              <div>
                <span className="text-[11px] font-bold text-ink-muted uppercase tracking-wider block mb-1">
                  Public Key (JSON Web Key)
                </span>
                <pre className="bg-surface text-ink-muted text-xs p-4 rounded-2xl border border-border overflow-x-auto font-sans font-medium whitespace-pre-wrap">
                  {publicKeyJwk
                    ? JSON.stringify(publicKeyJwk, null, 2)
                    : "No public key loaded."}
                </pre>
              </div>
            </div>
          )}
        </div>

        <div className="bg-surface rounded-2xl border border-border p-6 sm:p-8 shadow-xl space-y-3">
          <h3 className="text-sm font-bold text-white">
            {t.keys.securityArchTitle}
          </h3>
          <p className="text-xs text-ink-muted leading-relaxed">
            {t.keys.securityArchDesc}
          </p>
        </div>

        {showExportModal && (
          <div className="fixed inset-0 bg-black/55 backdrop-blur-md flex items-center justify-center p-4 z-[100]">
            <div className="bg-surface rounded-2xl border border-border shadow-sm max-w-md w-full p-6 sm:p-8 space-y-4 text-ink">
              <h3 className="text-base font-bold text-white">
                Export Encrypted Keystore
              </h3>
              <p className="text-xs text-ink-muted">
                Protects your P-256 private key using PBKDF2 (600,000 iterations
                SHA-512) and AES-256-GCM.
              </p>

              {feedback?.type === "error" && (
                <div className="p-3 mb-4 rounded-xl text-xs font-semibold bg-surface-elevated text-ink border border-border border-l-2 border-l-danger">
                  {feedback.message}
                </div>
              )}

              <form onSubmit={handleExportBackup} className="space-y-3">
                <div>
                  <label
                    htmlFor="export-passphrase"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    Backup Passphrase (min 8 chars){" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="export-passphrase"
                    type="password"
                    required
                    value={exportPassphrase}
                    onChange={(e) => setExportPassphrase(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 bg-surface border border-border rounded-xl text-white placeholder-ink-faint focus:outline-none focus:ring-2 focus:ring-trust/30 focus:border-border-focus"
                    placeholder="Enter strong passphrase..."
                  />
                </div>

                <div>
                  <label
                    htmlFor="export-confirm"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    Confirm Passphrase <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="export-confirm"
                    type="password"
                    required
                    value={exportPassphraseConfirm}
                    onChange={(e) => setExportPassphraseConfirm(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 bg-surface border border-border rounded-xl text-white placeholder-ink-faint focus:outline-none focus:ring-2 focus:ring-trust/30 focus:border-border-focus"
                    placeholder="Re-enter passphrase..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowExportModal(false)}
                    className="px-4 py-2 text-xs font-bold text-ink-muted hover:text-white bg-surface-elevated rounded-xl border border-border transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isExporting}
                    className="px-4 py-2 text-xs font-bold text-primary-ink bg-primary hover:bg-primary-hover rounded-xl shadow-sm transition disabled:opacity-50 cursor-pointer flex items-center gap-2"
                  >
                    {isExporting ? (
                      <>
                        <LoadingSpinner size="sm" />
                        <span>Encrypting...</span>
                      </>
                    ) : (
                      "Export & Download"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showImportModal && (
          <div className="fixed inset-0 bg-black/55 backdrop-blur-md flex items-center justify-center p-4 z-[100]">
            <div className="bg-surface rounded-2xl border border-border shadow-sm max-w-md w-full p-6 sm:p-8 space-y-4 text-ink">
              <h3 className="text-base font-bold text-white">
                Restore Keystore Backup
              </h3>
              <p className="text-xs text-ink-muted">
                Upload your `.intellicontracts-keystore.json` file and provide
                the original passphrase.
              </p>

              {feedback?.type === "error" && (
                <div className="p-3 mb-4 rounded-xl text-xs font-semibold bg-surface-elevated text-ink border border-border border-l-2 border-l-danger">
                  {feedback.message}
                </div>
              )}

              <form onSubmit={handleImportBackup} className="space-y-3">
                <div>
                  <label
                    htmlFor="keystore-file"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    Select Keystore File
                  </label>
                  <input
                    id="keystore-file"
                    type="file"
                    accept=".json"
                    onChange={handleFileUpload}
                    className="w-full text-xs text-ink-muted file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-surface-elevated file:text-ink hover:file:bg-slate-700"
                  />
                </div>

                <div>
                  <label
                    htmlFor="import-json"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    Or Paste Keystore JSON Payload
                  </label>
                  <textarea
                    id="import-json"
                    rows={3}
                    value={importJsonText}
                    onChange={(e) => setImportJsonText(e.target.value)}
                    placeholder='{"version": "1.0.0", "cipher": ...}'
                    className="w-full text-xs px-3 py-2 bg-surface border border-border rounded-xl text-white font-medium focus:outline-none focus:ring-2 focus:ring-trust/30 focus:border-border-focus"
                  />
                </div>

                <div>
                  <label
                    htmlFor="import-passphrase"
                    className="block text-xs font-semibold text-ink-muted mb-1"
                  >
                    Decryption Passphrase{" "}
                    <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="import-passphrase"
                    type="password"
                    required
                    value={importPassphrase}
                    onChange={(e) => setImportPassphrase(e.target.value)}
                    className="w-full text-xs px-3 py-2.5 bg-surface border border-border rounded-xl text-white placeholder-ink-faint focus:outline-none focus:ring-2 focus:ring-trust/30 focus:border-border-focus"
                    placeholder="Enter backup passphrase..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowImportModal(false)}
                    className="px-4 py-2 text-xs font-bold text-ink-muted hover:text-white bg-surface-elevated rounded-xl border border-border transition cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isImporting}
                    className="px-4 py-2 text-xs font-bold text-primary-ink bg-primary hover:bg-primary-hover rounded-xl shadow-sm transition disabled:opacity-50 cursor-pointer flex items-center gap-2"
                  >
                    {isImporting ? (
                      <>
                        <LoadingSpinner size="sm" />
                        <span>Decrypting...</span>
                      </>
                    ) : (
                      "Decrypt & Restore"
                    )}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </main>
  );
};
