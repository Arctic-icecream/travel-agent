# MVP Notes

## Product Shape

这个应用先做“判断入口”，再做“行程编排”。

第一版页面只展示少量结论：

- 推荐 / 可选 / 不推荐
- 一句话理由
- 适合谁
- 注意什么
- 下一步怎么查

更复杂的热度、风险、价格、匹配度、信息可信度等判断可以留在后台，不直接铺给用户。

## Core Flow

1. 用户输入一个项目：店名、展览、景点、活动、社媒链接或笔记片段。
2. 系统围绕该项目生成检索任务。
3. 检索层收集近期真实内容和结构化信息。
4. 分析层把证据压缩成一个轻量判断。
5. 用户保存判断，放入目的地候选池。

## Future Research Adapters

后续可以逐步接入这些数据源：

- 搜索引擎：作为第一层通用发现入口。
- 地图/点评：价格、营业时间、位置、评分、近期评论。
- OTA/旅行平台：门票、预约、开放时间、游客反馈。
- 社交媒体：新店、新展、临时爆火项目、避坑内容。
- 用户粘贴内容：绕过平台限制，先服务真实工作流。

## Recommendation Contract

后端最终应该返回类似结构：

```json
{
  "verdict": "recommend | optional | skip",
  "oneLineReason": "一句话说明为什么",
  "fit": "适合的人或场景",
  "caution": "最值得注意的问题",
  "nextStep": "下一步动作",
  "evidence": [
    {
      "source": "平台或链接",
      "summary": "一句话证据摘要",
      "recency": "近期程度"
    }
  ],
  "trace": {
    "searchProvider": "brave | duckduckgo",
    "searchStatus": "success | empty | failed",
    "aiProvider": "ollama | openai | rules",
    "aiStatus": "success | missing_key | failed",
    "resultMode": "ai | search_rules"
  }
}
```

`trace` 必须保留。它用于区分“真实检索 + AI 总结”“真实检索 + 规则总结”“搜索失败后的保守兜底”，避免用户或开发者误以为所有结论都来自全平台检索。
