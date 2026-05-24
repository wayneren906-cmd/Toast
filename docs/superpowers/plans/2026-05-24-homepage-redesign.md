# Homepage iOS-Style Redesign — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Redesign the homepage from a bare centered form to an iOS-style three-section landing page with frosted glass nav, white hero with enhanced input, feature cards, and footer.

**Architecture:** Modify three existing components — `Navbar.tsx` (frosted glass tweak), `TopicInput.tsx` (chips, focus ring, spinner, inline error), `page.tsx` (full layout restructure). No new files. No API changes. Pure presentational.

**Tech Stack:** React 19, TypeScript, Tailwind CSS, Next.js 15

---

## File Change Summary

| File | Action |
|------|--------|
| `src/components/Navbar.tsx` | Modify — frosted glass tweak (`bg-white/72`) |
| `src/components/TopicInput.tsx` | Rewrite — chips, focus/hover/loading/error states |
| `src/app/page.tsx` | Rewrite — iOS hero + feature cards + footer layout |

---

### Task 1: Navbar frosted glass tweak

**Files:**
- Modify: `src/components/Navbar.tsx`

- [ ] **Step 1: Change background opacity from 85% to 72%**

```tsx
// Change line 28:
className="flex items-center justify-between px-5 py-2.5 bg-white/72 backdrop-blur-[20px] border-b-[0.5px] border-apple-border"
```

- [ ] **Step 2: Run tests to verify nothing breaks**

Run: `npx vitest run`

Expected: All 13 tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/components/Navbar.tsx
git commit -m "style: tweak navbar to frosted glass bg-white/72"
```

---

### Task 2: Rewrite TopicInput with chips, focus state, spinner, inline error

**Files:**
- Modify: `src/components/TopicInput.tsx`

- [ ] **Step 1: Read current file, then rewrite with full new implementation**

Replace the file content:

```tsx
"use client";

import { useState, useRef } from "react";

interface TopicInputProps {
  onSubmit?: (topic: string) => void;
  isLoading?: boolean;
  error?: string;
}

const EXAMPLE_TOPICS = ["机器学习", "项目管理", "碳中和", "英语学习"];

export function TopicInput({ onSubmit, isLoading, error }: TopicInputProps) {
  const [topic, setTopic] = useState("");
  const [focused, setFocused] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim() && onSubmit && !isLoading) {
      onSubmit(topic.trim());
    }
  };

  const handleChipClick = (text: string) => {
    setTopic(text);
    inputRef.current?.focus();
  };

  return (
    <div className="w-full max-w-[520px] mx-auto">
      <form onSubmit={handleSubmit}>
        <div
          className={`flex bg-white rounded-[16px] overflow-hidden transition-all duration-200 ${
            focused
              ? "shadow-[0_1px_3px_rgba(0,0,0,0.04),0_8px_40px_rgba(0,122,255,0.08)] border-[1px] border-[rgba(0,122,255,0.3)]"
              : "shadow-[0_1px_3px_rgba(0,0,0,0.04),0_8px_32px_rgba(0,0,0,0.06)] border-[0.5px] border-[rgba(0,0,0,0.06)]"
          }`}
        >
          <input
            ref={inputRef}
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            placeholder="输入任何主题，例如：碳中和路径"
            className="flex-1 px-5 py-[15px] text-[15px] outline-none bg-transparent font-sans text-apple-black placeholder-[#aeaeb2]"
            autoFocus
            disabled={isLoading}
          />
          <button
            type="submit"
            disabled={isLoading || !topic.trim()}
            className="px-[26px] py-[14px] m-[4px] bg-apple-blue text-white text-[15px] font-semibold disabled:opacity-35 rounded-[13px] whitespace-nowrap flex items-center gap-[6px] transition-opacity"
          >
            {isLoading ? (
              <>
                <span className="inline-block w-[14px] h-[14px] border-[2px] border-white border-t-transparent rounded-full animate-spin" />
                生成中
              </>
            ) : (
              "生成"
            )}
          </button>
        </div>
      </form>

      {/* Example chips */}
      <div className="flex gap-[6px] justify-center mt-[16px] flex-wrap">
        {EXAMPLE_TOPICS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => handleChipClick(t)}
            disabled={isLoading}
            className={`text-[12px] px-[12px] py-[4px] rounded-[10px] border-[0.5px] transition-all duration-150 ${
              topic === t
                ? "text-apple-blue bg-[rgba(0,122,255,0.06)] border-[rgba(0,122,255,0.2)]"
                : "text-[#8e8e93] bg-[#f5f5f5] border-transparent hover:bg-[rgba(0,122,255,0.04)] hover:border-[rgba(0,122,255,0.15)]"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Inline error */}
      {error && (
        <div className="mt-[12px] bg-[#fff3f0] text-[#c9402a] text-[13px] py-[10px] px-[14px] rounded-[10px] border-[0.5px] border-[rgba(201,64,42,0.12)]">
          {error}
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 2: Run tests to verify nothing breaks**

Run: `npx vitest run`

Expected: All 13 tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/components/TopicInput.tsx
git commit -m "feat: add chips, focus ring, spinner, and inline error to TopicInput"
```

---

### Task 3: Rewrite HomePage with iOS hero, feature cards, and footer

**Files:**
- Modify: `src/app/page.tsx`

- [ ] **Step 1: Rewrite page.tsx with full iOS-style layout**

Replace the file content:

```tsx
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
```

- [ ] **Step 2: Run all tests**

Run: `npx vitest run`

Expected: All 13 tests pass.

- [ ] **Step 3: Commit**

```bash
git add src/app/page.tsx
git commit -m "feat: iOS-style homepage with hero, feature cards, and footer"
```

---

### Task 4: End-to-end verification

- [ ] **Step 1: Run full test suite**

Run: `npx vitest run`

Expected: All 13 tests pass.

- [ ] **Step 2: Verify in browser**

- Start dev server: `npx next dev --port 3000`
- Open `http://localhost:3000`
- Check: frosted glass navbar, hero section, feature cards, footer
- Click a recommended topic chip: fills input, auto-focuses
- Type a topic and submit: loading spinner appears
- Verify error display (disconnect network and submit)
- Test responsive: narrow viewport to mobile, cards should stack

- [ ] **Step 3: Commit any fixes**

```bash
git add -A
git commit -m "chore: final cleanup for homepage redesign"
```
