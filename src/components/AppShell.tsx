import type { ReactNode } from "react";
import type { ActiveView, Decision } from "../types";

interface AppShellProps {
  activeView: ActiveView;
  savedDecisions: Decision[];
  onViewChange: (view: ActiveView) => void;
  children: ReactNode;
}

export function AppShell({ activeView, savedDecisions, onViewChange, children }: AppShellProps) {
  return (
    <main className="app-shell">
      <aside className="sidebar" aria-label="旅行项目">
        <div className="brand">
          <div className="brand-mark">T</div>
          <div>
            <h1>旅行决策助手</h1>
            <p>先判断值不值得，再决定怎么安排。</p>
          </div>
        </div>

        <nav className="nav-tabs" aria-label="功能切换">
          <button
            className={`nav-tab ${activeView === "quick-check" ? "is-active" : ""}`}
            onClick={() => onViewChange("quick-check")}
            type="button"
          >
            项目深挖
          </button>
          <button
            className={`nav-tab ${activeView === "destination-board" ? "is-active" : ""}`}
            onClick={() => onViewChange("destination-board")}
            type="button"
          >
            候选池
          </button>
        </nav>

        <section className="saved-panel" aria-labelledby="saved-title">
          <div className="section-heading">
            <h2 id="saved-title">已保存</h2>
            <span>{savedDecisions.length}</span>
          </div>
          <div className="saved-list">
            {savedDecisions.length === 0 ? (
              <p className="empty-state">判断结果会出现在这里。</p>
            ) : (
              savedDecisions.map((item) => (
                <article className="saved-item" key={item.id}>
                  <strong>{item.name}</strong>
                  <p>{item.reason}</p>
                  <span className="mini-verdict">{item.verdictLabel}</span>
                </article>
              ))
            )}
          </div>
        </section>
      </aside>

      <section className="workspace">{children}</section>
    </main>
  );
}
