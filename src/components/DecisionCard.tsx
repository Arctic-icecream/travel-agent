import type { Decision } from "../types";

interface DecisionCardProps {
  decision: Decision | null;
  onSave: (decision: Decision) => void;
}

export function DecisionCard({ decision, onSave }: DecisionCardProps) {
  if (!decision) {
    return (
      <article className="result-card" aria-live="polite">
        <div className="placeholder">
          <span>等待输入</span>
          <p>第一眼给结论，展开后再看证据。</p>
        </div>
      </article>
    );
  }

  async function copyQuery() {
    if (!decision) return;
    await navigator.clipboard.writeText(decision.query);
  }

  return (
    <article className="result-card" aria-live="polite">
      <span className={`verdict ${decision.verdict}`}>{decision.verdictLabel}</span>
      <h3>{decision.name}</h3>
      <p className="one-line">{decision.reason}</p>

      <div className="detail-grid">
        <div className="detail">
          <strong>适合</strong>
          <span>{decision.fit}</span>
        </div>
        <div className="detail">
          <strong>注意</strong>
          <span>{decision.caution}</span>
        </div>
        <div className="detail">
          <strong>下一步</strong>
          <span>{decision.nextStep}</span>
        </div>
        <div className="detail">
          <strong>建议检索</strong>
          <span>{decision.query}</span>
        </div>
        <div className="detail detail-wide">
          <strong>结果来源</strong>
          <span>{sourceLabel(decision)}</span>
        </div>
      </div>

      {decision.evidence?.length ? (
        <div className="evidence-list" aria-label="检索证据">
          {decision.evidence.slice(0, 3).map((item) => (
            <a href={item.url} key={`${item.title}-${item.url}`} rel="noreferrer" target="_blank">
              <strong>{item.title}</strong>
              <span>{item.summary || item.source}</span>
            </a>
          ))}
        </div>
      ) : null}

      <div className="card-actions">
        <button className="ghost-action" onClick={() => onSave(decision)} type="button">
          保存判断
        </button>
        <button className="ghost-action" onClick={copyQuery} type="button">
          复制检索词
        </button>
      </div>
    </article>
  );
}

function sourceLabel(decision: Decision) {
  const evidenceCount = decision.evidence?.length || 0;
  if (!decision.trace) {
    return evidenceCount ? `已参考 ${evidenceCount} 条外部检索结果。` : "暂未拿到外部证据，当前结果偏保守。";
  }

  if (decision.trace.resultMode === "ai") {
    const provider = decision.trace.aiProvider === "ollama" ? "本地模型" : "AI";
    return `${provider}总结，参考 ${evidenceCount} 条外部检索结果。`;
  }

  if (decision.trace.searchStatus === "failed") {
    return decision.trace.searchProvider === "client"
      ? "没有连上后端，当前为前端本地兜底判断。"
      : "公开搜索失败，当前为规则兜底判断。";
  }

  if (decision.trace.searchStatus === "empty") {
    return "公开搜索无有效结果，当前为规则兜底判断。";
  }

  if (decision.trace.aiStatus === "missing_key") {
    return `已检索 ${evidenceCount} 条结果，未配置 AI key，当前为规则总结。`;
  }

  return `已检索 ${evidenceCount} 条结果，当前为规则总结。`;
}
