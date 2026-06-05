import { FormEvent, useState } from "react";
import type { Candidate } from "../types";

interface DestinationBoardViewProps {
  candidates: Candidate[];
  onAddCandidate: (candidate: Candidate) => void;
}

export function DestinationBoardView({ candidates, onAddCandidate }: DestinationBoardViewProps) {
  const [destination, setDestination] = useState("");
  const [name, setName] = useState("");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!destination.trim() || !name.trim()) return;

    onAddCandidate({
      id: crypto.randomUUID(),
      destination: destination.trim(),
      name: name.trim()
    });
    setDestination("");
    setName("");
  }

  return (
    <section aria-labelledby="board-title">
      <div className="page-heading">
        <p className="eyebrow">资料搜集</p>
        <h2 id="board-title">目的地候选池</h2>
      </div>

      <form className="candidate-form" onSubmit={handleSubmit}>
        <input
          onChange={(event) => setDestination(event.target.value)}
          placeholder="目的地，例如 东京 / 首尔 / 曼谷"
          type="text"
          value={destination}
        />
        <input
          onChange={(event) => setName(event.target.value)}
          placeholder="候选项目，例如 某家餐厅、展览、街区"
          type="text"
          value={name}
        />
        <button className="secondary-action" type="submit">
          加入
        </button>
      </form>

      <div className="candidate-list">
        {candidates.length === 0 ? (
          <p className="empty-state">先把刷到的项目放进来，再逐个深挖。</p>
        ) : (
          candidates.map((item) => (
            <article className="candidate-item" key={item.id}>
              <strong>{item.name}</strong>
              <p className="meta">{item.destination}</p>
            </article>
          ))
        )}
      </div>
    </section>
  );
}
