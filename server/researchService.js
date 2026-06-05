import { writeResearchLog } from "./logger.js";

const SEARCH_LIMIT = 5;

const verdictLabels = {
  recommend: "推荐",
  optional: "可选",
  skip: "不推荐"
};

const styleLabels = {
  balanced: "均衡型旅行",
  relaxed: "松弛不赶路",
  foodie: "美食优先",
  photo: "拍照打卡",
  budget: "预算敏感"
};

const positiveWords = ["值得", "推荐", "好评", "惊喜", "本地人", "复访", "特色", "稳定", "舒服"];
const riskWords = ["排队", "网红", "热门", "打卡", "新开", "预约", "贵", "小贵", "拥挤"];
const negativeWords = ["踩雷", "不值", "差评", "照骗", "难吃", "失望", "服务差", "宰客", "排很久"];

export async function researchItem(input) {
  const requestId = crypto.randomUUID();
  const itemText = String(input?.itemText || "").trim();
  const travelerStyle = String(input?.travelerStyle || "balanced");

  if (!itemText) {
    throw new Error("itemText is required");
  }

  const itemName = extractName(itemText);
  const query = buildSearchQuery(itemName, itemText);
  const searchResult = await searchWeb(query);
  const evidence = searchResult.evidence;
  const aiResult = await summarizeWithAi({ itemName, itemText, travelerStyle, query, evidence });
  const trace = {
    requestId,
    generatedAt: new Date().toISOString(),
    searchProvider: searchResult.provider,
    searchStatus: searchResult.status,
    searchMessage: searchResult.message,
    aiProvider: aiResult.provider,
    aiStatus: aiResult.status,
    aiModel: aiResult.model,
    resultMode: aiResult.decision ? "ai" : "search_rules"
  };

  logResearchTrace({ itemName, query, trace, evidenceCount: evidence.length });

  const decision = constrainDecisionByEvidence(
    aiResult.decision || summarizeWithRules({ itemName, itemText, travelerStyle, query, evidence }),
    evidence
  );

  return {
    ...decision,
    id: requestId,
    sourceText: itemText,
    query,
    evidence,
    mode: trace.resultMode,
    trace
  };
}

function extractName(text) {
  const firstLine = text.split(/\n|，|。|,|\./).find(Boolean) || text;
  return firstLine.length > 42 ? `${firstLine.slice(0, 42)}...` : firstLine;
}

function buildSearchQuery(itemName, itemText) {
  const hasChinese = /[\u4e00-\u9fff]/.test(itemText);
  const suffix = hasChinese ? "值得去吗 价格 排队 真实体验 避坑" : "worth it price queue real review travel";
  return `${itemName} ${suffix}`;
}

async function searchWeb(query) {
  try {
    if (process.env.BRAVE_SEARCH_API_KEY) {
      const evidence = await searchWithBrave(query);
      return {
        provider: "brave",
        status: evidence.length > 0 ? "success" : "empty",
        message: evidence.length > 0 ? "Brave Search returned evidence." : "Brave Search returned no usable evidence.",
        evidence
      };
    }

    const evidence = await searchWithDuckDuckGo(query);
    return {
      provider: "duckduckgo",
      status: evidence.length > 0 ? "success" : "empty",
      message: evidence.length > 0 ? "DuckDuckGo fallback returned evidence." : "DuckDuckGo fallback returned no usable evidence.",
      evidence
    };
  } catch (error) {
    return {
      provider: process.env.BRAVE_SEARCH_API_KEY ? "brave" : "duckduckgo",
      status: "failed",
      message: error instanceof Error ? error.message : "Search failed for an unknown reason.",
      evidence: []
    };
  }
}

async function searchWithBrave(query) {
  const url = new URL("https://api.search.brave.com/res/v1/web/search");
  url.searchParams.set("q", query);
  url.searchParams.set("count", String(SEARCH_LIMIT));

  const response = await fetch(url, {
    headers: {
      Accept: "application/json",
      "X-Subscription-Token": process.env.BRAVE_SEARCH_API_KEY
    }
  });

  if (!response.ok) {
    throw new Error(`Brave search failed: ${response.status}`);
  }

  const data = await response.json();
  return (data.web?.results || []).slice(0, SEARCH_LIMIT).map((item) => ({
    title: item.title || "Untitled result",
    url: item.url || "",
    summary: item.description || "",
    source: "brave"
  }));
}

async function searchWithDuckDuckGo(query) {
  const url = new URL("https://html.duckduckgo.com/html/");
  url.searchParams.set("q", query);

  const response = await fetch(url, {
    headers: {
      "User-Agent": "Mozilla/5.0 TravelAgentResearch/0.1"
    }
  });

  if (!response.ok) {
    return [];
  }

  const html = await response.text();
  return parseDuckDuckGoResults(html).slice(0, SEARCH_LIMIT);
}

function parseDuckDuckGoResults(html) {
  const results = [];
  const blocks = html.split('<div class="result');

  for (const block of blocks.slice(1)) {
    const title = stripHtml(matchFirst(block, /class="result__a"[^>]*>([\s\S]*?)<\/a>/));
    const rawUrl = matchFirst(block, /class="result__a"[^>]*href="([^"]+)"/);
    const summary = stripHtml(matchFirst(block, /class="result__snippet"[^>]*>([\s\S]*?)<\/a>|class="result__snippet"[^>]*>([\s\S]*?)<\/div>/));
    const url = decodeDuckDuckGoUrl(rawUrl);

    if (title || summary) {
      results.push({
        title: title || "Untitled result",
        url,
        summary,
        source: "duckduckgo"
      });
    }
  }

  return results;
}

function matchFirst(text, pattern) {
  const match = text.match(pattern);
  if (!match) return "";
  return match.slice(1).find(Boolean) || "";
}

function decodeDuckDuckGoUrl(rawUrl) {
  if (!rawUrl) return "";
  const decoded = decodeHtml(rawUrl);
  try {
    const url = new URL(decoded, "https://duckduckgo.com");
    const uddg = url.searchParams.get("uddg");
    return uddg ? decodeURIComponent(uddg) : decoded;
  } catch {
    return decoded;
  }
}

async function summarizeWithAi(context) {
  const provider = (process.env.AI_PROVIDER || "ollama").toLowerCase();
  if (provider === "none" || provider === "rules") {
    return {
      provider: "rules",
      status: "disabled",
      model: "none",
      decision: null
    };
  }

  if (provider === "openai") {
    return summarizeWithOpenAI(context);
  }

  return summarizeWithOllama(context);
}

async function summarizeWithOllama({ itemName, itemText, travelerStyle, query, evidence }) {
  const provider = "ollama";
  const model = process.env.OLLAMA_MODEL || "qwen2.5:14b";
  const baseUrl = process.env.OLLAMA_BASE_URL || "http://127.0.0.1:11434";

  try {
    const response = await fetch(`${baseUrl.replace(/\/$/, "")}/api/chat`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        stream: false,
        options: {
          temperature: 0.2
        },
        messages: [
          {
            role: "system",
            content:
              "你是一个旅行决策助手。只基于用户输入和检索证据做轻量判断，不要编造未出现的信息。只输出 JSON，不要输出 markdown。"
          },
          {
            role: "user",
            content: buildSummaryPrompt({ itemName, itemText, travelerStyle, query, evidence })
          }
        ]
      })
    });

    if (!response.ok) {
      return {
        provider,
        status: "failed",
        model,
        message: `Ollama request failed: ${response.status}`,
        decision: null
      };
    }

    const data = await response.json();
    const rawText = data.message?.content || data.response || "";
    return parseAiDecision({ provider, model, rawText, itemName, travelerStyle });
  } catch (error) {
    return {
      provider,
      status: "failed",
      model,
      message: error instanceof Error ? error.message : "Ollama request failed.",
      decision: null
    };
  }
}

async function summarizeWithOpenAI({ itemName, itemText, travelerStyle, query, evidence }) {
  const provider = "openai";
  const model = process.env.OPENAI_MODEL || "gpt-4.1-mini";
  if (!process.env.OPENAI_API_KEY) {
    return {
      provider,
      status: "missing_key",
      model,
      decision: null
    };
  }

  try {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        model,
        input: [
          {
            role: "system",
            content:
              "你是一个旅行决策助手。只基于用户输入和检索证据做轻量判断，不要编造未出现的信息。输出必须是 JSON。"
          },
          {
            role: "user",
            content: JSON.stringify({
              itemName,
              itemText,
              travelerStyle,
              query,
              evidence,
              outputSchema: {
                name: "string",
                verdict: "recommend | optional | skip",
                verdictLabel: "推荐 | 可选 | 不推荐",
                reason: "一句话理由，最多 35 个中文字",
                fit: "适合谁，最多 16 个中文字",
                caution: "注意点，最多 28 个中文字",
                nextStep: "下一步动作，最多 28 个中文字"
              }
            })
          }
        ],
        text: {
          format: {
            type: "json_object"
          }
        }
      })
    });

    if (!response.ok) {
      return {
        provider,
        status: "failed",
        model,
        decision: null
      };
    }

    const data = await response.json();
    const rawText = data.output_text || data.output?.flatMap((item) => item.content || []).map((part) => part.text || "").join("");
    if (!rawText) {
      return {
        provider,
        status: "empty",
        model,
        decision: null
      };
    }

    return parseAiDecision({ provider, model, rawText, itemName, travelerStyle });
  } catch (error) {
    return {
      provider,
      status: "failed",
      model,
      message: error instanceof Error ? error.message : "OpenAI request failed.",
      decision: null
    };
  }
}

function buildSummaryPrompt({ itemName, itemText, travelerStyle, query, evidence }) {
  return JSON.stringify({
    task: "基于用户输入和检索证据，给出轻量旅行决策。不要编造证据里没有的信息。",
    evidencePolicy:
      evidence.length === 0
        ? "检索证据为空。只能基于用户输入做保守判断，reason/caution 必须明确外部证据不足，禁止说近期评价、大家反馈、口碑、好评或差评。"
        : "可以基于 evidence 总结，但不能添加 evidence 中没有出现的信息。",
    itemName,
    itemText,
    travelerStyle,
    query,
    evidence,
    outputSchema: {
      name: "string",
      verdict: "recommend | optional | skip",
      verdictLabel: "推荐 | 可选 | 不推荐",
      reason: "一句话理由，最多 35 个中文字",
      fit: "适合谁，最多 16 个中文字",
      caution: "注意点，最多 28 个中文字",
      nextStep: "下一步动作，最多 28 个中文字"
    }
  });
}

function parseAiDecision({ provider, model, rawText, itemName, travelerStyle }) {
  const jsonText = extractJson(rawText);
  if (!jsonText) {
    return {
      provider,
      status: "invalid_json",
      model,
      decision: null
    };
  }

  try {
    const parsed = JSON.parse(jsonText);
    if (!["recommend", "optional", "skip"].includes(parsed.verdict)) {
      return {
        provider,
        status: "invalid",
        model,
        decision: null
      };
    }

    return {
      provider,
      status: "success",
      model,
      decision: {
        name: parsed.name || itemName,
        verdict: parsed.verdict,
        verdictLabel: parsed.verdictLabel || verdictLabels[parsed.verdict],
        reason: parsed.reason || "可选：信息还不够稳定，建议继续查证后决定。",
        fit: parsed.fit || styleLabels[travelerStyle] || styleLabels.balanced,
        caution: parsed.caution || "复核近期评价、价格和排队情况。",
        nextStep: parsed.nextStep || "再看几条近期真实体验。"
      }
    };
  } catch {
    return {
      provider,
      status: "invalid_json",
      model,
      decision: null
    };
  }
}

function extractJson(rawText) {
  const trimmed = String(rawText || "").trim();
  if (!trimmed) return "";
  if (trimmed.startsWith("{") && trimmed.endsWith("}")) return trimmed;

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();

  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start !== -1 && end > start) return trimmed.slice(start, end + 1);
  return "";
}

function logResearchTrace({ itemName, query, trace, evidenceCount }) {
  const entry = {
    event: "research_item_completed",
    itemName,
    query,
    evidenceCount,
    ...trace
  };

  console.info(JSON.stringify(entry));
  writeResearchLog(entry).catch((error) => {
    console.error(
      JSON.stringify({
        event: "research_log_write_failed",
        requestId: trace.requestId,
        message: error instanceof Error ? error.message : "Unknown log write error"
      })
    );
  });
}

function summarizeWithRules({ itemName, itemText, travelerStyle, evidence }) {
  const corpus = [itemText, ...evidence.map((item) => `${item.title} ${item.summary}`)].join("\n").toLowerCase();
  const positiveScore = countWords(corpus, positiveWords);
  const riskScore = countWords(corpus, riskWords);
  const negativeScore = countWords(corpus, negativeWords);

  let verdict = "optional";
  if (negativeScore >= 2 && negativeScore >= positiveScore) verdict = "skip";
  if (positiveScore >= 2 && positiveScore > negativeScore) verdict = riskScore >= 2 ? "optional" : "recommend";

  return {
    name: itemName,
    verdict,
    verdictLabel: verdictLabels[verdict],
    reason: reasonFor(verdict, evidence.length),
    fit: styleLabels[travelerStyle] || styleLabels.balanced,
    caution: cautionFor(verdict, evidence.length),
    nextStep: nextStepFor(verdict)
  };
}

function constrainDecisionByEvidence(decision, evidence) {
  if (evidence.length > 0) return decision;

  return {
    ...decision,
    reason: "外部证据不足，仅基于输入做保守判断。",
    caution: "没有拿到外部证据，先补链接或关键词。"
  };
}

function countWords(text, words) {
  return words.reduce((total, word) => total + (text.includes(word.toLowerCase()) ? 1 : 0), 0);
}

function reasonFor(verdict, evidenceCount) {
  const evidenceNote = evidenceCount > 0 ? "结合近期检索结果，" : "当前检索证据不足，";
  if (verdict === "recommend") return `${evidenceNote}正向体验更强，可以优先考虑。`;
  if (verdict === "skip") return `${evidenceNote}负面信号偏多，不建议专程去。`;
  return `${evidenceNote}有吸引力但不够稳定，适合继续查证。`;
}

function cautionFor(verdict, evidenceCount) {
  if (evidenceCount === 0) return "没有拿到外部证据，先补链接或关键词。";
  if (verdict === "recommend") return "确认预约、营业时间和近期排队情况。";
  if (verdict === "skip") return "复核差评是否集中在价格和体验落差。";
  return "重点查真实花费、排队成本和值不值绕路。";
}

function nextStepFor(verdict) {
  if (verdict === "recommend") return "加入候选池，再看路线是否顺。";
  if (verdict === "skip") return "先搁置，除非有强个人兴趣。";
  return "再查 3-5 条近期真实体验。";
}

function stripHtml(value) {
  return decodeHtml(value.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim());
}

function decodeHtml(value) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;|&#39;/g, "'");
}
