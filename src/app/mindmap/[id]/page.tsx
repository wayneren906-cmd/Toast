"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MindMapCanvas } from "@/components/MindMapCanvas";
import type { MindMapNode } from "@/types";
import { Navbar } from "@/components/Navbar";

export default function MindMapPage() {
  const params = useParams();
  const router = useRouter();
  const id = params.id as string;
  const [data, setData] = useState<{ title: string; root: MindMapNode } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (id === "temp") {
      const stored = sessionStorage.getItem("tempMindMap");
      if (stored) {
        try {
          setData(JSON.parse(stored) as { title: string; root: MindMapNode });
        } catch {
          setError("数据读取失败");
        }
      } else {
        setError("没有找到导图数据，请返回首页重新生成");
      }
      setLoading(false);
    } else {
      fetch(`/api/mindmaps/${id}`)
        .then((res) => {
          if (!res.ok) throw new Error("加载失败");
          return res.json() as Promise<{ title: string; root: MindMapNode }>;
        })
        .then(setData)
        .catch((e) => setError(e instanceof Error ? e.message : "加载失败"))
        .finally(() => setLoading(false));
    }
  }, [id]);

  const handleSave = async () => {
    if (!data) return;

    try {
      const token = localStorage.getItem("token");
      if (!token) {
        router.push("/login");
        return;
      }

      const res = await fetch("/api/mindmaps", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(data),
      });

      if (!res.ok) {
        if (res.status === 401) {
          router.push("/login");
        }
        throw new Error("保存失败");
      }

      const saved = await res.json() as { id: string };
      router.replace(`/mindmap/${saved.id}`);
    } catch {
      setError("保存失败");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-apple-gray">
        <p className="text-[#999]">加载中...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-apple-gray">
        <div className="text-center">
          <p className="text-[#999] mb-4">{error}</p>
          <button onClick={() => router.push("/")} className="px-5 py-2 bg-apple-blue text-white rounded-pill text-sm font-medium">
            返回首页
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <Navbar
        title={data!.title}
        actions={
          <button onClick={handleSave} className="text-[13px] text-apple-blue font-medium">
            保存
          </button>
        }
      />
      <div className="flex-1 relative">
        <MindMapCanvas title={data!.title} root={data!.root} fullscreen />
      </div>
    </div>
  );
}
