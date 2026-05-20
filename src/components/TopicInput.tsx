"use client";

import { useState } from "react";

interface TopicInputProps {
  onSubmit?: (topic: string) => void;
  isLoading?: boolean;
}

export function TopicInput({ onSubmit, isLoading }: TopicInputProps) {
  const [topic, setTopic] = useState("");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (topic.trim() && onSubmit) {
      onSubmit(topic.trim());
    }
  };

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-[600px] mx-auto">
      <div className="flex bg-white rounded-[14px] overflow-hidden shadow-[0_1px_2px_rgba(0,0,0,0.04),0_4px_16px_rgba(0,0,0,0.04)]">
        <input
          type="text"
          value={topic}
          onChange={(e) => setTopic(e.target.value)}
          placeholder="输入任何主题，例如：碳中和路径"
          className="flex-1 px-5 py-[15px] text-[15px] outline-none bg-transparent font-sans"
          autoFocus
        />
        <button
          type="submit"
          disabled={isLoading || !topic.trim()}
          className="px-7 py-[15px] bg-apple-blue text-white text-[15px] font-semibold disabled:opacity-40 transition-opacity whitespace-nowrap"
        >
          {isLoading ? "生成中..." : "生成"}
        </button>
      </div>
    </form>
  );
}
