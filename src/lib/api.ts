import { analyzeItem } from "./research";
import type { Decision, EvidenceItem, ResearchTrace, TravelerStyle } from "../types";

export interface ResearchResponse extends Decision {
  evidence: EvidenceItem[];
  mode: "ai" | "search_rules";
  trace?: ResearchTrace;
}

export async function researchItem(itemText: string, travelerStyle: TravelerStyle): Promise<ResearchResponse> {
  try {
    const response = await fetch("/api/research-item", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ itemText, travelerStyle })
    });

    if (!response.ok) {
      return buildClientFallback(itemText, travelerStyle, `API returned ${response.status}`);
    }

    const result = await response.json();
    if (!result.trace) {
      return {
        ...result,
        trace: {
          requestId: result.id || crypto.randomUUID(),
          generatedAt: new Date().toISOString(),
          searchProvider: "unknown",
          searchStatus: "failed",
          searchMessage: "API response did not include trace. The backend may be an old process.",
          aiStatus: "failed",
          aiModel: "unknown",
          resultMode: result.mode || "search_rules"
        }
      };
    }

    return result;
  } catch (error) {
    return buildClientFallback(
      itemText,
      travelerStyle,
      error instanceof Error ? error.message : "API request failed"
    );
  }
}

function buildClientFallback(itemText: string, travelerStyle: TravelerStyle, message: string): ResearchResponse {
    const fallback = analyzeItem(itemText, travelerStyle);
    return {
      ...fallback,
      evidence: [],
      mode: "search_rules",
      trace: {
        requestId: fallback.id,
        generatedAt: new Date().toISOString(),
          searchProvider: "client",
          searchStatus: "failed",
          searchMessage: message,
          aiProvider: "rules",
          aiStatus: "failed",
        aiModel: "none",
        resultMode: "search_rules"
      }
    };
}
