# Homepage Redesign — Design Spec

## Summary

重新设计首页，从极简居中排版改为 iOS 风格的三段式布局：毛玻璃导航 + 白色 Hero 区 + 功能卡片区 + 页脚。参考 Apple 设计语言，克制用色，无渐变无 emoji。

## Visual Language

- **风格**: iOS / Apple 极简
- **Hero 背景**: 纯白 `#fff`
- **卡片区背景**: iOS 系统灰 `#f5f5f7`
- **主文字**: `#1a1a1a`
- **副文字**: iOS gray `#8e8e93`
- **脚注**: `#aeaeb2`
- **强调色**: `#007aff` — 仅按钮、链接、focus 状态
- **字体**: Inter + Noto Sans SC
- **阴影**: 极克制 — `0 1px 3px rgba(0,0,0,0.04), 0 8px 32px rgba(0,0,0,0.06)`
- **圆角**: 16px (卡片/输入框) · 13px (按钮) · 10px (标签)
- **分隔线**: `0.5px solid rgba(0,0,0,0.06-0.08)`

## Layout Structure

### 1. Navbar — 毛玻璃

- `background: rgba(255,255,255,0.72)` + `backdrop-filter: blur(20px)`
- 底部 `0.5px solid rgba(0,0,0,0.08)` 分隔
- 左侧 Logo "MindFlow"，右侧"我的导图"链接 + 黑色 pill 登录按钮
- 修改现有 `Navbar.tsx`：背景改为毛玻璃 `bg-white/72 backdrop-blur-[20px]`，边框改为 `0.5px rgba(0,0,0,0.08)`。其他页面（导图页）也沿用此风格

### 2. Hero Section

- 纯白背景，`padding: 72px 32px 52px`，文字居中
- 顶部标签：`font-size: 13px, font-weight: 600, color: #888, uppercase` — "AI 驱动的思维导图工具"
- 主标题：`48px, 700, #1a1a1a, letter-spacing: -1px, line-height: 1.08` — "让想法\n自动成形"
- 副标题：`17px, #8e8e93, line-height: 1.5` — 简短说明
- 输入框：圆角 16px，双层阴影，`border: 0.5px solid rgba(0,0,0,0.06)`
  - focus 时边框变蓝 `rgba(0,122,255,0.3)`，阴影增加蓝色光晕
  - 按钮在输入框内部右侧，`margin: 4px`，圆角 13px，`#007aff` 背景
  - 空输入时按钮 `opacity: 0.35`
  - 加载中：按钮显示 spinner + "生成中"，输入框内容 disabled
- 推荐标签：4 个灰色 pill，hover 微蓝，点击填入输入框

### 3. Feature Cards — 三列

- 背景 `#f5f5f7`，`padding: 48px 32px`
- 标题 "为什么选择 MindFlow" (`20px, 600, #1a1a1a`)
- 三张白色卡片 (`16px` 圆角，`0 1px 2px rgba(0,0,0,0.04)` 阴影，`24px` padding)
- 每张卡片：SVG 线框图标 (40x40, `#f2f2f7` 底，`#007aff` 线条) + 标题 (15px, 600) + 描述 (13px, `#8e8e93`)
- 内容：AI 自动生成 / 精美可视化 / 云端保存

### 4. Footer

- 白色背景，顶部 `0.5px` 分隔线
- 居中文字 "MindFlow · AI 思维导图工具"，`12px, #aeaeb2`

## Interactions

- **推荐标签点击**: 填入输入框，自动 focus 并移动光标到末尾，标签变蓝
- **输入框 focus**: 边框变蓝 + 蓝色光晕阴影
- **按钮 disabled**: opacity 0.35，cursor not-allowed
- **加载中**: 按钮显示 spinning circle + "生成中"，输入框 disabled
- **错误提示**: 红色背景 `#fff3f0`，红色文字 `#c9402a`，圆角 10px，显示在输入框下方
- **标签 hover**: 背景微蓝 `rgba(0,122,255,0.06)`，边框 `rgba(0,122,255,0.2)`

## Implementation Scope

### 修改文件

- `src/app/page.tsx` — 重写 HomePage 组件，新布局
- `src/components/TopicInput.tsx` — 改造：推荐标签、focus 样式、spinner、error 内联

### 可能修改

- `src/components/Navbar.tsx` — 改为毛玻璃风格（如果要在首页复用）
- `src/app/globals.css` — 可能需要添加 `#f5f5f7` 背景色 token

### 不变

- API 路由
- 导图页面
- 登录/注册页面
- Tailwind 配置（新增色值用 arbitary values）

### 不涉及

- AI 生成逻辑
- 数据库/API
- 认证系统
