import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const logPath = resolve(process.cwd(), "logs", "research.log");
const requestedCount = Number(process.argv[2] || 20);
const lineCount = Number.isFinite(requestedCount) && requestedCount > 0 ? requestedCount : 20;

if (!existsSync(logPath)) {
  console.log("No research log yet. Run a research request first.");
  process.exit(0);
}

const lines = readFileSync(logPath, "utf8").trim().split(/\r?\n/).filter(Boolean);
const recentLines = lines.slice(-lineCount);

for (const line of recentLines) {
  try {
    console.log(JSON.stringify(JSON.parse(line), null, 2));
  } catch {
    console.log(line);
  }
}
