import { spawn } from "node:child_process";

const children = [
  spawn("npm.cmd", ["run", "dev:api"], { shell: true, stdio: "inherit" }),
  spawn("npm.cmd", ["run", "dev:web", "--", "--port", "5173"], { shell: true, stdio: "inherit" })
];

function stopAll(signal) {
  for (const child of children) {
    if (!child.killed) child.kill(signal);
  }
}

for (const child of children) {
  child.on("exit", (code) => {
    if (code && code !== 0) {
      stopAll("SIGTERM");
      process.exit(code);
    }
  });
}

process.on("SIGINT", () => {
  stopAll("SIGINT");
  process.exit(0);
});

process.on("SIGTERM", () => {
  stopAll("SIGTERM");
  process.exit(0);
});
