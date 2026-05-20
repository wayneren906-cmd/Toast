"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import type { MindMap } from "@/types";

export default function MyMindMapsPage() {
  const router = useRouter();
  const [maps, setMaps] = useState<MindMap[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/login");
      return;
    }

    fetch("/api/mindmaps", {
      headers: { Authorization: `Bearer ${token}` },
    })
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem("token");
          router.push("/login");
          return;
        }
        return res.json() as Promise<MindMap[]>;
      })
      .then((data) => {
        if (data) setMaps(data);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-apple-gray">
        <Navbar />
        <div className="flex items-center justify-center h-[60vh]">
          <p className="text-[#999]">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-apple-gray">
      <Navbar />
      <div className="max-w-[640px] mx-auto px-8 pt-8">
        <h2 className="text-[22px] font-bold text-apple-black mb-6">我的导图</h2>

        {maps.length === 0 ? (
          <p className="text-[#999] text-center py-16">还没有保存过导图</p>
        ) : (
          <div className="flex flex-col gap-2">
            {maps.map((m) => (
              <button
                key={m.id}
                onClick={() => router.push(`/mindmap/${m.id}`)}
                className="text-left p-4 bg-white rounded-xl border-[0.5px] border-apple-border hover:border-apple-blue transition-colors"
              >
                <div className="font-semibold text-apple-black">{m.title}</div>
                <div className="text-[13px] text-[#999] mt-1">
                  {new Date(m.updatedAt).toLocaleDateString("zh-CN")}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
