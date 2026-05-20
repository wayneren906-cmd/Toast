"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TopicInput } from "@/components/TopicInput";

export default function HomePage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");

  const handleGenerate = async (topic: string) => {
    setIsLoading(true);
    setError("");

    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic }),
      });

      if (!res.ok) {
        const data = await res.json() as { error: string };
        setError(data.error || "生成失败，请重试");
        setIsLoading(false);
        return;
      }

      const data = await res.json() as { title: string; root: unknown };

      // Store in sessionStorage for the canvas page to pick up
      sessionStorage.setItem("tempMindMap", JSON.stringify(data));
      router.push("/mindmap/temp");
    } catch (err) {
      console.error("Generate failed:", err);
      setError("网络错误，请检查连接");
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-apple-gray">
      <div className="max-w-[640px] mx-auto px-8 pt-[80px] pb-[60px] text-center">
        <div className="text-[13px] font-semibold text-apple-blue uppercase tracking-[0.8px] mb-4">
          AI 驱动的思维导图工具
        </div>
        <h1 className="text-[48px] font-bold tracking-[-1px] text-apple-black leading-[1.1] mb-4">
          让想法<span className="text-apple-blue">自动成形</span>
        </h1>
        <p className="text-[17px] text-[#888] mb-9 leading-relaxed">
          输入主题，一键生成结构化的思维导图。<br />无需手绘，只需输入想法。
        </p>

        <TopicInput onSubmit={handleGenerate} isLoading={isLoading} />

        {error && (
          <p className="mt-4 text-sm text-red-500">{error}</p>
        )}
      </div>
    </main>
  );
}
