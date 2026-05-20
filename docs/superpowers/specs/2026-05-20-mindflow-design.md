# MindFlow — AI 思维导图生成网站 设计文档

> 2026-05-20 | 状态：已确认

## 一、产品定位

面向所有人的通用 AI 思维导图工具。用户输入主题，一键生成结构化的思维导图，在无限画布上自由浏览。

## 二、核心功能

### 2.1 生成
- 用户在首页输入主题/关键词
- AI（DeepSeek API）返回 JSON 树结构
- 流式响应，节点逐个出现

### 2.2 浏览
- Canvas 画布渲染思维导图
- 拖拽平移画布（无限白板）
- 滚轮缩放，聚焦任意节点
- 节点 hover 高亮
- 右下角缩放控件 + 左下角缩略图

### 2.3 保存与登录
- 未登录可正常使用（匿名生成 + 浏览）
- 登录后可将导图保存到云端
- 简易 JWT 认证（用户名 + 密码）

### 2.4 不做
- 手动编辑节点
- 导出图片/PDF
- 文档上传解析
- 节点展开/折叠

## 三、技术架构

| 层 | 技术 | 说明 |
|---|------|------|
| 框架 | Next.js (App Router) | 全栈应用 |
| 部署 | Cloudflare Pages + Workers | `@cloudflare/next-on-pages` 适配 |
| 数据库 | Cloudflare D1 (SQLite) | 用户 + 导图数据，免费 5GB |
| 缓存 | Cloudflare KV | 会话 + 热点数据缓存 |
| 对象存储 | Cloudflare R2 | 可选，导图快照 |
| AI | DeepSeek API | 流式输出，~¥1/百万 token |
| 认证 | 简易 JWT | 自实现，存 D1 |
| 画布渲染 | HTML5 Canvas | 自研 Canvas 事件系统 |
| 布局算法 | 树形层级布局 | 中心节点向外辐射 |

## 四、页面与路由

| 路由 | 页面 | 说明 |
|------|------|------|
| `/` | 首页 | 输入框 + 品牌展示 |
| `/mindmap/[id]` | 画布页 | Canvas 渲染导图，支持缩放拖拽 |
| `/my` | 我的导图 | 已登录用户的历史导图列表（需登录） |
| `/login` | 登录/注册 | 简易表单 |

## 五、数据模型

### User
```
id, username, password_hash, created_at
```

### MindMap
```
id, user_id (nullable), title, data (JSON), created_at, updated_at
```

- `data` 字段存储 AI 返回的 JSON 树结构
- `user_id` 为空时表示匿名生成，不持久化（仅缓存在内存/KV）

## 六、API 设计

| 端点 | 方法 | 说明 |
|------|------|------|
| `/api/generate` | POST | 接收 `{ topic }`，流式返回导图 JSON |
| `/api/mindmaps` | GET | 我的导图列表（需登录） |
| `/api/mindmaps` | POST | 保存导图（需登录） |
| `/api/mindmaps/[id]` | GET | 获取单个导图 |
| `/api/auth/register` | POST | 注册 |
| `/api/auth/login` | POST | 登录，返回 JWT |

## 七、UI/UX 规范

- **风格**：Apple Pro 极简深空灰
- **主色**：`#1a1a1a`（黑）、`#fafafa`（背景灰）
- **强调色**：`#007aff`（Apple 蓝）
- **字体**：Inter / Noto Sans SC
- **圆角**：按钮 20px 胶囊，卡片 12-16px
- **导航栏**：毛玻璃效果 (`backdrop-blur: 20px`)
- **阴影**：极淡 `0 1px 3px rgba(0,0,0,0.08)`，不喧宾夺主

## 八、成本估算

| 项目 | 月费 |
|------|------|
| Cloudflare Pages | ¥0（免费额度） |
| Cloudflare Workers | ¥0（10万次/天） |
| Cloudflare D1 | ¥0（5GB） |
| DeepSeek API | ~¥5-20 |
| **合计** | **~¥5-20/月** |

## 九、目录结构概览

```
mindflow/
├── src/
│   ├── app/
│   │   ├── layout.tsx          # 根布局
│   │   ├── page.tsx            # 首页
│   │   ├── login/page.tsx      # 登录
│   │   ├── my/page.tsx         # 我的导图
│   │   ├── mindmap/[id]/page.tsx  # 画布页
│   │   └── api/
│   │       ├── generate/route.ts
│   │       ├── mindmaps/route.ts
│   │       ├── mindmaps/[id]/route.ts
│   │       └── auth/
│   │           ├── register/route.ts
│   │           └── login/route.ts
│   ├── components/
│   │   ├── MindMapCanvas.tsx    # Canvas 渲染核心
│   │   ├── Navbar.tsx
│   │   ├── TopicInput.tsx
│   │   └── ZoomControls.tsx
│   ├── lib/
│   │   ├── ai.ts               # DeepSeek API 调用
│   │   ├── auth.ts             # JWT 工具
│   │   ├── db.ts               # D1 操作
│   │   └── layout.ts           # 布局算法
│   └── types/
│       └── index.ts
├── wrangler.toml
├── next.config.ts
├── tailwind.config.ts
└── package.json
```
