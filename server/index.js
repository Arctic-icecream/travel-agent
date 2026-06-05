import { createServer } from "node:http";
import { loadLocalEnv } from "./env.js";
import { getResearchLogPath } from "./logger.js";
import { researchItem } from "./researchService.js";

loadLocalEnv();

const port = Number(process.env.PORT || 8787);

const server = createServer(async (request, response) => {
  setCorsHeaders(response);

  if (request.method === "OPTIONS") {
    response.writeHead(204);
    response.end();
    return;
  }

  if (request.url === "/api/health" && request.method === "GET") {
    sendJson(response, 200, {
      ok: true,
      version: "research-logging-v1",
      researchLogPath: getResearchLogPath(),
      aiProvider: process.env.AI_PROVIDER || "ollama",
      ollamaBaseUrl: process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434",
      ollamaModel: process.env.OLLAMA_MODEL || "qwen2.5:14b"
    });
    return;
  }

  if (request.url === "/api/research-item" && request.method === "POST") {
    try {
      const body = await readJson(request);
      const result = await researchItem(body);
      sendJson(response, 200, result);
    } catch (error) {
      sendJson(response, 500, {
        error: "research_failed",
        message: error instanceof Error ? error.message : "Unknown server error"
      });
    }
    return;
  }

  sendJson(response, 404, { error: "not_found" });
});

server.listen(port, "127.0.0.1", () => {
  console.log(`API server listening on http://127.0.0.1:${port}`);
});

function setCorsHeaders(response) {
  response.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:5173");
  response.setHeader("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
  response.setHeader("Access-Control-Allow-Headers", "Content-Type");
}

function sendJson(response, statusCode, payload) {
  response.writeHead(statusCode, { "Content-Type": "application/json; charset=utf-8" });
  response.end(JSON.stringify(payload));
}

function readJson(request) {
  return new Promise((resolve, reject) => {
    let raw = "";
    request.on("data", (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        request.destroy();
        reject(new Error("Request body is too large"));
      }
    });
    request.on("end", () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error("Invalid JSON body"));
      }
    });
    request.on("error", reject);
  });
}
