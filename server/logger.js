import { appendFile, mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";

const logFilePath = resolve(process.cwd(), "logs", "research.log");

export async function writeResearchLog(entry) {
  const line = `${JSON.stringify(entry)}\n`;
  await mkdir(dirname(logFilePath), { recursive: true });
  await appendFile(logFilePath, line, "utf8");
}

export function getResearchLogPath() {
  return logFilePath;
}
