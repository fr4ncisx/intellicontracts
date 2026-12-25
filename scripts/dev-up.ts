import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import process from "node:process";

const ROOT_DIR = process.cwd();
const API_DIR = join(ROOT_DIR, "intellicontracts-api");
const API_PORT = Number(process.env.API_PORT || "3001");
const HEALTH_URL = `http://localhost:${API_PORT}/api/v1/health`;
const HEALTH_TIMEOUT_MS = 60_000;
const HEALTH_INTERVAL_MS = 1_000;

function fail(message: string): never {
  console.error(`\n[dev] ${message}\n`);
  process.exit(1);
}

function runSyncOrFail(cmd: string[], cwd: string, errorMessage: string): void {
  const result = Bun.spawnSync({
    cmd,
    cwd,
    stdout: "inherit",
    stderr: "inherit",
  });
  if (result.exitCode !== 0) {
    fail(errorMessage);
  }
}

function checkEnvironment(): void {
  if (!existsSync(join(ROOT_DIR, ".env"))) {
    fail(
      "Missing .env file in project root. Run: cp .env.example .env (then review values) and retry.",
    );
  }

  const dockerCheck = Bun.spawnSync({
    cmd: ["docker", "info"],
    stdout: "ignore",
    stderr: "ignore",
  });
  if (dockerCheck.exitCode !== 0) {
    fail(
      "Docker is not running or not installed. Start Docker Desktop and run 'bun run dev' again.",
    );
  }
}

function startInfra(): void {
  console.log("[dev] Starting postgres and redis via Docker Compose...");
  runSyncOrFail(
    ["docker", "compose", "up", "-d", "postgres", "redis"],
    ROOT_DIR,
    "Failed to start postgres/redis containers with Docker Compose.",
  );
}

function findBunPackageDir(prefix: string): string | null {
  const bunStore = join(ROOT_DIR, "node_modules", ".bun");
  if (!existsSync(bunStore)) {
    return null;
  }
  const match = readdirSync(bunStore).find((entry) => entry.startsWith(prefix));
  return match ? join(bunStore, match, "node_modules") : null;
}

function ensurePrismaClient(): void {
  const clientNodeModules = findBunPackageDir("@prisma+client@");
  const generatedDefault = clientNodeModules
    ? join(clientNodeModules, ".prisma", "client", "default.js")
    : "";

  if (generatedDefault && existsSync(generatedDefault)) {
    return;
  }

  console.log("[dev] Prisma client missing. Generating...");
  const configNodeModules = findBunPackageDir("@prisma+config@");
  const env = configNodeModules
    ? { ...process.env, NODE_PATH: configNodeModules }
    : process.env;

  const result = Bun.spawnSync({
    cmd: ["bunx", "prisma", "generate"],
    cwd: API_DIR,
    env,
    stdout: "inherit",
    stderr: "inherit",
  });

  if (result.exitCode !== 0) {
    fail("Failed to generate Prisma client.");
  }
}

async function waitForApiHealth(
  apiProc: Bun.Subprocess,
  timeoutMs: number,
): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  console.log(`[dev] Waiting for API healthcheck at ${HEALTH_URL}...`);

  while (Date.now() < deadline) {
    if (apiProc.exitCode !== null) {
      fail(
        `API process exited before becoming healthy (code ${apiProc.exitCode}).`,
      );
    }

    try {
      const res = await fetch(HEALTH_URL, {
        signal: AbortSignal.timeout(2_000),
      });
      if (res.ok) {
        console.log("[dev] API is healthy.");
        return;
      }
    } catch {
      void 0;
    }

    await Bun.sleep(HEALTH_INTERVAL_MS);
  }

  fail(
    `API healthcheck timed out after ${Math.round(timeoutMs / 1000)}s (${HEALTH_URL}).`,
  );
}

function pipeStream(
  stream: ReadableStream<Uint8Array> | number | null | undefined,
  label: string,
  target: NodeJS.WriteStream,
): void {
  if (!stream || typeof stream === "number") {
    return;
  }
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  let buffer = "";

  const pump = async () => {
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) {
          break;
        }
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? "";
        for (const line of lines) {
          target.write(`[${label}] ${line}\n`);
        }
      }
      if (buffer.length > 0) {
        target.write(`[${label}] ${buffer}\n`);
      }
    } catch {
      void 0;
    }
  };

  void pump();
}

function spawnService(label: string, cmd: string[]): Bun.Subprocess {
  const proc = Bun.spawn({
    cmd,
    cwd: ROOT_DIR,
    stdout: "pipe",
    stderr: "pipe",
  });
  pipeStream(proc.stdout, label, process.stdout);
  pipeStream(proc.stderr, label, process.stderr);
  return proc;
}

async function main(): Promise<void> {
  checkEnvironment();
  startInfra();
  ensurePrismaClient();

  const children: Bun.Subprocess[] = [];
  let shuttingDown = false;

  const shutdown = (exitCode: number) => {
    if (shuttingDown) {
      return;
    }
    shuttingDown = true;
    for (const child of children) {
      try {
        child.kill();
      } catch {
        void 0;
      }
    }
    process.exit(exitCode);
  };

  process.on("SIGINT", () => shutdown(0));
  process.on("SIGTERM", () => shutdown(0));

  console.log("[dev] Starting API...");
  const apiProc = spawnService("api", [
    "bun",
    "--cwd",
    "intellicontracts-api",
    "dev",
  ]);
  children.push(apiProc);

  void apiProc.exited.then((code) => {
    if (!shuttingDown) {
      console.error(`[dev] API stopped unexpectedly (code ${code}).`);
      shutdown(code || 1);
    }
  });

  await waitForApiHealth(apiProc, HEALTH_TIMEOUT_MS);

  console.log("[dev] Starting Web...");
  const webProc = spawnService("web", [
    "bun",
    "--cwd",
    "intellicontracts-web",
    "dev",
  ]);
  children.push(webProc);

  void webProc.exited.then((code) => {
    if (!shuttingDown) {
      console.error(`[dev] Web stopped unexpectedly (code ${code}).`);
      shutdown(code || 1);
    }
  });

  await Promise.race([apiProc.exited, webProc.exited]);
}

void main();
