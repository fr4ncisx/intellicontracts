import { spawnSync } from "node:child_process";

const MINIMUM_LINE_COVERAGE = 90.0;

process.stdout.write(
  `Executing test coverage check (threshold >= ${MINIMUM_LINE_COVERAGE}%)...\n`,
);

const result = spawnSync("bun", ["test", "--coverage"], {
  encoding: "utf8",
  env: { ...process.env },
});

const output = (result.stdout || "") + (result.stderr || "");

if (result.status !== 0) {
  process.stderr.write("Test execution failed:\n");
  process.stderr.write(`${output}\n`);
  process.exit(result.status || 1);
}

const lines: string[] = output.split("\n");
const allFilesLine = lines.find((line: string) => line.includes("All files"));

if (!allFilesLine) {
  process.stderr.write(
    "Could not locate 'All files' summary in coverage output.\n",
  );
  process.stderr.write(`${output}\n`);
  process.exit(1);
}

process.stdout.write(`${allFilesLine}\n`);

const parts: string[] = allFilesLine
  .split("|")
  .map((p: string) => p.trim())
  .filter(Boolean);

if (parts.length < 3) {
  process.stderr.write(
    `Unexpected coverage format in 'All files' row: ${allFilesLine}\n`,
  );
  process.exit(1);
}

const funcsPercent = Number.parseFloat(parts[1]);
const linesPercent = Number.parseFloat(parts[2]);

process.stdout.write(`Global Functions Coverage: ${funcsPercent}%\n`);
process.stdout.write(`Global Lines Coverage:     ${linesPercent}%\n`);

if (Number.isNaN(linesPercent) || linesPercent < MINIMUM_LINE_COVERAGE) {
  process.stderr.write(
    `FAILURE: Line coverage (${linesPercent}%) is below the required threshold of ${MINIMUM_LINE_COVERAGE}%.\n`,
  );
  process.exit(1);
}

process.stdout.write(
  `SUCCESS: Line coverage (${linesPercent}%) satisfies the threshold (>= ${MINIMUM_LINE_COVERAGE}%).\n`,
);
process.exit(0);
