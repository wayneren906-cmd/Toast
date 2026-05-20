import type { GenerateResponse } from "@/types";

export function buildPrompt(topic: string): string {
  return `你是一个思维导图生成助手。根据用户输入的主题，生成一个结构化的思维导图。

主题：${topic}

要求：
1. 输出严格 JSON 格式，不要 markdown 代码块，不要额外文字
2. 根节点文本就是主题本身
3. 每个节点有 id (唯一字符串)、text (节点文本)、children (子节点数组)
4. 深度控制在 2-3 层，第一层 4-6 个节点，每个第一层节点带 2-4 个子节点
5. 节点文本简洁（不超过 15 字）

JSON 格式：
{
  "title": "主题名",
  "root": {
    "id": "root",
    "text": "主题名",
    "children": [...]
  }
}`;
}

export function parseAIResponse(text: string): GenerateResponse {
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/```\w*\n?/g, "").trim();
  }

  const parsed = JSON.parse(cleaned);

  if (!parsed.title || !parsed.root || !Array.isArray(parsed.root.children)) {
    throw new Error("Invalid mind map structure: missing title or root.children");
  }

  return parsed as GenerateResponse;
}
