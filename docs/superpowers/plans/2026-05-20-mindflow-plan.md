# MindFlow Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build an AI-powered mind map generator where users input a topic and get a structured mind map rendered on an infinite Canvas, with optional JWT-based login to save maps.

**Architecture:** Next.js App Router deployed to Cloudflare Pages via `@cloudflare/next-on-pages`. Cloudflare D1 stores users and saved mind maps. KV handles session caching. DeepSeek API streams JSON tree data. Mind maps are rendered on HTML5 Canvas with custom pan/zoom interaction.

**Tech Stack:** Next.js 15 (App Router), Tailwind CSS, Cloudflare D1 + KV, DeepSeek API, JWT (jose), bcryptjs, Vitest

---

### Task 1: Project Scaffold

**Files:**
- Create: `package.json`, `next.config.ts`, `wrangler.toml`, `tailwind.config.ts`, `tsconfig.json`, `.gitignore`, `src/app/layout.tsx`, `src/app/globals.css`

- [ ] **Step 1: Create Next.js project**

```bash
npx create-next-app@latest mindflow --typescript --tailwind --eslint --app --src-dir --no-turbopack --import-alias "@/*"
cd mindflow
```

- [ ] **Step 2: Install dependencies**

```bash
npm install @cloudflare/next-on-pages jose bcryptjs
npm install -D vitest @vitejs/plugin-react wrangler
```

- [ ] **Step 3: Create wrangler.toml**

```toml
# wrangler.toml
name = "mindflow"
compatibility_date = "2025-05-20"
pages_build_output_dir = ".vercel/output/static"

[[d1_databases]]
binding = "DB"
database_name = "mindflow-db"
database_id = ""

[[kv_namespaces]]
binding = "KV"
id = ""
```

- [ ] **Step 4: Configure next.config.ts**

```typescript
// next.config.ts
import { setupDevPlatform } from "@cloudflare/next-on-pages/next-dev";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {};

if (process.env.NODE_ENV === "development") {
  await setupDevPlatform();
}

export default nextConfig;
```

- [ ] **Step 5: Configure Tailwind with Apple Pro colors**

```typescript
// tailwind.config.ts
import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        "apple-blue": "#007aff",
        "apple-black": "#1a1a1a",
        "apple-gray": "#fafafa",
        "apple-border": "rgba(0,0,0,0.06)",
      },
      fontFamily: {
        sans: ["Inter", "Noto Sans SC", "system-ui", "sans-serif"],
      },
      borderRadius: {
        pill: "20px",
      },
    },
  },
  plugins: [],
};
export default config;
```

- [ ] **Step 6: Write globals.css**

```css
/* src/app/globals.css */
@import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Noto+Sans+SC:wght@400;500;600;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

body {
  color: #1a1a1a;
  background: #fafafa;
  -webkit-font-smoothing: antialiased;
}
```

- [ ] **Step 7: Create minimal root layout**

```tsx
// src/app/layout.tsx
import "./globals.css";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
```

- [ ] **Step 8: Create .gitignore additions**

```bash
echo ".dev.vars\n.wrangler/\nnode_modules/\n.next/" >> .gitignore
```

- [ ] **Step 9: Verify project runs**

```bash
npx next dev
# Expected: dev server starts on localhost:3000, blank page renders
```

- [ ] **Step 10: Commit**

```bash
git add -A && git commit -m "feat: scaffold Next.js project with Cloudflare adapter and Tailwind config"
```

---

### Task 2: Types and D1 Database Schema

**Files:**
- Create: `src/types/index.ts`, `src/lib/db.ts`, `migrations/0001_users.sql`, `migrations/0002_mindmaps.sql`

- [ ] **Step 1: Define TypeScript types**

```typescript
// src/types/index.ts
export interface MindMapNode {
  id: string;
  text: string;
  children: MindMapNode[];
}

export interface MindMapData {
  title: string;
  root: MindMapNode;
}

export interface MindMap {
  id: string;
  userId: string | null;
  title: string;
  data: MindMapData;
  createdAt: string;
  updatedAt: string;
}

export interface User {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: string;
}

export interface GenerateRequest {
  topic: string;
}

export interface GenerateResponse {
  title: string;
  root: MindMapNode;
}
```

- [ ] **Step 2: Create D1 migration for users table**

```sql
-- migrations/0001_users.sql
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
```

- [ ] **Step 3: Create D1 migration for mindmaps table**

```sql
-- migrations/0002_mindmaps.sql
CREATE TABLE IF NOT EXISTS mindmaps (
  id TEXT PRIMARY KEY,
  user_id TEXT,
  title TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (user_id) REFERENCES users(id)
);
```

- [ ] **Step 4: Apply migrations locally**

```bash
npx wrangler d1 execute mindflow-db --local --file=migrations/0001_users.sql
npx wrangler d1 execute mindflow-db --local --file=migrations/0002_mindmaps.sql
```

- [ ] **Step 5: Create db helper**

```typescript
// src/lib/db.ts
import type { MindMap, User } from "@/types";

function getDB(): D1Database {
  const db = (process.env as unknown as { DB: D1Database }).DB;
  if (!db) throw new Error("D1 binding not found");
  return db;
}

function generateId(): string {
  return crypto.randomUUID();
}

export async function createUser(username: string, passwordHash: string): Promise<User> {
  const db = getDB();
  const id = generateId();
  await db
    .prepare("INSERT INTO users (id, username, password_hash, created_at) VALUES (?, ?, ?, datetime('now'))")
    .bind(id, username, passwordHash)
    .run();
  return { id, username, passwordHash, createdAt: new Date().toISOString() };
}

export async function getUserByUsername(username: string): Promise<User | null> {
  const db = getDB();
  const row = await db.prepare("SELECT * FROM users WHERE username = ?").bind(username).first<UserRow>();
  if (!row) return null;
  return { id: row.id, username: row.username, passwordHash: row.password_hash, createdAt: row.created_at };
}

export async function createMindMap(userId: string | null, title: string, data: string): Promise<MindMap> {
  const db = getDB();
  const id = generateId();
  await db
    .prepare("INSERT INTO mindmaps (id, user_id, title, data, created_at, updated_at) VALUES (?, ?, ?, ?, datetime('now'), datetime('now'))")
    .bind(id, userId, title, data)
    .run();
  return { id, userId, title, data: JSON.parse(data), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() };
}

export async function getMindMapsByUser(userId: string): Promise<MindMap[]> {
  const db = getDB();
  const result = await db.prepare("SELECT * FROM mindmaps WHERE user_id = ? ORDER BY updated_at DESC").bind(userId).all<MindMapRow>();
  return result.results.map(row => ({
    id: row.id,
    userId: row.user_id,
    title: row.title,
    data: JSON.parse(row.data),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }));
}

export async function getMindMapById(id: string): Promise<MindMap | null> {
  const db = getDB();
  const row = await db.prepare("SELECT * FROM mindmaps WHERE id = ?").bind(id).first<MindMapRow>();
  if (!row) return null;
  return {
    id: row.id,
    userId: row.user_id,
    title: row.title,
    data: JSON.parse(row.data),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

interface UserRow {
  id: string;
  username: string;
  password_hash: string;
  created_at: string;
}

interface MindMapRow {
  id: string;
  user_id: string | null;
  title: string;
  data: string;
  created_at: string;
  updated_at: string;
}
```

- [ ] **Step 6: Create dev environment variables**

```
# .dev.vars
DEEPSEEK_API_KEY=your_key_here
JWT_SECRET=dev_secret_change_in_production
```

- [ ] **Step 7: Commit**

```bash
git add -A && git commit -m "feat: add types, D1 schema, and database helper"
```

---

### Task 3: Auth Library (JWT + Password Hashing)

**Files:**
- Create: `src/lib/auth.ts`, `src/lib/auth.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// src/lib/auth.test.ts
import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, signToken, verifyToken } from "./auth";

describe("auth", () => {
  it("hashes and verifies a password", async () => {
    const hash = await hashPassword("mypassword");
    expect(hash).not.toBe("mypassword");
    expect(await verifyPassword("mypassword", hash)).toBe(true);
    expect(await verifyPassword("wrong", hash)).toBe(false);
  });

  it("signs and verifies a JWT token", async () => {
    process.env.JWT_SECRET = "test-secret";
    const token = await signToken({ userId: "abc", username: "test" });
    expect(token).toBeTruthy();
    const payload = await verifyToken(token);
    expect(payload.userId).toBe("abc");
    expect(payload.username).toBe("test");
  });

  it("rejects invalid token", async () => {
    process.env.JWT_SECRET = "test-secret";
    await expect(verifyToken("bad-token")).rejects.toThrow();
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npx vitest run src/lib/auth.test.ts
# Expected: FAIL — module not found
```

- [ ] **Step 3: Implement auth library**

```typescript
// src/lib/auth.ts
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";

const SALT_ROUNDS = 10;

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, SALT_ROUNDS);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.JWT_SECRET || "dev-fallback-secret";
  return new TextEncoder().encode(secret);
}

export async function signToken(payload: { userId: string; username: string }): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setExpirationTime("7d")
    .sign(getJwtSecret());
}

export async function verifyToken(token: string): Promise<{ userId: string; username: string }> {
  const { payload } = await jwtVerify(token, getJwtSecret());
  return payload as unknown as { userId: string; username: string };
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npx vitest run src/lib/auth.test.ts
# Expected: PASS (3 tests)
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add JWT auth library with password hashing"
```

---

### Task 4: Auth API Routes

**Files:**
- Create: `src/app/api/auth/register/route.ts`, `src/app/api/auth/login/route.ts`
- Create: `src/app/api/auth/auth.test.ts`

- [ ] **Step 1: Write failing test for register**

```typescript
// src/app/api/auth/auth.test.ts
import { describe, it, expect, beforeAll, afterAll } from "vitest";

describe("Auth API", () => {
  const BASE = "http://localhost:3000";

  it("POST /api/auth/register creates user and returns token", async () => {
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "testuser", password: "test123456" }),
    });
    expect(res.status).toBe(201);
    const json = await res.json() as { token: string };
    expect(json.token).toBeTruthy();
  });

  it("POST /api/auth/register rejects duplicate username", async () => {
    const res = await fetch(`${BASE}/api/auth/register`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "testuser", password: "test123456" }),
    });
    expect(res.status).toBe(409);
  });

  it("POST /api/auth/login returns token for valid credentials", async () => {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "testuser", password: "test123456" }),
    });
    expect(res.status).toBe(200);
    const json = await res.json() as { token: string };
    expect(json.token).toBeTruthy();
  });

  it("POST /api/auth/login rejects wrong password", async () => {
    const res = await fetch(`${BASE}/api/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ username: "testuser", password: "wrongpassword" }),
    });
    expect(res.status).toBe(401);
  });
});
```

- [ ] **Step 2: Implement register route**

```typescript
// src/app/api/auth/register/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createUser, getUserByUsername } from "@/lib/db";
import { hashPassword, signToken } from "@/lib/auth";

export const runtime = "edge";

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json() as { username: string; password: string };

    if (!username || !password || username.length < 3 || password.length < 6) {
      return NextResponse.json({ error: "用户名至少3位，密码至少6位" }, { status: 400 });
    }

    const existing = await getUserByUsername(username);
    if (existing) {
      return NextResponse.json({ error: "用户名已存在" }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const user = await createUser(username, passwordHash);
    const token = await signToken({ userId: user.id, username: user.username });

    return NextResponse.json({ token }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
```

- [ ] **Step 3: Implement login route**

```typescript
// src/app/api/auth/login/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getUserByUsername } from "@/lib/db";
import { verifyPassword, signToken } from "@/lib/auth";

export const runtime = "edge";

export async function POST(request: NextRequest) {
  try {
    const { username, password } = await request.json() as { username: string; password: string };

    const user = await getUserByUsername(username);
    if (!user) {
      return NextResponse.json({ error: "用户名或密码错误" }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "用户名或密码错误" }, { status: 401 });
    }

    const token = await signToken({ userId: user.id, username: user.username });

    return NextResponse.json({ token }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "服务器错误" }, { status: 500 });
  }
}
```

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "feat: add register and login API routes"
```

---

### Task 5: AI Integration (DeepSeek Streaming)

**Files:**
- Create: `src/lib/ai.ts`, `src/app/api/generate/route.ts`

- [ ] **Step 1: Write test for AI library**

```typescript
// src/lib/ai.test.ts
import { describe, it, expect } from "vitest";
import { buildPrompt, parseAIResponse } from "./ai";
import type { MindMapNode } from "@/types";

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
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npx vitest run src/lib/ai.test.ts
# Expected: FAIL
```

- [ ] **Step 3: Implement AI library**

```typescript
// src/lib/ai.ts
import type { MindMapNode, GenerateResponse } from "@/types";

export function buildPrompt(topic: string): string {
  return `你是一个思维导图生成助手。根据用户输入的主题，生成一个结构化的思维导图。

主题：${topic}

要求：
1. 输出严格 JSON 格式，不要 markdown 代码块，不要额外文字
2. 根节点文本就是主题本身
3. 每个节点有 id (唯一字符串)、text (节点文本)、children (子节点数组)
4. 深度控制在 2-3 层，第一层 4-6 个节点，每个第一层节点带 2-4 个子节点
5. 节点文本简洁（不超过 15 字）

JSON 格式：
{
  "title": "主题名",
  "root": {
    "id": "root",
    "text": "主题名",
    "children": [...]
  }
}`;
}

export function parseAIResponse(text: string): GenerateResponse {
  // Strip any accidental markdown code fences
  let cleaned = text.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/```\w*\n?/g, "").trim();
  }

  const parsed = JSON.parse(cleaned);

  if (!parsed.title || !parsed.root || !Array.isArray(parsed.root.children)) {
    throw new Error("Invalid mind map structure: missing title or root.children");
  }

  return parsed as GenerateResponse;
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npx vitest run src/lib/ai.test.ts
# Expected: PASS
```

- [ ] **Step 5: Implement generate API route**

```typescript
// src/app/api/generate/route.ts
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
    // If JSON parsing failed, it's likely the AI returned malformed output
    if (message.includes("JSON") || message.includes("Invalid mind map")) {
      return NextResponse.json({ error: "AI 生成的内容格式有误，请重试" }, { status: 502 });
    }
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add DeepSeek AI integration and generate API route"
```

---

### Task 6: Homepage UI

**Files:**
- Create: `src/components/TopicInput.tsx`, `src/app/page.tsx`

- [ ] **Step 1: Write snapshot test for TopicInput**

```typescript
// src/components/TopicInput.test.tsx
import { describe, it, expect } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { TopicInput } from "./TopicInput";

describe("TopicInput", () => {
  it("renders input and button", () => {
    render(<TopicInput />);
    expect(screen.getByPlaceholderText(/输入任何主题/)).toBeTruthy();
    expect(screen.getByText("生成")).toBeTruthy();
  });

  it("calls onSubmit with topic value", () => {
    const onSubmit = vi.fn();
    render(<TopicInput onSubmit={onSubmit} />);
    const input = screen.getByPlaceholderText(/输入任何主题/);
    fireEvent.change(input, { target: { value: "测试主题" } });
    fireEvent.click(screen.getByText("生成"));
    expect(onSubmit).toHaveBeenCalledWith("测试主题");
  });
});
```

- [ ] **Step 2: Install test deps**

```bash
npm install -D @testing-library/react @testing-library/jest-dom jsdom
```

Create `vitest.config.ts`:

```typescript
// vitest.config.ts
import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: true,
  },
  resolve: {
    alias: { "@": path.resolve(__dirname, "./src") },
  },
});
```

- [ ] **Step 3: Implement TopicInput component**

```tsx
// src/components/TopicInput.tsx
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
```

- [ ] **Step 4: Implement homepage**

```tsx
// src/app/page.tsx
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
    } catch {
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
```

- [ ] **Step 5: Run tests**

```bash
npx vitest run src/components/TopicInput.test.tsx
# Expected: PASS
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "feat: add homepage with topic input"
```

---

### Task 7: Layout Algorithm

**Files:**
- Create: `src/lib/layout.ts`, `src/lib/layout.test.ts`

- [ ] **Step 1: Write failing tests**

```typescript
// src/lib/layout.test.ts
import { describe, it, expect } from "vitest";
import { calculateLayout, type LayoutNode } from "./layout";
import type { MindMapNode } from "@/types";

describe("layout", () => {
  const simpleTree: MindMapNode = {
    id: "root",
    text: "Root",
    children: [
      { id: "a", text: "Child A", children: [] },
      { id: "b", text: "Child B", children: [] },
    ],
  };

  it("positions root at center", () => {
    const nodes = calculateLayout(simpleTree, 800, 600);
    const root = nodes.get("root");
    expect(root).toBeDefined();
    expect(root!.x).toBe(400);
    expect(root!.y).toBe(300);
  });

  it("spreads first-level children around root", () => {
    const nodes = calculateLayout(simpleTree, 800, 600);
    const a = nodes.get("a");
    const b = nodes.get("b");
    expect(a).toBeDefined();
    expect(b).toBeDefined();
    // Children should be at different angles from root
    expect(a!.x).not.toBe(b!.x);
  });

  it("returns empty map for empty tree", () => {
    const nodes = calculateLayout({ id: "x", text: "X", children: [] }, 800, 600);
    expect(nodes.get("x")).toBeDefined();
  });

  it("handles nested children", () => {
    const deepTree: MindMapNode = {
      id: "root",
      text: "R",
      children: [
        {
          id: "a",
          text: "A",
          children: [
            { id: "a1", text: "A1", children: [] },
            { id: "a2", text: "A2", children: [] },
          ],
        },
        { id: "b", text: "B", children: [] },
      ],
    };
    const nodes = calculateLayout(deepTree, 800, 600);
    expect(nodes.size).toBe(5);
    expect(nodes.get("a1")).toBeDefined();
    expect(nodes.get("a2")).toBeDefined();
  });
});
```

- [ ] **Step 2: Run tests, verify they fail**

```bash
npx vitest run src/lib/layout.test.ts
# Expected: FAIL
```

- [ ] **Step 3: Implement layout algorithm**

```typescript
// src/lib/layout.ts
import type { MindMapNode } from "@/types";

export interface LayoutNode {
  x: number;
  y: number;
  text: string;
  children: string[];
}

const LEVEL_RADIUS = 180;
const CHILD_SPREAD = 0.8;

export function calculateLayout(
  root: MindMapNode,
  canvasWidth: number,
  canvasHeight: number
): Map<string, LayoutNode> {
  const nodes = new Map<string, LayoutNode>();
  const cx = canvasWidth / 2;
  const cy = canvasHeight / 2;

  function layoutNode(node: MindMapNode, level: number, angle: number, sectorAngle: number) {
    const r = level * LEVEL_RADIUS;
    const x = cx + r * Math.cos(angle);
    const y = cy + r * Math.sin(angle);

    nodes.set(node.id, {
      x,
      y,
      text: node.text,
      children: node.children.map((c) => c.id),
    });

    const childCount = node.children.length;
    if (childCount === 0) return;

    const childSector = sectorAngle * CHILD_SPREAD;
    const startAngle = angle - childSector / 2;
    const stepAngle = childCount > 1 ? childSector / (childCount - 1) : 0;

    node.children.forEach((child, i) => {
      const childAngle = childCount === 1 ? angle : startAngle + stepAngle * i;
      layoutNode(child, level + 1, childAngle, stepAngle * 0.9);
    });
  }

  // Root at center, children distributed around 360 degrees
  const firstLevelCount = root.children.length;
  if (firstLevelCount > 0) {
    const stepAngle = (2 * Math.PI) / firstLevelCount;
    root.children.forEach((child, i) => {
      const angle = stepAngle * i - Math.PI / 2; // Start from top
      const sectorAngle = stepAngle;
      layoutNode(child, 1, angle, sectorAngle);
    });
  }

  nodes.set(root.id, {
    x: cx,
    y: cy,
    text: root.text,
    children: root.children.map((c) => c.id),
  });

  return nodes;
}
```

- [ ] **Step 4: Run tests, verify they pass**

```bash
npx vitest run src/lib/layout.test.ts
# Expected: PASS
```

- [ ] **Step 5: Commit**

```bash
git add -A && git commit -m "feat: add radial tree layout algorithm"
```

---

### Task 8: MindMapCanvas Component

**Files:**
- Create: `src/components/MindMapCanvas.tsx`, `src/components/ZoomControls.tsx`

- [ ] **Step 1: Implement ZoomControls**

```tsx
// src/components/ZoomControls.tsx
"use client";

interface ZoomControlsProps {
  zoom: number;
  onZoomIn: () => void;
  onZoomOut: () => void;
}

export function ZoomControls({ zoom, onZoomIn, onZoomOut }: ZoomControlsProps) {
  return (
    <div className="absolute bottom-4 right-4 flex gap-px bg-white rounded-[10px] shadow-[0_1px_4px_rgba(0,0,0,0.08)] overflow-hidden border-[0.5px] border-apple-border">
      <button onClick={onZoomOut} className="px-3 py-2 text-sm text-apple-black hover:bg-gray-50">
        −
      </button>
      <span className="px-1 py-2 text-[13px] text-[#888] bg-apple-gray">
        {Math.round(zoom * 100)}%
      </span>
      <button onClick={onZoomIn} className="px-3 py-2 text-sm text-apple-black hover:bg-gray-50">
        +
      </button>
    </div>
  );
}
```

- [ ] **Step 2: Implement MindMapCanvas component**

```tsx
// src/components/MindMapCanvas.tsx
"use client";

import { useRef, useEffect, useState, useCallback } from "react";
import { calculateLayout, type LayoutNode } from "@/lib/layout";
import type { MindMapNode } from "@/types";
import { ZoomControls } from "./ZoomControls";

interface MindMapCanvasProps {
  title: string;
  root: MindMapNode;
  fullscreen?: boolean;
}

const NODE_RADIUS = 22;
const MIN_ZOOM = 0.15;
const MAX_ZOOM = 2.5;

export function MindMapCanvas({ root }: MindMapCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [hoveredNode, setHoveredNode] = useState<string | null>(null);
  const [nodes, setNodes] = useState<Map<string, LayoutNode>>(new Map());
  const isDragging = useRef(false);
  const lastMouse = useRef({ x: 0, y: 0 });
  const animFrame = useRef<number>(0);

  // Recalculate layout on data change
  useEffect(() => {
    const w = containerRef.current?.clientWidth || 1200;
    const h = containerRef.current?.clientHeight || 700;
    const layoutNodes = calculateLayout(root, w, h);
    setNodes(layoutNodes);
    // Center the root
    setOffset({ x: 0, y: 0 });
    setZoom(1);
  }, [root]);

  // Render loop
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const w = container.clientWidth;
    const h = container.clientHeight;

    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);

    // Apply camera transform
    ctx.save();
    ctx.translate(w / 2 + offset.x, h / 2 + offset.y);
    ctx.scale(zoom, zoom);

    // Draw connections
    ctx.strokeStyle = "#d0d0d0";
    ctx.lineWidth = 1.5 / zoom;
    nodes.forEach((node) => {
      node.children.forEach((childId) => {
        const child = nodes.get(childId);
        if (child) {
          ctx.beginPath();
          ctx.moveTo(node.x, node.y);
          ctx.lineTo(child.x, child.y);
          ctx.stroke();
        }
      });
    });

    // Draw nodes
    nodes.forEach((node, id) => {
      const isHovered = id === hoveredNode;

      // Node circle
      ctx.beginPath();
      ctx.arc(node.x, node.y, NODE_RADIUS / zoom, 0, Math.PI * 2);

      if (id === "root") {
        ctx.fillStyle = "#1a1a1a";
        ctx.fill();
      } else {
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.strokeStyle = isHovered ? "#007aff" : "#e0e0e0";
        ctx.lineWidth = isHovered ? 2 / zoom : 0.5 / zoom;
        ctx.stroke();
      }

      // Text
      const fontSize = id === "root" ? 13 : 12;
      ctx.fillStyle = id === "root" ? "#fff" : isHovered ? "#007aff" : "#333";
      ctx.font = `${isHovered ? "600" : "500"} ${fontSize / zoom}px Inter, Noto Sans SC, sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";

      const maxWidth = 90 / zoom;
      const text = node.text.length > 8 ? node.text.slice(0, 7) + "…" : node.text;
      ctx.fillText(text, node.x, node.y);
    });

    ctx.restore();
    animFrame.current = requestAnimationFrame(render);
  }, [nodes, zoom, offset, hoveredNode]);

  useEffect(() => {
    animFrame.current = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animFrame.current);
  }, [render]);

  // Mouse handlers
  const screenToWorld = (sx: number, sy: number): { wx: number; wy: number } => {
    const container = containerRef.current;
    if (!container) return { wx: 0, wy: 0 };
    const rect = container.getBoundingClientRect();
    const cx = rect.width / 2;
    const cy = rect.height / 2;
    return {
      wx: (sx - rect.left - cx - offset.x) / zoom,
      wy: (sy - rect.top - cy - offset.y) / zoom,
    };
  };

  const findNodeAt = (wx: number, wy: number): string | null => {
    for (const [id, node] of nodes) {
      const dx = wx - node.x;
      const dy = wy - node.y;
      if (Math.sqrt(dx * dx + dy * dy) < NODE_RADIUS / zoom) {
        return id;
      }
    }
    return null;
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    isDragging.current = true;
    lastMouse.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    const { wx, wy } = screenToWorld(e.clientX, e.clientY);

    if (isDragging.current) {
      const dx = e.clientX - lastMouse.current.x;
      const dy = e.clientY - lastMouse.current.y;
      setOffset((prev) => ({ x: prev.x + dx, y: prev.y + dy }));
      lastMouse.current = { x: e.clientX, y: e.clientY };
    } else {
      const nodeId = findNodeAt(wx, wy);
      setHoveredNode(nodeId);
    }
  };

  const handleMouseUp = () => {
    isDragging.current = false;
  };

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.1 : 0.1;
    setZoom((prev) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, prev + delta)));
  };

  const handleZoomIn = () => setZoom((prev) => Math.min(MAX_ZOOM, prev + 0.2));
  const handleZoomOut = () => setZoom((prev) => Math.max(MIN_ZOOM, prev - 0.2));

  return (
    <div ref={containerRef} className="relative w-full h-full overflow-hidden bg-white">
      <canvas
        ref={canvasRef}
        className="block cursor-grab active:cursor-grabbing"
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        onWheel={handleWheel}
      />
      <ZoomControls zoom={zoom} onZoomIn={handleZoomIn} onZoomOut={handleZoomOut} />
    </div>
  );
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add Canvas-based mind map renderer with pan and zoom"
```

---

### Task 9: Mind Map Page

**Files:**
- Create: `src/app/mindmap/[id]/page.tsx`
- Modify: `src/app/page.tsx` (adjust navigation)

- [ ] **Step 1: Implement mind map page**

```tsx
// src/app/mindmap/[id]/page.tsx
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
      // Load from sessionStorage (newly generated)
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
      // Load from API (saved mind map)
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
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add mind map view page with temp/saved data loading"
```

---

### Task 10: Navbar Component

**Files:**
- Create: `src/components/Navbar.tsx`

- [ ] **Step 1: Implement Navbar**

```tsx
// src/components/Navbar.tsx
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

interface NavbarProps {
  title?: string;
  actions?: React.ReactNode;
  showNav?: boolean;
}

export function Navbar({ title, actions, showNav = true }: NavbarProps) {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);

  useEffect(() => {
    setLoggedIn(!!localStorage.getItem("token"));
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("token");
    setLoggedIn(false);
    router.push("/");
  };

  return (
    <nav className="flex items-center justify-between px-5 py-2.5 bg-white/85 backdrop-blur-[20px] border-b-[0.5px] border-apple-border">
      <Link href="/" className="text-lg font-bold text-apple-black tracking-[-0.3px]">
        MindFlow
      </Link>

      {title && (
        <span className="text-sm font-semibold text-apple-black absolute left-1/2 -translate-x-1/2">
          {title}
        </span>
      )}

      <div className="flex items-center gap-5 text-sm text-[#666]">
        {showNav && (
          <>
            {loggedIn && <Link href="/my">我的导图</Link>}
            {loggedIn ? (
              <button onClick={handleLogout} className="text-sm text-[#666]">
                退出
              </button>
            ) : (
              <Link href="/login" className="px-4 py-1.5 bg-apple-black text-white rounded-pill text-[13px] font-medium">
                登录
              </Link>
            )}
          </>
        )}
        {actions}
      </div>
    </nav>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add Navbar component with auth state"
```

---

### Task 11: Login Page

**Files:**
- Create: `src/app/login/page.tsx`

- [ ] **Step 1: Implement login page**

```tsx
// src/app/login/page.tsx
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
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add login/register page"
```

---

### Task 12: My Mind Maps Page

**Files:**
- Create: `src/app/my/page.tsx`

- [ ] **Step 1: Implement my mind maps page**

```tsx
// src/app/my/page.tsx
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
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add my mind maps list page"
```

---

### Task 13: Mind Map API Routes

**Files:**
- Create: `src/app/api/mindmaps/route.ts`, `src/app/api/mindmaps/[id]/route.ts`

- [ ] **Step 1: Implement mind maps list/create route**

```typescript
// src/app/api/mindmaps/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createMindMap, getMindMapsByUser } from "@/lib/db";
import { verifyToken } from "@/lib/auth";

export const runtime = "edge";

export async function GET(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const payload = await verifyToken(token);

    const maps = await getMindMapsByUser(payload.userId);
    return NextResponse.json(maps);
  } catch {
    return NextResponse.json({ error: "未登录" }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")!;
    const token = authHeader.replace("Bearer ", "");
    const payload = await verifyToken(token);

    const { title, root } = await request.json() as { title: string; root: unknown };
    const data = JSON.stringify({ title, root });

    const map = await createMindMap(payload.userId, title, data);
    return NextResponse.json(map, { status: 201 });
  } catch {
    return NextResponse.json({ error: "保存失败" }, { status: 500 });
  }
}
```

- [ ] **Step 2: Implement single mind map route**

```typescript
// src/app/api/mindmaps/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { getMindMapById } from "@/lib/db";

export const runtime = "edge";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const map = await getMindMapById(id);

    if (!map) {
      return NextResponse.json({ error: "导图不存在" }, { status: 404 });
    }

    return NextResponse.json(map.data);
  } catch {
    return NextResponse.json({ error: "加载失败" }, { status: 500 });
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add -A && git commit -m "feat: add mind map CRUD API routes with auth"
```

---

### Task 14: Update Root Layout

**Files:**
- Modify: `src/app/layout.tsx`

- [ ] **Step 1: Update root layout**

```tsx
// src/app/layout.tsx
import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MindFlow — AI 思维导图",
  description: "输入主题，AI 自动生成思维导图",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="font-sans">{children}</body>
    </html>
  );
}
```

- [ ] **Step 2: Commit**

```bash
git add -A && git commit -m "feat: add metadata and fonts to root layout"
```

---

### Task 15: Production Build and Deploy

**Files:**
- Modify: `wrangler.toml` (add real IDs)

- [ ] **Step 1: Create D1 database in production**

```bash
npx wrangler d1 create mindflow-db
# Copy the database_id from output and update wrangler.toml
```

- [ ] **Step 2: Create KV namespace in production**

```bash
npx wrangler kv:namespace create "KV"
# Copy the id from output and update wrangler.toml
```

- [ ] **Step 3: Apply production migrations**

```bash
npx wrangler d1 execute mindflow-db --file=migrations/0001_users.sql
npx wrangler d1 execute mindflow-db --file=migrations/0002_mindmaps.sql
```

- [ ] **Step 4: Set production secrets**

```bash
npx wrangler secret put DEEPSEEK_API_KEY
npx wrangler secret put JWT_SECRET
```

- [ ] **Step 5: Build and deploy**

```bash
npx @cloudflare/next-on-pages
npx wrangler pages deploy .vercel/output/static
```

- [ ] **Step 6: Commit**

```bash
git add -A && git commit -m "chore: configure production deployment"
```

---

### Task 16: Polish — UI Details

**Files:**
- Modify: various component files

- [ ] **Step 1: Add smooth transitions to Navbar**

Update `src/components/Navbar.tsx` — add `transition-colors duration-200` to hover states.

- [ ] **Step 2: Add loading skeleton for generation**

Update `src/app/page.tsx` — replace button text with a subtle pulse animation during loading.

- [ ] **Step 3: Add canvas cursor states**

Update `src/components/MindMapCanvas.tsx` cursor — `cursor-grab` default, `cursor-grabbing` while dragging, `cursor-pointer` when hovering a node.

- [ ] **Step 4: Commit**

```bash
git add -A && git commit -m "polish: smooth transitions and cursor feedback"
```
