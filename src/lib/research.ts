import type { Decision, TravelerStyle, Verdict } from "../types";

const keywordRules: Record<Verdict, string[]> = {
  recommend: ["预约", "稳定", "特色", "必吃", "惊喜", "舒服", "值得", "好评", "本地人", "复访"],
  optional: ["排队", "拍照", "网红", "打卡", "新开", "火", "热门", "顺路", "一般", "小贵"],
  skip: ["踩雷", "不值", "宰客", "差评", "很贵", "失望", "排很久", "服务差", "照骗", "难吃"]
};

const styleHints: Record<TravelerStyle, string> = {
  balanced: "适合先放进候选池，再看路线是否顺。",
  relaxed: "如果需要专门绕路或久等，就降低优先级。",
  foodie: "如果口味反馈稳定，可以为它单独留一餐。",
  photo: "如果视觉效果确实特别，适合安排在光线好的时段。",
  budget: "价格争议会明显影响推荐程度。"
};

export function analyzeItem(text: string, style: TravelerStyle): Decision {
  const normalized = text.toLowerCase();
  const scores = {
    recommend: scoreFor(normalized, keywordRules.recommend),
    optional: scoreFor(normalized, keywordRules.optional),
    skip: scoreFor(normalized, keywordRules.skip)
  };

  let verdict: Verdict = "optional";
  if (scores.skip >= 2 && scores.skip >= scores.recommend) verdict = "skip";
  if (scores.recommend >= 2 && scores.recommend > scores.skip) verdict = "recommend";
  if (scores.optional >= 2 && scores.recommend < 2 && scores.skip < 2) verdict = "optional";

  const name = extractName(text);

  return {
    id: crypto.randomUUID(),
    name,
    verdict,
    verdictLabel: labelFor(verdict),
    reason: buildReason(verdict, style),
    fit: fitFor(style),
    caution: cautionFor(verdict, scores.optional),
    nextStep: nextStepFor(verdict),
    query: buildQuery(name),
    sourceText: text
  };
}

function scoreFor(text: string, words: string[]) {
  return words.reduce((total, word) => total + (text.includes(word.toLowerCase()) ? 1 : 0), 0);
}

function extractName(text: string) {
  const firstLine = text.split(/\n|，|。|,|\./).find(Boolean) || text;
  return firstLine.length > 32 ? `${firstLine.slice(0, 32)}...` : firstLine;
}

function labelFor(verdict: Verdict) {
  return {
    recommend: "推荐",
    optional: "可选",
    skip: "不推荐"
  }[verdict];
}

function buildReason(verdict: Verdict, style: TravelerStyle) {
  if (verdict === "recommend") return `推荐：正向体验信号更强，${styleHints[style]}`;
  if (verdict === "skip") return "不推荐：负面反馈和踩雷信号偏明显，先别把它当成专程目的地。";
  return "可选：有吸引力但不够稳定，适合顺路或继续查证后再决定。";
}

function fitFor(style: TravelerStyle) {
  return {
    balanced: "均衡型旅行",
    relaxed: "松弛不赶路",
    foodie: "美食优先",
    photo: "拍照打卡",
    budget: "预算敏感"
  }[style];
}

function cautionFor(verdict: Verdict, optionalScore: number) {
  if (verdict === "recommend") return "确认预约、营业时间和近期排队情况。";
  if (verdict === "skip") return "重点复核差评是否集中在价格、服务或实际体验落差。";
  if (optionalScore > 0) return "适合继续查排队成本、真实花费和是否值得绕路。";
  return "当前信息不足，需要补充真实评价或平台链接。";
}

function nextStepFor(verdict: Verdict) {
  if (verdict === "recommend") return "加入候选池，下一步看路线是否顺。";
  if (verdict === "skip") return "先搁置，除非有强个人兴趣或更可靠的新证据。";
  return "再查 3-5 条近期真实体验后决定。";
}

function buildQuery(name: string) {
  return `${name} 值得去吗 价格 排队 真实体验 避坑`;
}
