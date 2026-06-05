import { analyzeItem } from "./research";
import type { Decision, EvidenceItem, ResearchTrace, TravelerStyle } from "../types";

export interface ResearchResponse extends Decision {
  evidence: EvidenceItem[];
  mode: "ai" | "search_rules";
  trace?: ResearchTrace;
}

export async function researchItem(itemText: string, travelerStyle: TravelerStyle): Promise<ResearchResponse> {
  const response = await fetch("/api/research-item", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ itemText, travelerStyle })
  });

  if (!response.ok) {
    const fallback = analyzeItem(itemText, travelerStyle);
    return {
      ...fallback,
      evidence: [],
      mode: "search_rules"
    };
  }

  return response.json();
}
