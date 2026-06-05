export type TravelerStyle = "balanced" | "relaxed" | "foodie" | "photo" | "budget";

export type Verdict = "recommend" | "optional" | "skip";

export type ActiveView = "quick-check" | "destination-board";

export interface Decision {
  id: string;
  name: string;
  verdict: Verdict;
  verdictLabel: string;
  reason: string;
  fit: string;
  caution: string;
  nextStep: string;
  query: string;
  sourceText: string;
  evidence?: EvidenceItem[];
  mode?: "ai" | "search_rules";
  trace?: ResearchTrace;
}

export interface Candidate {
  id: string;
  destination: string;
  name: string;
}

export interface EvidenceItem {
  title: string;
  url: string;
  summary: string;
  source: string;
}

export interface ResearchTrace {
  requestId: string;
  generatedAt: string;
  searchProvider: string;
  searchStatus: "success" | "empty" | "failed";
  searchMessage: string;
  aiProvider?: "ollama" | "openai" | "rules";
  aiStatus: "success" | "missing_key" | "failed" | "empty" | "invalid" | "invalid_json" | "disabled";
  aiModel: string;
  resultMode: "ai" | "search_rules";
}
