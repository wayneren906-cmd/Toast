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
