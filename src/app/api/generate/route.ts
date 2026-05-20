import { NextRequest, NextResponse } from "next/server";
import { buildPrompt, parseAIResponse } from "@/lib/ai";

export const runtime = "edge";

export async function POST(request: NextRequest) {
  try {
    const { topic } = await request.json() as { topic: string };

    if (!topic || topic.trim().length === 0) {
      return NextResponse.json({ error: "请输入主题" }, { status: 400 });
    }

    const apiKey = process.env.DEEPSEEK_API_KEY;
    if (!apiKey) {
      return NextResponse.json({ error: "AI 服务未配置" }, { status: 500 });
    }

    const prompt = buildPrompt(topic.trim());

    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        messages: [{ role: "user", content: prompt }],
        stream: false,
        max_tokens: 4096,
        temperature: 0.7,
      }),
    });

    if (!response.ok) {
      return NextResponse.json({ error: "AI 服务调用失败" }, { status: 502 });
    }

    const data = await response.json() as { choices: { message: { content: string } }[] };
    const content = data.choices[0]?.message?.content || "";

    const mindMap = parseAIResponse(content);

    return NextResponse.json(mindMap, { status: 200 });
  } catch (e) {
    const message = e instanceof Error ? e.message : "服务器错误";
    if (message.includes("JSON") || message.includes("Invalid mind map")) {
      return NextResponse.json({ error: "AI 生成的内容格式有误，请重试" }, { status: 502 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
