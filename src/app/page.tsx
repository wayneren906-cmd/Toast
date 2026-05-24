"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { TopicInput } from "@/components/TopicInput";
import { Navbar } from "@/components/Navbar";

function SparkleIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="3" stroke="#007aff" strokeWidth="1.5" />
      <line x1="10" y1="2" x2="10" y2="5" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="10" y1="15" x2="10" y2="18" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="3" y1="6" x2="5.5" y2="8" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="14.5" y1="12" x2="17" y2="14" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

function TreeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="3" r="2.5" stroke="#007aff" strokeWidth="1.5" />
      <circle cx="4" cy="13" r="2.5" stroke="#007aff" strokeWidth="1.5" />
      <circle cx="16" cy="13" r="2.5" stroke="#007aff" strokeWidth="1.5" />
      <line x1="9" y1="5.2" x2="5.2" y2="10.8" stroke="#007aff" strokeWidth="1.2" strokeLinecap="round" />
      <line x1="11" y1="5.2" x2="14.8" y2="10.8" stroke="#007aff" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function CloudIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <path
        d="M5 14c-2 0-3.5-1.5-3.5-3.5S3 7 5 7c.3-2.5 2.5-4.5 5-4.5s4.7 2 5 4.5c2 0 3.5 1.5 3.5 3.5S17 14 15 14H5z"
        stroke="#007aff"
        strokeWidth="1.5"
      />
      <line x1="10" y1="11" x2="10" y2="17" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" />
      <line x1="7.5" y1="14.5" x2="12.5" y2="14.5" stroke="#007aff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

const FEATURES = [
  { icon: SparkleIcon, title: "AI 自动生成", desc: "输入主题，即刻获得多层结构化导图" },
  { icon: TreeIcon, title: "精美可视化", desc: "Pill 节点 + 贝塞尔曲线，现代风格渲染" },
  { icon: CloudIcon, title: "云端保存", desc: "登录后随时访问历史导图" },
];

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
      sessionStorage.setItem("tempMindMap", JSON.stringify(data));
      router.push("/mindmap/temp");
    } catch (err) {
      console.error("Generate failed:", err);
      setError("网络错误，请检查连接");
      setIsLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-white">
      <Navbar />

      {/* Hero */}
      <section className="bg-white pt-[72px] pb-[52px] px-8 text-center">
        <div className="max-w-[580px] mx-auto">
          <div className="text-[13px] font-semibold text-[#888] uppercase tracking-[0.6px] mb-4">
            AI 驱动的思维导图工具
          </div>

          <h1 className="text-[48px] font-bold text-apple-black leading-[1.08] mb-4 tracking-[-1px]">
            让想法<br />自动成形
          </h1>

          <p className="text-[17px] text-[#8e8e93] mb-10 leading-relaxed">
            输入一个主题，AI 自动梳理逻辑层次<br />生成清晰的知识图谱
          </p>

          <TopicInput onSubmit={handleGenerate} isLoading={isLoading} error={error} />
        </div>
      </section>

      {/* Feature Cards */}
      <section className="bg-[#f5f5f7] py-[48px] px-8">
        <div className="max-w-[820px] mx-auto">
          <h2 className="text-[20px] font-semibold text-apple-black mb-5 tracking-[-0.2px]">
            为什么选择 MindFlow
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {FEATURES.map((f) => (
              <div
                key={f.title}
                className="bg-white rounded-[16px] p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
              >
                <div className="w-10 h-10 rounded-[12px] bg-[#f2f2f7] flex items-center justify-center mb-[14px]">
                  <f.icon />
                </div>
                <h3 className="text-[15px] font-semibold text-apple-black mb-1">{f.title}</h3>
                <p className="text-[13px] text-[#8e8e93] leading-relaxed">{f.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white py-5 px-8 text-center text-[12px] text-[#aeaeb2] border-t-[0.5px] border-[rgba(0,0,0,0.06)]">
        MindFlow &middot; AI 思维导图工具
      </footer>
    </main>
  );
}
