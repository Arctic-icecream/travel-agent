import { useState } from "react";
import { AppShell } from "./components/AppShell";
import { DestinationBoardView } from "./views/DestinationBoardView";
import { QuickCheckView } from "./views/QuickCheckView";
import type { ActiveView, Candidate, Decision } from "./types";

export function App() {
  const [activeView, setActiveView] = useState<ActiveView>("quick-check");
  const [savedDecisions, setSavedDecisions] = useState<Decision[]>([]);
  const [candidates, setCandidates] = useState<Candidate[]>([]);

  function saveDecision(decision: Decision) {
    setSavedDecisions((current) => [decision, ...current]);
  }

  function addCandidate(candidate: Candidate) {
    setCandidates((current) => [candidate, ...current]);
  }

  return (
    <AppShell activeView={activeView} savedDecisions={savedDecisions} onViewChange={setActiveView}>
      {activeView === "quick-check" ? (
        <QuickCheckView onSaveDecision={saveDecision} />
      ) : (
        <DestinationBoardView candidates={candidates} onAddCandidate={addCandidate} />
      )}
    </AppShell>
  );
}
