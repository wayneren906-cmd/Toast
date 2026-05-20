import { describe, it, expect } from "vitest";
import { buildPrompt, parseAIResponse } from "./ai";

describe("ai", () => {
  it("buildPrompt includes the topic", () => {
    const prompt = buildPrompt("机器学习");
    expect(prompt).toContain("机器学习");
    expect(prompt).toContain("JSON");
  });

  it("parseAIResponse converts valid JSON to MindMapNode", () => {
    const json = `{
      "title": "机器学习",
      "root": {
        "id": "root",
        "text": "机器学习",
        "children": [
          { "id": "1", "text": "监督学习", "children": [] },
          { "id": "2", "text": "无监督学习", "children": [] }
        ]
      }
    }`;
    const result = parseAIResponse(json);
    expect(result.title).toBe("机器学习");
    expect(result.root.children).toHaveLength(2);
    expect(result.root.children[0].text).toBe("监督学习");
  });

  it("parseAIResponse throws on invalid JSON", () => {
    expect(() => parseAIResponse("not json")).toThrow();
  });

  it("parseAIResponse throws on missing fields", () => {
    expect(() => parseAIResponse('{"title":"x"}')).toThrow();
  });
});
