import { FormEvent, useState } from "react";
import { DecisionCard } from "../components/DecisionCard";
import { researchItem } from "../lib/api";
import type { Decision, TravelerStyle } from "../types";

interface QuickCheckViewProps {
  onSaveDecision: (decision: Decision) => void;
}

export function QuickCheckView({ onSaveDecision }: QuickCheckViewProps) {
  const [rawText, setRawText] = useState("");
  const [travelerStyle, setTravelerStyle] = useState<TravelerStyle>("balanced");
  const [decision, setDecision] = useState<Decision | null>(null);
  const [isResearching, setIsResearching] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!rawText.trim()) return;

    setIsResearching(true);
    try {
      setDecision(await researchItem(rawText.trim(), travelerStyle));
    } finally {
      setIsResearching(false);
    }
  }

  return (
    <section aria-labelledby="quick-title">
      <div className="page-heading">
        <p className="eyebrow">MVP 入口</p>
        <h2 id="quick-title">我刷到这个，值得去吗？</h2>
      </div>

      <div className="research-layout">
        <form className="input-panel" onSubmit={handleSubmit}>
          <label htmlFor="item-input">项目名称、链接、截图文字或笔记片段</label>
          <textarea
            id="item-input"
            onChange={(event) => setRawText(event.target.value)}
            placeholder="例如：首尔圣水洞新开的 xx 咖啡馆，很多人说拍照很出片，但好像要排队..."
            rows={8}
            value={rawText}
          />

          <div className="field-row">
            <label htmlFor="traveler-style">我的旅行偏好</label>
            <select
              id="traveler-style"
              onChange={(event) => setTravelerStyle(event.target.value as TravelerStyle)}
              value={travelerStyle}
            >
              <option value="balanced">均衡：体验和成本都要看</option>
              <option value="relaxed">松弛：不想排队和绕路</option>
              <option value="foodie">美食：愿意为吃专程去</option>
              <option value="photo">打卡：好看和新鲜感重要</option>
              <option value="budget">预算：性价比优先</option>
            </select>
          </div>

          <button className="primary-action" type="submit">
            {isResearching ? "正在检索" : "开始判断"}
          </button>
        </form>

        <DecisionCard decision={decision} onSave={onSaveDecision} />
      </div>
    </section>
  );
}
