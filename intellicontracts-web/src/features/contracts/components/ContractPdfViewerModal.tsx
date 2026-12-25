"use client";

import { useEffect, useRef, useState } from "react";
import { X, Download, Printer, Copy, Check, FileText } from "lucide-react";
import { useI18n } from "@/shared/i18n/i18n-context";

export interface ContractPdfViewerModalProps {
  readonly isOpen: boolean;
  readonly onClose: () => void;
  readonly pdfUrl: string;
  readonly documentTitle: string;
  readonly hash?: string;
  readonly contractNumber?: string;
}

export function ContractPdfViewerModal({
  isOpen,
  onClose,
  pdfUrl,
  documentTitle,
  hash,
  contractNumber,
}: ContractPdfViewerModalProps) {
  const { t } = useI18n();
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = originalOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  const handleCopyHash = async () => {
    if (!hash) {
      return;
    }
    await navigator.clipboard.writeText(hash);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    if (iframeRef.current?.contentWindow) {
      try {
        iframeRef.current.contentWindow.focus();
        iframeRef.current.contentWindow.print();
        return;
      } catch {
        window.open(pdfUrl, "_blank")?.print();
      }
    } else {
      window.open(pdfUrl, "_blank")?.print();
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="pdf-viewer-modal-title"
      className="fixed inset-0 z-[100] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/65 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />

      <div className="relative w-full max-w-5xl h-[92vh] flex flex-col bg-surface border border-border rounded-2xl shadow-sm overflow-hidden z-10 animate-in zoom-in-95 duration-200">
        <header className="flex items-center justify-between px-4 py-3 border-b border-border bg-surface-elevated shrink-0 gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-surface border border-border flex items-center justify-center text-ink-muted shrink-0">
              <FileText className="w-4 h-4" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3
                id="pdf-viewer-modal-title"
                className="text-xs sm:text-sm font-bold text-ink truncate"
              >
                {documentTitle}
              </h3>
              <div className="flex items-center gap-2 text-[11px] text-ink-muted">
                {contractNumber && (
                  <span className="font-mono text-ink-muted">
                    {contractNumber}
                  </span>
                )}
                {hash && (
                  <>
                    <span className="text-ink-faint">•</span>
                    <span className="font-mono text-[10px] text-ink-faint truncate max-w-[120px] sm:max-w-[200px]">
                      {hash}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyHash}
                      className="inline-flex items-center gap-1 text-[10px] text-ink-muted hover:text-ink hover:underline cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust rounded px-1"
                      aria-label={t.contractViewer.pdfViewer.copyHash}
                    >
                      {copied ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-400" />
                          <span className="text-ink font-medium">
                            {t.contractViewer.pdfViewer.hashCopied}
                          </span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>{t.contractViewer.pdfViewer.copyHash}</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-border bg-surface hover:bg-surface-elevated text-xs text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {t.contractViewer.pdfViewer.print}
              </span>
            </button>

            <a
              href={pdfUrl}
              download
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-primary hover:bg-primary-hover text-primary-ink text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-trust"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">
                {t.contractViewer.pdfViewer.download}
              </span>
            </a>

            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg border border-border bg-surface hover:bg-surface-elevated flex items-center justify-center text-ink-muted hover:text-ink transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-trust"
              aria-label={t.contractViewer.pdfViewer.close}
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="relative flex-1 bg-[#525659] overflow-hidden">
          {isLoading && (
            <div className="absolute inset-0 flex items-center justify-center bg-surface/90 text-xs text-ink-muted z-10 gap-2">
              <span className="w-4 h-4 border-2 border-trust border-t-transparent rounded-full animate-spin" />
              <span>{t.contractViewer.pdfViewer.loading}</span>
            </div>
          )}

          <iframe
            ref={iframeRef}
            src={`${pdfUrl}#toolbar=0&navpanes=0`}
            title={documentTitle}
            className="w-full h-full border-0"
            onLoad={() => setIsLoading(false)}
          />
        </div>
      </div>
    </div>
  );
}
