"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Navbar } from "@/components/Navbar";

export default function LoginPage() {
  const router = useRouter();
  const [isRegister, setIsRegister] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const endpoint = isRegister ? "/api/auth/register" : "/api/auth/login";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });

      const data = await res.json() as { token?: string; error?: string };

      if (!res.ok) {
        setError(data.error || "操作失败");
        setLoading(false);
        return;
      }

      if (data.token) {
        localStorage.setItem("token", data.token);
        router.push("/");
      }
    } catch {
      setError("网络错误");
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-apple-gray">
      <Navbar showNav={false} />
      <div className="max-w-[360px] mx-auto px-8 pt-[80px]">
        <h2 className="text-[28px] font-bold text-apple-black tracking-[-0.5px] mb-8 text-center">
          {isRegister ? "创建账号" : "登录"}
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <input
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="用户名"
            className="px-4 py-3 rounded-xl border-[0.5px] border-apple-border text-[15px] outline-none focus:border-apple-blue transition-colors"
            required
            minLength={3}
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="密码（至少6位）"
            className="px-4 py-3 rounded-xl border-[0.5px] border-apple-border text-[15px] outline-none focus:border-apple-blue transition-colors"
            required
            minLength={6}
          />

          {error && <p className="text-sm text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="py-3 bg-apple-black text-white rounded-pill text-[15px] font-semibold disabled:opacity-40"
          >
            {loading ? "处理中..." : isRegister ? "注册" : "登录"}
          </button>
        </form>

        <p className="text-center mt-6 text-sm text-[#888]">
          {isRegister ? "已有账号？" : "没有账号？"}
          <button
            onClick={() => { setIsRegister(!isRegister); setError(""); }}
            className="text-apple-blue ml-1"
          >
            {isRegister ? "去登录" : "去注册"}
          </button>
        </p>
      </div>
    </div>
  );
}
