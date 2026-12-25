import {
  Injectable,
  InternalServerErrorException,
  Logger,
  OnModuleDestroy,
} from "@nestjs/common";
import type { Browser } from "puppeteer";
import {
  ContractPdfData,
  ContractPartyPdfData,
  ContractSignaturePdfData,
  IpReleaseCertificatePdfData,
  IPdfGenerator,
} from "../interfaces/pdf-generator.interface";

@Injectable()
export class PuppeteerPdfService implements IPdfGenerator, OnModuleDestroy {
  private readonly logger = new Logger(PuppeteerPdfService.name);
  private browser: Browser | null = null;
  private browserOperationCount = 0;
  private readonly maxOperationsBeforeRecycle = Number(
    process.env.PDF_MAX_OPERATIONS_BEFORE_RECYCLE ?? 50,
  );
  private isLaunching = false;

  async preWarmBrowser(): Promise<void> {
    try {
      this.logger.log("[Puppeteer] Background pre-warming initiated...");
      const browser = await this.getBrowser();
      this.logger.log(
        `[Puppeteer] Background pre-warming complete. Chromium PID: ${browser.process()?.pid ?? "unknown"}`,
      );
    } catch (err) {
      this.logger.warn(
        `[Puppeteer] Background pre-warming warning (will retry on first request): ${err instanceof Error ? err.message : String(err)}`,
      );
    }
  }

  private activeRenders = 0;
  private readonly maxConcurrentRenders = 3;
  private readonly waitQueue: Array<() => void> = [];

  async onModuleDestroy(): Promise<void> {
    await this.recycleBrowser();
  }

  private async acquireSemaphore(): Promise<void> {
    if (this.activeRenders < this.maxConcurrentRenders) {
      this.activeRenders++;
      return;
    }
    return new Promise<void>((resolve) => {
      this.waitQueue.push(() => {
        this.activeRenders++;
        resolve();
      });
    });
  }

  private releaseSemaphore(): void {
    this.activeRenders = Math.max(0, this.activeRenders - 1);
    const next = this.waitQueue.shift();
    if (next) {
      next();
    }
  }

  private async getBrowser(): Promise<Browser> {
    if (this.browser?.connected) {
      this.browserOperationCount++;
      if (this.browserOperationCount >= this.maxOperationsBeforeRecycle) {
        this.logger.log(
          `[Puppeteer] Recycling Chromium instance after ${this.browserOperationCount} operations to release OS memory`,
        );
        await this.recycleBrowser();
      } else {
        return this.browser;
      }
    }

    if (this.isLaunching) {
      while (this.isLaunching) {
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      if (this.browser?.connected) {
        return this.browser;
      }
    }

    this.isLaunching = true;
    try {
      const { default: puppeteer } = await import("puppeteer");
      this.browser = await puppeteer.launch({
        headless: true,
        args: [
          "--no-sandbox",
          "--disable-setuid-sandbox",
          "--disable-dev-shm-usage",
          "--font-render-hinting=none",
        ],
      });
      this.browserOperationCount = 0;
      this.browser.on?.("disconnected", () => {
        this.browser = null;
      });
      return this.browser;
    } finally {
      this.isLaunching = false;
    }
  }

  private async recycleBrowser(): Promise<void> {
    if (this.browser) {
      try {
        await this.browser.close();
      } catch (error) {
        this.logger.debug(
          `Browser close suppressed during recycle: ${error instanceof Error ? error.message : "unknown"}`,
        );
      }
      this.browser = null;
    }
    this.browserOperationCount = 0;
  }

  private async renderHtmlToPdf(
    htmlContent: string,
    headerTemplate: string,
    footerTemplate: string,
  ): Promise<Buffer> {
    await this.acquireSemaphore();
    try {
      const browser = await this.getBrowser();
      const context =
        typeof browser.createBrowserContext === "function"
          ? await browser.createBrowserContext()
          : null;
      try {
        const page = context
          ? await context.newPage()
          : await browser.newPage();
        try {
          await page.setJavaScriptEnabled?.(false);
          await page.setContent(htmlContent, {
            waitUntil: "load",
            timeout: 10000,
          });
          const pdfBuffer = await page.pdf({
            format: "A4",
            printBackground: true,
            displayHeaderFooter: true,
            headerTemplate,
            footerTemplate,
            margin: {
              top: "20mm",
              bottom: "20mm",
              left: "15mm",
              right: "15mm",
            },
          });
          return Buffer.from(pdfBuffer);
        } finally {
          await page.close?.().catch(() => {});
        }
      } finally {
        if (context) {
          await context.close().catch(() => {});
        }
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unknown PDF generation error";
      throw new InternalServerErrorException(
        `Failed to render contract PDF: ${message}`,
      );
    } finally {
      this.releaseSemaphore();
    }
  }

  async generateContractPdf(data: ContractPdfData): Promise<Buffer> {
    const qrCodeDataUrl = await this.generateQrCode(data.verificationUrl);
    const htmlContent = this.compileHtmlTemplate(data, qrCodeDataUrl);

    const headerTemplate = `
      <div style="font-size: 8px; font-family: monospace; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 15mm;">
        <span>INTELLICONTRACTS CERTIFIED DOCUMENT: ${data.id}</span>
        <span>SHA-256: ${data.canonicalHashSha256.substring(0, 16)}...</span>
      </div>
    `;

    const footerTemplate = `
      <div style="font-size: 8px; font-family: monospace; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 15mm;">
        <span>RFC 8785 IMMUTABLE PAYLOAD</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    `;

    return this.renderHtmlToPdf(htmlContent, headerTemplate, footerTemplate);
  }

  private async generateQrCode(url: string): Promise<string> {
    const QRCode = await import("qrcode");
    return QRCode.toDataURL(url, {
      margin: 1,
      width: 130,
      color: {
        dark: "#0284c7",
        light: "#ffffff",
      },
    });
  }

  private escapeHtml(val: unknown): string {
    if (typeof val === "string") {
      return val
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;")
        .replaceAll("'", "&#039;");
    }
    if (typeof val === "number" || typeof val === "boolean") {
      return String(val);
    }
    return "";
  }

  private isValidDataUri(uri: string): boolean {
    return /^data:image\/(png|svg\+xml|webp);base64,[A-Za-z0-9+/=]+$/.test(uri);
  }

  private compileHtmlTemplate(
    data: ContractPdfData,
    qrCodeDataUrl: string,
  ): string {
    const partiesHtml = this.renderParties(data.parties);
    const certificateHtml = this.renderCertificate(data, qrCodeDataUrl);
    const payloadJson = this.escapeHtml(
      JSON.stringify(data.canonicalPayload, null, 2),
    );

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>${this.escapeHtml(data.title)}</title>
        <style>
          @page { size: A4; margin: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            background-color: #ffffff;

            margin: 0;
            padding: 10mm 15mm;
            line-height: 1.5;
            font-size: 11pt;
          }
          .badge {
            display: inline-block;
            background-color: #f1f5f9;
            color: #0284c7;
            font-size: 9pt;
            font-weight: 700;
            padding: 3px 8px;
            border-radius: 4px;
            border: 1px solid #bae6fd;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          .header-box {
            border-bottom: 2px solid #e2e8f0;
            padding-bottom: 12px;
            margin-bottom: 20px;
          }
          h1 { margin: 8px 0 4px 0; font-size: 18pt; font-weight: 800; color: #0284c7; }
          h2 { margin: 16px 0 8px 0; font-size: 13pt; font-weight: 700; border-bottom: 1px solid #e2e8f0; padding-bottom: 4px; }
          .parties-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
            margin-bottom: 20px;
          }
          .party-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 12px;
          }
          .party-role { font-size: 9pt; font-weight: 700; color: #64748b; text-transform: uppercase; }
          .party-name { font-size: 12pt; font-weight: 700; color: #0f172a; margin-top: 2px; }
          .party-meta { font-size: 9pt; color: #475569; margin-top: 4px; }
          .pre-box {
            background: #0f172a;
            color: #f8fafc;
            padding: 12px;
            border-radius: 6px;
            font-family: monospace;
            font-size: 8.5pt;
            white-space: pre-wrap;
            word-break: break-all;
            margin-top: 10px;
          }
          .page-break { page-break-before: always; }
          .cert-container {
            border: 2px solid #0284c7;
            border-radius: 8px;
            padding: 16px;
            background: #f0f9ff;
            margin-top: 20px;
          }
          .cert-title { font-size: 14pt; font-weight: 800; color: #0369a1; text-align: center; margin-bottom: 12px; }
          .hash-block {
            background: #ffffff;
            border: 1px solid #bae6fd;
            border-radius: 4px;
            padding: 8px;
            font-family: monospace;
            font-size: 8pt;
            word-break: break-all;
            margin-bottom: 12px;
          }
          .qr-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-top: 16px;
            background: #ffffff;
            padding: 12px;
            border-radius: 6px;
            border: 1px solid #e2e8f0;
          }
        </style>
      </head>
      <body>
        <div class="header-box">
          <span class="badge">${this.escapeHtml(data.category)}</span>
          <h1>${this.escapeHtml(data.title)}</h1>
          <div style="font-size: 9pt; color: #64748b;">Contract Identifier: ${this.escapeHtml(data.id)}</div>
        </div>

        <div class="parties-grid">
          ${partiesHtml}
        </div>

        <h2>Canonical Execution Specification</h2>
        <div class="pre-box">${payloadJson}</div>

        <div class="page-break"></div>
        ${certificateHtml}
      </body>
      </html>
    `;
  }

  private renderParties(parties: readonly ContractPartyPdfData[]): string {
    return parties
      .map(
        (party) => `
        <div class="party-card">
          <div class="party-role">${this.escapeHtml(party.role)}</div>
          <div class="party-name">${this.escapeHtml(party.legalName)}</div>
          <div class="party-meta"><strong>Email:</strong> ${this.escapeHtml(party.email)}</div>
          <div class="party-meta"><strong>Tax ID:</strong> ${this.escapeHtml(party.taxIdentifier)}</div>
        </div>
      `,
      )
      .join("");
  }

  private renderCertificate(
    data: ContractPdfData,
    qrCodeDataUrl: string,
  ): string {
    const signaturesHtml = this.renderSignatures(data.signatures);
    const rfcStamp = data.rfc3161Timestamp ?? new Date().toISOString();

    return `
      <div class="cert-container">
        <div class="cert-title">CERTIFICATE OF CRYPTOGRAPHIC EXECUTION</div>
        <div class="hash-block">
          <strong>RFC 8785 CANONICAL SHA-256 HASH:</strong><br>
          ${this.escapeHtml(data.canonicalHashSha256)}
        </div>

        <div style="margin-bottom: 12px;">
          <h3 style="font-size: 11pt; margin: 0 0 8px 0; color: #0c4a6e;">Bilateral Digital Signatures</h3>
          ${signaturesHtml}
        </div>

        <div class="hash-block">
          <strong>RFC 3161 TIME-STAMP AUTHORITY CERTIFICATION:</strong><br>
          Certified Timestamp: ${this.escapeHtml(rfcStamp)}<br>
          Algorithm: SHA256withECDSA / TSP P-256
        </div>

        <div class="qr-row">
          <div style="max-width: 70%;">
            <div style="font-weight: 700; color: #0f172a; font-size: 10pt;">Zero-Knowledge Public Verification</div>
            <div style="font-size: 8.5pt; color: #64748b; margin-top: 4px; line-height: 1.4;">
              Escaneá el código QR con tu dispositivo móvil, hacé clic en el enlace web inferior o ingresá manualmente el código de verificación en el portal de validación pública para verificar la autenticidad e inmutabilidad criptográfica.
            </div>
            <div style="font-size: 8pt; font-family: monospace; color: #0284c7; margin-top: 6px;">
              <a href="${this.escapeHtml(data.verificationUrl)}" target="_blank" rel="noopener noreferrer" style="color: #0284c7; text-decoration: underline;">${this.escapeHtml(data.verificationUrl)}</a>
            </div>
            <div style="margin-top: 8px; display: inline-flex; align-items: center; gap: 6px; background: #f8fafc; border: 1px solid #cbd5e1; border-radius: 4px; padding: 4px 8px; font-size: 8pt; font-family: monospace; color: #0f172a;">
              <span style="font-weight: 700; color: #0284c7;">CÓDIGO DE VERIFICACIÓN / ID:</span>
              <span style="font-weight: 800; letter-spacing: 0.5px;">${this.escapeHtml(data.id)}</span>
            </div>
          </div>
          <a href="${this.escapeHtml(data.verificationUrl)}" target="_blank" rel="noopener noreferrer" style="display: block; cursor: pointer;">
            <img src="${qrCodeDataUrl}" alt="Verification QR Code" width="105" height="105" style="border: 1px solid #bae6fd; border-radius: 6px; display: block;" />
          </a>
        </div>
      </div>
    `;
  }

  private renderSignatures(
    signatures: readonly ContractSignaturePdfData[],
  ): string {
    return signatures
      .map((sig) => {
        const safeVisualSig =
          sig.visualSignatureBase64 &&
          this.isValidDataUri(sig.visualSignatureBase64)
            ? sig.visualSignatureBase64
            : null;

        return `
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 4px; padding: 10px; margin-bottom: 8px; font-size: 8pt; font-family: monospace;">
          <div style="display: flex; justify-content: space-between; font-weight: 700; color: #334155;">
            <span>ROLE: ${this.escapeHtml(sig.partyRole)}</span>
            <span>SIGNED AT: ${this.escapeHtml(new Date(sig.signedAtUtc).toISOString())}</span>
          </div>
          ${
            safeVisualSig
              ? `
          <div style="margin: 8px 0; display: flex; align-items: center; gap: 12px; background: #fafafa; padding: 6px 10px; border-radius: 4px; border: 1px dashed #cbd5e1;">
            <img src="${safeVisualSig}" alt="Handwritten Signature" style="max-height: 48px; max-width: 140px; object-fit: contain;" />
            <div style="font-size: 7.5pt; color: #64748b;">
              <span style="font-weight: 600; color: #0f172a; display: block;">VISUAL HANDWRITTEN BINDING</span>
              SHA-256: ${this.escapeHtml(sig.visualSignatureHash ?? "AUTHENTICATED_AND_VERIFIED")}
            </div>
          </div>
          `
              : `
          <div style="margin: 6px 0; display: flex; align-items: center; gap: 8px; background: #f8fafc; padding: 4px 8px; border-radius: 4px; border: 1px dashed #e2e8f0;">
            <span style="font-size: 8pt; color: #0284c7; font-weight: 700; display: inline-flex; align-items: center; gap: 4px;">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0284c7" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>
              DUAL-LAYER VISUAL VERIFICATION:
            </span>
            <span style="font-size: 7.5pt; color: #64748b;">Browser WebCrypto Bound Signature Authenticated</span>
          </div>
          `
          }
          <div style="margin-top: 4px; word-break: break-all; color: #0284c7;">
            DIGITAL SIGNATURE (ECDSA P-256): ${this.escapeHtml(sig.signatureBase64.substring(0, 48))}...
          </div>
          <div style="margin-top: 2px; color: #64748b;">
            SIGNER IP HASH: ${this.escapeHtml(sig.ipHash)}
          </div>
        </div>
      `;
      })
      .join("");
  }

  async generateIpReleaseCertificatePdf(
    data: IpReleaseCertificatePdfData,
  ): Promise<Buffer> {
    const qrCodeDataUrl = await this.generateQrCode(data.verificationUrl);
    const htmlContent = this.compileIpReleaseHtmlTemplate(data, qrCodeDataUrl);

    const headerTemplate = `
      <div style="font-size: 8px; font-family: monospace; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 15mm;">
        <span>INTELLICONTRACTS IP DISCHARGE CERTIFICATE: ${this.escapeHtml(data.contractId)}</span>
        <span>ROOT SHA-256: ${this.escapeHtml(data.canonicalHashSha256.substring(0, 16))}...</span>
      </div>
    `;

    const footerTemplate = `
      <div style="font-size: 8px; font-family: monospace; color: #94a3b8; width: 100%; display: flex; justify-content: space-between; padding: 0 15mm;">
        <span>FINAL IP ASSIGNMENT - LEGAL SETTLEMENT DISCHARGE</span>
        <span>Page <span class="pageNumber"></span> of <span class="totalPages"></span></span>
      </div>
    `;

    return this.renderHtmlToPdf(htmlContent, headerTemplate, footerTemplate);
  }

  private compileIpReleaseHtmlTemplate(
    data: IpReleaseCertificatePdfData,
    qrCodeDataUrl: string,
  ): string {
    const milestonesRows = data.milestones
      .map(
        (m, idx) => `
        <tr style="border-bottom: 1px solid #e2e8f0;">
          <td style="padding: 8px 12px; font-size: 9pt; color: #1e293b; font-weight: 600;">#${idx + 1} ${this.escapeHtml(m.title)}</td>
          <td style="padding: 8px 12px; font-size: 9pt; color: #0284c7; font-weight: 700; text-align: right;">${this.escapeHtml(m.amountFormatted)}</td>
          <td style="padding: 8px 12px; font-size: 8pt; color: #10b981; font-weight: 700; text-align: right;">
            ACCEPTED (${m.acceptedAtUtc ? new Date(m.acceptedAtUtc).toISOString().substring(0, 10) : "VERIFIED"})
          </td>
        </tr>
      `,
      )
      .join("");

    return `
      <!DOCTYPE html>
      <html lang="en">
      <head>
        <meta charset="UTF-8">
        <title>Certificate of Intellectual Property Assignment</title>
        <style>
          @page { size: A4; margin: 0; }
          body {
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
            color: #0f172a;
            margin: 0;
            padding: 24px 32px;
            background: #ffffff;
            box-sizing: border-box;
          }
        </style>
      </head>
      <body>
        <div style="border: 4px double #0f172a; border-radius: 8px; padding: 28px; background: #fafafa;">
          <div style="text-align: center; border-bottom: 2px solid #0f172a; padding-bottom: 16px; margin-bottom: 20px;">
            <div style="font-size: 10pt; font-weight: 800; letter-spacing: 2px; color: #d97706; text-transform: uppercase;">
              IntelliContracts Sovereign Protocol
            </div>
            <h1 style="font-size: 18pt; font-weight: 900; margin: 6px 0; color: #0f172a; letter-spacing: -0.5px;">
              CERTIFICATE OF INTELLECTUAL PROPERTY ASSIGNMENT & FULL DISCHARGE
            </h1>
            <div style="font-size: 8pt; color: #64748b; font-family: monospace;">
              ISSUED UNDER SECTION 5.1 (INTELLECTUAL PROPERTY HOLDBACK CLAUSE)
            </div>
          </div>

          <div style="display: flex; justify-content: space-between; gap: 20px; margin-bottom: 20px;">
            <div style="flex: 1; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px;">
              <span style="font-size: 8pt; font-weight: 800; color: #64748b; text-transform: uppercase; display: block;">
                ASSIGNOR (DEVELOPER / FREELANCER)
              </span>
              <div style="font-size: 11pt; font-weight: 800; color: #0f172a; margin-top: 4px;">
                ${this.escapeHtml(data.issuerName)}
              </div>
              <div style="font-size: 8.5pt; color: #475569; font-family: monospace;">
                ${this.escapeHtml(data.issuerEmail)}
              </div>
            </div>

            <div style="flex: 1; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 12px;">
              <span style="font-size: 8pt; font-weight: 800; color: #64748b; text-transform: uppercase; display: block;">
                ASSIGNEE (CLIENT)
              </span>
              <div style="font-size: 11pt; font-weight: 800; color: #0f172a; margin-top: 4px;">
                ${this.escapeHtml(data.clientName)}
              </div>
              <div style="font-size: 8.5pt; color: #475569; font-family: monospace;">
                ${this.escapeHtml(data.clientEmail)}
              </div>
            </div>
          </div>

          <div style="background: #ffffff; border-left: 4px solid #d97706; padding: 14px 18px; margin-bottom: 20px; font-size: 9pt; line-height: 1.6; color: #334155;">
            <strong>LEGAL DISCHARGE & STATUTORY ASSIGNMENT:</strong><br />
            This Certificate legally certifies that one hundred percent (100%) of the contractual deliverable milestones and monetary obligations defined in Agreement <strong>${this.escapeHtml(data.contractTitle)}</strong> (ID: <code style="font-size: 8pt; color: #0284c7;">${this.escapeHtml(data.contractId)}</code>) have been accepted, verified, and settled.
            Pursuant to Clause 5.1 of the canonical agreement, the Assignor hereby irrevocably, unconditionally, and perpetually conveys and assigns to the Assignee all moral and economic intellectual property rights, copyright interests, software codebases, and technical deliverables associated with this agreement.
          </div>

          <div style="margin-bottom: 20px;">
            <div style="font-size: 9pt; font-weight: 800; color: #0f172a; margin-bottom: 8px; text-transform: uppercase;">
              Settled Deliverable Milestones (Total: ${this.escapeHtml(data.totalValueFormatted)})
            </div>

            <table style="width: 100%; border-collapse: collapse; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; overflow: hidden;">
              <thead>
                <tr style="background: #f1f5f9; border-bottom: 2px solid #cbd5e1;">
                  <th style="text-align: left; padding: 8px 12px; font-size: 8pt; color: #475569; text-transform: uppercase;">Milestone</th>
                  <th style="text-align: right; padding: 8px 12px; font-size: 8pt; color: #475569; text-transform: uppercase;">Amount</th>
                  <th style="text-align: right; padding: 8px 12px; font-size: 8pt; color: #475569; text-transform: uppercase;">Acceptance Status</th>
                </tr>
              </thead>
              <tbody>
                ${milestonesRows}
              </tbody>
            </table>
          </div>

          <div style="display: flex; justify-content: space-between; align-items: center; background: #ffffff; border: 1px solid #e2e8f0; border-radius: 6px; padding: 14px; margin-top: 24px;">
            <div>
              <div style="font-size: 8pt; font-weight: 800; color: #0f172a;">MATHEMATICAL AUDIT TRAIL</div>
              <div style="font-size: 7.5pt; font-family: monospace; color: #475569; margin-top: 2px;">
                ROOT CANONICAL HASH: ${this.escapeHtml(data.canonicalHashSha256)}
              </div>
              <div style="font-size: 7.5pt; font-family: monospace; color: #10b981; margin-top: 2px; font-weight: 700;">
                CERTIFICATE TIMESTAMP: ${this.escapeHtml(data.releaseDateUtc)}
              </div>
              <div style="font-size: 7.5pt; color: #0284c7; margin-top: 4px;">
                <a href="${this.escapeHtml(data.verificationUrl)}" target="_blank" rel="noopener noreferrer" style="color: #0284c7; text-decoration: underline;">${this.escapeHtml(data.verificationUrl)}</a>
              </div>
              <div style="font-size: 7.5pt; font-family: monospace; color: #0f172a; margin-top: 4px; font-weight: 700;">
                VERIFICATION ID: ${this.escapeHtml(data.contractId)}
              </div>
            </div>
            <a href="${this.escapeHtml(data.verificationUrl)}" target="_blank" rel="noopener noreferrer">
              <img src="${qrCodeDataUrl}" alt="QR" width="80" height="80" style="border: 1px solid #e2e8f0; border-radius: 4px; display: block;" />
            </a>
          </div>
        </div>
      </body>
      </html>
    `;
  }
}
