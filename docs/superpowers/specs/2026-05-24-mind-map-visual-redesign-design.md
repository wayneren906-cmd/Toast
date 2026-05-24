# Mind Map Visual Redesign — Design Spec

## Summary

完全重写思维导图的视觉渲染层。从 Canvas 迁移到 SVG，在 Apple 极简风格内全面打磨节点样式、连接线、配色、动画和布局算法。

## Architecture Decision

**Canvas → SVG 迁移**

- 当前 `MindMapCanvas.tsx` 使用 Canvas 2D API + requestAnimationFrame 渲染
- 改为 SVG 元素（`<rect>`, `<text>`, `<path>`），包裹在 `<svg>` 容器中
- 原因：文字永远清晰、CSS 驱动动画、原生支持贝塞尔曲线和阴影、hover 事件简单
- 性能：MindFlow 最多 20-40 节点，SVG 完全无压力
- 保留平移/缩放的 transform 机制（`viewBox` + `transform` 或 SVG `viewBox` 动态调整）

## Design Sections

### 1. Node Design — 圆角 Pill

- **形状**: `<rect rx="14-17">` 圆角 pill，宽度根据文字自动适配
- **根节点**: `#1a1a1a` 填充、白色文字 13px/600、rx=17、padding v6 h12
- **一级子节点**: `#2c2c2e` 深灰填充、`#d0d0d0` 描边 0.5px、白色文字 12px/500、rx=14
- **二级子节点**: 白色填充、`#e0e0e0` 描边 0.5px、`#777` 文字 11px/500
- **三级+节点**: 白色填充、更浅描边、`#999` 文字 10px/400
- **文字**: 不再截断（去掉 7 字符限制），完整显示

### 2. Connection Lines — 极细淡色曲线

- **路径**: 二次贝塞尔 `Q`，控制点取父子中点向父方向偏移
- **颜色**: `#e0e0e0` 默认，`#007aff` hover
- **线宽**: 一级 1.2px，深层 1px
- **方向标记**: 子节点端 2.5px 小圆点箭头，hover 时一起变蓝
- **风格**: 极细、淡色，几乎融入背景，不抢视觉焦点

### 3. Color System — 按层级分色

| 层级 | 填充 | 描边 | 文字 |
|------|------|------|------|
| Level 0 (根) | `#1a1a1a` | — | `#fff` 600 |
| Level 1 | `#2c2c2e` | `#d0d0d0` 0.5px | `#f5f5f5` 500 |
| Level 2 | `#fff` | `#e0e0e0` 0.5px | `#777` 500 |
| Level 3+ | `#fff` | 更浅描边 | `#999` 400 |
| Hover | 描边变 `#007aff` | 文字变蓝 | 背景微蓝 |

核心主干深色突出，细枝末节自然退后。

### 4. Animations — 逐层展开

- **入场动画**: 根节点 → 一级节点 (stagger 80-120ms) → 二级节点 (stagger)
- **动画属性**: opacity (0→1) + scale (0.3→1) + 轻微 translate
- **缓动函数**: `cubic-bezier(0.34, 1.56, 0.64, 1)` 轻微 overshoot 回弹
- **Hover 过渡**: 200ms ease-out — 颜色/阴影/缩放平滑切换
- **触发条件**: 仅页面首次加载播放，后续缩放平移不触发

### 5. Micro-Shadows — Z 轴深度

- **默认态**: `filter: drop-shadow(0 1px 2px rgba(0,0,0,0.04))` — 纸上微浮
- **Hover 态**: `filter: drop-shadow(0 2px 8px rgba(0,122,255,0.15))` + `scale(1.03)`
- **连线联动**: Hover 节点时，到父节点的连线同步变蓝

### 6. Layout Algorithm — 优化

- **动态层间距**: `max(180px, textWidth * 1.8 + 40px)` 避免长文字重叠
- **扇区扩展**: `CHILD_SPREAD` 0.8 → 0.85，最小扇区角 30°
- **碰撞检测**: 同层节点间距 < 20px 时推开
- **单子节点**: 不跟父同角度，偏移 15° 方便阅读
- **函数签名**: `calculateLayout(root, canvasWidth, canvasHeight)` 保留，内部实际使用 w/h 计算 viewBox 边界

## Implementation Scope

### 重构文件

- `src/components/MindMapCanvas.tsx` — 重写，Canvas → SVG
- `src/lib/layout.ts` — 改布局算法
- `src/lib/layout.test.ts` — 更新测试

### 不变文件

- `src/app/mindmap/[id]/page.tsx` — API 不变
- `src/components/ZoomControls.tsx` — 可能微调
- `src/components/TopicInput.tsx` — 不变
- `src/types/index.ts` — 类型不变
- Tailwind 配置 — 不变

### 不涉及

- AI 生成逻辑
- 数据库/API
- 认证系统
