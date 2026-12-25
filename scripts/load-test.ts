import { spawn } from "node:child_process";

const userArgs = process.argv.slice(2);

const hasUrl = userArgs.some((arg) => arg.startsWith("http://") || arg.startsWith("https://"));
const defaultTargetUrl = "http://localhost:3001/health/liveness";

const runnerArgs: string[] = ["autocannon", "--renderStatusCodes"];

const hasConnections = userArgs.some(
  (arg) => arg === "-c" || arg.startsWith("--connections") || arg.startsWith("-c="),
);
if (!hasConnections) {
  runnerArgs.push("-c", "50");
}

const hasDuration = userArgs.some(
  (arg) => arg === "-d" || arg.startsWith("--duration") || arg.startsWith("-d="),
);
if (!hasDuration) {
  runnerArgs.push("-d", "10");
}

runnerArgs.push(...userArgs);

if (!hasUrl) {
  runnerArgs.push(defaultTargetUrl);
}

const child = spawn("bunx", runnerArgs, {
  stdio: "inherit",
  shell: true,
});

child.on("exit", (code: number | null) => {
  process.exit(code ?? 0);
});
