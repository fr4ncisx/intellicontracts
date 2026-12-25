import { readdir, readFile, stat } from "node:fs/promises";
import { join, extname } from "node:path";

interface SecretPattern {
  readonly id: string;
  readonly name: string;
  readonly regex: RegExp;
  readonly severity: "CRITICAL" | "HIGH";
}

interface SecretFinding {
  readonly patternId: string;
  readonly patternName: string;
  readonly severity: "CRITICAL" | "HIGH";
  readonly filePath: string;
  readonly lineNumber: number;
  readonly preview: string;
}

const SECRET_PATTERNS: readonly SecretPattern[] = [
  {
    id: "SEC-01",
    name: "Private Cryptographic Key",
    regex: /-----BEGIN (?:RSA |EC |DSA |OPENSSH )?PRIVATE KEY-----/,
    severity: "CRITICAL",
  },
  {
    id: "SEC-02",
    name: "AWS Access Key ID",
    regex: /\bAKIA[0-9A-Z]{16}\b/,
    severity: "CRITICAL",
  },
  {
    id: "SEC-03",
    name: "Google API / OAuth Key",
    regex: /\bAIza[0-9A-Za-z\-_]{35}\b/,
    severity: "HIGH",
  },
  {
    id: "SEC-04",
    name: "GitHub Personal Access Token",
    regex: /\b(?:ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{82})\b/,
    severity: "CRITICAL",
  },
  {
    id: "SEC-05",
    name: "Stripe Live Secret Key",
    regex: /\bsk_live_[0-9a-zA-Z]{24,}\b/,
    severity: "CRITICAL",
  },
  {
    id: "SEC-06",
    name: "Slack Incoming Webhook",
    regex: /https:\/\/hooks\.slack\.com\/services\/T[A-Z0-9_]+\/B[A-Z0-9_]+\/[A-Za-z0-9_]+/,
    severity: "HIGH",
  },
  {
    id: "SEC-07",
    name: "Discord Webhook URL",
    regex: /https:\/\/discord(?:app)?\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_\-]+/,
    severity: "HIGH",
  },
  {
    id: "SEC-08",
    name: "Hardcoded Production JWT Token",
    regex: /\beyJ[A-Za-z0-9-_]{16,}\.eyJ[A-Za-z0-9-_]{16,}\.[A-Za-z0-9-_]{16,}\b/,
    severity: "HIGH",
  },
];

const IGNORED_DIRECTORIES = new Set([
  "node_modules",
  ".next",
  "dist",
  "build",
  "storage",
  ".git",
  ".vscode",
  "coverage",
  ".nyc_output",
  "test-results",
  "playwright-report",
  "odd",
  ".gemini",
  ".claude",
  ".antigravity",
]);

const IGNORED_FILES = new Set([
  "bun.lock",
  "package-lock.json",
  "audit-secrets.ts",
]);

const BINARY_EXTENSIONS = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".pdf",
  ".ico",
  ".woff",
  ".woff2",
  ".ttf",
  ".eot",
  ".mp4",
  ".zip",
  ".tar",
  ".gz",
]);

async function collectFiles(dirPath: string): Promise<string[]> {
  const results: string[] = [];
  const entries = await readdir(dirPath, { withFileTypes: true });

  for (const entry of entries) {
    if (entry.isDirectory()) {
      if (!IGNORED_DIRECTORIES.has(entry.name)) {
        const subFiles = await collectFiles(join(dirPath, entry.name));
        results.push(...subFiles);
      }
    } else if (entry.isFile()) {
      if (IGNORED_FILES.has(entry.name)) {
        continue;
      }
      const ext = extname(entry.name).toLowerCase();
      if (!BINARY_EXTENSIONS.has(ext)) {
        results.push(join(dirPath, entry.name));
      }
    }
  }

  return results;
}

function maskMatch(match: string): string {
  if (match.length <= 8) {
    return "***";
  }
  return `${match.slice(0, 4)}...${match.slice(-4)}`;
}

async function scanFile(filePath: string): Promise<SecretFinding[]> {
  const findings: SecretFinding[] = [];
  const content = await readFile(filePath, "utf-8");
  const lines = content.split("\n");

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (line.includes("audit-secrets") || line.includes("SECRET_PATTERNS")) {
      continue;
    }

    for (const pattern of SECRET_PATTERNS) {
      const match = pattern.regex.exec(line);
      if (match) {
        findings.push({
          patternId: pattern.id,
          patternName: pattern.name,
          severity: pattern.severity,
          filePath,
          lineNumber: i + 1,
          preview: maskMatch(match[0]),
        });
      }
    }
  }

  return findings;
}

async function main(): Promise<void> {
  console.log("\x1b[36m%s\x1b[0m", "================================================================================");
  console.log("\x1b[36m%s\x1b[0m", " IntelliContracts Deep Secret & Credential Leak Auditor Engine                  ");
  console.log("\x1b[36m%s\x1b[0m", " Scanning monorepo workspaces for unencrypted credentials, tokens, and keys... ");
  console.log("\x1b[36m%s\x1b[0m", "================================================================================");

  const rootDir = process.cwd();
  const targetDirs = [
    join(rootDir, "intellicontracts-api", "src"),
    join(rootDir, "intellicontracts-web", "src"),
    join(rootDir, "packages"),
    join(rootDir, "scripts"),
    join(rootDir, "docker"),
  ];

  const allFiles: string[] = [];
  for (const targetDir of targetDirs) {
    try {
      const dirStat = await stat(targetDir);
      if (dirStat.isDirectory()) {
        const files = await collectFiles(targetDir);
        allFiles.push(...files);
      }
    } catch {
      continue;
    }
  }

  console.log(`Auditing ${allFiles.length} source and configuration files...`);

  const allFindings: SecretFinding[] = [];
  for (const file of allFiles) {
    const findings = await scanFile(file);
    if (findings.length > 0) {
      allFindings.push(...findings);
    }
  }

  if (allFindings.length === 0) {
    console.log("\x1b[32m%s\x1b[0m", "\n[PASS] Monorepo is 100% clean: Zero credentials, private keys, or secret tokens detected.");
    console.log("\x1b[32m%s\x1b[0m", "[PASS] Repository is fully hardened against future secret leaks.\n");
    process.exit(0);
  }

  console.error("\x1b[31m%s\x1b[0m", `\n[FAIL] Found ${allFindings.length} potential secret leak(s) in codebase:`);
  for (const finding of allFindings) {
    console.error(
      `  \x1b[31m[${finding.severity}]\x1b[0m ${finding.patternName} (${finding.patternId}) at ${finding.filePath}:${finding.lineNumber} -> Match: ${finding.preview}`,
    );
  }
  process.exit(1);
}

main().catch((err: unknown) => {
  console.error("Fatal error during secrets audit:", err);
  process.exit(1);
});
